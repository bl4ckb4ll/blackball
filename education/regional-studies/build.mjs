import {table,index,read,pathTo} from './src/io.mjs';
import {plan} from './src/discovery.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const files=['readings','courses','comparisons','overlaps','read','archive','phone','abe','history','programs','paths','context','additions'];
export function load(){
  return {...Object.fromEntries(files.map(k=>[k,table('data/'+k)])),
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
  for(const c of courses.values()){
    for(const ref of [c.source,c.program_url]){url(ref);assert(docs.has(ref.split('#')[0]),ref)}
    assert(!c.unitid||programs.has(c.unitid));
    assert(!/^(United States|Pacific Islands)$/.test(c.region));
    assert(c.rule&&c.school&&c.term&&c.code&&c.program&&c.kind);
    assert(d.readings.some(r=>r.course===c.id));
  }
  const attached = new Set();
  for(const p of d.paths){
    assert(p.note&&p.region&&p.program&&p.level&&p.school);
    assert(docs.has(url(p.url).href.split('#')[0]),p.url);
    if(p.courses)for(const id of p.courses.split('|')){
      assert(!attached.has(id)&&courses.get(id)?.school===p.school,id);
      attached.add(id);
    }
  }
  assert.equal(attached.size,courses.size);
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
  for(const [name,n] of Object.entries({courses:93,readings:1082,phone:2,read:193,comparisons:28,history:43,overlaps:37,archive:250,paths:74}))assert.equal(d[name].length,n,name);
  assert.equal(programs.size,325);
  assert.equal(new Set(d.paths.map(p=>p.school)).size,35);
  assert.equal(d.paths.filter(p=>p.courses).length,41);
  assert.equal(d.readings.filter(r=>courses.get(r.course).kind==='Sample list').length,15);
  assert.equal(d.readings.filter(r=>courses.get(r.course).kind==='Mixed reading list').length,8);
}
export function render(d){
  verify(d);
  const font=name=>fs.readFileSync(pathTo('assets/'+name+'.ttf')).toString('base64');
  const summary=[d.paths.length+' programs',d.courses.length+' course lists',d.readings.length.toLocaleString('en-US')+' reading records'].join(' · ');
  const vars={data:JSON.stringify(d).replaceAll('<','\\u003c'),summary,script:read('src/reader.js'),instrument:font('instrument'),dmsans:font('dmsans')};
  const licenses=['instrument','dmsans'].map(k=>read('assets/'+k+'-license.txt')).join('\n').replaceAll('--','—');
  return read('src/index.html').replace(/%%(\w+)%%/g,(_,k)=>vars[k]).replace('</head>',()=>'<!--\n'+licenses+'\n-->\n</head>');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const html=render(load());
  fs.writeFileSync(process.argv[2]||'Blackball-area-studies.html',html);
  console.log('Validated and built',Buffer.byteLength(html),'bytes');
}
