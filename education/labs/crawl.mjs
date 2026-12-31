// Consult the sorted Common Crawl index once for all requested domains.
// Keep raw blocks and responses outside the corpus. Only explicit URLs go live.
import {readFileSync, writeFileSync, existsSync, mkdirSync, renameSync} from 'node:fs'
import {join} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

export const hash = bytes => createHash('sha256').update(bytes).digest('hex')
export const read = path => readFileSync(path,'utf8').trimEnd().split('\n').slice(1).map(line=>line.split('\t'))
export function table(path, names, rows) {
  const lines = [names.split(' '), ...rows].map(row => {
    assert.equal(row.length, names.split(' ').length)
    assert(row.every(field => field !== undefined && !/[\r\n\t]/.test(field)))
    return row.join('\t')
  })
  writeFileSync(path, lines.join('\n')+'\n')
}
export async function request(url, start, length) {
  const limit = length ?? 4_000_000
  const range = start === undefined ? [] : ['--range',start+'-'+(start+length-1)]
  const {stdout} = await promisify(execFile)('curl',[
    '-q','-fsS','--proto','=https','--max-filesize',String(limit),
    '--max-time','55','--retry','1','--retry-max-time','65',...range,
    '-w','\n%{http_code} %{content_type} %header{content-range}',url
  ],{encoding:'buffer',maxBuffer:limit+4096})
  const cut = stdout.lastIndexOf(10)
  const header = stdout.subarray(cut+1).toString()
  const bytes = stdout.subarray(0,cut)
  if (range.length) {
    assert(header.startsWith('206 ') && header.includes(' bytes '+range[1]+'/'),header)
    assert.equal(bytes.length,length)
  } else assert(/^200 text\/html\b/i.test(header),header)
  return bytes
}
export function cached(path, bytes) {
  writeFileSync(path+'.tmp',bytes)
  renameSync(path+'.tmp',path)
}
export function ranges(index, domains) {
  const prefixes = domains.flatMap(domain=>{
    const key = domain.replace(/^www\./,'').split('.').reverse().join(',')
    return [key+')',key+',']
  }).sort()
  const blocks = []
  let prev, pos=0
  for (const line of index.split('\n')) {
    if (!line) continue
    const [key,file,offset,length] = line.split('\t')
    if (prev) {
      while(pos<prefixes.length && prefixes[pos]+'~' < prev.key && !prev.key.startsWith(prefixes[pos])) pos++
      if (pos === prefixes.length) break
      const target = prefixes[pos]
      if (prev.key.startsWith(target) || target >= prev.key && target < key) blocks.push(prev)
    }
    prev = {key,file,offset:+offset,length:+length}
  }
  if (pos < prefixes.length && prev && (prefixes[pos]>=prev.key || prev.key.startsWith(prefixes[pos]))) blocks.push(prev)
  const batches = []
  for (const b of blocks) {
    assert(/^cdx-\d+\.gz$/.test(b.file))
    const last=batches.at(-1)
    if (last && last.file===b.file && last.offset+last.length===b.offset && last.length+b.length<4_000_000) last.length+=b.length
    else batches.push({...b})
  }
  return batches
}
export async function pool(items, count, work) {
  let next=0
  await Promise.all(Array.from({length:count},async()=>{
    while(next<items.length) await work(items[next++])
  }))
}
export function date(stamp) {
  assert(/^\d{14}$/.test(stamp))
  return stamp.replace(/(....)(..)(..)(..)(..)(..)/,'$1-$2-$3T$4:$5:$6Z')
}
export function entries(bytes, domains) {
  const found=[]
  for(const line of gunzipSync(bytes,{maxOutputLength:80_000_000}).toString().split('\n')) {
    if (!line) continue
    const [,stamp,body]=line.match(/^\S+ (\d{14}) (.+)$/)
    const row=JSON.parse(body)
    if (row.status!=='200' || row.mime!=='text/html' || /[\t\r\n]/.test(row.url)) continue
    let u
    try { u=new URL(row.url) } catch { continue }
    const domain=domains.find(d=>u.hostname===d || u.hostname.endsWith('.'+d))
    if(!domain || u.search || u.hash || u.username || u.password || u.port || !/^https?:$/.test(u.protocol)) continue
    found.push([domain, row.url,date(stamp),row.filename,row.offset,row.length,row.digest])
  }
  return found
}
export const columns = 'domain source_url capture_utc filename offset compressed_bytes payload_sha1_base32'
export async function discover(collection,cache,scope,accept = () => true) {
  assert(/^CC-MAIN-\d{4}-\d{2}$/.test(collection))
  const dir=join(cache,collection)
  mkdirSync(dir,{recursive:true})
  const idx=join(dir,'cluster.idx')
  const root='https://data.commoncrawl.org/cc-index/collections/'+collection+'/indexes/'
  if(!existsSync(idx)){
    await promisify(execFile)('curl',['-q','-fsS','--max-time','180','--max-filesize','250000000','-o',idx+'.tmp',root+'cluster.idx'])
    renameSync(idx+'.tmp',idx)
  }
  const domains=read(scope).map(([d])=>d)
  const index=readFileSync(idx)
  const jobs=ranges(index.toString(),domains)
  console.error(jobs.length,'ranges,',jobs.reduce((s,b)=>s+b.length,0),'bytes')
  const indexHash=hash(index)
  const evidence=[], rows=[]
  await pool(jobs,3,async({file,offset,length})=>{
    const cacheFile=join(dir,file+'.'+offset+'.'+length)
    const bytes=existsSync(cacheFile)?readFileSync(cacheFile):await request(root+file,offset,length)
    assert.equal(bytes.length,length)
    const found=entries(bytes,domains)
    if (!existsSync(cacheFile)) cached(cacheFile,bytes)
    evidence.push([collection,indexHash,file,offset,length,hash(bytes),found.length])
    for(const row of found) if(accept(row)) rows.push(row)
  })
  table(join(dir,'ranges.tsv'),'collection cluster_sha256 file offset length sha256 filtered_rows',evidence.sort((a,b)=>a[2].localeCompare(b[2])||a[3]-b[3]))
  table(join(dir,'index.tsv'),columns,rows.sort())
}
if (import.meta.main) await discover(...process.argv.slice(2,5))
