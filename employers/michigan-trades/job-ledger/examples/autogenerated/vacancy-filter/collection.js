/* Adapt the ten-location search contract, preserving each observation outside its eight-field projection. */
const Collection = (() => {
  'use strict';
  const fields=['jobtitle','company','formattedLocation','date','source','snippet','url','formattedRelativeTime'];
  function basic(record) {
    return Object.fromEntries(fields.map(k=>[k,record[k]??'']));
  }
  function collect(cities,observations) {
    const selected=new Set(cities);
    if(selected.size>10) throw Error('Select up to ten locations.');
    const result=new Map();
    for (const city of selected) for (const obs of observations) {
      if (obs.formattedLocation!==city) continue;
      const key=obs.id||obs.url;
      if (!key) throw Error('Missing source identity');
      if (!result.has(key)) result.set(key,{...obs,observations:[]});
      const ad=result.get(key);
      if (ad.formattedLocation!==city || ad.company!==obs.company)
        throw Error('Conflicting identity for '+key);
      if (!ad.observations.some(o=>o.url===obs.url && o.date===obs.date)) ad.observations.push(obs);
    }
    return [...result.values()].sort((a,b)=>b.date.localeCompare(a.date));
  }
  function keyword(ad,query,title_only=false) {
    const {jobtitle,snippet}=basic(ad);
    const haystack=(jobtitle+(title_only?'':' '+snippet)).toLowerCase();
    return query.toLowerCase().trim().split(/\s+/).every(word=>haystack.includes(word));
  }
  // Only transport and provenance here. No new ad inherits rules from a matching title.
  function from_api(payload,url) {
    if (url.startsWith('https://boards-api.greenhouse.io/v1/boards/')) {
      if (!payload.content || !payload.title || !url.endsWith('/'+payload.id)) throw Error('Missing Greenhouse detail');
      return {source:'Greenhouse',jobtitle:payload.title,company:payload.company_name,
        formattedLocation:payload.location.name,url:payload.absolute_url,date:payload.first_published.slice(0,10),
        api:url,source_id:String(payload.id),qualification_text:payload.content,updated:payload.updated_at};
    }
    if (url.startsWith('https://api.smartrecruiters.com/v1/companies/')) {
      const text=payload.jobAd?.sections?.qualifications?.text;
      if (!text || !payload.name || !url.endsWith('/'+payload.id)) throw Error('Missing SmartRecruiters detail');
      return {source:'SmartRecruiters',jobtitle:payload.name,company:payload.company.name,
        formattedLocation:payload.location.city+', '+payload.location.region,url:payload.postingUrl,
        date:payload.releasedDate.slice(0,10),api:url,source_id:String(payload.id),qualification_text:text,updated:''};
    }
    throw Error('Unsupported feed');
  }
  function search(cities,observations) {
    const places=[...new Set(cities)], result=[];
    for (let i=0;i<places.length;i+=10)
      result.push(...collect(places.slice(i,i+10),observations));
    if (new Set(result.map(ad=>ad.id||ad.url)).size!==result.length) throw Error('Check cross-location identity');
    return result.sort((a,b)=>b.date.localeCompare(a.date));
  }
  return {basic,collect,search,keyword,from_api};
})();
if (typeof module !== 'undefined' && module.exports) module.exports=Collection;
