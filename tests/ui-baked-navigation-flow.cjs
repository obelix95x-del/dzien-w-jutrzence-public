/* Browser-only v21 static navigation proof. Fresh isolated test profile;
 * trusts no real save, makes no file mutation, never replaces Canvas drawing. */
'use strict';
const assert=require('node:assert/strict');
async function observeBakedNavigation(page,{entry,corrupt=false}){
 assert(entry,'Exact served or packaged fixture URL required');
 await page.addInitScript(({entry,corrupt})=>{
  if(location.href!==entry)return;
  // Deliberately disable idle prewarm so the initial real Start route is cold.
  window.requestIdleCallback=window.cancelIdleCallback=undefined;
  let original=null,fixture=null,planner=null;
  window.__qaBaked={get original(){return original;},get fixture(){return fixture;},get planner(){return planner;}};
  Object.defineProperty(window,'SchoolNavigationBaked',{configurable:true,set(value){
   original=value;let actual=value;
   if(corrupt){
    // Synthetic same-entry data corruption only; never modify the generated
    // repository file or a save. Flip exactly one checksum character.
    actual=JSON.parse(JSON.stringify(value));const r=actual.grids[0],before=r.checksum;
    r.checksum=before.slice(0,-1)+(before.endsWith('0')?'1':'0');
    fixture={floor:r.id,before,after:r.checksum};
   }
   Object.defineProperty(window,'SchoolNavigationBaked',{configurable:true,writable:true,value:actual});
  }});
  // Observe the actual live planner instance; no replacement solve or motion.
  Object.defineProperty(window,'SchoolNavigationPlanner',{configurable:true,set(api){
   const observed=Object.freeze({...api,create(...args){planner=api.create(...args);return planner;}});
   Object.defineProperty(window,'SchoolNavigationPlanner',{configurable:true,writable:true,value:observed});
  }});
 },{entry,corrupt});
}
async function installFrameWindow(page){
 await page.evaluate(()=>{
  const {player,renderer}=SchoolGame;renderer.setQuality('eco');
  const request=window.requestAnimationFrame,cancel=window.cancelAnimationFrame;
  const pending=new Map(),draws=[],routes=[],clicks=[],keys=[];let sequence=-1,hold=false;
  const render=renderer.renderFrame,query=player.getRoute;
  const click=e=>{if(e.target?.closest?.('#start-btn'))clicks.push({at:performance.now(),trusted:e.isTrusted});};
  const key=e=>{if(e.code==='KeyG')keys.push({at:performance.now(),trusted:e.isTrusted,draws:draws.length,activeElement:document.activeElement?.id});};
  document.addEventListener('click',click,{capture:true});document.addEventListener('keydown',key,{capture:true});
  window.requestAnimationFrame=cb=>{if(!hold)return request.call(window,cb);const id=sequence--;pending.set(id,cb);return id;};
  window.cancelAnimationFrame=id=>{if(id<0)pending.delete(id);else cancel.call(window,id);};
  player.getRoute=function(target){const start=performance.now(),route=query.call(this,target);routes.push({start,end:performance.now(),route:route?JSON.parse(JSON.stringify(route)):null,target:typeof target==='string'?target:target?.id||null});return route;};
  renderer.renderFrame=function(...args){const start=performance.now(),status=render.apply(this,args);if(status==='drawn'){
   draws.push({start,end:performance.now(),pose:player.getPose(),target:player.getNavigationStatus().targetId});hold=true;
  }return status;};
  window.__qaFrameWindow={draws,routes,clicks,keys,
   // Resume real queued app callbacks in a native animation frame. Keep the
   // following RAF parked so the guide input window has an exact draw ordinal.
   resume(){const callbacks=[...pending.values()];if(!callbacks.length)return false;pending.clear();request.call(window,time=>{for(const cb of callbacks)cb(time);});return true;},
   release(){hold=false;const callbacks=[...pending.values()];pending.clear();window.requestAnimationFrame=request;window.cancelAnimationFrame=cancel;renderer.renderFrame=render;player.getRoute=query;document.removeEventListener('click',click,true);document.removeEventListener('keydown',key,true);if(callbacks.length)request.call(window,time=>{for(const cb of callbacks)cb(time);});delete window.__qaFrameWindow;}
  };
 });
}
async function runBakedNavigationFlow({page,corrupt=false,reference=null}){
 assert.match(await page.evaluate(()=>SchoolGame.renderer.mode),/^Canvas/);
 const pre=await page.evaluate(()=>({state:SchoolGame.player.prepareNavigation(0),stats:__qaBaked.planner.stats(),fixture:__qaBaked.fixture,chartCount:SchoolWorld.floorZones.length,stacked:!!SchoolWorld.stair?.stacked,grids:__qaBaked.original.grids.map(({id,width,height})=>({id,width,height}))}));
 assert.equal(pre.state.ready,0,'Cold fixture unexpectedly prewarmed');assert.equal(pre.state.worked,0);assert.equal(pre.stats.bakedGrids,0);assert.equal(pre.grids.length,pre.chartCount);if(pre.stacked)assert.equal(pre.chartCount,3);
 if(corrupt){assert(pre.fixture&&pre.fixture.before!==pre.fixture.after,'Synthetic corruption not installed');assert.equal(pre.fixture.floor,pre.grids[0].id);}else assert.equal(pre.fixture,null);
 await installFrameWindow(page);let held=false;
 try{
  assert(await page.locator('#start-btn').isVisible());await page.locator('#start-btn').click({force:true});
  await page.waitForFunction(()=>__qaFrameWindow.draws.length===1&&SchoolGame.player.getNavigationStatus().targetId==='math',undefined,{polling:50,timeout:60000});
  const first=await page.evaluate(()=>({frame:__qaFrameWindow.draws[0],nav:SchoolGame.player.getNavigationStatus(),pose:SchoolGame.player.getPose(),firstQuery:__qaFrameWindow.routes.find(x=>x.target==='math'),click:__qaFrameWindow.clicks[0],stats:__qaBaked.planner.stats(),floor:SchoolGame.player.getFloor(),route:__qaFrameWindow.routes.find(x=>x.target==='math')?.route}));
  assert(first.nav.available&&first.firstQuery?.route&&first.click?.trusted,'Real Start did not compute an available cold route');
  assert(first.route&&first.route.length>1);assert.equal(first.floor,pre.grids[0].id);assert.equal(first.stats.readyGrids,1);assert.equal(first.stats.bakedGrids,corrupt?0:1);assert.equal(first.stats.workItems,2*pre.grids[0].width*pre.grids[0].height);
  held=true;await page.keyboard.down('g');
  const accepted=await page.evaluate(()=>({nav:SchoolGame.player.getNavigationStatus(),event:__qaFrameWindow.keys[0],draws:__qaFrameWindow.draws.length,pose:SchoolGame.player.getPose()}));
  assert(accepted.event,'Trusted G event was not observed');assert.equal(accepted.draws,1);assert.equal(accepted.event.draws,1);assert.equal(accepted.event.trusted,true);assert.equal(accepted.event.activeElement,'game');assert.equal(accepted.nav.active,true,'Trusted G before second actual draw must activate guide synchronously');assert.deepEqual(accepted.pose,first.pose);
  let moved=false;for(let frame=1;frame<=3&&!moved;frame++){
   assert(await page.evaluate(()=>__qaFrameWindow.resume()),'Actual pending app frame must exist');
   await page.waitForFunction(n=>__qaFrameWindow.draws.length>n,frame,{polling:50,timeout:60000});
   const state=await page.evaluate(()=>({pose:SchoolGame.player.getPose(),nav:SchoolGame.player.getNavigationStatus()}));assert(state.nav.active);moved=Math.hypot(state.pose.x-first.pose.x,state.pose.z-first.pose.z)>.001;
  }
  assert(moved,'Real resumed Canvas frames did not move held guide');await page.keyboard.up('g');held=false;assert.equal(await page.evaluate(()=>SchoolGame.player.getNavigationStatus().active),false);
  const complete=await page.evaluate(()=>{
   let s,rounds=0;do{s=SchoolGame.player.prepareNavigation(128);if(s.worked>128||++rounds>1000)throw Error('Navigation item budget');}while(!s.complete);
   return {stats:__qaBaked.planner.stats(),data:__qaBaked.planner.exportBaked(),original:__qaBaked.original,draws:__qaFrameWindow.draws.length};
  });
  assert.equal(complete.stats.readyGrids,pre.grids.length);assert.equal(complete.stats.bakedGrids,corrupt?pre.chartCount-1:pre.chartCount);assert.equal(complete.stats.workItems,pre.grids.reduce((sum,g)=>sum+2*g.width*g.height,0));assert.deepEqual(complete.data,complete.original,'Accepted baked/fallback graph must be byte-identical to clean original');
  const result={route:first.route,data:complete.data};if(reference)assert.deepEqual(result,reference,'Corrupt fixture must preserve exact clean route and graph');
  console.log(`Baked ${corrupt?'synthetic checksum fallback':'healthy'}: ${first.stats.bakedGrids}→${complete.stats.bakedGrids} accepted baked grids; trusted G after actual draw #1 before #2, movement after real resume and release; graph and route parity.`);
  return result;
 }finally{
  if(held)await page.keyboard.up('g').catch(()=>{});
  if(!page.isClosed())await page.evaluate(()=>window.__qaFrameWindow?.release());
 }
}
const prepareHealthy=(page,entry)=>observeBakedNavigation(page,{entry,corrupt:false});
const prepareCorruption=(page,entry)=>observeBakedNavigation(page,{entry,corrupt:true});
const firstFrame=args=>runBakedNavigationFlow({...args,corrupt:false,reference:null});
function corruptFallback(args){assert(args.reference,'Clean reference from separate fresh profile required');return runBakedNavigationFlow({...args,corrupt:true});}
module.exports={prepareHealthy,firstFrame,prepareCorruption,corruptFallback};
