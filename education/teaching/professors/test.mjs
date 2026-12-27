import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { profiles, attributed, unattributed, task_count, reading_count } from './catalog.mjs';
import { page, directory, link_prompts } from './pages.mjs';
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
  assert.equal(attributed.length, 489);
  assert.equal(unattributed.length, 43);
  assert.equal(profiles.filter(p => p.entries.length).length, 343);
  assert.equal(new Set(profiles.flatMap(p => p.entries)).size, attributed.length);
  assert.equal(reading_count(attributed), 8386);
  assert.equal(task_count(attributed), 698);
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
