// Batch host-constrained searches. A hit remains a lead until separately read.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';

const file=path=>new URL('../'+path,import.meta.url);
const schools=()=>readFileSync(file('data/programs.tsv'),'utf8').trimEnd().split('\n').slice(1).map(l=>l.split('\t'));
export function plan(){
  const grouped=new Map(), result=[];
  for(const [year,id,school,city,state,domain,cip,field,first,second] of schools()){
    if(!domain) continue;
    const choices=grouped.get(domain)??new Map();
    choices.set(field,(choices.get(field)||0)+Number(first)+Number(second));
    grouped.set(domain,choices);
  }
  const groups=new Map();
  for(const [host,choices] of [...grouped].sort(([a],[b])=>a<b?-1:1)){
    let field=[...choices].sort(([a,x],[b,y])=>y-x||(a<b?-1:1))[0][0];
    field=({'Asian Studies/Civilization':'Asian Studies','European Studies/Civilization':'European Studies','Russian, Central European, East European and Eurasian Studies':'Russian and East European Studies'})[field]??field;
    if(!groups.has(field)) groups.set(field,[]);
    groups.get(field).push(host);
  }
  for(const [field,hosts] of groups){
    for(let i=0;i<hosts.length;i+=7) result.push({batch:'s'+String(result.length+1).padStart(3,'0'),q:field+' undergraduate course syllabus history literature philosophy required readings weekly schedule',domains:hosts.slice(i,i+7)});
  }
  // Language departments can host minors and concentrations without a named bachelor's code.
  for(const [field,domains] of [
    ['Ukrainian',['umich.edu','utexas.edu','illinois.edu','columbia.edu','indiana.edu','berkeley.edu','pitt.edu']],
    ['Polish',['pitt.edu','uic.edu','illinois.edu','umich.edu','indiana.edu','wisc.edu','buffalo.edu']],
    ['Lithuanian',['washington.edu','uic.edu','indiana.edu','utexas.edu']],
    ['Near Eastern',['cornell.edu','jhu.edu','princeton.edu','harvard.edu','yale.edu','ucla.edu','gwu.edu']]
  ])result.push({batch:'s'+String(result.length+1).padStart(3,'0'),q:field+' studies undergraduate syllabus assigned texts literature history readings',domains});
  return result;
}

export function parse(raw,{batch,q,domains}){
  const blocks=raw.split(/\n-{20,}\n/).filter(t=>t.includes('【turn'));
  const links=new Map();
  for(const block of blocks){
    const loc=block.match(/\((https?:\/\/[^\n]+)\)\s*\n【turn/);
    if(!loc) continue;
    let url;
    try {url=new URL(loc[1].split(' ; rewritten')[0]);}catch{continue;}
    if(url.username||url.password||url.protocol!=='https:') continue;
    const desc=(block.split('(http')[0]+' '+url.pathname).replace(/[-_+%0-9]+/g,' ').replace(/(?:latin|south|central|caribbean and latin) american/gi,'');
    if(/\b(?:american|whiteness|jewish|native american|first nations|indigenous) studies\b|\b(?:amst|judaic|jewishstudies|americanstudies)\b/i.test(desc)) continue;
    url.hash='';
    const domain=domains.find(h=>h===url.hostname||url.hostname.endsWith('.'+h));
    if(!domain) continue;
    const content=block.replaceAll(q,'');
    const notes=[/syllab|course outline/i.test(content)&&'syllabus',/reading|textbook|texts|books/i.test(content)&&'reading',/\bmajor\b/i.test(content)&&'major',/\.pdf$/i.test(url.pathname)&&'pdf'].filter(Boolean);
    if(notes.length) links.set(url.href,[batch,domain,notes.join('|'),url.href].join('\t'));
  }
  return {summary:[batch,q,domains.join('|'),blocks.length,links.size,blocks.length?'returned':raw?'no parsed results':'unavailable'].join('\t'),links:[...links.values()]};
}

export async function survey(get){
  const batches=['batch\tquery\tdomains\tresults\tleads\tstatus'],leads=['batch\tdomain\tsignals\turl'];
  for(const group of plan()){
    const r=parse(await get({system2_search_query:[{q:group.q,domains:group.domains}],n_results:16,n_tokens:3900},group.batch),group);
    batches.push(r.summary); leads.push(...r.links);
  }
  for(const [name,rows] of Object.entries({batches,leads})) writeFileSync(file('sources/'+name+'.tsv'),rows.join('\n')+'\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const cache=process.argv[2];
  if(!cache) for(const {batch,q,domains} of plan()) console.log([batch,q,domains.join('|')].join('\t'));
  else await survey((request,batch)=>readFileSync(join(cache,batch+'.txt'),'utf8'));
}
