// Check the selected titles against cached WARC responses after discover-courses.mjs.
// This checks the presence of text. Dates, assignments and credit rules need review.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest,table,index,write} from './io.mjs';
const root=process.argv[2];
assert(root,'Supply the Common Crawl cache directory');
const pages=index(table('sources/department-pages'),'url');
const courses=index(table('data/courses'));
const readings=table('data/readings');
const compact=s=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/gu,'');
const printed=new Map([
  ['Introduction to Hans Christian Andersen','Introduction: Hans Christian Andersen'],
  ['Cinderella, or The Little Glass Slipper','Cinderillla, or The Little Glass Slipper']
]);
const checks=[];
for(const a of table('data/additions').filter(a=>a.capture)){
  const c=courses.get(a.id),p=pages.get(c.source);
  assert.equal(a.capture,p.timestamp);
  const path=join(root,'catalog',digest(c.source));
  assert.equal(digest(readFileSync(path+'.gz')),p.sha256,c.source);
  const text=compact(readFileSync(path+'.txt','utf8'));
  for(const b of readings.filter(r=>r.course===a.id)){
    const variant=printed.get(b.title)||'';
    const term=compact(variant||b.title);
    const first=text.indexOf(term);
    assert(term&&first>=0,b.title+' in '+c.source);
    checks.push([b.id,c.id,p.timestamp,variant,first,text.split(term).length-1]);
  }
}
assert.equal(checks.length,114);
write('sources/assignment-checks',['reading','course','timestamp','alternate_text','first_normalized_offset','occurrences'],checks);
console.log(checks.length,'titles found, including',checks.filter(r=>r[3]).length,'with documented wording differences.');
