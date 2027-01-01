// Only selected institutional evidence in the earlier history collection.
// A title match is a suggestion. Read data/overlaps.tsv for the human decisions.
import {index,table,write,parse,digest} from './io.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=process.argv[2];
const source=(file,hash)=>{
  const input=readFileSync(join(dir,file),'utf8');
  assert.equal(digest(input),hash,file);
  return parse(input);
};
const history=source('degree-path-readings.tsv','38315373c2713240e3254bd784cd1b24da6cc7619286f2d408743e3a88228c3e');
const course=index(source('degree-path-courses.tsv','35c75de04b7f46ee204552dbc157b6081161856afab748e06b338af531c6fecd'),'course');
const paths=index(source('degree-paths.tsv','33de3d5c8a30a7a967db277108d66265f0424b33567a02dd91f904381f66c0e1'));
if(process.argv[3]==='candidates'){
  const key=s=>s.toLowerCase().normalize('NFKD').split(':')[0].replace(/^the /,'').replace(/[^a-z0-9]/g,'');
  for(const r of table('data/readings')) for(const h of history){
    if(key(r.title)!==key(h.title)) continue;
    console.log([r.id,h.id,r.title,r.author,h.title,h.author,h.portion].join('\t'));
  }
}else{
  const used=new Set(table('data/overlaps').flatMap(x=>x.history.split('|')));
  const selected=history.filter(h=>used.has(h.id)).map(h=>{
    const c=course.get(h.course),p=paths.get(h.path);
    assert(c.path===p.id);
    return [h.id,p.school,c.code,c.title,c.term,h.author,h.title,h.status,h.portion,h.locator,h.source];
  });
  assert.equal(selected.length,used.size);
  write('data/history',['id','school','code','course','term','author','title','status','portion','locator','source'],selected);
}
