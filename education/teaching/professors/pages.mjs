import { profiles, attributed, reviews, reading_count, task_count, slug, surname } from './catalog.mjs';
import assert from 'node:assert/strict';

const basis = {
  prompt: 'In the prompt', schedule: 'On the schedule · citation left open',
  'book choice': 'Choose a book', 'week choice': 'Examples of eligible weeks',
  group: 'Different texts by group', work: 'Same work', option: 'Reading option',
  number: 'Numbered reading', section: 'Specific passage'
};
const status = {
  offering: '', undated: 'Undated or conflicting term', draft: 'Draft', variant: 'Alternate version',
  sample: 'Sample', other: 'Check source note', unresolved: 'Unresolved course identity',
  example: 'Class materials', section: 'Section record'
};
const join = items => items.filter(Boolean).join(' · ');
const text = value => (value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replace(/([\\[\]*_`|])/g, '\\$1');
const bold = value => '**' + text(value) + '**';
function source(label, url) {
  assert(/^https?:$/.test(new URL(url).protocol));
  assert(!/[\r\n<>]/.test(url));
  return '[' + text(label) + '](<' + url + '>)';
}
const anchor = id => '<a name="' + id + '"></a>';
const local = (label, dest) => '[' + text(label) + '](' + dest + ')';
const count = n => n.toLocaleString('en-US');
const kind = c => {
  assert(Object.hasOwn(status, c.kind));
  return status[c.kind];
};
const name_link = (name, prefix = '') => local(name, prefix + slug(name) + '.md');
export const schools = p => [...new Set(p.entries.map(c => c.school).filter(Boolean))];
const label = c => c.title || c.code;
const summary = c => join([c.term, c.title && c.code, kind(c)]);
const role = r => r.role === 'listed' ? 'listed · status unclear' : r.role;
const reading_anchor = r => 'read-' + r.id;

// Asterisks mark titles. Treat other punctuation in editorial text as ordinary text.
function prose(value) {
  const parts = value.split('*');
  assert(parts.length % 2 === 1 && parts.every((s, i) => i % 2 === 0 || s.trim()), value);
  return parts.map((s, i) => i % 2 ? '*' + text(s) + '*' : text(s)).join('');
}

function profile_links(p) {
  const seen = new Map();
  return join(p.references.map(([label, url]) => {
    const n = (seen.get(label) ?? 0) + 1;
    seen.set(label, n);
    return source(n === 1 ? label : label + ' (' + n + ')', url);
  }));
}

function question(task) {
  const links = task.links.map(link => {
    const r = link.reading;
    assert(Object.hasOwn(basis, link.basis));
    const label = join([r.author, r.title, r.date]);
    return local(label, '#' + reading_anchor(r)) + (link.note ? ' ' + text(link.note) : '');
  });
  const parts = [];
  if (task.label) parts.push(bold(task.label));
  parts.push(text(task.text));
  if (links.length) {
    const kinds = new Set(task.links.map(l => l.basis));
    if (kinds.size === 1) parts.push('_' + basis[task.links[0].basis] + '_ — ' + links.join(' / '));
    else parts.push(links.map((l, i) => basis[task.links[i].basis] + ' — ' + l).join(' / '));
  }
  return '- ' + parts.join(' ');
}

function assignment(a) {
  const title = a.label[0].toUpperCase() + a.label.slice(1);
  const header = join([source(title, a.source), text(a.deadline_or_meeting), text(a.length),
    !a.deadline_or_meeting && text(a.locator)]);
  return [header, text(a.instructions), a.tasks.map(question).join('\n')].filter(Boolean).join('\n\n');
}

function reading(r) {
  const context = join([r.date, role(r)]);
  const book = [text(r.author), bold(r.title), text(r.portion), text(r.edition)].filter(Boolean).join(', ');
  const where = r.locator ? source(r.locator, r.url) : source(context || 'Schedule', r.url);
  return '- ' + anchor(reading_anchor(r)) + join([r.locator && text(context), book, where]);
}

function example(e) {
  const materials = e.material.map(s => source(s.kind.replaceAll('_', ' '), s.url));
  return [bold(e.label) + ' · ' + text(e.term), text(e.text), join(materials)].filter(Boolean).join('\n\n');
}

function course(c, person, i) {
  const other = c.names.filter(n => n !== person.name);
  const credit = other.length ? 'Also listed with ' + other.map(n => name_link(n)).join(', ') : '';
  const info = join([c.school, summary(c)]);
  const blocks = [anchor('course-' + (i + 1)), '## ' + text(label(c)), bold(info || 'Term unavailable'),
    join([text(c.attribution ? person.display : c.credit), credit]),
    join(c.links.map(([name, url]) => source(name, url))), text(c.locator)];
  if (c.note) blocks.push('> ' + (c.attribution ? 'Original catalog note. ' : '') + text(c.note));
  if (c.attribution) {
    const heading = c.attribution.status === 'secondary' ? 'Match from an outside source' : 'How we identified the instructor';
    blocks.push('### ' + heading, text(c.attribution.basis));
  }
  if (c.examples.length) blocks.push('### What Blackball found in the materials', ...c.examples.map(example));
  if (c.assignments.length) {
    blocks.push('### Questions and assignments', ...c.assignments.map(assignment));
  } else if (!c.examples.length) blocks.push('_No writing prompt recorded here._');
  if (c.readings.length) {
    blocks.push('### Readings · ' + c.readings.length, c.readings.map(reading).join('\n'));
  } else if (!c.examples.length) blocks.push('_No reading list recorded here._');
  blocks.push('[Back to ' + text(person.display) + '](#profile)');
  return blocks.filter(Boolean).join('\n\n');
}

export function page(p) {
  const result = [anchor('profile'), '[All professors](../README.md) · [Sources and coverage](../sources.md)',
    '# ' + text(p.display), prose(p.introduction), profile_links(p)];
  const credits = p.display === p.name ? p.aliases : [p.name, ...p.aliases];
  if (credits.length) result.push('Course credits include ' + text(credits.join(', ')) + '.');
  for (const s of p.selections) result.push(source(s.title, s.url) + ' · ' + prose(s.note));
  if (p.entries.length) {
    if (task_count(p.entries)) result.push('Questions are paraphrased. Follow each assignment link for the original directions and choices.');
    if (p.entries.length > 1) {
      result.push(p.entries.map((c, i) => '- ' + join([local(label(c), '#course-' + (i + 1)),
        text(summary(c)), text(c.school)])).join('\n'));
    }
    result.push(...p.entries.map((c, i) => course(c, p, i)));
  } else result.push('Blackball has a teaching statement here. A specific course has yet to be indexed.');
  if (p.extra.length) result.push('### Other teaching evidence', ...p.extra.map(example));
  return result.join('\n\n') + '\n';
}

export function instructor_review() {
  const groups = [
    ['university', 'Matches from universities and course pages'],
    ['secondary', 'Matches from outside sources'],
    ['lead', 'Leads that still need a section match'],
    ['open', 'Classes still missing a name'],
    ['general', 'Documents without a specific class']
  ];
  const people = new Map(profiles.map(p => [p.name, p]));
  const matches = reviews.filter(r => r.name);
  const out = ['# Who taught these courses?',
    'We started with ' + reviews.length + ' documents that had no instructor in the catalog. ' +
    'We could connect ' + matches.length + ' to ' + new Set(matches.map(r => r.name)).size +
    ' teachers. Open a name to see the class. The other documents stay out of the teacher index.',
    'A schedule can tell us who taught a section. The teacher may have used a shared syllabus.'];
  for (const [status, heading] of groups) {
    const rows = reviews.filter(r => r.status === status);
    out.push('## ' + heading + ' · ' + rows.length);
    for (const r of rows) {
      const c = r.course;
      const p = people.get(r.name);
      const teacher = r.name && local(p.display, 'by-name/' + p.id + '.md#course-' + (p.entries.indexOf(c) + 1));
      const title = join([c.code, c.title]);
      out.push(join([teacher, bold(title), text(c.term)]),
        text(c.school) + ' · ' + text(r.basis),
        join(c.links.map(([name, url]) => source(name, url))));
    }
  }
  return out.join('\n\n') + '\n';
}

export function directory() {
  const groups = new Map();
  for (const p of profiles) {
    const letter = slug(surname(p.name))[0].toUpperCase();
    if (!groups.has(letter)) groups.set(letter, []);
    const n = p.entries.length;
    const details = schools(p).join(' / ') || (n ? p.entries[0].code : 'Teaching statement');
    const name = [local(p.display, 'by-name/' + p.id + '.md'), p.display !== p.name && text(p.name),
      ...p.aliases.map(text)].filter(Boolean).join(' / ');
    const row = [name, text(details), n, reading_count(p.entries), task_count(p.entries)];
    groups.get(letter).push('| ' + row.join(' | ') + ' |');
  }
  const intro = ['# Find a professor',
    'Who thought up that assignment? Open a name to read about the teacher’s own work and follow it back to a course, a reading or a question. Use Find to look for a name or school.',
    '[Stacie Cassarino](by-name/stacie-cassarino.md) reads cookbooks alongside poems. In one exercise, half the class has good news to deliver and half has bad news. Both groups describe the kitchen.',
    '[Megan Wallace](by-name/megan-wallace.md) asks students to invent a dialogue. [Justin Dainer-Best](by-name/justin-dainer-best.md) asks for three definitions of trauma across a semester. [Timothy J. Freeman](by-name/timothy-j-freeman.md) assigns the Grand Inquisitor in two courses. Compare what each paper asks.',
    join([...groups.keys()].map(l => local(l, '#' + l.toLowerCase()))),
    count(profiles.length) + ' names · ' + count(attributed.length) + ' course records · ' +
      count(reading_count(attributed)) + ' reading entries · ' + count(task_count(attributed)) + ' questions and tasks',
    'A joint course appears under each named instructor and counts once above. Records include samples, versions and class materials. A question can be one choice on a paper. A zero means we have no entry here.',
    '[Who taught the courses with missing names?](instructor-review.md) · [Sources, name matches and coverage](sources.md) · [By college](../liberal-arts/prompts.md)'];
  for (const [letter, rows] of groups) {
    intro.push('## ' + letter, ['| Professor | School or material | Records | Readings | Tasks |',
      '| --- | --- | ---: | ---: | ---: |', ...rows].join('\n'));
  }
  return intro.join('\n\n') + '\n';
}

// Keep both halves of a joint credit independently navigable in the original collection.
export function link_prompts(input) {
  const lines = input.split('\n');
  for (const c of attributed.filter(c => c.links[0]?.[0] === 'Syllabus')) {
    const prefix = c.credit + ' · [Syllabus](' + c.links[0][1] + ')';
    let linked = prefix;
    c.credits.forEach((credit, i) => {
      linked = linked.replace(credit, local(credit, '../professors/by-name/' + slug(c.names[i]) + '.md'));
    });
    const matches = lines.filter(line => line.includes(prefix) || line.includes(linked));
    assert.equal(matches.length, 1, c.id);
    const row = lines.indexOf(matches[0]);
    lines[row] = lines[row].replace(prefix, linked);
  }
  return lines.join('\n');
}
