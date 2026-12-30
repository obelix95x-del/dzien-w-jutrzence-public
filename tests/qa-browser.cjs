/* End-to-end controls exercise the shipped app, not the debug mutation API. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const root = path.resolve(process.env.QA_PROJECT || path.join(__dirname, '..'));
const dist = path.join(root, 'dist');
const types = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8' };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jutrzenka-qa-'));
const shots = process.env.QA_ARTIFACTS;
if (shots) fs.mkdirSync(shots, { recursive: true });

// Serve only known game assets from an ephemeral loopback port.
const publicFiles = new Map(fs.readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter(e => e.isFile()).map(e => { const p = path.join(e.parentPath, e.name); return ['/' + path.relative(dist, p).split(path.sep).join('/'), p]; }));
const server = http.createServer((req, res) => {
  const file = publicFiles.get(req.url === '/' ? '/index.html' : req.url);
  if (!file) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
async function snapshot(page, name) {
  if (shots) await page.screenshot({path: path.join(shots, `${name}.png`), timeout: 30000});
}
// Prove that discrete keyboard input is available as soon as the HUD appears,
// even if the browser has not yet scheduled the first world animation frame.
// This models a timing race exposed by the v15 hosted CI, rather than hiding it
// with a retry of the M shortcut. The actual user key is sent by Playwright.
async function startWithoutFirstFrame(page) {
  await page.evaluate(() => {
    const request = window.requestAnimationFrame, cancel = window.cancelAnimationFrame;
    let pending = null, captured = false, cancelled = false;
    const token = 2 ** 30;
    window.requestAnimationFrame = function (callback) {
      if (!captured) { captured = true; pending = callback; return token; }
      return request.call(window, callback);
    };
    window.cancelAnimationFrame = function (id) {
      if (id === token) { cancelled = true; pending = null; return; }
      return cancel.call(window, id);
    };
    window.__qaStartupFrame = {
      get captured() { return captured; },
      release() {
        window.requestAnimationFrame = request; window.cancelAnimationFrame = cancel;
        if (pending && !cancelled) request.call(window, pending);
        delete window.__qaStartupFrame;
      },
    };
  });
  try {
    await page.locator('#start-btn').click();
    await page.locator('#hud').waitFor({state:'visible'});
    assert(await page.evaluate(()=>window.__qaStartupFrame?.captured), 'Fixture must hold a real animation callback');
    await page.locator('#game').focus();
    await page.keyboard.press('m');
    await page.locator('#sheet-atlas').waitFor({state:'visible', timeout:5000});
  } finally { await page.evaluate(()=>window.__qaStartupFrame?.release()); }
  await page.locator('#close-menu').click();
  await page.locator('#menu-modal').waitFor({state:'hidden'});
  console.log('Keyboard startup: single M opens Atlas while first animation frame is held');
}
async function testEntry(browser, name, url, touch, deep, requestedBackend='webgl2') {
  const ctx = await browser.newContext({viewport: touch ? {width: 390, height: 844} : {width: 960, height: 640},
    isMobile: touch, hasTouch: touch, deviceScaleFactor: 1, reducedMotion: 'reduce', locale: 'pl-PL'});
  const page = await ctx.newPage();
  page.setDefaultTimeout(45000);
  // Software GPU queues can take longer to drain on navigation under load.
  // Keep the 5s deterministic startup and normal 45s control assertions.
  page.setDefaultNavigationTimeout(120000);
  const errors = [], external = [], requests = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', req => errors.push(`Failed: ${req.url()} (${req.failure()?.errorText})`));
  page.on('response', r => {if (r.status() >= 400) errors.push(`HTTP ${r.status()}: ${r.url()}`);});
  page.on('request', req => requests.push(req.url()));
  if(requestedBackend==='webgl1')await page.addInitScript(()=>{
    // Simulate an unavailable WebGL2 context; the actual WebGL1 driver and
    // renderer still compile/draw real frames. This is not an older-device test.
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:get.call(this,type,...args);};
  });
  // Observe durable simulation writes without replacing storage semantics.
  await page.addInitScript(()=>{
    const write=Storage.prototype.setItem;
    window.__qaSaveWrites=[];
    Storage.prototype.setItem=function(key,value){
      const result=write.call(this,key,value);
      if(key==='szkola-jutrzenka.sim.v2') window.__qaSaveWrites.push(String(value));
      return result;
    };
  });
  await ctx.route('**/*', route => {
    const u = new URL(route.request().url());
    if ((u.protocol === 'file:' && url.startsWith('file:')) ||
        (u.protocol === 'http:' && u.origin === new URL(url).origin) ||
        ['data:', 'blob:'].includes(u.protocol)) return route.continue();
    external.push(u.href); return route.abort();
  });
  const click = async target => touch ? target.tap() : target.click();
  const id = s => page.locator('#' + s);
  const ready = () => page.waitForFunction(() => window.SchoolGame?.renderer?.mode);
  const assertFit = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${name}: horizontal overflow`);
  try {
    if (url.startsWith('file:')) await ctx.setOffline(true);
    await page.goto(url); await ready();
    const mode = await page.evaluate(() => SchoolGame.renderer.mode);
    console.log(`${name}: opened ${mode}`);
    assert.equal(mode,requestedBackend==='webgl1'?'WebGL 1':'WebGL 2','Requested GPU path must render, not silently use another backend');
    await assertFit(); await snapshot(page, name+'-home');
    assert(await id('start-btn').isVisible());
    await click(id('character-gallery-btn'));
    await id('gallery-stage').locator('canvas').waitFor({state:'visible'});
    assert.equal(await id('gallery-person').locator('option').count(), 33);
    await id('gallery-person').selectOption({index: 4}); await id('gallery-zoom').selectOption('portrait');
    await click(id('gallery-walk')); assert.equal(await id('gallery-walk').getAttribute('aria-pressed'),'true');
    assert(await id('gallery-error').isHidden()); await assertFit();
    await snapshot(page, name+'-gallery');
    await click(id('gallery-close')); await id('character-gallery').waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>document.activeElement?.id),'character-gallery-btn');
    if (deep && !touch) await startWithoutFirstFrame(page);
    else await click(id('start-btn'));
    await id('hud').waitFor({state:'visible'});
    await page.waitForFunction(()=>SchoolGame.running && SchoolGame.renderer.mode);
    assert.equal(await id('touch-pad').isVisible(),touch);
    await snapshot(page, name+'-world');
    if (deep) {
      await require("./ui-journal-flow.cjs")({page,touch});
      await click(id('menu-btn')); await id('journal-tabs').waitFor({state:'visible'});
      await click(id('tab-settings'));
      await click(page.getByRole('button',{name:'Włącz pomoc w dojściu',exact:true}));
      await click(id('tab-atlas'));
      await id('room-filter').fill('matematyka');
      await click(page.getByRole('button',{name:'Przejdź do: Matematyka',exact:true}));
      await id('interact-btn').waitFor({state:'visible'});
      await click(id('interact-btn')); await id('lesson-picker').waitFor({state:'visible'});
      await click(id('lesson-picker').locator('button').first());
      await click(page.getByRole('button',{name:'Szybki test',exact:true}));
      await page.evaluate(()=>window.__qaSaveWrites.length=0);
      let questions = 0;
      do {
        assert(questions++ < 10, 'Quiz did not terminate');
        assert.equal(await id('answers').locator('button').count(),4);
        if(touch) await click(id('answers').locator('button').first()); else await page.keyboard.press('a');
        await id('feedback').locator('strong').waitFor({state:'visible'});
        await click(id('answer-actions').locator('button'));
      } while (await id('answers').count());
      assert(questions>=3); await id('finish-actions').waitFor({state:'visible'});
      const writes=await page.evaluate(()=>window.__qaSaveWrites.map(JSON.parse));
      assert.equal(writes.length,1,'Scheduled lesson must commit grade and schedule together once');
      assert.equal(writes[0].phase,'break');
      assert.equal(writes[0].attendance['1|0'],true);
      assert.equal(writes[0].grades.length,1);
      assert.equal(Object.keys(writes[0].homework).length,1);
      assert.equal(writes[0].xp,12);
      await click(id('finish-actions').getByRole('button',{name:'Dziennik'}));
      await assertFit(); await snapshot(page,name+'-journal');
      const stats = () => page.evaluate(() => {const s=SchoolGame.sim.getStats();return [s.completedCount,s.xp,s.grades.length];});
      const saved = await stats(); assert(saved[0] > 0 && saved[1] > 0 && saved[2] > 0, 'Lesson was not recorded');
      await page.reload(); await ready(); await id('continue-btn').waitFor({state:'visible'});
      await click(id('continue-btn')); assert.deepEqual(await stats(),saved,'Progress changed after resuming');
      console.log(`${name}: ${mode}, ${questions} quiz questions + 1 atomic save, save/resume ${saved.join('/')}`);
    } else console.log(`${name}: ${mode}, boot, gallery, play`);
    assert.deepEqual(external, [], 'External resource requests'); assert.deepEqual(errors, [], 'Browser errors');
    console.log(`${name}: ${requests.length} requests (including reloads), ${external.length} external, ${errors.length} errors`);
    if(name==='standalone-touch') assert(requests.includes(url) && requests.every(x=>x===url||x.startsWith('data:')||x.startsWith('blob:')),'Standalone loaded an extra resource');
  } catch(e) { console.error(`${name}: ${e.message}`); await snapshot(page,name+'-failure').catch(()=>{}); console.error(name,errors,external); throw e; }
  finally {await ctx.close();}
}
// Two tabs read an empty slot. Free play in A wins; stale school mode in B must
// not overwrite either progress or pose, even when B is closed. Use a second
// browser without WebGL to cover real Canvas fallback on the same user path.
async function testConflictAndFallback(url,{selected,standaloneUrl}={}) {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || undefined,
    headless:true, args:['--disable-webgl','--mute-audio']});
  const errors=[], external=[];let requests=0,lastPage=null;
  try {
    console.log(`Chromium ${browser.version()}; actual Canvas paths (WebGL disabled)`);
    async function observedContext(options,entryUrl=url){
      const context=await browser.newContext(options);
      context.on('page',p=>{
        lastPage=p;
        p.setDefaultTimeout(45000);p.setDefaultNavigationTimeout(120000);
        p.on('pageerror',e=>errors.push(String(e)));
        p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
      });
      context.on('request',()=>requests++);
      context.on('requestfailed',req=>errors.push(`Failed: ${req.url()} (${req.failure()?.errorText})`));
      context.on('response',r=>{if(r.status()>=400)errors.push(`HTTP ${r.status()}: ${r.url()}`);});
      const offline=entryUrl.startsWith('file:');
      if(offline)await context.setOffline(true);
      await context.route('**/*',route=>{
        const u=new URL(route.request().url());
        const local=offline?u.href===entryUrl:u.origin===new URL(entryUrl).origin;
        if(local||['data:','blob:'].includes(u.protocol))return route.continue();
        external.push(u.href);return route.abort();
      });
      return context;
    }
    if(!['posture','direct','compact'].includes(selected)){
    const ctx=await observedContext({viewport:{width:720,height:540},reducedMotion:'reduce'});
    const b=await ctx.newPage(), a=await ctx.newPage();
    for (const p of [b,a]) {await p.goto(url); await p.waitForFunction(()=>window.SchoolGame?.sim);}
    assert.match(await a.evaluate(()=>SchoolGame.renderer.mode),/^Canvas/);
    await a.locator('#free-btn').click();
    // Opening the journal is also a real check that the fallback renders and handles input.
    await a.locator('#menu-btn').click(); await a.locator('#tab-settings').click();
    // Save a clearly different camera position; leave A on its title screen so
    // a periodic pose write cannot race the assertions below.
    await a.getByRole('button',{name:'Zobacz budynek',exact:true}).click();
    await a.locator('#menu-btn').click(); await a.locator('#tab-settings').click();
    await a.getByRole('button',{name:'Powrót do ekranu startowego',exact:true}).click();
    const raw = p=>p.evaluate(()=>localStorage.getItem(SchoolSim.storageKey));
    const saved=await raw(a); assert.equal(JSON.parse(saved).mode,'free');
    await b.bringToFront(); const stablePose=await b.evaluate(()=>localStorage.getItem('jutrzenkaPose'));
    assert(stablePose, 'No pose saved by the first tab');
    await b.locator('#start-btn').click();
    await b.waitForFunction(()=>SchoolGame.sim.persistence==='conflict');
    await b.locator('#hud-save-status').waitFor({state:'visible'});
    await b.locator('#menu-btn').click(); assert.match(await b.locator('#journal-save-status').innerText(),/innej karcie/i);
    assert.equal(await raw(b),saved);
    await b.reload(); await b.locator('#continue-btn').waitFor({state:'visible'});
    assert.equal(await raw(b),saved); assert.equal(await b.evaluate(()=>localStorage.getItem('jutrzenkaPose')),stablePose);
    await b.locator('#continue-btn').click(); assert.equal(await b.evaluate(()=>SchoolGame.sim.state.mode),'free');
    assert.deepEqual(errors,[]);
    console.log('Canvas fallback: two real tabs, stale write blocked, warning visible, progress and pose preserved on reload.');
    await ctx.close();
    // Virtual-time lesson scenario requires a fresh context: installed fake
    // clock is deliberately isolated from all ordinary gameplay timing tests.
    const learningContext=await observedContext({viewport:{width:720,height:540},reducedMotion:'reduce'});
    const lesson=await learningContext.newPage();
    await lesson.goto(url);
    await lesson.waitForFunction(()=>window.SchoolGame?.sim);
    assert.match(await lesson.evaluate(()=>SchoolGame.renderer.mode),/^Canvas/);
    await require('./ui-learning-flow.cjs')({page:lesson,touch:false});
    assert.deepEqual(errors,[]);
    await learningContext.close();
    // Fresh touch-enabled Canvas profile: extend the real scheduled-day path
    // through upstream meal and moving support-staff interactions.
    const support=await observedContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'no-preference',locale:'pl-PL'});
    const staff=await support.newPage();
    await staff.goto(url);
    await staff.waitForFunction(()=>window.SchoolGame?.sim);
    assert.match(await staff.evaluate(()=>SchoolGame.renderer.mode),/^Canvas/);
    const supportFlow=require('./ui-support-flow.cjs');
    const beforeMeal=await supportFlow({page:staff});
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    await support.close();
    const deniedContext=await observedContext({viewport:{width:720,height:540},reducedMotion:'reduce'});
    // The test context receives only our own synthetic save produced above;
    // the real app consumes it through its normal load/Continue flow.
    await deniedContext.addInitScript(({saved,origin})=>{
      // Initial about:blank has no authorized Storage origin. Seed only the
      // explicitly served test document before its deferred game scripts.
      if(location.origin===origin)localStorage.setItem('szkola-jutrzenka.sim.v2',saved);
    },{saved:beforeMeal,origin:new URL(url).origin});
    const denied=await deniedContext.newPage();
    await denied.goto(url);
    await denied.waitForFunction(()=>window.SchoolGame?.sim);
    await supportFlow.deniedMeal({page:denied,beforeMeal});
    assert.deepEqual(errors,[]);
    await deniedContext.close();
    }
    // Incoming-v17.1 posture controls: separate fresh profiles keep prior
    // learning and synthetic denial clocks/storage from leaking into tests.
    if(!['direct','compact'].includes(selected))for(const touch of [false,true]){
      const posture=await observedContext({viewport:touch?{width:390,height:844}:{width:960,height:640},
        isMobile:touch,hasTouch:touch,deviceScaleFactor:1,reducedMotion:'reduce',locale:'pl-PL'});
      const page=await posture.newPage();await page.goto(url);
      await page.waitForFunction(()=>window.SchoolGame?.sim);
      assert.match(await page.evaluate(()=>SchoolGame.renderer.mode),/^Canvas/);
      await require('./ui-posture-flow.cjs')({page,touch});
      await posture.close();
    }
    if(!selected||['direct','compact'].includes(selected)){
      // Direct study and the existing 3D option share the same simulation.
      // Isolated profiles include the exact downloadable file with networking
      // disabled; the HTTP paths verify the actual split source entry point.
      const direct=require('./ui-direct-flow.cjs');
      const day=require('./ui-direct-day-flow.cjs');
      const seated=require('./ui-seated-direct-flow.cjs');
      const cases=selected==='compact'?[
        {name:'compact-full-day-http',fn:day,touch:false,entry:url},
        {name:'compact-free-duplicate-file',fn:day,touch:true,entry:standaloneUrl,duplicate:true},
        {name:'compact-unattended-synthetic',fn:day.skippedFixture,touch:false,entry:url},
      ]:[
        {name:'direct-desktop',fn:direct,touch:false,entry:url},
        {name:'direct-touch-offline',fn:direct,touch:true,entry:standaloneUrl},
        {name:'direct-full-day',fn:day,touch:false,entry:url},
        {name:'direct-free-duplicate',fn:day,touch:true,duplicate:true,entry:url},
        {name:'direct-seated-offline',fn:seated,touch:true,entry:standaloneUrl},
      ];
      // Always preserve the explicit synthetic unattended-slot check in the
      // default CI matrix. It is not a user completion path.
      if(!selected)cases.push({name:'compact-unattended-synthetic',fn:day.skippedFixture,touch:false,entry:url});
      for(const {name,fn,touch,entry,duplicate=false} of cases){
        assert(entry,'Expected exact standalone bundle for offline cases');
        const start=requests;
        const context=await observedContext({viewport:touch?{width:390,height:844}:{width:960,height:640},
          isMobile:touch,hasTouch:touch,deviceScaleFactor:1,reducedMotion:'reduce',locale:'pl-PL'},entry);
        const page=await context.newPage();
        try{
          await page.goto(entry);await page.waitForFunction(()=>window.SchoolGame?.sim);
          assert.match(await page.evaluate(()=>SchoolGame.renderer.mode),/^Canvas/);
          await fn({page,touch,duplicate,onSchedule:(stage,p)=>snapshot(p,`${name}-${stage}`)});
          if(entry.startsWith('file:')){
            // Exercise the real packaged document's own durable resume after
            // direct study. The posture helper's synthetic pagehide assertion
            // alone would not prove browser navigation/restore behavior.
            const before=await page.evaluate(()=>({sim:JSON.parse(JSON.stringify(SchoolGame.sim.state)),pose:SchoolGame.player.getPose()}));
            await page.reload();await page.locator('#continue-btn').waitFor({state:'visible'});
            assert.equal(await page.evaluate(()=>SchoolGame.sim.persistence),'saved',`${name}: standalone progress not durably restored`);
            assert.deepEqual(await page.evaluate(()=>SchoolGame.sim.state),before.sim);
            assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('jutrzenkaPose'))),before.pose);
            await page.locator('#continue-btn').tap();await page.locator('#hud').waitFor({state:'visible'});
            assert.deepEqual(await page.evaluate(()=>SchoolGame.player.getPose()),before.pose);
            console.log(`${name}: actual standalone reload/Continue preserves exact simulation and safe standing pose`);
          }
          assert.deepEqual(errors,[],`${name}: page/console/request errors`);
          assert.deepEqual(external,[],`${name}: unexpected request`);
          await snapshot(page,name);
          console.log(`${name}: ${requests-start} observed local requests, ${entry.startsWith('file:')?'offline standalone':'HTTP'}, no external requests or errors`);
        }catch(e){await snapshot(page,name+'-failure').catch(()=>{});console.error(name,errors,external);throw e;}
        finally{await context.close();}
      }
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log(`All Canvas paths: ${requests} local requests, ${external.length} external, ${errors.length} errors`);
  } catch(e){
    if(lastPage&&!lastPage.isClosed())await snapshot(lastPage,'canvas-failure').catch(()=>{});
    console.error('Canvas path failure',errors,external);throw e;
  } finally {await browser.close();}
}
(async()=>{
  let browser;
  try {
    const file = process.env.QA_BUNDLE || path.join(tmp, 'game.html');
    if (!process.env.QA_BUNDLE) execFileSync(process.env.PYTHON || (process.platform==='win32'?'python':'python3'), [path.join(root,'build_offline.py'),'--output',file], {stdio:'inherit'});
    await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
    const selected = process.env.QA_CASE;
    if (selected && !['http-desktop','standalone-touch','dist-file','webgl1-file','conflict','posture','direct','compact'].includes(selected)) throw new Error('Unknown QA_CASE: '+selected);
    if(!['conflict','posture','direct','compact'].includes(selected)) {
      browser = await chromium.launch({executablePath:process.env.CHROME_PATH || undefined, headless:true,
        args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
      console.log(`Chromium ${browser.version()}`);
      if(!selected||selected==='http-desktop') await testEntry(browser,'http-desktop',`http://127.0.0.1:${server.address().port}/index.html`,false,true);
      if(!selected||selected==='standalone-touch') await testEntry(browser,'standalone-touch',pathToFileURL(file).href,true,true);
      if(!selected||selected==='dist-file') await testEntry(browser,'dist-file',pathToFileURL(path.join(dist,'index.html')).href,false,false);
      if(!selected||selected==='webgl1-file') await testEntry(browser,'webgl1-file',pathToFileURL(path.join(dist,'index.html')).href,false,false,'webgl1');
      await browser.close(); browser=null;
    }
    if(!selected||['conflict','posture','direct','compact'].includes(selected)) await testConflictAndFallback(`http://127.0.0.1:${server.address().port}/index.html`,{selected,standaloneUrl:pathToFileURL(file).href});
  } finally {if(browser)await browser.close(); if(server.listening)await new Promise(ok=>server.close(ok)); fs.rmSync(tmp,{recursive:true,force:true});}
})().catch(err=>{console.error(err);process.exitCode=1;});
