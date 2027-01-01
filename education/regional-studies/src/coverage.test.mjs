import {test} from 'node:test';
import assert from 'node:assert/strict';
import {load,verify} from '../build.mjs';
import {coverage,refresh} from './coverage.mjs';

test('One Kansas course serves two credentials and leaves Brazilian Studies open',()=>{
  const data=load();
  const {directory,gaps}=coverage(data);
  const school=directory.find(r=>r.unitid==='155317');
  assert.equal(school.programs,'3');
  assert.equal(school.courses_with_titles,'1');
  assert.equal(school.courses_with_tasks,'3');
  assert.deepEqual(gaps.filter(p=>p.school===school.school).map(p=>p.program),['Brazilian Studies']);
  assert.equal(data.paths.filter(p=>p.courses.split('|').includes('ku-plsh204')).length,2);
});

test('Project reports do not fill reading gaps',()=>{
  const {gaps}=coverage(load());
  const taskGaps=gaps.filter(g=>g.evidence==='work only').map(g=>g.courses);
  for(const ids of ['dickinson-easn480|dickinson-easn490|dickinson-jpns231-f26|dickinson-jpns360-f26','uiuc-ukr113-f22','berkeley-ukraini100|berkeley-ukraini160', 'uic-pol201-s26|uic-pol203-s27']){
    assert(taskGaps.includes(ids),ids);
  }
});

test('The December 19 comparison separates work, titles and rules alone',()=>{
  const {followUp}=load();
  assert.equal(followUp.filter(f=>f.evidence==='named materials').length,16);
  assert.equal(followUp.filter(f=>f.evidence==='work only').length,15);
  assert.equal(followUp.filter(f=>f.evidence==='program only').length,2);
});

test('A duplicate course within a program or a link across campuses fails the build',()=>{
  const data=load();
  const path=data.paths.find(p=>p.courses==='ku-plsh204');
  path.courses+='|ku-plsh204';
  assert.throws(()=>verify(data),{code:'ERR_ASSERTION'});
  path.courses='wes-207-s19';
  assert.throws(()=>verify(data),/wes-207-s19/);
});

test('A task cannot silently cite another instructor’s document',()=>{
  const data=load();
  data.tasks[0].source=data.courses.find(c=>c.id==='ku-plsh204').source;
  assert.throws(()=>verify(data),/wes-207-s23/);
});

test('Unlabelled additions and stale campus totals fail the build',()=>{
  const data=load();
  const last=data.selections.pop();
  assert.throws(()=>verify(data),new RegExp(last.reading));
  data.selections.push(last);
  const row=data.programs.find(p=>p.id==='155317'&&p.year==='2025'&&p.first);
  row.first='999';
  assert.throws(()=>verify(data),{code:'ERR_ASSERTION'});
});

test('The Japanese capstone receives no Chinese seminar examples',()=>{
  const data=load();
  const japanese=data.paths.find(p=>p.school==='Dickinson College'&&p.program==='Japanese'&&p.level==='Major');
  const ids=japanese.courses.split('|');
  assert.deepEqual(ids,['dickinson-easn480','dickinson-easn490','dickinson-jpns231-f26','dickinson-jpns360-f26']);
  assert.equal(data.readings.filter(b=>ids.includes(b.course)).length,0);
  assert.equal(data.tasks.filter(t=>ids.slice(0,2).includes(t.course)).length,2);
});

test('Only a course’s own assignment receipt can stand in for its syllabus',()=>{
  const data=load();
  const revised=data.reviews.find(r=>r.type==='assignment'&&r.key==='brown-arch0150-f09');
  assert(revised.url.endsWith('/9628.html'));
  verify(data);
  revised.type='support';
  assert.throws(()=>verify(data),/brown-arch0150-f09/);
});

test('A second credential can close a gap without inventing a second offering',()=>{
  const data=load();
  const linked=data.paths.filter(p=>p.courses.split('|').includes('as-130-202-148519'));
  assert.equal(linked.length,2);
  assert.equal(data.readings.filter(b=>b.course==='as-130-202-148519').length,1);
  const changed=data.revisited.filter(f=>f.school==='Johns Hopkins University');
  assert.deepEqual(changed.map(f=>[f.level,f.before,f.now]),[['Minor','program only','named materials']]);
});

test('A stale or duplicate follow-up record fails verification',()=>{
  const data=load();
  const row=data.revisited.find(f=>f.school==='University of Iowa'&&f.region==='Japan');
  assert.equal(row.now,'named materials');
  row.now='work only';
  assert.throws(()=>verify(data),{code:'ERR_ASSERTION'});
  row.now='named materials';
  data.revisited[0]=data.revisited[1];
  assert.throws(()=>verify(data),{code:'ERR_ASSERTION'});
});

test('One Genji example is a student citation and the other a class activity',()=>{
  const data=load();
  const works=data.readings.filter(r=>['vanderbilt-hart1210w','iowa-jpns4201'].includes(r.course)&&r.title.includes('Genji'));
  assert.equal(works.length,2);
  assert(works.some(r=>r.portion.includes('Chapter 8')));
  assert(data.tasks.some(t=>t.course==='iowa-jpns4201'&&t.work.includes('incense')));
  assert(data.courses.find(c=>c.id==='vanderbilt-hart1210w').rule.includes('single student'));
});

test('A possible reader of Fanon is distinct from a class with a named book',()=>{
  const data=load();
  const row=data.thinkers.find(t=>t.code==='CSCL 3412W');
  const {gaps}=coverage(data);
  assert(!gaps.some(g=>g.school===row.school&&g.program===row.program));
  const earlier=data.readings.filter(r=>r.course==='umn-cscl3412w-f07');
  assert.equal(earlier.length,5);
  assert(earlier.every(r=>r.author==='Sigmund Freud'));
  assert(!data.readings.some(r=>r.course.startsWith('umn-')&&r.author.includes('Fanon')));
  assert(gaps.some(g=>g.school==='University of Illinois Chicago'&&g.program==='Polish Language'));
  const book=data.readings.find(b=>b.id==='r-2cb67a627fa3');
  assert.equal(data.courses.find(c=>c.id===book.course).school,'University of Florida');
  row.links='Fanon:r-14babd997cb6';
  assert.throws(()=>verify(data),/Fanon:r-14babd997cb6/);
});

test('The earlier 71 cannot silently trade one program for another',()=>{
  const data=load();
  assert.equal(data.recovery.length,71);
  assert.equal(data.recovery.filter(r=>r.before==='program only'&&r.now==='work only').length,29);
  assert.equal(data.recovery.filter(r=>r.before==='work only'&&r.now==='named materials').length,12);
  const [a,b]=data.recovery.filter(r=>r.before==='program only');
  Object.assign(a,b);
  assert.throws(()=>verify(data),/Changed historical evidence/);
});

test('The Kennesaw minor retains the older text list with a separate later description',()=>{
  const data=load(),id='ksu-phil4200-22';
  const course=data.courses.find(c=>c.id===id);
  assert.match(course.source,/2022-2023/);
  assert(data.reviews.some(r=>r.key===id&&r.type==='support'&&r.url.includes('2024-2025')));
  assert.deepEqual(data.readings.filter(b=>b.course===id).map(b=>b.title),
    ['Vedas','Upanishads','Bhagavad Gita','Yoga Sutras']);
  const minor=data.paths.find(p=>p.url===course.program_url&&p.level==='Minor');
  assert(minor.courses.split('|').includes(id));
  assert(!minor.courses.includes('ksu-phil3200'));
});

test('The ambiguous film proposal and the honors thesis stay out of the Brandeis LACLS minor',()=>{
  const data=load();
  const paths=data.paths.filter(p=>p.school==='Brandeis University'&&p.program.startsWith('Latin American'));
  assert(paths.every(p=>!p.courses.includes('hisp160a')));
  assert(paths.find(p=>p.level==='Major').courses.includes('lacls99d'));
  assert(coverage(data).gaps.some(g=>g.program===paths[0].program&&g.school===paths[0].school&&g.level==='Minor'));
});

test('The 52 earlier gaps retain their original credentials and baseline evidence',()=>{
  const d=load();
  const rows=refresh(d.remaining,d.paths,coverage(d).gaps);
  assert.deepEqual(rows,d.remaining);
  assert.equal(rows.length,52);
  assert.equal(rows.filter(r=>r.before==='work only').length,12);
  assert.equal(rows.filter(r=>r.now==='named materials').length,17);
  assert.equal(rows.filter(r=>r.before==='program only'&&r.now==='work only').length,25);
  assert.deepEqual(rows.filter(r=>r.now==='program only').map(r=>r.school),['University at Buffalo','SUNY Plattsburgh']);
  d.remaining[0].before='work only';
  assert.throws(()=>verify(d),/Changed historical evidence/);
});

test('One of the thirteen Florida State prompts names Samarkand, even though other works share the week',()=>{
  const d=load(),course='fsu-ash1044-f13';
  assert.equal(d.tasks.filter(t=>t.course===course&&t.label.startsWith('Response ')).length,13);
  const linked=d.taskReadings.filter(t=>t.course===course);
  assert.deepEqual(linked.map(t=>[t.label,d.readings.find(r=>r.id===t.reading).title]),
    [['Response 5 · September 30–October 4','Samarkand']]);
  const b=d.readings.find(r=>r.course===course&&r.author==='Ibn Sina');
  assert.match(b.portion,/September 30/);
  assert.equal(d.selections.find(r=>r.reading===b.id).status,'scheduled');
  assert(!linked.some(t=>t.reading===b.id));
  assert.equal(d.taskReadings.filter(t=>t.label==='Two book analyses'&&t.basis==='Choose two of three').length,3);
});

test('Assignment links reject another course, an invented prompt and duplicate edges',()=>{
  const d=load(),link=d.taskReadings[0];
  d.taskReadings[0]={...link,reading:'r-6223621b8a85'};
  assert.throws(()=>verify(d),/Reading from another course/);
  d.taskReadings[0]={...link,label:'Unknown prompt'};
  assert.throws(()=>verify(d),/Unresolved assignment/);
  d.taskReadings[0]=link;
  d.taskReadings.push(link);
  assert.throws(()=>verify(d),/umn-ger3011w/);
});

test('Sample language texts and works cited by one student stay distinct from required books',()=>{
  const d=load();
  const statuses=new Map(d.selections.map(s=>[s.reading,s.status]));
  const listed=d.readings.filter(r=>r.course.startsWith('usna-')||r.course==='ksu-pols4451-s14');
  assert.equal(listed.length,19);
  assert(listed.every(r=>statuses.get(r.id)==='listed'));
  const required=d.readings.filter(r=>r.course==='ksu-phil2110-f19'&&statuses.get(r.id)==='required');
  assert.equal(required.length,5);
  const east=d.paths.find(p=>p.school==='United States Naval Academy'&&p.region==='East Asia');
  assert.equal(east.courses.split('|').length,6);
  assert(!east.courses.includes('usna-ff'));
  assert.match(d.paths.find(p=>p.school===east.school&&p.region==='Near East').note,/class of 2027/);
});
