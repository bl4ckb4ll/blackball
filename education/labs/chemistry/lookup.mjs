// Reading index for the December edition. Keep source designations in directory.tsv.
import {read,table} from '../crawl.mjs'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {additions} from './discovery/expand.mjs'
import {header} from './expansion/lookup.mjs'
const source=name=>read(new URL('./'+name+'.tsv',import.meta.url))
const pages=new Map(source('pages'))
const schools=new Map(source('comparisons').map(([k,school])=>[k,school]))
const alternates=new Map(source('northwestern').map(([k,,,what,url])=>[k,[what,url]]))
const openings=new Map(source('opportunities').map(([name,url])=>[name,url]))
const groups=new Map()
function record(key,label,kind,person,url=pages.get(key),intake='-',terms='-'){
  const id=[schools.get(key),label.toLowerCase()].join('\t')
  if(!groups.has(id))groups.set(id,{name:label,school:schools.get(key),kind,keys:new Set(),people:new Set(),url,intake,terms})
  const g=groups.get(id)
  assert.equal(kind,g.kind)
  g.keys.add(key)
  if(person!=='-')g.people.add(person)
}
for(const [key,,state,type,person,,label,url,intake] of source('directory')){
  if(state==='archive_only')continue
  if(type==='group website'){
    const name=key==='brown-physical'?label:person
    record(key,name,'group link on faculty listing',person,url,intake,key==='bgsu-photo'?openings.get(person):'-')
  } else if(type==='lab affiliation'){
    // One joint listing. Preserve 'WIlson' on the source rows but fold case for lookup.
    for(const unit of label.split(' and '))record(key,unit.replace('WIlson','Wilson'),'trainee directory',person)
  } else if(type==='group roster')record(key,label,'group roster',person)
  else if(type==='listed affiliation' && /\bGroup$/.test(label))record(key,label,'research faculty affiliation',person)
  else if(alternates.has(key)){
    const [kind,site]=alternates.get(key)
    record(key,person,kind,person,site)
  }
}
for(const [key,label,person] of source('biochemistry')){
  if(key!=='uw-biochem')record(key,label,'Wisconsin lab page',person)
}
record('mtu-fang-members','Fang Group','mentor roster','Shiyue Fang')
record('mtu-tiwari-awards','Tiwari group','student award','Ashutosh Tiwari')
record('cam-luisi','Luisi Group','group roster','Ben Luisi')
const rows=[...groups.values()].map(g=>[g.school,g.name,g.kind,[...g.keys].join(' | '),[...g.people].sort().join(' | ')||'-',g.url,g.intake,g.terms])
const more=source('expansion/groups')
const previous=[...rows,...more]
const combined=[...previous,...additions(previous)]
assert.equal(new Set(combined.map(r=>r[0]+'\t'+r[1].toLowerCase())).size,combined.length,'Review overlapping entries')
table(join(process.argv[2],'groups.tsv'),header,combined.sort())
