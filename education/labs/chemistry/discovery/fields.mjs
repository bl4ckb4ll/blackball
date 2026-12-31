// Site-specific evidence. Only inspect the named cards or roster sections.
// Match placement as well as spelling (e.g. Columbia navigation vs. headings).
import {clean} from '../../directories.mjs'
import {plain,link as readLink} from '../../psych.mjs'
function link(tag,url){
  try {return readLink(tag,url)}
  catch(error){
    if(error.code==='ERR_INVALID_URL')return '-'
    throw error
  }
}
export function fields(key,url,body){
  const h=clean(body.toString())
  const rows=new Map()
  function add(label,locator,target=url,person='-',role='-',type='department listing'){
    if(!label||!locator||target==='-')return
    const row=[type,label,person,role,target,locator]
    rows.set(row.join('\t'),row)
  }
  for(const [,tag,content] of h.matchAll(/(<a\b[^>]*>)(.*?)<\/a>/gis)){
    const name=plain(content), target=link(tag,url)
    if(target==='-')continue
    if(key==='cc-rochester' && / (Research Group|Lab)$/.test(name)){
      const emeritus=/^(Eisenberg|Farrar|Turner) /.test(name) && plain(h).split('Emeritus Faculty Groups (not accepting graduate students)')[1]?.includes(name)
      add(name,name,target,'-',emeritus?'emeritus, not accepting graduate students':'-')
    }
    if(key==='cc-buffalo' && content.includes('teaser-title') &&
       ['M. Laura Feltri','Marc S. Halfon','Gabriela K. Popescu','D. Fernando Estrada','Yungki Park','Christine Schaner-Tooley'].includes(name))
      add(name,name,target,name,'faculty','faculty research labs list')
    if(key==='cc-cmu' && /(?: Group| Lab|^BernLab)$/.test(name))add(name,name,target)
    if(key==='cc-louisville' && / (?:Group|Lab|Laboratory) about$/.test(name))add(name.slice(0,-6),name,target)
    if(key==='cc-emory' && tag.includes('routing-group__link') && name.endsWith(' Lab'))add(name,name,target)
    if(key==='cc-geneseo'){
      const group=name.match(/^More information about (?:the )?(.+ Group) research\.?$/)?.[1]
      if(group)add(group,group,target)
    }
    if(key==='cc-nau' && /(?:lab|Group) website\.?$/.test(name))add(name.replace(/ website\.?$/,''),name,target)
    if(key==='cc-drexel' && /^(Chaiken Research Group|Noguchi Lab|Reginato Lab)$/.test(name))add(name,name,target)
    if(key.startsWith('cc-vcu-') && name==='Lab website'){
      const faculty=plain(h).split(' - Chemistry - Virginia Commonwealth University')[0]
      if(faculty.length<45)add(faculty,faculty,target,faculty,'faculty','faculty lab link')
    }
    if(key==='web-ku' && name.endsWith(' Group'))add(name,name,target,'-','-','Adams Institute research group')
    if(key==='web-miami' && name.endsWith(' Research Group'))add(name,name,target)
    if(key==='web-denver' && /^The .+ Group$/.test(name))add(name,name,target)
    if(key==='web-tufts' && name.endsWith(' Group'))add(name,name,target)
    if(key==='web-sjsu' && /(?:Group Page|Group Research Page)$/.test(name))add(name.replace(/ Page$/,'').replace('Group Research','Group'),name,target)
    if(key==='web-uic' && name.endsWith(' Lab'))add(name,name,target)
    if(key==='web-sc'){
      const title=content.match(/<h4\b[^>]*>(.*?)<\/h4>/is)?.[1]
      if(title && / Group Site$/i.test(plain(title))){
        const person=plain(title).replace(/ Group Site$/i,'')
        add(person,plain(title),target,person,'faculty','group site on research card')
      }
    }
    if(key==='web-indiana' && /~(?:lbrongrp|skrablab)\b/.test(target)){
      const group=target.includes('~lbrongrp')?'Bronstein Group':'Skrabalak Group'
      if(plain(h).includes(group))add(group,group,target)
    }
    if(key==='web-ithaca' && /^(?:<em>)?<strong>[^<>]+<\/strong>(?:<\/em>)?$/.test(content) && /ithaca.edu/.test(target))
      add(name,name,target,name,'faculty','faculty lab project examples')
  }
  if(key==='cc-uic-staff'){
    const text=plain(h).split('Search Results').at(-1)
    for(const [,person,role,lab] of text.matchAll(/([\p{L}-]+, [\p{L} ()-]+?) \| ((?:Senior )?Research Specialist) \(([^)]+ Lab)\)/gu))
      add(lab,person+' | '+role+' ('+lab+')',url,person,role,'research staff affiliation')
  }
  if(key==='web-columbia')for(const [,tag,body] of h.matchAll(/<h2>\s*(<a\b[^>]*>)(.*?)<\/a>\s*<\/h2>/gis)){
    if(plain(body).endsWith(' Lab'))add(plain(body),plain(body),link(tag,url))
  }
  if(key==='web-missouri'||key==='web-wlu'||key==='web-odu'){
    const pattern={'web-missouri':/<button\b[^>]*>(Dr\. [^<>]+ Group)<\/button>/g,
      'web-wlu':/<p\b[^>]*>(The [^<>]+ Research Group)<\/p>/g,
      'web-odu':/<li>\s*([^<>]{2,25} Lab)\s*<\/li>/g}[key]
    for(const [,name] of h.matchAll(pattern)) add(plain(name),plain(name))
  }
  if(key==='web-umass'){
    for(const card of h.split(/<a [^>]*href="\/chemistry\/about\/directory\/[^"]+"><strong>/).slice(1)){
      const person=plain(card.split('</strong>')[0])
      const lab=card.match(/(<a [^>]*>)<strong>Lab website/i)
      if(lab)add(person,person,link(lab[1],url),person,plain(card.split('Areas:')[0].split('</strong>')[1]),'faculty lab link')
    }
  }
  if(key==='web-rochester-staff'){
    for(const [,name,section] of h.matchAll(/<h3 class="h2">([^<>]+) Group<\/h3>(.*?)(?=<h3 class="h2">|<\/main>)/gs)){
      const group=name+' Group'
      for(const [,card] of section.matchAll(/<tr class="person person-row">(.*?)<\/tr>/gs)){
        const person=card.match(/<h4 class="name">(.*?)<\/h4>/s)?.[1]
        const role=card.match(/<p class="position">(.*?)<\/p>/s)?.[1]
        if(person&&role)add(group,name+' Group',url,plain(person),plain(role),'group directory')
      }
    }
  }
  if(key==='lead-ismagilovlab-caltech'){
    for(const person of ['Matt Cooper','Anika Gupta','Emily Tu']){
      for(const role of ['Graduate student, Biochemistry & Molecular Biophysics','Staff Research Scientist, Sequencing and AI','Lab Technician','Undergraduate Research Assistant']){
        if(plain(h).includes(person+' '+role))add('Ismagilov Group',person+' '+role,url,person,role,'group roster')
      }
    }
  }
  return [...rows.values()].sort()
}
