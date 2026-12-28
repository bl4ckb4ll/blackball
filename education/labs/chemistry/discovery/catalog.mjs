// Generate dated evidence, keeping web-only observations separate from paired pages.
import {readFileSync,copyFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {hash,read,table} from '../../crawl.mjs'
import {verify} from '../../capture.mjs'
import {clean} from '../../directories.mjs'
import {plain} from '../../psych.mjs'
import {comparison} from '../fields.mjs'
import {fields} from './fields.mjs'

const [dir,out]=process.argv.slice(2)
const source=name=>read(new URL(name+'.tsv',import.meta.url))
const cached=name=>read(join(dir,name+'.tsv'))
const collection='CC-MAIN-2026-51'
const manifest=source('pages')
const schools=new Map(manifest.map(([key,,school])=>[key,school]))
const captures=cached('captures'), pairs=cached('live')
const live=new Map(pairs.map(([key,...rest])=>[key,rest]))
const probes=new Map(source('review').map(([key,,,,locator])=>[key,locator]))
const leadRows=source('../../leads').map(([domain,,url,...rest])=>[domain,url,...rest.slice(0,5)])
const coverage=cached('coverage'),ranges=cached('ranges'),index=cached('index')
const total=(r,i)=>r.reduce((n,x)=>n+Number(x[i]),0)
assert.deepEqual(coverage.map(r=>r[0]),source('scope').map(r=>r[0]))
assert.equal(total(coverage,1),total(ranges,6))
assert.equal(total(coverage,2)+leadRows.length,index.length)
const cluster=hash(readFileSync(join(dir,'cluster.idx')))
for(const [c,sha,file,start,length,digest] of ranges){
  assert(c===collection && sha===cluster && /^cdx-\d+\.gz$/.test(file))
  const block=readFileSync(join(dir,[file,start,length].join('.')))
  assert.equal(block.length,+length)
  assert.equal(hash(block),digest)
}
const latest=new Map()
for(const row of index)if(!latest.has(row[1])||latest.get(row[1])[2]<row[2])latest.set(row[1],row)
for(const row of leadRows)assert.deepEqual(latest.get(row[1]),row)
assert.deepEqual(manifest.map(r=>r.slice(0,2)).sort(),captures.map(r=>r.slice(0,2)).sort())
assert.deepEqual([...schools.keys()].sort(),pairs.map(r=>r[0]).sort())
const normalized=html=>plain(clean(html.toString()))
const links=[],checks=[]
const gaps=new Map([['cc-cedars-paper','title and reconnect notice'],
  ['lead-kennedylab-caltech','generic title'],['lead-kaushallab-mtu','title only']])
const html=(key,side)=>readFileSync(join(dir,'pages',key+'.'+side))
function observe(key,url,school,before,after){
  const a=before?fields(key,url,before):[], b=after?fields(key,url,after):[]
  for(const row of comparison(a,b))links.push([key,school,...row])
  return [a.length,b.length]
}
for(const [key,url,utc,c,warc,start,size,gzipHash,digest,bodyHash] of captures){
  const [, ,stamp,file,...position]=latest.get(url)
  assert.equal(c,collection)
  assert.deepEqual([utc,warc,start,size,digest],[stamp,'https://data.commoncrawl.org/'+file,...position])
  const gzip=html(key,utc.replace(/\D/g,'')+'.gz')
  assert.equal(gzip.length,+size)
  assert.equal(hash(gzip),gzipHash)
  const a=verify(gzip,url,utc,digest)
  assert.equal(hash(a),bodyHash)
  assert.equal(hash(html(key,'archive')),bodyHash)
  const [at,liveHash,bytes]=live.get(key)
  const b=liveHash==='-'?null:html(key,'live')
  if(b){
    assert.equal(hash(b),liveHash)
    assert.equal(html(key,'live.time').toString(),at)
  }
  assert.equal(bytes,!b?'uncompared':a.equals(b)?'identical':'different')
  const old=normalized(a),now=b?normalized(b):''
  if(probes.has(key))assert(old.includes(probes.get(key)),key)
  const status=!b?'uncompared':gaps.has(key)||!now||!old?'insufficient':old===now?'same':'changed'
  const [countA,countB]=observe(key,url,schools.get(key),a,b)
  checks.push([key,schools.get(key),at,liveHash,bytes,status,countA,b?countB:'-',
    probes.has(key)&&b?now.includes(probes.get(key))?'present':'absent':'-',gaps.get(key)??'-'])
}
const supplemental=cached('supplement')
assert.deepEqual(supplemental.map(r=>r.slice(0,3)),source('supplement').map(r=>r.slice(0,3)))
for(const [key,school,url,at,sha] of supplemental){
  if(sha==='-')continue
  assert(!latest.has(url),url)
  const body=html(key,'live')
  assert.equal(hash(body),sha)
  assert.equal(html(key,'live.time').toString(),at)
  observe(key,url,school,null,body)
}
mkdirSync(out,{recursive:true})
for(const name of ['captures','coverage','ranges','supplement'])copyFileSync(join(dir,name+'.tsv'),join(out,name+'.tsv'))
table(join(out,'comparisons.tsv'),'page institution fetched_utc html_sha256 html_bytes normalized_text directory_archive directory_live review_phrase_live limitation',checks.sort())
table(join(out,'directory.tsv'),'page institution observed evidence label person role target_url locator',links.sort())
