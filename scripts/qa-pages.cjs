/* Exercise the exact dist files behind a GitHub Pages project subpath.
 * QA_PAGES_PREVIOUS optionally points at a locally exported previous Pages tree:
 * create actual saves there, then replace served bytes without changing origin. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright-core');
const prefix = '/dzien-w-jutrzence-public/';
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript'};
const gameKey = 'szkola-jutrzenka.sim.v2', roomKey = 'Pracownia.FikcyjnaSala.v1';
function fileMap(root) {
  const map = new Map();
  for (const e of fs.readdirSync(root,{recursive:true,withFileTypes:true}).filter(e=>e.isFile())) {
    const file=path.join(e.parentPath,e.name),rel=path.relative(root,file).split(path.sep).join('/');
    map.set(prefix+rel,file);
  }
  assert(map.has(prefix+'index.html')&&map.has(prefix+'projektant.html'),'Both published entries are required');
  map.set(prefix,map.get(prefix+'index.html')); return map;
}
const candidate=fileMap(path.resolve(process.env.QA_PAGES_DIR || path.join(__dirname,'..','dist')));
const previous=process.env.QA_PAGES_PREVIOUS?fileMap(path.resolve(process.env.QA_PAGES_PREVIOUS)):null;
let active=candidate;
const server=http.createServer((req,res)=>{
  const file=active.get(req.url);
  if(!file) return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
  fs.createReadStream(file).pipe(res);
});
async function verify(browser,url,upgrade) {
  const failures=[],requests=[];
  const ctx=await browser.newContext({viewport:{width:960,height:680},reducedMotion:'reduce',locale:'pl-PL'});
  ctx.on('request',req=>requests.push(req.url()));
  ctx.on('requestfailed',req=>failures.push('failed: '+req.url()));
  ctx.on('response',res=>{if(res.status()>=400) failures.push('HTTP: '+res.status()+' '+res.url());});
  ctx.on('page',p=>{p.on('pageerror',err=>failures.push(err.message));p.on('console',m=>{if(m.type()==='error')failures.push(m.text());});});
  await ctx.route('**/*',route=>{
    const target=route.request().url();if(target.startsWith(url)||/^(data:|blob:)/.test(target))return route.continue();
    failures.push('outside project subpath: '+target);return route.abort();
  });
  const roomRaw=p=>p.evaluate(k=>localStorage.getItem(k),roomKey);
  const gameRaw=p=>p.evaluate(k=>localStorage.getItem(k),gameKey);
  try {
    active=upgrade?previous:candidate;
    const page=await ctx.newPage();await page.goto(url);await page.locator('#free-btn').click();
    await page.locator('#hud').waitFor({state:'visible'});
    // Leave through the game's own save-to-title action, not an injected state.
    await page.locator('#menu-btn').click();
    if(upgrade)await page.locator('#journal-tabs').getByRole('button',{name:'Ustawienia',exact:true}).click();
    else await page.locator('#tab-settings').click();
    await page.getByRole('button',{name:'Powrót do ekranu startowego',exact:true}).click();
    await page.locator('#continue-btn').waitFor({state:'visible'});
    const before=JSON.parse(await gameRaw(page));assert.equal(before.mode,'free');
    let priorRoom;
    if(upgrade) {
      const old=await ctx.newPage();await old.goto(url+'projektant.html');
      await old.locator('#catalog').getByRole('button',{name:'Krzesło',exact:true}).click();
      priorRoom=await roomRaw(old);assert(JSON.parse(priorRoom).furniture.length>0);await old.close();
      active=candidate;await page.reload();await page.locator('#continue-btn').waitFor({state:'visible'});
    }
    const raw=await gameRaw(page),link=page.locator('#designer-link');
    assert.equal(await link.evaluate(a=>a.href),url+'projektant.html');
    const [studio]=await Promise.all([ctx.waitForEvent('page'),link.click()]);
    await studio.locator('#catalog').getByRole('button',{name:'Krzesło',exact:true}).waitFor();
    assert.equal(studio.url(),url+'projektant.html');
    if(upgrade)assert.equal(await roomRaw(studio),priorRoom,'Opening the merged designer must not change the existing saved plan');
    await studio.locator('#catalog').getByRole('button',{name:'Krzesło',exact:true}).click();
    const edited=await roomRaw(studio),plan=JSON.parse(edited);assert(plan.furniture.length>0);
    if(upgrade)assert.equal(plan.furniture.length,JSON.parse(priorRoom).furniture.length+1);
    assert.equal(await gameRaw(studio),raw,'Room edit changed game progress');
    await studio.locator('#back-game').click();await studio.locator('#continue-btn').waitFor({state:'visible'});
    assert.equal(studio.url(),url+'index.html');await studio.locator('#continue-btn').click();
    await studio.locator('#hud').waitFor({state:'visible'});assert.equal(await studio.evaluate(()=>SchoolGame.sim.state.mode),'free');
    assert.equal(await roomRaw(studio),edited,'Continuing the game changed the room plan');
    assert(requests.includes(url)&&requests.includes(url+'projektant.html')&&requests.includes(url+'index.html'));
    assert.deepEqual(failures,[]);console.log(`${upgrade?'Previous live saves → current tree':'Fresh current tree'}: project subpath, actual designer link/back, separate durable records, ${requests.length} local requests; zero outside/failed/errors.`);
  } finally {await ctx.close();active=candidate;}
}
(async()=>{let b;try{
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
  const url=`http://127.0.0.1:${server.address().port}${prefix}`;
  b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--disable-webgl','--mute-audio']});
  await verify(b,url,false);if(previous)await verify(b,url,true);
}finally{await b?.close();if(server.listening)await new Promise(ok=>server.close(ok));}})().catch(e=>{console.error(e);process.exitCode=1;});
