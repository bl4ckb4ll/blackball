// Observed layouts only. Return null for an unclassified page, never a negative lab count.
import assert from 'node:assert/strict'
import {plain,link} from '../../psych.mjs'
import {clean} from '../../directories.mjs'

function label(html,pattern) {
  const hit=html.match(pattern)
  assert(hit,'Missing field '+pattern)
  return plain(hit[1])
}
const anchors=(h,url)=>[...h.matchAll(/(<a\b[^>]*>)(.*?)<\/a>/gis)].map(([,a,s])=>[plain(s),link(a,url)])
// A generic website link is weak evidence. Require a statement about the
// researcher's own group on these particular department profiles.
const evidence=new Map([
  ['ohio-badjic-1','our group fosters'],['ohio-carpenter-1279','Our group will focus'],
  ['ohio-coe-1','Coe Group Research Interests'],['ohio-foster-281','his laboratory page'],
  ['ohio-herbert-44','Our group develops'],['ohio-karasik-8','Our laboratory is broadly interested'],
  ['ohio-magliery-1','inquiries about openings in his group'],['ohio-miller-104','former members of the Miller group'],
  ['ohio-olesik-1','our group is on a quest'],['ohio-turro-1','Turro group'],
  ['wash-faculty-ashleigh-theberge','Theberge Lab'],['wash-faculty-champak-chatterjee','Chatterjee lab'],
  ['wash-faculty-dan-fu','Fu lab'],['wash-faculty-david-j-masiello','Masiello group'],
  ['wash-faculty-forrest-e-michael','Michael group']
])
export function extract(key,url,html) {
  const h=clean(html)
  const rows=[]
  function add(type,person,unit,detail,destination=url){
    assert(person && unit && detail && !person.includes('@') && !unit.includes('@') && !detail.includes('@'))
    assert(/^https?:/.test(destination))
    rows.push([type,person,unit,detail,destination])
  }
  if(key==='rice-grads'||key==='case-students'){
    // Rice's mobile labels mark the third column Email too. Read the actual table header.
    const rice=key==='rice-grads'
    const headers=rice?'Name Email Lab':'Name Email PI/Group'
    const table=[...h.matchAll(/<table\b.*?<\/table>/gis)].find(m=>plain(m[0]).includes(headers))?.[0]
    assert(table,'Missing roster')
    if(rice)assert(/<h3 id="phd">Ph\.D\. in Chemistry<\/h3>\s*<table/i.test(h))
    for(const [,row] of table.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gis)){
      const cells=[...row.matchAll(/<td\b[^>]*>(.*?)<\/td>/gis)].map(m=>plain(m[1]))
      if(!cells.length)continue
      assert.equal(cells.length,3)
      const [student,,group]=cells
      const unassigned=!group || group==='TBD'||group.startsWith('*Master')
      add(unassigned?'unresolved':'roster',student,group||'-',rice?'PhD Chemistry':'Graduate Students')
    }
  } else if(key==='uga-bmb'){
    for(const [,a,unit] of h.matchAll(/(<a\b[^>]*href="\/research\/lab\/[^"]+"[^>]*>)(?:(?!<\/a>).)*?<h2[^>]*>(.*?)<\/h2>/gis))
      add('directory','-',plain(unit),'Labs and Research Groups',link(a,url))
  } else if(key==='uga-postgrad'){
    for(const card of h.split('class="views-field views-field-field-last-name"').slice(1)){
      const name=label(card,/<h2\b[^>]*>(.*?)<\/h2>/is)
      const role=label(card,/<span class="util-font-family-serif">(.*?)<\/span>/is)
      const unit=role.split(', ')[1]
      assert(/ Labs?$/.test(unit),role)
      add('roster',name,unit,role)
    }
  } else if(key==='byu-faculty'){
    for(const card of h.split('<div class="card-body">').slice(1)){
      const piece=card.split('</div>')[0]
      for(const [name,dest] of anchors(piece,url))if(name==='Lab Site'){
        const person=label(piece,/<h5 class="card-title">(.*?)<\/h5>/is)
        const area=label(piece,/<h6\b[^>]*>(.*?)<\/h6>/is)
        add(/facilit(y|ies)/.test(new URL(dest).pathname)?'facility':'group link',person,name,area,dest)
      }
    }
  } else if(key.startsWith('utah-')){
    const crumb=h.match(/<div id="uu-breadcrumbs"[^>]*>(.*?)<\/div>/is)?.[1]
    assert(crumb)
    const [,title]=[...crumb.matchAll(/<(?:a|span)\b[^>]*>(.*?)<\/(?:a|span)>/gis)].map(m=>plain(m[1]))
    if(/(?:Group|Laboratory)$/.test(title))add('group page','-',title,plain(crumb))
  } else if(key.startsWith('wash-faculty-')||key.startsWith('ohio-')&&key!=='ohio-access'){
    const name=key.startsWith('wash-')?label(h,/<h1><span class="field-wrapper">([^<]+)/is):label(h,/<h1 class="page-header">(.*?)<\/h1>/is)
    const anchor=evidence.get(key)
    for(const [caption,dest] of anchors(h,url)){
      if(!/^(Professional|Personal) Website$/.test(caption))continue
      if(anchor && plain(h).toLowerCase().includes(anchor.toLowerCase()))add('group reference',name,caption,anchor,dest)
      else add('professional link',name,caption,'Faculty profile',dest)
    }
  } else if(/^(cal-|case-|nd-)/.test(key)){
    const heading=key.startsWith('cal-')?'title':key.startsWith('nd-')?'page-title':'entry-title'
    const name=label(h,new RegExp('<h1 class="'+heading+'">(.*?)</h1>','is'))
    for(const [caption,dest] of anchors(h,url)){
      if(!/\b(?:Group|Lab|Laboratory)\b/.test(caption))continue
      if(key.startsWith('case-')&&!caption.includes('Research Group Site'))continue
      if(key.startsWith('nd-')&&caption!=='Lab Website')continue
      if(key.startsWith('cal-')&&!/(?:Group\)?|Laboratory|Lab)$/.test(caption))continue
      const type=key==='cal-gabor-somorjai'?'memorial link':
        ['cal-john-m-prausnitz','cal-nitash-balsara'].includes(key)?'engineering link':'group link'
      add(type,name,caption,'Faculty profile',dest)
    }
  } else if(/^wash-\d{4}-degrees-awarded/.test(key)){
    const main=h.match(/<main\b[^>]*>(.*?)<\/main>/is)?.[1]
    assert(main?.includes('DOCTORAL DEGREES AWARDED'))
    for(const [,paragraph] of main.matchAll(/<p\b[^>]*>(.*?)<\/p>/gis)){
      const parts=paragraph.split(/<br\s*\/?>/i).map(plain)
      const degree=parts[0].match(/^(.+?)\s*,\s*(PhD Chemistry.*)$/)
      if(!degree)continue
      assert.equal(parts.length,3)
      assert(/^\(.+\)$/.test(parts[2]))
      add('doctorate',degree[1],parts[2].slice(1,-1),degree[2],url)
    }
  } else return null
  if(['case-students','rice-grads','uga-bmb','uga-postgrad','byu-faculty'].includes(key))assert(rows.length,key)
  return [...new Map(rows.map(r=>[r.join('\t'),r])).values()]
}
