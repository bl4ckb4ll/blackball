import {table,index,read,pathTo,digest} from './src/io.mjs';
import {coverage} from './src/coverage.mjs';
import {plan} from './src/discovery.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const files=['readings','courses','comparisons','overlaps','read','archive','phone','abe','history','programs','paths','context','additions','tasks','institutions','revisited','recovery','thinkers'];
export function load(){
  return {...Object.fromEntries(files.map(k=>[k,table('data/'+k)])),
    followUp:table('data/follow-up'),reviews:table('sources/reviews'),selections:table('data/selection-status'),
    texts:table("sources/open-links"),leads:table('sources/leads'),documents:table('sources/documents'),ipeds:table('sources/ipeds-sources')};
}
function url(s){
  const u=new URL(s);
  assert(u.protocol==='https:'&&!u.username&&!u.password&&!/[\s<>"\x00-\x1f]/.test(s),s);
  return u;
}
function verifyAffiliate(row,b){
  const link=url(row.url);
  assert.equal(link.origin+link.pathname,'https://affiliates.abebooks.com/c/349003/77798/2029');
  const target=url(link.searchParams.get('u'));
  assert.equal(target.origin+target.pathname,'https://www.abebooks.com/servlet/SearchResults');
  assert.equal(target.searchParams.get(b.isbn?'isbn':'tn'),b.isbn||b.title);
}
export function verify(d){
  const books=index(d.readings),courses=index(d.courses),past=index(d.history);
  const docs=index(d.documents,'url'),programs=new Set(d.programs.map(p=>p.id));
  // The 186 Common Crawl receipts are a fixed historical sample. Later
  // document reviews have their own locators and provenance.
  const reviewed=new Set(docs.keys()),schools=index(d.institutions,'school');
  for(const r of d.reviews){
    assert(['2026-12-31','2027-01-01'].includes(r.edition),r.key);
    assert(r.key&&r.locator&&['course','program','earlier rule','support','assignment','people'].includes(r.type));
    assert(['review','syllabus','area-20261219'].includes(r.origin));
    if(r.origin==='syllabus')assert.match(r.sha256,/^[a-f0-9]{64}$/);
    else assert.equal(r.sha256,'');
    if(r.type==='course')assert.equal(courses.get(r.key)?.source,r.url,r.key);
    if(r.type==='support')assert(courses.has(r.key),r.key);
    if(r.type==='assignment')assert(d.tasks.some(t=>t.course===r.key&&t.source===r.url),r.key);
    if(r.type==='program')assert(d.paths.some(p=>p.url===r.url&&[p.school,p.program,p.level].join(' · ')===r.key),r.key);
    url(r.url);reviewed.add(r.url.split('#')[0]);
  }
  const latest=index(d.reviews.filter(r=>r.type==='course'),'key');
  const status=index(d.selections,'reading');
  for(const r of d.selections){
    assert(latest.has(books.get(r.reading)?.course),r.reading);
    assert(r.locator&&['listed','required','scheduled','optional'].includes(r.status));
  }
  for(const b of books.values())assert.equal(status.has(b.id),latest.has(b.course),b.id);
  for(const t of d.tasks){
    assert(t.label&&t.work&&t.locator);
    const source=url(t.source).href.split('#')[0];
    const main=url(courses.get(t.course).source).href.split('#')[0];
    assert(source===main||d.reviews.some(r=>r.type==='assignment'&&r.key===t.course&&r.url===t.source),t.course);
  }
  for(const s of schools.values()){
    assert(d.paths.some(p=>p.school===s.school));
    if(s.unitid)assert(programs.has(s.unitid));
  }
  for(const c of courses.values()){
    assert.equal(c.unitid,schools.get(c.school)?.unitid,c.id);
    for(const ref of [c.source,c.program_url].filter(Boolean)){url(ref);assert(reviewed.has(ref.split('#')[0]),ref)}
    assert.equal(!c.program_url,c.level==='Unverified');
    assert(!/^(United States|Pacific Islands)$/.test(c.region));
    assert(c.rule&&c.school&&c.term&&c.code&&c.program&&c.kind);
    assert(d.readings.some(r=>r.course===c.id)||d.tasks.some(t=>t.course===c.id),c.id);
  }
  const attached=new Set(),credentials=new Set();
  for(const p of d.paths){
    const key=[p.school,p.program,p.level].join(' · ');
    assert(!credentials.has(key),key);credentials.add(key);
    assert(p.note&&p.region&&p.program&&p.level&&p.school);
    assert(schools.has(p.school));url(p.url);assert(reviewed.has(p.url.split('#')[0]),p.url);
    if(p.courses)assert.equal(new Set(p.courses.split('|')).size,p.courses.split('|').length,p.program);
    if(p.courses)for(const id of p.courses.split('|')){
      assert.equal(courses.get(id)?.school,p.school,id);
      attached.add(id);
    }
  }
  for(const c of courses.values())assert.equal(attached.has(c.id),!!c.program_url,c.id);
  assert.deepEqual([...courses.values()].filter(c=>!c.program_url).map(c=>c.id),['iu-inner-asia']);
  const named=new Set(d.readings.map(b=>b.course));
  assert.deepEqual([...courses.keys()].filter(id=>!named.has(id)).sort(),["az-eas499","berkeley-ukraini100","berkeley-ukraini160","brandeis-hisp165b","byu-chin342","byu-germ400r","byu-las495","byu-port351","columbia-eaas3901","dart-ascl8007","dickinson-easn480","dickinson-easn490","iu-ukr223-s23","iu-ukr223-s24","ksu-asia3306","ksu-blck4499","luc-litr200-s19","nyu-east-honors","oberlin-lats400","pitt-hun0104","pitt-hun1615","ucla-span150-w27","uic-pol201-s26","uiuc-ukr113-f22","umich-slavic312-f17","yale-afst4491","yale-rsee-essay","yale-russ1500"]);
  assert.equal(d.paths.filter(p=>p.courses.split('|').some(id=>named.has(id))).length,156);
  assert.equal(new Set(d.tasks.map(t=>t.course)).size,97);
  assert.equal(new Set(d.institutions.map(s=>s.unitid).filter(Boolean)).size,58);
  const previous=new Set();
  assert.equal(d.followUp.length,33);
  for(const f of d.followUp){
    const p=d.paths.find(p=>p.school===f.school&&p.level===f.level&&p.program===f.program);
    assert(p&&!previous.has(p)&&f.finding,f.program);
    previous.add(p);
    assert.deepEqual([f.region,f.courses,f.url],[p.region,p.courses,p.url]);
    assert.equal(f.evidence,p.courses.split('|').some(id=>named.has(id))?'named materials':p.courses?'work only':'program only');
  }
  const {gaps,directory}=coverage(d);
  // Pin the earlier membership and evidence independently of the current course links.
  // Keys are school, credential, level and evidence in the source edition.
  const pathKey=p=>[p.school,p.program,p.level].join(' · ');
  const pathsByKey=new Map(d.paths.map(p=>[pathKey(p),p]));
  const gapsByKey=new Map(gaps.map(p=>[pathKey(p),p]));
  function checkEarlier(rows,baseline,withTitles,withWorkOnly){
    const earlier=rows.map(r=>[r.school,r.program,r.level,r.before]).sort();
    assert.equal(digest(JSON.stringify(earlier)),baseline,'Changed historical evidence');
    for(const f of rows){
      const p=pathsByKey.get(pathKey(f));
      assert.deepEqual([f.region,f.courses,f.url],[p.region,p.courses,p.url]);
      assert.equal(f.now,gapsByKey.get(pathKey(f))?.evidence??'named materials',f.program);
    }
    assert.equal(rows.filter(f=>f.now==='named materials').length,withTitles);
    assert.equal(rows.filter(f=>f.now==='work only').length,withWorkOnly);
  }
  // First January 1 edition (f59c9ef) and follow-up (460aee1).
  checkEarlier(d.revisited,'391b4af8b108e556d4615eca388efa0ebe0d4f1b773fcddf1dd457b8d5b606d1',26,8);
  checkEarlier(d.recovery,'3cc59f6f8c588164d40b1d00fb36fe830008ad2c47fa8e2ec14f91af14f6812c',19,12);
  const leads=new Set();
  for(const lead of d.thinkers){
    const key=pathKey(lead)+' · '+lead.code;
    assert(pathsByKey.has(pathKey(lead))&&!leads.has(key),key);
    leads.add(key);
    assert(lead.names&&lead.note&&lead.term&&lead.course&&lead.locator&&lead.source,key);
    for(const u of [lead.source,lead.second].filter(Boolean)){
      assert(d.reviews.some(r=>r.type==='people'&&r.key===key&&r.url===u),u);
    }
    for(const pair of lead.links.split('|')){
      const [name,id]=pair.split(':');
      const book=books.get(id);
      assert(name&&book&&lead.names.includes(name)&&book.author.includes(name),pair);
      assert.notEqual(courses.get(book.course).school,lead.school,'Expected a separate institution');
    }
  }
  assert.equal(leads.size,8);
  for(const r of d.reviews.filter(r=>r.type==='people'))assert(leads.has(r.key),r.key);
  assert.deepEqual(gaps,table('data/gaps'));
  assert.deepEqual(directory,table('data/directory'));
  assert.equal(gaps.length,52);
  assert.equal(directory.filter(i=>i.programs==='0').length,267);
  for(const r of d.context){
    assert(docs.has(url(r.url).href.split('#')[0]));
    assert(d.courses.some(c=>c.code.startsWith(r.prefix)));
  }
  // Scope is set by the program. Work titles and the authors' identities are irrelevant.
  for(const v of [...d.paths,...d.courses,...d.programs]){
    const name=(v.program||v.field).replace(/Latin American/gi,'');
    assert(!/\b(?:American(?:\/United States)?|Jewish|Whiteness|Native American|First Nations|Hawaiian) Studies\b/i.test(name),name);
  }
  for(const name of ['Ukraine','Poland','Lithuania','Near East']){
    assert(d.paths.some(p=>p.region===name));
    assert(d.courses.some(c=>c.region===name));
  }
  const textURLs=index(d.texts,'url');
  for(const r of d.read)assert(textURLs.has(r.url));
  const abe=index(d.abe);
  assert.equal(abe.size,books.size);
  for(const r of books.values()){
    assert(courses.has(r.course)&&r.title&&r.portion&&r.field);
    verifyAffiliate(abe.get(r.id),r);
  }
  for(const name of ['read','archive','phone','overlaps']){
    for(const [key] of index(d[name],'reading'))assert(books.has(key),key);
  }
  for(const r of d.read)url(r.url);
  for(const r of d.phone){
    url(r.source);
    assert.equal(d.read.find(t=>t.reading===r.reading)?.url,r.source);
    assert.match(r.command,/^[a-z-]+$/);assert.match(r.key,/^\d+$/);
  }
  for(const r of d.archive){
    assert.match(r.identifier,/^[a-zA-Z0-9][\w.-]+$/);
    assert(['Access restricted','Access unverified'].includes(r.access));
    assert.match(r.batch_hash,/^[a-f0-9]{64}$/);
  }
  for(const h of past.values())url(h.source);
  for(const r of d.overlaps)for(const k of r.history.split('|'))assert(past.has(k),k);
  for(const [k,r] of index(d.comparisons,'key')){
    assert.match(k,/^[\p{L}-]+$/u);
    for(const id of r.readings.split('|'))assert(books.has(id),id);
    if(r.history)for(const id of r.history.split('|'))assert(past.has(id),id);
  }
  const checks=index(table('sources/crawl-index'),'url'),captures=index(table('sources/captures'),'url');
  assert.equal(checks.size,docs.size);
  for(const u of docs.keys()){
    const r=checks.get(u);
    assert(r.status==='checked'&&Number(r.matches)===Number(captures.has(u)));
    assert.match(r.sha256,/^[a-f0-9]{64}$/);
  }
  const receipts=index(table('sources/record-checks'),'url');
  assert.equal(captures.size,15);assert.equal(receipts.size,captures.size);
  for(const [u,r] of captures)assert.equal(receipts.get(u).timestamp,r.timestamp);
  const areas=index(table('sources/department-pages'),'url');
  assert.equal(areas.size,66);
  const added=index(d.additions);
  assert.equal(added.size,36);
  assert.equal(d.readings.filter(b=>added.has(b.course)).length,461);
  let records=0;
  for(const a of added.values()){
    assert(courses.has(a.id));
    if(!a.capture)continue;
    const c=courses.get(a.id);
    assert.equal(a.capture,areas.get(c.source).timestamp);
    records+=d.readings.filter(b=>b.course===a.id).length;
  }
  assert.equal(records,114);
  const anchors=index(table('sources/assignment-checks'),'reading');
  assert.equal(anchors.size,records);
  for(const [id,r] of anchors){
    assert.equal(books.get(id).course,r.course);
    assert(r.timestamp&&r.timestamp===added.get(r.course).capture);
    assert(Number(r.first_normalized_offset)>=0&&Number(r.occurrences)>=1);
  }
  const jobs=index(plan(),'batch');
  for(const b of table('sources/batches')){
    const g=jobs.get(b.batch);
    assert.equal(g.q,b.query);assert.equal(g.domains.join('|'),b.domains);
    assert.equal(d.leads.filter(l=>l.batch===b.batch).length,Number(b.leads));
  }
  for(const r of d.leads){
    const host=url(r.url).hostname;
    assert(jobs.get(r.batch).domains.includes(r.domain));
    assert(host===r.domain||host.endsWith('.'+r.domain));
  }
  for(const row of d.ipeds)url(row.url);
  for(const [name,n] of Object.entries({courses:270,readings:2517,phone:2,read:193,comparisons:41,history:43,overlaps:37,archive:250,paths:208,tasks:231,selections:1435,institutions:66}))assert.equal(d[name].length,n,name);
  assert.equal(programs.size,325);
  assert.equal(latest.size,177);
  assert.equal([...latest.values()].filter(r=>r.edition==='2027-01-01').length,91);
  assert.equal(d.paths.filter(p=>p.courses).length,168);
  assert.equal(d.readings.filter(r=>courses.get(r.course).kind==='Sample list').length,15);
  assert.equal(d.readings.filter(r=>courses.get(r.course).kind==='Mixed reading list').length,8);
}
export function render(d){
  verify(d);
  const font=name=>fs.readFileSync(pathTo('assets/'+name+'.ttf')).toString('base64');
  const summary=[d.paths.length+' programs and tracks',d.courses.length+' courses',d.readings.length.toLocaleString('en-US')+' readings and films',d.tasks.length+' tasks'].join(' · ');
  const vars={data:JSON.stringify(d).replaceAll('<','\\u003c'),summary,script:read('src/reader.js'),instrument:font('instrument'),dmsans:font('dmsans')};
  const licenses=['instrument','dmsans'].map(k=>read('assets/'+k+'-license.txt')).join('\n').replaceAll('--','—');
  return read('src/index.html').replace(/%%(\w+)%%/g,(_,k)=>vars[k]).replace('</head>',()=>'<!--\n'+licenses+'\n-->\n</head>');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const html=render(load());
  fs.writeFileSync(process.argv[2]||'Blackball-area-studies.html',html);
  console.log('Validated and built',Buffer.byteLength(html),'bytes');
}
