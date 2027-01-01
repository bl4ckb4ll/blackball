import {index,table,write} from './io.mjs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

// A course can serve more than one credential. Count the course only once
// when summarizing a school. IPEDS provides a campus key, never an approval.
export function coverage({readings,tasks,paths,institutions,programs,courses}){
  const titles=new Set(readings.map(r=>r.course));
  const work=new Set(tasks.map(t=>t.course));
  const schools=index(institutions,'school');
  const gaps=[];
  for(const p of paths){
    const ids=p.courses.split('|').filter(Boolean);
    if(ids.some(id=>titles.has(id)))continue;
    gaps.push({region:p.region,school:p.school,program:p.program,level:p.level,
      evidence:ids.some(id=>work.has(id))?'project only':'program only',
      courses:ids.join('|'),url:p.url});
  }
  const directory=[];
  for(const unitid of [...new Set(programs.map(p=>p.id))].sort()){
    const years=programs.filter(p=>p.id===unitid);
    const campus=years.find(p=>p.year==='2025')||years[0];
    const matches=paths.filter(p=>schools.get(p.school).unitid===unitid);
    const docs=courses.filter(c=>c.unitid===unitid);
    const first=years.filter(p=>p.year==='2025'&&p.first!=='');
    directory.push({unitid,school:campus.school,state:campus.state,domain:campus.domain,
      first_2025:first.length?String(first.reduce((n,p)=>n+Number(p.first),0)):'',
      programs:String(matches.length),courses_with_titles:String(docs.filter(c=>titles.has(c.id)).length),
      courses_with_tasks:String(docs.filter(c=>work.has(c.id)).length)});
  }
  return {gaps,directory};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const data=Object.fromEntries(['readings','tasks','paths','institutions','programs','courses'].map(k=>[k,table('data/'+k)]));
  for(const [name,rows] of Object.entries(coverage(data))){
    write('data/'+name,Object.keys(rows[0]),rows.map(r=>Object.values(r)));
  }
}
