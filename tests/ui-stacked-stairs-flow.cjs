/** Future stacked-campus actual input acceptance. No direct setRoom/teleport:
 * select cross-level walking route, trusted G to approach, W across, reload
 * mid-stair, and trusted W down after reverse guided approach. Wrapper only
 * observes actual outer update before/after; not fixed-step or FPS benchmark. */
'use strict';
const assert=require('node:assert/strict');
module.exports=async function stackedStairsFlow({page,onEvidence=()=>{}}){
 const id=n=>page.locator('#'+n),named=n=>page.getByRole('button',{name:n,exact:true});
 const snapshot=()=>page.evaluate(()=>{const p=SchoolGame.player;return {pose:p.getPose(),physical:SchoolWorld.physical(p.camera),floor:p.getFloor(),sim:JSON.parse(JSON.stringify(SchoolGame.sim.state)),raw:localStorage.getItem('jutrzenkaPose')};});
 async function observe(){await page.evaluate(()=>{
  const p=SchoolGame.player,original=p.update;window.__physicalMotion=[];
  const snap=()=>{const {x,y,z}=SchoolWorld.physical(p.camera);return {x,y,z,floor:p.getFloor()};};
  p.update=function(dt,...args){const before=snap();const result=original.call(this,dt,...args);const after=snap();window.__physicalMotion.push({before,after,dt,active:args[0]});return result;};
 });}
 async function records(){return page.evaluate(()=>__physicalMotion.slice());}
 function validate(rows){
  const levels=[];let moved=0,maxXZ=0,maxY=0;
  for(const {before:a,after:b,dt} of rows){
   for(const v of [a.x,a.y,a.z,b.x,b.y,b.z,dt])assert(Number.isFinite(v));
   const xz=Math.hypot(b.x-a.x,b.z-a.z),y=Math.abs(b.y-a.y);maxXZ=Math.max(maxXZ,xz);maxY=Math.max(maxY,y);
   // Outer updates may contain several fixed substeps, never a chart-sized
   // jump. Bound by walking speed, capped frame time, one residual fixed
   // tick, and a small collision/float allowance; stair riser adds .1625m.
   const maxMove=3.45*(Math.min(.10,Math.max(0,dt))+1/120)+.02;
   assert(xz<=maxMove&&y<=.68*xz+.20,`visible physical discontinuity ${JSON.stringify({a,b,dt,maxMove})}`);
   if(a.floor!==b.floor)assert([0,2,1].indexOf(a.floor)>=0&&Math.abs([0,2,1].indexOf(a.floor)-[0,2,1].indexOf(b.floor))===1,'non-adjacent chart seam');
   if(levels.at(-1)!==a.floor)levels.push(a.floor);if(levels.at(-1)!==b.floor)levels.push(b.floor);
   moved+=xz;
  }
  return {levels,moved,maxXZ,maxY,frames:rows.length};
 }
 async function stable(){await page.waitForFunction(()=>{
  const p=SchoolGame.player;if(__physicalMotion.length<4||p.getNavigationStatus().active)return false;
  const a=__physicalMotion.slice(-4);return a.every(({before:b,after:c})=>Math.hypot(c.x-b.x,c.y-b.y,c.z-b.z)<1e-7);
 });return snapshot();}
 async function walkTarget(target){
  const label=await page.evaluate(id=>SchoolWorld.interactables.find(x=>x.id===id).label,target);
  const before=await snapshot();await id('atlas-btn').click();await id('sheet-atlas').waitFor({state:'visible'});await id('atlas-fast-travel').check();await id('room-filter').fill(label);
  const button=named('Wyznacz trasę pieszo: '+label);await button.waitFor({state:'visible'});assert.equal(await named('Przejdź do: '+label).count(),0,'Cross-floor transfer must not expose teleport control');
  await button.click();await id('menu-modal').waitFor({state:'hidden'});await page.waitForFunction(target=>SchoolGame.player.getNavigationStatus().targetId===target,target);
  const after=await snapshot();assert.deepEqual(after.pose,before.pose,'Cross-floor quick action physically teleported');assert.deepEqual(after.sim,before.sim);
 }
 async function guideToSeam(target,floor,direction){
  await id('game').focus();await page.keyboard.down('g');
  try{await page.waitForFunction(({target,floor,direction})=>{const p=SchoolGame.player,r=p.getRoute(target);return p.getFloor()===floor&&p.getNavigationStatus().active&&r?.walkingStairs&&r.stairStage==='crossing'&&Math.cos(p.camera.yaw)*direction>.95;},{target,floor,direction},{timeout:90000});}
  finally{await page.keyboard.up('g');}
  // Guide release stops future assistance, not necessarily tiny bounded
  // inertia. Manual W must then physically cross the visible stair.
  await page.waitForFunction(()=>!SchoolGame.player.getNavigationStatus().active);
  assert.match(await id('route-detail').innerText(),/schod/i);assert.doesNotMatch(await id('route-detail').innerText(),/E\s*[·:]/);
 }
 async function holdW(predicate,arg){await page.keyboard.down('w');try{await page.waitForFunction(predicate,arg,{timeout:45000});}finally{await page.keyboard.up('w');}}
 await id('free-btn').click();await id('hud').waitFor({state:'visible'});await observe();const initial=await snapshot();assert.equal(initial.floor,0);
 await walkTarget('pokoj-nauczycielski');await guideToSeam('pokoj-nauczycielski',0,1);
 await holdW(()=>SchoolGame.player.getFloor()===2&&SchoolGame.player.camera.z>(SchoolWorld.stair.startZ+SchoolWorld.stair.endZ)/2);
 const halfway=await stable(),ascentStart=validate(await records());assert.equal(halfway.floor,2);assert.deepEqual(ascentStart.levels,[0,2]);assert(halfway.physical.y>initial.physical.y+1.5);await onEvidence('stairs-midway',page);
 // Actual same-file reload persists the true stair chart and physical height.
 await page.reload();await id('continue-btn').waitFor({state:'visible'});await id('continue-btn').click();await id('hud').waitFor({state:'visible'});
 const resumed=await snapshot();assert.equal(resumed.floor,2);assert.deepEqual(resumed.pose,halfway.pose);assert(Math.abs(resumed.physical.y-halfway.physical.y)<.003);assert.deepEqual(resumed.sim,initial.sim);await observe();
 await id('game').focus();await holdW(()=>SchoolGame.player.getFloor()===1&&SchoolGame.player.camera.z>SchoolWorld.stair.exitZ+.6);
 const upper=await stable(),ascentEnd=validate(await records());assert.deepEqual(ascentEnd.levels,[2,1]);assert(upper.physical.y-initial.physical.y>3.7);await onEvidence('stairs-upper',page);
 await walkTarget('math');await guideToSeam('math',1,-1);
 await holdW(()=>SchoolGame.player.getFloor()===0&&SchoolGame.player.camera.z<SchoolWorld.stair.entryZ-.5);
 const lower=await stable(),descent=validate(await records());assert.deepEqual(descent.levels,[2,1,2,0]);assert(Math.abs(lower.physical.y-initial.physical.y)<.2);assert.deepEqual(lower.sim,initial.sim);await onEvidence('stairs-lower',page);
 console.log('Actual cross-floor Atlas walking-only action + guide approach + trusted W up/down, physical chart continuity, actual mid-stair durable reload, no simulation change',JSON.stringify({ascentStart,ascentEnd,descent}));
};
