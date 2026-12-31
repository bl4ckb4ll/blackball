// Include explicit undergraduate listings and any other listing naming a mentor.
// Different appearances of a name remain distinct. Degree dates alone do not imply a lab role.
import assert from 'node:assert/strict'
import {readFileSync, mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {hash, read, table} from '../crawl.mjs'
import {plain} from '../psych.mjs'

const page='mtu-fang-members'
export function roster(html) {
  const entry=html.match(/<div class="entry-content">([\s\S]*?)<\/div>\s*<!-- \.entry-content -->/)?.[1]
  assert(entry,'Missing Fang roster')
  const rows=[], sections=[]
  for (const [,tag,body] of entry.matchAll(/<(h3|p)\b[^>]*>(.*?)<\/\1>/gis)) {
    const text=plain(body)
    if (tag==='h3') {
      sections.push(text)
      continue
    }
    if (!/\bundergraduate\b|\bmentor\b/i.test(text)) continue
    const [record,mentors]=text.split(/\s*,\s*Mentor:\s*/i)
    assert(!/\bmentor\b/i.test(record) && (mentors || /\bundergraduate\b/i.test(record)),text)
    const [person,role,...details]=record.split(/\s*,\s*/)
    assert(role && sections.length && /^(Mr|Ms|Dr)\s*\. /.test(person),text)
    rows.push([sections.at(-1),person.replace(/^[^.]+\. /,''),role,details.join(', ')||'-',mentors||'-'])
  }
  assert.deepEqual(sections,['Current Group Members','Group Alumni'])
  assert(rows.length && new Set(rows.map(r=>r.join('\t'))).size===rows.length)
  return rows
}
export function compare(archive,live) {
  const old=new Set(roster(archive).map(r=>r.join('\t')))
  const now=new Set(roster(live).map(r=>r.join('\t')))
  return [...new Set([...old,...now])].map(r=>[
    page,!now.has(r)?'archive_only':!old.has(r)?'live_only':'both',...r.split('\t')
  ])
}
if (import.meta.main) {
  const [dir,out]=process.argv.slice(2)
  function load(ext,receipt,column) {
    const bytes=readFileSync(join(dir,'pages',page+'.'+ext))
    const evidence=read(join(dir,receipt+'.tsv')).filter(([key])=>key===page)
    assert.equal(evidence.length,1)
    assert.equal(hash(bytes),evidence[0][column])
    return bytes.toString()
  }
  const rows=compare(load('archive','captures',9),load('live','live',2))
  mkdirSync(out,{recursive:true})
  table(join(out,'fang-mentors.tsv'),'page observed section name role dates_and_notes mentors_as_listed',rows)
}
