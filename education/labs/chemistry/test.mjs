import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {read} from '../crawl.mjs'
import {comparison,fields} from './fields.mjs'
import {roster} from './fang.mjs'

const dir=fileURLToPath(new URL('.',import.meta.url))
const rows=name=>read(join(dir,name+'.tsv'))
const pages=new Map(rows('pages'))
const directory=rows('directory'),combined=rows('groups')
const groups=combined.filter(r=>r[3].split(' | ').every(key=>pages.has(key)))
const hex=/^[a-f0-9]{64}$/
const distinct=(rows,col)=>new Set(rows.map(r=>r[col])).size

test('Every page, name and secondary check has a source',()=>{
  for(const name of readdirSync(dir).filter(s=>s.endsWith('.tsv'))){
    const lines=readFileSync(join(dir,name),'utf8').trimEnd().split('\n')
    const width=lines[0].split('\t').length
    for(const line of lines)assert.equal(line.split('\t').length,width,name)
  }
  const captures=rows('captures'),checks=rows('comparisons')
  assert.equal(pages.size,88)
  assert.equal(distinct(checks,1),20)
  assert.deepEqual(captures.map(r=>r.slice(0,2)).sort(),[...pages].sort())
  assert.deepEqual(checks.map(r=>r[0]).sort(),[...pages.keys()].sort())
  for(const [,url,utc,c,warc,start,len,gzip,sha1,body] of captures){
    assert(url.startsWith('https://') && warc.startsWith('https://data.commoncrawl.org/crawl-data/'+c+'/segments/'))
    assert(Date.parse(utc) && +start>=0 && +len>0)
    assert.match(gzip,hex)
    assert.match(body,hex)
    assert.match(sha1,/^[A-Z2-7]{32}$/)
  }
  assert.equal(rows('coverage').reduce((n,r)=>n+Number(r[2]),0),pages.size)
  assert.equal(rows('coverage').reduce((n,r)=>n+Number(r[1]),0),63184)
  assert.equal(rows('ranges').reduce((n,r)=>n+Number(r[6]),0),63184)
  assert.equal(checks.filter(r=>r[5]==='same').length,40)
  assert.equal(checks.filter(r=>r[5]==='changed').length,25)
  assert.equal(checks.filter(r=>r[5]==='insufficient').length,6)
  for(const [k,,at,digest,raw,status,before,after] of checks){
    const matches=directory.filter(r=>r[0]===k)
    assert(Date.parse(at))
    assert.equal(digest==='-',raw==='uncompared')
    if(raw!=='uncompared')assert.match(digest,hex)
    if(before!=='-')assert.equal(matches.filter(r=>!r[2].startsWith('live')).length,+before,k)
    if(after!=='-')assert.equal(matches.filter(r=>['both','live_only','live_uncompared'].includes(r[2])).length,+after,k)
    if(status==='uncompared')assert(matches.every(r=>r[2]==='uncompared'))
  }
  for(const [k] of [...directory,...rows('fang-mentors'),...rows('biochemistry')])assert(pages.has(k))
  for(const [k,name,,,url,at,sha,named,checked,body] of rows('northwestern')){
    assert(directory.some(r=>r[0]===k && r[2]==='uncompared' && r[4]===name))
    assert(url.startsWith('https://') && named.startsWith('https://') && Date.parse(at) && Date.parse(checked))
    assert.match(sha,hex)
    assert.match(body,hex)
  }
  assert.equal(rows('northwestern').length,17)
  for(const [url,at,sha] of rows('mit-sources'))assert(url.startsWith('https://') && Date.parse(at) && hex.test(sha))
})
test('The directory checks the negative intake notice before the positive one',()=>{
  const url='https://chemistry.mit.edu/profile/test/'
  const profile=s=>'<h1 class="profile-name">Example</h1><div class="page-content"><p>'+s+'</p></div>'
  const notice='accepting graduate students for the 2026-2027 Academic Year.'
  for(const [prefix,result] of [['Not ','not accepting'],['','accepting'],['Formerly ','unstated']]){
    assert.equal(fields('mit-example',url,profile(prefix+notice))[0].at(-1),result)
  }
  assert.deepEqual(['accepting','not accepting','unstated'].map(s=>directory.filter(r=>r[8]===s).length),[13,1,1])
  assert(directory.some(r=>r[4]==='Daniel L.M. Suess' && r[8]==='not accepting'))
})
test('A renamed link is different from a missing directory, or from a new group',()=>{
  const old=[['same','one']],changed=[['same','two']]
  assert.equal(comparison(old,[])[0][0],'uncompared')
  assert.equal(comparison(old,null)[0][0],'uncompared')
  assert.deepEqual(comparison(old,changed).map(r=>r[0]),['archive_only','live_only'])
  const bg=directory.filter(r=>r[0]==='bgsu-photo' && r[3]==='group website')
  const a=bg.filter(r=>r[2]==='archive_only'),b=bg.filter(r=>r[2]==='live_only')
  assert.deepEqual([a.length,b.length],[15,15])
  assert.equal(a.filter(row=>b.some(r=>r[7]===row[7])).length,14)
  assert.equal(a.find(r=>r[7]==='-')[4],'Paul J. Griffin')
  assert.equal(rows('opportunities').length,14)
  for(const [name,url,at,hash,,stipend,rotation,limit] of rows('opportunities')){
    assert(groups.some(r=>r[1]===name && r[7]===url))
    assert(Date.parse(at) && hex.test(hash))
    assert([stipend,rotation,limit].every(s=>s==='present'))
  }
  assert.equal(rows('opportunities').filter(r=>r[4]==='present').length,12)
})
test('Keep joint affiliations, department-only cards, repeat students and section changes',()=>{
  const unl=directory.filter(r=>r[0]==='unl-trainees')
  assert.equal(unl.length,70)
  assert.equal(unl.filter(r=>r[3]==='lab affiliation').length,60)
  const labs=groups.filter(r=>r[3]==='unl-trainees')
  assert.equal(labs.length,20)
  assert.equal(labs.reduce((n,r)=>n+r[4].split(' | ').length,0),61)
  assert.equal(labs.filter(r=>r[4].includes('Gunjan Purohit')).length,2)
  const fang=rows('fang-mentors')
  const undergrads=fang.filter(r=>/undergraduate/i.test(r[4]))
  assert.equal(undergrads.length,44)
  assert.equal(distinct(undergrads,3),43)
  assert.equal(undergrads.filter(r=>r[6]!=='-').length,39)
  assert.deepEqual(fang.filter(r=>r[3]==='Jaspreet Kaur').map(r=>r.slice(1,3)),[['archive_only','Current Group Members'],['live_only','Group Alumni']])
  assert.throws(()=>roster('<p>Failed to load</p>'))
})
test('Lookup rebuild is deterministic, with no unsupported departments or tracking identifiers',()=>{
  assert.equal(groups.length,103)
  assert.equal(distinct(groups,0),14)
  assert.equal(combined.length,groups.length+rows('expansion/groups').length+433)
  assert.equal(distinct(combined,0),79)
  assert(groups.some(r=>r[1]==='Spencer Freeman' && r[5]==='https://lab.research.sickkids.ca/freeman/'))
  assert(!groups.some(r=>r[1]==='Grant Brown'))
  for(const [school,name,,keys,,target] of groups){
    assert(!/robotics|computer science/i.test(school+' '+name))
    assert(keys.split(' | ').every(k=>pages.has(k)))
    assert(/^https?:/.test(target))
  }
  assert(!directory.some(row=>row.some(s=>/_gl=|mailto:|\w@\w/.test(s))))
  const out=mkdtempSync(join(tmpdir(),'chemistry-'))
  try{
    execFileSync(process.execPath,[join(dir,'lookup.mjs'),out])
    assert.deepEqual(readFileSync(join(out,'groups.tsv')),readFileSync(join(dir,'groups.tsv')))
  }finally{rmSync(out,{recursive:true,force:true})}
})
