/* Browser-only v20 core flows, executed inside the same isolated request/error
 * observer as the existing matrix. No real player profile or external data. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const initialRaw='\ud800broken\x00\udc00';
const legacyRaw=JSON.stringify({version:1,day:1,grades:[{day:1,subject:'math',lessonId:'historical-fictional-topic',correct:1,total:2}]});
async function seedSave(context,entry,{current=null,legacy=null}={}){
 // The fixture only belongs to the first, empty synthetic document. Chrome
 // file: reloads may lose sessionStorage while keeping localStorage intact.
 // Separate the disposable fixture writer from the persistent read/write audit.
 const fixture=await context.addInitScript(({entry,current,legacy})=>{
  if(location.href!==entry)return;
  window.__qaSeedWriterPresent=true;
  const nav=performance.getEntriesByType('navigation')[0];
  if(nav?.type!=='navigate'||localStorage.getItem('szkola-jutrzenka.sim.v2')!==null||
      localStorage.getItem('szkola-jutrzenka.sim.v1')!==null||sessionStorage.getItem('__qaSeededSave'))return;
  window.__qaWritingFixture=true;
  try {
   if(current!==null)localStorage.setItem('szkola-jutrzenka.sim.v2',current);
   if(legacy!==null)localStorage.setItem('szkola-jutrzenka.sim.v1',legacy);
   sessionStorage.setItem('__qaSeededSave','1');
  } finally {window.__qaWritingFixture=false;}
 },{entry,current,legacy});
 await context.addInitScript(entry=>{
  if(location.href!==entry)return;
  window.__simWrites=[];window.__simDeletes=[];
  const write=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
  Storage.prototype.setItem=function(k,v){if(!window.__qaWritingFixture&&k.startsWith('szkola-jutrzenka.sim.'))__simWrites.push([k,String(v)]);return write.call(this,k,v);};
  Storage.prototype.removeItem=function(k){if(k.startsWith('szkola-jutrzenka.sim.'))__simDeletes.push(k);return remove.call(this,k);};
 },entry);
 // Caller awaits this immediately after the first real navigation. Subsequent
 // reloads cannot write fixture bytes, even if *both* storage areas are lost.
 return ()=>fixture.dispose();
}
async function verifyDurable({page,touch}){
 const snap=()=>page.evaluate(()=>({state:JSON.parse(JSON.stringify(SchoolGame.sim.state)),raw:localStorage.getItem(SchoolSim.storageKey),legacy:localStorage.getItem(SchoolSim.storageKey.replace(/2$/,'1'))}));
 const before=await snap();assert(before.raw,'Expected real durable save before reload');
 // Deliberately model the observed loss of a *test-only* session marker.
 // Never remove game data: if canonical bytes go missing, this test must fail.
 await page.evaluate(()=>sessionStorage.removeItem('__qaSeededSave'));
 await page.reload();await page.waitForFunction(()=>window.SchoolGame?.sim);
 assert.equal(await page.evaluate(()=>!!window.__qaSeedWriterPresent),false,'Fixture writer must not run on the reload');
 assert.deepEqual(await snap(),before,'Raw slots and canonical state must survive without any fixture writer');
 await page.locator('#continue-btn').waitFor({state:'visible'});
 assert.equal(await page.evaluate(()=>SchoolGame.sim.persistence),'saved');
 assert.deepEqual(await snap(),before,'Confirmed save and legacy key must survive actual reload without reseeding');
 if(touch)await page.locator('#continue-btn').tap();else await page.locator('#continue-btn').click();
 await page.locator('#hud').waitFor({state:'visible'});assert.deepEqual(await snap(),before);
 console.log('Actual reload/Continue preserves exact imported or updated state and raw keys, no reseed.');
}
async function runExtraFlows({selected,root,tmp,url,standaloneUrl,runCase,includeAudio=false}){
 if(!selected||selected==='activity'){
  const flow=require('./ui-activity-flow.cjs');
  await runCase({name:'activity-desktop-http',entry:url,flow});
  await runCase({name:'activity-touch-offline',entry:standaloneUrl,touch:true,flow});
  await runCase({name:'nested-lesson-help',entry:standaloneUrl,touch:true,viewport:{width:320,height:568},flow:flow.nestedTeacherFlow});
 }
 if(!selected||selected==='recovery'){
  const flow=require('./ui-save-recovery-flow.cjs');
  const text=fs.readFileSync(path.join(root,'tests','fixtures','simulation-v2-upstream.json'),'utf8');
  // Sparse oversize test-only file; actual chooser rejects before text() read.
  const oversizePath=path.join(tmp,'oversize-test.json');fs.closeSync(fs.openSync(oversizePath,'w'));fs.truncateSync(oversizePath,33554433);
  // Separate big raw inner slot exceeds the codec preview bound, while the
  // outer archive stays below its bound and has one independently readable v1.
  const archivePath=path.join(tmp,'raw-archive-limit.json');fs.writeFileSync(archivePath,JSON.stringify({format:'jutrzenka-raw-backup-v1',slots:[{key:'v2',raw:'x'.repeat(10000001)},{key:'v1',raw:legacyRaw}]}));
  const cases=[
   {name:'recovery-protected-desktop',fn:flow,entry:url,seed:true,reload:true},
   {name:'recovery-protected-touch-offline',fn:flow,entry:standaloneUrl,touch:true,seed:true,reload:true},
   {name:'recovery-late-conflict-synthetic',fn:flow.lateConflict,entry:url,seed:true},
   {name:'recovery-denied-write-synthetic',fn:flow.uncertain,entry:url,seed:true},
   {name:'recovery-portable-offline',fn:flow.portable,entry:standaloneUrl,reload:true},
   {name:'recovery-archive-only',fn:flow.archiveLimit,entry:url},
  ];
  for(const {name,fn,touch=false,entry,seed=false,reload=false} of cases){
   await runCase({name,entry,touch,acceptDownloads:true,
    setupContext:ctx=>seedSave(ctx,entry,seed?{current:initialRaw,legacy:legacyRaw}:{}),
    flow:args=>fn({...args,initialRaw,legacyRaw,text,oversizePath,archivePath}),
    after:reload?verifyDurable:undefined});
  }
 }
 if(!selected||selected==='homework'){
  const flow=require('./ui-homework-overview-flow.cjs');
  const current=flow.makeFixture(root);assert(typeof current==='string'&&current.length>0);
  await runCase({name:'bounded-homework-offline',entry:standaloneUrl,touch:true,viewport:{width:320,height:568},
   setupContext:ctx=>seedSave(ctx,standaloneUrl,{current,legacy:legacyRaw}),flow,after:verifyDurable});
 }
 if(!selected||selected==='timeline'){
  const flow=require('./ui-timeline-guard-flow.cjs');
  await runCase({name:'timeline-guards-http',entry:url,flow});
  const current=flow.makeMaxFixture(root);assert(typeof current==='string'&&current.length>0);
  await runCase({name:'timeline-max-day-offline',entry:standaloneUrl,touch:true,
   setupContext:ctx=>seedSave(ctx,standaloneUrl,{current}),flow:flow.maxDay});
 }
 if(!selected||selected==='navigation'){
  const flow=require('./ui-navigation-clarity-flow.cjs');
  await runCase({name:'navigation-clarity-offline',entry:standaloneUrl,flow});
 }
 if(!selected||selected==='baked-navigation'){
  const {prepareHealthy,firstFrame,prepareCorruption,corruptFallback}=require('./ui-baked-navigation-flow.cjs');
  const entry=standaloneUrl,viewport={width:480,height:320};
  // The actual user G key/motion runs on a real standalone Canvas renderer.
  // Idle/RAF timing is deliberately held as a fault fixture; corrupted data
  // is separately injected before startup on a fresh isolated profile.
  const reference=await runCase({name:'baked-first-frame-offline',entry,viewport,setupPage:page=>prepareHealthy(page,entry),flow:firstFrame});
  assert(reference&&typeof reference==='object','Expected exact baked route reference');
  await runCase({name:'baked-corrupt-fallback-synthetic',entry,viewport,setupPage:page=>prepareCorruption(page,entry),flow:args=>corruptFallback({...args,reference})});
 }
 if(!selected||selected==='team-breaks'){
  const {flow,preventNetwork}=require('./helpers/team-breaks.cjs');
  await runCase({name:'team-minigames-desktop-http',entry:url,setupContext:preventNetwork,flow});
  await runCase({name:'team-minigames-touch-offline',entry:standaloneUrl,touch:true,viewport:{width:320,height:568},setupContext:preventNetwork,flow});
 }
 if(!selected||selected==='graphics'){
  const flow=require('./ui-graphics-control-flow.cjs');
  await runCase({name:'graphics-control-offline',entry:standaloneUrl,touch:true,flow});
 }
 if(!selected||selected==='stacked'){
  const atlas=require('./ui-stacked-atlas-flow.cjs'),manual=require('./ui-stacked-stairs-flow.cjs');
  await runCase({name:'stacked-atlas-keyboard-http',entry:url,flow:atlas});
  await runCase({name:'stacked-atlas-touch-offline',entry:standaloneUrl,touch:true,flow:atlas});
  await runCase({name:'stacked-manual-stairs-offline',entry:standaloneUrl,flow:manual,viewport:{width:720,height:540}});
 }
 if(!selected||selected==='schedule-continuity'){
  const flow=require('./ui-schedule-atlas-continuity-flow.cjs');
  const fixtureText=fs.readFileSync(path.join(root,'tests','fixtures','active-art-v24.json'),'utf8');
  await runCase({name:'schedule-atlas-continuity-http',entry:url,flow:args=>flow({...args,fixtureText})});
 }
 if(!selected||selected==='gallery-accessibility'){
  const flow=require('./ui-gallery-accessibility-flow.cjs');
  await runCase({name:'gallery-accessibility-desktop-http',entry:url,flow});
  await runCase({name:'gallery-accessibility-touch-offline',entry:standaloneUrl,touch:true,flow});
 }
 if(includeAudio&&(!selected||selected==='audio')){
  const {observeAudio,runAudioFlow}=require('./ui-audio-flow.cjs');
  await runCase({name:'trusted-audio-offline',entry:standaloneUrl,setupPage:observeAudio,flow:runAudioFlow});
 }
}
module.exports={runExtraFlows,seedSave,verifyDurable};
