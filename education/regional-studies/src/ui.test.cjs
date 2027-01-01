const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {resolve,join}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 for(const [width,height,theme] of [[360,800,'light'],[1280,890,'light'],[320,700,'dark']]){
  const p=await browser.newPage({viewport:{width,height},offline:true,colorScheme:theme});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
  await p.goto(pathToFileURL(resolve(process.argv[2])).href);
  await p.evaluate(()=>document.fonts.ready);
  const checkWidth=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  const number=async(sel,n)=>assert.equal(await p.locator(sel).count(),n,sel);
  const tab=t=>p.click('nav [data-tab="'+t+'"]');
  const screenshot=async label=>{if(process.argv[3])await p.screenshot({path:join(process.argv[3],label+width+'.png')})};
  await screenshot('home');
  assert.deepEqual(errors,[]);
  await checkWidth();await number('.panel',2);
  await p.click('[data-recent]');await number('details.course',91);await number('[data-reading]',232);
  await p.fill('#q','Anna Karenina');await number('details.course',4);await number('[data-reading]',4);
  await p.fill('#q','Phenomenology of Spirit');await number('details.course',1);await number('[data-reading]',1);await checkWidth();
  await p.fill('#q','');await p.selectOption('#option','december');await number('details.course',86);await number('[data-reading]',1203);
  await p.selectOption('#option','tasks');await number('details.course',97);await number('.work .reading',231);
  await p.fill('#q','museum object paper');await number('details.course',1);await number('[data-reading]',6);
  assert(await p.getByText(/Create a mock Facebook profile/).isVisible());
  await number('.work a[href$="9628.html"]',1);
  await p.fill('#q','joint project with kyiv');await number('details.course',1);await number('[data-reading]',0);
  assert(await p.getByText(/Taras Shevchenko National University/).isVisible());await checkWidth();
  await p.fill('#q','PLSH 204');await number('details.course',1);await number('[data-reading]',2);
  assert(await p.getByText(/outside the 27 hours/).isVisible());
  assert(await p.getByText(/Write 1,000 words/).isVisible());
  await p.fill('#q','Homegoing');await number('details.course',1);
  assert(await p.getByText(/due November 15/).isVisible());await checkWidth();
  await p.fill('#q','');await p.selectOption('#option','required');await number('[data-reading]',241);
  await p.selectOption('#option','scheduled');await number('[data-reading]',721);
  await p.selectOption('#option','earlier');await number('details.course',36);await number('[data-reading]',461);
  await p.selectOption('#option','crawl');await number('[data-reading]',114);
  await p.selectOption('#option','phone');await number('[data-reading]',2);
  await number('a[href="sms:?body=READ%20iliad"]',1);
  await p.click('[data-reset]');await p.fill('#q','gecekondu');await checkWidth();
  await p.click('[data-reset]');await p.fill('#q','Moomin');await number('[data-reading]',9);await checkWidth();
  await p.click('[data-reset]');
  await tab('paths');await checkWidth();await number('.track',208);
  await p.selectOption('#coverage','recovery');await number('.track',71);
  await p.selectOption('#coverage','found');await number('.track',19);
  await p.fill('#q','Smith Al-Kitaab');await number('.track',1);
  await p.fill('#q','');await p.selectOption('#coverage','thinkers');await number('.track',8);
  await p.fill('#q','Freud');await number('.track',2);await checkWidth();
  await p.fill('#q','Fanon');await number('.track',2);await checkWidth();
  await p.fill('#q','Minnesota Fanon');await number('.track',1);
  await p.locator('[data-other="r-2cb67a627fa3"]').click();
  await number('details.course[open]',1);await number('[data-reading="r-2cb67a627fa3"]',1);
  assert.match(await p.locator('details.course[open] summary').first().innerText(),/University of Florida/);
  await tab('paths');await p.fill('#q','');await p.selectOption('#coverage','previous');await number('.track',33);
  assert(await p.getByText(/three Tibetan core courses still lack/).isVisible());
  await p.selectOption('#coverage','revisited');await number('.track',60);
  await p.selectOption('#coverage','recovered');await number('.track',26);
  await p.fill('#q','Johns Hopkins');await number('.track',1);await checkWidth();
  await p.fill('#q','');await p.selectOption('#coverage','work');await number('.track',12);
  await p.selectOption('#coverage','lists');await number('.track',156);
  await p.selectOption('#coverage','tasks');await number('.track',93);
  await p.selectOption('#coverage','gaps');await number('.track',52);
  await p.locator('[data-course="uiuc-ukr113-f22"]').click();await number('details.course[open]',1);
  await number('[data-reading]',0);assert(await p.getByText('Creative final project',{exact:true}).isVisible());
  await tab('paths');
  for(const [region,n] of [['Poland',19],['Lithuania',3],['Ukraine',9],['Near East',21],['East Asia',23],['Africa',11],['Mongolia',1]]){
    await p.click('[data-place="'+region+'"]');await number('.track',n);await checkWidth()
  }
  await p.click('[data-place="Lithuania"]');await screenshot('paths');
  await p.locator('.track [data-course^="scand-454"]').first().click();await number('details.course[open]',1);
  for(const [region,n] of [['Poland',296],['Lithuania',228],['Ukraine',193],['Near East',372],['Mongolia',106],['Africa',131],['East Asia',281]]){
    await p.click('[data-area="'+region+'"]');await number('[data-reading]',n);await checkWidth();
  }
  await p.click('[data-reset]');await p.fill('#q','Брама');await number('[data-reading]',1);
  await p.click('[data-reset]');await p.fill('#q','Zemaite');await number('[data-reading]',3);
  await p.click('[data-reset]');await p.selectOption('#option','sample');await number('[data-reading]',15);
  await tab('compare');
  for(const k of await p.evaluate(()=>data.comparisons.map(x=>x.key))){
    if(width<881) await p.selectOption('#compare-list',k);else await p.click('aside [data-choice="'+k+'"]');
    await checkWidth();if(['turkey','moomin'].includes(k))await screenshot(k);
    assert(await p.locator('.panel').count()>=1);
  }
  await p.locator('[data-course]').first().click();await number('details.course[open]',1);
  await p.click('[data-reset]');await number('details.course',270);
  await number('.unit [data-reading]',2517);await number('a[rel*=sponsored]',2517);await number('a[href^="sms:"]',2);
  await number('a[href^="https://archive.org/search"]',2517);
  await number('a[href^="https://archive.org/details/"]',250);
  await p.fill('#q','Mencius');await number('details.course',2);await checkWidth();
  await p.fill('#q','michigan');await p.selectOption('#region','Asia');await number('details.course',1);await number('[data-reading]',18);
  await screenshot('michigan');await p.click('[data-reset]');
  await p.selectOption('#option','history');await number('[data-reading]',37);
  await p.fill('#q','Fanon');await number('[data-reading]',1);await p.locator('details.related summary').first().click();
  assert(await p.getByText(/Pitfalls of National/).isVisible());await checkWidth();
  await p.click('[data-reset]');await p.selectOption('#option','minor');await number('details.course',118);
  await p.selectOption('#option','all3');await number('details.course',11);await p.selectOption('#option','mixed');await number('[data-reading]',8);
  await p.selectOption('#option','text');await number('[data-reading]',193);
  await p.click('[data-reset]');await p.selectOption('#field','Philosophy');await number('[data-reading]',81);
  await tab('directory');await number('#results>details',25);await p.click('#more');await number('#results>details',50);
  await p.selectOption('#coverage','zero');assert((await p.locator('[aria-live]').innerText()).includes('46 institutions'));
  await p.click('[data-reset]');await p.fill('#q','170976');await number('#results>details',1);
  await p.locator('#results>details>summary').click();await checkWidth();
  await p.locator('[data-school]').click();await number('[data-reading]',47);
  await tab('directory');await p.click('[data-reset]');await p.selectOption('#coverage','missing');
  assert((await p.locator('[aria-live]').innerText()).includes('267 institutions'));
  await p.selectOption('#coverage','catalog');await p.fill('#q','196246');
  await p.locator('#results>details>summary').click();await p.click('[data-catalog]');
  await number('.track',1);assert(await p.getByText('Québec Studies',{exact:true}).isVisible());
  await tab('sources');await checkWidth();await tab('compare');
  assert.deepEqual(errors,[]);await p.close();
  console.log(width,theme,'offline tests passed');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
