const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn,execFileSync}=require('node:child_process');
(async()=>{
 const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1'],{stdio:'ignore'});
 let browser;
 try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
  await page.goto('http://127.0.0.1:8765/toolkit.html',{waitUntil:'domcontentloaded'});
  await page.locator('main#home').waitFor({state:'visible'});
  for(const id of ['watch','portfolio','gov','home']){
    await page.evaluate(id=>location.hash=id,id);
    await page.locator('main#'+id).waitFor({state:'visible'});
  }
  for(const [hash,dest] of [['merlin','/signals.html'],['econLabor','/economy.html#jobs'],['policy','/politics.html'],['definitions','/learn.html#dictionary']]){
    await page.goto('http://127.0.0.1:8765/toolkit.html#'+hash,{waitUntil:'domcontentloaded'});
    await page.waitForURL(u=>(u.pathname+u.hash)===dest,{timeout:10000});
  }
  const brief=await browser.newPage({viewport:{width:1440,height:900}});
  brief.on('pageerror',e=>errors.push('brief: '+e.message));
  await brief.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
  await brief.goto('http://127.0.0.1:8765/brief.html',{waitUntil:'domcontentloaded'});
  await brief.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
  assert(await brief.locator('#tiles .tile').count()>0,'brief shows market tiles');
  assert(await brief.locator('#stories .story').count()>0,'brief shows stories');
  assert(await brief.locator('.fold').count()>=6,'brief folds everything past the short version');
  await brief.locator('.foldbar button').click();
  assert(await brief.locator('#stories .story').first().isVisible(),'open everything shows the stories');
  const charted=brief.locator('#tiles .tile:has(svg)');
  if(await charted.count()){await charted.first().click();await brief.locator('#detail').waitFor({state:'visible'})}
  for(const pg of ['index.html','brief.html','prep.html','signals.html','tools.html','markets.html','hot-stocks.html','economy.html','politics.html','financial-policy.html','planning.html','industry.html','resource-atlas.html','learn.html']){
   for(const vp of [{width:1440,height:900},{width:390,height:844}]){
    const p=await browser.newPage({viewport:vp});p.on('pageerror',e=>errors.push(pg+': '+e.message));
    await p.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
    await p.goto('http://127.0.0.1:8765/'+pg,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
    assert(await p.locator('.side nav [aria-current=page]').count()===1,pg+' marks its nav link');
    assert(await p.locator('#app section.block').count()>=(pg==='prep.html'?1:2),pg+' renders its sections');
    assert(!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),pg+' has no sideways scroll at '+vp.width+'px');
    await p.close()}}
  assert.equal(execFileSync('git',['ls-files','assets/models.js']).toString().trim(),'','the private model library is not committed');
  const pl=await browser.newPage({viewport:{width:1440,height:900}});pl.on('pageerror',e=>errors.push('planning: '+e.message));
  await pl.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'&&!u.pathname.endsWith('/assets/models.js')?route.continue():route.abort()});
  await pl.goto('http://127.0.0.1:8765/planning.html',{waitUntil:'domcontentloaded'});
  await pl.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
  assert(await pl.locator('#finder .card').count()>=5,'planning lists strategies without the model library');
  for(const b of await pl.locator('.crit .pill').all()){await b.click();assert(await pl.locator('#finder .card').count()>=1,'every offered pick matches a strategy');await b.click()}
  assert.equal(await pl.locator('#models').count(),0,'no model library section without its file');
  for(const k of ['roth','rmd','ss','rsu','backdoor']){await pl.locator(`#calculators button[data-k=${k}]`).click();
   assert(await pl.locator(`#calc-${k} .dstats b`).count()>=3,k+' calculator shows results');
   const t=await pl.locator('#calc-'+k).innerText();assert(!/NaN|undefined|Infinity/.test(t),k+' calculator has clean numbers');
   for(const i of await pl.locator(`#calc-${k} input`).all())await i.fill('0');
   assert(!/NaN|undefined|Infinity/.test(await pl.locator('#calc-'+k).innerText()),k+' calculator handles zeros')}
  await pl.close();
  const pr=await browser.newPage({viewport:{width:1440,height:900}});pr.on('pageerror',e=>errors.push('prep: '+e.message));
  await pr.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
  await pr.goto('http://127.0.0.1:8765/prep.html',{waitUntil:'domcontentloaded'});
  await pr.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
  await pr.emulateMedia({media:'print'});
  for(const k of await pr.locator('#ptype option').evaluateAll(o=>o.map(x=>x.value))){await pr.locator('#ptype').evaluate((s,v)=>{s.value=v;s.dispatchEvent(new Event('change'))},k);
   assert.equal(await pr.locator('.pts li:visible').count(),3,k+' prints three talking points');
   const pdf=(await pr.pdf({format:'Letter',preferCSSPageSize:true})).toString('latin1');assert.equal((pdf.match(/\/Type\s*\/Page\b(?!s)/g)||[]).length,1,k+' prints on one page')}
  await pr.close();
  const lp=await browser.newPage({viewport:{width:1440,height:900}});lp.on('pageerror',e=>errors.push('learn: '+e.message));
  await lp.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
  await lp.goto('http://127.0.0.1:8765/learn.html#l-duration',{waitUntil:'domcontentloaded'});
  await lp.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
  assert(await lp.locator('details.lx').count()>=50,'learn shows the lesson library');
  await lp.locator('#l-duration .lbody .lsay').waitFor({state:'visible'});
  assert(await lp.locator('#quiz .opt').count()>=2,'learn shows the practice quiz');
  await lp.close();
  const hs=await browser.newPage({viewport:{width:1440,height:900}});hs.on('pageerror',e=>errors.push('hot stocks: '+e.message));
  await hs.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
  await hs.goto('http://127.0.0.1:8765/hot-stocks.html',{waitUntil:'domcontentloaded'});
  await hs.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
  assert(await hs.locator('.hs').count()>=5,'hot stocks lists stocks');
  await hs.locator('.hs .open').first().click();
  await hs.locator('dialog.pane[open] .acts tr').first().waitFor({state:'visible'});
  assert(await hs.locator('dialog.pane[open] .tl li').count()>=1,'details pane shows pending news');
  await hs.keyboard.press('Escape');
  assert(!(await hs.locator('dialog.pane[open]').count()),'details pane closes');
  assert(await hs.locator('#buzz .hs').count()>=3,'hot stocks shows the social chatter list');
  await hs.locator('#buzz .hs .open').first().click();
  await hs.locator('dialog.pane[open] .warn li').first().waitFor({state:'visible'});
  await hs.keyboard.press('Escape');
  await hs.locator('#buzz .hs button.tk').first().click();
  await hs.locator('dialog.pane[open] h3:has-text("Price and ratings")').waitFor({state:'visible'});
  await hs.keyboard.press('Escape');
  await hs.close();
  const hq=await browser.newPage({viewport:{width:1440,height:900}});hq.on('pageerror',e=>errors.push('today: '+e.message));
  await hq.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
  await hq.goto('http://127.0.0.1:8765/index.html',{waitUntil:'domcontentloaded'});
  await hq.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
  assert(await hq.locator('.queue .att').count()>=3,'Today ranks what needs attention');
  assert(await hq.locator('.side nav a').count()>=12,'sidebar links every page');
  assert(await hq.locator('#clients .lens-card').count()>=8,'Today shows every client group');
  await hq.locator('#clients .lens-tabs button[data-k=next]').click();
  assert(await hq.locator('#clients .lens-card:visible').count()===await hq.locator('#clients .lens-card[data-cat=next]').count(),'category filter shows one category');
  await hq.locator('#clients .lens-tabs button[data-k=all]').click();
  assert(await hq.locator('#clients .lens-stat').count()>=6,'client groups show live numbers');
  assert(await hq.locator('#clients .lens-talk li').count()>=6,'client groups show conversation starters');
  await hq.close();
  assert.deepEqual(errors,[]);
  console.log('Local navigation and JavaScript smoke checks passed. External feeds intentionally blocked; live data not tested.');
 }finally{if(browser)await browser.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
