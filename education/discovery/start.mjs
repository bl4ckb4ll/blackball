// Print search suggestions. This does not issue requests or record a search as run.
import { read, tsv } from './tables.mjs'
const [subject, term = '', find = ''] = process.argv.slice(2)
if (!subject || !subject.trim() || [subject,term,find].some(s => /["\t\n\r]/.test(s)))
  throw Error('Give a subject or course code, optional term and optional school name or UNITID')

const schools = read('schools.tsv')
const text = s => s.toLowerCase().replaceAll(/[^\p{L}\p{N}]+/gu, ' ').trim()
const matching = schools.filter(u => !find || u.unitid === find ||
  [u.school,u.domains,u.state].some(s => text(s).includes(text(find))))
const routes = read('routes.tsv')
const leads = new Map([['180489','campus-4'],['170976','campus-5']])
const florida = [...read('florida.tsv'), ...read('florida-core.tsv').filter(r=>r.status==='matched')
  .map(r=>({subject:r.listed_course + ' class ' + r.linked_class,term:r.document_term,entry_url:r.href}))]
const utah = read('utah.tsv').filter(r=>r.result==='match').map(r=>({
  subject:r.printed_course,term:'Spring 2026',entry_url:r.url
}))
const query = site => site === '-' ? '-' : 'site:' + site + ' "' + subject + '"'
const yale = read('yale-audit.tsv').map(r=>({subject:r.code+' '+r.title,term:r.term,entry_url:r.local_url}))
const lists = new Map([['134130',florida],['166683',read('mit.tsv')],['130794',yale],['230764',utah]])
const rows = matching.map(u => {
  const domain = u.domains.split('|')[0]
  const start = u.starting_point
  const example = u.philosophy_example
  const seed = example === '-' ? '-' : new URL(example).hostname
  const notes = routes.find(r => r.id === leads.get(u.unitid) || r.entry_url === start)
  const portal = Number(u.portal_candidates) > 0
  const list = lists.get(u.unitid) || []
  const needle = text(subject).replaceAll(' ','')
  const hits = list.filter(r => needle && text(r.subject).replaceAll(' ','').includes(needle))
  const route = hits.length ? 'subject listed' : start !== '-' ? 'cross-check' :
    portal ? 'portal' : notes ? 'archive lead' : u.shared_catalog_host !== '-' ? 'catalog' :
    seed !== '-' ? 'one field' : 'follow up'
  const direct = start.startsWith('https:') ? start : (notes?.entry_url || '-')
  const host = direct !== '-' ? new URL(direct).hostname : start !== '-' ? start : seed
  const narrow = host === '-' || host === domain ? '-' : query(host) + (term ? ' "' + term + '"' : '') + ' syllabus'
  const catalog = u.shared_catalog_host !== '-' ? u.shared_catalog_host : domain
  return {
    route, unitid:u.unitid, school:u.school, subject, term:term || '-',
    listing:hits.map(r=>r.subject + ' (' + r.term + ')').join(' | ') || '-',
    entry:hits.map(r=>r.entry_url).join(' | ') || direct,
    host_search:narrow,
    wider_search:domain === '-' ? '-' : query(domain) + ' syllabus',
    program_search:catalog === '-' ? '-' : query(catalog) + ' major requirements',
    earlier_portal:u.portal_search, earlier_philosophy:example, caveat:u.unitid === '134130'
      ? 'Core links require matching course, term and linked class. See florida-core.tsv for conflicts and gaps. CLAS changes after spring 2026.'
      : notes?.limit || '-'
  }
})
const order = ['subject listed','cross-check','portal','archive lead','catalog','one field','follow up']
rows.sort((a,b) => order.indexOf(a.route) - order.indexOf(b.route) || a.school.localeCompare(b.school,'en'))
if (!rows.length) throw Error('No matching school in this directory')
process.stdout.write(tsv(rows))
