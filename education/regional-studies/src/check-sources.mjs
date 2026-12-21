// Review public institutional links and fingerprint the exact files seen.
// No provider documents or student material are stored in the corpus.
import {table,write,digest} from './io.mjs';
import fs from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const [mode,cache]=process.argv.slice(2);
assert(cache&&['fetch','offline'].includes(mode));
const courses=table('data/courses');
const urls=[...new Set([...courses.flatMap(c=>[c.program_url,c.source]),...table("data/paths").map(p=>p.url),...table("data/context").map(p=>p.url)].map(u=>u.split('#')[0]))].sort();
const audit=[];
const todo=urls.slice();
fs.mkdirSync(cache,{recursive:true});
async function worker(){
  while(todo.length){
    const url=todo.shift(), target=new URL(url);
    assert(target.protocol==='https:' && /\.(edu|cleancatalog\.net|smartcatalogiq\.com)$/.test(target.hostname)&&!target.username&&!target.password);
    const file=join(cache,digest(url)),txt=file+'.txt';
    try{
      if(!fs.existsSync(file)&&mode==='fetch'){
        const res=await fetch(url,{signal:AbortSignal.timeout(30000),redirect:'manual'});
        if(res.status!==200){audit.push([url,'HTTP '+res.status,'','','']);continue;}
        const body=Buffer.from(await res.arrayBuffer());
        assert(body.length<30000000);
        fs.writeFileSync(file,body);
      }
      const body=fs.readFileSync(file);
      const pdf=body.subarray(0,5).toString()==='%PDF-';
      if(pdf) execFileSync('pdftotext',['-layout',file,txt],{stdio:'ignore'});
      else fs.writeFileSync(txt,body.toString().replace(/<script[^>]*>.*?<\/script>/gis,' ').replace(/<[^>]*>/g,' ').replace(/\s+/g,' '));
      const text=fs.readFileSync(txt,'utf8');
      audit.push([url,pdf?'pdf':'web',body.length,digest(body),digest(text)]);
    }catch(e){audit.push([url,e.code??'unavailable','','','']);}
  }
}
await Promise.all(Array.from({length:5},worker));
write('sources/documents',['url','response','bytes','sha256','text_sha256'],audit.sort(([a],[b])=>a<b?-1:1));
console.log('Retrieved',audit.filter(x=>x[3]).length,'of',urls.length);
