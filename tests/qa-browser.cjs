/* End-to-end controls exercise the shipped app, not the debug mutation API. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const {createFailureArtifacts,readBundleHash}=require('../scripts/qa-failure-artifacts.cjs');
const failureArtifacts=createFailureArtifacts('browser');let bundleHash=null;
const {runExtraFlows}=require('./qa-extra-flows.cjs');
// Root enables this only after actual trusted audio probe and clean integration.
const includeAudio=true;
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
    // Observe the actual gallery renderer's accepted submission rather than
    // assuming that a changed select value also changed the displayed pose.
    // This wrapper does not replace drawing or wait on the GPU.
    await page.evaluate(()=>{
      const factory=window.SchoolRenderer;
      window.__qaGallery={drawn:0,attempted:0,latest:null};
      window.SchoolRenderer=Object.freeze({...factory,create(canvas,...args){
        const instance=factory.create(canvas,...args);
        if(canvas.parentElement?.id==='gallery-stage'&&typeof instance.renderFrame==='function'){
          const render=instance.renderFrame;
          instance.renderFrame=function(camera,actors,time){
            const status=render.call(this,camera,actors,time);
            __qaGallery.attempted++;
            if(status==='drawn'){
              __qaGallery.drawn++;
              __qaGallery.latest={id:actors[0]?.id,z:camera.z,y:camera.y,yaw:actors[0]?.yaw,walkBlend:actors[0]?.walkBlend,walkPressed:document.querySelector('#gallery-walk')?.getAttribute('aria-pressed'),mode:instance.mode,stats:instance.getRenderStats?.()?.actors??null};
            }
            return status;
          };
        }
        return instance;
      }});
    });
    await click(id('character-gallery-btn'));
    await id('gallery-stage').locator('canvas').waitFor({state:'visible'});
    assert.equal(await id('gallery-person').locator('option').count(),34,'Merged cast: all 33 previous actors plus Bolek');
    assert.equal(await id('gallery-person').getByRole('option',{name:'Bolek',exact:true}).count(),1);
    await id('gallery-person').selectOption({index: 4}); await id('gallery-zoom').selectOption('portrait');
    // A reduced-motion user gets a static pose, even with walk selected. Verify
    // both real accepted paths rather than requiring continuous motion for everyone.
    await click(id('gallery-walk')); assert.equal(await id('gallery-walk').getAttribute('aria-pressed'),'true');
    // The requested selected actor/portrait/walk must really reach the
    // renderer. Submission is not a measurement of physically displayed FPS.
    const expectedActor=await page.evaluate(()=>SchoolWorld.npcs[4].id);
    await page.waitForFunction(actor=>{const f=window.__qaGallery?.latest;return f?.id===actor&&Math.abs(f.z+.68)<1e-6&&f.walkPressed==='true'&&f.walkBlend===0;},expectedActor,{timeout:45000});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.waitForFunction(actor=>{
      const g=window.__qaGallery,frame=g?.latest;
      return g?.drawn>0&&frame?.id===actor&&Math.abs(frame.z-(-.68))<1e-6&&frame.walkBlend>.5;
    },expectedActor,{timeout:45000});
    const preview=await page.evaluate(()=>__qaGallery.latest);
    assert.equal(preview.mode,mode,'Controlled gallery path must exercise the same actual GPU backend');
    assert(preview.stats&&preview.stats.input===1&&preview.stats.drawn===1&&preview.stats.invalid===0,'Selected gallery actor must really be drawn');
    assert.equal(preview.stats.proofEnabled,false,'Gallery camera/preview must fail open for new conservative campus proof');
    console.log(`${name}: selected portrait and walk accepted by actual ${preview.mode} gallery renderer (1 actor drawn)`);
    assert(await id('gallery-error').isHidden()); await assertFit();
    await snapshot(page, name+'-gallery');
    await click(id('gallery-close')); await id('character-gallery').waitFor({state:'hidden'});
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await page.evaluate(()=>document.activeElement?.id),'character-gallery-btn');
    // Observe the actual shell-to-renderer standing metadata and counters
    // only after accepted live submissions (deferred attempts are not draws).
    await page.evaluate(()=>{
      const g=SchoolGame,render=g.renderer.renderFrame;
      window.__qaWorldFrames={drawn:0,latest:null};
      g.renderer.renderFrame=function(camera,people,time){
        const expected=g.player.getRenderStanding();
        const status=render.call(this,camera,people,time);
        if(status==='drawn'){
          __qaWorldFrames.drawn++;
          const stacked=SchoolWorld.stair?.stacked===true,stair=SchoolWorld.stair,floor=camera.floor;
          const zone=SchoolWorld.floorZones.find(q=>q.id===floor),physical=stacked?SchoolWorld.physical(camera):camera;
          // Independent live stance expectation: the current startup campus
          // has exact known projection, but the stair and buffered seam are
          // explicitly unproven. Do not query renderer proofEnabled to decide.
          const outsideShaft=!stacked||Math.abs(physical.x-stair.lowerX)>stair.width*.5+1||physical.z<stair.entryZ-1||physical.z>stair.exitZ+1;
          const stableChart=!!(zone&&(floor===0||floor===1)&&camera.x>=zone.minX&&camera.x<=zone.maxX&&camera.z>=zone.minZ&&camera.z<=zone.maxZ&&camera.y-zone.y>=1.40&&camera.y-zone.y<=1.90);
          const expectedProof=camera.renderStanding===true&&(!stacked||stableChart&&outsideShaft);
          __qaWorldFrames.latest={standing:camera.renderStanding,expected,stacked,expectedProof,floor,raw:{...camera},physical:{...physical},outsideShaft,
            population:people.length,expectedInput:stacked?people.length:people.filter(actor=>actor.floor===floor).length,stats:g.renderer.getRenderStats()?.actors??null};
        }
        return status;
      };
    });
    assert(await page.evaluate(()=>typeof window.SchoolProjectedVisibility?.create==='function'),'Selected projected proof module must load in the actual game entry');
    if (deep && !touch) await startWithoutFirstFrame(page);
    else await click(id('start-btn'));
    await id('hud').waitFor({state:'visible'});
    await page.waitForFunction(()=>SchoolGame.running && SchoolGame.renderer.mode);
    assert.equal(await id('touch-pad').isVisible(),touch);
    async function acceptedStanding(standing,after=0){
      await page.waitForFunction(({standing,after})=>{
        const log=window.__qaWorldFrames,frame=log?.latest;
        return log?.drawn>after&&frame?.standing===standing&&frame.expected===standing&&!!frame.stats;
      },{standing,after},{timeout:60000,polling:100});
      const result=await page.evaluate(()=>({...__qaWorldFrames.latest,sequence:__qaWorldFrames.drawn}));
      const a=result.stats,parts=['invalid','broadSkipped','frustumSkipped','wallSkipped','drawn'];
      for(const field of ['input',...parts])assert(Number.isInteger(a[field])&&a[field]>=0,`${name}: invalid actor counter ${field}`);
      assert(a.input>0&&a.input<=result.population,'Actor stats must represent actual game population');
      assert.equal(a.input,result.expectedInput,'Actor stats must match the actual visible-chart player population');
      if(result.stacked)assert.equal(a.input,result.population,'All occupied physical charts share the same visible actor scene');
      assert.equal(a.input,parts.reduce((sum,key)=>sum+a[key],0),'Actor counter conservation');
      assert.equal(a.invalid,0,'Authored campus actors must have valid coordinates');
      assert.equal(a.proofEnabled,result.expectedProof,'Visibility proof must match explicit stable standing chart and shaft exclusion');
      if(!result.expectedProof)assert.equal(a.frustumSkipped+a.wallSkipped,0,'Unproven visibility must not skip actors');
      return result;
    }
    let standing=await acceptedStanding(true);
    assert.equal(standing.stats.proofEnabled,true,'Actual initial upright spawn outside the shaft must exercise projected proof');
    console.log(`${name}: accepted standing actor input=${standing.stats.input}, broad=${standing.stats.broadSkipped}, frustum=${standing.stats.frustumSkipped}, wall=${standing.stats.wallSkipped}, drawn=${standing.stats.drawn}`);
    await snapshot(page, name+'-world');
    if (deep) {
      const before=await page.evaluate(()=>SchoolGame.player.getPose());
      const crouch=page.locator('.school-crouch-btn');
      if(touch)await crouch.tap();else {await id('game').focus();await page.keyboard.down('c');}
      try{
        const paused=await acceptedStanding(false,standing.sequence);
        assert(await page.evaluate(()=>SchoolGame.player.isCrouched()),'Actual crouch input required');
        assert.deepEqual(await page.evaluate(()=>SchoolGame.player.getPose()),before);
        standing=paused;
      }finally{if(touch)await crouch.tap();else await page.keyboard.up('c');}
      await acceptedStanding(true,standing.sequence);
      assert.deepEqual(await page.evaluate(()=>SchoolGame.player.getPose()),before,'Standing resume changed safe pose');
      console.log(`${name}: actual crouch disables conservative proof, standing resumes outside shaft; safe pose unchanged`);
      await require("./ui-journal-flow.cjs")({page,touch});
      await click(id('menu-btn')); await id('journal-tabs').waitFor({state:'visible'});
      await click(id('tab-settings'));
      await click(page.getByRole('button',{name:'Włącz szybkie przejście w atlasie',exact:true}));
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
  } catch(e) { await failureArtifacts.capture(page,{scenario:name,browser:browser.version(),backend:requestedBackend,bundleSha256:bundleHash,counts:{external:external.length,errors:errors.length}},e); console.error(`${name}: ${e.message}`); await snapshot(page,name+'-failure').catch(()=>{}); console.error(name,errors,external); throw e; }
  finally {await ctx.close();}
}
// Two tabs read an empty slot. Free play in A wins; stale school mode in B must
// not overwrite either progress or pose, even when B is closed. Use a second
// browser without WebGL to cover real Canvas fallback on the same user path.
async function testConflictAndFallback(url,{selected,standaloneUrl}={}) {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || undefined,
    headless:true, args:['--disable-webgl','--mute-audio']});
  const errors=[], external=[];let requests=0,lastPage=null,lastCase='canvas-setup';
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
    if(!['posture','direct','compact','activity','recovery','homework','timeline','audio','navigation','baked-navigation','graphics','stacked','schedule-continuity','gallery-accessibility','team-breaks'].includes(selected)){
    lastCase='canvas-save-conflict';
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
    lastCase='canvas-timed-learning';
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
    lastCase='canvas-support';
    const support=await observedContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'no-preference',locale:'pl-PL'});
    const staff=await support.newPage();
    await staff.goto(url);
    await staff.waitForFunction(()=>window.SchoolGame?.sim);
    assert.match(await staff.evaluate(()=>SchoolGame.renderer.mode),/^Canvas/);
    const supportFlow=require('./ui-support-flow.cjs');
    const beforeMeal=await supportFlow({page:staff});
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    await support.close();
    lastCase='canvas-denied-meal';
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
    if(!['direct','compact','activity','recovery','homework','timeline','audio','navigation','baked-navigation','graphics','stacked','schedule-continuity','gallery-accessibility','team-breaks'].includes(selected))for(const touch of [false,true]){
      lastCase=touch?'canvas-posture-touch':'canvas-posture-keyboard';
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
        lastCase=name;assert(entry,'Expected exact standalone bundle for offline cases');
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
        }catch(e){await failureArtifacts.capture(page,{scenario:name,browser:browser.version(),backend:'Canvas 3D',bundleSha256:bundleHash,counts:{external:external.length,errors:errors.length}},e);await snapshot(page,name+'-failure').catch(()=>{});console.error(name,errors,external);throw e;}
        finally{await context.close();}
      }
    }
    if(!selected||['activity','recovery','homework','timeline','audio','navigation','baked-navigation','graphics','stacked','schedule-continuity','gallery-accessibility','team-breaks'].includes(selected)){
      // All additional core scenarios share one isolation and observation
      // contract instead of duplicating browser lifecycle boilerplate.
      async function runCase({name,entry,touch=false,viewport,acceptDownloads=false,setupContext,setupPage,flow,after}){
        lastCase=name;assert(entry&&typeof flow==='function',`${name}: incomplete scenario definition`);
        const start=requests,context=await observedContext({viewport:viewport||(touch?{width:390,height:844}:{width:960,height:640}),
          isMobile:touch,hasTouch:touch,deviceScaleFactor:1,reducedMotion:'reduce',locale:'pl-PL',acceptDownloads},entry);
        let page;
        try{
          const releaseSetup=setupContext?await setupContext(context):null;
          page=await context.newPage();if(setupPage)await setupPage(page);
          await page.goto(entry);if(typeof releaseSetup==='function')await releaseSetup();await page.waitForFunction(()=>window.SchoolGame?.sim);assert.match(await page.evaluate(()=>SchoolGame.renderer.mode),/^Canvas/);
          const flowResult=await flow({page,touch,onEvidence:(stage,p)=>snapshot(p,`${name}-${stage}`)});
          if(after){await snapshot(page,name+'-before-reload');await after({page,touch});}
          assert.deepEqual(errors,[],`${name}: browser errors`);assert.deepEqual(external,[],`${name}: external requests`);
          await snapshot(page,name);console.log(`${name}: ${requests-start} observed local requests, no external requests or errors`);return flowResult;
        }catch(e){await failureArtifacts.capture(page,{scenario:name,browser:browser.version(),backend:'Canvas 3D',bundleSha256:bundleHash,counts:{external:external.length,errors:errors.length}},e);if(page)await snapshot(page,name+'-failure').catch(()=>{});console.error(name,errors,external);throw e;}
        finally{await context.close();}
      }
      await runExtraFlows({selected,root,tmp,url,standaloneUrl,runCase,includeAudio});
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log(`All Canvas paths: ${requests} local requests, ${external.length} external, ${errors.length} errors`);
  } catch(e){
    await failureArtifacts.capture(lastPage,{scenario:lastCase,browser:browser.version(),backend:'Canvas 3D',bundleSha256:bundleHash,counts:{external:external.length,errors:errors.length}},e);
    if(lastPage&&!lastPage.isClosed())await snapshot(lastPage,'canvas-failure').catch(()=>{});
    console.error('Canvas path failure',errors,external);throw e;
  } finally {await browser.close();}
}
(async()=>{
  let browser;
  try {
    const file = process.env.QA_BUNDLE || path.join(tmp, 'game.html');
    if (!process.env.QA_BUNDLE) execFileSync(process.env.PYTHON || (process.platform==='win32'?'python':'python3'), [path.join(root,'build_offline.py'),'--output',file], {stdio:'inherit'});
    bundleHash=readBundleHash(file);
    await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
    const selected = process.env.QA_CASE;
    if (selected && !['http-desktop','standalone-touch','dist-file','webgl1-file','conflict','posture','direct','compact','activity','recovery','homework','timeline','navigation','baked-navigation','graphics','stacked','schedule-continuity','gallery-accessibility','team-breaks',...(includeAudio?['audio']:[])].includes(selected)) throw new Error('Unknown QA_CASE: '+selected);
    if(!['conflict','posture','direct','compact','activity','recovery','homework','timeline','audio','navigation','baked-navigation','graphics','stacked','schedule-continuity','gallery-accessibility','team-breaks'].includes(selected)) {
      browser = await chromium.launch({executablePath:process.env.CHROME_PATH || undefined, headless:true,
        args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
      console.log(`Chromium ${browser.version()}`);
      if(!selected||selected==='http-desktop') await testEntry(browser,'http-desktop',`http://127.0.0.1:${server.address().port}/index.html`,false,true);
      if(!selected||selected==='standalone-touch') await testEntry(browser,'standalone-touch',pathToFileURL(file).href,true,true);
      if(!selected||selected==='dist-file') await testEntry(browser,'dist-file',pathToFileURL(path.join(dist,'index.html')).href,false,false);
      if(!selected||selected==='webgl1-file') await testEntry(browser,'webgl1-file',pathToFileURL(path.join(dist,'index.html')).href,false,false,'webgl1');
      await browser.close(); browser=null;
    }
    if(!selected||['conflict','posture','direct','compact','activity','recovery','homework','timeline','audio','navigation','baked-navigation','graphics','stacked','schedule-continuity','gallery-accessibility','team-breaks'].includes(selected)) await testConflictAndFallback(`http://127.0.0.1:${server.address().port}/index.html`,{selected,standaloneUrl:pathToFileURL(file).href});
  } finally {if(browser)await browser.close(); if(server.listening)await new Promise(ok=>server.close(ok)); fs.rmSync(tmp,{recursive:true,force:true});}
})().catch(err=>{failureArtifacts.report({scenario:'browser-setup',bundleSha256:bundleHash},err);console.error(err);process.exitCode=1;});
