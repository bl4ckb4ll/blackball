// Join by source label and institution, never by substring or a URL alone.
import {read,table} from '../../crawl.mjs'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

export const header='institution group_or_faculty_lookup evidence pages people_in_record target_url graduate_intake_2026_27 opportunity_page'
const base=fileURLToPath(new URL('.',import.meta.url))
const source=name=>read(join(base,name+'.tsv'))
const joinSet=values=>[...values].sort().join(' | ')||'-'
const current=rows=>rows.filter(r=>r[2]==='both'||r[2]==='live_only')
const listed=rows=>new Map(rows.map(r=>[r[4],r[5]]))
export function riceChanges(rows) {
  const records=rows.filter(r=>r[0]==='rice-grads')
  const archived=records.filter(r=>r[2]==='both'||r[2]==='archive_only')
  const live=current(records)
  const from=listed(archived),to=listed(live)
  assert.equal(from.size,archived.length,'Ambiguous archived name')
  assert.equal(to.size,live.length,'Ambiguous live name')
  assert(from.size && to.size,'Need both rosters')
  return [...new Set([...from.keys(),...to.keys()])].sort().map(student=>{
    const a=from.get(student),b=to.get(student)
    const change=!a?'live only':!b?'archive only':a===b?'same':
      a==='TBD' && b!=='-'?'lab now listed':'changed'
    return ['rice-grads',student,a??'-',b??'-',change]
  })
}

export function build(rows){
  const pages=new Map(source('pages').map(([k,,school])=>[k,school]))
  const groups=new Map()
  function put(key,school,name,kind,dest,person='-'){
    assert.equal(pages.get(key),school,key)
    assert(name && name!=='-' && name!=='TBD' && /^https?:/.test(dest))
    const id=school+'\t'+name
    let entry=groups.get(id)
    if(!entry){
      entry={school,name,kinds:new Set(),keys:new Set(),people:new Set(),dest}
      groups.set(id,entry)
    }
    entry.kinds.add(kind)
    entry.keys.add(key)
    if(person!=='-')entry.people.add(person)
  }

  const seminars=source('seminars')
  for(const [key,school,name,kind,dest] of source('reviewed')){
    put(key,school,name,kind,dest)
    if(key.startsWith('stanford-')){
      for(const [event,,,student,,unit] of seminars)if(unit===name)put(event,school,name,kind,dest,student)
    }
  }

  // The six linked profiles spell out these PI/Group labels. Preserve the
  // original spelling and any unmatched labels in observations.tsv.
  const caseNames=new Map([
    ['Sauve','Geneviève Sauvé'],['Samia','Anna C. Samia'],
    ['Liang','Fu-Sen Liang'],['Tochtrop','Gregory P. Tochtrop'],
    ['Protasiewicz','John D. Protasiewicz'],['Salomon','Robert G. Salomon']
  ])
  const active=current(rows)
  // Register the explicit links first, so the roster never displaces one.
  for(const [key,school,,type,person,unit,detail,dest] of active){
    if(type==='directory')put(key,school,unit+' Lab','Lab directory',dest)
    if(type==='group link')put(key,school,person,unit==='Lab Site'?unit+' — '+detail:unit,dest,person)
    if(type==='group reference')put(key,school,person,'Group named on faculty profile',dest,person)
    if(type==='group page')put(key,school,unit,detail,dest)
  }
  for(const [key,school,,type,person,unit,,dest] of active){
    if(type!=='roster')continue
    if(key==='case-students')
      put(key,school,caseNames.get(unit)??unit,'PI/Group column',dest,person)
    if(key==='uga-postgrad')
      for(const lab of unit.replace(/ Labs?$/,'').split(/ and |\//))
        put(key,school,lab+' Lab','Graduate roster',dest,person)
    if(key==='rice-grads'){
      for(const lab of unit.split(/ and |\//))
        put(key,school,lab,'Chemistry PhD lab column',dest,person)
    }
  }
  return [...groups.values()].map(r=>[r.school,r.name,joinSet(r.kinds),joinSet(r.keys),joinSet(r.people),r.dest,'-','-']).sort()
}
if(import.meta.main){
  const [out,input=base]=process.argv.slice(2)
  const rows=read(join(input,'observations.tsv'))
  table(join(out,'groups.tsv'),header,build(rows))
  table(join(out,'rice.tsv'),'page student archive_lab live_lab comparison',riceChanges(rows))
}
