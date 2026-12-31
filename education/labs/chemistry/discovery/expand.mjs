import {read} from '../../crawl.mjs'
import assert from 'node:assert/strict'

// Merge observations into the existing index. Key on institution AND label.
// A name in the work ledger can be a collaborator, not necessarily a member.
const source=name=>read(new URL(name+'.tsv',import.meta.url))
export function additions(previous){
  const groups=new Map()
  const pages=new Map(source('pages').map(([key,url,school])=>[key,{school,url}]))
  const identity=(school,label)=>school+'\t'+label.toLowerCase()
  const known=new Set(previous.map(([school,label])=>identity(school,label)))
  const deferred=new Set()
  function add(key,school,label,kind,person,url){
    const id=identity(school,label)
    assert(!known.has(id),'Unexpected overlap: '+id)
    if(!groups.has(id))groups.set(id,{school,name:label,kind,keys:new Set(),people:new Set(),url})
    const group=groups.get(id)
    group.keys.add(key)
    if(person!=='-')group.people.add(person)
  }
  for(const [key,,,person,,,decision,label] of source('review')){
    const {school,url}=pages.get(key)
    if(decision==='existing'){
      assert(known.has(identity(school,label)),key)
      continue
    }
    if(decision!=='include'){
      deferred.add(identity(school,label))
      continue
    }
    const evidence=key==='lead-tirrell-lab-caltech'?'closed spring 2025'
      :key==='lead-zhugroup-gatech'?'historical chemistry publication'
      :key==='lead-henrylesterresearchgroup-caltech'?'no undergraduates 2026–27'
      :key==='lead-raolab-mtu'?'team page says not recruiting'
      :'reviewed site'
    add(key,school,label,evidence,person,url)
  }
  for(const [key,school,state,kind,raw,person,role,target] of source('directory')){
    if(state==='archive_only')continue
    let label=raw
    // The Rochester website list and personnel tables use different suffixes.
    if(key==='web-rochester-staff'){
      const stem=raw.replace(/ Group$/,'')
      const alias=stem==='Paton'?'Paton Lab':stem+' Research Group'
      if(groups.has(identity(school,alias)))label=alias
    }
    const note=role.startsWith('emeritus,')?role:role.includes('Emeritus')?'emeritus faculty link':kind
    add(key,school,label,note,person,target)
  }
  const work=source('work')
  for(const route of ['group','faculty','department','center','award','publication','repository']){
    for(const [school,label,person,role,,,url,,,via,,key] of work){
      if(via!==route || label==='-' || deferred.has(identity(school,label)))continue
      // Related facilities and a collaborating physics lab remain in work.tsv.
      if(['Analytical Services Laboratory','SPECLAB'].includes(label))continue
      if(role==='mentor spelling in roster')continue
      // Preserve the existing two editions verbatim. Keep Rice's accented
      // spelling in the work source without creating another lookup entry.
      if(school==='University of Utah'||school==='Rice University'){
        assert(known.has(identity(school,label==='Kürti'?'Kurti':label)),label)
        continue
      }
      const evidence=label==='Beussman–Cole collaboration'?'historical funded collaboration'
        :label==='Helen White'?'profile says unavailable for new students'
        :label==='Anthony Allen'?'historical student account'
        :'work and participation records'
      add(key,school,label,evidence,person,url)
    }
  }
  return [...groups.values()].map(g=>[g.school,g.name,g.kind,[...g.keys].join(' | '),
    [...g.people].sort().join(' | ')||'-',g.url,'-','-']).sort()
}
