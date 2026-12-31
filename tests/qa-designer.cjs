/* Independent actual room-designer entry. This editor neither loads the 3D
 * game nor modifies its world. All data below are isolated fictional fixtures.
 * Actual input/download/reload vs synthetic raw/denied/late callbacks are
 * explicitly separated in the report. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
const {createFailureArtifacts,readBundleHash}=require('../scripts/qa-failure-artifacts.cjs');
const root=path.resolve(process.env.QA_PROJECT||path.join(__dirname,'..')),file=path.resolve(process.env.QA_DESIGNER||path.join(root,'dist','projektant.html'));
const fileURL=pathToFileURL(file).href,bytes=fs.readFileSync(file),sha=readBundleHash(file),failure=createFailureArtifacts('browser');
const storage='Pracownia.FikcyjnaSala.v1',gameKey='szkola-jutrzenka.sim.v2',gameSentinel='synthetic-unrelated-game-key';
const project={format:'school-sim/furniture-v1',units:'m',room:{width:8,depth:6},furniture:[{id:10000000,type:'chair',x:3,y:3,rotation:0,color:'#7fa6a1'}]};
const malformed='\ud800fictional-broken\x00\udc00';
const axeSource=require.resolve('axe-core/axe.min.js'),tags=['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'];
const report={bundleSha256:sha,browser:null,scenarios:[],axe:[]};let server,browser;
const id=(page,n)=>page.locator('#'+n);
const snapshot=page=>page.evaluate(({storage,gameKey})=>({state:JSON.parse(JSON.stringify(state)),raw:localStorage.getItem(storage),selected,history:before.slice(),redo:after.slice(),revision:editRevision,sequence:seql,persistence,game:localStorage.getItem(gameKey),writes:window.__designerWrites.slice()}),{storage,gameKey});
const active=row=>row.state.furniture.find(o=>o.id===row.selected);
const sleepFrame=page=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
async function selectFile(page,text){await id(page,'import').setInputFiles({name:'fictional-room.json',mimeType:'application/json',buffer:Buffer.from(text)});}
async function status(page,re){await page.waitForFunction(source=>new RegExp(source).test(document.querySelector('#status').textContent),re.source);}
async function download(page,n){const [event]=await Promise.all([page.waitForEvent('download'),id(page,n).click()]);assert.equal(await event.failure(),null);return {name:event.suggestedFilename(),text:fs.readFileSync(await event.path(),'utf8')};}
async function scan(page,name){
 await sleepFrame(page);if(!(await page.evaluate(()=>typeof axe!=='undefined')))await page.addScriptTag({path:axeSource});
 const result=await page.evaluate(async tags=>{const r=await axe.run(document,{runOnly:{type:'tag',values:tags}});return {violations:r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)})),incomplete:r.incomplete.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))};},tags);
 report.axe.push({name,viewport:page.viewportSize(),...result});const serious=result.violations.filter(v=>['serious','critical'].includes(v.impact));assert.deepEqual(serious,[],name+' serious/critical axe findings');
 assert.deepEqual(result.violations.filter(v=>v.id==='landmark-unique'),[],name+' distinct designer landmark names regressed');
 assert.deepEqual(result.violations,[],name+' automatic axe violation(s), all severities');
}
async function durable(page,expected){
 // A file:// reload can lose sessionStorage while its project is still intact.
 await page.evaluate(()=>sessionStorage.removeItem('__designerSeeded'));await page.reload();
 await id(page,'catalog').locator('button').first().waitFor({state:'visible'});
 assert.equal(await page.evaluate(()=>typeof window.__qaDesignerSeedWriterPresent),'undefined','No fixture writer may run during reload');const next=await snapshot(page);assert.equal(next.persistence,'saved');assert.deepEqual(next.state,expected.state);assert.equal(next.raw,expected.raw);assert.equal(next.game,gameSentinel);return next;}
async function actualDrag(page,mode='commit'){
 await id(page,'edit-plan').click();await id(page,'stage').scrollIntoViewIfNeeded();const before=await snapshot(page),o=active(before);assert(o);
 const start=await page.evaluate(o=>{const s=document.querySelector('#stage'),p=s.createSVGPoint();p.x=o.x;p.y=o.y;const v=p.matrixTransform(s.getScreenCTM());return {x:v.x,y:v.y};},o);
 const end=await page.evaluate(o=>{const s=document.querySelector('#stage'),p=s.createSVGPoint();p.x=o.x+(o.x<state.room.width/2?.9:-.9);p.y=o.y+(o.y<state.room.depth/2?.75:-.75);const v=p.matrixTransform(s.getScreenCTM());return {x:v.x,y:v.y};},o);
 await page.mouse.move(start.x,start.y);await page.mouse.down();
 try{
  await page.waitForFunction(()=>!!move);await page.mouse.move(end.x,end.y,{steps:8});await page.waitForFunction(()=>JSON.stringify(state)!==move?.prev);
  const provisional=await snapshot(page);assert.notDeepEqual(provisional.state,before.state);assert.equal(provisional.raw,before.raw);assert.deepEqual(provisional.history,before.history);assert.equal(provisional.writes.length,before.writes.length);
  // While real drag is provisional, detached synthetic pagehide/pointercancel
  // fixtures or actual Escape must roll back, not save a partial edit.
  if(mode==='escape')await page.keyboard.press('Escape');
  else if(mode==='pointercancel')await page.evaluate(()=>{stage.dispatchEvent(new PointerEvent('pointercancel',{pointerId:move.id,bubbles:true}));});
  else if(mode==='pagehide')await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 }finally{await page.mouse.up();}
 await page.waitForFunction(()=>move===null);const after=await snapshot(page);
 if(mode==='commit'){assert.notDeepEqual(after.state,before.state);assert.equal(after.revision,before.revision+1);assert.equal(after.writes.length,before.writes.length+1);assert.equal(after.raw,JSON.stringify(after.state));}
 else{assert.deepEqual(after.state,before.state);assert.equal(after.raw,before.raw);assert.deepEqual(after.history,before.history);assert.deepEqual(after.redo,before.redo);assert.equal(after.sequence,before.sequence);assert.equal(after.writes.length,before.writes.length);}
 return {before,after};
}
async function scenario(name,{url,offline=false,touch=false,seed,denied=false},exercise){
 const context=await browser.newContext({viewport:touch?{width:320,height:568}:{width:960,height:640},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,locale:'pl-PL',reducedMotion:'reduce',acceptDownloads:true});
 const errors=[],external=[];let requests=0,page=null;
 try{
  // Explicit initial fixtures only. Dispose the writer before exercising the app:
  // a sessionStorage marker alone cannot safely distinguish file:// reloads.
  const fixture=await context.addInitScript(({url,storage,gameKey,gameSentinel,seed})=>{
   if(location.href!==url)return;
   window.__qaDesignerSeedWriterPresent=true;
   if(performance.getEntriesByType('navigation')[0]?.type!=='navigate'||localStorage.getItem(storage)!==null||localStorage.getItem(gameKey)!==null||sessionStorage.getItem('__designerSeeded'))return;
   window.__qaDesignerWritingFixture=true;
   try{localStorage.setItem(gameKey,gameSentinel);if(seed!==undefined)localStorage.setItem(storage,seed);sessionStorage.setItem('__designerSeeded','1');}
   finally{window.__qaDesignerWritingFixture=false;}
  },{url,storage,gameKey,gameSentinel,seed});
  // Keep the write observer (and optional denial) alive for every navigation.
  await context.addInitScript(({url,storage,denied})=>{
   if(location.href!==url)return;
   window.__designerWrites=[];const write=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){if(k===storage&&!window.__qaDesignerWritingFixture){__designerWrites.push(String(v));if(denied)throw new DOMException('QA quota denied','QuotaExceededError');}return write.call(this,k,v);};
  },{url,storage,denied});
  if(offline)await context.setOffline(true);
  const attach=p=>{p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});};
  context.on('page',attach);context.on('request',()=>requests++);context.on('requestfailed',q=>errors.push(q.failure()?.errorText));context.on('response',r=>{if(r.status()>=400)errors.push('HTTP '+r.status());});
  await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.href===url||['data:','blob:'].includes(u.protocol))return r.continue();external.push(u.href);return r.abort();});
  page=await context.newPage();await page.goto(url);await fixture.dispose();await id(page,'catalog').locator('button').first().waitFor({state:'visible'});
  const result=await exercise({page,context,url,touch});assert.deepEqual(errors,[]);assert.deepEqual(external,[]);report.scenarios.push({name,offline,touch,requests,errors:0,external:0,...result});
  console.log(name+': PASS '+JSON.stringify(result));
 }catch(err){await failure.capture(page,{scenario:name,browser:browser.version(),backend:'SVG DOM',bundleSha256:sha,counts:{external:external.length,errors:errors.length}},err);console.error(name,errors,external);throw err;}finally{await context.close();}
}
(async()=>{
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--disable-webgl','--mute-audio']});report.browser=browser.version();
  server=http.createServer((req,res)=>{if(req.url!=='/projektant.html'){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(bytes);});
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});const httpURL=`http://127.0.0.1:${server.address().port}/projektant.html`;
  await scenario('designer-desktop-http',{url:httpURL},async({page})=>{
   const boot=await snapshot(page);assert.equal(boot.raw,null);assert.equal(boot.persistence,'empty');assert.equal(boot.game,gameSentinel);assert(boot.state.furniture.length>0);await scan(page,'desktop-initial');
   await id(page,'catalog').getByRole('button',{name:'Krzesło',exact:true}).click();let created=await snapshot(page);assert.equal(created.state.furniture.length,boot.state.furniture.length+1);assert.equal(active(created).type,'chair');assert.equal(created.persistence,'saved');
   await id(page,'colors').getByRole('button',{name:'Kolor: lawendowy'}).click();assert.equal(await id(page,'colors').getByRole('button',{name:'Kolor: lawendowy'}).getAttribute('aria-pressed'),'true');assert(await id(page,'colors').getByRole('button',{name:'Kolor: lawendowy'}).evaluate(el=>el===document.activeElement));await scan(page,'desktop-selected');
   const colored=await snapshot(page);await id(page,'catalog').locator('button').first().focus();await page.keyboard.press('r');assert.deepEqual((await snapshot(page)).state,colored.state,'Global shortcut outside stage must not edit');
   await id(page,'edit-plan').click();assert(await id(page,'stage').evaluate(el=>el===document.activeElement));await page.keyboard.press('r');const rotated=await snapshot(page);assert.equal(active(rotated).rotation,(active(colored).rotation+90)%360);
   await page.keyboard.press('ArrowRight');const moved=await snapshot(page);assert.equal(active(moved).x,active(rotated).x+.25);
   await page.keyboard.press('Control+z');assert.deepEqual((await snapshot(page)).state,rotated.state);await page.keyboard.press('Control+Shift+z');assert.deepEqual((await snapshot(page)).state,moved.state);
   const drag=await actualDrag(page);await id(page,'undo').click();assert.deepEqual((await snapshot(page)).state,drag.before.state);await id(page,'redo').click();assert.deepEqual((await snapshot(page)).state,drag.after.state);
   await actualDrag(page,'escape');await actualDrag(page,'pointercancel');await actualDrag(page,'pagehide');
   const width=(await snapshot(page)).state.room.width;await id(page,'roomW').fill('99');await id(page,'roomD').focus();assert.equal((await snapshot(page)).state.room.width,width);await id(page,'roomW').fill('7.5');await id(page,'roomD').focus();assert.equal((await snapshot(page)).state.room.width,7.5);
   await id(page,'px').fill('-100');await id(page,'py').focus();assert(await page.evaluate(()=>!!validate(state)));assert(active(await snapshot(page)).x>=0);
   await id(page,'copy').click();const copied=await snapshot(page);assert.equal(copied.state.furniture.length,created.state.furniture.length+1);await id(page,'del').click();assert.equal((await snapshot(page)).state.furniture.length,created.state.furniture.length);assert(await id(page,'objects').evaluate(el=>el===document.activeElement));await id(page,'undo').click();assert.deepEqual((await snapshot(page)).state,copied.state);
   const actual=await download(page,'export');assert.equal(actual.name,'moja-sala.json');assert.deepEqual(JSON.parse(actual.text),copied.state);await durable(page,await snapshot(page));
   return {actualAddRotateColorUndoRedoDragAndDownload:true,actualEscapeRollback:true,syntheticPointercancelPagehideRollback:true,exactReload:true,gameKeyPreserved:true};
  });
  await scenario('designer-mobile-offline',{url:fileURL,offline:true,touch:true},async({page})=>{
   await scan(page,'touch-initial');await id(page,'catalog').getByRole('button',{name:'Krzesło',exact:true}).tap();await scan(page,'touch-selected');
   await id(page,'objects').scrollIntoViewIfNeeded();for(const font of ['', '200%']){await page.evaluate(font=>document.documentElement.style.fontSize=font,font);await sleepFrame(page);
    const geometry=await page.evaluate(()=>{const rows=[...document.querySelectorAll('button,select,input:not([type=file]):not([type=checkbox]),label.snap-option,label.pick')].filter(el=>el.getClientRects().length&&!el.hidden).map(el=>{const r=el.getBoundingClientRect();return {id:el.id,label:el.getAttribute('aria-label')||el.className,w:r.width,h:r.height,x:r.x,right:r.right};});return {width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth+1,rows};});
    assert(!geometry.overflow,'Mobile designer horizontal overflow');assert(geometry.rows.every(r=>r.w>=44-.5&&r.h>=44-.5&&r.x>=-.5&&r.right<=geometry.width+.5),JSON.stringify(geometry.rows.filter(r=>r.w<43.5||r.h<43.5||r.x<-.5||r.right>geometry.width+.5)));
    for(const control of [page.locator('label.snap-option'),page.locator('label.pick'),id(page,'colors').getByRole('button',{name:'Kolor: zielony'})]){
     await control.scrollIntoViewIfNeeded();assert(await control.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!hit&&el.contains(hit);}), 'Actionable control center is obstructed');
    }
   }
   await page.evaluate(()=>document.documentElement.style.fontSize='');const snap=await id(page,'snap').isChecked();await page.locator('label.snap-option').tap();assert.equal(await id(page,'snap').isChecked(),!snap);await page.locator('label.snap-option').tap();assert.equal(await id(page,'snap').isChecked(),snap);await id(page,'colors').getByRole('button',{name:'Kolor: zielony'}).tap();assert.equal(await id(page,'colors').getByRole('button',{name:'Kolor: zielony'}).getAttribute('aria-pressed'),'true');const saved=await snapshot(page);await durable(page,saved);return {actualMobileControls:true,geometry100And200:true,exactReload:true};
  });
  await scenario('designer-preset-touch-undo-offline',{url:fileURL,offline:true,touch:true},async({page,context})=>{
   // Rework and team interaction: keep the original touch target alive through
   // a real SVG drag; the first following tap on Undo must be delivered once.
   await page.locator('[data-theme=books]').tap();const themed=await snapshot(page);
   assert.equal(themed.state.room.floor,'cork');assert.equal(themed.state.furniture.length,9);
   await id(page,'grid').uncheck();assert.equal(await id(page,'stage').locator('[fill="url(#grid2)"]').count(),0);
   assert.equal((await snapshot(page)).raw,themed.raw,'A view preference must not write furniture');
   await id(page,'catalog').getByRole('button',{name:'Krzesło',exact:true}).tap();
   await page.locator('[data-dir=right]').tap();const initial=await snapshot(page),chair=active(initial);
   const shape=id(page,'stage').locator('[data-key="'+chair.id+'"]');await shape.scrollIntoViewIfNeeded();
   const box=await shape.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2,cdp=await context.newCDPSession(page);
   try{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+48,y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }finally{await cdp.detach()}
   const dragged=await snapshot(page);assert.notEqual(active(dragged).x,chair.x);assert.equal(dragged.revision,initial.revision+1);
   await sleepFrame(page);await id(page,'undo').tap();
   const undone=await snapshot(page);assert.deepEqual(undone.state,initial.state);assert.equal(undone.selected,chair.id);
   assert.equal(undone.revision,dragged.revision+1);assert.equal(undone.game,gameSentinel);await durable(page,undone);
   return {actualPresetAndFloor:true,viewOnlyGrid:true,actualTapNudge:true,realTouchDragThenFirstUndo:true,exactReload:true};
  });
  await scenario('designer-protected-offline',{url:fileURL,offline:true,seed:malformed},async({page})=>{
   const start=await snapshot(page);assert.equal(start.raw,malformed);assert.equal(start.persistence,'protected');assert.deepEqual(start.writes,[]);await scan(page,'protected-raw');
   await id(page,'catalog').locator('button').first().click();const changed=await snapshot(page);assert.equal(changed.raw,malformed);assert.notDeepEqual(changed.state,start.state);assert.deepEqual(changed.writes,[]);
   const backup=await download(page,'raw-export');assert.deepEqual(JSON.parse(backup.text),{format:'school-sim/furniture-raw-backup-v1',raw:malformed});assert.equal((await snapshot(page)).raw,malformed);
   page.once('dialog',d=>d.dismiss());await id(page,'replace-protected').click();assert.equal((await snapshot(page)).raw,malformed);
   page.once('dialog',d=>d.accept());await id(page,'replace-protected').click();const saved=await snapshot(page);assert.equal(saved.persistence,'saved');assert.equal(saved.writes.length,1);assert.equal(saved.raw,JSON.stringify(changed.state));await durable(page,saved);return {syntheticProtectedRaw:true,actualExactRawExportAndExplicitReplace:true,exactReload:true};
  });
  await scenario('designer-import-boundary-http',{url:httpURL},async({page})=>{
   await selectFile(page,JSON.stringify(project));await status(page,/Wczytano i zapisano/);const imported=await snapshot(page);assert.deepEqual(imported.state,{...project,room:{...project.room,floor:'oak'}});
   await id(page,'objects').selectOption('10000000');await id(page,'copy').click();const copied=await snapshot(page);assert.equal(copied.state.furniture.length,2);assert.equal(active(copied).id,1);await durable(page,copied);
   await page.evaluate(()=>{window.__statusRevisions=0;new MutationObserver(()=>__statusRevisions++).observe(document.querySelector('#status'),{childList:true,characterData:true,subtree:true});});
   for(const malformed of ['{broken',JSON.stringify({...project,furniture:[{...project.furniture[0],color:'#xyz'}]}),JSON.stringify({...project,furniture:[project.furniture[0],project.furniture[0]]}),JSON.stringify({...project,furniture:[{...project.furniture[0],x:999}]}),'x'.repeat(150001)]){
    const before=await snapshot(page),revision=await page.evaluate(()=>__statusRevisions);await selectFile(page,malformed);await page.waitForFunction(revision=>__statusRevisions>revision,revision);await status(page,/Nie wczytano pliku|zbyt duży/);const after=await snapshot(page);assert.deepEqual(after,before);
   }
   // Actual chooser, adversarial deferred read, actual intervening add.
   await page.evaluate(()=>{const read=File.prototype.text;File.prototype.text=function(){const chosen=this;return new Promise(resolve=>{window.__finishDesignerImport=async()=>resolve(await read.call(chosen));});};});
   await selectFile(page,JSON.stringify(project));await page.waitForFunction(()=>typeof __finishDesignerImport==='function');await id(page,'catalog').locator('button').first().click();const edited=await snapshot(page);await page.evaluate(()=>__finishDesignerImport());await status(page,/Projekt zmienił się od wyboru pliku/);assert.deepEqual(await snapshot(page),edited);await durable(page,edited);return {actualMaxIdCopyWrappedAndReload:true,actualInvalidInputs:5,syntheticDeferredReadActualEditPreserved:true};
  });
  await scenario('designer-conflict-http',{url:httpURL},async({page,context,url})=>{
   const other=await context.newPage();await other.goto(url);assert.equal(await other.evaluate(()=>typeof window.__qaDesignerSeedWriterPresent),'undefined','No fixture writer may run in a second tab');await id(other,'catalog').locator('button').first().waitFor({state:'visible'});
   await id(page,'catalog').locator('button').first().click();const a=await snapshot(page);assert.equal(a.persistence,'saved');await id(other,'catalog').locator('button').nth(1).click();const b=await snapshot(other);assert.equal(b.persistence,'conflict');assert.equal(b.raw,a.raw);assert.notDeepEqual(b.state,a.state);assert.match(await id(other,'savemsg').innerText(),/innej karcie/);await scan(other,'conflict');
   const exported=await download(other,'export');assert.deepEqual(JSON.parse(exported.text),b.state);await durable(other,a);await other.close();return {actualTwoTabsStaleWriteBlocked:true,actualSessionExport:true,exactReload:true};
  });
  await scenario('designer-denied-offline',{url:fileURL,offline:true,denied:true},async({page})=>{
   const start=await snapshot(page);await id(page,'catalog').locator('button').first().click();const memory=await snapshot(page);assert.equal(memory.persistence,'unavailable');assert.equal(memory.raw,start.raw);assert.notDeepEqual(memory.state,start.state);assert.match(await id(page,'savemsg').innerText(),/niedostępny lub niepotwierdzony/);const exported=await download(page,'export');assert.deepEqual(JSON.parse(exported.text),memory.state);return {syntheticDeniedStorageActualEdit:true,explicitVolatileWarning:true,actualExport:true};
  });
 }catch(err){failure.report({scenario:'designer-setup',bundleSha256:sha},err);report.failed=String(err);throw err;}
 finally{await browser?.close();if(server?.listening)await new Promise(ok=>server.close(ok));const json=process.env.QA_DESIGNER_JSON;if(json)fs.writeFileSync(json,JSON.stringify(report,null,2));console.log('Designer '+report.scenarios.length+' actual contexts; axe '+report.axe.length+' states, manual review retained in JSON.');}
})().catch(err=>{console.error(err);process.exitCode=1;});
