const Applicants = (() => {
  'use strict';
  const facts={};
  function group(section,definitions) {
    for (const [key,label,question] of definitions)
      facts[key]={label,section,question:question || 'Can you confirm this requirement?'};
  }
  group('Credentials and enrollment',[
    ['hs','High school diploma or equivalent'],
    ['cert','Certificate in welding','Do you have a welding certificate?'],
    ['accredited','Welding completion certificate from an accredited program','Is the welding program accredited and completed?'],
    ['associate','Associate degree in fabrication, advanced manufacturing or similar'],
    ['equivalent','Quantum Signal accepts the experience as degree-equivalent','Ask Quantum Signal which experience it accepts in place of the degree.'],
    ['bachelor','Bachelor’s degree from an accredited university'],
    ['cwi','Current CWI certification as specified by Wabtec (AWS D15.1)'],
    ['cwi_year','Willing and able to obtain CWI during the first year','Confirm both willingness and ability to obtain CWI within 12 months.'],
    ['student','Currently in good standing at a high school career or technical program','Are you currently enrolled and in good standing?']
  ]);
  group('Work in the shop',[
    ['on_job','Any on-the-job welding experience'],
    ['mig','Demonstrated hands-on MIG or wire-feed experience'],
    ['prints','Can read blueprints and weld symbols'],
    ['instructions','Can follow detailed work instructions'],
    ['tape','Can read tape measures, work orders and routings'],
    ['fit','Experience laying out and fitting parts in weld fixtures'],
    ['detail','Strong attention to detail and focus'],
    ['team','Dependable production work, communication, critical thinking and problem solving'],
    ['machines','Can operate shop machinery including a drill press and bench grinder'],
    ['independent','Can work independently'],
    ['stainless_tig','Hands-on TIG experience with stainless steel and similar alloys'],
    ['multi','Proficient in several welding processes'],
    ['weld_safety','Understands welding safety rules and follows shop protocols'],
    ['lift50','Can lift up to 50 lb as described'],
    ['overtime','Can work overtime when needed']
  ]);
  group('Macomb and Wayland',[
    ['teach','Can communicate, support and motivate a diverse group of students patiently'],
    ['organize','Organization, time management and problem solving'],
    ['lab','Can work around shop machinery, stand for long periods and occasionally lift materials'],
    ['recco_status','Meets Recco’s stated U.S. citizenship condition','Check the specific condition with Recco. No personal details are needed.'],
    ['vision','Meets Recco’s stated corrected 20/20 vision requirement'],
    ['screen','Can pass Recco’s five-panel screen including marijuana','Check Recco’s screen requirement.'],
    ['first','Available weekdays for Recco’s 7 am to 3:30 pm shift']
  ]);
  group('Employer tests and production conditions',[
    ['canton_steel','Canton shop test confirmed for MIG on steel','Will the shop accept a sample, or arrange its steel MIG test?'],
    ['canton_stainless','Canton shop test confirmed for MIG on stainless','Can you arrange or document the stainless MIG test?'],
    ['physical','Taylor pre-employment physical passed','Confirm the physical before starting.'],
    ['drug','Taylor drug screen completed','Confirm the required drug screen before starting.'],
    ['background','Taylor background check completed','Confirm the background check before starting.'],
    ['aristo_test','Can take the Aristo weld test with own helmet'],
    ['wire','Can change wire drums and spool with little or no help'],
    ['aristo_shift','Available for Aristo’s 6 am to 2:30 pm shift'],
    ['aristo_team','Can work to quality and output targets, keep the area orderly and collaborate'],
    ['crane','Familiar with overhead cranes'],
    ['second','Available to work second shift'],
    ['physical75','Can perform repeated bending, reaching and lifting up to 75 lb'],
    ['robot_test','Ferndale robot operator initial testing confirmed','What does the initial operator test cover, and when can you take it?'],
    ['mig_test','Ferndale MIG initial testing confirmed','Confirm the initial MIG role test. The ad does not say what it covers.'],
    ['computer','Familiar with Windows, keyboard, mouse and scanner'],
    ['basic','Basic reading and math skills'],
    ['robot','Can adjust and change over robot equipment, inspect and repair welds'],
    ['robot_work','Can handle fine parts accurately, monitor quality, communicate and stand for long periods'],
    ['gauges','Can use fillet gauges and calipers'],
    ['metals','Skilled in aluminum and steel MIG, including machine setup']
  ]);
  group('Fabrication and aerospace',[
    ['cad','Proficient with CAD'],
    ['mechanical','Understands mechanical designs, machines, tools and fasteners'],
    ['learn','Can solve unfamiliar problems, learn new techniques and follow PPE rules'],
    ['saline','Able to work on site in Saline, with extended standing, walking, climbing, reaching and bending'],
    ['work','Meets Quantum Signal’s U.S. work authorization requirement without sponsorship'],
    ['export','Meets SpaceX’s listed export condition or can obtain the specified authorization','Check the listed alternatives with the employer. No identity details are needed.'],
    ['shifts','Can cover SpaceX production shifts, overtime and weekends'],
    ['physical25','Can lift 25 lb unaided and handle prolonged standing, climbing, bending, grasping and stretching']
  ]);
  function blank() {return {through:'2026-11',complete:false,periods:[],answers:{},notes:{},sample:false};}
  function sample() {
    const p=blank();
    p.sample=true;
    p.complete=true;
    p.periods=[
      {label:'Dishwasher',start:'2021-06',end:'2026-05',tags:['other'],note:'Example employment record. No welding duties.'},
      {label:'Shop assistant',start:'2026-06',end:'2026-11',tags:['weld','tig','fab','sector'],note:'Example shop log. Six full months of production MIG, stainless TIG and related fabrication in manufacturing.'}
    ];
    const yes='hs on_job mig prints instructions tape fit detail team machines independent stainless_tig multi weld_safety lift50 overtime teach organize lab recco_status vision screen first aristo_test wire aristo_shift aristo_team crane second physical75 robot_test computer basic robot robot_work gauges metals mechanical learn saline work export shifts physical25';
    const no='cert accredited associate bachelor cwi student cad';
    for (const key of yes.split(' ')) p.answers[key]='met';
    for (const key of no.split(' ')) p.answers[key]='unmet';
    p.notes={mig:'Example shop log records MIG on fixtures.',robot_test:'Example employer result for the robotic operator test only.',
      teach:'Example applicant reports mentoring new trainees.',student:'Example applicant has finished school.',cad:'No CAD proficiency reported by the example applicant.'};
    return p;
  }
  const changes=[
    {name:'Recorded history',title:'Use the facts on file'},
    {name:'More dishwashing',kind:'work',months:60,label:'Additional dishwashing',tags:['other'],title:'No welding or industrial duties'},
    {name:'More welding',kind:'work',months:6,label:'Additional production welding',tags:['weld','sector'],title:'Manufacturing work, no added TIG'},
    {name:'Welding certificate',kind:'credential',keys:['cert'],title:'No accreditation assumed'},
    {name:'Accredited certificate',kind:'credential',keys:['cert','accredited'],title:'Welding program completed'},
    {name:'Pass both Canton tests',kind:'credential',keys:['canton_steel','canton_stainless'],title:'Steel and stainless MIG'}
  ];
  return {facts,blank,sample,changes};
})();
if (typeof module !== 'undefined' && module.exports) module.exports=Applicants;
