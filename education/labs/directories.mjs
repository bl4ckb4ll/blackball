// These selectors describe observed sections, not a universal definition of a lab.
import {groups as robotics} from './cmu.mjs'
import {plain, link, groups as psychology} from './psych.mjs'
import assert from 'node:assert/strict'

const anchors = (html,base) => [...html.matchAll(/(<a\b[^>]*>)(.*?)<\/a>/gis)]
  .map(([,tag,name])=>[plain(name),link(tag,base),tag])
const media = new Map([
  ['https://education.mit.edu/','Scheller Teacher Education Program / Education Arcade'],
  ['https://gamelab.mit.edu/','MIT Game Lab'],
  ['https://globalmediations.mit.edu/','Global Mediations Lab'],
  ['https://tsl.mit.edu/','Teaching Systems Lab'],
  ['https://nickm.com/trope_tank/','The Trope Tank']
])
export function clean(html) {
  return html.replace(/<!--.*?-->/gs,'').replace(/<(script|style|svg|template)\b[^>]*>.*?<\/\1>/gis,' ')
}
// Each row preserves the source designation, displayed name, target and people.
export function extract(key,base,html) {
  const h=clean(html), rows=[]
  if (key==='cmu-robotics')
    return robotics(h,base).map(([name,url,people,kind])=>[kind,name,url,people])
  if (['northwestern-psych','umich-psych','wayne-psychiatry'].includes(key))
    return psychology(h,base).map(r=>[key==='wayne-psychiatry'?'directors':'directory listing',...r])
  if (key==='mit-blueprint') {
    for(const [,tag,body] of h.matchAll(/(<a class="career"[^>]*>)(.*?)<\/a>/gis)) {
      const title=body.match(/<h3 class="job-title">(.*?)<\/h3>/s)
      const location=body.match(/<h4 class="location">(.*?)<\/h4>/s)
      assert(title && location,'Job card layout changed')
      rows.push([plain(title[1]),plain(location[1]),link(tag,base)])
    }
  } else if (key==='mtu-engineering') {
    for (const [,row] of h.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gis)) {
      const cells=[...row.matchAll(/<td\b[^>]*>(.*?)<\/td>/gis)].map(m=>m[1])
      if(!cells.length || row.includes('<td colspan="3">')) continue
      assert.equal(cells.length,3)
      const [name,location,people]=cells
      if(plain(name)==='TBD') continue
      rows.push(['facility contact',plain(name),anchors(name,base)[0]?.[1]??'-',
        plain(people.replace(/<br\s*\/?>/gi,' | '))||'-',plain(location)])
    }
  } else if (key==='brown-engineering') {
    for(const [name,url,tag] of anchors(h,base))
      if(tag.includes('class="component_title_link"')) rows.push(['directory listing',name,url,'-'])
  } else if(key.startsWith('caltech-')) {
    for(const [,list] of h.matchAll(/<ul\b[^>]*>(.*?)<\/ul>/gis))
      if(list.includes('Caltech Radio Astronomy Laboratory'))
        for (const [name,url] of anchors(list,base)) rows.push(['research center',name,url,'-'])
  } else if(key==='umich-architecture') {
    const section=h.split('<h2>Taubman College</h2>')[1]?.split('<h2>University of Michigan</h2>')[0]??''
    for(const [name,url,tag] of anchors(section,base))
      if(tag.includes('poster-title-link') && /\blab(oratory)?\b/i.test(name)) rows.push(['named lab',name,url,'-'])
  } else if(key==='mit-physics') {
    for(const section of h.split(/<h2\b[^>]*>/i).slice(1)) {
      const label=plain(section.split('</h2>')[0])
      if(!/^Affiliated Research (Labs|Groups|Centers)$/.test(label)) continue
      for(const [name,url] of anchors(section,base)) rows.push([label,name,url,'-'])
    }
  } else if(key==='mit-economics') {
    for(const [,name,section] of h.matchAll(/<h2>([^<]+)<\/h2>(?:<\/div>)?(<p>.*?<\/p><h3>.*?)(?=<\/div>)/gs)) {
      const links=anchors(section,base)
      const more=links.find(([label])=>label.startsWith('Learn more'))
      if(!more) continue
      const people=[...section.matchAll(/<li>(.*?)<\/li>/gs)].filter(m=>m[1].includes('/people/faculty/')).map(m=>plain(m[1]))
      rows.push([plain(section.match(/<h3>(.*?)<\/h3>/s)[1]),plain(name),more[1],people.join(' | ')||'-'])
    }
  } else if(key==='mit-media') {
    for(const [,url,section] of h.matchAll(/<a [^>]*href="([^"]+)"[^>]*>WEBSITE<\/a>.*?>Key People<\/h3>(.*?)<h3/gs)) {
      const target=new URL(url,base).href
      assert(media.has(target),target)
      const people=[...section.matchAll(/<p [^>]*>(.*?)<\/p>/gs)].map(m=>plain(m[1]))
      rows.push(['key people',media.get(target),target,people.join(' | ')])
    }
  } else if(key.startsWith('dmse-')) {
    const person=plain(h.match(/<h1 class="(?:faculty-header__title|personname)"[^>]*>(.*?)<\/h1>/s)?.[1]??'')
    assert(person,key)
    const site=h.match(/(?:Website\/Lab:<\/span>|<li class="website">)\s*(<a\b.*?<\/a>)/s)
    if(site) {
      const [name,url]=anchors(site[1],base)[0]
      rows.push(['faculty website field',name,url,person])
    }
  } else return null
  return [...new Map(rows.map(row=>[row.join('\t'),row])).values()]
}
