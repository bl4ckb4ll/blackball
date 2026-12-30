import { strict as assert } from 'node:assert'
import { read, tsv } from './tables.mjs'

// One course, campus and term per group. Roster keys are local to that campus and term.
// Deliberately reject team teaching here until a counting rule is specified for it.
const sections = read('teaching.tsv')
const counts = read('enrollment.tsv')
assert.equal(new Set(sections.map(r=>r.class_number)).size, sections.length)
assert.equal(new Set(counts.map(r=>r.class_number + '/' + r.view)).size, counts.length)
for (const r of counts) {
  assert(sections.some(s=>s.class_number === r.class_number && s.roster === r.roster))
  assert(/^\d+$/.test(r.enrollment))
}
const results = []
for (const group of Map.groupBy(sections,r=>r.roster).values()) {
  const {school, term, course, roster} = group[0]
  assert(group.every(r => r.school===school && r.course===course && r.term===term &&
    r.role === 'Lecture instructor' && ['yes','no','unknown'].includes(r.graduate_status)))
  assert.equal(new Set(group.map(r=>r.section)).size, group.length)
  const views = new Set(counts.filter(r=>r.roster===roster).map(r=>r.view))
  for (const view of ['sections',...views]) {
    const weights = new Map(counts.filter(r=>r.view===view && r.roster===roster)
      .map(r=>[r.class_number,Number(r.enrollment)]))
    const sums = {yes:0, no:0, unknown:0}
    for (const section of group) {
      const n = view === 'sections' ? 1 : weights.get(section.class_number)
      assert(Number.isSafeInteger(n), 'incomplete enrollment snapshot')
      sums[section.graduate_status] += n
    }
    const total = sums.yes + sums.no + sums.unknown
    assert(total>0)
    results.push({school,term,course,view,graduate:sums.yes,faculty_or_postdoc:sums.no,
      unknown:sums.unknown,total,min_fraction:(sums.yes/total).toFixed(6),
      max_fraction:((sums.yes+sums.unknown)/total).toFixed(6),roster})
  }
}
process.stdout.write(tsv(results))
