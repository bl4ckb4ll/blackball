import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
export const digest=data=>createHash('sha256').update(data).digest('hex');
export const pathTo=p=>new URL('../'+p,import.meta.url);
export const read=p=>fs.readFileSync(pathTo(p),'utf8');
export function parse(s){
  const [header,...lines]=s.replace(/\r?\n$/,'').split(/\r?\n/),keys=header.split('\t');
  assert.equal(new Set(keys).size,keys.length);
  return lines.map(line=>{
    const cells=line.split('\t');
    assert.equal(cells.length,keys.length,line);
    return Object.fromEntries(cells.map((c,i)=>[keys[i],c]));
  });
}
export const table=name=>parse(read(name+'.tsv'));
export function write(name,header,rows){
  for(const r of rows){
    assert.equal(r.length,header.length);
    for(const v of r) assert(!/[\t\r\n]/.test(v)&&v!=null);
  }
  fs.writeFileSync(pathTo(name+'.tsv'),[header,...rows].map(r=>r.join('\t')).join('\n')+'\n');
}
export function index(rows,key='id'){
  const m=new Map(rows.map(r=>[r[key],r]));
  assert(!m.has(undefined)&&!m.has('')&&m.size===rows.length);
  return m;
}
