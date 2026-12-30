// Offline. The external directory must contain the four files listed below.
// Use --write only after reviewing the input revisions in README.md.
import { strict as assert } from 'node:assert'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { read, tsv, here } from './tables.mjs'

const [syllabus, mode] = process.argv.slice(2)
if (!syllabus || !['--check', '--write'].includes(mode))
  throw Error('Supply the syllabus checkout path and --check or --write')
const history = name => read('reading-room/web/data/history-' + name + '.tsv', syllabus)
const philosophy = name => read('../philosophy/' + name + '.tsv')
const directory = history('coverage')
const units = new Map(directory.map(r => [r.unitid, r]))
assert.equal(units.size, directory.length)
const schools = new Map()
function school(id) {
  if (schools.has(id)) return schools.get(id)
  const row = units.get(id)
  assert(row, 'missing reporting unit ' + id)
  const record = {
    unitid:id, school:row.institution, state:row.state, domains:row.domains || '-',
    philosophy_frame:'-', history_frame:'-', philosophy_link:'-', philosophy_rule:'-',
    history_link:'-', history_rule:'-', english_link:'-', english_rule:'-',
    shared_catalog_host:'-', philosophy_documents:'-', philosophy_example:'-',
    history_sections:'-', portal_search:'-', portal_candidates:'-', starting_point:'-'
  }
  schools.set(id, record)
  return record
}

for (const r of philosophy('curricula/frame')) school(r.unitid).philosophy_frame = r.status
for (const r of history('index')) {
  const unit = school(r.unitid)
  unit.history_frame = r.frame
  unit.history_sections = r.sections
}
const byName = new Map()
const clean = s => s.toLowerCase().replace(/[^a-z0-9]/g, '')
for (const r of philosophy('curricula/index')) {
  let id = r.unitid
  if (!id) {
    const candidates = directory.filter(u => u.domains.split('|').includes(r.domain))
    assert.equal(candidates.length, 1, r.school)
    const [u] = candidates
    assert.equal(u.state, r.state)
    assert.equal(clean(u.institution), clean(r.school), r.school)
    id = u.unitid
  }
  // One joint program spans two separately reported Minnesota institutions.
  const [first, partner] = id.split('|')
  if (partner) assert.equal(id, '174747|174792')
  const unit = school(first)
  assert(!byName.has(r.school))
  byName.set(r.school, unit)
  unit.domains = [...new Set([r.domain, ...unit.domains.split('|')].filter(s => s !== '-'))].join('|')
  unit.philosophy_rule = r.support
}
for (const r of philosophy('curricula/majors')) byName.get(r.school).philosophy_link = r.source_url
for (const r of philosophy('readings/programs')) {
  const unit = byName.get(r.school)
  if (['prescribed','distribution','choose-one','elective'].includes(r.rule)
      && unit.philosophy_link === '-' && unit.philosophy_rule !== 'none')
    unit.philosophy_link = r.source_url
}
const joint = school('174747')
const partner = school('174792')
assert(joint.philosophy_link.includes('csbsju.edu'))
for (const unit of [joint, partner]) {
  unit.philosophy_link = joint.philosophy_link
  unit.philosophy_rule = 'joint'
}
for (const r of history('majors')) {
  const unit = school(r.unitid)
  unit.history_link = r.url
  unit.history_rule = r.scope === 'plan' ? 'plan' : r.evidence
}
for (const r of read('../majors/majors.tsv')) {
  const unit = school(r.unitid)
  const field = r.field.toLowerCase()
  unit[field + '_link'] = r.url
  unit[field + '_rule'] = ['historical','eliminated'].includes(r.period) ? r.period : r.evidence
}
for (const r of philosophy('coverage')) byName.get(r.school).philosophy_documents = '0'
const hosts = new Map()
for (const r of philosophy('syllabi')) {
  const unit = byName.get(r.school)
  assert.notEqual(unit.philosophy_documents, '-')
  unit.philosophy_documents = String(1 + Number(unit.philosophy_documents))
  const host = new URL(r.url).hostname
  if (!hosts.has(unit)) hosts.set(unit, new Map())
  const group = hosts.get(unit)
  if (!group.has(host)) group.set(host, [])
  group.get(host).push(r.url)
}
for (const r of philosophy('coverage'))
  assert.equal(byName.get(r.school).philosophy_documents, r.selected)
for (const [unit, group] of hosts)
  unit.philosophy_example = [...group.values()].sort((a,b) => b.length - a.length)[0][0]

for (const r of read('planning/2026-12-18-history/portals/portal-index.tsv', syllabus)) {
  const unit = school(r.unitid)
  if (r.page === '0') {
    assert.equal(unit.portal_search, '-')
    unit.portal_search = r.source
    unit.portal_candidates = 0
  }
  assert.notEqual(unit.portal_search, '-')
  unit.portal_candidates += Number(r.public_candidates)
}
for (const u of schools.values()) {
  const seen = new Set()
  for (const field of ['philosophy','history','english']) {
    if (!['direct','retained'].includes(u[field + '_rule'])) continue
    const host = new URL(u[field + '_link']).hostname
    if (seen.has(host)) u.shared_catalog_host = host
    seen.add(host)
  }
}
for (const r of read('calculus.tsv')) {
  const unit = school(r.unitid)
  if (r.scope === 'philosophy host') {
    assert.equal(new URL(unit.philosophy_example).hostname, r.host)
    assert(hosts.get(unit).get(r.host).length >= 9)
  }
  if (r.result === 'course' && unit.starting_point === '-') unit.starting_point = r.host
}
const routes = new Map(read('routes.tsv').map(r => [r.id, r.entry_url]))
for (const [id, route] of Object.entries({
  134130:'area-1', 181464:'campus-2', 207582:'campus-3', 166629:'theory-1'
})) school(id).starting_point = routes.get(route)
school('130794').starting_point = 'https://oyc.yale.edu/courses'
const rows = [...schools.values()].sort((a,b) => Number(a.unitid) - Number(b.unitid))
const output = join(here, 'schools.tsv')
if (mode === '--write') writeFileSync(output, tsv(rows))
else assert(readFileSync(output,'utf8') === tsv(rows), 'schools.tsv stale')
console.log(rows.length, 'units')
for (const col of ['starting_point','philosophy_link','history_link','english_link','shared_catalog_host','portal_search'])
  console.log(col, rows.filter(u => u[col] !== '-').length)
