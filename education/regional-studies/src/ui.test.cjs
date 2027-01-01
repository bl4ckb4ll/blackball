const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {resolve,join}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--js-flags=--optimize-for-size --max-old-space-size=96']});
 try{
 for(const [width,height,theme] of [[360,800,'light'],[1280,890,'light'],[320,700,'dark']]){
  const p=await browser.newPage({viewport:{width,height},offline:true,colorScheme:theme});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
  await p.goto(pathToFileURL(resolve(process.argv[2])).href);
  await p.evaluate(()=>document.fonts.ready);
  const checkWidth=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  const number=async(sel,n)=>assert.equal(await p.locator(sel).count(),n,sel);
  const readingCount=async n=>{
    const total=await p.locator('[data-reading-count]').evaluateAll(items=>
      items.reduce((sum,x)=>sum+Number(x.dataset.readingCount),0));
    assert.equal(total,n,'filtered reading count');
    if(await p.locator('details.course:not([open])').count()===0)await number('[data-reading]',n);
  };
  const tab=t=>p.click('nav [data-tab="'+t+'"]');
  const screenshot=async label=>{if(process.argv[3])await p.screenshot({path:join(process.argv[3],label+width+'.png')})};
  await screenshot('home');
  assert.deepEqual(errors,[]);
  await checkWidth();await number('.panel',4);
  assert.match(await p.locator('h2').first().innerText(),/true story/);
  await p.click('[data-recent]');await number('details.course',191);await readingCount(405);
  await p.fill('#q','Anna Karenina');await number('details.course',4);await readingCount(4);
  await p.fill('#q','Phenomenology of Spirit');await number('details.course',1);await readingCount(1);await checkWidth();
  await p.fill('#q','');await p.selectOption('#option','december');await number('details.course',86);await readingCount(1203);
  await p.selectOption('#option','tasks');await number('details.course',191);assert.match(await p.locator('#results [aria-live]').innerText(),/363 tasks/);
  await p.fill('#q','museum object paper');await number('details.course',1);await readingCount(6);
  assert(await p.getByText(/Create a mock Facebook profile/).isVisible());
  await number('.work a[href$="9628.html"]',1);
  await p.fill('#q','joint project with kyiv');await number('details.course',1);await readingCount(0);
  assert(await p.getByText(/Taras Shevchenko National University/).isVisible());await checkWidth();
  await p.fill('#q','PLSH 204');await number('details.course',1);await readingCount(2);
  assert(await p.getByText(/outside the 27 hours/).isVisible());
  assert(await p.getByText(/Write 1,000 words/).isVisible());
  await p.fill('#q','Homegoing');await number('details.course',1);
  assert(await p.getByText(/due November 15/).isVisible());await checkWidth();
  await p.fill('#q','');await p.selectOption('#option','linked');
  await number('details.course',6);
  await p.fill('#q','ASH 1044');await number('.work [data-assigned]',1);
  await p.click('[data-assigned="r-6223621b8a85"]');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.reading),'r-6223621b8a85');
  await number('details.course[open]',1);await readingCount(40);await checkWidth();
  await p.selectOption('#option','required');await readingCount(250);
  await p.selectOption('#option','scheduled');await readingCount(809);
  await p.selectOption('#option','earlier');await number('details.course',36);await readingCount(461);
  await p.selectOption('#option','crawl');await readingCount(114);
  await p.selectOption('#option','phone');await readingCount(2);
  await number('a[href="sms:?body=READ%20iliad"]',1);
  await p.click('[data-reset]');await p.fill('#q','gecekondu');await checkWidth();
  await p.click('[data-reset]');await p.fill('#q','Moomin');await readingCount(9);await checkWidth();
  await p.click('[data-reset]');
  await tab('paths');await checkWidth();await number('.track',208);
  await p.selectOption('#coverage','remaining');await number('.track',52);
  await p.selectOption('#coverage','located');await number('.track',17);
  await p.fill('#q','Samarkand');await number('.track',1);await checkWidth();
  await p.fill('#q','');await p.selectOption('#coverage','recovery');await number('.track',71);
  await p.selectOption('#coverage','found');await number('.track',36);
  await p.fill('#q','Smith Al-Kitaab');await number('.track',1);
  await p.fill('#q','');await p.selectOption('#coverage','thinkers');await number('.track',9);
  await p.fill('#q','Freud');await number('.track',3);await checkWidth();
  await p.fill('#q','Fanon');await number('.track',2);await checkWidth();
  await p.fill('#q','Minnesota Fanon');await number('.track',1);
  await p.locator('[data-other="r-2cb67a627fa3"]').click();
  await number('details.course[open]',1);await number('[data-reading="r-2cb67a627fa3"]',1);
  assert.match(await p.locator('details.course[open] summary').first().innerText(),/University of Florida/);
  await tab('paths');await p.fill('#q','');await p.selectOption('#coverage','previous');await number('.track',33);
  assert(await p.getByText(/three Tibetan core courses still lack/).isVisible());
  await p.selectOption('#coverage','revisited');await number('.track',60);
  await p.selectOption('#coverage','recovered');await number('.track',38);
  await p.fill('#q','Johns Hopkins');await number('.track',1);await checkWidth();
  await p.fill('#q','');await p.selectOption('#coverage','work');await number('.track',33);
  await p.selectOption('#coverage','lists');await number('.track',173);
  await p.selectOption('#coverage','tasks');await number('.track',131);
  await p.selectOption('#coverage','gaps');await number('.track',35);
  await p.locator('[data-course="uiuc-ukr113-f22"]').click();await number('details.course[open]',1);
  await readingCount(0);assert(await p.getByText('Creative final project',{exact:true}).isVisible());
  await tab('paths');
  for(const [region,n] of [['Poland',19],['Lithuania',3],['Ukraine',9],['Near East',21],['East Asia',23],['Africa',11],['Mongolia',1]]){
    await p.click('[data-place="'+region+'"]');await number('.track',n);await checkWidth()
  }
  await p.click('[data-place="Lithuania"]');await screenshot('paths');
  await p.locator('.track [data-course^="scand-454"]').first().click();await number('details.course[open]',1);
  for(const [region,n] of [['Poland',296],['Lithuania',228],['Ukraine',193],['Near East',412],['Mongolia',106],['Africa',135],['East Asia',281]]){
    await p.click('[data-area="'+region+'"]');await readingCount(n);await checkWidth();
  }
  await p.click('[data-reset]');await p.fill('#q','Брама');await readingCount(1);
  await p.click('[data-reset]');await p.fill('#q','Zemaite');await readingCount(3);
  await p.click('[data-reset]');await p.selectOption('#option','sample');await readingCount(15);
  await tab('compare');
  for(const k of await p.evaluate(()=>data.comparisons.map(x=>x.key))){
    if(width<881) await p.selectOption('#compare-list',k);else await p.click('aside [data-choice="'+k+'"]');
    await checkWidth();if(['turkey','moomin'].includes(k))await screenshot(k);
    assert(await p.locator('.panel').count()>=1);
  }
  await p.locator('[data-course]').first().click();await number('details.course[open]',1);
  await p.click('[data-reset]');await number('details.course',370);
  await number('.unit [data-reading]',0);
  await readingCount(2690);
  // Walk every actual link without expanding the entire library at once.
  const totals=await p.locator('details.course').evaluateAll(async sheets=>{
    const selectors=['.unit [data-reading]','a[rel*=sponsored]','a[href^="sms:"]',
      'a[href^="https://archive.org/search"]','a[href^="https://archive.org/details/"]','.work .reading','.work [data-assigned]'];
    const counts=selectors.map(()=>0),seen=new Set();
    const toggle=(sheet,open)=>new Promise(resolve=>{
      sheet.addEventListener('toggle',resolve,{once:true});
      sheet.open=open;
    });
    for(let i=0;i<sheets.length;i+=10){
      const batch=sheets.slice(i,i+10);
      await Promise.all(batch.map(sheet=>toggle(sheet,true)));
      for(const sheet of batch){
        const readings=sheet.querySelectorAll('[data-reading]');
        if(readings.length!==Number(sheet.dataset.readingCount))throw Error('Missing readings');
        for(const item of readings)seen.add(item.dataset.reading);
        selectors.forEach((selector,j)=>counts[j]+=sheet.querySelectorAll(selector).length);
      }
      await Promise.all(batch.map(sheet=>toggle(sheet,false)));
    }
    return [...counts,seen.size];
  });
  assert.deepEqual(totals,[2690,2690,2,2690,250,363,9,2690]);
  await number('.unit [data-reading]',0);
  await p.fill('#q','Mencius');await number('details.course',2);await checkWidth();
  await p.fill('#q','michigan');await p.selectOption('#region','Asia');await number('details.course',1);await readingCount(18);
  await screenshot('michigan');await p.click('[data-reset]');
  await p.selectOption('#option','history');await readingCount(37);
  await p.fill('#q','Fanon');await readingCount(1);await p.locator('details.related summary').first().click();
  assert(await p.getByText(/Pitfalls of National/).isVisible());await checkWidth();
  await p.click('[data-reset]');await p.selectOption('#option','minor');await number('details.course',169);
  await p.selectOption('#option','all3');await number('details.course',12);await p.selectOption('#option','mixed');await readingCount(8);
  await p.selectOption('#option','text');await readingCount(193);
  await p.click('[data-reset]');await p.selectOption('#field','Philosophy');await readingCount(91);
  await tab('directory');await number('#results>details',25);await p.click('#more');await number('#results>details',50);
  await p.selectOption('#coverage','zero');assert((await p.locator('[aria-live]').innerText()).includes('46 institutions'));
  await p.click('[data-reset]');await p.fill('#q','170976');await number('#results>details',1);
  await p.locator('#results>details>summary').click();await checkWidth();
  await p.locator('[data-school]').click();await readingCount(47);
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
