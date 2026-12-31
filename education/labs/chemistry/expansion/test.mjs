import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {readdirSync,readFileSync} from 'node:fs'
import {read} from '../../crawl.mjs'
import {extract} from './extract.mjs'
import {build,riceChanges} from './lookup.mjs'

const dir=fileURLToPath(new URL('.',import.meta.url))
const rows=name=>read(join(dir,name+'.tsv'))
const observations=rows('observations'),groups=rows('groups')
const pages=rows('pages')
const roster=key=>observations.filter(r=>r[0]===key)
const keys=new Map(pages.map(([k,,school])=>[k,school]))
const n=(a,i)=>new Set(a.map(r=>r[i])).size
const hex=/^[a-f0-9]{64}$/

test('All sources join, with separate archive, same-address and supplemental checks',()=>{
  for(const file of readdirSync(dir).filter(s=>s.endsWith('.tsv'))){
    const lines=readFileSync(join(dir,file),'utf8').trimEnd().split('\n')
    for(const line of lines)assert.equal(line.split('\t').length,lines[0].split('\t').length,file)
  }
  const allKeys=[...rows('../../captures'),...rows('../captures'),...rows('captures')].map(r=>r[0])
  assert.equal(new Set(allKeys).size,allKeys.length)
  assert.equal(pages.length,147)
  assert.equal(n(pages,2),23)
  assert.deepEqual(rows('captures').map(r=>r.slice(0,2)).sort(),pages.map(r=>r.slice(0,2)).sort())
  assert.equal(rows('coverage').reduce((s,r)=>s+Number(r[2]),0),pages.length)
  const total=rows('ranges').reduce((s,r)=>s+Number(r[6]),0)
  assert.equal(total,27369)
  assert.equal(rows('coverage').reduce((s,r)=>s+Number(r[1]),0),total)
  for(const [,url,utc,c,warc,start,len,gzip,digest,body] of rows('captures')){
    assert(Date.parse(utc) && url.startsWith('https://') && +start>=0 && +len>0)
    assert(warc.startsWith('https://data.commoncrawl.org/crawl-data/'+c+'/segments/'))
    assert(hex.test(gzip) && hex.test(body) && /^[A-Z2-7]{32}$/.test(digest))
  }
  const checks=rows('comparisons')
  assert.deepEqual(checks.map(r=>r[0]).sort(),[...keys.keys()].sort())
  assert.deepEqual(['same','changed','uncompared'].map(s=>checks.filter(r=>r[5]===s).length),[94,50,3])
  for(const [key,school,at,h,bytes,status,a,b] of checks){
    assert.equal(keys.get(key),school)
    assert(Date.parse(at))
    if(status==='uncompared'){
      assert.equal(bytes,'uncompared')
      assert.equal(h,'-')
      assert(roster(key).every(r=>r[2]==='uncompared'))
    }else assert(hex.test(h))
    const data=roster(key)
    if(a!=='-')assert.equal(data.filter(r=>!r[2].startsWith('live')).length,+a,key)
    if(b!=='-')assert.equal(data.filter(r=>['both','live_only','live_uncompared'].includes(r[2])).length,+b,key)
  }
  for(const [name,offset] of [['regional-sources',2],['work-sources',0],['seminar-sources',1]]){
    for(const row of rows(name)){
      const [source,at,digest]=row.slice(offset)
      assert(source.startsWith('https://') && Date.parse(at) && hex.test(digest),source)
    }
  }
})
test('Match students across the Rice rosters without converting missing names to outcomes',()=>{
  const rice=riceChanges(observations)
  assert.deepEqual(rice,rows('rice'))
  assert.equal(rice.length,124)
  assert.deepEqual(['same','lab now listed','archive only'].map(s=>rice.filter(r=>r[4]===s).length),[101,18,5])
  assert.equal(rice.filter(r=>r[2]==='TBD').length,19)
  assert.equal(rice.filter(r=>r[3]==='TBD').length,1)
  assert(rice.filter(r=>r[4]==='archive only').every(r=>r[2]!=='TBD'))
  assert.throws(()=>riceChanges([...observations,roster('rice-grads')[0]]),/Ambiguous/)
  const h='<h3 id="phd">Ph.D. in Chemistry</h3><table><tr><th>Name</th><th>Email</th><th>Lab</th></tr><tr><td>Person</td><td>a@example.org</td><td data-label="Email">Smith</td></tr></table>'
  const extracted=extract('rice-grads','https://example.org/',h)
  assert.equal(extracted[0][2],'Smith')
  assert(!extracted.flat().some(s=>s.includes('@')))
  assert.throws(()=>extract('rice-grads','https://example.org/',h.replace('>Lab<','>Office<')))
})
test('Georgia keeps simultaneous affiliations, near names and two kinds of evidence',()=>{
  const georgia=groups.filter(r=>r[0]==='University of Georgia')
  assert.equal(georgia.length,48)
  assert.equal(georgia.filter(r=>r[3]==='uga-postgrad').length,7)
  assert.equal(georgia.filter(r=>r[3]==='uga-bmb').length,13)
  assert.equal(roster('uga-postgrad').length,83)
  assert.equal(georgia.reduce((n,r)=>n+(r[4]==='-'?0:r[4].split(' | ').length),0),87)
  assert.deepEqual(georgia.filter(r=>r[4].includes('Sree Hari Seenivasan')).map(r=>r[1]),['Moremen Lab','Wells Lab'])
  assert.equal(georgia.filter(r=>/^Woods? Lab$/.test(r[1])).length,2)
})
test('Separate facilities, unknown placements, degree lines and group evidence',()=>{
  assert.equal(roster('byu-faculty').filter(r=>r[3]==='facility').length,4)
  assert.equal(groups.filter(r=>r[3]==='byu-faculty').length,32)
  assert.equal(roster('case-students').filter(r=>r[3]==='roster').length,63)
  assert.equal(roster('case-students').filter(r=>r[5]==='-').length,14)
  assert.equal(observations.filter(r=>r[3]==='doctorate').length,70)
  assert(!groups.some(r=>r[3].includes('degrees-awarded')||r[1]==='TBD'))
  for(const [key,school,,type,person,label,detail,dest] of observations){
    assert.equal(keys.get(key),school)
    assert(![person,label,detail,dest].some(s=>/\w@\w|mailto:/.test(s)),key)
    if(['facility','professional link','memorial link','engineering link'].includes(type))assert(!groups.some(r=>r[5]===dest))
  }
})
test('Dated offers, seminar identities and combined group index',()=>{
  const offers=rows('regional-pay')
  assert.deepEqual(offers.map(r=>r[2]),['2026','2027'])
  for(const r of offers){
    assert.equal(Number(r[6])*Number(r[7]),Number(r[8]))
    assert.equal((Number(r[9])/Number(r[8])).toFixed(2),r[10])
  }
  const seminars=rows('seminars'),supplement=new Set(rows('seminar-sources').map(r=>r[0]))
  assert.equal(seminars.length,12)
  assert.equal(n(seminars,5),11)
  for(const [key,,,person,,group,source] of seminars){
    assert(groups.some(r=>r[1]===group && r[3].split(' | ').includes(key) && r[4].split(' | ').includes(person)))
    assert(source==='-'||keys.has(source)||supplement.has(source),source)
  }
  assert.deepEqual(build(observations),groups)
  assert.equal(groups.length,214)
  assert.equal(n(groups,0),14)
  for(const [school,name,,refs,,url] of groups){
    assert(!/robotics|computer science/i.test(school+' '+name))
    for(const key of refs.split(' | '))assert.equal(keys.get(key),school)
    assert(url.startsWith('https://') || url.startsWith('http://'))
  }
  const combined=rows('../groups')
  assert.equal(combined.length,750)
  assert.deepEqual(combined.filter(r=>keys.has(r[3].split(' | ')[0])),groups)
})
