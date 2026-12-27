// Build the index from Blackball’s reviewed tables. No network or working-directory assumptions.
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

// These five tables also exist on the separate philosophy branch at dc5eb74ee39028f418386759ec3c323bb7262309.
// Use the local collection as soon as it lands. Never mix a partial directory with older blobs.
const supplement = 'philosophy/2026-12-27/';
const have_supplement = existsSync(new URL('../../' + supplement, import.meta.url));
const pinned = new Map([
  ['courses', 'be25732d03e08066e0c05b5d2e2dd149f8a889e7'],
  ['readings', 'edb320f0db5fbc1632236d4be08cdd4467d4c4fe'],
  ['tasks', '69933d12a5b9ab1daada8b0dad038bf733a2383d'],
  ['task-readings', '0495f4549b55294759be30630949c02e0f5d02bf'],
  ['michigan', '3ea11be3d04965fd443428fb79e559db263c9afc']
]);
function input(path) {
  if (have_supplement || !path.startsWith(supplement)) {
    return readFileSync(new URL('../../' + path + '.tsv', import.meta.url), 'utf8');
  }
  const blob = get(pinned, path.slice(supplement.length));
  try {
    return execFileSync('git', ['cat-file', 'blob', blob], {
      cwd: fileURLToPath(new URL('.', import.meta.url)), encoding: 'utf8'
    });
  } catch (cause) {
    throw Error('Missing ' + path + '.tsv. See sources.md for the philosophy revision.', { cause });
  }
}

function table(path) {
  const text = input(path);
  const [header, ...lines] = text.replace(/\r?\n$/, '').split(/\r?\n/);
  const fields = header.split('\t');
  return lines.map((line, i) => {
    const cells = line.split('\t');
    assert.equal(cells.length, fields.length, path + ' line ' + (i + 2));
    return Object.fromEntries(fields.map((field, j) => [field, cells[j]]));
  });
}

function index(rows, column) {
  const map = new Map();
  for (const row of rows) {
    const key = row[column];
    assert(key && !map.has(key), 'Missing or duplicate ' + column + ' ' + key);
    map.set(key, row);
  }
  return map;
}

function get(map, key) {
  assert(map.has(key), 'Unresolved reference ' + key);
  return map.get(key);
}

const liberal = 'teaching/liberal-arts/';
const philosophy = 'philosophy/readings/';
const records = new Map();

function record(id, school, code, title, term, credit, note, kind, links) {
  assert(id && !records.has(id), 'Duplicate document ' + id);
  const entry = { id, school, code, title, term, credit, note, kind, links,
    readings: [], assignments: [], examples: [] };
  records.set(id, entry);
  return entry;
}

for (const c of table(liberal + 'courses')) {
  const links = [['Syllabus', c.syllabus]];
  if (c.schedule !== c.syllabus) links.push(['Reading schedule', c.schedule]);
  if (c.additional_context) links.push(['Course site', c.additional_context]);
  record(c.course, c.college, c.code, c.title, c.term, c.instructor_or_team, c.notes,
    'offering', links);
}
for (const r of table(liberal + 'readings')) {
  get(records, r.course).readings.push({ id: r.reading, title: r.work_and_extent,
    author: r.author_or_editor, date: r.meeting_or_locator, url: r.schedule });
}
const assignments = index(table(liberal + 'assignments'), 'assignment');
for (const a of assignments.values()) {
  a.tasks = [];
  get(records, a.course).assignments.push(a);
}
for (const q of index(table(liberal + 'questions'), 'id').values()) {
  const a = get(assignments, q.assignment);
  assert.equal(q.course, a.course);
  assert.equal(q.source, a.source);
  a.tasks.push({ id: q.id, label: q.option, text: q.task_paraphrase,
    links: q.reading_links ? q.reading_links.split('|').map(id => ({ id, basis: q.reading_basis })) : [] });
}

const inventory = index(table(philosophy + 'inventory'), 'id');
for (const c of table(philosophy + 'documents')) {
  const source = get(inventory, c.document);
  assert.equal(source.relation, 'primary');
  const uncertain = ['other', 'unresolved'].includes(c.kind);
  const school = c.document === 'd99dca4aa4215a1b2010' ? 'UNC (hosted by Oberlin College)' :
    uncertain ? 'Source host only · ' + source.school : source.school;
  record(c.document, school, c.code, c.title, c.term, c.instructor, c.notes, c.kind,
    [['Course document', source.url]]);
}
for (const r of table(philosophy + 'readings')) {
  const source = get(inventory, r.source);
  assert.equal(source.document, r.document);
  get(records, r.document).readings.push({ ...r, url: source.url });
}
for (const r of table(supplement + 'michigan')) {
  get(records, r.key).readings.push(r);
}

const courses = index(table(supplement + 'courses'), 'key');
for (const c of courses.values()) {
  record(c.key, c.school, c.code, c.title, c.term, c.instructor, c.note, 'offering',
    [['Course document', c.url]]).locator = c.locator;
}
for (const r of table(supplement + 'readings')) {
  const source = get(courses, r.key);
  get(records, r.key).readings.push({ ...r, url: source.url });
}
const tasks = index(table(supplement + 'tasks'), 'id');
for (const t of tasks.values()) {
  t.links = [];
  get(records, t.key).assignments.push({ label: t.kind, locator: t.locator, source: t.url,
    tasks: [{ id: t.id, text: t.task, links: t.links }] });
}
for (const pair of table(supplement + 'task-readings')) {
  const task = get(tasks, pair.task_id);
  assert.equal(pair.key, task.key);
  task.links.push({ id: pair.reading_id, basis: pair.basis, note: pair.note });
}
for (const c of courses.values()) {
  const course = get(records, c.key);
  assert.equal(course.readings.length, Number(c.readings), c.key);
  assert.equal(course.assignments.length, Number(c.tasks), c.key);
}

// The same schedule and paper appear in both collections. Keep the more complete
// calendar, the grouped paper choices, and the separate exam/paper policy.
function combine_wallace() {
  const paper = get(records, 'oberlin-reality-2010');
  const calendar = get(records, 'ober120');
  for (const field of ['credit', 'title', 'term', 'school']) assert.equal(paper[field], calendar[field]);
  assert(paper.links.some(([, url]) => url === calendar.links[0][1]));
  const matches = new Map([
    ['aquinas', 'r-22ce93a67de035614c82'], ['hume', 'r-07391f83824ecfb1b859'],
    ['anselm', 'r-d59466b2f728e9345aae'], ['pascal', 'r-a02667d4279e6eb889ea'],
    ['mackie', 'r-f2d61c756dbf9a8299e2'], ['sider', 'r-1429487073b24257e8f9']
  ].map(([name, id]) => [paper.id + '-' + name, id]));
  const readings = index(calendar.readings, 'id');
  assert.equal(paper.readings.length, matches.size);
  for (const r of paper.readings) {
    const match = get(readings, get(matches, r.id));
    assert(r.author.endsWith(match.author));
    match.author = r.author;
    if (!match.edition) Object.assign(match, { title: r.title, portion: '' });
  }
  paper.readings = calendar.readings;
  const grouped = paper.assignments[0];
  const repeats = calendar.assignments.filter(a => a.source === grouped.source);
  assert.equal(repeats.length, grouped.tasks.length);
  for (const task of grouped.tasks) {
    const other = repeats.filter(a => a.locator.includes('option ' + task.label + ','));
    assert.equal(other.length, 1);
    assert.equal(other[0].tasks[0].links.length, 0);
    for (const link of task.links) link.id = get(matches, link.id);
  }
  paper.assignments.unshift(...calendar.assignments.filter(a => a.source !== grouped.source));
  paper.note += ' The tentative reading schedule was updated May 3.';
  records.delete(calendar.id);
}
combine_wallace();

for (const c of table('faculty-experience/course-sections')) {
  record([c.instructor_id, c.course_code, c.term, c.section].join('-'), c.institution,
    c.course_code, c.course_title, c.term, c.instructor, 'Section ' + c.section + ' · ' + c.evidence,
    'section', [['Section source', c.source_url]]);
}

// Keep observations about handouts distinct from instructor questions.
// A teaching statement without a course does not establish a class.
const people = index(table('teaching/people'), 'person_id');
const sources = index(table('teaching/sources'), 'source_id');
const extra = new Map();
for (const check of table('teaching/checks')) {
  const teacher = get(people, check.person_id);
  const material = check.material_ids === '-' ? [] :
    check.material_ids.split(' ').map(id => get(sources, id));
  const example = { label: check.setting, term: check.term, text: check.student_evidence, material };
  if (!/\b(?:math|phil|cmse) \d+/i.test(check.setting)) {
    if (!extra.has(teacher.person)) extra.set(teacher.person, []);
    extra.get(teacher.person).push(example);
    continue;
  }
  const is_cmse = check.setting.startsWith('Michigan State · CMSE 801,');
  const setting = is_cmse ? 'Michigan State · CMSE 801' : check.setting;
  const term = is_cmse ? 'fall 2026' : check.term;
  const id = [teacher.person_id, setting, term].join('-');
  const [school, code] = setting.includes(' · ') && !setting.startsWith('Math 34') ?
    setting.split(' · ') : ['', setting];
  const entry = records.get(id) ?? record(id, school, code, '', term, teacher.person,
    is_cmse ? 'Shared course materials. Individual authorship is unresolved.' : '', 'example', []);
  entry.examples.push(example);
}

export const slug = name => name.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
  .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Only reviewed credits are expanded. The source spelling stays on the course.
const aliases = new Map([
  ['pomona-markets-2013', ['Eleanor Brown', 'Michael Green']],
  ['d99dca4aa4215a1b2010', ['Megan Wallace']],
  ['1ae24a9cee77f01d0227', ['Clovis Y. Karam']],
  ['60269cb4d801e399a25e', ['Gary D. Krenz']],
  ['298b0ca9793906cfbd76', ['Robert Barnard']],
  ['8a94498c95b4f6c18497', ['Charles L. Griswold']],
  ['006ce178b62cfadb3b3c', ['Larry Busk']],
  ['ae33a724f00a7d904005', ['Larry Busk']],
  ['f02528367e5ab48b9ebf', ['Peter A. Warnek']],
]);
const names = new Map();
function profile(name) {
  const id = slug(name);
  assert(id);
  if (!names.has(id)) names.set(id, { id, name, entries: [], aliases: [], extra: [] });
  const person = names.get(id);
  assert.equal(person.name, name);
  return person;
}

for (const entry of records.values()) {
  const readings = index(entry.readings, 'id');
  for (const a of entry.assignments) {
    assert(a.tasks.length);
    for (const task of a.tasks) {
      for (const link of task.links) link.reading = get(readings, link.id);
    }
  }
  if (!entry.credit) continue;
  const credits = entry.credit.replace(/, multiple lecturers$/, '').replace(/ \([^)]+\)/g, '').split(/ and |, /);
  entry.credits = credits;
  entry.names = aliases.get(entry.id) ?? credits;
  assert.equal(credits.length, entry.names.length);
  assert.equal(new Set(entry.names).size, entry.names.length);
  for (const [i, name] of entry.names.entries()) {
    const person = profile(name);
    if (name !== credits[i] && !person.aliases.includes(credits[i])) person.aliases.push(credits[i]);
    person.entries.push(entry);
  }
}
// Append recovered courses so that existing numbered course links stay put.
// A lead can mention a person in the explanation. Only a documented match
// may supply a name to the profile index.
export function review_instructors(entries, rows) {
  const reviews = index(rows, 'document');
  const reviewed = [];
  for (const row of reviews.values()) {
    const c = get(entries, row.document);
    assert(!c.credit, 'Already credited ' + c.id);
    assert.equal(c.links[0][1], row.document_url, 'Changed source ' + c.id);
    assert.equal(row.source_term, c.term, 'Changed term ' + c.id);
    assert(row.basis.trim(), 'Missing explanation ' + c.id);
    assert(['university', 'secondary', 'lead', 'open', 'general'].includes(row.status), c.id);
    const matched = ['university', 'secondary'].includes(row.status);
    assert.equal(Boolean(row.name.trim()), matched, 'Invalid instructor ' + c.id);
    if (matched) {
      assert(row.evidence && row.evidence !== row.document_url, 'Missing instructor evidence ' + c.id);
      assert(!['master', 'sample', 'variant'].includes(c.kind), 'Check document type ' + c.id);
    }
    if (row.additional) assert(row.evidence);
    for (const url of [row.evidence, row.additional].filter(Boolean)) {
      assert(/^https?:$/.test(new URL(url).protocol));
    }
    reviewed.push({ course: c, ...row });
  }
  return reviewed;
}

export const reviews = review_instructors(records, table('teaching/professors/instructor-review'));
for (const review of reviews) {
  const c = review.course;
  if (review.evidence) c.links.push(['Evidence', review.evidence]);
  if (review.additional) c.links.push(['Cross-check', review.additional]);
  if (!review.name) continue;
  if (c.id === '7c6cb07a5375cd9446ae') {
    c.term = 'Summer Evening 2011';
    c.kind = 'offering';
  }
  if (c.id === '1a96eb3452c4515bacce') {
    c.school = 'UNC Chapel Hill (hosted by Oberlin College)';
    c.term = 'Fall 2008';
    c.kind = 'offering';
  }
  if (c.id === 'eb579f57c75f63df65b0') c.code = 'Phil 3332';
  const person = profile(review.name);
  c.credit = person.name;
  c.credits = c.names = [person.name];
  c.attribution = { status: review.status, basis: review.basis };
  person.entries.push(c);
}

// Narrative belongs to a reviewed person ID, never to a guessed name match.
const checked_source = (person, id) => {
  const row = get(sources, id);
  assert.equal(row.person, person.name, 'Wrong source owner for ' + person.id);
  return row;
};
for (const teacher of people.values()) {
  const person = profile(teacher.person);
  person.statement = checked_source(person, teacher.teaching_statement).url;
  person.materials = [teacher.teaching_statement, teacher.research_statement, teacher.cv, teacher.identity_source]
    .filter(id => id !== '-').map(id => checked_source(person, id));
  person.extra = extra.get(teacher.person) ?? [];
}

const source_labels = {
  profile: 'Author profile', teaching_page: 'Teaching page', teaching_statement: 'Teaching statement',
  research_statement: 'Research statement', cv: 'CV'
};
function introduction_link(person, ref) {
  if (/^https?:\/\//.test(ref)) {
    const domain = new URL(ref).hostname.replace(/^www\./, '');
    return [domain, ref];
  }
  const row = checked_source(person, ref);
  assert(Object.hasOwn(source_labels, row.kind), ref);
  return [source_labels[row.kind], row.url];
}

// Source log IDs let the teaching collection supply the actual statement and CV links.
// Keep the public name separate from the source credit and the stable page address.
export function attach_introductions(persons, rows) {
  const notes = index(rows, 'profile');
  for (const id of notes.keys()) assert(persons.has(id), 'Unknown profile ' + id);
  for (const p of persons.values()) {
    const note = get(notes, p.id);
    assert(note.introduction.trim() && note.source.trim(), 'Missing introduction or source for ' + p.id);
    p.introduction = note.introduction;
    p.display = note.public_name || p.name;
    p.references = [];
    const refs = [note.source, note.additional_source, ...(p.materials ?? []).map(r => r.source_id)];
    for (const ref of refs.filter(Boolean)) {
      const link = introduction_link(p, ref);
      if (!p.references.some(([, url]) => url === link[1])) p.references.push(link);
    }
    p.selections = [];
  }
}
attach_introductions(names, table('teaching/professors/introductions'));
for (const row of table('teaching/professors/selections')) {
  assert(row.title && row.note && row.url, 'Incomplete selection for ' + row.profile);
  get(names, row.profile).selections.push(row);
}

export const surname = name => name.match(/(?:Van Norden|de Bres|de Oliveira|De Loera|\S+)$/)[0];
export const profiles = [...names.values()].sort((a, b) =>
  surname(a.name).localeCompare(surname(b.name), 'en') || a.name.localeCompare(b.name, 'en'));
export const attributed = [...records.values()].filter(c => c.credit);
export const unattributed = [...records.values()].filter(c => !c.credit);
export const task_count = entries => entries.reduce((n, c) =>
  n + c.assignments.reduce((k, a) => k + a.tasks.length, 0), 0);
export const reading_count = entries => entries.reduce((n, c) => n + c.readings.length, 0);
