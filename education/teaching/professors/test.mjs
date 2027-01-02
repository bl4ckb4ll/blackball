import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { attach_introductions, profiles, attributed, unattributed, task_count, reading_count,
  reviews, review_instructors } from './catalog.mjs';
import { page, directory, link_prompts, instructor_review } from './pages.mjs';
import './build.mjs';

const find = name => profiles.find(p => p.name === name);
const file = path => new URL(path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');

test('every profile and question link resolves in the committed pages', () => {
  const list = directory();
  for (const p of profiles) {
    assert(list.includes('](by-name/' + p.id + '.md)'));
    const body = page(p);
    const anchors = [...body.matchAll(/<a name="([^"]+)">/g)].map(m => m[1]);
    assert.equal(new Set(anchors).size, anchors.length, p.name);
    for (const [, target] of body.matchAll(/\]\(#([^)]+)\)/g)) {
      assert(anchors.includes(target), p.name + ' ' + target);
    }
    for (const [, path] of body.matchAll(/\]\(([^()<>]+\.md)\)/g)) {
      assert(existsSync(file('by-name/' + path)), path);
    }
    assert.equal(anchors.filter(id => id.startsWith('read-')).length, reading_count(p.entries));
  }
});

test('every instructor on the liberal arts page is linked, including both artists and the chairs', () => {
  const prompts = read('../liberal-arts/prompts.md');
  assert.equal(link_prompts(prompts), prompts);
  const links = [...prompts.matchAll(/\]\(\.\.\/professors\/by-name\/([^()]+\.md)\)/g)];
  assert.equal(links.length, 70);
  for (const [, path] of links) assert(existsSync(file('by-name/' + path)));
  assert.match(prompts, /rick-lowe\.md\) \(visiting artist\)/);
  assert.match(prompts, /sonia-sabnis\.md\) \(chair\), multiple lecturers/);
});

test('course counts do not multiply joint credits, units, variants or paper choices', () => {
  assert.equal(attributed.length, 505);
  assert.equal(unattributed.length, 27);
  assert.equal(profiles.filter(p => p.entries.length).length, 355);
  assert.equal(new Set(profiles.flatMap(p => p.entries)).size, attributed.length);
  assert.equal(reading_count(attributed), 8565);
  assert.equal(task_count(attributed), 704);
  assert.equal(find('Stacie Cassarino').entries.length, 3);
  assert.equal(find('Nkechi Nnadi').entries[0].examples.length, 2);
  assert.equal(find('Michael Green').entries[1], find('Eleanor Brown').entries[0]);
  assert.equal(find('Anne Dalke').entries.length, 3);
  assert.equal(find('Jody Cohen').entries.length, 2);
  assert.equal(find('Stacie Cassarino').entries[0].assignments.find(a => a.label === 'Essay 2').tasks.length, 9);
  assert.equal(find('Daniel Greco').entries.filter(c => c.kind === 'offering').length, 1);
  assert.equal(find('Benjamin Berger').entries.length, 3);
  assert.equal(find('Timothy J. Freeman').entries.length, 12);
  assert.notEqual(find('Feldman'), find('Fred Feldman'));
  assert.notEqual(find('Rin Ray'), find('Arunima Ray'));
});

test('the Oberlin calendar augments the paper without converting context into citations', () => {
  const p = find('Megan Wallace');
  const [metaphysics, reality, unc] = p.entries;
  assert.equal(metaphysics.assignments[0].tasks[2].links[0].reading.author, 'David and Stephanie Lewis');
  assert.equal(reality.readings.length, 28);
  assert.equal(task_count([reality]), 6);
  const tasks = reality.assignments[1].tasks;
  assert.equal(tasks[1].links[0].basis, 'schedule');
  assert.equal(tasks[1].links[0].reading.author, 'David Hume');
  assert.match(tasks[4].links[1].reading.edition, /Conee/);
  assert.match(unc.school, /UNC \(hosted by Oberlin College\)/);
  assert.match(unc.note, /UNC/);
});

test('preserve optional material, exercise choices and open-ended assignments', () => {
  const moss = find('Sarah Moss').entries.find(c => c.term === 'Fall 2019');
  assert.equal(moss.readings.filter(r => r.role === 'scheduled').length, 42);
  assert.equal(moss.readings.filter(r => r.role === 'optional').length, 7);
  const trauma = find('Justin Dainer-Best').entries[0];
  assert.equal(trauma.assignments.length, 3);
  assert(trauma.assignments.every(a => !a.tasks[0].links.length));
  const evidence = find('Richard Wong').entries;
  assert.equal(evidence.length, 2);
  assert.equal(task_count(evidence), 0);
  assert.doesNotMatch(page(find('Richard Wong')), /Did Canvas have/);
});

test('every teacher has a sourced introduction before the course material', () => {
  const comparison = read('../compare.md');
  const introductions = new Set();
  for (const p of profiles) {
    const body = page(p);
    const opening = body.split('<a name="course-')[0];
    assert(opening.includes('# ' + p.display + '\n'), p.id);
    assert(opening.includes(p.introduction.slice(0, 12)), p.id);
    assert(!introductions.has(p.introduction), p.id);
    introductions.add(p.introduction);
    assert(p.references.length);
    for (const [, url] of p.references) assert(opening.includes('](<' + url + '>)'), p.id);
    for (const s of p.selections) assert(opening.includes('](<' + s.url + '>)'), p.id);
    if (!p.statement) continue;
    assert(comparison.includes('[' + p.name + '](professors/by-name/' + p.id + '.md)'), p.id);
    for (const item of p.materials) {
      assert.equal(item.person, p.name);
      assert(opening.includes('](<' + item.url + '>)'), p.id);
    }
  }
  assert.equal(introductions.size, 392);
  assert.match(page(find('Luke Wolcott')), /Research statement.*CV/);
  assert.match(page(find('Stacie Cassarino')), /Goldfish Are Ordinary.*Blackball/);
});

test('all 43 blank credits are accounted for and every match points to its own course', () => {
  assert.equal(reviews.length, 43);
  assert.equal(reviews.filter(r => r.status === 'university').length, 14);
  assert.equal(reviews.filter(r => r.status === 'secondary').length, 2);
  assert.equal(reviews.filter(r => r.status === 'general').length, 11);
  assert.equal(reviews.filter(r => r.status === 'lead').length, 4);
  const report = instructor_review();
  const matches = reviews.filter(r => r.name);
  assert.equal(new Set(matches.map(r => r.name)).size, 15);
  assert.equal(reading_count(matches.map(r => r.course)), 179);
  assert.equal(task_count(matches.map(r => r.course)), 6);
  assert.deepEqual(new Set(reviews.filter(r => !r.name).map(r => r.course)), new Set(unattributed));
  for (const r of reviews) {
    const c = r.course;
    assert(report.includes('](<' + r.document_url + '>)'));
    if (!r.name) {
      assert(!attributed.includes(c));
      assert(!profiles.some(p => p.entries.includes(c)));
      continue;
    }
    const p = find(r.name);
    const i = p.entries.indexOf(c);
    assert(i >= 0);
    const fragment = 'course-' + (i + 1);
    assert(report.includes('](by-name/' + p.id + '.md#' + fragment + ')'));
    const body = page(p).split('<a name="' + fragment + '"></a>')[1].split('<a name="course-')[0];
    assert(body.includes('](<' + r.evidence + '>)'));
    assert.equal(body.includes('Match from an outside source'), r.status === 'secondary');
  }
});

test('recovered records reuse people, preserve section boundaries and distinguish hosts', () => {
  assert.deepEqual(find('Paul Saka').entries.map(c => c.code), ['Phil 3333', 'Phil 3332']);
  assert.equal(find('Sean T. Murphy').entries[0].code, 'PHIL 1000-30I');
  assert.equal(find('Sean T. Murphy').entries.length, 1);
  assert.equal(find('David Forman').entries.length, 1);
  assert.equal(find('K. Rogers').entries.length, 2);
  assert.equal(find('Hettinger').entries.length, 3);
  const wallace = find('Megan Wallace').entries[3];
  assert.equal(wallace.term, 'Fall 2008');
  assert.equal(wallace.school, 'UNC Chapel Hill (hosted by Oberlin College)');
  assert.equal(find('Carl M. Johnson').entries[0].term, 'Summer Evening 2011');
  assert.equal(find('Reza Lahroodi').entries.length, 1);
  assert.equal(find('William Carlo Abad Sabillo').entries[0].id, 'uni1059');
  assert.notEqual(find('Janine Jones'), find('Jones'));
});

test('reject names on leads, changed documents, existing credits and unsupported matches', () => {
  const row = reviews.find(r => r.name);
  const entry = { ...row.course, credit: '' };
  const check = (change, c = entry) => review_instructors(new Map([[c.id, c]]), [{ ...row, ...change }]);
  assert.throws(() => check({status:'lead'}), /Invalid instructor/);
  assert.throws(() => check({name:''}), /Invalid instructor/);
  assert.throws(() => check({evidence:''}), /Missing instructor evidence/);
  assert.throws(() => check({document_url:'https:\/\/example.org/'}), /Changed source/);
  assert.throws(() => check({source_term:'Spring 2099'}), /Changed term/);
  assert.throws(() => check({}, row.course), /Already credited/);
  assert.throws(() => check({}, {...entry, kind:'master'}), /Check document type/);
});

test('verified public names retain addresses, original course credits and co-teachers', () => {
  const tucker = find('J. Tucker');
  assert.equal(tucker.display, 'Jennifer Tucker');
  assert.equal(tucker.id, 'j-tucker');
  assert.equal(tucker.entries[0].credit, 'J. Tucker');
  assert.match(directory(), /Jennifer Tucker\]\(by-name\/j-tucker.md\) \/ J\. Tucker/);
  assert.equal(find('Feldman').display, 'Susan Feldman');
  assert.equal(find('Jones').display, 'Jones');
  assert.equal(find('T. J. Berry').display, 'T. J. Berry');
  assert.match(page(find('Eleanor Brown')), /\[Michael Green\]\(michael-green.md\)/);
});

test('unmatched people, empty notes and other people’s statement IDs cannot pass', () => {
  const row = {profile:'a', source:'L001', introduction:'One account.'};
  const load = rows => attach_introductions(new Map([['a', {name:'Test', id:'a'}]]), rows);
  assert.throws(() => load([]), /Unresolved reference/);
  assert.throws(() => load([row, row]), /duplicate profile/);
  assert.throws(() => load([{...row, profile:'b'}]), /Unknown profile/);
  assert.throws(() => load([{...row, source:''}]), /Missing introduction/);
  assert.throws(() => load([{...row, introduction:' '}]), /Missing introduction/);
  assert.throws(() => load([row]), /Wrong source owner/);
});
