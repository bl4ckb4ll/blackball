// Verify individual WARC captures against the CDX coordinates. Keep full bodies outside the project.
import {table,write,digest} from './io.mjs';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const [mode,root]=process.argv.slice(2);
assert(['fetch','offline'].includes(mode)&&root);
mkdirSync(root,{recursive:true});
const rows=[],queue=table('sources/captures').filter(r=>r.http==='200');
async function worker(){
  while(queue.length){
    const r=queue.shift();
    assert(/^crawl-data\/CC-MAIN-2025-51\/segments\/[\d.]+\/warc\/CC-MAIN-[\d-]+\.warc\.gz$/.test(r.file));
    const at=Number(r.offset),len=Number(r.length),end=at+len-1;
    assert(Number.isSafeInteger(at)&&at>=0&&Number.isSafeInteger(len)&&len>0&&len<5000000);
    const dst=join(root,digest(r.file+' '+at)+'.gz');
    if(!existsSync(dst)&&mode==='fetch'){
      const resp=await fetch('https://data.commoncrawl.org/'+r.file,{headers:{Range:'bytes='+at+'-'+end},redirect:'error',signal:AbortSignal.timeout(45000)});
      assert(resp.status===206&&resp.headers.get('content-range')?.startsWith('bytes '+at+'-'+end+'/'),'WARC HTTP '+resp.status);
      const raw=Buffer.from(await resp.arrayBuffer());
      assert.equal(raw.length,len);writeFileSync(dst,raw,{flag:'wx'});
    }
    const bytes=readFileSync(dst);
    assert.equal(bytes.length,len);
    const rec=gunzipSync(bytes,{maxOutputLength:16000000});
    const start=rec.indexOf('\r\n\r\n');
    const headers=rec.subarray(0,start).toString().split('\r\n');
    assert(headers.includes('WARC-Target-URI: '+r.url));
    assert(headers.includes('WARC-Payload-Digest: sha1:'+r.digest));
    const payload=rec.subarray(rec.indexOf('\r\n\r\n',start+4)+4,-4);
    const title=payload.toString().match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1].replace(/\s+/g,' ').trim()||'';
    rows.push([r.url,r.timestamp,digest(bytes),digest(payload),title.slice(0,180)]);
  }
}
await Promise.all(Array.from({length:3},worker));
write('sources/record-checks',['url','timestamp','record_sha256','payload_sha256','title'],rows.sort());
console.log('Checked',rows.length,'archived pages.');
