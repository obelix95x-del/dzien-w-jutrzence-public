/* Real touch/Canvas release regression: fictional support staff, one-time meal
 * reward, higher jump and hit-tested mobile controls. Fresh isolated context. */
'use strict';
const assert = require('node:assert/strict');
module.exports = async function supportFlow({page}) {
  const id = name => page.locator('#' + name);
  const button = name => page.getByRole('button',{name,exact:true});
  const tap = async locator => locator.tap();
  const stats = () => page.evaluate(() => {
    const sim=SchoolGame.sim;
    return {xp:sim.getStats().xp,grades:sim.getStats().completedCount,
      phase:sim.state.phase,breaks:sim.getDaySummary().breaksWithActivity};
  });
  await tap(id('start-btn'));
  await id('touch-pad').waitFor({state:'visible'});
  // Portrait, narrow portrait and landscape: hit targets cannot overlap each
  // other or be covered by HUD/joystick at the actual center of the control.
  for(const [width,height] of [[390,844],[320,568],[844,390]]) {
    await page.setViewportSize({width,height});
    const boxes=await page.evaluate(()=>{
      const shape=selector=>{
        const node=document.querySelector(selector),r=node?.getBoundingClientRect();
        if(!r)return null;
        const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
        return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height,hit:!!hit&&node.contains(hit)};
      };
      return {jump:shape('.school-jump-btn'),sprint:shape('.school-sprint-btn'),stick:shape('.school-thumbstick'),vw:innerWidth,vh:innerHeight};
    });
    for(const key of ['jump','sprint','stick']){
      const b=boxes[key]; assert(b && b.hit && b.width>=44 && b.height>=44 && b.left>=0 && b.top>=0 && b.right<=boxes.vw+.1 && b.bottom<=boxes.vh+.1,`${width}x${height} ${key} is uncovered and in viewport: ${JSON.stringify(b)}`);
    }
    const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.1;
    assert(!overlap(boxes.jump,boxes.sprint)&&!overlap(boxes.jump,boxes.stick)&&!overlap(boxes.sprint,boxes.stick),`${width}x${height}: touch controls overlap`);
  }
  await page.setViewportSize({width:390,height:844});
  const grounded=await page.evaluate(()=>SchoolGame.player.camera.y);
  // Observe physical input through the real touch button, not startJump/debug.
  await tap(button('Skok'));
  await page.waitForFunction(y=>SchoolGame.player.camera.y-y>.3,grounded,{timeout:20000});
  await page.waitForFunction(y=>Math.abs(SchoolGame.player.camera.y-y)<.02,grounded,{timeout:20000});
  const quickMove=async(search,label)=>{
    await tap(id('atlas-btn'));await id('sheet-atlas').waitFor({state:'visible'});
    if(!await id('atlas-fast-travel').isChecked())await id('atlas-fast-travel').check();
    await id('room-filter').fill(search);
    await tap(button('Przejdź do: '+label));
    await id('menu-modal').waitFor({state:'hidden'});
    await id('interact-btn').waitFor({state:'visible'});
  };
  const interact=()=>tap(id('interact-btn'));
  await quickMove('matematyka','Matematyka');
  await interact();await tap(id('lesson-picker').locator('button').first());
  await tap(button('Szybki test'));
  let questions=0;
  while(await id('answers').count()){
    assert(questions++<10);await tap(id('answers').locator('button').first());
    await tap(id('answer-actions').locator('button'));
  }
  assert.equal(questions,3);
  await tap(id('finish-actions').getByRole('button',{name:'Wróć na korytarz',exact:true}));
  const before=await stats();assert.deepEqual(before,{xp:12,grades:1,phase:'break',breaks:0});
  const raw=()=>page.evaluate(()=>localStorage.getItem(SchoolSim.storageKey));
  const beforeMeal=await raw();assert(beforeMeal&&JSON.parse(beforeMeal).xp===12);
  await quickMove('stołówka','Stołówka — Pan Adam');
  await interact();
  const eat=button('Zjedz i oddaj tacę');
  assert(await eat.isDisabled(),'Cannot eat before choosing a meal');
  const first=button('Zupa pomidorowa');await tap(first);
  assert(await eat.isEnabled());assert.equal(await first.getAttribute('aria-pressed'),'true');
  assert.match(await id('meal-feedback').innerText(),/Zupa pomidorowa/);
  assert.deepEqual(await stats(),before,'Meal selection must not credit XP');
  assert.equal(await raw(),beforeMeal,'Selection may not modify durable lesson progress');
  await tap(eat);assert(await eat.isDisabled());
  const after=await stats();assert.deepEqual(after,{xp:14,grades:1,phase:'break',breaks:1});
  const savedMeal=await raw();assert.notEqual(savedMeal,beforeMeal);assert.equal(JSON.parse(savedMeal).xp,14);
  assert(await first.isDisabled());assert.match(await id('meal-feedback').innerText(),/Zupa pomidorowa/);
  await tap(button('Wróć do szkoły'));await interact();
  await tap(button('Makaron z warzywami'));await tap(eat);
  assert.deepEqual(await stats(),after,'Repeating the meal must not duplicate XP or break credit');
  assert.equal(await raw(),savedMeal,'A second meal must not change the durable reward');
  await tap(button('Wróć do szkoły'));
  // Dynamic cleaner is observed moving in actual world time before using the
  // atlas. The requested station must follow the current fictional avatar.
  const start=await page.evaluate(()=>{
    const p=SchoolGame.player.npcs.find(n=>n.id==='cleaner-one');return {x:p.x,z:p.z};
  });
  await page.waitForFunction(a=>{
    const p=SchoolGame.player.npcs.find(n=>n.id==='cleaner-one');return Math.hypot(p.x-a.x,p.z-a.z)>.1;
  },start,{timeout:20000});
  await quickMove('Pani Ada','Porozmawiaj: Pani Ada');
  assert.equal(await page.evaluate(()=>SchoolGame.player.getNear()?.id),'cleaner-one');
  await interact();await id('dialogue-choices').waitFor({state:'visible'});
  assert.equal(await id('dialogue-choices').locator('button').count(),2);
  await tap(button('W czym mogę pomóc?'));
  assert.match(await id('dialogue-lines').innerText(),/kosza|porządek/i);
  await tap(button('Zakończ rozmowę'));
  // Team v28 intentionally renamed the pupil while keeping the stable ID.
  // Exercise the new snack reply as well as the pre-existing goodbye, and
  // the genuinely separate Bolek station using the same actual Atlas controls.
  await quickMove('Kacper','Porozmawiaj: Kacper');
  assert.equal(await page.evaluate(()=>SchoolGame.player.getNear()?.id),'student-k');
  await interact();assert.equal(await id('dialogue-choices').locator('button').count(),3);
  await tap(button('Co masz na przekąskę?'));
  assert.match(await id('dialogue-lines').innerText(),/chipsy, frytki albo burgera/);
  await tap(button('Zakończ rozmowę'));
  await interact();await tap(button('Idę na lekcję'));
  assert.match(await id('dialogue-lines').innerText(),/Powodzenia na zajęciach/);
  await tap(button('Zakończ rozmowę'));
  await quickMove('Bolek','Porozmawiaj: Bolek');
  assert.equal(await page.evaluate(()=>SchoolGame.player.getNear()?.id),'student-bolek');
  await interact();assert.equal(await id('dialogue-choices').locator('button').count(),5);
  for(const name of ['Opowiedz o swoim stylu','Co robicie na kole?','Do zobaczenia!','Uważaj na kieszeń!','Pogadajmy o finansach'])assert(await button(name).isVisible());
  await tap(button('Co robicie na kole?'));
  assert.match(await id('dialogue-lines').innerText(),/planować budżet/);
  await tap(button('Zakończ rozmowę'));
  await quickMove('Bolek','Porozmawiaj: Bolek');await interact();await tap(button('Pogadajmy o finansach'));
  assert.match(await id('dialogue-lines').innerText(),/Planowanie wydatków i oszczędzanie/);
  await tap(button('Zakończ rozmowę'));
  const postDialogue=await stats();assert.equal(postDialogue.grades,1);assert.equal(postDialogue.breaks,1);
  await page.reload();await id('continue-btn').waitFor({state:'visible'});await tap(id('continue-btn'));
  assert.deepEqual(await stats(),postDialogue,'Meal/cleaner progress survives reload');
  console.log('Touch controls at 390×844, 320×568, 844×390; actual touch jump; graded lesson; one meal +2 XP, repeat +0; moving cleaner + fictional pupil dialogue and reload: pass');
  return beforeMeal;
};

// Separate isolated context loaded from the genuine pre-meal quiz snapshot.
// Fail only the simulation slot writes AFTER selection. The meal may count in
// memory but the original bytes must be preserved and an explicit warning shown.
module.exports.deniedMeal=async function deniedMeal({page,beforeMeal}){
  const id=name=>page.locator('#'+name),button=name=>page.getByRole('button',{name,exact:true});
  await id('continue-btn').click();
  await id('atlas-btn').click();await id('atlas-fast-travel').check();
  await id('room-filter').fill('stołówka');await button('Przejdź do: Stołówka — Pan Adam').click();
  await id('interact-btn').waitFor({state:'visible'});await id('interact-btn').click();
  await button('Zupa pomidorowa').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem(SchoolSim.storageKey)),beforeMeal);
  await page.evaluate(()=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key===SchoolSim.storageKey)throw new DOMException('QA quota denied','QuotaExceededError');
      return write.call(this,key,value);
    };
  });
  await button('Zjedz i oddaj tacę').click();
  const result=await page.evaluate(()=>({status:SchoolGame.sim.persistence,xp:SchoolGame.sim.getStats().xp,raw:localStorage.getItem(SchoolSim.storageKey)}));
  assert.deepEqual(result,{status:'unavailable',xp:14,raw:beforeMeal});
  await id('lesson-save-status').waitFor({state:'visible'});
  assert.match(await id('lesson-save-status').innerText(),/Pamięć przeglądarki jest niedostępna/i);
  console.log('Meal with simulated denied durable write: session XP only, original bytes intact, visible save warning: pass');
};
