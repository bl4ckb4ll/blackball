(() => {
'use strict';
const $=id=>document.getElementById(id);
const escape_html=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const h=escape_html;
const paths={
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M16 16l6 6',
  pin:'M20 10Q20 15 12 22Q4 15 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  down:'M5 9l7 7 7-7',edit:'M4 16L16 4l4 4L8 20l-5 1z M13 7l4 4',close:'M6 6l12 12M18 6L6 18',
  met:'M5 12l5 5 9-10',unmet:'M6 12h12',ask:'M9 8a3.3 3.3 0 1 1 5 3q-2 1-2 3 M12 17h.01',
  info:'M12 11v5 M12 7h.01',all:'M4 6h16M4 12h16M4 18h16',
  history:'M4 11a8 8 0 1 1 2 7M4 5v6h6M12 7v5l3 2',
  link:'M7 17L18 6M8 6h10v10'
};
function icon(name,size=17) {
  const circle=['info','met','unmet','ask'].includes(name)?'<circle cx="12" cy="12" r="10"/>':'';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${circle}<path d="${paths[name]}"/></svg>`;
}
for(const el of document.querySelectorAll('[data-icon]'))el.outerHTML=icon(el.dataset.icon,el.dataset.icon==='down'?15:18);
const {facts,changes}=Applicants;
const observations=vacancies(evidence);
const cities=[...new Set(observations.map(j=>j.formattedLocation))].sort();
const all_ads=Collection.search(cities,observations);
let selected=[...cities],profile=Applicants.sample(),change_index=0,filter='all',expanded=new Set(),draft;
const states={all:'Keyword hits',met:'Meets',ask:'Clarify',unmet:'Unmet'};
const rank={met:1,ask:2,unmet:3};
const delta_text=r=>r.differences.map(d=>d.count!==undefined?
    d.label+' ('+d.previous_count+' → '+d.count+' months)':
    d.label+' ('+states[d.from]+' → '+states[d.to]+')').join(' · ');
const pretty=s=>new Date(s+'-01T12:00:00Z').toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'});
function link(url,text) {
  return `<a href="${h(url)}" target="_blank" rel="noreferrer noopener">${h(text)} ${icon('link',13)}</a>`;
}
function period_item(p) {
  const total=Eligibility.month_number(p.end)-Eligibility.month_number(p.start)+1;
  return `<li><div class="flex between"><b>${h(p.label)}</b><span>${total} mo</span></div><small>${pretty(p.start)} – ${pretty(p.end)}</small></li>`;
}
function history_card() {
  const months=Eligibility.months_in(profile,'weld').count;
  const cert=profile.answers.cert==='met'?'Certificate held':profile.answers.cert==='unmet'?'No certificate':'Certificate unknown';
  $('history').innerHTML=`<div class="flex between"><span class="eyebrow">${profile.sample?(profile.edited?'Edited example':'Example applicant'):'Custom record'}</span>
    <button class="link" id="switch">${profile.sample?'Start blank':'Load example'}</button></div>
    <h2>${months} mo welding</h2><p class="small">${cert} · ${profile.complete?'Full history':'Partial history'}</p>
    <ol class="timeline">${profile.periods.map(period_item).join('')}</ol>
    <button class="alt" id="edit">${icon('edit',15)} Edit work history &amp; skills</button>`;
  $('edit').onclick=()=>edit_profile();
  $('switch').onclick=()=>edit_profile(null,profile.sample?Applicants.blank():Applicants.sample());
}
function choice_label(i) {
  const c=changes[i];
  return c.kind==='work'?'+'+c.months+' mo '+(i===1?'dishwashing':'production welding'):c.name;
}
function choices() {
  $('choices').innerHTML=changes.map((c,i)=>`<button data-change="${i}" class="choice" aria-pressed="${change_index===i}">${h(choice_label(i))}</button>`).join('');
  $('duration').hidden=changes[change_index].kind!=='work';
  if(!$('duration').hidden)$('months').value=changes[change_index].months;
}
function why(finding) {
  const f=finding, parents={all:'Both required',any:'Either route',conflict:'Compare wording'};
  const sub=f.children?`<div class="subrules">${f.children.map(why).join('')}</div>`:'';
  const records=f.witnesses?.map(row=>`<p class="small">${h(row.label)} · ${h(row.start)} – ${h(row.end)} ${h(row.note)}</p>`).join('')||'';
  const edit=f.key?`<button class="mini" data-fact="${f.key}">Review answer</button>`:
    f.kind==='time'?'<button class="mini" data-fact="">Review work periods</button>':'';
  return `<div class="rule ${f.state}"><div class="label"><span class="state">${icon(f.state,16)}</span><div class="rulebody">
    ${sub?`<div class="groupmark">${parents[f.kind]}</div>`:''}<b>${h(f.label)}</b>
    ${f.detail || f.question?`<p class="small">${h(f.detail||f.question)}</p>`:''}${records}${edit}
    </div><span class="state flag">${states[f.state]}</span></div>${sub}</div>`;
}
const regional='https://github.com/bl4ckb4ll/blackball/blob/bd2db40a4fb2a3b2f0483b76909991579425b174/employers/industrial/washtenaw-fabrication-and-welding.md';
function detail(r) {
  const a=r.ad;
  const sources=a.observations.map(o=>link(o.url,o.source+(o.date?' · '+o.date:'')));
  if (a.record||a.id==='dexter') sources.push(link(regional,'Blackball · Nov 27'));
  if (a.api) sources.push(link(a.api,'API record'));
  return `<section class="detail" id="detail-${a.id}"><div class="sourcequote"><span class="small">${h(a.section)}</span>
    <p>“${h(a.anchor)}”</p>
    <span class="small">${h(a.entry)} · ${h(a.short?a.jobtitle:a.company)}</span></div>
    ${r.differences.length?'<div class="delta"><b>What changed</b><br>'+h(delta_text(r))+'</div>':''}
    <div class="details-title"><h3>Advertised requirements</h3><button class="link" data-tailor="${a.id}">Edit for this ad ${icon('edit',14)}</button></div>
    <div class="rulebox">${r.findings.map(why).join('')}</div>
    <p class="notes">${h(a.note)}</p>
    <div class="links">${sources.join('')}</div></section>`;
}
function job(r) {
  const a=r.ad, open=expanded.has(a.id);
  return `<article class="job ${open?'active':''} ${r.opened?'new':''}" id="ad-${a.id}">
    <button class="summary" data-ad="${a.id}" aria-expanded="${open}">
      <span class="rowleft">${r.changed?`<span class="change">${states[r.before.state]} → ${states[r.state]} · ${h(choice_label(change_index))}</span>`:''}
        <span class="jobname">${h(a.short||a.jobtitle)}</span>
        <span class="company">${h(a.company)} · ${h(a.formattedLocation)}</span>
        <span class="reason">${h(r.opened?delta_text(r):r.reason)}</span>
      </span>
      <span class="rowright"><span class="badge ${r.state}">${icon(r.state,14)}${states[r.state]}</span>
        <span class="pay">${h(a.pay)}</span><span class="date">${h(a.status==='Historical'?'Historical · 2020':a.status)}</span></span>
      <span class="caret">${icon('down')}</span>
    </button>${open?detail(r):''}</article>`;
}
function match_counts(results) {
  return Object.fromEntries(Object.keys(states).map(state=>[state,results.filter(r=>state==='all'||r.state===state).length]));
}
function refresh() {
  const change=changes[change_index], q=$('query').value, titles=$('title_only').checked;
  const in_scope=Collection.search(selected,observations).filter(a=>!$('hide_old').checked||!['Closed','Expired','Historical'].includes(a.status));
  const results=Eligibility.compare(in_scope,profile,facts,change);
  const matches=results.filter(r=>Collection.keyword(r.ad,q,titles));
  const counts=match_counts(matches);
  const missed=results.filter(r=>r.state==='met'&&!matches.includes(r));
  $('area').textContent=selected.length===cities.length?'All locations':selected.length===1?selected[0]:selected.length+' locations';
  $('counts').innerHTML=Object.entries(states).map(([key,name])=>`<button data-filter="${key}" class="count ${key}" aria-pressed="${key===filter}"><span class="tinyline">${icon(key,16)}${name}</span><b>${counts[key]}</b></button>`).join('');
  const opened=matches.filter(r=>r.opened),changed=matches.filter(r=>r.changed),revised=matches.filter(r=>r.differences.length);
  const show=matches.filter(r=>filter==='all'||r.state===filter);
  const sort=$('sort').value;
  show.sort((a,b)=>sort==='recent'?b.ad.date.localeCompare(a.ad.date):sort==='place'?a.ad.formattedLocation.localeCompare(b.ad.formattedLocation):
    b.opened-a.opened||b.changed-a.changed||rank[a.state]-rank[b.state]||Number(a.ad.status==='Historical')-Number(b.ad.status==='Historical'));
  $('version').textContent=show.length+' '+(show.length===1?'ad':'ads')+' · '+(change_index?'What-if record':'Current record');
  $('list').innerHTML=show.length?show.map(job).join(''):`<div class="empty"><p>${matches.length?'No ads in this result group.':'No keyword hits in these locations.'}</p><button class="link" id="reset">Show all ads</button></div>`;
  if ($('reset'))$('reset').onclick=()=>{selected=[...cities];$('query').value='';$('hide_old').checked=false;filter='all';refresh();};
  $('outcome').innerHTML=change_index?`<b>${changed.length?opened.length+' newly met · '+changed.length+' changed':matches.length?'No ad changed group':'No hits to compare'}</b>
     <p class="small">${h(change.title)}. ${match_counts(matches.map(r=>r.before)).met} → ${counts.met} meet the checked requirements in these keyword hits.</p>
     <p class="small">${revised.length?'Individual requirements changed in '+revised.length+' '+(revised.length===1?'ad.':'ads.'):''} Ads and other facts held fixed.</p>`:'';
  $('missed').innerHTML=missed.length?`<b>Outside this search</b><br>${missed.map(r=>h(r.ad.short||r.ad.jobtitle)).join(' · ')}
    <button class="link" id="see_more">Show all ads I meet ${icon('link',14)}</button>`:'';
  if ($('see_more'))$('see_more').onclick=()=>{$('query').value='';filter='met';refresh();};
}
function dialog_top(title) {
  return `<div class="top flex between"><h2 ${title.includes('record')?'id="edit_title"':''}>${title}</h2><button aria-label="Close" data-close>${icon('close')}</button></div>`;
}
function location_modal() {
  const modal=$('locations');
  modal.innerHTML=dialog_top('Locations')+`<div class="inside"><div class="flex group">
    <button class="link" data-area="all">All</button><button class="link" data-area="mi">Michigan</button>
    <button class="link" data-area="none">Clear</button></div>
    ${cities.map((city,i)=>`<label><input type="checkbox" value="${i}" ${selected.includes(city)?'checked':''}>${h(city)}</label>`).join('')}</div>
    <div class="bottom flex between"><span class="small">The campus for Macomb is unspecified.</span><button id="apply_places" class="primary">Apply</button></div>`;
  const boxes=Array.from(modal.querySelectorAll('input'));
  const valid=()=>{$('apply_places').disabled=!boxes.some(b=>b.checked);};
  modal.onchange=valid;
  for (const button of modal.querySelectorAll('[data-area]'))button.onclick=()=>{
    boxes.forEach(b=>b.checked=button.dataset.area==='all'||(button.dataset.area==='mi'&&cities[b.value].endsWith(', MI'))); valid();
  };
  $('apply_places').onclick=()=>{selected=boxes.filter(b=>b.checked).map(b=>cities[b.value]);filter='all';refresh();modal.close();};
  modal.showModal();
}
function draw_periods() {
  $('periods').innerHTML=draft.periods.map((p,i)=>`<div class="period" data-idx="${i}">
    <div class="flex between"><b>Work period ${i+1}</b><button class="remove" data-delete="${i}">Remove</button></div>
    <input type="text" aria-label="Work performed" class="full" data-prop="label" maxlength="80" value="${h(p.label)}" placeholder="Work performed">
    <div class="dates">${['start','end'].map(k=>`<label>${k==='start'?'First full month':'Last full month'}<input type="month" class="full" data-prop="${k}" min="1900-01" max="${draft.through}" value="${h(p[k])}" placeholder="YYYY-MM"></label>`).join('')}</div>
    <div class="tags">${Object.entries(Eligibility.activities).map(([k,name])=>`<label class="check"><input type="checkbox" data-tag="${k}" ${p.tags.includes(k)?'checked':''}>${name}</label>`).join('')}</div>
    <input aria-label="Work evidence" class="full" maxlength="240" data-prop="note" value="${h(p.note)}" placeholder="Evidence, e.g. logbook or reference (optional)">
    </div>`).join('');
}
function answer(key) {
  return `<div class="answer" id="answer-${key}"><label class="flex between">${h(facts[key].label)}
    <select data-answer="${key}">${[['ask','Unknown'],['met','Yes'],['unmet','No']].map(([v,name])=>`<option value="${v}" ${(draft.answers[key]||'ask')===v?'selected':''}>${name}</option>`).join('')}</select></label>
    <input aria-label="Evidence note for ${h(facts[key].label)}" class="full" data-note="${key}" value="${h(draft.notes[key])}" maxlength="240" placeholder="Optional evidence note"></div>`;
}
function fact_keys(ad) {
  const keys=new Set();
  function gather(rule) {
    if(rule.key)keys.add(rule.key);
    if(rule.children)rule.children.forEach(gather);
  }
  ad.rules.forEach(gather);
  return keys;
}
function edit_profile(key,record=profile,ad=null) {
  draft={...record,answers:{...record.answers},notes:{...record.notes},
    periods:record.periods.map(row=>({...row,tags:[...row.tags]}))};
  const modal=$('editor');
  const keys=ad?[...fact_keys(ad)]:Object.keys(facts);
  const sections=[...new Set(keys.map(k=>facts[k].section))];
  modal.innerHTML=dialog_top('Applicant record')+`<div class="inside">
    <p class="small">${draft.sample?'This is a fictional example. Use Start blank to enter your own facts.':'Enter only what you can confirm.'} Edits stay in this tab until you reload. Leave pending tests unknown. Omit identifying details.</p>
    ${change_index?'<p class="notes">Editing the original record. Saving clears the comparison.</p>':''}
    <h3>Work through November 2026</h3>
    <p class="small">Check only the activities performed for each full month. Overlapping months count once per activity. TIG also counts as welding. Wabtec names quality, manufacturing, engineering or services. Select that field only for confirmed qualifying work.</p>
    <div id="periods"></div><button class="secondary" id="add_period">+ Add work period</button>
    <label class="check"><input type="checkbox" id="complete" ${draft.complete?'checked':''}> This covers all relevant work and activities.</label>
    <p class="small">If unchecked, time below a minimum needs clarification.</p>
    <h3>${ad?h(ad.short||ad.jobtitle):'Skills, credentials and conditions'}</h3>
    ${ad?'<p class="notes">Showing only answers used in this ad. Shared answers update the whole record.</p>':''}
    <p class="small">Yes confirms the whole statement. Select No only for a known gap. You can also review an answer directly from any ad.</p>
    ${sections.map(s=>`<details ${ad?'open':''}><summary>${s}</summary>${keys.filter(k=>facts[k].section===s).map(answer).join('')}</details>`).join('')}
    </div><div class="bottom flex between"><div id="error" role="alert"></div><button class="secondary" data-close>Cancel</button><button class="primary" id="save_profile">Use this record</button></div>`;
  draw_periods();
  $('add_period').onclick=()=>{draft.periods.push({label:'',start:'',end:'',tags:[],note:''});draw_periods();$('periods').lastElementChild.querySelector('input').focus();};
  $('periods').onclick=event=>{
    const row=event.target.dataset.delete;
    if (row!==undefined) {draft.periods.splice(Number(row),1);draw_periods();}
  };
  modal.oninput=event=>{
    const el=event.target,d=el.dataset;
    if(d.prop||d.tag) {
      const row=draft.periods[el.closest('.period').dataset.idx];
      if(d.prop)row[d.prop]=el.value;
      if(d.tag)row.tags=el.checked?[...row.tags,d.tag]:row.tags.filter(t=>t!==d.tag);
    }
    if (d.answer) {
      draft.answers[d.answer]=el.value;
      if(d.answer==='accredited'&&el.value==='met'){
        draft.answers.cert='met';
        draft.notes.cert='Accredited welding completion certificate reported.';
        if($('answer-cert')){
          $('answer-cert').querySelector('select').value='met';
          $('answer-cert').querySelector('input').value=draft.notes.cert;
        }
      }
      draft.notes[d.answer]='';
      $('answer-'+d.answer).querySelector('input').value='';
    }
    if (d.answer==='cert'&&el.value==='unmet'){
      draft.answers.accredited='unmet';
      draft.notes.accredited='No welding certificate reported.';
      if($('answer-accredited')){
        $('answer-accredited').querySelector('select').value='unmet';
        $('answer-accredited').querySelector('input').value=draft.notes.accredited;
      }
    }
    if (d.note)draft.notes[d.note]=el.value;
    if(el.id==='complete')draft.complete=el.checked;
  };
  $('save_profile').onclick=()=>{
    try {
      Eligibility.months_in(draft,'weld');
      if(draft.answers.accredited==='met'&&draft.answers.cert==='unmet')
        throw Error('The accredited completion certificate conflicts with No for the general welding certificate.');
      if(draft.answers.accredited==='met'&&draft.answers.cert!=='met'){
        draft.answers.cert='met';draft.notes.cert='Accredited welding completion certificate reported.';
      }
      if(draft.answers.cert==='unmet' && draft.answers.accredited!=='unmet'){
        draft.answers.accredited='unmet';draft.notes.accredited='No welding certificate reported.';
      }
    } catch(e) {$('error').textContent=e.message;return;}
    draft.sample=record.sample;
    draft.edited=record===profile||record.edited;
    profile=draft;change_index=0;filter='all';modal.close();history_card();choices();refresh();
  };
  modal.showModal();modal.scrollTop=0;
  if(key){
    const el=$('answer-'+key);
    el.closest('details').open=true;el.classList.add('picked');
    el.scrollIntoView({block:'center'});el.querySelector('select').focus({preventScroll:true});
  }
}
function about() {
  const baseline=Applicants.sample();
  const table=changes.map((change,i)=>{
    const counts=match_counts(Eligibility.compare(all_ads,baseline,facts,change));
    return `<tr><td>${h(choice_label(i))}</td><td>${counts.met}</td><td>${counts.ask}</td><td>${counts.unmet}</td></tr>`;
  }).join('');
  const modal=$('about');
  modal.innerHTML=dialog_top('Sources &amp; method')+`<div class="inside">
    <h3>What can I apply for with this history?</h3>
    <p>Open an ad to inspect its wording, your evidence, gaps and questions to ask. “Meets” means every modeled requirement has support. “Unmet” means at least one known gap. “Clarify” means an unresolved point with no known gap. A blocked ad still shows all of its questions.</p>
    <p>These are applicant-side reading aids. The employer decides what counts. Preferences are kept separate. Tests may take place later. Missing test results stay open. No estimate of hiring odds is made.</p>
    <h3>Same keyword, different histories</h3>
    <p>Fixed example with six months of welding and five years of dishwashing. All 12 ads contain “weld” in the title or hand-written snippet. The table uses the example regardless of edits. Only the duration controls change its scenarios.</p>
    <table><thead><tr><th>Example</th><th>Meets</th><th>Clarify</th><th>Unmet</th></tr></thead><tbody>${table}</tbody></table>
    <p>Try “welder” with Title only. That misses the Wayland training role. If an ad outside the keyword results meets the checked gates, it appears below the list. Search requires all space-separated fragments, case-insensitive. It does not simulate a board’s ranking.</p>
    <h3>Boundaries of this sample</h3>
    <p>Reviewed December 25, 2026. The 13 posting observations include two Taylor copies of one campaign. The 12 results represent ads, not a count of open seats. An unconfirmed ad may have closed. The posting deadline at Macomb is what its page stated.</p>
    <p>The example treats time as completed calendar months through November 2026. Only explicitly tagged activities count. A what-if appends full months or changes the indicated fact while holding all other facts and ads fixed. It compares qualifications, even when an ad would expire before that work could be done.</p>
    <p>Statements about tests, physical demands or authorization reflect the ad. Answer only for yourself. Entries stay in memory and disappear when the page reloads. No data is transmitted. Following a source link visits that site.</p>
    <h3>Collection and live access</h3>
    <p>${link('https://github.com/one-room-schoolhouse/multi-city-indeed-search/blob/327cb25ac1251a7f7b2dcb0dff2f4c26fbae8a05/app/models/search.rb','Original search')} supplied the ten-location collection pattern. Reviewed rules sit alongside its eight search fields. ${link('https://github.com/bl4ckb4ll/blackball/issues/108','Blackball issue #108')} and the ${link(regional,'regional evidence')} supplied the source and deduplication model.</p>
    <p>Public posting data were retrieved from ${link('https://docs.greenhouse.io/job-board.html','Greenhouse')} and ${link('https://developers.smartrecruiters.com/docs/endpoints','SmartRecruiters')}. The Ferndale feed returned ads released in 2020. This offline app makes no live requests. Individual ads link to the source pages and available API records.</p>
    <p>The old Indeed publisher endpoint was not verified. ${link('https://docs.indeed.com/mcp','Indeed’s documented search connection')} currently describes signed-in Claude connectors. ${link('https://docs.indeed.com/job-sync-api/','Job Sync')} manages employer postings. ${link('https://docs.indeed.com/indeed-plus/publisher-js-plugin','Publisher job cards')} require partner access and HTTPS. No Indeed search service is connected.</p>
    </div>`;
  modal.showModal();modal.scrollTop=0;
}
$('method').onclick=about;
$('places').onclick=location_modal;
$('query').oninput=()=>{filter='all';refresh();};
for (const id of ['title_only','hide_old','sort'])$(id).onchange=()=>{if(id!=='sort')filter='all';refresh();};
$('months').oninput=()=>{
  const input=$('months');
  if(input.value && input.checkValidity()){
    changes[change_index].months=Number(input.value);
    document.querySelector('[data-change="'+change_index+'"]').textContent=choice_label(change_index);
    refresh();
  }
};
$('months').onchange=()=>$('months').value=changes[change_index].months;
document.addEventListener('click',event=>{
  const b=event.target.closest('button');
  if(!b)return;
  const d=b.dataset;
  if ('close' in d)b.closest('dialog').close();
  if ('change' in d){change_index=Number(d.change);filter='all';choices();refresh();document.querySelector('[data-change="'+change_index+'"]').focus({preventScroll:true});}
  if (d.filter){filter=d.filter;refresh();document.querySelector('[data-filter="'+filter+'"]').focus({preventScroll:true});}
  if (d.ad) {
    const top=b.getBoundingClientRect().top;
    if (expanded.has(d.ad))expanded.delete(d.ad);else expanded.add(d.ad);
    refresh();
    const next=$('ad-'+d.ad).querySelector('button');next.focus({preventScroll:true});
    window.scrollBy(0,next.getBoundingClientRect().top-top);
  }
  if ('fact' in d)edit_profile(d.fact);
  if (d.tailor)edit_profile(null,profile,all_ads.find(a=>a.id===d.tailor));
});
history_card();choices();refresh();
})();
