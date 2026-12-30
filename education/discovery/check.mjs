import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { read, here } from './tables.mjs'
const unique = (rows,key) => new Set(rows.map(r => r[key]))
function run(file, ...args) {
  return execFileSync(process.execPath,[join(here,file),...args],{encoding:'utf8',maxBuffer:8*1024*1024})
}

const schools = read('schools.tsv')
assert.equal(unique(schools,'unitid').size, 1275)
assert.equal(schools.length, 1275)
assert.equal(schools.filter(r=>r.shared_catalog_host!=='-').length,156)
assert.equal(schools.filter(r=>r.portal_search!=='-').length,26)
assert.equal(schools.reduce((s,r)=>s+(Number(r.portal_candidates)||0),0),976)
assert.equal(schools.filter(r=>r.philosophy_rule==='joint').length,2)
assert.equal(unique(read('mit.tsv'),'entry_url').size,55)
assert.equal(unique(read('routes.tsv'),'id').size,15)
assert.match(run('start.mjs','Linguistics','Spring 2026','166683'),/linguistics-philosophy-course-24-2/)
assert.match(run('start.mjs','African Studies','','134130'),/clas.ufl.edu\/syllabiarchives/)
assert.match(run('start.mjs','ECON 252','','130794'),/2008.*2011|2011.*2008/)
assert.equal(run('start.mjs','East Asian Studies').trim().split('\n').length,schools.length+1)
const floridaSearch = run('start.mjs','PHI2010','Spring 2026','134130')
assert.match(floridaSearch,/25832.pdf/)
assert.doesNotMatch(floridaSearch,/26097.pdf/)
assert.match(run('start.mjs','MATH 3210','','230764'),/13824/)
assert.match(run('start.mjs','History','','180489'),/scholarworks.umt.edu/)
const paired = read('calculus.tsv')
for (const [scope,n] of [['domain',9],['philosophy host',6]]) {
  const group = paired.filter(r=>r.scope===scope)
  assert.equal(unique(group,'unitid').size,10)
  assert.equal(group.filter(r=>r.result==='course').length,n)
}
const utah = read('utah.tsv')
assert.equal(unique(utah.filter(r=>r.result==='match'),'url').size,25)
assert.equal(utah.filter(r=>r.result==='no result').length,1)
assert.equal(run('shares.mjs'),readFileSync(join(here,'shares.tsv'),'utf8'))
assert.deepEqual(read('shares.tsv').filter(r=>r.view==='sections').map(r=>[r.graduate,r.faculty_or_postdoc,r.unknown]),[['1','3','2'],['0','3','0']])

const core = read('florida-core.tsv')
const links = core.filter(r=>r.href!=='-')
assert.equal(unique(core,'listed_course').size,40)
assert.equal(links.length,44)
assert.equal(unique(links,'href').size,43)
assert.equal(links.filter(r=>r.status==='matched').length,20)
assert.equal(links.filter(r=>r.status.endsWith('_conflict')).length,9)
for (const r of links.filter(r=>r.status==='matched')) {
  assert.equal(r.listed_course,r.document_course)
  assert.equal(r.document_term,'Spring 2026')
  assert.equal(r.class_number_in_text,'yes')
}
const florida = read('florida.tsv')
assert.equal(florida.reduce((n,r)=>n+(Number(r.main_listings)||0),0),1091)
assert.equal(florida.length,29)
const credits = read('uf-instructors.tsv')
assert.deepEqual(unique(credits,'url'),unique(links,'href'))
assert.equal(unique(credits.filter(r=>r.printed_name!=='-'),'url').size,39)
assert(!credits.some(r=>r.course_code==='ENC 1101' && r.url.endsWith('/14464.pdf')))
const yale = read('yale-audit.tsv')
const sessions = read('yale-lectures.tsv')
const material = read('yale-materials.tsv')
assert.equal(yale.length,40)
assert.equal(unique(yale,'local_id').size,40)
assert.equal(unique(sessions,'url').size,1062)
assert.equal(sessions.length,1062)
assert.equal(sessions.filter(r=>r.label.includes('Exam')).length,38)
assert.deepEqual(unique(yale,'local_id'),unique(sessions,'local_id'))
assert.deepEqual(unique(yale,'local_id'),unique(material,'local_id'))
for (const r of material) {
  const group = sessions.filter(s=>s.local_id===r.local_id)
  assert.equal(group.length,+r.sessions)
  assert.equal(group.filter(s=>/^Lecture \d+$/.test(s.label)).length,+r.numbered_lectures)
  assert(group.every((s,i)=>+s.position===i+1))
  assert.equal(group[0].url,r.first_lecture_url)
  if (r.exam_or_paper_page!=='-') assert(group.some(s=>s.url===r.exam_or_paper_page))
}
const audit = read('os-audit.tsv')
assert.equal(unique(audit.filter(r=>r.decision==='plausible'),'rank').size,8)
for (const r of audit) assert(read('../teaching/'+r.collection+'/readings.tsv')
  .some(s=>s.reading===r.reading_id && s.course===r.course_id))

const dir = mkdtempSync(join(tmpdir(),'blackball-compare-'))
try {
  const docs = join(dir,'documents.tsv')
  const real = read('../philosophy/syllabi.tsv')[0].url.split('#')[0]
  writeFileSync(docs,'id\turl\nold\t'+real+'#page=9\nnew\t'+real+'?different=1\n')
  const result = run('compare.mjs','documents',docs)
  assert.match(result,/old\t[^\n]+\tURL seen\t/)
  assert.match(result,/new\t[^\n]+\tno URL match\t/)
  const works = join(dir,'works.tsv')
  writeFileSync(works,'id\ttitle\tauthor\n1\tThe Logic of Capital: an example\tBasu\n2\tThe Logic of Capital\tExample\n')
  const screen = run('compare.mjs','works',works)
  assert.match(screen,/1\tinspect\tmarxism\tumass-econ710-2019-r001/)
  assert.match(screen,/2\tno candidate/)
} finally {
  rmSync(dir,{recursive:true})
}
console.log('Passed school, source, comparison, course and instructor checks.')
