import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { profiles } from './catalog.mjs';
import { directory, instructor_review, link_prompts, page } from './pages.mjs';

const file = path => new URL(path, import.meta.url);
const mode = process.argv[2] ?? '--check';
assert(['--write', '--check'].includes(mode), 'Use --write or --check');

const prompts = '../liberal-arts/prompts.md';
const outputs = new Map([
  ['README.md', directory()],
  ['instructor-review.md', '[All professors](README.md) · [Sources and coverage](sources.md)\n\n' + instructor_review()],
  [prompts, link_prompts(readFileSync(file(prompts), 'utf8'))],
  ...profiles.map(p => ['by-name/' + p.id + '.md', page(p)])
]);

if (mode === '--write') mkdirSync(file('by-name/'), { recursive: true });
for (const path of readdirSync(file('by-name/'))) {
  assert(outputs.has('by-name/' + path), 'Review obsolete profile: ' + path);
}
for (const [path, data] of outputs) {
  if (mode === '--write') writeFileSync(file(path), data);
  assert(readFileSync(file(path), 'utf8') === data, 'Out of date: ' + path);
}
console.log('Checked ' + profiles.length + ' profiles, directory and instructor links.');
