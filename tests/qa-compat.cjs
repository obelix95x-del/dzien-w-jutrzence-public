/* Independent cross-engine keyboard/portable-entry smoke. This is not a
 * replacement for the Chromium touch/WebGL/Canvas matrix.
 * Example: QA_COMPAT_ENGINE=firefox node tests/qa-compat.cjs */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');
const pw=require('playwright-core');
const root=path.resolve(process.env.QA_PROJECT || path.join(__dirname,'..'));
const dist=path.join(root,'dist');
const engine=process.env.QA_COMPAT_ENGINE || 'chromium';
const which=process.env.QA_COMPAT_CASE || 'both';
const forcedCanvas=process.env.QA_COMPAT_FORCE_CANVAS==='1';
const extended=process.env.QA_COMPAT_EXTENDED==='1';
const stacked=process.env.QA_COMPAT_STACKED==='1';
assert(['chromium','firefox','webkit'].includes(engine));
assert(['both','http','standalone'].includes(which));
assert(!forcedCanvas||engine==='chromium','Chromium is required for the explicit --disable-webgl fixture');
assert(!(extended||stacked)||which==='both','Additional compatibility runs preserve both original entry paths');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'jutrzenka-compat-'));
const files=new Map(fs.readdirSync(dist,{recursive:true,withFileTypes:true}).filter(x=>x.isFile())
  .map(x=>{const p=path.join(x.parentPath,x.name);return ['/'+path.relative(dist,p).split(path.sep).join('/'),p]}));
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css'};
const server=http.createServer((req,res)=>{
  const file=files.get(req.url==='/'?'/index.html':req.url);
  if(!file){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
});
const report={engine,forcedCanvas,extended,stacked,version:null,bundleSha256:null,scenarios:[],failed:null};
async function flow(browser,name,url,offline){
  const ctx=await browser.newContext({viewport:{width:960,height:640},deviceScaleFactor:1,reducedMotion:'reduce',locale:'pl-PL'});
  const errors=[],external=[],requests=[];
  const id=name=>page.locator('#'+name),button=name=>page.getByRole('button',{name,exact:true});
  const page=await ctx.newPage();page.setDefaultTimeout(45000);page.setDefaultNavigationTimeout(120000);
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('requestfailed',q=>errors.push(`${q.url()}: ${q.failure()?.errorText}`));
  page.on('response',r=>{if(r.status()>=400)errors.push(`HTTP ${r.status()}: ${r.url()}`);});
  page.on('request',q=>requests.push(q.url()));
  await ctx.route('**/*',route=>{
    const u=new URL(route.request().url());
    const local=offline?u.href===url:u.origin===new URL(url).origin;
    if(local||['blob:','data:'].includes(u.protocol))return route.continue();
    external.push(u.href);return route.abort();
  });
  try{
    if(offline)await ctx.setOffline(true);
    // Do not retry failed file navigation with internet enabled. An engine that
    // cannot run this exact local offline scenario is reported as a failure.
    await page.goto(url);await page.waitForFunction(()=>window.SchoolGame?.renderer?.mode);
    const renderer=await page.evaluate(()=>SchoolGame.renderer.mode);
    assert.match(renderer,/^(WebGL [12]|Canvas 3D)$/,'No working renderer');
    if(forcedCanvas)assert.equal(renderer,'Canvas 3D');
    await id('character-gallery-btn').click();await id('gallery-stage').locator('canvas').waitFor({state:'visible'});
    assert.equal(await id('gallery-person').locator('option').count(),34,'Merged cast: all 33 previous actors plus Bolek');
    assert.equal(await id('gallery-person').getByRole('option',{name:'Bolek',exact:true}).count(),1);
    await id('gallery-person').selectOption({index:1});
    assert(await id('gallery-error').isHidden(),'Gallery renderer failed');
    await id('gallery-close').click();await id('character-gallery').waitFor({state:'hidden'});
    await id('start-btn').click();await id('hud').waitFor({state:'visible'});
    await id('game').focus();await page.keyboard.press('m');await id('sheet-atlas').waitFor({state:'visible'});
    await id('atlas-fast-travel').check();await id('room-filter').fill('matematyka');
    await button('Przejdź do: Matematyka').click();await id('interact-btn').waitFor({state:'visible'});
    await id('interact-btn').click();await id('lesson-picker').locator('button').first().click();await button('Szybki test').click();
    let questions=0;
    while(await id('answers').count()){
      assert(questions++<10);await page.keyboard.press('a');await id('feedback').locator('strong').waitFor({state:'visible'});
      await id('answer-actions').locator('button').click();
    }
    assert.equal(questions,3);await id('finish-actions').waitFor({state:'visible'});
    const snapshot=()=>page.evaluate(()=>{const sim=SchoolGame.sim,s=sim.getStats();return {xp:s.xp,completed:s.completedCount,phase:s.phase,persistence:sim.persistence};});
    const before=await snapshot();assert.equal(before.xp,12);assert.equal(before.completed,1);assert.equal(before.phase,'break');
    const status=before.persistence;
    let behavior;
    if(status==='saved'){
      await page.reload();await id('continue-btn').waitFor({state:'visible'});await id('continue-btn').click();
      assert.deepEqual(await snapshot(),before);behavior='durable reload verified';
    }else if(offline&&status==='unavailable'){
      // file:// storage behavior is browser-specific. A viable volatile fallback
      // is reported honestly, not as a successful durable save.
      await id('finish-actions').getByRole('button',{name:'Dziennik'}).click();await id('journal-save-status').waitFor({state:'visible'});
      assert.match(await id('journal-save-status').innerText(),/Pamięć przeglądarki jest niedostępna/i);
      await page.reload();await id('start-btn').waitFor({state:'visible'});assert.equal((await snapshot()).completed,0);
      behavior='volatile-only local file confirmed; durable save unavailable';
    }else throw new Error(`Unexpected persistence status on ${name}: ${status}`);
    assert.deepEqual(errors,[],'Browser/request errors');assert.deepEqual(external,[],'External app request');
    report.scenarios.push({name,renderer,offline,persistence:behavior,questions,requests:requests.length,external:external.length,errors:errors.length});
    console.log(JSON.stringify(report.scenarios.at(-1)));
  }catch(err){console.error(`${name} failed`,errors,external);throw err;}
  finally{await ctx.close();}
}
// Additional desktop cross-engine workflows. Unlike the basic smoke this
// includes explicitly synthetic fixture seeds and adversarial callbacks from
// the existing helpers, but the learning/download/import controls are real.
async function extraFlow(browser,{name,url,offline,setup,exercise,after,fixture,acceptDownloads=false}){
  const ctx=await browser.newContext({viewport:{width:960,height:640},deviceScaleFactor:1,reducedMotion:'reduce',locale:'pl-PL',acceptDownloads});
  const errors=[],external=[],requests=[];
  try{
    const page=await ctx.newPage();page.setDefaultTimeout(45000);page.setDefaultNavigationTimeout(120000);
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    page.on('requestfailed',q=>errors.push(`${q.url()}: ${q.failure()?.errorText}`));
    page.on('response',r=>{if(r.status()>=400)errors.push(`HTTP ${r.status()}: ${r.url()}`);});
    page.on('request',q=>requests.push(q.url()));
    if(offline)await ctx.setOffline(true);
    await ctx.route('**/*',route=>{
      const u=new URL(route.request().url());
      const local=offline?u.href===url:u.origin===new URL(url).origin;
      if(local||['blob:','data:'].includes(u.protocol))return route.continue();
      external.push(u.href);return route.abort();
    });
    const releaseSetup=setup?await setup(ctx):null;
    await page.goto(url);if(typeof releaseSetup==='function')await releaseSetup();await page.waitForFunction(()=>window.SchoolGame?.renderer?.mode);
    const renderer=await page.evaluate(()=>SchoolGame.renderer.mode);
    assert.match(renderer,/^(WebGL [12]|Canvas 3D)$/);if(forcedCanvas)assert.equal(renderer,'Canvas 3D');
    await exercise({page,touch:false});if(after)await after({page,touch:false});
    assert.equal(await page.evaluate(()=>SchoolGame.sim.persistence),'saved',`${name}: durable progress unavailable`);
    assert.deepEqual(errors,[],`${name}: browser/request errors`);assert.deepEqual(external,[],`${name}: external app requests`);
    report.scenarios.push({name,renderer,offline,persistence:'durable reload verified',fixture,requests:requests.length,external:external.length,errors:errors.length});
    console.log(JSON.stringify(report.scenarios.at(-1)));
  }catch(err){console.error(`${name} failed`,errors,external);throw err;}finally{await ctx.close();}
}
async function extendedFlows(browser,httpUrl,fileUrl){
  const get=name=>require(path.join(root,'tests',name));
  const direct=get('ui-direct-day-flow.cjs'),recovery=get('ui-save-recovery-flow.cjs'),homework=get('ui-homework-overview-flow.cjs');
  const {seedSave,verifyDurable}=get('qa-extra-flows.cjs');
  const initialRaw='\ud800broken\x00\udc00';
  const legacyRaw=JSON.stringify({version:1,day:1,grades:[{day:1,subject:'math',lessonId:'historical-fictional-topic',correct:1,total:2}]});
  const current=homework.makeFixture(root);assert(typeof current==='string'&&current.length>0);
  const cases=[
    {name:'extended-direct-full-day-http',url:httpUrl,offline:false,exercise:direct,fixture:'actual five direct slots and four breaks; no seeded save'},
    {name:'extended-protected-recovery-offline',url:fileUrl,offline:true,acceptDownloads:true,
      setup:ctx=>seedSave(ctx,fileUrl,{current:initialRaw,legacy:legacyRaw}),exercise:args=>recovery({...args,initialRaw,legacyRaw}),after:verifyDurable,
      fixture:'synthetic protected raw keys and adversarial stale reads; actual download/file choice/confirmed adoption'},
    {name:'extended-bounded-homework-offline',url:fileUrl,offline:true,
      setup:ctx=>seedSave(ctx,fileUrl,{current,legacy:legacyRaw}),exercise:homework,after:verifyDurable,
      fixture:'synthetic canonical historical ledger and stale controls; actual bounded homework completions/readback'}
  ];
  // Independent contexts remain independently useful, but a failure is
  // never counted as a pass or hidden by a later successful scenario.
  report.extendedFailures=[];
  for(const definition of cases){
    try{await extraFlow(browser,definition);}catch(err){report.extendedFailures.push({name:definition.name,reason:String(err)});}
  }
  if(report.extendedFailures.length)throw Error(`Extended compatibility failed: ${report.extendedFailures.map(x=>x.name).join(', ')}`);
}

(async()=>{
  let browser;
  try{
    const options={headless:true};
    if(process.env.QA_COMPAT_EXECUTABLE)options.executablePath=process.env.QA_COMPAT_EXECUTABLE;
    if(engine==='chromium') options.args=forcedCanvas?['--disable-webgl','--mute-audio']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'];
    try{browser=await pw[engine].launch(options);}catch(err){
      throw new Error(`${engine} launch unavailable. Install its matching Playwright browser and platform dependencies before claiming compatibility. ${err.message}`);
    }
    report.version=browser.version();console.log(`${engine} ${report.version}; no touch emulation is claimed`);
    const file=path.resolve(process.env.QA_BUNDLE||path.join(temp,'game.html'));
    if(!process.env.QA_BUNDLE)execFileSync(process.env.PYTHON||(process.platform==='win32'?'python':'python3'),[path.join(root,'build_offline.py'),'--output',file],{stdio:'inherit'});
    report.bundleSha256=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
    if(which!=='standalone')await flow(browser,'http',`http://127.0.0.1:${server.address().port}/index.html`,false);
    if(which!=='http')await flow(browser,'standalone',pathToFileURL(file).href,true);
    if(extended)await extendedFlows(browser,`http://127.0.0.1:${server.address().port}/index.html`,pathToFileURL(file).href);
    if(stacked)await extraFlow(browser,{name:'stacked-manual-stairs-offline',url:pathToFileURL(file).href,offline:true,
      exercise:require(path.join(root,'tests','ui-stacked-stairs-flow.cjs')),
      fixture:'actual keyboard route selection, guide approach, manual W ascent/descent and real mid-stair reload; outer-frame observer only, no debug teleport'});
    assert.equal(report.scenarios.length,(extended?5:which==='both'?2:1)+(stacked?1:0));
  }catch(err){report.failed=String(err);throw err;}
  finally{
    await browser?.close();if(server.listening)await new Promise(ok=>server.close(ok));
    if(process.env.QA_COMPAT_JSON)fs.writeFileSync(process.env.QA_COMPAT_JSON,JSON.stringify(report,null,2));
    fs.rmSync(temp,{recursive:true,force:true});
  }
})().catch(err=>{console.error(err);process.exitCode=1;});
