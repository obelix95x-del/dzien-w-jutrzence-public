/** Actual browser helper for v24 gallery accessibility/lifecycle, independent
 * of the optional responsive stage layout. Real context loss is requested via
 * WEBGL_lose_context when available; Canvas uses an explicitly synthetic
 * DOM-event fixture, never reported as real GPU loss. */
'use strict';
const assert=require('node:assert/strict');
module.exports=async function galleryAccessibilityFlow({page,touch=false,onEvidence=()=>{},requireRealContextLoss=false}){
 const id=n=>page.locator('#'+n),click=l=>touch?l.tap():l.click(),dialog=id('character-gallery'),stage=id('gallery-stage'),range=id('gallery-angle'),error=id('gallery-error');
 const wasReduced=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 const viewport=page.viewportSize(),font=await page.evaluate(()=>document.documentElement.style.fontSize);
 const before=await page.evaluate(()=>({state:JSON.stringify(SchoolGame.sim.state),pose:SchoolGame.player.getPose()}));
 // Read-only observation of the actual renderer's accepted submissions.
 await page.evaluate(()=>{const factory=window.SchoolRenderer;window.__galleryA11yQA={factory,attempted:0,drawn:0,latest:null,loss:null};
  window.SchoolRenderer=Object.freeze({...factory,create(canvas,...args){const r=factory.create(canvas,...args);if(canvas.parentElement?.id==='gallery-stage'&&typeof r.renderFrame==='function'){const original=r.renderFrame;r.renderFrame=function(camera,actors,time){const wall=performance.now(),q=window.__galleryA11yQA;q.attempted++;const result=original.call(this,camera,actors,time);if(result==='drawn'){q.drawn++;const p=actors[0];q.latest={camera:{...camera},id:p?.id,yaw:p?.yaw,phase:p?.walkPhase,blend:p?.walkBlend,time,wall,mode:r.mode,snack:p?.snackDemo,kind:p?.snackKind,snackTime:p?.snackTime,cash:p?.cashDemo,cashTime:p?.cashTime,light:r.getDaylight?.(),reduced:r.getReducedMotion?.()};if(q.loss?.restoredAt!==undefined&&!q.loss.after)q.loss.after=q.latest;}return result;};}return r;}});
 });
 const sequence=()=>page.evaluate(()=>__galleryA11yQA.drawn);
 const accepted=async(expected={})=>page.waitForFunction(({shot,blend,angle,after,light,reduced})=>{const q=window.__galleryA11yQA,f=q?.latest;if(!f||(after!==undefined&&q.drawn<=after))return false;
  const npc=SchoolWorld.npcs[Number(document.getElementById('gallery-person').value)],p=SchoolCharacterProfiles.get(npc),h=p?.height||1.72;
  const target=shot?(window.SchoolGalleryCamera?.forProfile(p,shot)||{y:shot==='portrait'?h*.90:h*.52,z:shot==='portrait'?-.68:-Math.max(1.98,h*1.25)}):null;
  return f.id===npc.id&&(!target||(Math.abs(f.camera.y-target.y)<1e-6&&Math.abs(f.camera.z-target.z)<1e-6))&&(!blend||(blend==='walk'?f.blend>.5:f.blend===0))&&(angle===undefined||Math.abs(f.yaw-(Math.PI+angle*Math.PI/180))<1e-6)&&(light===undefined||f.light===light)&&(reduced===undefined||f.reduced===reduced);
 },expected,{timeout:45000});
 const settle=()=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
 const expectAngle=async n=>{assert.equal(Number(await range.inputValue()),n);assert.equal(await id('gallery-angle-value').innerText(),n+'°');assert.equal(await range.getAttribute('aria-valuetext'),n+' stopni');};
 const hit=async n=>{const el=id(n);await el.scrollIntoViewIfNeeded();const row=await el.evaluate(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {w:r.width,h:r.height,hit:e===hit||e.contains(hit)};});assert(row.w>=43.5&&row.h>=43.5&&row.hit,`${n} actual target ${JSON.stringify(row)}`);};
 const native=['gallery-close','gallery-person','gallery-angle','gallery-zoom','gallery-light','gallery-reset','gallery-walk','gallery-precision','gallery-quality','gallery-snack-kind','gallery-snack','gallery-reset-view'];let contextKind=null,layoutCount=0;
 try{
  await click(id('character-gallery-btn'));await dialog.waitFor({state:'visible'});await stage.locator('canvas').waitFor({state:'visible'});await accepted({blend:'still',reduced:true});assert(await error.isHidden());assert(await id('gallery-close').evaluate(e=>e===document.activeElement),'Opening gallery must focus its visible close control');
  assert.equal(await id('gallery-person').locator('option').count(),await page.evaluate(()=>SchoolWorld.npcs.length));await expectAngle(Number(await range.inputValue()));
  // Native Tab order and actual keyboard operation of the degree slider.
  await id('gallery-close').focus();for(const n of ['gallery-stage','gallery-person','gallery-snack-kind','gallery-snack','gallery-angle']){
   await page.keyboard.press('Tab');assert(await id(n).evaluate(e=>e===document.activeElement),'Expected keyboard focus on '+n);
  }
  await page.keyboard.press('Home');await expectAngle(-180);await page.keyboard.press('ArrowRight');await expectAngle(-175);await page.keyboard.press('End');await expectAngle(180);await click(id('gallery-reset'));await expectAngle(0);
  await id('gallery-person').selectOption({index:4});let seq=await sequence();await id('gallery-zoom').selectOption('portrait');await accepted({shot:'portrait',angle:0,after:seq});
  seq=await sequence();await id('gallery-zoom').selectOption('full');await accepted({shot:'full',angle:0,after:seq});
  for(const light of ['08:00','16:00','10:30']){seq=await sequence();await id('gallery-light').selectOption(light);assert.equal(await id('gallery-light').inputValue(),light);await accepted({shot:'full',light,after:seq});}
  // Root 200% stress, not an OS zoom or native picker screenshot. Baseline
  // runtime must keep controls reachable and nonoverlapping even without the
  // separate rem/layout improvement.
  for(const [w,h,scale] of [[320,568,'100%'],[320,568,'200%'],[390,844,'100%'],[844,390,'100%']]){
   await page.setViewportSize({width:w,height:h});await page.evaluate(scale=>document.documentElement.style.fontSize=scale,scale);await settle();
   const geometry=await dialog.evaluate(d=>{const rows=[...d.querySelectorAll('button,select,input[type=range]')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return {id:e.id,x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};});return {width:innerWidth,overflow:d.scrollWidth>d.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1,rows};});
   assert(!geometry.overflow,`${w}×${h} ${scale} horizontal overflow`);assert(geometry.rows.every(r=>r.w>=43.5&&r.h>=43.5&&r.x>=-.5&&r.right<=w+.5),`${w}×${h} ${scale} target geometry ${JSON.stringify(geometry.rows)}`);
   for(let i=0;i<geometry.rows.length;i++)for(let j=i+1;j<geometry.rows.length;j++){const a=geometry.rows[i],b=geometry.rows[j];assert(Math.min(a.right,b.right)-Math.max(a.x,b.x)<.5||Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)<.5,`Gallery control overlap ${a.id}/${b.id}`);}
   for(const n of native)await hit(n);layoutCount++;if(w===320&&scale==='200%')await onEvidence('gallery-large-text-controls',page);
  }
  await page.setViewportSize({width:320,height:568});await page.evaluate(()=>document.documentElement.style.fontSize='100%');await settle();await click(id('gallery-reset'));await expectAngle(0);await stage.scrollIntoViewIfNeeded();
  // Real trusted touch gesture / mouse pointer. Vertical movement must scroll
  // the dialog rather than changing angle; no synthetic pointer dispatch.
  if(touch){const cdp=await page.context().newCDPSession(page);try{
    const sweep=async(dx,dy)=>{const b=await stage.boundingBox();assert(b);const x=b.x+b.width*.4,y=b.y+b.height*.55;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x,y}]});for(let i=1;i<=5;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:x+dx*i/5,y:y+dy*i/5}]});await page.waitForTimeout(16);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await settle();};
    await sweep(50,2);await expectAngle(40);await stage.scrollIntoViewIfNeeded();const scroll=await dialog.evaluate(e=>({top:e.scrollTop,max:e.scrollHeight-e.clientHeight}));assert(scroll.max-scroll.top>30,'fixture needs vertical scroll room');await sweep(2,-80);await expectAngle(40);await page.waitForFunction(top=>document.getElementById('character-gallery').scrollTop>top+1,scroll.top,{timeout:5000});
   }finally{await cdp.detach();}}
  else{const b=await stage.boundingBox();assert(b);const x=b.x+b.width*.4,y=b.y+b.height*.55;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+50,y,{steps:5});await page.mouse.up();await expectAngle(40);}
  // Explicit walk, context loss while walking, controls remain usable while
  // render pump sleeps, restore applies latest angle/shot without catch-up.
  // Reduced-motion users get a still prop, not a secretly ticking animation.
  // Switch only this explicit walking proof to no-preference, then restore.
  await page.emulateMedia({reducedMotion:'reduce'});seq=await sequence();
  await id('gallery-snack-kind').selectOption('fries');await click(id('gallery-snack'));
  await page.waitForFunction(n=>{const q=__galleryA11yQA,f=q.latest;return q.drawn>n&&f.snack&&f.kind==='fries'&&f.snackTime===0&&f.blend===0&&f.reduced===true;},seq);
  await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForFunction(()=>__galleryA11yQA.latest.snackTime>0);
  const bolek=await page.evaluate(()=>SchoolWorld.npcs.findIndex(p=>p.id==='student-bolek'&&p.fictionalCash===true));assert(bolek>=0);
  await id('gallery-person').selectOption({index:bolek});await hit('gallery-cash');await click(id('gallery-cash'));
  await page.waitForFunction(()=>{const f=__galleryA11yQA.latest;return f.id==='student-bolek'&&f.cash&&f.cashTime>0&&!f.snack&&f.blend===0;});
  await id('gallery-person').selectOption({index:4});await accepted({blend:'still',reduced:true});assert(await id('gallery-cash').isHidden());assert(!await page.evaluate(()=>__galleryA11yQA.latest.cash));
  seq=await sequence();await click(id('gallery-walk'));assert.equal(await id('gallery-walk').getAttribute('aria-pressed'),'true');await accepted({blend:'walk',angle:40,reduced:false,after:seq});
  contextKind=await page.evaluate(()=>{const q=__galleryA11yQA,canvas=document.querySelector('#gallery-stage canvas'),mode=q.latest.mode;let gl=null,extension=null;
   if(/^WebGL/.test(mode)){gl=canvas.getContext(mode.includes('2')?'webgl2':'webgl');extension=gl?.getExtension('WEBGL_lose_context');if(!extension)return 'webgl-extension-unavailable';}
   const loss=q.loss={kind:extension?'actual-webgl':'synthetic-canvas-event',gl,extension,canvas};
   canvas.addEventListener('webglcontextlost',e=>{loss.lostAt=performance.now();loss.before=q.latest;loss.attempts=q.attempted;loss.actualLost=extension?gl.isContextLost():null;},{once:true});
   canvas.addEventListener('webglcontextrestored',()=>{loss.restoredAt=performance.now();loss.actualRestored=extension?!gl.isContextLost():null;},{once:true});
   if(extension)extension.loseContext();else canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));return loss.kind;
  });
  if(requireRealContextLoss)assert.equal(contextKind,'actual-webgl','Real context-loss gate cannot substitute a synthetic fixture');
  if(contextKind!=='webgl-extension-unavailable'){
   await page.waitForFunction(()=>__galleryA11yQA.loss?.lostAt!==undefined);assert(await error.isVisible());assert(await error.evaluate(e=>e.parentElement.id==='gallery-stage'&&e.getAttribute('role')==='status'));assert(await stage.locator('canvas').count()===1);
   await click(id('gallery-reset'));await expectAngle(0);await id('gallery-zoom').selectOption('portrait');await stage.scrollIntoViewIfNeeded();await settle();
   assert(await page.evaluate(()=>__galleryA11yQA.attempted===__galleryA11yQA.loss.attempts),'Lost gallery must not spin/draw while controls change');await onEvidence('gallery-context-notice',page);
   // Intentional >1s blocked interval to distinguish suspended studio clock
   // from wall-clock catch-up. Not a performance benchmark.
   await page.waitForTimeout(1100);await page.evaluate(()=>{const l=__galleryA11yQA.loss;if(l.extension)l.extension.restoreContext();else l.canvas.dispatchEvent(new Event('webglcontextrestored'));});
   await page.waitForFunction(()=>__galleryA11yQA.loss?.after,null,{timeout:45000});
   await accepted({shot:'portrait',angle:0,blend:'walk',reduced:false});assert(await error.isHidden());
   const clock=await page.evaluate(()=>{const l=__galleryA11yQA.loss,b=l.before,a=l.after;return {kind:l.kind,lostMs:l.restoredAt-l.lostAt,timeDelta:a.time-b.time,wallMs:a.wall-b.wall,phaseDelta:a.phase-b.phase,actualLost:l.actualLost,actualRestored:l.actualRestored,mode:a.mode};});
   if(contextKind==='actual-webgl'){assert.equal(clock.actualLost,true);assert.equal(clock.actualRestored,true);}
   assert(clock.lostMs>=1000&&clock.timeDelta>=0&&Math.abs(clock.phaseDelta/6-clock.timeDelta)<1e-5,JSON.stringify(clock));
   assert(clock.wallMs-clock.timeDelta*1000>=clock.lostMs-350,'Walk clock caught up while context unavailable '+JSON.stringify(clock));
   console.log('Gallery context lifecycle (actual event type, not FPS): '+JSON.stringify(clock));
  }else console.log('Gallery real WebGL loss extension unavailable; no synthetic GPU claim.');
  seq=await sequence();await click(id('gallery-walk'));assert.equal(await id('gallery-walk').getAttribute('aria-pressed'),'false');await accepted({blend:'still',reduced:true,after:seq});
  if(touch)await click(id('gallery-close'));else await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});await page.waitForFunction(()=>document.activeElement===document.getElementById('character-gallery-btn')&&document.querySelectorAll('#gallery-stage canvas').length===0);
  // Reopen from actual user control, exactly one canvas and no stale walk.
  seq=await sequence();await click(id('character-gallery-btn'));await stage.locator('canvas').waitFor({state:'visible'});await accepted({blend:'still',reduced:true,after:seq});assert.equal(await stage.locator('canvas').count(),1);assert.equal(await id('gallery-walk').getAttribute('aria-pressed'),'false');await click(id('gallery-close'));await dialog.waitFor({state:'hidden'});await page.waitForFunction(()=>document.activeElement===document.getElementById('character-gallery-btn')&&document.querySelectorAll('#gallery-stage canvas').length===0);
  assert.deepEqual(await page.evaluate(()=>({state:JSON.stringify(SchoolGame.sim.state),pose:SchoolGame.player.getPose()})),before);
  console.log(`Gallery actual ${touch?'touch':'keyboard/mouse'}: ${layoutCount} reachable/nonoverlap layout states, native angle keys/drag, accepted camera/light/walk, ${contextKind}, close/reopen and unchanged progress/pose PASS.`);
  return {layoutCount,contextKind};
 }finally{
  await page.emulateMedia({reducedMotion:wasReduced?'reduce':'no-preference'}).catch(()=>{});
  await page.evaluate(font=>{document.documentElement.style.fontSize=font;const d=document.getElementById('character-gallery');if(d.open)d.close();if(window.__galleryA11yQA){window.SchoolRenderer=__galleryA11yQA.factory;delete window.__galleryA11yQA;}},font).catch(()=>{});
  if(viewport)await page.setViewportSize(viewport).catch(()=>{});
 }
};
