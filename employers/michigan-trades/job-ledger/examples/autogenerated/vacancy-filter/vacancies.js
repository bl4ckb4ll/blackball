/* One reviewed interpretation per posting. Keywords only ever see title and snippet. */
function vacancies(evidence) {
  const F=key=>({kind:'fact',key});
  const T=(activity,minimum,label)=>({kind:'time',activity,minimum,label});
  const welding=n=>T('weld',n,n+' months of welding');
  const group=(kind,label,...children)=>({kind,label,children});
  const any=(label,...children)=>group('any',label,...children);
  const all=(label,...children)=>group('all',label,...children);
  const rules=(...args)=>args.map(r=>typeof r==='string'?F(r):r);
  const region=name=>{
    const record=evidence.blackball.find(r=>r.employer===name);
    if (!record) throw Error('Missing regional source');
    return {record,company:name,url:record.source_url};
  };
  const feed=id=>{
    const receipt=evidence.api.find(r=>r.source_id===id);
    if (!receipt) throw Error('Missing API receipt');
    return receipt;
  };
  const common={date:'',source:'Indeed',status:'Unconfirmed',formattedRelativeTime:''};
  const progressive=['hs','crane','prints','overtime','second','physical75'];
  const taylor={
    ...common,...region('Watson Engineering'),id:'watson',formattedLocation:'Taylor, MI',status:'Expired',
    jobtitle:'Welders NEEDED! Manual MIG & TIG',short:'Manual MIG & TIG welders',
    snippet:'Manual and robot welding. Test score determines starting pay. Pre-employment checks.',
    pay:'$18–26/hr',entry:'No minimum stated',
    anchor:'dependent on your weld test score',section:'Pay and pre-employment requirements',
    rules:rules('physical','lift50','drug','background'),
    success:'All listed pre-start checks confirmed. Test score still affects pay.',
    note:'A single campaign covers MIG ($20–23), TIG ($23–26) and robot work ($18–20), plus $2 on off shifts. No passing score is specified. Night shift is preferred. The mirrors disagree on 30 versus 45 days before possible conversion. Ask which term applies.'};
  return [
    {...common,id:'macomb',source:'SchoolJobs',company:'Macomb Community College',formattedLocation:'Campus TBD, MI',
      jobtitle:'Welding Instructor Aide',date:'2026-12-04',status:'Closes Jan 3, 2027',pay:'$52,948 hire cap',
      url:'https://www.schooljobs.com/jobs/5569424-0/welding-instructor-aide',snippet:'Support students in a welding lab. A welding certificate or equivalent experience is accepted.',
      entry:'Certificate route',section:'Education, skills, conditions and question 02',
      anchor:'Certificate in welding OR equivalent 1.5 years of welding experience.',
      rules:rules(any('Welding certificate or 18 months of welding',F('cert'),welding(18)),
        'multi','weld_safety','teach','organize','detail','lab'),
      success:'The education route and stated lab skills are covered.',
      note:'Prior teaching or training is preferred, even though the application asks about it. The college lists MIG, TIG, stick and flux-core in the duties. Job 202301400 gives a Jan 3, 2027 deadline at 11:59 pm Eastern. Verify availability and campus.'},
    {...common,id:'dexter',company:'ES MFG',formattedLocation:'Dexter, MI',status:'Expired',
      jobtitle:'MIG Welder – 1st & 2nd Shift | $22/hr | Immediate Openings',short:'MIG Welder · 1st & 2nd Shift',
      url:'https://www.indeed.com/viewjob?jk=34f886d7dad12be0',pay:'$22–24/hr',entry:'Prior work required',
      snippet:'Production MIG welding to print. Fit components into fixtures, inspect and maintain equipment.',
      section:'What we’re looking for',anchor:'Minimum 1 year of welding experience.',
      rules:rules(welding(12),'mig','prints','instructions','tape','fit','detail','team'),
      success:'One year of welding and separate MIG evidence both count here.',
      note:'The duration applies to welding. MIG experience is a separate requirement with no stated duration. ES MFG is the advertiser. The shop is unnamed. Check shift options of 4 am–2:30 pm and 2:30 pm–1 am.'},
    {...common,...region('Heat Treat Equipment'),source:'ZipRecruiter',id:'canton',formattedLocation:'Canton, MI',
      jobtitle:'welder/fabricator',short:'Welder / Fabricator',pay:'Pay disputed',status:'Expired',
      snippet:'Build industrial furnaces. MIG tests on steel and stainless steel. Stick welding preferred.',
      entry:'Test required',section:'Job description',anchor:'MUST BE ABLE TO PASS A WELD TEST, FOR MIG STEEL, MIG STAINLESS STEEL',
      rules:rules('canton_steel','canton_stainless','independent','machines'),
      success:'Both MIG materials and independent shop work confirmed.',
      note:'A pending test stays unresolved. Stick welding is preferred. Blackball recorded $22–28/hr versus $21–26 in the image. The later expired page shows an estimate. Confirm actual pay and occasional overtime.'},
    taylor,
    {...taylor,source:'Career.com',date:'2026-10-17',url:'https://www.career.com/job/watson-engineering/welders-needed-manual-mig-tig/j202610161421090932222',status:'Mirror',note:'45 days instead of 30 in the Indeed version.'},
    {...common,...region('Quantum Signal AI'),id:'saline',source:'Ann Arbor SPARK',date:'2026-07-14',status:'Closed',
      formattedLocation:'Saline, MI',jobtitle:'Fabrication Technician',pay:'Pay unlisted',
      snippet:'Prototype fabrication, 3D printing, welding, wiring, CAD review and lab maintenance.',
      entry:'Mid-level target',section:'What you’ll bring, location and work authorization',
      anchor:'2 to 5 years of related working experience.',
      rules:rules({...T('fab',24,'Two years of related fabrication'),target:true},
        any('Related associate degree or accepted equivalent',F('associate'),F('equivalent')),
        'cad','mechanical','learn','lift50','saline','work'),
      success:'Reported experience and the education route cover the advertised profile.',
      note:'The employer welcomes imperfect matches. Treat two years as the lower end of a target and five as no hard ceiling. It gives no formula for equivalence. CNC, CAM, printing, pick-and-place, electrical knowledge, reverse engineering and team experience are bonuses.'},
    {...common,id:'recco',company:'Recco Products',formattedLocation:'Wayland, MI',
      jobtitle:'Welding Operator - Training Provided!',short:'Welding Operator · Training Provided',
      url:'https://www.indeed.com/viewjob?jk=5242ad89e3de2437',pay:'$16–17/hr',entry:'Training provided',
      snippet:'Precision resistance welding of stainless steel filter parts on first shift. Training provided.',
      section:'Qualifications and shift',anchor:'no prior welding experience required!',
      rules:rules('detail','recco_status','vision','screen','first'),
      success:'Training provided. No prior welding required.',
      note:'Manufacturing or welding is a preference. The five-panel screen includes marijuana. The citizenship wording belongs to this ad. Check applicability directly with the employer.'},
    {...common,id:'aristo',company:'Aristo Industries',formattedLocation:'Harrison Township, MI',
      jobtitle:'Production Mig Welders ***MUST HAVE EXPERIENCE***',short:'Production MIG Welders',
      url:'https://www.indeed.com/viewjob?jk=4a94646b4fe50afa',pay:'$18–20/hr',entry:'Conflicting terms',
      snippet:'First shift production MIG welding. Bring a helmet for the weld test. Rack work preferred.',
      section:'Job description versus Experience field',anchor:'Welding: 1 year (Required)',
      rules:rules({...group('conflict','Body versus required experience field',
          any('Body allows either a certificate or on-the-job welding',F('cert'),F('on_job')),
          welding(12)),question:'Does a certificate or shorter work history override the one-year field?'},
        'aristo_test','wire','lift50','aristo_team','aristo_shift','overtime'),
      success:'Both versions of the experience requirement are covered.',
      note:'One section accepts a welding certificate or on-the-job experience. Another requires a year. Below a year, confirm which controls. Rack welding is preferred. Test performance and experience determine pay.'},
    {...common,...feed('743999722698477'),id:'robot',status:'Historical',pay:'Pay unlisted',
      entry:'Prior work required',snippet:'Set up robotic welding equipment, inspect and repair welds. Second shift.',
      section:'Technical knowledge and minimum requirements',
      rules:rules(welding(6),'robot_test',...progressive,'computer','basic','robot','robot_work'),
      success:'Six months of welding and the operator test are covered.',
      note:'The employer does not identify the initial test. The robot and manual positions have distinct requisitions. The public feed still returned this 2020 posting.'},
    {...common,...feed('743999722698026'),id:'manual',status:'Historical',pay:'Pay unlisted',
      entry:'Prior work required',snippet:'MIG welding aluminum and steel on second shift. Use fillet gauges and calipers.',
      section:'Qualifications, duties and minimum requirements',
      rules:rules(welding(24),'mig_test',...progressive,'gauges','metals'),
      success:'Two years of welding and the MIG role tests are covered.',
      note:'A current welding certification is preferred. It does not replace the experience minimum. The employer does not identify the initial test.'},
    {...common,...feed('8806190002'),id:'spacex',url:'https://job-boards.greenhouse.io/spacex/jobs/8806190002',
      pay:'$23–38/hr',entry:'Certificate route',snippet:'TIG welding stainless flight hardware. One year of TIG or an accredited welding certificate.',
      section:'Basic qualifications, additional requirements and export terms',
      rules:rules(any('12 months of TIG or accredited welding completion',T('tig',12,'12 months of TIG'),F('accredited')),
        'hs','prints','instructions','stainless_tig','physical25','shifts','export'),
      success:'The TIG duration or program route and separate stainless experience are covered.',
      note:'An accredited completion certificate substitutes only for the TIG duration. The ad still requires stainless TIG experience. Aerospace qualification, MIG and assembly experience are preferred. Levels 1–3 span the displayed range.'},
    {...common,id:'advisor',company:'Wabtec',source:'Wabtec Careers',formattedLocation:'Fort Worth, TX',
      jobtitle:'Quality Technical Advisor – Weld Qualification',pay:'$55,900–74,100',status:'Expired',url:'https://careers.wabtec.com/job/quality-technical-advisor-weld-qualification-in-fort-worth-tx-united-states-jid-5054',
      entry:'Prior work required',snippet:'Manage the welder qualification program and quality audits in locomotive manufacturing.',
      section:'Qualifications and requirements',anchor:'high school diploma/GED with at least 5 years of welding experience',
      rules:rules(any('Bachelor’s + 36 welding months or HS/GED + 60',all('Degree route',F('bachelor'),welding(36)),
        all('Diploma route',F('hs'),welding(60))),T('sector',36,'36 months in quality, manufacturing, engineering or services'),
        any('CWI now or willing and able to obtain it within a year',F('cwi'),F('cwi_year'))),
      success:'One education route, sector experience and a CWI route are covered.',
      note:'Only count work explicitly identified as qualifying in one of the four named fields. Ask about borderline services work. Auditing, extra processes and software knowledge are desired.'},
    {...common,id:'intern',company:'Wabtec',source:'Wabtec Careers',formattedLocation:'Duquesne, PA',
      jobtitle:'Welding Intern',pay:'$20/hr',status:'Expired',url:'https://careers.wabtec.com/job/welding-intern-in-duquesne-pa-united-states-jid-5157',
      entry:'Student only',snippet:'Welding in a manufacturing plant through a secondary technical program.',
      section:'Job description',anchor:'Must currently be a student in good standing',rules:rules('student'),
      success:'The student-only route is available under the stated enrollment condition.',
      note:'Current enrollment matters. Additional years of work and a completed diploma cannot establish it.'}
  ];
}
if (typeof module !== 'undefined' && module.exports) module.exports=vacancies;
