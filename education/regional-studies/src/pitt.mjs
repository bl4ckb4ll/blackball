// Check the Pitt Slavic host in three earlier Common Crawl snapshots.
// Use binary search on small ranges instead of downloading several full indexes.
import {table,write,digest} from './io.mjs';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const [mode,root]=process.argv.slice(2);
assert(['fetch','offline'].includes(mode)&&root);
mkdirSync(root,{recursive:true});
const prefix='edu,pitt,slavic)';
const targets=table('data/courses').filter(c=>c.code.startsWith('POLISH ')).map(c=>c.source);
const status=[],results=[];
async function examine([snapshot,size]){
  const base='https://data.commoncrawl.org/cc-index/collections/CC-MAIN-'+snapshot+'/indexes/';
  async function range(name,start,len){
    assert(/^(cluster.idx|cdx-\d+\.gz)$/.test(name));
    const path=join(root,[snapshot,name,start,len].join('-'));
    if(!existsSync(path)&&mode==='fetch'){
      const end=start+len-1;
      const r=await fetch(base+name,{headers:{Range:'bytes='+start+'-'+end},redirect:'error',signal:AbortSignal.timeout(45000)});
      assert(r.status===206&&r.headers.get('content-range')?.startsWith('bytes '+start+'-'+end+'/'),'wrong range or HTTP '+r.status);
      const buf=Buffer.from(await r.arrayBuffer());
      assert.equal(buf.length,len);writeFileSync(path,buf,{flag:'wx'});
    }
    const buf=readFileSync(path);assert.equal(buf.length,len);return buf;
  }
  let lo=0,hi=size,window;
  while(!window){
    const mid=Math.floor((lo+hi)/2),start=mid-65536;
    const chunk=await range('cluster.idx',start,131072);
    const lines=chunk.toString().split('\n').slice(1,-1).map(s=>s.split('\t'));
    if(lines[0][0]>prefix)hi=mid;
    else if(lines.at(-1)[0]<prefix)lo=mid;
    else {
      const i=lines.findIndex(l=>l[0]>=prefix);
      let j=i;while(j<lines.length&&lines[j][0].startsWith(prefix))j++;
      assert(i>0&&j<lines.length);window=lines.slice(i-1,j);
    }
    assert(hi>lo+1);
  }
  for(const [key,name,at,bytes] of window){
    const body=await range(name,Number(at),Number(bytes));
    const rows=gunzipSync(body,{maxOutputLength:20000000}).toString().split('\n').filter(l=>l.startsWith(prefix));
    let n=0;
    for(const line of rows){
      const r=JSON.parse(line.slice(line.indexOf('{')));
      if(!targets.some(t=>new URL(t).pathname.toLowerCase()===new URL(r.url).pathname.toLowerCase()))continue;
      n++;results.push([snapshot,r.url,r.status,r.filename,r.offset,r.length]);
    }
    status.push([snapshot,name,at,bytes,digest(body),rows.length,n]);
  }
}
await Promise.all([['2019-51',126789416],['2021-49',139247708],['2024-51',128365187]].map(examine));
write('sources/pitt-blocks',['snapshot','file','offset','length','sha256','host_captures','course_matches'],status.sort());
write('sources/pitt-matches',['snapshot','url','http','file','offset','length'],results.sort());
console.log(status,results.length);
