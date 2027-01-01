// Adapted from the History directory importer, revision and source in README.md.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {basename, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';


const years = [2024, 2025];

const requiredHD = ['UNITID','INSTNM','STABBR','WEBADDR','CITY','SECTOR','CYACTIVE','ICLEVEL'];
const requiredC = ['UNITID','CIPCODE','MAJORNUM','AWLEVEL','XCTOTALT','CTOTALT'];

// The pinned CSVs use one physical line per record and occasional CSV quotes.
function fields(line) {
  if (!line.includes('"')) return line.split(',');
  const parts = [];
  let quoted = false, cell = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted && ch === '"' && line[i + 1] === '"') { cell += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if (ch === ',' && !quoted) { parts.push(cell); cell = ''; }
    else cell += ch;
  }
  assert.ok(!quoted, 'Incomplete CSV record');
  return parts.concat(cell);
}

function* records(text, required) {
  const lines = text.trim().split(/\r?\n/);
  const header = fields(lines[0]);
  const indexes = required.map(name => {
    const index = header.indexOf(name);
    assert.ok(index >= 0 && header.lastIndexOf(name) === index, 'Missing or repeated ' + name);
    return index;
  });
  for (let i = 1; i < lines.length; i++) {
    const cells = fields(lines[i]);
    assert.equal(cells.length, header.length, 'Column count at CSV line ' + (i + 1));
    yield indexes.map(index => cells[index].trim());
  }
}

function host(website) {
  if (!website) return '';
  const site = new URL(/^https?:\/\//i.test(website) ? website : 'https://' + website);
  return site.hostname.replace(/^www\./, '').toLowerCase();
}


function tsv(rows) {
  const columns = Object.keys(rows[0]);
  return [columns.join('\t'), ...rows.map(row => columns.map(k => {
    assert.ok(!/[\t\r\n]/.test(row[k]), k + ' contains a field break');
    return row[k];
  }).join('\t'))].join('\n') + '\n';
}

export function verify(bytes, length, hash, label) {
  assert.equal(bytes.length, Number(length), label + ' byte count changed');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, label + ' SHA-256 changed');
}

function manifest() {
  const file = new URL('../sources/ipeds-sources.tsv', import.meta.url);
  const [names,...lines] = readFileSync(file,'utf8').trimEnd().split(/\r?\n/);
  const header = names.split('\t');
  return lines.map(line => {
    const cells = line.split('\t');
    assert.equal(cells.length, header.length);
    const item = Object.fromEntries(header.map((name,i) => [name,cells[i]]));
    assert.match(item.url, /^https:\/\/nces\.ed\.gov\/ipeds\/complete-data-files\/(?:HD|C)\d{4}(?:_A)?(?:_Dict)?\.zip$/);
    assert.match(item.member, /^(hd|c)\d{4}(_a)?(_rv)?\.(csv|xlsx)$/);
    return item;
  });
}

async function acquire(cache, entries) {
  mkdirSync(cache, {recursive:true});
  for (const entry of entries) {
    const file = join(cache, basename(entry.url));
    if (existsSync(file)) {
      verify(readFileSync(file), entry.zip_bytes, entry.zip_sha256, file);
      continue;
    }
    const response = await fetch(entry.url, {redirect:'error', signal:AbortSignal.timeout(90000)});
    if (!response.ok) throw Error(entry.url + ' HTTP ' + response.status);
    const bytes = Buffer.from(await response.arrayBuffer());
    verify(bytes, entry.zip_bytes, entry.zip_sha256, file);
    writeFileSync(file, bytes, {flag:'wx'});
  }
}

function member(cache, entry) {
  const file = join(cache, basename(entry.url));
  verify(readFileSync(file), entry.zip_bytes, entry.zip_sha256, file);
  // C2024_A.zip also contains the unrevised file. Never concatenate them.
  const bytes = execFileSync('unzip', ['-p', resolve(file), entry.member], {maxBuffer:64*1024*1024});
  verify(bytes, entry.member_bytes, entry.member_sha256, entry.member);
  return bytes;
}



export function area(directory, completions,year,names) {
  const schools=new Map(), pairs=new Map();
  for (const [id,school,state,website,city] of records(directory,requiredHD)) {
    assert.match(id,/^\d{6}$/);
    assert(!schools.has(id));
    schools.set(id,{id,school,city,state,domain:host(website)});
  }
  for(const [id,cip,major,level,flag,count] of records(completions,requiredC)){
    if(level!=='5'||!names.has(cip)) continue;
    assert(schools.has(id)&&names.has(cip),id+' '+cip);
    assert.match(major,/^[12]$/);
    assert.match(count,/^\d+$/);
    assert.equal(flag,'R',id+' '+cip);
    const key=id+'-'+cip, field=major==='1'?'first':'second';
    const pair=pairs.get(key)??{year,...schools.get(id),cip,field:names.get(cip),first:'',second:''};
    assert.equal(pair[field],'','duplicate major');
    pair[field]=count;
    pairs.set(key,pair);
  }
  return [...pairs.values()];
}
async function main([mode,cache]){
  assert(cache && ['fetch','rebuild','check'].includes(mode));
  const entries=manifest();
  if(mode==='fetch') return acquire(cache,entries);
  const names=new Map(readFileSync(new URL('../sources/codes.tsv', import.meta.url),'utf8').trim().split('\n').slice(1).map(l=>l.split('\t')));
  assert.equal(names.size,32);
  const result=years.flatMap(year=>{
    const sources=entries.filter(r=>+r.year===year);
    const data=Object.fromEntries(sources.map(r=>[r.role,member(cache,r)]));
    assert.equal(Object.keys(data).length,4);
    return area(data.directory.toString('utf8'),data.completions.toString('utf8'),year,names);
  });
  const file=new URL('../data/programs.tsv',import.meta.url);
  if(mode==='rebuild') writeFileSync(file,tsv(result));
  else assert(readFileSync(file,'utf8')===tsv(result));
  const unique=xs=>new Set(xs).size;
  for(const year of [...years,'either']){
    const r=result.filter(x=>year==='either'||x.year===year);
    const report=rows=>unique(rows.map(x=>x.id));
    const primary=report(r.filter(x=>+x.first)), positive=report(r.filter(x=>+x.first||+x.second));
    console.log(year,{schools:report(r),primary,secondOnly:positive-primary,zero:report(r)-positive,schoolCodes:unique(r.map(x=>x.id+x.cip)),codes:unique(r.map(x=>x.cip))});
  }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
