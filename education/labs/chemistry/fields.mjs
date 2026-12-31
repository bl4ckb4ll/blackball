// Exact, page-specific fields. A person's link does not assign them a job in a lab.
import assert from 'node:assert/strict'
import {clean} from '../directories.mjs'
import {plain,link} from '../psych.mjs'

const text = h => plain(h.replace(/<\/?(?:span|strong|em|b)\b[^>]*>/gi,''))
const body = h => h.match(/<main\b[^>]*>(.*?)<\/main>/is)?.[1] || h
function target(tag,url) {
  const dest=link(tag,url)
  if(dest==='-') return dest
  const u=new URL(dest)
  // Exclude analytics identifiers on a Northwestern profile.
  if(u.searchParams.has('_gl'))u.searchParams.delete('_gl')
  return u.href
}
function links(h,url) {
  return [...h.matchAll(/(<a\b[^>]*>)(.*?)<\/a>/gis)].map(([,tag,label])=>[text(label),target(tag,url)])
}
function first(h,pattern) {
  const value=h.match(pattern)?.[1]
  assert(value,'Missing section '+pattern)
  return text(value)
}
export function fields(key,url,html) {
  const h=clean(html)
  const main=body(h)
  const rows=[]
  const add=(kind,person,role,label='-',dest='-',intake='-')=>{
    assert(person && role && label && dest && !person.includes('@'))
    rows.push([kind,person,role,label,dest,intake])
  }
  if(key==='unl-trainees'){
    // Keep the dual affiliation as printed and the department-only card.
    for(const card of h.split('class="unlcms-teaser-person-text ').slice(1)){
      const name=first(card,/<a\b[^>]*itemprop="name"[^>]*>(.*?)<\/a>/is)
      const role=first(card,/<span itemprop="jobTitle">(.*?)<\/span>/is)
      const unit=first(card,/class="organization-unit [^>]*>\s*<span itemprop="name">(.*?)<\/span>/is)
      add(unit==='Biochemistry'?'department':'lab affiliation',name,role,unit,target(card.match(/<a\b[^>]*itemprop="name"[^>]*>/i)[0],url))
    }
  } else if(key==='gatech-research'){
    for(const item of h.split('<div class="person-txt">').slice(1)){
      const card=item.split('</div>')[0]
      const name=first(card,/<h3>(.*?)<\/h3>/is)
      const unit=card.match(/<h5>(.*?)<\/h5>/is)?.[1]
      if(unit && text(unit)) add('listed affiliation',name,'Research Faculty',text(unit),links(unit,url)[0]?.[1]??'-')
    }
  } else if(key==='bgsu-photo'){
    for(const item of h.split('<h2 class="cmp-accordion-container__title">').slice(1)){
      const person=text(item.split('</h2>')[0])
      const label=first(item,/<span\b[^>]*>([^<>]*Group Website)<\/span>/i)
      add('group website',person,'Research Faculty',label,links(item,url).find(([s])=>s===label)?.[1]??'-')
    }
    // The redesign puts the faculty cards in a quoted literal. Parse only
    // that data. Do not execute any of the scripts, even on a saved page.
    for(const [,literal] of html.matchAll(/^var HTML=("<section class=\\"sec\\" aria-label=\\"Research faculty\\"[^\r\n]*");\r?$/gm)){
      for(const item of JSON.parse(literal).split('<li class="fc"').slice(1)){
        const card=item.split('</li>')[0]
        const person=first(card,/<h3>(.*?)<\/h3>/is)
        for(const [s,dest] of links(card,url)){
          if(s==='Group website')add('group website',person,'Research Faculty',s,dest)
          if(s.endsWith('Research & Lab Opportunities'))add('opportunity link',person,'Research Faculty',s,dest)
        }
      }
    }
  } else if(key==='brown-physical'){
    for(const item of h.split('<div class="people_item_info">').slice(1)){
      const name=first(item,/<h3 class="people_item_name"[^>]*>(.*?)<\/h3>/is)
      for(const [label,dest] of links(item.split('class="people_research"')[0],url))
        if(/\b(Lab|Group)\b/.test(label))add('group website',name,'Associated Faculty',label,dest)
    }
  } else if(key==='mit-physical'){
    for(const [,a] of main.matchAll(/<div class="research-faculty-title">(.*?)<\/div>/gis)){
      const [name,dest]=links(a,url)[0]
      add('faculty profile',name,'Physical chemistry','Faculty',dest)
    }
  } else if(url.startsWith('https://chemistry.mit.edu/profile/')){
    const name=first(main,/<h1 class="profile-name">(.*?)<\/h1>/is)
    const content=first(main,/<div class="page-content">(.*?)<\/div>/is)
    const m=content.match(/^(Not accepting|Accepting) graduate students for the 2026-2027 Academic Year\./i)
    const intake=m?m[1].toLowerCase():'unstated'
    const sites=links(main,url).filter(([s])=>s==='Lab Website')
    if(sites.length) for(const pair of sites)add('group website',name,'Chemistry profile',...pair,intake)
    else add('faculty profile',name,'Chemistry profile','-','-',intake)
  } else if(key.startsWith('nu-') || url.startsWith('https://biochemistry.utoronto.ca/faculty/')){
    const nu=key.startsWith('nu-')
    const name=first(main,nu?/<h2\b[^>]*>(.*?)<\/h2>/is:/<h1\b[^>]*>(.*?)<\/h1>/is)
    const sites=links(main,url)
    const lab=sites.find(([s])=>/^lab website$/i.test(s))
    const site=lab??sites.find(([s])=>s==='Website')
    add(lab?'group website':'faculty profile',name,nu?'Chemistry faculty':'Biochemistry faculty',...(site??[]))
  } else if(key.startsWith('wmu-')){
    const name=first(main,/<div class="directory__display-name directory__label">(.*?)<\/div>/is)
    for(const [s,dest] of links(main,url)) if(s==='Research group webpage')add('group website',name,'Chemistry directory',s,dest)
  } else if(key==='ox-structural'){
    for(const [,tag,card] of h.matchAll(/(<a\b[^>]*class="oxfcms-layout-link-overlay"[^>]*>)(.*?)<\/section>/gis)){
      const name=first(card,/<h2>(.*?)<\/h2>/is)
      add('theme affiliation',name,/Secondary Affiliation/i.test(text(card))?'Secondary Affiliation':'Listed','Structural Biology and Molecular Biophysics',target(tag,url))
    }
  } else if(key==='ox-fisher'){
    const section=h.split('Current Members')[1]?.split('Recent Members')[0]??''
    for(const [,caption] of section.matchAll(/<span class="oxfcms-caption-content-caption-text">(.*?)<\/span>/gis)){
      const [name,...role]=caption.split(/<br\s*\/?>| - /i).map(text)
      add('group roster',name,role.join(', '),'Epigenetic Memory Lab',url)
    }
  } else if(key==='caltech-marcus'){
    for(const [,name,role] of main.matchAll(/<b>([^<]+)(?:<\/b><br\/>|<br\/><\/b>)([^<]+)<br\/>PhD/g))
      add('group roster',text(name),text(role),'The Marcus Group',url)
  } else if(['uw-berry','uw-zanni','umn-lamb'].includes(key)){
    let section
    for(const [,tag,inner] of main.matchAll(/<(h2|h3|p)\b[^>]*>(.*?)<\/\1>/gis)){
      const value=text(inner)
      if(tag==='h2' && ['Alumni','Site footer content'].includes(value))break
      if(tag==='h2' && /^(Undergraduates|Undergraduate Students|Graduate Students|Postdoctoral Researchers)$/.test(value)){
        section=value
        continue
      }
      if(!section)continue
      if(key==='uw-berry' && tag==='h2' && links(inner,url).length)
        add('group roster',value,section,'Berry Group',links(inner,url)[0][1])
      if(key==='uw-zanni' && tag==='p' && /Joined in \d{4}/.test(value))
        add('group roster',text(inner.split(/<br\b/i)[0]),section,'Zanni Group',url)
      if(key==='umn-lamb' && tag==='h3')add('group roster',value,section,'Lamb Group',url)
    }
  } else return null
  return [...new Map(rows.map(r=>[r.join('\t'),r])).values()]
}
export function comparison(before,after){
  const a=new Set(before.map(r=>r.join('\t')))
  const b=new Set((after??[]).map(r=>r.join('\t')))
  // A blank extraction, even on a 200, cannot establish a disappearance.
  const paired=a.size>0 && b.size>0
  return [...new Set([...a,...b])].map(line=>[
    !paired?(a.has(line)?'uncompared':'live_uncompared'):a.has(line)?(b.has(line)?'both':'archive_only'):'live_only',
    ...line.split('\t')
  ])
}
