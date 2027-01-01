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
  await checkWidth();await number('.panel',3);
  await p.click('[data-recent]');await number('details.course',36);await number('[data-reading]',461);
  await p.selectOption('#option','crawl');await number('[data-reading]',114);
  await p.selectOption('#option','phone');await number('[data-reading]',2);
  await number('a[href="sms:?body=READ%20iliad"]',1);
  await p.click('[data-reset]');await p.fill('#q','gecekondu');await checkWidth();
  await p.click('[data-reset]');await p.fill('#q','Moomin');await number('[data-reading]',9);await checkWidth();
  await p.click('[data-reset]');
  await tab('paths');await checkWidth();await number('.track',74);
  await p.selectOption('#coverage','lists');await number('.track',41);
  for(const [region,n] of [['Poland',14],['Lithuania',2],['Ukraine',7],['Near East',11]]){
    await p.click('[data-place="'+region+'"]');await number('.track',n);await checkWidth()
  }
  await p.click('[data-place="Lithuania"]');await screenshot('paths');
  await p.locator('.track [data-course^="scand-454"]').first().click();await number('details.course[open]',1);
  for(const [region,n] of [['Poland',157],['Lithuania',50],['Ukraine',65],['Near East',96]]){
    await p.click('[data-area="'+region+'"]');await number('[data-reading]',n);await checkWidth();
  }
  await p.click('[data-reset]');await p.fill('#q','Брама');await number('[data-reading]',1);
  await p.click('[data-reset]');await p.fill('#q','Zemaite');await number('[data-reading]',1);
  await p.click('[data-reset]');await p.selectOption('#option','sample');await number('[data-reading]',15);
  await tab('compare');
  for(const k of await p.evaluate(()=>data.comparisons.map(x=>x.key))){
    if(width<881) await p.selectOption('#compare-list',k);else await p.click('aside [data-choice="'+k+'"]');
    await checkWidth();if(['turkey','moomin'].includes(k))await screenshot(k);
    assert(await p.locator('.panel').count()>=1);
  }
  await p.locator('[data-course]').first().click();await number('details.course[open]',1);
  await p.click('[data-reset]');await number('details.course',93);
  await number('.unit [data-reading]',1082);await number('a[rel*=sponsored]',1082);await number('a[href^="sms:"]',2);
  await number('a[href^="https://archive.org/search"]',1082);
  await number('a[href^="https://archive.org/details/"]',250);
  await p.fill('#q','Mencius');await number('details.course',2);await checkWidth();
  await p.fill('#q','michigan');await p.selectOption('#region','Asia');await number('details.course',1);await number('[data-reading]',18);
  await screenshot('michigan');await p.click('[data-reset]');
  await p.selectOption('#option','history');await number('[data-reading]',37);
  await p.fill('#q','Fanon');await number('[data-reading]',1);await p.locator('details.related summary').first().click();
  assert(await p.getByText(/Pitfalls of National/).isVisible());await checkWidth();
  await p.click('[data-reset]');await p.selectOption('#option','minor');await number('details.course',28);
  await p.selectOption('#option','all3');await number('details.course',10);await p.selectOption('#option','mixed');await number('[data-reading]',8);
  await p.selectOption('#option','text');await number('[data-reading]',193);
  await p.click('[data-reset]');await p.selectOption('#field','Philosophy');await number('[data-reading]',62);
  await tab('directory');await number('#results>details',25);await p.click('#more');await number('#results>details',50);
  await p.selectOption('#coverage','zero');assert((await p.locator('[aria-live]').innerText()).includes('46 institutions'));
  await p.click('[data-reset]');await p.fill('#q','170976');await number('#results>details',1);
  await p.locator('#results>details>summary').click();await checkWidth();
  await p.locator('[data-school]').click();await number('[data-reading]',18);
  await tab('sources');await checkWidth();await tab('compare');
  assert.deepEqual(errors,[]);await p.close();
  console.log(width,theme,'offline tests passed');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
