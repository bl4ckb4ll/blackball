(function reader(){
'use strict';
const el=s=>document.querySelector(s);
const main=el('main');
function esc(v){return String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}
function link(text,url,paid=false){
  return `<a target="_blank" rel="${paid?'sponsored ':''}noopener noreferrer" href="${esc(url)}">${esc(text)}</a>`;
}
function index(list,key='id'){return new Map(list.map(v=>[v[key],v]))}
const cMap=index(data.courses),rMap=index(data.readings),hMap=index(data.history);
const scans=index(data.archive,'reading'),texts=index(data.read,'reading'),phones=index(data.phone,'reading');
const prior=index(data.overlaps,'reading'),abe=index(data.abe),docs=index(data.documents,'url');
const threeFields=c=>['History','Literature','Philosophy'].every(field=>c.items.some(r=>r.field===field));
const norm=v=>v.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/['ʻ’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const terms=s=>norm(s).split(' ');
const unique=xs=>[...new Set(xs)].sort((x,y)=>x.localeCompare(y));
const split=v=>v?v.split('|'):[];
const pageSize=25;
let active='compare', choice='samarkand',limit=pageSize;
let courseKey='';
const filter={q:'',region:'',field:'',school:'',option:''};
const directory={q:'',state:'',field:'',coverage:''};
const schoolMap=new Map();
const short=s=>s.replace('Massachusetts Institute of Technology','MIT').replace('University of Texas at Austin','UT Austin').replace('Rutgers University–New Brunswick','Rutgers–New Brunswick');
const names=data.courses.map(c=>c.school);
const countLabel=(n,s)=>n+' '+s+(n===1?'':'s');
const notePhone='https://github.com/Ashtray-Archer/sms-book-reader/blob/169136b01f998f86db525acd6604bf8aac7d8860/REMOTE_READER.md';
const additions=index(data.additions);
const linkChecks=index(data.texts,"url");
const courseReviews=index(data.reviews.filter(r=>r.type==='course'),'key');
const newCourses=new Set([...courseReviews.values()].filter(r=>r.edition==='2027-01-01').map(r=>r.key));
const evidence=index(data.selections,'reading');
const previous=p=>data.followUp.find(r=>r.school===p.school&&r.program===p.program&&r.level===p.level);
const samePath=(p,r)=>r.school===p.school&&r.program===p.program&&r.level===p.level;
const gapHistory=p=>data.revisited.find(r=>samePath(p,r));
const followUpGap=p=>data.recovery.find(r=>samePath(p,r));
const remainingGap=p=>data.remaining.find(r=>samePath(p,r));
const peopleFor=p=>data.thinkers.filter(r=>samePath(p,r));
const hasTitle=new Set(data.readings.map(r=>r.course));
const hasWork=new Set(data.tasks.map(t=>t.course));
const programsFor=id=>data.paths.filter(p=>split(p.courses).includes(id));
const hasList=p=>split(p.courses).some(id=>hasTitle.has(id));
const hasTask=p=>split(p.courses).some(id=>hasWork.has(id));
const taskText=t=>[t.label,t.work,t.locator].join(' ');
const reviews=data.courses.map(c=>{
  const work=data.tasks.filter(t=>t.course===c.id);
  const programs=programsFor(c.id);
  const words=norm([c.program,c.code,c.school,c.region,aliases(c.region),c.course,c.term,c.rule,
    ...programs.map(p=>p.program),...work.map(taskText)].join(' '));
  const items=data.readings.filter(b=>b.course===c.id).map(b=>({...b,
    words:norm([b.field,b.author,b.title,b.portion,evidence.get(b.id)?.locator].join(' '))}));
  return {...c,items,words,work,programs};
});
const directoryNames=new Map(data.institutions.map(i=>[i.unitid,i.school]));
for(const p of data.programs){
  if(!schoolMap.has(p.id))schoolMap.set(p.id,{...p,rows:[],domains:new Set(),links:[],example:data.courses.find(c=>c.unitid===p.id)});
  const s=schoolMap.get(p.id);s.rows.push(p);s.domains.add(p.domain);
  if(p.year==='2025')Object.assign(s,p);
}
for(const s of schoolMap.values()){
  s.catalog=directoryNames.get(s.id);
  s.links=data.leads.filter(l=>s.domains.has(l.domain));
  s.words=norm([s.school,s.catalog,s.state,s.city,s.id,...s.domains,...s.rows.map(p=>p.field+' '+p.cip)].join(' '));
}
function options(values,selected,placeholder){
  return [`<option value="">${esc(placeholder)}</option>`,...values.map(v=>{
    const [key,label]=Array.isArray(v)?v:[v,v];
    return `<option value="${esc(key)}" ${selected===key?'selected':''}>${esc(label)}</option>`
  })].join('');
}
function dropdown(id,name,values,value,prompt,wide=''){
 return `<label class="${wide}">${esc(name)}<select id="${id}">${options(values,value,prompt)}</select></label>`;
}
function warning(c){
  const status=docs.get(c.source.split('#')[0])?.response;
  if(c.code==='SLAVIC 2345.20')return 'The submitted syllabus was publicly indexed. The direct link now redirects to sign-in.';
  if(additions.get(c.id)?.capture)return 'From a December 2025 Common Crawl copy.'+(/^HTTP/.test(status)?' The course link returned '+status+' on recheck.':'');
  if(c.kind==='Archived schedule')return 'Reading details come from an earlier public copy of this schedule.';
  if(status&&status.startsWith('HTTP'))return 'Read from a public copy. A separate check of this course link returned '+status+'.';
  return '';
}
function courseSources(c){
  const extras=data.reviews.filter(r=>r.type==='support'&&r.key===c.id)
    .map((r,i)=>link('Supporting source '+(i+1),r.url));
  const review=courseReviews.get(c.id);
  const programs=programsFor(c.id);
  if(c.code==='HIEA 111')extras.push(link('Degree rules','https://catalogarchive.ucsd.edu/08-09/curric/JAPN.html'));
  if(c.code==='01:565:475')extras.push(link('Course listing','https://alc.rutgers.edu/course-links-hidden/296-01565475'));
  if(c.code==='01:165:451')extras.push(link('Course listing','https://alc.rutgers.edu/course-links-hidden/273-01165451'));
  if(c.code.startsWith('ANS '))extras.push(link('Degree rules','https://cola.utexas.edu/asianstudies/undergraduate-programs/asian-studies-ba.html'));
  if(c.program.includes('Africa track'))extras.push(link('Degree rules','https://catalog.ufl.edu/UGRD/colleges-schools/UGLAS/INS_BA/INS_BA.pdf#page=1'));
  for(const a of data.context)if(a.prefix===c.code||a.prefix==='UKRN GU'&&c.code.startsWith(a.prefix)||['UKR 325','HIST 234'].includes(a.prefix)&&c.code.startsWith(a.prefix))extras.push(link(a.label,a.url));
  const programLabel=c.code.startsWith('ANS ')?'Term list':c.code==='HIEA 111'?'Course list':c.level==='Minor'?'Minor rules':c.level==='Certificate'?'Certificate rules':'Major rules';
  const check=docs.get(c.program_url.split('#')[0])?.response;
  if(/^HTTP/.test(check))extras.push(`<span class="small warn">Program link returned ${esc(check)} on recheck.</span>`);
  return `<div class="access">${link(c.kind,c.source)}${c.program_url?link(review?'Program rules':programLabel,c.program_url):''}${extras.join(' ')}</div>
  ${review?`<p class="small bar">${esc(review.locator)}</p>`:''}
  ${programs.length>1?`<p class="small bar">See also the requirements for ${programs.map(p=>link(p.program+' ('+p.level+')',p.url)).join(' and ')}.</p>`:''}${warning(c)?`<p class="small warn">${esc(warning(c))}</p>`:''}`;
}
function backToHistory(h,card){
  const meta=`<div class="school">${esc(short(h.school))}</div><div class="small">${esc(h.code)} · ${esc(h.term)}</div>`;
  return `<article class="${card?'panel old':''}">${card?'<p class="over">History collection</p>':''}${meta}<h3>${esc(h.course)}</h3><div class="reading"><div class="book">${esc(h.title)}</div>${h.author?`<span>${esc(h.author)}</span>`:''}<p class="portion">${esc([h.portion,h.locator].filter(Boolean).join(' · '))}</p><div class="small">${esc(h.status)}</div><p class="access bar">${link('History source',h.source)}</p></div></article>`;
}
function bookLinks(b){
  const text=texts.get(b.id),scan=scans.get(b.id),phone=phones.get(b.id);
  const query='title:('+b.title.replace(/[^\p{L}\p{N}]+/gu,' ').trim()+') AND mediatype:texts';
  const a='https://archive.org/search?query='+encodeURIComponent(query);
  return `${text?`<p class="edition">${link(linkChecks.get(text.url)?.status==='200'?'Read online ↗':'Text link ↗ (recheck failed)',text.url)} &nbsp;${esc(text.detail)}</p>`:''}
  ${phone?`<p class="edition">${link('Draft SMS','sms:?body='+encodeURIComponent('READ '+phone.command))} · Text <b>${esc(phone.key)}</b> or <b>READ ${esc(phone.command)}</b> to your ${link('reader',notePhone)}. Send 0 to continue.</p>`:''}
  ${scan?`<p class="small">${link('Archive record'+(scan.year?' · '+scan.year:''),'https://archive.org/details/'+encodeURIComponent(scan.identifier))} · ${esc(scan.access)} · Edition may differ</p>`:''}
  <div class="access bar">${link('Search Archive.org',a)}${link('AbeBooks ↗',abe.get(b.id).url,true)}</div>`;
}
function entry(b,inList=false){
  const related=split(prior.get(b.id)?.history),record=evidence.get(b.id);
  return `<section class="reading" data-reading="${esc(b.id)}"><div><div class="tag">${esc(b.field)}${record?' · '+esc(record.status):''}</div><span class="book">${esc(b.title)}</span>${b.author===b.title?'':esc(b.author==='Unspecified'?'Author unspecified':b.author)}</div><div><p class="portion">${esc(b.portion)}</p>${record&&b.portion!==record.locator?`<p class="small">${esc(record.locator)}</p>`:''}${bookLinks(b)}
  ${inList&&related.length?`<details class="related"><summary>In the history collection (${related.length})</summary>${related.map(k=>backToHistory(hMap.get(k),false)).join('')}</details>`:''}</div></section>`;
}
function program(c){return `<div class="school">${esc(short(c.school))}</div><div class="small">${esc(c.program)} · ${esc(c.term)}</div>`}
function panel(c,books){
  return `<article class="panel"><p class="over">${esc(c.region)} · ${esc(c.code)}</p>${program(c)}<h3>${esc(c.course)}</h3>${courseSources(c)}
  <p class="small blurb">${esc(c.rule)}</p>${books.map(r=>entry(r)).join('')}<p class="access bar"><button class="link" data-course="${esc(c.id)}">All readings collected for this course →</button></p></article>`;
}
function singleCourse(c,books){
  const groups=new Map();
  for(const b of books){
    if(!groups.has(b.field))groups.set(b.field,[]);
    groups.get(b.field).push(b);
  }
  return `<div class="single"><div class="row"><b>${esc(short(c.school))} · ${esc(c.code)} · ${esc(c.course)}</b><span class="small">${esc(c.term)} · ${esc(c.program)}</span></div>
  <div class="bar">${courseSources(c)}</div><div class="small bar">${esc(c.rule)}</div></div>
  <div class="spread">${[...groups].map(([field,items])=>`<article class="panel subject"><p class="over">${esc(field)}</p>${items.map(r=>entry(r)).join('')}</article>`).join('')}</div>
  <p class="bar"><button class="link" data-course="${esc(c.id)}">All readings collected for this course →</button></p>`;
}
function compare(){
 const list=data.comparisons;
 const i=list.findIndex(x=>x.key===choice);
 const row=list[i],sections=new Map();
 for(const b of split(row.readings).map(id=>rMap.get(id))){
   if(!sections.has(b.course))sections.set(b.course,[]);
   sections.get(b.course).push(b);
 }
 const history=split(row.history).map(id=>backToHistory(hMap.get(id),true));
 const current=[...sections].map(([id,books])=>panel(cMap.get(id),books));
 const body=choice==='mencius'?[...history,...current]:[...current,...history];
 const next=list[(i+1)%list.length];
 main.innerHTML=`<div class="compare"><aside><div class="over">Reading comparisons</div>${list.map((q,j)=>`<button class="${q===row?'current':''}" data-choice="${q.key}"><span>${String(j+1).padStart(2,'0')}</span>${esc(q.label)}</button>`).join('')}</aside><section>
 <select class="narrow" id="compare-list" aria-label="Choose a comparison">${options(list.map((q,j)=>[q.key,`${j+1} / ${list.length}　${q.label}`]),choice,'Choose a comparison')}</select>
 <p class="over">${esc(row.label)}</p><h2>${esc(row.title)}</h2><p class="intro">${esc(row.note)}</p>
 ${['east-asia','turkey','iran','romania','samarkand'].includes(choice)?singleCourse(cMap.get([...sections.keys()][0]),[...sections.values()][0]):'<div class="spread">'+body.join("")+"</div>"}
 <div class="actions direction"><button data-recent="1">${newCourses.size} January 1 courses</button>${focus.includes(row.label)?`<button data-place="${esc(row.label)}">Programs · ${esc(row.label)}</button>`:''}<button class="go" data-choice="${next.key}">${esc(next.label)} →</button></div>
 </section></div>`;
 el('#compare-list').onchange=e=>{if(e.target.value){choice=e.target.value;compare()}else e.target.value=choice};
}
function readingsForTask(t){
  return data.taskReadings.filter(r=>r.course===t.course&&r.label===t.label)
    .map(r=>`<p class="small">${esc(r.basis)} · <button class="link" data-assigned="${esc(r.reading)}">${esc(rMap.get(r.reading).title)} →</button></p>`).join('');
}
function workSheet(c){
  if(!c.work.length)return '';
  return `<details class="related work" ${['tasks','linked'].includes(filter.option)||!c.items.length?'open':''}>
  <summary>Student work (${c.work.length})</summary>${c.work.map(t=>
    `<div class="reading"><b>${esc(t.label)}</b><p class="portion">${esc(t.work)}</p>
     <span class="small">${link(t.locator,t.source)}</span>${readingsForTask(t)}</div>`).join('')}</details>`;
}
function courseSheet(c,shown,open){
 return `<details class="course" data-reading-count="${shown.length}" ${open?'open':''}><summary><div><span class="over">${esc(c.region)} · ${esc(c.code)}</span><span class="big">${esc(c.course)}</span><span class="school">${esc(short(c.school))} · ${esc(c.term)}</span><span class="small">${esc(c.program)}　<span class="chip">${!c.items.length?'Work only':shown.length===c.items.length?countLabel(shown.length,'reading'):shown.length+' of '+c.items.length+' readings'}</span></span></div></summary>${open?courseBody(c,shown):''}</details>`;
}
function courseBody(c,shown){
 return `<div class="unit"><p class="blurb">${esc(c.rule)}</p>${courseSources(c)}
 ${workSheet(c)}
 ${shown.length!==c.items.length?`<p class="bar"><button class="link" data-course="${esc(c.id)}">Show all ${c.items.length} readings for this course</button></p>`:''}
 <div class="bar">${shown.map(r=>entry(r,true)).join('')}</div></div>`;
}
function deferCourse(sheet,[course,shown]){
  // Render the matching work only while its course is open.
  sheet.addEventListener('toggle',()=>{
    const body=sheet.querySelector('.unit');
    if(!sheet.open)body?.remove();
    else if(!body)sheet.insertAdjacentHTML('beforeend',courseBody(course,shown));
  });
}
function setupControls(obj,render){
 Object.keys(obj).forEach(k=>{const t=el('#'+k);t.addEventListener(k==='q'?'input':'change',()=>{if(obj===filter)courseKey='';obj[k]=t.value;limit=pageSize;render()})});
}
function searchField(value,placeholder){
 return `<label>Search<input id="q" type="search" value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off"></label>`;
}
function reset(obj){if(obj===filter)courseKey='';Object.keys(obj).forEach(k=>obj[k]='');limit=pageSize}
function resetButton(){return '<button class="link" data-reset="yes">Clear filters</button>'}
const programFilters={q:'',region:'',level:'',coverage:''};
const focus=['Ukraine','Poland','Lithuania','Near East','Africa','Mongolia','East Asia'];
function aliases(region){return ({'Mongolia':'Mongolian','Africa':'African','East Asia':'East Asian','Ukraine':'Ukrainian','Lithuania':'Lithuanian Baltic','Poland':'Polish','Near East':'Near Eastern Middle East Middle Eastern'}[region]||'')}
function jumps(selected,action){
  return '<div class="jump">'+focus.map(name=>`<button data-${action}="${name}" aria-pressed="${selected===name}">${name}</button>`).join('')+'</div>';
}
function credential(p){
  if(['Study abroad semester','Cluster','Education option'].includes(p.level))return 'Other';
  if(p.level.startsWith('Historical'))return 'Historical';
  if(p.level.startsWith('Certificate'))return 'Certificate';
  return /minor/i.test(p.level)?'Minor':'Major';
}
function peopleCard(r){
  const references=split(r.links).map(pair=>{
    const [,id]=pair.split(':'),b=rMap.get(id),other=cMap.get(b.course);
    return `<button class="link" data-other="${esc(id)}">${esc(short(other.school))} · ${esc(b.author)} · ${esc(b.title)} →</button>`;
  });
  return `<div class="people bar">
    <div class="over">People named in the course description</div>
    <b>${esc(r.code)} · ${esc(r.course)}</b>
    <div class="small">${esc(r.term)}</div>
    <p>${esc(r.names)}</p><p class="small">${esc(r.note)}</p>
    <div class="access">${link('Course description ↗',r.source)}${r.second?link('Earlier program rules ↗',r.second):''}</div>
    <p class="small bar">The following works appear at other schools. This description gives no titles.</p>
    ${references.join('')}
  </div>`;
}
function track(p){
  const items=split(p.courses).map(id=>cMap.get(id));
  const links=items.map(c=>`<button class="link" data-course="${esc(c.id)}">${esc(c.code)} · ${esc(c.course)} (${esc(c.term)})${hasTitle.has(c.id)?'':' · Work only'} →</button>`).join('');
  const response=docs.get(p.url.split('#')[0])?.response;
  return `<article class="track"><div><div class="over">${esc(p.region)} · ${esc(p.level)}</div>
  <h3>${esc(p.program)}</h3><div class="school">${esc(short(p.school))}</div>
  <div class="access">${link('Program requirements ↗',p.url)}${/^HTTP/.test(response)?`<span class="small warn">Recheck returned ${esc(response)}</span>`:''}</div></div>
  <div><p>${esc(p.note)}</p>${programFilters.coverage==='previous'?`<p class="bar"><strong>Follow-up</strong> · ${esc(previous(p).finding)}</p>`:''}${links||(!peopleFor(p).length?'<p class="small bar">No course reading list collected for this program.</p>':'')}${peopleFor(p).map(peopleCard).join('')}</div></article>`;
}
function paths(){
  const f=programFilters;
  main.innerHTML=`<h2>Programs by place</h2><p class="intro">${data.paths.length} programs and tracks at ${data.institutions.length} institutions in the U.S., Poland and Canada. Choose a place to see what each school requires. Open a course for its materials and student work. A title match across years leaves historical credit unconfirmed.</p>
  ${jumps(f.region,'place')}
  <div class="controls">${searchField(f.q,'Place, program, author, title or course')}
  ${dropdown('region','Place',unique(data.paths.map(p=>p.region)),f.region,'All places')}
  ${dropdown('level','Program type',[['Major','Majors and tracks'],['Minor','Minors'],['Certificate','Certificates'],['Historical','Historical programs'],['Other','Other options and study abroad']],f.level,'All programs')}
  ${dropdown('coverage','Evidence',[['remaining','Previous 52 gaps'],['located','Titles found among the 52'],['thinkers','People named without titles'],['recovery','Previous 71 gaps'],['found','Titles found among the 71'],['revisited','First 60 gaps'],['recovered','Titles found among the 60'],['previous','December 19 gaps (33)'],['lists','With named materials'],['tasks','With student work'],['gaps','No named materials'],['work','Student work without titles'],['rules','No titles or student work']],f.coverage,'All evidence','long')}
  </div><div id="results"></div>`;
  setupControls(f,showPaths);showPaths();
}
const programTitles=new Map(reviews.map(c=>[c.id,[c.code,c.course,...c.items.map(b=>b.author+' '+b.title)].join(' ')]));
function showPaths(){
  const f=programFilters;
  const found=data.paths.filter(p=>{
    if(f.region&&f.region!==p.region||f.level&&f.level!==credential(p))return false;
    if(f.coverage&&!({remaining:!!remainingGap(p),located:!!remainingGap(p)&&hasList(p),thinkers:!!peopleFor(p).length,recovery:!!followUpGap(p),found:!!followUpGap(p)&&hasList(p),revisited:!!gapHistory(p),recovered:!!gapHistory(p)&&hasList(p),work:hasTask(p)&&!hasList(p),previous:!!previous(p),lists:hasList(p),tasks:hasTask(p),gaps:!hasList(p),rules:!p.courses})[f.coverage])return false;
    const haystack=norm([p.region,p.program,p.school,p.level,p.note,aliases(p.region),...peopleFor(p).map(r=>[r.names,r.course,r.code].join(' ')),...split(p.courses).map(id=>programTitles.get(id))].join(' '));
    return terms(f.q).every(t=>haystack.includes(t));
  }).sort((a,b)=>Number(!!b.courses)-Number(!!a.courses)||a.region.localeCompare(b.region)||a.school.localeCompare(b.school));
  document.querySelectorAll('[data-place]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.place===f.region));
  const edition=['remaining','located'].includes(f.coverage)?'the January 1 index with 52 gaps':['recovered','revisited'].includes(f.coverage)?'the first January 1 release':['recovery','found'].includes(f.coverage)?'the January 1 follow-up':'';
  el('#results').innerHTML=`${edition?'<p class="small blurb">These programs lacked titles in '+edition+'. A single course example is enough to count. Check each course for dates and eligibility.</p>':''}<div class="actions"><span aria-live="polite">${countLabel(found.length,'program')} · ${found.filter(hasList).length} with named materials · ${found.filter(hasTask).length} with student work</span>${resetButton()}</div>${found.map(track).join('')||'<p class="empty">No programs match these filters.</p>'}`;
}

function courses(){
 main.innerHTML=`${jumps(filter.region,'area')}<div class="controls">
 ${searchField(filter.q,'Title, author, course or assignment')}
 ${dropdown('region','Region',unique(data.courses.map(c=>c.region)),filter.region,'All regions')}
 ${dropdown('field','Reading subject',unique(data.readings.map(r=>r.field)),filter.field,'All subjects')}
 ${dropdown('school','School',unique(names),filter.school,'All schools','long')}
 ${dropdown('option','Show', [['new','January 1 additions'],['december','December 31 additions'],['tasks','With student work'],['linked','Tasks linked to readings'],['required','Marked required'],['scheduled','Marked scheduled'],['earlier','December 19 additions'],['crawl','Recovered from Common Crawl'],['all3','History, philosophy and literature together'],['history','Also in history'],['text','Online texts and alternate editions'],['phone','SMS reader editions'],['ba','Bachelor’s programs'],['cert','Certificates'],['minor','Minors'],['syllabus','Syllabi and schedules'],['sample','Sample lists only'],['mixed','Mixed reading lists']],filter.option,'All reading records','long')}
 </div><div id="results"></div>`;
 setupControls(filter,showCourses);showCourses();
}
function showCourses(){
  const f=filter,words=terms(f.q);
  document.querySelectorAll('[data-area]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.area===f.region));
  const matches=[];
  for(const c of reviews){
    if(courseKey&&courseKey!==c.id||f.school&&f.school!==c.school||f.region&&f.region!==c.region)continue;
    const group=f.option;
    if(group&&!['required','scheduled','history','phone','text'].includes(group)){
      const levels=c.programs.map(credential);
      if(!({new:newCourses.has(c.id),december:courseReviews.get(c.id)?.edition==='2026-12-31',earlier:additions.has(c.id),tasks:c.work.length,linked:data.taskReadings.some(t=>t.course===c.id),
        crawl:!!additions.get(c.id)?.capture,cert:levels.includes('Certificate'),minor:levels.includes('Minor'),
        ba:levels.includes('Major'),all3:threeFields(c),syllabus:/syllabus|schedule/i.test(c.kind),
        sample:c.kind==='Sample list',mixed:c.kind==='Mixed reading list'})[group])continue;
    }
    const remaining=words.filter(w=>!c.words.includes(w));
    const shown=c.items.filter(b=>{
      if(f.field&&f.field!==b.field||!remaining.every(w=>b.words.includes(w)))return false;
      if(group==='required'||group==='scheduled')return evidence.get(b.id)?.status===group;
      if(group==='history')return prior.has(b.id);
      if(group==='phone')return phones.has(b.id);
      if(group==='text')return texts.has(b.id);
      return true;
    });
    const onlyWork=!c.items.length&&!remaining.length&&!f.field&&!['required','scheduled','history','phone','text'].includes(group);
    if(shown.length||onlyWork)matches.push([c,shown]);
  }
  matches.sort(([a],[b])=>a.region.localeCompare(b.region)||a.school.localeCompare(b.school)||a.code.localeCompare(b.code));
  const count=matches.reduce((n,[,bs])=>n+bs.length,0);
  el('#results').innerHTML=`<div class="actions"><span aria-live="polite">${countLabel(matches.length,'course')} · ${countLabel(count,'reading record')} · ${countLabel(matches.reduce((n,[c])=>n+c.work.length,0),'task')}</span>${resetButton()}</div>
  ${f.option==='all3'?'<p class="small blurb">Each course has at least one history, philosophy and literature reading in this sample. The subject filter narrows the readings shown.</p>':''}${!matches.length?'<p class="empty">No courses match these filters.</p>':matches.map(([c,bs])=>courseSheet(c,bs,matches.length===1||count<=10)).join('')}`;
  el('#results').querySelectorAll('details.course').forEach((sheet,i)=>deferCourse(sheet,matches[i]));
}
function schoolCard(s,rows){
  const years=['2024','2025'];
  const fields=unique(rows.map(r=>r.field));
  return `<details><summary><div><span class="school">${esc(s.school)}</span><span class="small">${esc(s.city)}, ${esc(s.state)} · ${esc(s.id)} · ${fields.length} fields ${s.example?' · <span class="chip">See course lists</span>':''}</span></div></summary>
  ${s.catalog?`<p class="bar"><button class="link" data-catalog="${esc(s.catalog)}">See this school’s program requirements</button></p>`:''}
  ${s.example?`<button class="go" data-school="${esc(s.example.school)}">Browse this school’s courses</button>`:''}
  <table><thead><tr><th>Reported field</th><th>2024</th><th>2025</th></tr></thead><tbody>${fields.map(field=>`<tr><td>${esc(field)}<br><small>${esc(rows.find(r=>r.field===field).cip)}</small></td>${years.map(y=>{const a=rows.find(r=>r.year===y&&r.field===field);return `<td>${a?`${esc(a.first||'–')} / ${esc(a.second||'–')}`:'–'}</td>`}).join('')}</tr>`).join('')}</tbody></table>
  <p class="small">First / second major completions. A dash marks a missing row. A zero was reported explicitly.</p>
  ${s.links.length?`<details class="related"><summary>${s.links.length} unverified search leads for this domain</summary><div class="links">${s.links.map(l=>link(l.url.replace(/^https?:\/\//,''),l.url)).join('')}</div></details>`:'<p class="small blurb">No matching domain lead in this search.</p>'}
  </details>`;
}
function directoryView(){
  main.innerHTML=`<h2>U.S. schools reporting area studies</h2>
  <p class="intro">${schoolMap.size} institutions reported at least one selected bachelor’s field in 2024 or 2025, including zero awards. A school may report several fields. For minors and individual tracks, see <button class="link" data-tab="paths">Programs</button>.</p>
  <div class="controls">${searchField(directory.q,'College, city, state, field or CIP code')}
  ${dropdown('state','State or territory',unique(data.programs.map(p=>p.state)),directory.state,'All locations')}
  ${dropdown('coverage','Evidence',[['catalog','With program rules'],['missing','Without program rules'],['examples','Has course lists'],['leads','Has domain leads'],['zero','Zero awards only'],['positive','Reported awards']],directory.coverage,'All schools')}
  ${dropdown('field','Federal field',unique(data.programs.map(p=>p.field)),directory.field,'All fields','long')}</div><div id="results"></div>`;
  setupControls(directory,showDirectory);showDirectory();
}
function showDirectory(){
  const f=directory,words=terms(f.q);
  const matches=[];
  for(const s of schoolMap.values()){
    if(f.state&&s.state!==f.state||!words.every(w=>s.words.includes(w)))continue;
    const rows=s.rows.filter(r=>!f.field||r.field===f.field);
    if(!rows.length)continue;
    const positive=rows.some(p=>+p.first||+p.second);
    if(f.coverage&&!({catalog:!!s.catalog,missing:!s.catalog,examples:!!s.example,leads:!!s.links.length,zero:!positive,positive})[f.coverage])continue;
    matches.push([s,rows]);
  }
  matches.sort(([a],[b])=>a.school.localeCompare(b.school));
  el('#results').innerHTML=`<div class="actions"><span aria-live="polite">${countLabel(matches.length,'institution')}</span>${resetButton()}</div>
  ${matches.slice(0,limit).map(pair=>schoolCard(...pair)).join('')}${matches.length>limit?`<button id="more">Show ${Math.min(pageSize,matches.length-limit)} more</button>`:''}
  <p class="small bar">A school link opens its whole collection. The federal field and the program’s own name can differ.</p>`;
  if(el('#more'))el('#more').onclick=()=>{limit+=pageSize;showDirectory()};
}
function sources(){
 main.innerHTML=`<h2>What the records show</h2><p class="intro">A program rule tells you which classes can count. A course document tells you what one instructor listed or assigned. Different terms may use different books.</p>
 <div class="grid"><section><h3>What counts as a reading?</h3>
 <p>Each entry records a work or selection in a particular course. The same title can recur in different translations. Subjects describe the reading and reflect editorial judgment. Use the combined filter to see courses with at least one reading tagged in each of history, philosophy and literature.</p>
 <p>The index covers ${data.paths.length} programs and tracks. Compare the 33 December 19 gaps and the January 1 groups of 60, 71 and 52. Programs also lets you look up thinkers named without a text. Links to other schools keep their readings separate. ${data.paths.filter(hasList).length} have at least one named work. ${data.paths.filter(p=>hasTask(p)&&!hasList(p)).length} more have student work without titles. Open Student work in a course for assignments, assessments and their sources. Use Tasks linked to readings for a small set of verified examples. The links preserve choices such as two books out of three. A date shared by a task and a reading does not establish that the task uses that text.</p>
 <p>The December 31 and January 1 selections distinguish required, scheduled, listed and optional works. The label belongs to the source shown. The UCLA proposal and Berkeley’s Armenian lesson plan document teaching plans. Their use in class is unconfirmed. One Illinois essay documents one student’s reading. A Japanese elective can count toward the Berkeley Tibetan minor, whose Tibetan core reading lists are still missing. Warsaw’s 2026L semester is spring 2027.</p>
 <p>Ohio State’s submitted Ukrainian syllabus gives a proposed schedule. Johns Hopkins lists a planned spring 2027 class. Princeton’s NES 247 supplies 15 sample readings. Columbia’s two courses share one tentative schedule. The Spring 2019 Pittsburgh syllabus lists three required collections and 26 stories on a fall calendar. The individual story dates remain uncertain. Eight entries in Utah’s HIST 1310 come from a combined list of required and suggested readings. Villanova’s booklets describe planned readings. Undated synopses and earlier copies are labeled. School and course links appear with each list.</p></section>
 <section><h3>Following a book across courses</h3><p>${prior.size} regional records connect to ${hMap.size} entries from the earlier ${link('history collection','https://github.com/bl4ckb4ll/syllabus/blob/19b1045c8e0aa8df5f1428590a86d317c10a16c0/planning/2026-12-18-history/README.md')}. Check the portion, language and term in each entry. Several history records cover only part of a work.</p>
 <p>Every reading has an Archive.org search and an AbeBooks affiliate search. Of ${scans.size} linked Archive catalog records counted by course use, ${data.archive.filter(r=>r.access==='Access restricted').length} report restrictions. Access to the others is unconfirmed.</p>
 <p>Online alternatives may cover only part of a text. Two Homer entries link to Samuel Butler’s translations in the SMS reader. Each opens at book one. The class discusses later episodes. Five text links failed a later check and are marked.</p></section>
 <section><h3>The national directory</h3><p>NCES classifies ${link('Area Studies','https://nces.ed.gov/ipeds/CipCode/cipdetail.aspx?cip=05.01&y=56')} under 05.01. The directory covers 32 selected geographic fields. Across both years, 25 have entries for a total of 832 school and field pairs. Of 325 schools, 254 report first majors, 25 have only second majors with awards and 46 show only zeros.</p><p>Florida’s Africa track illustrates the limits of the federal labels. The university lists the courses under International Studies. The department’s own rules determine inclusion here.</p><div class="links">${data.ipeds.filter(s=>!s.role.includes('dictionary')).map(s=>link('NCES '+s.year+' '+s.role+' (ZIP)',s.url)).join('')}</div></section>
 <section><h3>How the search worked</h3><p>We checked departmental catalogs and course archives. A separate search grouped 320 school domains by reported field and added four searches for Ukrainian, Polish, Lithuanian and Near Eastern studies. The ${data.leads.length} possible links include false matches and old addresses. A shared domain may cover multiple campuses. Missing search results tell us little about public availability.</p>
 <p>A search of four department sites in Common Crawl recovered 66 course pages. Four Washington schedules supplied 114 readings in the December 19 edition. A separate check matched 15 of 186 known source URLs in the same December 2025 archive. We did not recover the Pittsburgh Polish syllabi in that snapshot or the three earlier ones checked. This edition includes Latin America. Indigenous studies are outside this edition. The selection applies to programs. Readings within each course retain their original authors and titles. Counts describe the collected material only.</p><p>Study lists, editions and citations are embedded in this file. External links require a connection.</p></section></div>`;
}
function show(tab){
  active=tab;
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab?'true':'false'));
  ({compare,courses,paths,directory:directoryView,sources})[tab]();
}
document.addEventListener('click',event=>{
  const b=event.target.closest('button');
  if(!b||b.id==='more')return;
  const d=b.dataset;
  if(d.tab)show(d.tab);
  else if(d.choice){choice=d.choice;show('compare')}
  else if(d.assigned){
    reset(filter);
    courseKey=rMap.get(d.assigned).course;
    filter.option='linked';
    show('courses');
    const target=el('[data-reading="'+d.assigned+'"]');
    target.tabIndex=-1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'center'});
    return;
  }
  else if(d.other){
    reset(filter);
    const book=rMap.get(d.other);
    courseKey=book.course;
    filter.q=book.title;
    show('courses');
  }
  else if(d.course){reset(filter);const c=cMap.get(d.course);courseKey=c.id;filter.school=c.school;filter.region=c.region;filter.q=c.code;show('courses')}
  else if(d.place){reset(programFilters);programFilters.region=d.place;show('paths')}
  else if(d.recent){reset(filter);filter.option='new';show('courses')}
  else if(d.area){reset(filter);filter.region=d.area;show('courses')}
  else if(d.catalog){reset(programFilters);programFilters.q=d.catalog;show('paths')}
  else if(d.school){reset(filter);filter.school=d.school;show('courses')}
  else if(d.reset){reset(active==='courses'?filter:active==='paths'?programFilters:directory);show(active)}
  else return;
  window.scrollTo(0,0);
});
show('compare');
})();
