import {table,write,digest} from './io.mjs';
const queue=[...new Set(table("data/read").map(r=>r.url))].sort();
const results=[];
async function worker(){
  while(queue.length){
    const url=queue.shift();
    try{
      const response=await fetch(url,{redirect:'follow',signal:AbortSignal.timeout(35000)});
      if(!response.ok){results.push([url,response.status,response.url,'','']); continue}
      const body=Buffer.from(await response.arrayBuffer());
      const title=body.toString('utf8',0,200000).match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1].replace(/\s+/g,' ').trim()||response.headers.get('content-type')||'';
      results.push([url,response.status,response.url,digest(body),title.slice(0,150)]);
    }catch{results.push([url,'unavailable','','','']);}
  }
}
await Promise.all(Array.from({length:4},worker));
write('sources/open-links',['url','status','resolved','sha256','title'],results.sort(([a],[b])=>a<b?-1:1));
console.log(results.length,results.filter(r=>r[1]!==200).map(r=>r[0]));
