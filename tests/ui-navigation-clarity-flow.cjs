/** Browser-only: settings/atlas quick-travel controls share one existing preference.
 * Actual visible interactions verify choosing a route never teleports, even
 * when explicit quick travel is enabled, and preference survives reload. */
'use strict';
const assert=require('node:assert/strict');
module.exports=async function navigationClarityFlow({page,touch=false,onEvidence=()=>{}}){
 const id=n=>page.locator('#'+n),named=n=>page.getByRole('button',{name:n,exact:true}),click=l=>touch?l.tap():l.click();
 const options=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('jutrzenkaOptions')||'{}'));
 const pose=()=>page.evaluate(()=>SchoolGame.player.getPose());
 const state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(SchoolGame.sim.state)));
 const setting=id('settings-fast-travel'),atlas=id('atlas-fast-travel'),travel=named('Przejdź do: Matematyka');
 const enable='Włącz szybkie przejście w atlasie',disable='Wyłącz szybkie przejście w atlasie';
 const goSettings=async()=>{await click(id('menu-btn'));await click(id('tab-settings'));await id('sheet-settings').waitFor({state:'visible'});};
 const atlasTab=async()=>{await click(id('tab-atlas'));await id('sheet-atlas').waitFor({state:'visible'});await id('room-filter').fill('matematyka');};
 const settingsTab=async()=>{await click(id('tab-settings'));await id('sheet-settings').waitFor({state:'visible'});};
 async function verifySetting(enabled){
  assert.equal(await setting.innerText(),enabled?disable:enable);assert.equal(await setting.getAttribute('aria-describedby'),'settings-fast-travel-help');
  assert.match(await id('settings-fast-travel-help').innerText(),/dodatkowe przyciski przejścia/);assert.match(await id('settings-fast-travel-help').innerText(),/prowadzenie.*działa niezależnie/);
  const rect=await setting.boundingBox();const viewport=page.viewportSize();assert(rect&&rect.width>=44&&rect.height>=44&&rect.x>=0&&rect.x+rect.width<=viewport.width+.5);
 }
 async function verifyAtlas(enabled){
  assert.equal(await atlas.isChecked(),enabled);assert.equal(await atlas.getAttribute('aria-describedby'),'atlas-fast-travel-help');
  assert(await page.getByRole('checkbox',{name:'Pokaż przyciski szybkiego przejścia',exact:true}).isVisible());
  assert.match(await id('atlas-fast-travel-help').innerText(),/Nazwa miejsca wyznacza trasę/);assert.match(await id('atlas-fast-travel-help').innerText(),/Tylko dodatkowy przycisk przejścia przenosi postać/);
  assert.equal(await travel.isVisible(),enabled);assert(await id('room-rows').getByRole('button',{name:'Matematyka',exact:true}).isVisible());
 }
 await click(id('start-btn'));await id('hud').waitFor({state:'visible'});const spawn=await pose(),initial=await state();
 assert.equal(!!(await options()).autoAdvance,false,'New profile must disable quick travel by default');
 await goSettings();await verifySetting(false);await click(setting);await verifySetting(true);assert.equal((await options()).autoAdvance,true);
 await atlasTab();await verifyAtlas(true);await atlas.uncheck();await verifyAtlas(false);assert.equal((await options()).autoAdvance,false);
 await settingsTab();await verifySetting(false);await atlasTab();await atlas.check();await verifyAtlas(true);assert.equal((await options()).autoAdvance,true);
 await settingsTab();await verifySetting(true);assert.deepEqual(await pose(),spawn);assert.deepEqual(await state(),initial);
 await onEvidence('quick-travel-settings',page);
 // The ordinary Atlas destination remains a route, not a transfer.
 await atlasTab();await onEvidence('quick-travel-atlas',page);await click(id('room-rows').getByRole('button',{name:'Matematyka',exact:true}));
 await id('menu-modal').waitFor({state:'hidden'});
 await page.waitForFunction(()=>SchoolGame.player.getNavigationStatus().targetId==='math');
 await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
 assert.deepEqual(await pose(),spawn,'Choosing a route must not teleport even with quick travel enabled');
 assert.deepEqual(await state(),initial);assert.equal(await page.evaluate(()=>SchoolGame.player.getNavigationStatus().available),true);
 assert.equal(await page.evaluate(()=>SchoolGame.player.getNavigationStatus().active),false);
 // Actual trusted keyboard assistance follows a route continuously, not by
 // teleport; observe movement rather than assuming a wall-clock duration.
 if(!touch){
  await id('game').focus();await page.keyboard.down('g');
  try{await page.waitForFunction(start=>SchoolGame.player.getNavigationStatus().active&&Math.hypot(SchoolGame.player.camera.x-start.x,SchoolGame.player.camera.z-start.z)>.15,spawn,{timeout:20000});}
  finally{await page.keyboard.up('g');}
  await page.waitForFunction(()=>!SchoolGame.player.getNavigationStatus().active);
  const guided=await pose();assert(Math.hypot(guided.x-spawn.x,guided.z-spawn.z)>.1,'Actual guide did not move along the selected route');
  assert.notEqual(await page.evaluate(()=>SchoolGame.player.getNear()?.id),'math','Short guide is continuous motion, not explicit teleport');
  assert.equal(await page.evaluate(()=>SchoolGame.player.getNavigationStatus().targetId),'math');assert.deepEqual(await state(),initial);
 }
 // Only the separately labelled explicit travel button moves the player to the chosen destination immediately.
 await click(id('atlas-btn'));await id('sheet-atlas').waitFor({state:'visible'});await id('room-filter').fill('matematyka');await verifyAtlas(true);await click(travel);
 await id('menu-modal').waitFor({state:'hidden'});await id('interact-btn').waitFor({state:'visible'});
 await page.waitForFunction(()=>SchoolGame.player.getNear()?.id==='math');assert.notDeepEqual(await pose(),spawn);assert.deepEqual(await state(),initial);
 await page.reload({waitUntil:'domcontentloaded'});await id('continue-btn').waitFor({state:'visible',timeout:45000});
 assert.equal((await options()).autoAdvance,true,'Saved historic autoAdvance preference must survive actual reload');
 await click(id('continue-btn'));await goSettings();await verifySetting(true);await click(setting);await verifySetting(false);assert.equal((await options()).autoAdvance,false);
 await atlasTab();await verifyAtlas(false);assert.deepEqual(await state(),initial);
 console.log('Actual default-off and setting ↔ Atlas quick-travel parity, persistent original key, route-only no teleport when enabled, actual trusted G guide movement/release on keyboard, explicit Math travel and reload PASS.');
};
