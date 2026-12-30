/** Browser-only physical stair/Atlas and new staffroom UI regression.
 * All movement uses visible travel/route controls and actual held guide input. */
'use strict';
const assert=require('node:assert/strict');
module.exports=async function stackedAtlasFlow({page,touch=false,onEvidence=()=>{}}){
 const id=n=>page.locator('#'+n),named=n=>page.getByRole('button',{name:n,exact:true}),click=l=>touch?l.tap():l.click();
 const pose=()=>page.evaluate(()=>SchoolGame.player.getPose()),state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(SchoolGame.sim.state))),floor=()=>page.evaluate(()=>SchoolGame.player.getFloor());
 const atlas=async(search)=>{await click(id('atlas-btn'));await id('sheet-atlas').waitFor({state:'visible'});if(!await id('atlas-fast-travel').isChecked())await id('atlas-fast-travel').check();await id('room-filter').fill(search);};
 await click(id('free-btn'));assert.equal(await floor(),0);const initial=await state();
 // Same-floor explicit travel remains available. The interior activity
 // near the rear stairwell gives a bounded physical guide path for CI;
 // the longer garden detour was tested separately on both input modes.
 await atlas('rozruch');const transfer=named('Przejdź do: Przerwa na rozruch');await transfer.waitFor({state:'visible'});const spawn=await pose();await click(transfer);await id('menu-modal').waitFor({state:'hidden'});assert.equal(await floor(),0);assert.notDeepEqual(await pose(),spawn);
 // The stair station is never a teleport, even from its own floor.
 await atlas('Schody na piętro');const stairRoute=named('Wyznacz trasę pieszo: Schody na piętro — idź do przodu');assert(await stairRoute.isVisible());assert.equal(await named('Przejdź do: Schody na piętro — idź do przodu').count(),0);
 const beforeStair=await pose();await click(stairRoute);await id('menu-modal').waitFor({state:'hidden'});assert.deepEqual(await pose(),beforeStair);assert.equal(await floor(),0);
 // Staffroom is a named Campus destination on the upper floor. Explicit
 // optional shortcut is labelled route-only and must preserve current pose.
 await atlas('Pokój nauczycielski');await id('room-floor').selectOption('1');await id('room-category').selectOption('campus');
 const row=id('room-rows').locator(':scope > div:visible');assert.equal(await row.count(),1);assert.match(await row.innerText(),/Piętro 1/);
 const staffRoute=named('Wyznacz trasę pieszo: Pokój nauczycielski');assert(await staffRoute.isVisible());assert.equal(await named('Przejdź do: Pokój nauczycielski').count(),0);assert.match(await id('atlas-fast-travel-help').innerText(),/Schody pokonujesz pieszo/);await onEvidence('stacked-atlas',page);
 const beforeRoute=await pose();await click(staffRoute);await id('menu-modal').waitFor({state:'hidden'});assert.deepEqual(await pose(),beforeRoute);assert.equal(await floor(),0);
 await page.waitForFunction(()=>SchoolGame.player.getNavigationStatus().targetId==='pokoj-nauczycielski');
 await page.waitForFunction(()=>document.getElementById('route-detail').textContent.includes('Do schodów'));
 assert(!((await id('route-detail').innerText()).startsWith('E')));await onEvidence('stacked-route',page);
 let cdp=null;
 try{
  if(touch){const guide=await page.locator('.school-guide-btn').boundingBox();assert(guide);cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:guide.x+guide.width/2,y:guide.y+guide.height/2}]});}
  else{await id('game').focus();await page.keyboard.down('g');}
  await page.waitForFunction(()=>SchoolGame.player.getFloor()===2,null,{timeout:90000});
  // Assert the steady mid-flight approach to the upper seam, not only
  // the brief seam-crossing frame. The HUD must not say 'Do schodów'
  // when the player is already physically walking on the stairs.
  await page.waitForFunction(()=>{const p=SchoolGame.player;if(p.getFloor()!==2)return false;const route=p.getRoute('pokoj-nauczycielski');return route?.walkingStairs&&route.stairStage==='approach'&&route.nextFloor===1&&document.getElementById('route-detail').textContent.startsWith('Idź po schodach');},null,{timeout:20000});
  assert(!((await id('route-detail').innerText()).startsWith('E')));await onEvidence('stacked-walking',page);
  await page.waitForFunction(()=>SchoolGame.player.getFloor()===1,null,{timeout:90000});
  await page.waitForFunction(()=>SchoolGame.player.getNear()?.id==='pokoj-nauczycielski',null,{timeout:90000});
 }finally{if(cdp){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}else await page.keyboard.up('g');}
 assert.equal(await floor(),1);assert.deepEqual(await state(),initial);
 await id('interact-btn').waitFor({state:'visible'});await click(id('interact-btn'));await id('lesson-modal').waitFor({state:'visible'});
 assert.equal(await id('lesson-content').locator('h2').innerText(),'Pokój nauczycielski');assert(await id('lesson-content').locator('h2').evaluate(el=>el===document.activeElement));assert.deepEqual(await state(),initial);await onEvidence('staffroom',page);
 const seatedFloorPose=await pose();await click(named('Wróć do gry'));assert(await id('lesson-modal').isHidden());assert.deepEqual(await pose(),seatedFloorPose);assert.equal(await floor(),1);
 // Same upper floor transfer stays a real optional transfer.
 await atlas('Historia');const history=named('Przejdź do: Historia');assert(await history.isVisible());const beforeHistory=await pose();await click(history);await id('menu-modal').waitFor({state:'hidden'});assert.equal(await floor(),1);assert.notDeepEqual(await pose(),beforeHistory);assert.deepEqual(await state(),initial);
 console.log('Stacked Atlas physical stair and cross-floor route-only labels/no teleport, actual continuous held guide 0→2→1, staffroom heading/no XP, same-floor explicit transfer PASS.');
};
