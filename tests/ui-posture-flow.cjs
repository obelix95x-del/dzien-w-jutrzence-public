/* Fictional furniture seating and crouch through real Canvas browser controls.
 * No direct player pose mutation, model transition or debug lesson invocation. */
'use strict';
const assert=require('node:assert/strict');
module.exports=async function postureFlow({page,touch=false}){
 const id=name=>page.locator('#'+name),btn=name=>page.getByRole('button',{name,exact:true}),click=l=>touch?l.tap():l.click();
 const pose=()=>page.evaluate(()=>SchoolGame.player.getPose());
 const camera=()=>page.evaluate(()=>({...SchoolGame.player.camera}));
 const seat=()=>page.evaluate(()=>SchoolGame.player.getFreeSeat());
 const nav=()=>page.evaluate(()=>SchoolGame.player.getNavigationStatus());
 const stepFrames=()=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
 const upright=async y=>{await page.waitForFunction(y=>Math.abs(SchoolGame.player.camera.y-y)<.02,y,{timeout:20000});};
 const crouched=async y=>{await page.waitForFunction(y=>Math.abs(SchoolGame.player.camera.y-(y-.58))<.035,y,{timeout:20000});};
 const crouchBtn=page.locator('.school-crouch-btn');
 await click(id('free-btn'));await id('hud').waitFor({state:'visible'});await stepFrames();
 if(touch){
  await id('touch-pad').waitFor({state:'visible'});
  // Both directions matter: a responsive transition can briefly stack the
  // old portrait actions at a new landscape position (or reverse).
  for(const [w,h] of [[390,844],[320,568],[844,390],[320,568],[844,390],[390,844]]){
   await page.setViewportSize({width:w,height:h});
   const b=await page.evaluate(()=>{
    const box=selector=>{const el=document.querySelector(selector),r=el?.getBoundingClientRect();if(!r)return null;
      const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      return {x:r.left,y:r.top,right:r.right,bottom:r.bottom,w:r.width,h:r.height,hit:!!hit&&el.contains(hit)};};
    return {vw:innerWidth,vh:innerHeight,targets:['.school-crouch-btn','.school-jump-btn','.school-sprint-btn','.school-thumbstick'].map(box)};
   });
   for(const t of b.targets)assert(t&&t.hit&&t.w>=44&&t.h>=44&&t.x>=0&&t.y>=0&&t.right<=b.vw+.1&&t.bottom<=b.vh+.1,`${w}x${h}: invalid posture/input hit target ${JSON.stringify(t)}`);
   for(let i=0;i<b.targets.length;i++)for(let j=i+1;j<b.targets.length;j++){
    const a=b.targets[i],c=b.targets[j];assert(!(Math.min(a.right,c.right)-Math.max(a.x,c.x)>.1&&Math.min(a.bottom,c.bottom)-Math.max(a.y,c.y)>.1),`${w}x${h}: posture/input overlap ${i}/${j}`);
   }
  }
  await page.setViewportSize({width:390,height:844});await stepFrames();
 }
 const standing=await camera(),startPose=await pose();
 if(touch){await click(crouchBtn);assert.equal(await crouchBtn.getAttribute('aria-pressed'),'true');}
 else {await id('game').focus();await page.keyboard.down('c');}
 await crouched(standing.y);assert.deepEqual(await pose(),startPose,'Crouch must preserve safe standing x/z/yaw/pitch');
 if(touch)await click(btn('Skok'));else await page.keyboard.press('Space');
 const excursion=await page.evaluate(async y=>{
   const start=performance.now();let peak=0,frames=0;
   while((performance.now()-start<600||frames<8)&&performance.now()-start<15000){
     await new Promise(ok=>requestAnimationFrame(ok));frames++;peak=Math.max(peak,Math.abs(SchoolGame.player.camera.y-y));
   }return {peak,frames};
 },standing.y-.58);
 assert(excursion.frames>=8&&excursion.peak<.035,'Actual jump input must remain blocked through the crouched motion window');
 if(touch){await click(crouchBtn);assert.equal(await crouchBtn.getAttribute('aria-pressed'),'false');}
 else await page.keyboard.up('c');
 await upright(standing.y);
 // A journal pause clears held/toggled crouch. No stale key should reactivate it.
 if(touch)await click(crouchBtn);else await page.keyboard.down('Control');await crouched(standing.y);
 await click(id('menu-btn'));await id('menu-modal').waitFor({state:'visible'});await upright(standing.y);
 await click(id('close-menu'));await id('menu-modal').waitFor({state:'hidden'});await stepFrames();await upright(standing.y);
 if(touch)assert.equal(await crouchBtn.getAttribute('aria-pressed'),'false');else await page.keyboard.up('Control');
 // In v18 a selected far destination remains selected while crouching.
 // Guidance must pause with an honest explanation, not a misleading arrow.
 await click(id('atlas-btn'));await id('sheet-atlas').waitFor({state:'visible'});
 assert.equal(await id('atlas-fast-travel').isChecked(),false,'Fresh profile must not fast travel');
 await id('room-filter').fill('matematyka');await click(btn('Matematyka'));
 await id('menu-modal').waitFor({state:'hidden'});
 await page.waitForFunction(()=>SchoolGame.player.getNavigationStatus().available&&document.getElementById('goal-label').textContent==='Matematyka');
 const selectedRoute=await nav(),routePose=await pose();assert(selectedRoute.targetId);assert.deepEqual(routePose,startPose,'Selecting a guided route must not teleport the player');
 if(touch)await click(crouchBtn);else {await id('game').focus();await page.keyboard.down('c');}
 await page.waitForFunction(()=>document.getElementById('goal-kicker').textContent==='KUCASZ');
 assert.equal((await nav()).targetId,selectedRoute.targetId);assert.equal((await nav()).available,false);
 assert.equal(await id('goal-label').innerText(),'Matematyka');assert.match(await id('route-detail').innerText(),/Wyprostuj się/);
 assert(await id('route-arrow').isHidden());
 if(touch)assert(await page.locator('.school-guide-btn').isDisabled());
 else {await page.keyboard.down('g');await stepFrames();await page.keyboard.up('g');assert.equal((await nav()).active,false);}
 if(touch)await click(crouchBtn);else await page.keyboard.up('c');
 await upright(standing.y);await page.waitForFunction(()=>SchoolGame.player.getNavigationStatus().available&&document.getElementById('goal-kicker').textContent!=='KUCASZ');
 assert.equal((await nav()).targetId,selectedRoute.targetId);assert.equal((await nav()).active,false);assert.deepEqual(await pose(),routePose);
 const quickMove=async(search,label)=>{
  await click(id('atlas-btn'));await id('sheet-atlas').waitFor({state:'visible'});
  if(!await id('atlas-fast-travel').isChecked())await id('atlas-fast-travel').check();
  await id('room-filter').fill(search);await click(btn('Przejdź do: '+label));
  await id('menu-modal').waitFor({state:'hidden'});await stepFrames();
  await id('interact-btn').waitFor({state:'visible'});
 };
 // Authored bench adjacent to the existing fictional club marker; use the
 // actual opt-in atlas fast-travel, not arbitrary synthetic coordinates.
 await quickMove('klub','Przerwa w klubie odkrywców');
 if(touch){
  // Mark the rest destination normally if it still has route priority, then
  // approach the bench with a genuine touch joystick contact facing forward.
  const kind=()=>page.evaluate(()=>SchoolGame.player.getNear()?.kind);
  if(await kind()==='rest')await click(id('interact-btn'));
  if(await kind()!=='seat'){
   const stick=await page.locator('.school-thumbstick').boundingBox();assert(stick);
   const cdp=await page.context().newCDPSession(page);
   const touchPoint={x:stick.x+stick.width*.5,y:stick.y+stick.height*.15,id:1};
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touchPoint]});
   try{await page.waitForFunction(()=>SchoolGame.player.getNear()?.kind==='seat',null,{timeout:20000});}
   finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
   await stepFrames();
  }
  await page.waitForFunction(()=>SchoolGame.player.getNear()?.kind==='seat',null,{timeout:20000});
 }
 // The real joystick release has a short inertial braking tail. Observe
 // three successive identical poses before establishing the exact safe
 // return point; do not mutate player input or position in the test.
 assert(await page.evaluate(async()=>{
   let last=JSON.stringify(SchoolGame.player.getPose()),stable=0;
   const deadline=performance.now()+15000;
   while(stable<3&&performance.now()<deadline){
     await new Promise(ok=>requestAnimationFrame(ok));
     const next=JSON.stringify(SchoolGame.player.getPose());
     stable=next===last?stable+1:0;last=next;
   }
   return stable>=3;
 }),'Standing pose did not settle after real movement');
 const beforeSeat=await pose(),beforeHeight=(await camera()).y;
 if(touch)await click(id('interact-btn'));else {await id('game').focus();await page.keyboard.press('f');}
 await page.waitForFunction(()=>!!SchoolGame.player.getFreeSeat(),null,{timeout:20000});
 const sitting=await camera(),seated=await seat();assert(seated.active&&seated.eyeHeight===1.19);
 assert.equal(seated.id,touch?'seat-50':'seat-49','Expected the verified local club-bench seat');
 assert.deepEqual(await pose(),beforeSeat,'Seated save pose is the previous safe standing point');
 assert(Math.abs(sitting.y-(beforeHeight-.46))<.035,'Bench camera uses authored seated eye height');
 assert.equal(await page.evaluate(()=>SchoolGame.player.getNear()?.kind),'stand');
 await page.waitForFunction(()=>document.querySelector('#goal-label').textContent.trim()==='Siedzisz',null,{timeout:20000});
 assert(await id('route-arrow').isHidden(),'Seated HUD cannot advertise route direction');
 assert.match(await id('route-detail').innerText(),/E\s*\/\s*F.*wstań/i);
 assert.equal((await nav()).available,false,'Seated HUD clears unavailable route');
 if(touch){
  // The actual Wstań action must remain separately hit-testable when text is
  // enlarged; disabled controls may be visible but cannot cover it.
  const old=await page.evaluate(()=>document.documentElement.style.fontSize);
  for(const scale of ['','200%']){
   await page.evaluate(scale=>document.documentElement.style.fontSize=scale,scale);
   for(const [w,h] of [[320,568],[844,390],[390,844]]){
    await page.setViewportSize({width:w,height:h});
    const geometry=await page.evaluate(()=>{
      const selectors=['#interact-btn','.school-crouch-btn','.school-jump-btn','.school-sprint-btn','.school-thumbstick'];
      const boxes=selectors.map(selector=>{
        const el=document.querySelector(selector);const r=el?.getBoundingClientRect();
        if(!r||!r.width||!r.height)return null;
        const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
        return {selector,left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height,hit:!!hit&&el.contains(hit)};
      }).filter(Boolean);return {boxes,w:innerWidth,h:innerHeight};
    });
    const stand=geometry.boxes.find(b=>b.selector==='#interact-btn');
    assert(stand&&stand.hit&&stand.width>=44&&stand.height>=44&&stand.left>=0&&stand.top>=0&&stand.right<=geometry.w+.1&&stand.bottom<=geometry.h+.1,`Seated action obscured at ${w}x${h} ${scale||'100%'}: ${JSON.stringify(stand)}`);
    for(const other of geometry.boxes.filter(b=>b!==stand))assert(!(Math.min(stand.right,other.right)-Math.max(stand.left,other.left)>.1&&Math.min(stand.bottom,other.bottom)-Math.max(stand.top,other.top)>.1),`Stand overlaps ${other.selector} at ${w}x${h} ${scale||'100%'}`);
   }
  }
  await page.evaluate(old=>document.documentElement.style.fontSize=old,old);await page.setViewportSize({width:390,height:844});await stepFrames();
 }
 if(touch){assert(await btn('Skok').isDisabled());assert(await crouchBtn.isDisabled());assert.equal(await crouchBtn.getAttribute('aria-pressed'),'false');assert(await page.locator('.school-guide-btn').isDisabled());}
 else {
  await page.keyboard.down('g');await stepFrames();assert.equal((await nav()).active,false,'Guidance must not start from a seated camera');await page.keyboard.up('g');
  await page.keyboard.down('w');await page.keyboard.press('Space');await stepFrames();await page.keyboard.up('w');
 }
 const unchanged=await camera();assert.equal(unchanged.x,sitting.x);assert.equal(unchanged.z,sitting.z);assert.equal(unchanged.y,sitting.y);
 assert.equal((await nav()).active,false);
 // Pausing to the journal preserves the chosen free seat (not a lesson seat).
 await click(id('menu-btn'));await id('menu-modal').waitFor({state:'visible'});assert.deepEqual(await seat(),seated);assert.deepEqual(await pose(),beforeSeat);
 await click(id('close-menu'));await id('menu-modal').waitFor({state:'hidden'});await stepFrames();assert.deepEqual(await seat(),seated);
 if(touch)await click(id('interact-btn'));else await page.keyboard.press('e');
 await page.waitForFunction(()=>!SchoolGame.player.getFreeSeat(),null,{timeout:20000});assert.deepEqual(await pose(),beforeSeat);await upright(beforeHeight);
 if(!touch){
  // Free-seat camera itself must never persist across a real page reload.
  await page.keyboard.press('f');await page.waitForFunction(()=>!!SchoolGame.player.getFreeSeat(),null,{timeout:20000});
  await page.reload();await id('continue-btn').waitFor({state:'visible'});await click(id('continue-btn'));await stepFrames();
  assert.equal(await seat(),null);assert.deepEqual(await pose(),beforeSeat);await upright(beforeHeight);
  // Hold C during the trip into a quiz. Modal entry clears movement. A held
  // repeated C or F must not answer; only a new intentional C can select C.
  await quickMove('matematyka','Matematyka');await id('game').focus();await page.keyboard.down('c');
  await click(id('interact-btn'));await click(id('lesson-picker').locator('button').first());await click(btn('Szybki test'));
  const before=await page.evaluate(()=>{const s=SchoolGame.sim.getStats();return [s.completedCount,s.xp];});
  await page.keyboard.down('c');await page.keyboard.press('f');
  assert.equal(await id('feedback').innerText(),'');assert.equal(await id('answers').locator('button:disabled').count(),0);
  await page.keyboard.up('c');await page.keyboard.press('c');await id('feedback').locator('strong').waitFor({state:'visible'});
  assert.equal(await id('answers').locator('button:disabled').count(),4);assert.equal(await seat(),null);
  page.on('dialog',d=>d.accept());await click(id('close-lesson'));await id('lesson-modal').waitFor({state:'hidden'});
  assert.deepEqual(await page.evaluate(()=>{const s=SchoolGame.sim.getStats();return [s.completedCount,s.xp];}),before);
 }
 console.log(`${touch?'Touch':'Keyboard'} crouch, blocked jump, reversible safe furniture seat, crouched route pause, no stale movement${touch?' and touch hit targets':', reload upright, quiz key isolation'}: pass`);
};
