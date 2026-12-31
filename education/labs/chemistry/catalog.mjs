// Validate the recorded archive/live pairs before extracting any public tables.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,copyFileSync} from 'node:fs'
import {join,basename} from 'node:path'
import {hash,read,table} from '../crawl.mjs'
import {verify} from '../capture.mjs'
import {clean} from '../directories.mjs'
import {plain} from '../psych.mjs'
import {fields,comparison} from './fields.mjs'
import {compare as mentors} from './fang.mjs'
import {extract} from './expansion/extract.mjs'

const [dir,out,edition]=process.argv.slice(2)
assert(edition===undefined||edition==='expansion')
const parse=edition?extract:fields
const collection=basename(dir)
assert.equal(collection,'CC-MAIN-2026-51')
const inputs=name=>read(new URL((edition?'./expansion/':'./')+name+'.tsv',import.meta.url))
const load=name=>read(join(dir,name+'.tsv'))
const counts=new Map(inputs('scope').map(([domain])=>[domain,[0,0]]))
const selected=inputs('pages')
const schools=new Map(selected.map(([key,,school])=>[key,school]))
const receipts=load('captures')
const live=load('live')
const checks=new Map(live.map(([key,...r])=>[key,r]))
assert.deepEqual(receipts.map(r=>r.slice(0,2)).sort(),selected.map(r=>r.slice(0,2)).sort())
assert.deepEqual(live.map(r=>r[0]).sort(),selected.map(r=>r[0]).sort())
assert.equal(checks.size,selected.length)
const latest=new Map()
const chosen=new Set(selected.map(r=>r[1]))
assert.equal(chosen.size,selected.length)
const ranges=load('ranges')
const cluster=hash(readFileSync(join(dir,'cluster.idx')))
for(const [c,i,file,start,len,digest] of ranges){
  assert(c===collection && i===cluster && /^cdx-\d+\.gz$/.test(file))
  const block=readFileSync(join(dir,[file,start,len].join('.')))
  assert.equal(block.length,+len)
  assert.equal(hash(block),digest)
}
const index=load('index')
assert.equal(ranges.reduce((n,r)=>n+Number(r[6]),0),index.length)
for(const [host,url,time,...record] of index){
  counts.get(host)[0]++
  if(chosen.has(url) && (!latest.has(url)||latest.get(url)[1]<time))latest.set(url,[host,time,...record])
}
const institutions={
  bgsu:'Bowling Green State University',brown:'Brown University',caltech:'Caltech',
  cam:'University of Cambridge',gatech:'Georgia Tech',iu:'Indiana University Bloomington',
  mit:'MIT',msu:'Michigan State University',mtu:'Michigan Technological University',
  nu:'Northwestern University',ox:'University of Oxford',ubc:'University of British Columbia',
  ucla:'UCLA',uga:'University of Georgia',umich:'University of Michigan',
  umn:'University of Minnesota',unl:'University of Nebraska–Lincoln',
  ut:'University of Toronto',uw:'University of Wisconsin–Madison',wmu:'Western Michigan University'
}
const gaps=new Map([
  ['msu-maleczka','request interstitial'],['uw-sjin','loading placeholders'],
  ['uw-biochem','filter placeholder'],['uw-seneslab','empty main section'],
  ['uw-wickens','heading only'],['cam-pellegrini','no members in main text']
])
const text=bytes=>plain(clean(bytes.toString()))
const rows=[],pairs=[]
let fang
for(const [key,url,utc,c,warc,offset,size,gzipHash,digest,bodyHash] of receipts){
  const [domain,...indexed]=latest.get(url)
  counts.get(domain)[1]++
  assert.equal(c,collection)
  assert(warc.startsWith('https://data.commoncrawl.org/crawl-data/'+collection+'/segments/'))
  assert.deepEqual(indexed,[utc,warc.slice('https://data.commoncrawl.org/'.length),offset,size,digest],key)
  const prefix=join(dir,'pages',key)
  const gzip=readFileSync(prefix+'.'+utc.replace(/\D/g,'')+'.gz')
  assert.equal(gzip.length,+size)
  assert.equal(hash(gzip),gzipHash)
  const old=verify(gzip,url,utc,digest)
  assert.equal(hash(old),bodyHash)
  assert.equal(hash(readFileSync(prefix+'.archive')),bodyHash)
  const [at,liveHash,bytes]=checks.get(key)
  const now=liveHash==='-'?null:readFileSync(prefix+'.live')
  if(now){
    assert.equal(hash(now),liveHash)
    assert.equal(readFileSync(prefix+'.live.time','utf8'),at)
    assert.equal(bytes,old.equals(now)?'identical':'different')
  }else assert.equal(bytes,'uncompared')
  const status=!now?'uncompared':gaps.has(key)?'insufficient':text(old)===text(now)?'same':'changed'
  const institution=edition?schools.get(key):institutions[key.split('-')[0]]
  assert(institution)
  const before=parse(key,url,old.toString())
  const after=now?parse(key,url,now.toString()):null
  const links=before===null?[]:comparison(before,after)
  for(const row of links)rows.push([key,institution,...row])
  pairs.push([key,institution,at,liveHash,bytes,status,before?.length??'-',after?.length??'-',gaps.get(key)??'-'])
  if(key==='mtu-fang-members'){
    assert(now,'Two Fang rosters required for the mentor comparison')
    fang=mentors(old.toString(),now.toString())
  }
}
if(!edition)assert(fang)
mkdirSync(out,{recursive:true})
for(const file of ['ranges.tsv','captures.tsv'])copyFileSync(join(dir,file),join(out,file))
table(join(out,'coverage.tsv'),'domain eligible_captures selected',[...counts].map(([d,n])=>[d,...n]))
table(join(out,'comparisons.tsv'),'page institution fetched_utc html_sha256 html_bytes normalized_text directory_archive directory_live limitation',pairs.sort())
if(edition){
  table(join(out,'observations.tsv'),'page institution observed evidence person unit_or_label detail target_url',rows.sort())
}else{
  table(join(out,'directory.tsv'),'page institution observed evidence person role_or_section label target_url graduate_intake_2026_27',rows.sort())
  table(join(out,'fang-mentors.tsv'),'page observed section name role dates_and_notes mentors_as_listed',fang)
}
