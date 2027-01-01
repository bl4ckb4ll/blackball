// Build the course pages from the four adjacent tables. Check without writing by default.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';

const path = name => new URL(name, import.meta.url);
const read = name => readFileSync(path(name), 'utf8');
const write = process.argv[2] === '--write';
assert(process.argv.length === 2 || (write && process.argv.length === 3), 'Expected no argument or --write');

function rows(name) {
  const [first, ...lines] = read(name + '.tsv').replace(/\r?\n$/, '').split(/\r?\n/);
  const header = first.split('\t');
  return lines.map((line, n) => {
    const values = line.split('\t');
    assert.equal(values.length, header.length, name + ' line ' + (n + 2));
    return Object.fromEntries(header.map((key, i) => [key, values[i]]));
  });
}

function index(name, key, required) {
  const map = new Map();
  for (const row of rows(name)) {
    const id = row[key];
    assert(/^[a-z0-9-]+$/.test(id) && !map.has(id), name + ' bad or repeated key ' + id);
    for (const field of required) assert(row[field]?.trim(), id + ' missing ' + field);
    for (const field of ['syllabus', 'schedule', 'assignments', 'source', 'profile']) {
      if (row[field]) assert(/^https?:\/\/[^\s<>]+$/.test(row[field]), id + ' bad URL ' + field);
    }
    map.set(id, row);
  }
  return map;
}

const courses = index('courses', 'course', ['college', 'title', 'kind', 'syllabus', 'schedule', 'assignments', 'page']);
const readings = index('readings', 'reading', ['course', 'status', 'title', 'source']);
const assignments = index('assignments', 'assignment', ['course', 'instructions', 'source']);
const links = rows('assignment-readings');
const pairs = new Set();
for (const id of assignments.keys()) assert(!readings.has(id), 'Ambiguous page anchor ' + id);
const assignmentLabel = a => a.deadline_or_meeting || a.locator || 'Course work';
for (const row of [...readings.values(), ...assignments.values()]) {
  assert(courses.has(row.course), 'Unknown course ' + row.course);
}
for (const l of links) {
  assert.equal(readings.get(l.reading)?.course, l.course, 'Wrong reading ' + l.reading);
  assert.equal(assignments.get(l.assignment)?.course, l.course, 'Wrong assignment ' + l.assignment);
  assert(['prompt', 'reading set', 'schedule', 'choice', 'week choice', 'example', 'uncertain'].includes(l.basis), l.basis);
  const key = [l.assignment, l.reading, l.scope].join('/');
  assert(!pairs.has(key), 'Duplicate link ' + key);
  pairs.add(key);
}

const clean = text => text.replaceAll('|', '\\|').replaceAll('*', '\\*');
const source = (label, url) => '[' + clean(label) + '](<' + url + '>)';
const join = parts => parts.filter(Boolean).join(' · ');
const basis = {
  prompt: 'Named in the task', 'reading set': 'Assigned as a group', schedule: 'On the schedule', choice: 'Choice',
  'week choice': 'Choice of week', example: 'Suggested example', uncertain: 'Uncertain'
};

function page(c) {
  const list = Array.from(readings.values()).filter(r => r.course === c.course);
  const work = Array.from(assignments.values()).filter(a => a.course === c.course);
  const materials = [source('Syllabus', c.syllabus)];
  if (c.schedule !== c.syllabus) materials.push(source('Schedule', c.schedule));
  if (![c.syllabus, c.schedule].includes(c.assignments)) materials.push(source('Assignments', c.assignments));
  if (c.profile) materials.push(source('Teacher profile', c.profile));
  const lines = [
    '[All courses](../README.md) · [Reading list](#reading-list) · [Student work](#student-work)', '',
    '# ' + c.title, '',
    join([c.college, c.code, c.term, c.kind === 'offering' ? '' : c.kind]), '',
    c.instructor_or_team || 'Instructor unconfirmed', '', join(materials), '',
    c.notes, '', '## Student work', ''
  ];
  for (const a of work) {
    const heading = assignmentLabel(a);
    lines.push('<a name="' + a.assignment + '"></a>', '');
    lines.push('**' + heading + '** · ' + source(a.locator && a.locator !== heading ? a.locator : 'Source', a.source), '',
      a.instructions, '');
    if (a.reading_evidence) lines.push(a.reading_evidence, '');
    const groups = new Map();
    for (const l of links.filter(l => l.assignment === a.assignment)) {
      const label = join([basis[l.basis], l.scope === 'Whole task' ? '' : l.scope]);
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(l.reading);
    }
    for (const [label, ids] of groups) {
      lines.push('- ' + label + ' — ' + ids.map(id => {
        const item = readings.get(id);
        return '[' + clean(item.title).replace(/[\[\]]/g, '') + '](#' + id + ')';
      }).join(', '));
    }
    if (groups.size) lines.push('');
  }
  lines.push('## Reading list', '');
  if (list.length) {
    lines.push('The meeting or source label links to the course document.', '',
      '| Meeting or source | Status | Author and work |', '| --- | --- | --- |');
  } else {
    lines.push('The public syllabus describes the reading assignments without listing individual titles.');
  }
  for (const r of list) {
    const label = r.meeting || r.locator || 'Source';
    const details = join([r.edition, r.portion]);
    const title = (r.author_or_editor ? clean(r.author_or_editor) + ' · ' : '') +
      '**' + clean(r.title) + '**' + (details ? ' · ' + clean(details) : '');
    const mark = '<a name="' + r.reading + '"></a>';
    lines.push('| ' + mark + source(label, r.source) + ' | ' + r.status + ' | ' + title + ' |');
  }
  lines.push('', '[All courses](../README.md) · [Student work](#student-work)', '');
  return lines.join('\n');
}

const pages = new Map();
for (const c of courses.values()) {
  assert(/^[a-z0-9-]+\.md$/.test(c.page) && !pages.has(c.page), 'Invalid page ' + c.page);
  pages.set(c.page, page(c));
}
if (write) mkdirSync(path('courses/'), { recursive: true });
for (const [file, contents] of pages) {
  if (write) writeFileSync(path('courses/' + file), contents);
  else assert(read('courses/' + file) === contents, 'Stale page ' + file);
}
assert.deepEqual(readdirSync(path('courses/')).sort(), [...pages.keys()].sort(), 'Unexpected course pages');

// File by title, keeping separate rows for every appearance, even within a class.
function sortTitle(title) {
  return title.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(?:an?|the) /, '');
}
const byLetter = new Map(['0', ...'abcdefghijklmnopqrstuvwxyz'].map(key => [key, []]));
for (const r of readings.values()) {
  const key = sortTitle(r.title);
  const entries = byLetter.get(key[0]) || byLetter.get('0');
  entries.push({ key, r });
}
const ranges = ['a-d', 'e-k', 'l-r', 's-z'];
const navigation = ranges.map(range => '[' + range.toUpperCase().replace('-', '–') +
  '](' + range + '.md)').join(' · ');
const indexFiles = new Map();
// Two portions assigned on one day need distinct labels in the index.
const appearanceKey = r => JSON.stringify([r.course, r.meeting, r.title]);
const seen = new Set();
const repeats = new Set();
for (const r of readings.values()) {
  const key = appearanceKey(r);
  if (seen.has(key)) repeats.add(key);
  seen.add(key);
}
const intro = [
  '# Index of readings and media', '', '[All courses](../README.md) · [Compare reading lists](../compare.md)', '',
  'Find a title and follow the course link to its place in the reading list. ' +
  'The date or topic there leads to the source. Initial A, An and The are ignored for sorting. ' +
  'Each appearance has its own row. Short titles and descriptions follow the course records.', '',
  '| Titles | Jump to a letter | Entries |', '| --- | --- | ---: |'
];
const indexCell = value => clean(value).replace(/([\[\]])/g, '\\$1');
let indexed = 0;
for (const range of ranges) {
  const file = range + '.md';
  const letters = [...byLetter.keys()].filter(k => byLetter.get(k).length &&
    ((k === '0' && range === 'a-d') || (k >= range[0] && k <= range[2])));
  const label = k => k === '0' ? 'Numbers and symbols' : k.toUpperCase();
  const jump = prefix => letters.map(k => '[' + label(k) + '](' + prefix + '#' +
    label(k).toLowerCase().replaceAll(' ', '-') + ')').join(' · ');
  const nav = '[Title index](README.md) · ' + navigation + ' · [Courses](../README.md)';
  const lines = ['# Reading titles ' + range.toUpperCase().replace('-', '–'), '', nav, '', jump(''), ''];
  let count = 0;
  for (const letter of letters) {
    lines.push('## ' + label(letter), '', '| Title and author | Course and meeting | Status |', '| --- | --- | --- |');
    const group = byLetter.get(letter);
    group.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
    for (const { r } of group) {
      const c = courses.get(r.course);
      const detail = repeats.has(appearanceKey(r)) ? r.portion || r.edition : '';
      const title = join([indexCell(r.title), indexCell(r.author_or_editor), indexCell(detail)]);
      const course = indexCell(join([c.college, c.code || c.title, r.meeting]));
      lines.push('| ' + title + ' | [' + course + '](../courses/' + c.page + '#' + r.reading +
        ') | ' + indexCell(r.status) + ' |');
      count++;
    }
    lines.push('', jump('') + ' · ' + nav, '');
  }
  indexed += count;
  intro.push('| [' + range.toUpperCase().replace('-', '–') + '](' + file + ') | ' + jump(file) + ' | ' + count + ' |');
  indexFiles.set(file, lines.join('\n'));
}
assert.equal(indexed, readings.size);
indexFiles.set('README.md', intro.concat(['', '[All entries as TSV](../readings.tsv)', '']).join('\n'));
if (write) mkdirSync(path('titles/'), { recursive: true });
for (const [file, contents] of indexFiles) {
  if (write) writeFileSync(path('titles/' + file), contents);
  else assert(read('titles/' + file) === contents, 'Stale title index ' + file);
}
assert.deepEqual(readdirSync(path('titles/')).sort(), [...indexFiles.keys()].sort(), 'Unexpected title index files');


// Keep each task's source and reading evidence on its course page.
const schools = new Map();
for (const c of courses.values()) {
  if (!schools.has(c.college)) schools.set(c.college, []);
  schools.get(c.college).push(c);
}
const schoolNames = [...schools.keys()].sort();
const schoolAnchor = name => 'school-' + schools.get(name)[0].course;
const taskIndex = [
  '# What students were asked to do', '',
  '[Course guide](README.md) · [Reading titles](titles/README.md) · [Assignment data](assignments.tsv)', '',
  'Select a school, or search this page for a topic. Follow a date or task label to the source, ' +
  'reading choices and evidence for that assignment. Instructions are paraphrased. ' +
  'A draft describes planned work and a recurring task may have a single entry.', '',
  schoolNames.map(name => '[' + name + '](#' + schoolAnchor(name) + ')').join(' · '), ''
];
let taskCount = 0;
for (const name of schoolNames) {
  taskIndex.push('<a name="' + schoolAnchor(name) + '"></a>', '', '## ' + name, '');
  for (const c of schools.get(name)) {
    const metadata = join([c.code, c.term, c.kind === 'offering' ? '' : c.kind, c.instructor_or_team]);
    taskIndex.push('### [' + indexCell(c.title) + '](courses/' + c.page + ')', '', metadata, '');
    for (const a of assignments.values()) {
      if (a.course !== c.course) continue;
      taskIndex.push('- [' + indexCell(assignmentLabel(a)) + '](courses/' + c.page + '#' +
        a.assignment + ') · ' + a.instructions);
      taskCount++;
    }
    taskIndex.push('');
  }
  taskIndex.push('[All schools](#what-students-were-asked-to-do)', '');
}
assert.equal(taskCount, assignments.size);
if (write) writeFileSync(path('assignments.md'), taskIndex.join('\n'));
else assert(read('assignments.md') === taskIndex.join('\n'), 'Stale assignment index');

if (!write) {
  const guide = read('README.md');
  for (const file of pages.keys()) assert(guide.includes('](courses/' + file + ')'), 'Unlisted course ' + file);
  for (const count of [
    courses.size + ' course documents at ' + schools.size + ' institutions',
    readings.size.toLocaleString('en-US') + ' reading and media entries',
    assignments.size + ' assignment records',
    links.length + ' links'
  ]) assert(guide.includes('**' + count + '**'), 'Update README.md to show ' + count);
  for (const file of ['README.md', 'compare.md', 'sources.md', 'assignments.md']) {
    for (const [, course, anchor] of read(file).matchAll(/\]\(courses\/([\w-]+\.md)(?:#([\w-]+))?\)/g)) {
      const page = pages.get(course);
      assert(page, file + ' links to missing course ' + course);
      if (anchor && !['student-work', 'reading-list'].includes(anchor)) {
        assert(page.includes('<a name="' + anchor + '"></a>'), file + ' has stale course link ' + anchor);
      }
    }
  }
}
console.log(courses.size, 'courses,', schools.size, 'institutions,', readings.size, 'reading and media entries,',
  assignments.size, 'assignment records,', links.length, 'links');
