import assert from 'node:assert/strict'
import {readFileSync,existsSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,basename} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {read, request, cached, hash, pool, table} from './crawl.mjs'

function payloadDigest(bytes) {
  const bits = [...createHash('sha1').update(bytes).digest()].map(b=>b.toString(2).padStart(8,'0')).join('')
  return bits.match(/.{5}/g).map(b=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[parseInt(b,2)]).join('')
}
function split(bytes) {
  const i = bytes.indexOf('\r\n\r\n')
  assert(i>0)
  return [bytes.subarray(0,i).toString(),bytes.subarray(i+4)]
}
export function verify(bytes,url,utc,digest) {
  const [warc,rest] = split(gunzipSync(bytes,{maxOutputLength:10_000_000}))
  const fields = new Map(warc.split('\r\n').slice(1).map(s=>[s.split(':')[0].toLowerCase(),s.slice(s.indexOf(':')+1).trim()]))
  assert(/^WARC\/1\.[01]/.test(warc))
  assert.equal(fields.get('warc-type'),'response')
  assert(!fields.has('warc-truncated'))
  assert.equal(fields.get('warc-target-uri'),url)
  assert.equal(fields.get('warc-date'),utc)
  assert.equal(fields.get('warc-payload-digest'),'sha1:'+digest)
  const n=Number(fields.get('content-length'))
  assert.equal(rest.length,n+4)
  assert.equal(rest.subarray(n).toString(),'\r\n\r\n')
  const [http,body] = split(rest.subarray(0,n))
  assert(/^HTTP\/\S+ 200\b/.test(http) && /^Content-Type: ?text\/html\b/im.test(http))
  assert.equal(payloadDigest(body),digest)
  return body
}
async function capture(dir,pages,mode) {
  const collection=basename(dir)
  assert(/^CC-MAIN-\d{4}-\d{2}$/.test(collection))
  const targets=new Map(read(pages).map(([key,url])=>[url,key]))
  assert.equal(new Set(targets.values()).size,read(pages).length)
  const index=new Map()
  for (const row of read(join(dir,'index.tsv'))) {
    const url=row[1]
    if (targets.has(url) && (!index.has(url)||row[2]>index.get(url)[2])) index.set(url,row)
  }
  const out = join(dir,'pages')
  mkdirSync(out,{recursive:true})
  const receipts=[], pending=[]
  await pool([...targets],4,async([url,key])=>{
    assert(/^[a-z0-9-]+$/.test(key) && /^https?:\/\//.test(url))
    assert(index.has(url),url)
    const [, ,utc,file,start,size,digest]=index.get(url)
    assert(file.startsWith('crawl-data/'+collection+'/segments/') && /^[-a-zA-Z0-9./]+\.warc\.gz$/.test(file))
    assert(+size>0 && +size<4_000_000 && Number.isSafeInteger(+start) && +start>=0)
    const warc='https://data.commoncrawl.org/'+file
    const prefix=join(out,key)
    const filePath=prefix+'.'+utc.replace(/\D/g,'')+'.gz'
    const bytes=existsSync(filePath)?readFileSync(filePath):await request(warc,+start,+size)
    assert.equal(bytes.length,+size)
    const body=verify(bytes,url,utc,digest)
    cached(filePath,bytes)
    cached(prefix+'.archive',body)
    const receipt=[key,url,utc,collection,warc,start,size,hash(bytes),digest,hash(body)]
    receipts.push(receipt)
    pending.push({key,url,prefix,body})
  })
  table(join(dir,'captures.tsv'),'page source_url capture_utc collection warc_url offset compressed_bytes gzip_sha256 payload_sha1_base32 html_sha256',receipts.sort())
  if(mode!=='--live') return
  // Explicit selection only. Never follow a link or redirect found in the archive.
  const live=[]
  for(const {key,url,prefix,body} of pending.sort((a,b)=>a.key.localeCompare(b.key))) {
    const path=prefix+'.live'
    if (!url.startsWith('https://')) {
      live.push([key,new Date().toISOString(),'-','uncompared'])
      continue
    }
    if (!existsSync(path)) {
      try {
        const html=await request(url)
        assert(/<html\b/i.test(html.toString()))
        cached(path+'.time',new Date().toISOString())
        cached(path,html)
      } catch(error) {
        console.error(key,error.message.slice(-130))
        live.push([key,new Date().toISOString(),'-','uncompared'])
        continue
      }
    }
    const html=readFileSync(path)
    live.push([key,readFileSync(path+'.time','utf8'),hash(html),html.equals(body)?'identical':'different'])
  }
  table(join(dir,'live.tsv'),'page fetched_utc html_sha256 html_bytes',live)
}
if(import.meta.main) await capture(...process.argv.slice(2))
