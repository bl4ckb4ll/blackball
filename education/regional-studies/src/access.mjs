// Check the data/ tables against the pinned reading-room sources, SMS catalog
// and AZ program. Network access only in "fetch" mode for Archive.org.
import {table,index,digest,parse,read} from './io.mjs';
import {readFileSync,writeFileSync,mkdirSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const [mode,history,cache,reader,binary,grease]=process.argv.slice(2);
assert(['offline','fetch','catalog'].includes(mode)&&history&&cache&&reader&&binary&&grease);
function pin(path,hash){
  assert.equal(digest(readFileSync(path)),hash,path);
  return path;
}
const src=name=>resolve(history,'reading-room/source/history',name);
const data=resolve(history,'reading-room/web/data');
pin(binary,'bc0a70024f68fa51d9c6d39716cf2b1e5d77c0cded8fe5694e2eca337d3b65a7');
pin(reader,'61404acefe61de8c3483df0c7ad69141b7219444f66b9fd610b61d1a4d7d1363');
pin(src('abe-links.grease'),'be39385adc6bb23aa057818a70f0166a071883fbfd0de457d58986f8d176732b');
pin(src('review-phone.mjs'),'840b32ae1cb1e2fc98098c000b05058264717e4b840f881960a37ba8c377ec71');
pin(src('discover-archive.mjs'),'8f13127a7a4ade721cd015d98dfe38b9d00d9ce77a68942f28c2216924e6ed8a');
pin(src('discover-archive-title.mjs'),'6793517a55991cd417c5f8e7ce613f1d16fa63edb65762e5c0406b76e4b16c55');
const books=table('data/readings');
const work=mkdtempSync(join(tmpdir(),'area-access-'));
try{
  const input=join(work,'readings.tsv'),output=join(work,'abe.tsv');
  writeFileSync(input,read('data/readings.tsv'));
  execFileSync(grease,[src('abe-links.grease'),input,output,resolve(binary)]);
  assert(readFileSync(output,'utf8')===read('data/abe.tsv'),'AbeBooks output changed');
  const candidates=parse(execFileSync(process.execPath,[src('review-phone.mjs'),input,reader,data],{encoding:'utf8'}));
  const catalog=JSON.parse(readFileSync(reader,'utf8'));
  for(const p of table('data/phone')){
    assert(candidates.some(c=>c.id===p.reading&&c.reader===p.command));
    const entry=catalog[+p.key-1];
    assert.equal(entry.id,p.command);assert.equal(entry.source_page,p.source);
  }
  console.log('Verified affiliate targets and reviewed phone commands.');
}finally{rmSync(work,{recursive:true,force:true})}
if(mode!=='catalog'){
  const {findCopies}=await import(pathToFileURL(src('discover-archive-title.mjs')));
  const {lookup}=await import(pathToFileURL(src('discover-archive.mjs')));
  async function get(url){
    const dir=join(cache,url.includes('isbn%3A')?'isbn':'ia');
    const path=join(dir,digest(url)+'.json');
    if(mode==='fetch'&&!existsSync(path)){
      mkdirSync(dir,{recursive:true});
      const resp=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(60000)});
      if(!resp.ok)throw Error('Catalogue request failed '+resp.status);
      writeFileSync(path,Buffer.from(await resp.arrayBuffer()),{flag:'wx'});
    }
    return readFileSync(path);
  }
  const byId=index(books);
  const matched=[];
  // Query order is fixed by the current reading table.
  matched.push(...(await findCopies(books,get)).filter(x=>x.identifier));
  const isbnReceipts=new Set();
  const results=await lookup(books,async url=>{
    const bytes=await get(url),response=JSON.parse(bytes);
    const receipt=digest(url)+'/'+digest(bytes);
    for(const item of response.response.docs)isbnReceipts.add(item.identifier+'/'+receipt);
    return response;
  });
  for(const row of table('data/archive')){
    const b=byId.get(row.reading);
    if(b.isbn){
      const hit=results.find(r=>r.reading===b.id&&r.identifier===row.identifier);
      assert(hit&&isbnReceipts.has(row.identifier+'/'+row.query+'/'+row.batch_hash),b.id);
      assert.equal(row.access,hit.restricted?'Access restricted':'Access unverified');
    }else{
      assert(matched.some(r=>r.reading===b.id&&r.identifier===row.identifier&&r.access===row.access&&r.query===row.query&&r.batch_hash===row.batch_hash),row.reading);
    }
  }
  console.log('Verified catalog matches against response hashes.');
}
