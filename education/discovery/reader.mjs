// Write a single portable, offline index to standard output. Only source links go online.
import { read } from './tables.mjs'
const revision = process.argv[2]
if (!/^[a-f0-9]{40}$/.test(revision)) throw Error('Supply the full Blackball commit ID for source links')
const source = 'https://github.com/bl4ckb4ll/blackball/blob/' + revision + '/education/discovery/'
const data = Object.fromEntries(['schools','mit','florida','florida-core','uf-instructors','yale-audit',
  'yale-materials','yale-lectures','utah','teaching','shares','calculus','routes','benchmarks'].map(k=>[k,read(k+'.tsv')]))

function reader(db,source) {
  const byId = id=>document.getElementById(id)
  const make = (tag,text='') => {
    const el = document.createElement(tag)
    el.textContent = text
    return el
  }
  function link(url,label) {
    const a = make('a',label)
    if (!/^https?:\/\//.test(url)) throw Error('Invalid resource URL ' + url)
    a.href=url
    a.target='_blank'
    a.rel='noopener noreferrer'
    return a
  }
  const content=byId('content'), search=byId('search'), sort=byId('sort')
  const labels={
    schools:'Schools',mit:'MIT programs',florida:'Florida departments','florida-core':'Florida Core',
    'uf-instructors':'Florida teachers','yale-audit':'Yale courses',utah:'Utah syllabi',teaching:'Utah teachers',
    shares:'Graduate teaching',calculus:'Calculus search',routes:'More archives',benchmarks:'Coverage'
  }
  const descriptions={
    schools:'Search the History and Philosophy rosters by school, state or domain. Open a program link and look for other departments at the same address. Counts describe earlier searches.',
    mit:'55 undergraduate degree charts, 2026–27. The three example reading lists come from earlier offerings.',
    florida:'All 29 Liberal Arts and Sciences headings. Spring 2026 totals count listings, including possible repeats. Chemistry has a separate archive.',
    'florida-core':'40 course codes. Some links point to another term, class or course. Check the document before crediting a section.',
    'uf-instructors':'Printed credits from 43 Florida Core documents. One person can appear in several roles. Search for a name or course code.',
    'yale-audit':'40 offerings. Open a course to see its sessions in the order Yale lists them. Missing lecture numbers stay missing.',
    utah:'Spring 2026. Eight searches yielded 25 distinct matching documents. The complete result log includes a duplicate, a false match and a miss.',
    teaching:'Two complete Main Campus lecture rosters, spring 2026. Check the evidence for each instructor’s role that term.',
    shares:'Utah, Main Campus · Spring 2026. The low end counts confirmed graduate instructors. The high end includes unresolved sections. Compare courses within the same view.',
    calculus:'First search result for calculus on each of ten philosophy hosts and on the wider university domain.',
    routes:'Search strings, archives, useful results and limits. A restricted index can still point to a public copy elsewhere.',
    benchmarks:'Each collection counts a different thing. Look at the unit before comparing coverage.'
  }
  const nav=byId('view')
  for (const [key,label] of Object.entries(labels)) nav.add(new Option(label,key))
  const sessions={}
  for(const row of db['yale-lectures']) {
    if(!sessions[row.local_id]) sessions[row.local_id]=[]
    sessions[row.local_id].push(row)
  }
  for (const y of db['yale-audit']) Object.assign(y,db['yale-materials'].find(m=>m.local_id===y.local_id))
  const schools=Object.fromEntries(db.schools.map(s=>[s.unitid,s.school]))
  for (const r of db.calculus) r.school=schools[r.unitid]
  function card(k,r) {
    const a=make('article')
    const line=(s,tag='p')=>{if(s && s!=='-')a.append(make(tag,s))}
    const links=make('footer')
    const go=(url,label)=>{if(url && url!=='-')links.append(link(url,label))}
    const top=(meta,title)=>{line(meta,'small');line(title,'h2')}
    if(k==='schools') {
      top(r.state+'  /  '+r.unitid,r.school)
      const counts=[]
      if(r.philosophy_documents!=='-') counts.push(r.philosophy_documents+' philosophy documents')
      if(r.history_sections!=='-') counts.push(r.history_sections+' history sections')
      if(r.portal_candidates!=='-') counts.push(r.portal_candidates+' portal candidates')
      line(counts.join(' · '))
      if(r.starting_point.startsWith('https'))go(r.starting_point,'Browse collection')
      else if(r.starting_point!=='-')line('Try site:'+r.starting_point+' with a subject and syllabus.')
      if(r.shared_catalog_host!=='-')line('Shared catalog · '+r.shared_catalog_host)
      line(r.domains.split('|').join(' · '),'aside')
      for(const [id,name] of [['philosophy','Philosophy'],['history','History'],['english','English']])
        go(r[id+'_link'],name+' · '+r[id+'_rule'])
      go(r.philosophy_example,'Course document')
      go(r.portal_search,'History results')
      for (const [id,destination] of [['134130','florida'],['166683','mit'],['130794','yale-audit'],['230764','utah']])
        if(r.unitid===id) {
          const b=make('button',labels[destination])
          b.onclick=()=>switchView(destination)
          links.append(b)
        }
    } else if(k==='yale-audit') {
      top(r.code+' · '+r.term,r.title)
      line(r.instructor,'aside');line(r.selected_requirement);line(r.note)
      go(r.local_url,'Syllabus');go(r.exam_or_paper_page,'Exam or paper')
      const details=make('details')
      details.append(make('summary',r.sessions+' sessions'))
      const list=make('footer')
      for(const s of sessions[r.local_id]) list.append(link(s.url,s.label))
      details.append(list);a.append(details)
    } else if(k==='mit'||k==='florida') {
      top(r.term==='-'?'Earlier terms':r.term,r.subject)
      if(k==='florida') line(r.main_listings==='-'?r.separate_attachments+' separate attachments':r.main_listings+' listings')
      line(r.finding)
      if(r.example_status && r.example_status!=='-')line(r.example_status.replaceAll('_',' '),'aside')
      go(r.entry_url,k==='mit'?'Degree chart':'Department archive');go(r.example_url,'Example')
    } else if(k==='shares') {
      const pct=x=>(100*Number(x)).toFixed(1).replace('.0','')+'%'
      top(r.view==='sections'?'Lecture sections':'Enrollments · '+r.view,r.course)
      line(pct(r.min_fraction)+(r.unknown==='0'?'':' to '+pct(r.max_fraction)),'strong')
      line(r.graduate+' graduate · '+r.faculty_or_postdoc+' faculty or postdoc · '+r.unknown+' unknown · '+r.total+' total')
      go(r.roster,'Roster');go(source+'teachers.md','Counting rules')
    } else if(k==='teaching') {
      top(r.course+' · '+r.section,r.person)
      line(({yes:'Graduate instructor',no:'Faculty or postdoc',unknown:'Graduate status unresolved'})[r.graduate_status])
      line(r.note.split('https:')[0])
      go(r.section_url,'Section');go(r.status_url,'Role evidence')
      if(r.person==='Alp Uzman')go(source+'alp-uzman.md','Read about his work')
    } else if(k==='uf-instructors') {
      top(r.course_code+' · '+r.term,r.printed_name==='-'?'Name unavailable':r.printed_name)
      line(r.printed_role);line(r.note);go(r.url,r.locator)
    } else if(k==='florida-core') {
      top(r.status.replaceAll('_',' '),r.listed_course+(r.linked_class==='-'?'':' · '+r.linked_class))
      if(r.href!=='-')line('Printed course · '+r.document_course+' · '+r.document_term)
      line(r.notes);go(r.href,'Read file')
    } else if(k==='utah') {
      top(r.result,r.printed_course==='-'?r.search_token:r.printed_course);line(r.evidence);go(r.url,'Document')
    } else if(k==='calculus') {
      top(r.scope+' · '+r.result,r.school);line(r.host,'aside');line(r.evidence);go(r.first_url,'First result')
    } else if(k==='routes') {
      top(r.id,r.scope);line(r.query,'aside');line(r.steps);line(r.finding);line(r.limit)
      go(r.entry_url,'Collection');go(r.example_url,'Example')
    } else {
      top(r.unit,r.provider);line(r.scope);line(r.available);line(r.gap);go(r.source_url,'Source')
    }
    if(links.childElementCount)a.append(links)
    return a
  }
  const orders={
    schools:[['priority','Start with verified sources'],['school','School name'],['philosophy_documents','Most philosophy files'],['history_sections','Most history sections']],
    shares:[['min_fraction','Highest confirmed share'],['max_fraction','Highest possible share'],['unknown','Most unresolved']],
    florida:[['subject','Department name'],['main_listings','Most listings']]
  }
  let limit=20
  function show(reset=true) {
    if(reset)limit=20
    const k=nav.value
    const terms=search.value.trim().toLowerCase().split(/\s+/)
    const rows=db[k].filter(r=>{const s=Object.values(r).join(' ').toLowerCase();return terms.every(t=>s.includes(t))})
    const col=sort.value
    const priority=r=>['134130','166683','130794','230764'].includes(r.unitid)?0:
      r.starting_point!=='-'?1:r.shared_catalog_host!=='-'?2:r.portal_search!=='-'?3:4
    if(col==='priority')rows.sort((a,b)=>priority(a)-priority(b)||a.school.localeCompare(b.school))
    else if(col==='school'||col==='subject') rows.sort((a,b)=>a[col].localeCompare(b[col]))
    else if(col)rows.sort((a,b)=>(+b[col]||0)-(+a[col]||0))
    content.replaceChildren()
    if(k==='shares') {
      for(const group of ['sections','registrar page','indexed copy']) {
        const section=rows.filter(r=>r.view===group)
        if(section.length)content.append(make('h3',group==='sections'?'Sections':'Enrollments · '+group))
        for(const r of section)content.append(card(k,r))
      }
    } else for(const r of rows.slice(0,limit))content.append(card(k,r))
    byId('count').textContent=rows.length.toLocaleString('en')+(rows.length===1?' record':' records')
    if(!rows.length)content.append(make('p','No match in this table. Try fewer words or a different collection.'))
    byId('more').hidden=rows.length<=limit
  }
  function switchView(k) {
    nav.value=k;search.value=''
    byId('intro').textContent=descriptions[k]
    byId('table').href=source+k+'.tsv'
    sort.replaceChildren()
    for(const [value,label] of orders[k]||[])sort.add(new Option(label,value))
    sort.hidden=!orders[k]
    show();window.scrollTo(0,0)
  }
  byId('guide').href=source+'README.md'
  nav.onchange=()=>switchView(nav.value)
  search.oninput=sort.onchange=()=>show()
  byId('more').onclick=()=>{limit+=40;show(false)}
  switchView('schools')
}
process.stdout.write(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Blackball · Course directory</title>
<style>
*{box-sizing:border-box}body{background:#101c20;color:#f3efe5;margin:0 auto;padding:24px 5vw 70px;max-width:1120px;font:16px/1.5 system-ui,sans-serif}
header,.bar,footer,nav{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
header{font-weight:700;letter-spacing:.1em;font-size:.8rem;border-bottom:1px solid #516266;padding-bottom:12px}
h1,h2,h3,strong{font:normal 2rem/1.12 Georgia,serif;margin:.35em 0}h1{font-size:clamp(2rem,6vw,3.7rem);margin:.55em 0}
h2{font-size:1.42rem}h3{grid-column:1/-1;font-size:1.35rem}strong{display:block;font-size:1.85rem;color:#ffc48d}
p{margin:.6em 0}#intro{max-width:72ch;margin-bottom:20px;color:#ccd6d4}
a,summary{color:#93e2cf;text-underline-offset:3px}summary{padding:6px 0;cursor:pointer}
input,button,select{font:inherit;min-width:0;padding:10px 12px;background:#213339;color:#fff;border:1px solid #607675;border-radius:6px;max-width:100%}
button{cursor:pointer;color:#abf2df}select#view{font-weight:600;color:#152a2d;background:#a3e7d5}input{flex:1;min-width:150px}input::placeholder{color:#b1c3c3}
.bar{font-size:.9rem;margin:18px 0}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:12px}
article{padding:18px;background:#192b30;border-top:2px solid #506968;overflow-wrap:anywhere}
small{color:#ffca9e;letter-spacing:.06em;text-transform:uppercase}aside{color:#b2c7c5;font-size:.92em}footer{justify-content:start;gap:9px 18px;margin-top:12px}
footer a{padding:5px 0}#more{margin-top:22px;width:100%}:focus-visible{outline:3px solid #ffc48d;outline-offset:2px}
@media(max-width:620px){nav>*{width:100%}body{padding-top:16px}nav{gap:8px}#intro{font-size:.95rem}h1{margin-bottom:.3em}}
</style><header>BLACKBALL · 30 DEC 2026<a id="guide">Research notes</a></header>
<h1>Courses and teachers</h1><nav><select id="view" aria-label="Collection"></select><input type="search" id="search" placeholder="Search this collection" aria-label="Search this collection"><select id="sort" aria-label="Sort by"></select></nav>
<p id="intro"></p><div class="bar"><span id="count" aria-live="polite"></span><a id="table">Source table</a></div>
<main id="content"></main><button id="more">Show more</button>
<script>(${reader.toString()})(${JSON.stringify(data).replaceAll('<','\\u003c')},${JSON.stringify(source)})</script></html>`)
