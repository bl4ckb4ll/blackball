// Review public institutional links and fingerprint the exact files seen.
// No provider documents or student material are stored in the corpus.
import {table,digest} from './io.mjs';
import fs from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const [mode,cache]=process.argv.slice(2);
assert(cache&&['fetch','offline'].includes(mode));
const urls=[...new Set([...table('sources/documents'),...table('sources/reviews')].map(r=>r.url.split('#')[0]))].sort();
// External teaching accounts and Minnesota’s hosted catalog. Restrict to reviewed URLs.
const reviewedURLs=new Set([
  'https://umtc.catalog.prod.coursedog.com/courses/0086391',
  'https://umtc.catalog.prod.coursedog.com/programs/2116MIN17/requirements-5zPfg',
  'https://www.alieward.com/s/Ologies-Vampirology-Part-1.pdf',
  'https://iatc-org.com/wp-content/uploads/2026/02/CZLN_63_web.pdf'
]);
const audit=[];
const todo=urls.slice();
fs.mkdirSync(cache,{recursive:true});
async function worker(){
  while(todo.length){
    const url=todo.shift(), target=new URL(url);
    assert(target.protocol==='https:' && (reviewedURLs.has(url)||/\.(edu|cleancatalog\.net|smartcatalogiq\.com|uw\.edu\.pl|ualberta\.ca|thebirchjournal\.com)$/.test(target.hostname))&&!target.username&&!target.password,url);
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
const ordered=audit.sort(([a],[b])=>a<b?-1:1);
const receipt=[['url','response','bytes','sha256','text_sha256'],...ordered];
fs.writeFileSync(join(cache,'recheck.tsv'),receipt.map(r=>r.join('\t')).join('\n')+'\n');
console.log('Retrieved',audit.filter(x=>x[3]).length,'of',urls.length);
