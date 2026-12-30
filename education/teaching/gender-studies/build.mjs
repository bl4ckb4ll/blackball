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
    const heading = a.deadline_or_meeting || a.locator || 'Course work';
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
const institutions = new Set([...courses.values()].map(c => c.college));
if (!write) {
  const guide = read('README.md');
  for (const file of pages.keys()) assert(guide.includes('](courses/' + file + ')'), 'Unlisted course ' + file);
  for (const count of [
    courses.size + ' course documents at ' + institutions.size + ' institutions',
    readings.size.toLocaleString('en-US') + ' reading and media entries',
    assignments.size + ' assignment records',
    links.length + ' links'
  ]) assert(guide.includes('**' + count + '**'), 'Update README.md to show ' + count);
  for (const file of ['README.md', 'compare.md', 'sources.md']) {
    for (const [, course, anchor] of read(file).matchAll(/\]\(courses\/([\w-]+\.md)(?:#([\w-]+))?\)/g)) {
      const page = pages.get(course);
      assert(page, file + ' links to missing course ' + course);
      if (anchor && !['student-work', 'reading-list'].includes(anchor)) {
        assert(page.includes('<a name="' + anchor + '"></a>'), file + ' has stale reading link ' + anchor);
      }
    }
  }
}
console.log(courses.size, 'courses,', institutions.size, 'institutions,', readings.size, 'reading and media entries,',
  assignments.size, 'assignment records,', links.length, 'links');
