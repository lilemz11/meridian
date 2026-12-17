const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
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
  const charted=brief.locator('#tiles .tile:has(svg)');
  if(await charted.count()){await charted.first().click();await brief.locator('#detail').waitFor({state:'visible'})}
  for(const pg of ['brief.html','signals.html','markets.html','economy.html','politics.html','financial-policy.html','planning.html','industry.html','resource-atlas.html','learn.html']){
   for(const vp of [{width:1440,height:900},{width:390,height:844}]){
    const p=await browser.newPage({viewport:vp});p.on('pageerror',e=>errors.push(pg+': '+e.message));
    await p.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
    await p.goto('http://127.0.0.1:8765/'+pg,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
    assert(await p.locator('header.mbar [aria-current=page]').count()===1,pg+' marks its nav link');
    assert(await p.locator('#app section.block').count()>=2,pg+' renders its sections');
    assert(!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),pg+' has no sideways scroll at '+vp.width+'px');
    await p.close()}}
  for(const vp of [{width:1440,height:900},{width:390,height:844}]){
   const hq=await browser.newPage({viewport:vp});hq.on('pageerror',e=>errors.push('hq: '+e.message));
   await hq.route('**/*',route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'?route.continue():route.abort()});
   await hq.goto('http://127.0.0.1:8765/index.html',{waitUntil:'domcontentloaded'});
   await hq.waitForFunction(()=>document.getElementById('app').getAttribute('aria-busy')==='false',null,{timeout:15000});
   assert(await hq.locator('#queue .att').count()>=3,'HQ ranks what needs attention');
   assert.equal(await hq.locator('#dock a').count(),8,'HQ docks every department');
   assert(!(await hq.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),'HQ has no sideways scroll at '+vp.width+'px');
   await hq.close()}
  assert.deepEqual(errors,[]);
  console.log('Local navigation and JavaScript smoke checks passed. External feeds intentionally blocked; live data not tested.');
 }finally{if(browser)await browser.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
