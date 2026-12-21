// Find course pages in the public Common Crawl index, before knowing their URLs.
// Run common-crawl.mjs with the same cache first to verify the pinned index.
import {readFileSync,existsSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {digest,write} from './io.mjs';
const [mode,root]=process.argv.slice(2);
assert(['fetch','offline'].includes(mode)&&root);
const cc='CC-MAIN-2025-51',base='https://data.commoncrawl.org/';
const heads=['edu,washington,slavic)','edu,washington,scandinavian)','edu,washington,asian)','edu,rutgers,mideast)'];
const bytes=readFileSync(join(root,'cluster.idx'));
assert.equal(digest(bytes),'543e9cf521c1f2a1b1aaefe21b723279ba19da5802acf973465c00690ebf78b7');
const blocks=[];
let prev;
for(const line of bytes.toString().trimEnd().split('\n')){
  const [start,file,off,len,id]=line.split('\t');
  if(prev&&heads.some(h=>prev.start<h+'\uffff'&&start>h))blocks.push(prev);
  prev={start,file,off:+off,len:+len,id};
  if(start>'edu,washington,slavic)\uffff')break;
}
async function cached(path,file,at,len){
  assert(Number.isSafeInteger(at)&&at>=0&&Number.isSafeInteger(len)&&len>0&&len<=5000000);
  if(mode==='fetch'&&!existsSync(path)){
    const end=at+len-1;
    const res=await fetch(base+file,{headers:{Range:'bytes='+at+'-'+end},redirect:'error',signal:AbortSignal.timeout(45000)});
    assert(res.status===206&&res.headers.get('content-range')?.startsWith('bytes '+at+'-'+end+'/'),'range returned HTTP '+res.status);
    const buf=Buffer.from(await res.arrayBuffer());assert.equal(buf.length,len);
    writeFileSync(path,buf,{flag:'wx'});
  }
  const buf=readFileSync(path);assert.equal(buf.length,len);
  return buf;
}
const directory=[],wanted=new Map();
for(const b of blocks){
  assert(/^cdx-\d{5}\.gz$/.test(b.file)&&/^\d+$/.test(b.id));
  const buf=await cached(join(root,b.id+'.gz'),'cc-index/collections/'+cc+'/indexes/'+b.file,b.off,b.len);
  directory.push([b.file,b.off,b.len,b.id,digest(buf)]);
  for(const l of gunzipSync(buf,{maxOutputLength:20000000}).toString().trimEnd().split('\n')){
    if(!heads.some(h=>l.startsWith(h)))continue;
    const [surt,ts]=l.split(' ',2);
    if(!/\/courses\/\d{4}\/[a-z]+\/(?:polsh|ukr|bcms|finn|esto|lith|latv|viet|indo|romn|slvn|scand)\/[1-4]\d\d\/[a-z]+$/.test(surt)&&
       !/\/syllabi-synopses\/syllabi-synopses\/\d+-\d{3}-/.test(surt))continue;
    if(surt.endsWith('-in-america'))continue;
    const r=JSON.parse(l.slice(l.indexOf('{')));
    if(r.status!=='200'||r.mime!=='text/html'||!r.url.startsWith('https://'))continue;
    if(!wanted.has(surt)||wanted.get(surt).ts<ts)wanted.set(surt,{...r,ts,block:b.id});
  }
}
write('sources/department-blocks',['file','offset','length','block','sha256'],directory);
function plain(html){
  return html.replace(/<(script|style|header|footer|nav)\b[^>]*>.*?<\/\1>/gis,' ')
    .replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
}
const folder=join(root,'catalog');mkdirSync(folder,{recursive:true});
const queue=[...wanted.values()],rows=[];
async function review(){
  while(queue.length){
    const r=queue.shift();
    assert(/^crawl-data\/CC-MAIN-2025-51\/segments\/[\d.]+\/warc\/CC-MAIN-[\d-]+\.warc\.gz$/.test(r.filename));
    const id=digest(r.url),path=join(folder,id);
    const raw=await cached(path+'.gz',r.filename,+r.offset,+r.length);
    const data=gunzipSync(raw,{maxOutputLength:16000000});
    const first=data.indexOf('\r\n\r\n');
    const header=data.subarray(0,first).toString().split('\r\n');
    assert(header.includes('WARC-Target-URI: '+r.url)&&header.includes('WARC-Payload-Digest: sha1:'+r.digest));
    const html=data.subarray(data.indexOf('\r\n\r\n',first+4)+4,-4).toString();
    const page=plain(html),title=plain(html.match(/<title[^>]*>(.*?)<\/title>/is)?.[1]||'');
    const signals=[/\bisbn/i.test(page)&&'isbn',/textbook|course materials|required (books|texts)/i.test(page)&&'books',/readings|course schedule|week [1-9]/i.test(page)&&'schedule'].filter(Boolean).join('|');
    writeFileSync(path+'.txt',page);
    rows.push([r.url,r.ts,title,signals,r.block,r.filename,r.offset,r.length,r.digest,digest(raw)]);
  }
}
await Promise.all(Array.from({length:5},review));
write('sources/department-pages',['url','timestamp','title','signals','block','file','offset','length','digest','sha256'],rows.sort());
console.log({blocks:blocks.length,pages:rows.length,flagged:rows.filter(r=>r[3]).length});
