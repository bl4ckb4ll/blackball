import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {verify} from './capture.mjs'
import {ranges,read,entries} from './crawl.mjs'
import {extract} from './directories.mjs'

const base=new URL('./',import.meta.url)
const rows=name=>read(new URL(name+'.tsv',base))
const captures=rows('captures'), directory=rows('directory')
const keys=new Set(captures.map(r=>r[0]))
const url='https://test.example/'
const date='2026-12-02T12:00:00Z'
test('Index ranges include the block before the first matching subdomain, including a shard boundary',()=>{
  const index=['edu,mi)/ 1','edu,mit,abc)/ 1','edu,mit,xyz)/ 1','edu,mitchell)/ 1','edu,mo)/ 1']
    .map((k,i)=>[k,i<2?'cdx-00001.gz':'cdx-00002.gz',i*10,10,i].join('\t')).join('\n')
  assert.deepEqual(ranges(index,['mit.edu']).map(r=>[r.offset,r.length]),[[0,20],[20,10]])
  const block=gzipSync(['https://dept.mit.edu/','https://mit.edu.example/','https://mit.edu/?x=1','https://mitchell.edu/']
    .map(u=>'key 20261202120000 '+JSON.stringify({url:u,status:'200',mime:'text/html'})).join('\n'))
  assert.deepEqual(entries(block,['mit.edu']).map(r=>r[1]),['https://dept.mit.edu/'])
})
test('Archive body, timestamp, URL, response type and completeness are independently checked',()=>{
  // SHA-1 of "abc" in Common Crawl's base32 encoding.
  const digest='VGMT4NSHA2AWVOR6EVYXQUGCNSONBWE5'
  const http='HTTP/1.1 200 OK\r\nContent-Type: text/html\r\n\r\nabc'
  const raw=['WARC/1.0','WARC-Type: response','WARC-Target-URI: '+url,'WARC-Date: '+date,
    'WARC-Payload-Digest: sha1:'+digest,'Content-Length: '+http.length,'',http,'',''].join('\r\n')
  const check=s=>verify(gzipSync(s),url,date,digest).toString()
  assert.equal(check(raw),'abc')
  for (const [a,b] of [['abc','abd'],[date,date.replace('12:','13:')],[url,url+'x'],['200','404'],
    ['response','revisit'],['WARC/1.0','WARC/1.0\r\nWARC-Truncated: length']])
    assert.throws(()=>check(raw.replace(a,b)))
})
test('A surviving FAQ cannot create a job listing and changed layouts fail closed',()=>{
  const faq='<h3>Predoctoral Researchers</h3><p>Interview process</p>'
  const card='<a class="career" href="/predoc"><h4 class="location">Cambridge</h4><h3 class="job-title">Predoctoral Researcher</h3></a>'
  assert.deepEqual(extract('mit-blueprint',url,faq),[])
  assert.deepEqual(extract('mit-blueprint',url,card+faq),[['Predoctoral Researcher','Cambridge',url+'predoc']])
  assert.throws(()=>extract('mit-blueprint',url,card.replace('job-title','broken')))
  assert.throws(()=>extract('cmu-robotics',url,'<title>Research</title>'))
  assert.deepEqual(rows('job-listings').filter(r=>r[1]==='archive_only').map(r=>r[2]).sort(),
    ['Policy and Research Manager, Education Initiatives','Predoctoral Researcher'])
})
test('Edition joins, coverage, source digests and failure states',()=>{
  for(const file of readdirSync(base).filter(f=>f.endsWith('.tsv'))){
    const [head,...body]=readFileSync(new URL(file,base),'utf8').trimEnd().split('\n')
    for(const row of body) assert.equal(row.split('\t').length,head.split('\t').length,file)
  }
  assert.equal(keys.size,60)
  assert.equal(keys.size,captures.length)
  const pages=['pages','pages-2025','pages-2021'].flatMap(rows)
  assert.deepEqual(pages.sort(),captures.map(r=>r.slice(0,2)).sort())
  for(const [key,src,utc,c,warc,start,size,gzip,sha1,html] of captures) {
    assert(warc.startsWith('https://data.commoncrawl.org/crawl-data/'+c+'/segments/'))
    assert(!isNaN(Date.parse(utc)) && +start>=0 && +size>0 && /^https:/.test(src),key)
    assert.match(sha1,/^[A-Z2-7]{32}$/)
    for(const digest of [gzip,html]) assert.match(digest,/^[a-f0-9]{64}$/)
  }
  const checks=rows('comparisons')
  assert.deepEqual(checks.map(r=>r[0]).sort(),[...keys].sort())
  assert.equal(checks.filter(r=>r[4]==='same'||r[4]==='changed').length,49)
  const records=['directory','faculty-links','facilities','job-listings'].flatMap(rows)
  for (const [key,,sha,raw,text,before,after] of checks) {
    assert.equal(sha==='-',raw==='uncompared')
    const matched=records.filter(r=>r[0]===key)
    if(before!=='-')assert.equal(matched.filter(r=>r[1]!=='live_only').length,+before,key)
    if(after!=='-')assert.equal(matched.filter(r=>['both','live_only'].includes(r[1])).length,+after,key)
    if(['unusable','uncompared'].includes(text))assert(matched.every(r=>r[1]==='uncompared'))
  }
  for (const [key] of records)assert(keys.has(key))
  for (const [,src] of rows('work'))assert(keys.has(src)||src.startsWith('https://'),src)
  assert.equal(rows('coverage').reduce((s,r)=>s+(+r[3]),0),keys.size)
  assert.equal(new Set(rows('leads').map(r=>r[1])).size,146)
})
test('Preserve shared URLs, repeated observations, and multiple roles',()=>{
  assert.equal(directory.length,204)
  assert.equal(new Set(directory.map(r=>r.slice(2).join('\t'))).size,198)
  assert.equal(directory.filter(r=>r[4]==='http://ciqm.harvard.edu/').length,3)
  assert(directory.some(r=>r[4]==='-'&&r[5]==='Seth Norrholm | Tanja Jovanovic'))
  assert(directory.some(r=>r[5]==='Daron Acemoglu (director) | David Autor (co-director)'))
  assert.equal(rows('facilities').length,61)
  assert(!rows('faculty-links').some(r=>r[0]==='dmse-peter-b-houk'))
  assert(rows('work').some(r=>r[1]==='dmse-peter-b-houk'))
  const roster=rows('gibson-people')
  assert.equal(new Set(roster.map(r=>r[0])).size,25)
  assert.equal(roster.filter(r=>r[1]==='former PhD student').length,17)
  assert.equal(roster.filter(r=>r[2]!=='unknown').length,7)
})
test('Every CMU card has one reviewed comparison, including unresolved cases',()=>{
  const cmu=directory.filter(r=>r[0]==='cmu-robotics'), review=rows('cmu-comparison')
  assert.deepEqual(cmu.map(r=>r.slice(3)).sort(),review.map(r=>r.slice(0,3)).sort())
  assert.equal(cmu.filter(r=>r[2]==='collaborating lab').length,6)
  assert.equal(review.filter(r=>r[5]==='card_with_person').length,47)
  assert.equal(review.filter(r=>r[5]==='card_by_name').length,2)
  assert(review.some(r=>r[0]==='Robotic Exploration Lab'&&r[5]==='different_person'))
  for(const r of review) if(r[5].startsWith('card_')) assert(r[7].startsWith('https://www.ri.cmu.edu/research/'))
})
