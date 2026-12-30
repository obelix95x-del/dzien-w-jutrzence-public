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
async function testEntry(browser, name, url, touch, deep) {
  const ctx = await browser.newContext({viewport: touch ? {width: 390, height: 844} : {width: 960, height: 640},
    isMobile: touch, hasTouch: touch, deviceScaleFactor: 1, reducedMotion: 'reduce', locale: 'pl-PL'});
  const page = await ctx.newPage();
  page.setDefaultTimeout(45000);
  const errors = [], external = [], requests = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', req => errors.push(`Failed: ${req.url()} (${req.failure()?.errorText})`));
  page.on('response', r => {if (r.status() >= 400) errors.push(`HTTP ${r.status()}: ${r.url()}`);});
  page.on('request', req => requests.push(req.url()));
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
    assert.match(mode, /^WebGL/, 'GPU path must render, not silently use the CPU fallback');
    await assertFit(); await snapshot(page, name+'-home');
    assert(await id('start-btn').isVisible());
    await click(id('character-gallery-btn'));
    await id('gallery-stage').locator('canvas').waitFor({state:'visible'});
    assert.equal(await id('gallery-person').locator('option').count(), 29);
    await id('gallery-person').selectOption({index: 4}); await id('gallery-zoom').selectOption('portrait');
    await click(id('gallery-walk')); assert.equal(await id('gallery-walk').getAttribute('aria-pressed'),'true');
    assert(await id('gallery-error').isHidden()); await assertFit();
    await snapshot(page, name+'-gallery');
    await click(id('gallery-close')); await id('character-gallery').waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>document.activeElement?.id),'character-gallery-btn');
    await click(id('start-btn')); await id('hud').waitFor({state:'visible'});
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
      let questions = 0;
      do {
        assert(questions++ < 10, 'Quiz did not terminate');
        assert.equal(await id('answers').locator('button').count(),4);
        if(touch) await click(id('answers').locator('button').first()); else await page.keyboard.press('a');
        await id('feedback').locator('strong').waitFor({state:'visible'});
        await click(id('answer-actions').locator('button'));
      } while (await id('answers').count());
      assert(questions>=3); await id('finish-actions').waitFor({state:'visible'});
      await click(id('finish-actions').getByRole('button',{name:'Dziennik'}));
      await assertFit(); await snapshot(page,name+'-journal');
      const stats = () => page.evaluate(() => {const s=SchoolGame.sim.getStats();return [s.completedCount,s.xp,s.grades.length];});
      const saved = await stats(); assert(saved[0] > 0 && saved[1] > 0 && saved[2] > 0, 'Lesson was not recorded');
      await page.reload(); await ready(); await id('continue-btn').waitFor({state:'visible'});
      await click(id('continue-btn')); assert.deepEqual(await stats(),saved,'Progress changed after resuming');
      console.log(`${name}: ${mode}, ${questions} quiz questions, save/resume ${saved.join('/')}`);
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
async function testConflictAndFallback(url) {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || undefined,
    headless:true, args:['--disable-webgl','--mute-audio']});
  try {
    const ctx = await browser.newContext({viewport:{width:720,height:540},reducedMotion:'reduce'});
    const errors = [];
    ctx.on('page', p => {
      p.setDefaultTimeout(45000);
      p.on('pageerror', e=>errors.push(String(e)));
      p.on('console', m=>{if(m.type()==='error')errors.push(m.text());});
    });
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
  } finally {await browser.close();}
}
(async()=>{
  let browser;
  try {
    const file = process.env.QA_BUNDLE || path.join(tmp, 'game.html');
    if (!process.env.QA_BUNDLE) execFileSync(process.env.PYTHON || (process.platform==='win32'?'python':'python3'), [path.join(root,'build_offline.py'),'--output',file], {stdio:'inherit'});
    await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
    const selected = process.env.QA_CASE;
    if (selected && !['http-desktop','standalone-touch','dist-file','conflict'].includes(selected)) throw new Error('Unknown QA_CASE: '+selected);
    if(selected!=='conflict') {
      browser = await chromium.launch({executablePath:process.env.CHROME_PATH || undefined, headless:true,
        args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
      console.log(`Chromium ${browser.version()}`);
      if(!selected||selected==='http-desktop') await testEntry(browser,'http-desktop',`http://127.0.0.1:${server.address().port}/index.html`,false,true);
      if(!selected||selected==='standalone-touch') await testEntry(browser,'standalone-touch',pathToFileURL(file).href,true,true);
      if(!selected||selected==='dist-file') await testEntry(browser,'dist-file',pathToFileURL(path.join(dist,'index.html')).href,false,false);
      await browser.close(); browser=null;
    }
    if(!selected||selected==='conflict') await testConflictAndFallback(`http://127.0.0.1:${server.address().port}/index.html`);
  } finally {if(browser)await browser.close(); if(server.listening)await new Promise(ok=>server.close(ok)); fs.rmSync(tmp,{recursive:true,force:true});}
})().catch(err=>{console.error(err);process.exitCode=1;});
