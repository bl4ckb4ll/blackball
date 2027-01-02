// Optional, local-only export. Markdown profiles and the reader use the same course joins.
const { writeFileSync, readFileSync } = require('node:fs');
const { isAbsolute, join } = require('node:path');
const { marked } = require('marked');

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

async function build(destination) {
  if (!destination || !isAbsolute(destination)) throw Error('Supply the absolute destination for the HTML file.');
  const { profiles, attributed, task_count, reading_count } = await import('./catalog.mjs');
  const { page, schools, instructor_review } = await import('./pages.mjs');
  const shell = readFileSync(join(__dirname, 'reader.html.in'), 'utf8');
  const review = marked.parse(instructor_review())
    .replace(/href="by-name\/([a-z0-9-]+)\.md#(course-\d+)"/g, 'href="#$1/$2"')
    .replace(/<a href="https?:/g, match => '<a target="_blank" rel="noopener noreferrer" ' + match.slice(3));
  if (/<\/script/i.test(review)) throw Error('Unexpected markup');
  const list = [], pages = ['<script type="text/html" id="page-review">' + review + '</script>'];
  for (const p of profiles) {
    const tasks = task_count(p.entries);
    const readings = reading_count(p.entries);
    const school = schools(p).join(' / ') || (p.entries.length ? p.entries[0].code : 'Teaching statement');
    const terms = [p.name, ...p.aliases, p.introduction, ...p.selections.map(s => s.title), ...p.entries.flatMap(c => [c.title, c.code, c.term])].join(' ');
    list.push('<a class="result" href="#' + p.id + '" data-terms="' + escape(terms) +
      '" data-tasks="' + tasks + '"><strong>' + escape(p.display) + '</strong><span>' +
      escape(school) + '</span></a>');

    const md = page(p);
    const article = marked.parse(md.slice(md.indexOf('\n# ') + 1))
      .replace(/<a name="([^"]+)"><\/a>/g, '<a id="$1"></a>')
      .replace(/href="#([^"]+)"/g, 'href="#' + p.id + '/$1"')
      .replace(/href="([a-z0-9-]+)\.md"/g, 'href="#$1"')
      .replace(/<a href="https?:/g, match => '<a target="_blank" rel="noopener noreferrer" ' + match.slice(3))
      .replace(/<h1>.*?<\/h1>/, match => match + '<div class="numbers">' +
        (p.entries.length ? [p.entries.length + (p.entries.length === 1 ? ' record' : ' records'),
          readings + (readings === 1 ? ' reading entry' : ' reading entries'),
          tasks + (tasks === 1 ? ' question or task' : ' questions and tasks')].join(' &nbsp; · &nbsp; ') : 'Teaching statement') + '</div>');
    if (/<\/script/i.test(article)) throw Error('Unexpected markup');
    pages.push('<script type="text/html" id="page-' + p.id + '">' + article + '</script>');
  }
  const stats = [profiles.length + ' names', attributed.length + ' course records',
    reading_count(attributed).toLocaleString('en-US') + ' reading entries',
    task_count(attributed) + ' questions and tasks'].join(' · ');
  const output = shell.replace('<!--STATS-->', stats)
    .replace('<!--START-->', process.argv[3] === '--review' ? 'review' : 'stacie-cassarino')
    .replace('<!--LIST-->', () => list.join('\n'))
    .replace('<!--PAGES-->', () => pages.join('\n'));
  writeFileSync(destination, output);
}
build(process.argv[2]);
