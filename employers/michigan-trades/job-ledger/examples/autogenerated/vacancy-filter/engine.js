/* Pure decisions. No DOM, external data access, clock, title matching or network. */
const Eligibility = (() => {
  'use strict';
  const MET = 'met', UNMET = 'unmet', ASK = 'ask';
  const activities = {
    weld: 'Welding', tig: 'TIG welding', fab: 'Related fabrication',
    sector: 'Wabtec qualifying field', other: 'Other work'
  };
  const month_number = stamp => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(stamp)) throw Error('Enter a valid year and month.');
    return Number(stamp.slice(0,4)) * 12 + Number(stamp.slice(5)) - 1;
  };
  function month_stamp(n) {
    return Math.floor(n/12) + '-' + String(n%12+1).padStart(2,'0');
  }
  function months_in(profile, activity) {
    if (!Object.hasOwn(activities, activity)) throw Error('Unmapped activity');
    const counted = new Set(), witnesses = [];
    for (const row of profile.periods) {
      const first = month_number(row.start), last = month_number(row.end);
      if (last < first || first < 1900 * 12 || last > month_number(profile.through))
        throw Error('Check period dates and last completed month.');
      if (!row.label.trim() || !row.tags.length || row.tags.some(t => !Object.hasOwn(activities,t)))
        throw Error('Enter the work performed and select its activities.');
      // Only an explicit TIG tag implies welding. No title or sector inference.
      if (row.tags.includes(activity) || (activity === 'weld' && row.tags.includes('tig'))) {
        for (let m=first; m<=last; m++) counted.add(m);
        witnesses.push(row);
      }
    }
    return {count:counted.size, witnesses};
  }
  function combine(kind, states) {
    if (!states.length || states.some(x=>![MET, UNMET, ASK].includes(x)))
      throw Error('Expected nonempty list of gate findings');
    if (kind === 'any') return states.includes(MET) ? MET : states.includes(ASK) ? ASK : UNMET;
    if (kind === 'all') return states.includes(UNMET) ? UNMET : states.includes(ASK) ? ASK : MET;
    // Incompatible versions of the same rule require agreement.
    if (kind === 'conflict') return states.every(x=>x===states[0]) ? states[0] : ASK;
    throw Error('Unknown requirement operator');
  }
  function assess(rule,profile,facts) {
    if (rule.kind === 'fact') {
      const fact = facts[rule.key];
      if (!fact) throw Error('Missing declaration definition ' + rule.key);
      const state = profile.answers[rule.key] ?? ASK;
      if (![MET, UNMET, ASK].includes(state)) throw Error('Invalid declaration');
      return {...rule, label:fact.label, state,
        detail:state===ASK ? fact.question : (profile.notes?.[rule.key] ||
          (state===MET ? 'Applicant confirmed.' : 'Applicant answered no.'))};
    }
    if (rule.kind === 'time') {
      const {count,witnesses}=months_in(profile,rule.activity);
      if (!Number.isInteger(rule.minimum) || rule.minimum<1) throw Error('Bad minimum');
      const short=rule.minimum-count;
      const state=short<=0 ? MET : profile.complete===true && !rule.target ? UNMET : ASK;
      const detail=count+' months documented · '+rule.minimum+' requested' +
        (state===UNMET ? ' · '+short+' more needed' : state===ASK ? (rule.target?' · ask about flexibility':' · history incomplete') : '');
      return {...rule, count,witnesses,state,detail};
    }
    if (rule.kind === 'review') return {...rule,state:ASK,detail:rule.question};
    const children=rule.children.map(r=>assess(r,profile,facts));
    return {...rule,children,state:combine(rule.kind,children.map(c=>c.state))};
  }
  function evaluate(ad,profile,facts) {
    if (!ad.rules?.length) return {ad,state:ASK,findings:[],reason:'No reviewed requirements. Check the full ad.'};
    const findings=ad.rules.map(rule=>assess(rule,profile,facts));
    const state=combine('all',findings.map(f=>f.state));
    const lead=findings.find(f=>f.state===state);
    const reason=state===MET ? ad.success :
      lead.kind==='time' ? (lead.state===UNMET ? (lead.minimum-lead.count)+' more months needed · '+lead.count+' of '+lead.minimum+' in '+activities[lead.activity].toLowerCase() : lead.label+' · '+lead.detail) :
      lead.state===ASK ? (lead.question || lead.detail || lead.label) :
      lead.kind==='fact' ? 'Missing · '+lead.label : lead.label;
    return {ad,state,findings,reason};
  }
  function project(profile,change) {
    if (!change || !change.kind) return profile;
    const future={...profile,answers:{...profile.answers},notes:{...profile.notes},periods:[...profile.periods]};
    if (change.kind==='credential') {
      for (const key of change.keys) {
        future.answers[key]=MET;
        future.notes[key]='Assumed for this comparison only.';
      }
    } else if (change.kind==='work') {
      if (!Number.isInteger(change.months)||change.months<1||change.months>600)
        throw Error('Use 1 through 600 months.');
      if (change.tags.includes('weld')) {future.answers.on_job=MET;future.notes.on_job='Assumed additional work.';}
      const last=month_number(profile.through);
      future.through=month_stamp(last+change.months);
      future.periods.push({label:change.label,start:month_stamp(last+1),end:future.through,
        tags:[...change.tags],note:'What-if period only.'});
    } else throw Error('Unknown change');
    return future;
  }
  function changed_evidence(before,after) {
    const changes=[];
    function visit(old,current) {
      if (current.children) current.children.forEach((item,i)=>visit(old.children[i],item));
      else if (current.state!==old.state) changes.push({label:current.label,
        from:old.state,to:current.state,previous_count:old.count,count:current.count});
    }
    after.findings.forEach((item,i)=>visit(before.findings[i],item));
    return changes;
  }
  function compare(ads,profile,facts,change) {
    const future=project(profile,change);
    return ads.map(ad=>{
      const before=evaluate(ad,profile,facts),after=evaluate(ad,future,facts);
      return {...after,before,differences:changed_evidence(before,after),changed:before.state!==after.state,
        opened:before.state!==MET && after.state===MET};
    });
  }
  return {MET,UNMET,ASK,activities,months_in,month_number,month_stamp,combine,assess,evaluate,project,compare};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Eligibility;
