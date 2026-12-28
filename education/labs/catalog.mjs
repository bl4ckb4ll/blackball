// Build into a fresh output directory. No network or inference about lab status.
import {readFileSync, mkdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {read, hash, table} from './crawl.mjs'
import {verify} from './capture.mjs'
import {plain} from './psych.mjs'
import {clean, extract} from './directories.mjs'

const [cache,out,...collections]=process.argv.slice(2)
assert(collections.length>0)
mkdirSync(out,{recursive:true})
const captures=[],ranges=[],comparisons=[],directory=[],facilities=[],fields=[],leads=[],coverage=[]
const headers = p=>readFileSync(p,'utf8').split('\n')[0].replaceAll('\t',' ')
const same = (a,b)=>a.join('\t')===b.join('\t')
const noBody = (h)=>/_Incapsula_Resource|An invalid vocabulary is selected/i.test(h)
const text = h => plain(clean(h))
const jobs=[]
const reviewed = new Set()
for (const collection of collections) {
  const dir=join(cache,collection)
  const live=new Map(read(join(dir,'live.tsv')).map(([key,...e])=>[key,e]))
  const blocks=read(join(dir,'ranges.tsv'))
  const digest=hash(readFileSync(join(dir,'cluster.idx')))
  for (const row of blocks) {
    const [c,idx,file,start,size,sha]=row
    assert(c===collection && idx===digest)
    assert.equal(hash(readFileSync(join(dir,file+'.'+start+'.'+size))),sha)
    ranges.push(row)
  }
  const index=read(join(dir,'index.tsv'))
  assert.equal(index.length,blocks.reduce((n,b)=>n+Number(b[6]),0))
  const pages=read(join(dir,'captures.tsv'))
  const domains=read(new URL(collection===collections[0]?'./scope.tsv':'./scope-history.tsv',import.meta.url))
  const domainCounts=new Map(domains.map(([domain])=>[domain,0]))
  const indexed=new Set()
  const selection=new Set(pages.map(r=>r[1]))
  const hosts=new Map()
  for (const [domain,url,utc,path,offset,size,sha1] of index) {
    assert(domainCounts.has(domain),domain)
    domainCounts.set(domain,domainCounts.get(domain)+1)
    if (selection.has(url)) indexed.add([url,utc,path,offset,size,sha1].join('\t'))
    if(collection!==collections[0]) continue
    const u=new URL(url)
    const host=u.hostname.replace(/^www\./,'')
    const label=host.split('.')[0]
    if (host.includes('.clubs.') || !/^[a-z][a-z0-9-]*(?:lab|labs|group)$/.test(label) ||
        /^(?:gitlab|gitlabs|matlab|collab|group|workinggroup|usergroup|printlab|computerlab)$/.test(label)) continue
    // Keep one short, public entry point per host. No automatic live visits.
    if (!/^\/(?:(?:index\.html?|home|about(?:-us)?|people|team|research|members|publications|projects|group|contact|lab-members)\/?)?$/i.test(u.pathname)) continue
    const prior=hosts.get(host)
    if(!prior || u.pathname.length<prior.len || (u.pathname.length===prior.len && utc>prior.row[3]))
      hosts.set(host,{len:u.pathname.length,row:[domain,host,url,utc,path,offset,size,sha1]})
  }
  for (const [domain,n] of domainCounts)
    coverage.push([collection,domain,n,pages.filter(r=>new URL(r[1]).hostname===domain||new URL(r[1]).hostname.endsWith('.'+domain)).length])
  const selectedHosts=new Set([...selection].map(url=>new URL(url).hostname.replace(/^www\./,'')))
  for(const [host,{row}] of hosts) if(!selectedHosts.has(host)) leads.push(row)
  for (const receipt of pages) {
    const [key,url,utc,c,warc,start,size,gzipHash,sha1,htmlHash]=receipt
    assert(c===collection && !reviewed.has(key))
    reviewed.add(key)
    assert(indexed.has([url,utc,warc.replace('https://data.commoncrawl.org/',''),start,size,sha1].join('\t')),key)
    const prefix=join(dir,'pages',key)
    const bytes=readFileSync(prefix+'.'+utc.replace(/\D/g,'')+'.gz')
    assert.equal(bytes.length,+size)
    assert.equal(hash(bytes),gzipHash)
    const body=verify(bytes,url,utc,sha1)
    assert.equal(hash(body),htmlHash)
    const old=body.toString()
    const [at,liveHash,raw]=live.get(key)
    const now=liveHash==='-'?null:readFileSync(prefix+'.live')
    if(now){
      assert.equal(hash(now),liveHash)
      assert.equal(readFileSync(prefix+'.live.time','utf8'),at)
      assert.equal(raw,now.equals(body)?'identical':'different')
    } else assert.equal(raw,'uncompared')
    const fresh=now?.toString()
    const comparable=now && key!=='cmu-drop-grads' && !noBody(old) && !noBody(fresh) && text(old).length>80 && text(fresh).length>80
    const before=extract(key,url,old)
    const after=comparable?extract(key,url,fresh):null
    const usable=after && (after.length>0 || key.startsWith('dmse-') && before.length===0)
    if(before && !key.startsWith('dmse-')) assert(before.length>0,'No entries parsed for '+key)
    const compare=!comparable?(now?'unusable':'uncompared'):text(old)===text(fresh)?'same':'changed'
    const rows=key==='mit-blueprint'?jobs:key==='mtu-engineering'?facilities:key.startsWith('dmse-')?fields:directory
    const append=(r,match)=>rows.push([key,match,...r])
    for(const row of before??[]) append(row,!usable?'uncompared':after.some(r=>same(r,row))?'both':'archive_only')
    if(usable) for(const row of after) if(!before.some(r=>same(r,row))) append(row,'live_only')
    comparisons.push([key,at,liveHash,raw,compare,before?.length??'-',usable?after.length:'-'])
    captures.push(receipt)
  }
}
const base=join(cache,collections[0])
for (const [name,rows] of [['ranges',ranges],['captures',captures]])
  table(join(out,name+'.tsv'),headers(join(base,name+'.tsv')),rows)
table(join(out,'comparisons.tsv'),'page checked_utc live_html_sha256 html_bytes normalized_text archive_entries live_entries',comparisons)
table(join(out,'coverage.tsv'),'collection domain eligible_captures selected',coverage)
const linked=new Set([...directory,...fields,...facilities].filter(r=>r[4]!=='-').map(r=>new URL(r[4]).hostname.replace(/^www\./,'')))
table(join(out,'leads.tsv'),'domain host source_url capture_utc filename offset compressed_bytes payload_sha1_base32 linked_host',
  leads.sort().map(row=>[...row,linked.has(row[1])?'yes':'no']))
const columns='page observed source_label name target_url listed_people'
table(join(out,'directory.tsv'),columns,directory)
table(join(out,'faculty-links.tsv'),columns,fields)
table(join(out,'facilities.tsv'),columns+' room',facilities)
table(join(out,'job-listings.tsv'),'page observed title location target_url',jobs)
