import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {read,hash} from '../../crawl.mjs'
import {fields} from './fields.mjs'
import {comparison} from '../fields.mjs'

const dir=new URL('.',import.meta.url)
const rows=name=>read(new URL(name+'.tsv',dir))
const work=rows('work'),review=rows('review'),groups=rows('../groups'),directory=rows('directory')
const pages=new Map(rows('pages').map(([k,u,i])=>[k,[u,i]]))
const supplement=new Map(rows('supplement').map(([k,i,u,,sha])=>[k,[u,i,sha]]))
const archived=rows('captures'),comparisons=rows('comparisons')
const prior=rows('../expansion/captures')
const hex=/^[a-f0-9]{64}$/
const distinct=(data,i)=>new Set(data.map(r=>r[i])).size
const byGroup=(school,name)=>groups.filter(r=>r[0]===school && r[1]===name)

test('One reviewed archive per original lead, with independent decisions and exact ranges',()=>{
  const known=new Map(rows('../../leads').map(([,,url,...r])=>[url,r.slice(0,5)]))
  const receipts=new Map(archived.map(r=>[r[0],r]))
  assert.equal(known.size,146)
  assert.equal(review.length,146)
  assert.equal(distinct(review,9),146)
  for(const [key,first,,,phrase,,decision,label,extra,url,school] of review){
    assert.deepEqual(pages.get(key),[url,school])
    const [,address,utc,,warc,start,len,,sha]=receipts.get(key)
    assert.equal(address,url)
    assert.deepEqual([utc,warc.slice('https://data.commoncrawl.org/'.length),start,len,sha],known.get(url))
    assert(phrase && phrase!=='-')
    assert.equal(first==='uncertain',extra!=='-')
    if(extra!=='-')for(const u of extra.split(' | '))assert(work.some(r=>r[0]===school&&r[1]===label&&r[6]===u),u)
    const match=byGroup(school,label)
    if(['existing','include'].includes(decision))assert.equal(match.length,1,key)
    else assert(!match.length,key)
  }
  assert.deepEqual(['include','existing','other','service','uncertain'].map(s=>review.filter(r=>r[6]===s).length),[60,3,73,9,1])
})
test('Source ledgers agree. Paired checks, work-only sources and live directories are distinct',()=>{
  for(const file of readdirSync(dir).filter(s=>s.endsWith('.tsv'))){
    const lines=readFileSync(new URL(file,dir),'utf8').trimEnd().split('\n')
    for(const line of lines)assert.equal(line.split('\t').length,lines[0].split('\t').length,file)
    assert.equal(new Set(lines).size,lines.length,file)
  }
  const all=[...rows('../../captures'),...rows('../captures'),...prior,...archived]
  assert.equal(all.length,distinct(all,0))
  assert.equal(distinct(all,7),all.length)
  assert.equal(pages.size,227)
  assert.deepEqual(archived.map(r=>r[0]).sort(),[...pages.keys()].sort())
  assert.deepEqual(comparisons.map(r=>r[0]).sort(),[...pages.keys()].sort())
  assert.equal(rows('coverage').reduce((n,r)=>n+(+r[1]),0),rows('ranges').reduce((n,r)=>n+(+r[6]),0))
  for(const [key,url,utc,c,warc,start,len,gzip,sha1,html] of archived){
    assert.equal(pages.get(key)[0],url)
    assert(warc.startsWith('https://data.commoncrawl.org/crawl-data/'+c+'/segments/'))
    assert(Date.parse(utc)&& +start>=0 && +len>0 && hex.test(gzip)&&hex.test(html)&&/^[A-Z2-7]{32}$/.test(sha1))
  }
  const receipts=new Map(all.map(r=>[r[0],r]))
  const checked=new Map(comparisons.map(r=>[r[0],r]))
  for(const [key,school,at,digest,bytes,status,a,b] of comparisons){
    assert(Date.parse(at)&&school===pages.get(key)[1])
    if(status==='uncompared'){
      assert.equal(digest,'-')
      assert.equal(bytes,'uncompared')
      assert(rows('gaps').some(r=>r[0]===pages.get(key)[0]))
    }else assert.match(digest,hex)
    const found=directory.filter(r=>r[0]===key)
    assert.equal(found.filter(r=>!r[2].startsWith('live')).length,+a,key)
    if(b!=='-')assert.equal(found.filter(r=>['live_only','live_uncompared','both'].includes(r[2])).length,+b,key)
  }
  for(const [school,,,role,what,limit,url,locator,date,,sha,key,side] of work){
    assert(school&&role&&what&&limit&&locator&&Date.parse(date))
    assert.equal(sha==='-',side==='indexed')
    if(sha!=='-')assert.match(sha,hex)
    if(side==='archive'||side==='live'){
      assert.equal(receipts.get(key)[1],url)
      assert.equal(side==='archive'?receipts.get(key)[9]:checked.get(key)[3],sha,key)
    }else if(key.startsWith('work-'))assert.equal(key,'work-'+hash(url+'\t'+sha).slice(0,12))
    else assert.deepEqual(supplement.get(key),[url,school,sha])
  }
})
test('A roster change, an explicit closure and a missing site are different observations',()=>{
  assert.deepEqual(directory.filter(r=>r[0]==='lead-ismagilovlab-caltech'&&r[5]==='Matt Cooper').map(r=>[r[2],r[6]]),
    [['archive_only','Graduate student, Biochemistry & Molecular Biophysics'],['live_only','Staff Research Scientist, Sequencing and AI']])
  assert.equal(byGroup('Caltech','Tirrell Lab')[0][2],'closed spring 2025')
  assert(!byGroup('Michigan State University','Comm Tech Lab').length)
  assert.equal(review.find(r=>r[0]==='lead-commtechlab-msu')[6],'other')
  assert.equal(byGroup('Caltech','David Chan Research Group').length,1)
  assert.equal(byGroup('Caltech','Garnet Chan Group').length,1)
  assert.equal(byGroup('Virginia Commonwealth University','Xuewei Wang')[0][3].split(' | ').length,2)
  assert.equal(byGroup('University of Rochester','Bren Research Group').length,1)
  assert(!byGroup('University of Rochester','Bren Group').length)
  assert(!byGroup('Rice University','Kürti').length)
  assert(!byGroup('North Carolina A&T State University','Analytical Services Laboratory').length)
})
test('Do not count navigation, facilities, repeated labels or an absent roster as new labs or departures',()=>{
  const url='https://example.edu/'
  const links=fields('cc-rochester',url,'<a href="/1">Example Research Group</a>'.repeat(3)+'<a href="/2">Laser Raman Facility</a>')
  assert.equal(links.length,1)
  assert.equal(comparison(links,[])[0][0],'uncompared')
  assert.equal(fields('web-columbia',url,'<nav><a href="/1">Zucker Lab</a></nav><h2><a href="/2">Zuker Lab</a></h2>')[0][1],'Zuker Lab')
  assert.equal(fields('web-rochester-staff',url,'<h3 class="h2">White Group</h3><table><tbody></tbody></table></main>').length,0)
  assert.equal(directory.filter(r=>r[0]==='cc-uic-staff').length,8)
  assert.equal(directory.filter(r=>r[0]==='web-rochester-staff').length,147)
})
test('Every lookup key resolves at its institution, including papers shared across schools',()=>{
  const sources=new Set(), earlier=new Set()
  const track=(key,school)=>sources.add(key+'\t'+school)
  for(const [key,school] of rows('../comparisons')){
    track(key,school)
    earlier.add(key)
  }
  for(const [key,,school] of rows('../expansion/pages')){
    track(key,school)
    earlier.add(key)
  }
  for(const [key,[,school]] of pages)track(key,school)
  for(const [key,[,school]] of supplement)track(key,school)
  for(const [school,,,,,,,,,,,key] of work)if(/^work-[a-f0-9]{12}$/.test(key))track(key,school)
  for(const [school,,,keys] of groups){
    for(const k of keys.split(' | '))assert(sources.has(k+'\t'+school),school+' / '+k)
  }
  const added=groups.filter(r=>!earlier.has(r[3].split(' | ')[0]))
  assert.equal(groups.length-added.length,317)
  assert.equal(added.length,433)
  assert.equal(distinct(added,0),56)
  assert.equal(added.filter(r=>r[3].startsWith('lead-')).length,60)
  assert.equal(added.filter(r=>r[3].split(' | ').some(k=>pages.has(k))).length,195)
  assert.equal(rows('coverage').reduce((sum,r)=>sum+Number(r[1]),0),2369664)
  assert.equal(rows('coverage').reduce((sum,r)=>sum+Number(r[2]),0),13006)
  assert.deepEqual(['same','changed','insufficient','uncompared'].map(s=>comparisons.filter(r=>r[5]===s).length),[174,26,3,24])
  assert.equal(fields('cc-rochester','https://example.edu/','<a href="http://">Broken Research Group</a>').length,0)
})
test('The work ledger distinguishes reported roles, hiring terms and indexed copies',()=>{
  assert.equal(work.length,268)
  assert.equal(distinct(work,6),180)
  assert.equal(work.filter(r=>r[12]==='indexed').length,7)
  assert.equal(byGroup('Haverford College','Helen White')[0][2],'profile says unavailable for new students')
  assert.equal(byGroup('Haverford College','Daly Lab')[0][3].split(' | ').length,2)
  const people=work.filter(r=>r[2].includes('Winesett'))
  assert(people.some(r=>r[9]==='publication'&&r[5].includes('writing')))
  assert(people.some(r=>r[12]==='indexed'&&r[4].includes('trained')))
  assert(work.some(r=>r[2]==='Danielle Smith'&&r[4].includes('$500')&&r[5].includes('consumables')))
})
