// Keep campus denominators while avoiding a multi-million-row in-memory TSV.
// Reuse exact index coordinates from the original sample for the host review.
import {read,table,discover,columns} from '../../crawl.mjs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const cache=process.argv[2],collection='CC-MAIN-2026-51'
const dir=join(cache,collection)
const file=name=>new URL(name+'.tsv',import.meta.url)
const leads=read(file('../../leads')).map(([domain,,url,utc,path,start,size,digest])=>
  [domain,url,utc,path,start,size,digest])
const known=new Map(leads.map(row=>[row[1],row]))
const targets=new Set([...read(file('pages')).map(r=>r[1]),...read(file('work')).map(r=>r[6]),...read(file('supplement')).map(r=>r[2])])
const counts=new Map(read(file('scope')).map(([domain])=>[domain,[0,0]]))
await discover(collection,cache,file('scope'),([domain,url])=>{
  const n=counts.get(domain)
  n[0]++
  if(known.has(url))return false
  if(!/chem|\/chm\/|research-group|lab-groups/i.test(url) && !targets.has(url))return false
  n[1]++
  return true
})
const path=join(dir,'index.tsv')
const candidates=read(path)
assert(!candidates.some(r=>known.has(r[1])))
table(path,columns,[...candidates,...leads].sort())
table(join(dir,'coverage.tsv'),'domain eligible_captures candidates',[...counts].map(([d,n])=>[d,...n]))
