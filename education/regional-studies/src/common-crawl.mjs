// Search a Common Crawl collection's public, sorted CDX index for known sources.
// Produce index receipts and capture coordinates. No page contents enter this repository.
import {table,write,digest} from './io.mjs';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const [mode,root]=process.argv.slice(2);
assert(['fetch','offline'].includes(mode)&&root);
const collection='CC-MAIN-2025-51';
const base='https://data.commoncrawl.org/cc-index/collections/'+collection+'/indexes/';
const clusterHash='543e9cf521c1f2a1b1aaefe21b723279ba19da5802acf973465c00690ebf78b7';
mkdirSync(root,{recursive:true});
async function download(name,range){
  const headers=range?{range:'bytes='+range.start+'-'+range.end}:{};
  const response=await fetch(base+name,{headers,redirect:'error',signal:AbortSignal.timeout(90000)});
  if(response.status!==(range?206:200))throw Error('HTTP '+response.status);
  if(range)assert(response.headers.get('content-range')?.startsWith('bytes '+range.start+'-'+range.end+'/'),'incorrect range');
  const data=Buffer.from(await response.arrayBuffer());
  if(range)assert.equal(data.length,range.end-range.start+1);
  return data;
}
const idx=join(root,'cluster.idx');
if(mode==='fetch'&&!existsSync(idx)){
  const bytes=await download('cluster.idx');
  assert.equal(digest(bytes),clusterHash);writeFileSync(idx,bytes,{flag:'wx'});
}
const bytes=readFileSync(idx);assert.equal(digest(bytes),clusterHash);
// Route by reversed hostname and path. This is deliberately narrower than a
// full SURT canonicalizer. Compare original URL strings separately after lookup.
function key(url){
  const u=new URL(url);
  return u.hostname.replace(/^www\d*\./,'').split('.').reverse().join(',')+')'+(u.pathname.replace(/\/$/,'')||'/').toLowerCase();
}
const wanted=table('sources/documents').map(r=>({url:r.url,key:key(r.url)})).sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
const work=new Map();
let pos=0,last;
function add(bound){
  while(pos<wanted.length&&wanted[pos].key<bound){
    const entry=wanted[pos++];assert(last);
    if(!work.has(last.id))work.set(last.id,{...last,targets:[]});
    work.get(last.id).targets.push(entry);
  }
}
for(const line of bytes.toString('utf8').trimEnd().split('\n')){
  const [start,name,at,size,id]=line.split('\t');
  add(start.split(' ')[0]);
  last={name,at:+at,size:+size,id};
  if(pos===wanted.length)break;
}
add('\uffff');
const queue=[...work.values()], receipts=[], captures=[];
async function lookup(){
  while(queue.length){
    const {name,at,size,id,targets}=queue.shift();
    assert(/^cdx-\d{5}\.gz$/.test(name)&&/^\d+$/.test(id)&&size>0&&size<5000000);
    const path=join(root,id+'.gz');
    let records=[],status='checked',hash='';
    try{
      if(mode==='fetch'&&!existsSync(path)){
        const block=await download(name,{start:at,end:at+size-1});
        writeFileSync(path,block,{flag:'wx'});
      }
      const block=readFileSync(path);assert.equal(block.length,size);
      hash=digest(block);
      const lines=gunzipSync(block,{maxOutputLength:20000000}).toString().trimEnd().split('\n');
      records=lines.map(line=>{
        const m=line.match(/^\S+ (\d{14}) (\{.+\})$/);assert(m);
        return {timestamp:m[1],record:JSON.parse(m[2])};
      });
    }catch(e){
      if(mode==='offline')throw e;
      status='unavailable';console.error(name,id,e.message);
    }
    for(const item of targets){
      const rows=records.filter(({record})=>record.url===item.url);
      for(const {timestamp,record:r} of rows){
        captures.push([item.url,timestamp,r.status||'',r.mime||'',r.digest||'',r.filename||'',r.offset||'',r.length||'']);
      }
      receipts.push([item.url,collection,name,id,at,size,hash,status,rows.length]);
    }
  }
}
await Promise.all(Array.from({length:4},lookup));
const order=(a,b)=>a.join('\t')<b.join('\t')?-1:1;
assert.equal(receipts.length,wanted.length);
write('sources/crawl-index',['url','collection','file','block','offset','length','sha256','status','matches'],receipts.sort(order));
write('sources/captures',['url','timestamp','http','mime','digest','file','offset','length'],captures.sort(order));
console.log({lookups:receipts.length,blocks:work.size,unavailable:receipts.filter(r=>r[7]!=='checked').length,urls:new Set(captures.map(r=>r[0])).size,captures:captures.length});
