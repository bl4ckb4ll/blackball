import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
function table(path) {
  const [header, ...lines] = read(path).replace(/\n$/, '').split('\n');
  const names = header.split('\t');
  return lines.map((line, i) => {
    const cells = line.split('\t');
    assert.equal(cells.length, names.length, path + ' line ' + (i + 2));
    return Object.fromEntries(names.map((name, j) => [name, cells[j]]));
  });
}

function keyed(rows, key) {
  const map = new Map(rows.map(row => [key(row), row]));
  assert(!map.has('') && !map.has(undefined));
  assert.equal(map.size, rows.length, 'missing or duplicate key');
  return map;
}

const base = '../teaching/liberal-arts/';
const courses = keyed(table(base + 'courses.tsv'), r => r.course);
const readings = keyed(table(base + 'readings.tsv'), r => r.reading);
const assignments = keyed(table(base + 'assignments.tsv'), r => r.assignment);
const questions = keyed(table(base + 'questions.tsv'), r => r.id);
const sections = keyed(table('sections.tsv'), r => r.course);
const index = table('liberal-arts-index.tsv');
const details = table('liberal-arts.tsv');
const view = read('liberal-arts.md');
const route = row => [row.unitid, row.field, row.edition].join('/');
const records = keyed(index, route);
const schools = new Map();
const totals = new Map();

for (const row of index) {
  assert.equal(row.school, schools.get(row.unitid) ?? row.school);
  schools.set(row.unitid, row.school);
  assert(row.edition && row.total && row.locator && row.program);
  assert.equal(new URL(row.url).protocol, 'https:');
  assert(view.includes('](<' + row.url + '>)'), route(row));
  if (row.rule_table.startsWith('https:')) {
    assert.match(row.rule_table, /^https:\/\/github.com\/bl4ckb4ll\/blackball\/blob\/[0-9a-f]{40}\/education\/history\/majors.tsv$/);
    assert.equal(row.field, 'History');
  } else {
    if (!totals.has(row.rule_table)) totals.set(row.rule_table, table(row.rule_table));
    const original = totals.get(row.rule_table).find(x => x.school === row.school && (x.field ?? 'Philosophy') === row.field &&
      (x.url ?? x.source_url) === row.url && (x.edition ?? x.catalog_year) === row.edition);
    assert(original, route(row));
    assert.equal(original.total, row.total);
    assert.equal(original.program, row.program);
    assert.equal(original.locator, row.locator);
    assert.equal(original.field ?? 'Philosophy', row.field);
    assert.equal(original.unitid ?? row.unitid, row.unitid);
  }
}
for (const row of keyed(details, route).values()) {
  assert.equal(records.get(route(row))?.rule_table, 'liberal-arts.tsv');
  assert(row.core && row.choices && row.finish && row.limits && row.qualification);
}
assert.equal(schools.size, 25);
for (const [id, school] of schools) {
  const fields = index.filter(x => x.unitid === id).map(x => x.field);
  assert.deepEqual(new Set(fields), new Set(['History', 'Philosophy',
    ['Bard College', 'Hamilton College'].includes(school) ? 'Literature' : 'English']), school);
}
for (const row of table('assessments.tsv')) {
  assert.equal(schools.get(row.unitid), row.school);
  assert(index.some(x => x.unitid === row.unitid && x.field === row.field));
  assert(row.stage && row.task && row.conditions && row.document_period && row.locator);
  assert.equal(new URL(row.source).protocol, 'https:');
}

assert.deepEqual(new Set(courses.keys()), new Set(sections.keys()));
assert.deepEqual(new Set(schools.values()), new Set([...courses.values()].map(x => x.college)));
for (const [id, section] of sections) {
  const record = courses.get(id);
  assert.equal(schools.get(section.unitid), record.college);
  assert.equal(section.school, record.college);
  for (const name of ['term', 'code', 'title', 'instructor_or_team', 'syllabus'])
    assert.equal(section[name], record[name], id);
  if (section.placement === 'unclassified') {
    assert(!section.field && !section.rule_or_comparison && !section.finding);
  } else {
    assert(section.finding && section.rule_or_comparison && section.locator, id);
    assert(index.some(x => x.unitid === section.unitid && x.field === section.field));
  }
  for (const [name, collection] of Object.entries({readings, assignments, questions})) {
    const count = [...collection.values()].filter(r => r.course === id).length;
    assert.equal(+section[name], count, id + ' ' + name);
  }
}
for (const rows of [readings, assignments, questions])
  for (const row of rows.values()) assert(courses.has(row.course));
for (const q of questions.values()) {
  assert.equal(assignments.get(q.assignment)?.course, q.course, q.id);
  assert.equal(q.reading_basis === 'open', q.reading_links === '', q.id);
  if (q.reading_links) for (const id of q.reading_links.split('|'))
    assert.equal(readings.get(id)?.course, q.course, q.id);
}

const matches = [...sections.values()].filter(s => s.placement === 'same year option');
assert.deepEqual(matches.map(s => s.course).sort(), [
  'brynmawr-feminist-2014', 'brynmawr-literacy-2017', 'brynmawr-public-2016',
  'hamilton-asia-2008', 'holyoke-writing-2024', 'smith-writing-2023'
]);
assert.equal(sections.get('kenyon-japan-2004').placement, 'number changed');
assert.equal(sections.get('reed-junior-2008').placement, 'required category');
assert.equal(sections.get('macalester-historians-2011').placement, 'later required number');
assert.equal(questions.get('hamilton-asia-2008-four-1').reading_links, 'hamilton-asia-2008-genji');
console.log(schools.size, 'colleges,', records.size, 'program records,', sections.size,
  'offerings,', readings.size, 'reading entries,', assignments.size, 'assignments,', questions.size, 'tasks and options');
