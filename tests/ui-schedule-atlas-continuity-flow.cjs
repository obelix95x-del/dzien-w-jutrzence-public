/** Future actual stacked schedule→Atlas continuity regression. Input is a
 * fictional canonical save produced by pure domain actions; actual user file
 * chooser, confirmation, direct study, and visible Atlas controls. No debug
 * pose/phase mutation. Do not run during v23 freeze; root schedules v24. */
'use strict';
const assert=require('node:assert/strict');
module.exports=async function scheduleAtlasContinuity({page,touch=false,fixtureText,onEvidence=()=>{}}){
 assert(typeof fixtureText==='string'&&fixtureText.length>0);const fixture=JSON.parse(fixtureText);
 const id=n=>page.locator('#'+n),named=n=>page.getByRole('button',{name:n,exact:true}),click=l=>touch?l.tap():l.click();
 const snap=()=>page.evaluate(()=>({state:JSON.parse(JSON.stringify(SchoolGame.sim.state)),pose:SchoolGame.player.getPose(),raw:localStorage.getItem(SchoolSim.storageKey),floor:SchoolGame.player.getFloor(),storage:SchoolGame.sim.persistence}));
 await click(id('start-btn'));await click(id('menu-btn'));await click(id('tab-settings'));await id('sheet-settings').waitFor({state:'visible'});
 await id('save-file-input').setInputFiles({name:'fictional-active-art.json',mimeType:'application/json',buffer:Buffer.from(fixtureText)});
 await named('Wczytaj i zastąp postęp').waitFor({state:'visible'});page.once('dialog',d=>d.accept());await click(named('Wczytaj i zastąp postęp'));
 await id('save-recovery-status').getByText(/Zaimportowano zapis gry/).waitFor({state:'visible'});const imported=await snap();assert.equal(imported.storage,'saved');assert.equal(imported.floor,0);assert.equal(imported.state.day,2);assert.equal(imported.state.period,4);assert.equal(imported.state.phase,'lesson');assert.equal(imported.state.grades.length,9);assert.equal(imported.state.xp,108);assert.equal(imported.state.mode,'school');assert.equal(Object.keys(imported.state.attendance).length,9);assert.equal(Object.keys(imported.state.homework).length,9);
 async function atlasExpected(floor){
  await click(id('tab-atlas'));await id('sheet-atlas').waitFor({state:'visible'});if(!await id('atlas-fast-travel').isChecked())await id('atlas-fast-travel').check();await id('room-filter').fill('Kadra Kappa');
  const row=id('room-rows').locator(':scope > div:visible').filter({has:named('Nauczyciel: Kadra Kappa')});assert.equal(await row.count(),1);
  const actual={rowFloor:await row.getAttribute('data-floor'),badge:await row.locator('.floor-badge').innerText(),travel:await row.locator('.atlas-travel').getAttribute('aria-label'),model:await page.evaluate(()=>SchoolGame.player.getInteractionPosition(SchoolWorld.interactables.find(x=>x.id==='teacher-kappa')))};
  assert.equal(actual.rowFloor,String(floor),'Actual Kappa Atlas/model floor '+JSON.stringify(actual));assert.equal(actual.model.floor,floor);assert.equal(actual.badge,floor===0?'Parter':'Piętro 1');
  assert(await row.getByRole('button',{name:(floor===0?'Przejdź do: ':'Wyznacz trasę pieszo: ')+'Nauczyciel: Kadra Kappa',exact:true}).isVisible());
  assert.equal(await row.getByRole('button',{name:(floor===0?'Wyznacz trasę pieszo: ':'Przejdź do: ')+'Nauczyciel: Kadra Kappa',exact:true}).count(),0);
 }
 await atlasExpected(1);await onEvidence('kappa-active-art-floor1',page);await click(id('tab-today'));
 const guide=await page.evaluate(()=>SchoolGame.sim.getDayGuide());assert.equal(guide.period,4);assert.equal(guide.phase,'lesson');const topic=await page.evaluate(id=>SchoolLessons.getById(id),guide.primary.lessonId);assert(topic&&topic.questions.length>0);
 await page.evaluate(()=>{window.__continuityWrites=[];const write=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===SchoolSim.storageKey)__continuityWrites.push(String(v));return write.call(this,k,v);};});
 await click(named('Otwórz lekcję bez chodzenia'));await click(named('Szybki test'));
 for(const q of topic.questions){assert.deepEqual((await id('answers').locator('button').allTextContents()).map(s=>s.slice(3)),q.choices);await click(id('answers').locator('button').nth(q.answer));await click(id('answer-actions').locator('button'));}
 await named('Wróć do dziennika').waitFor({state:'visible'});await click(named('Wróć do dziennika'));await id('sheet-today').waitFor({state:'visible'});
 const completed=await snap();assert.deepEqual(completed.pose,imported.pose);assert.equal(completed.state.phase,'done');assert.equal(completed.state.grades.length,10);assert.equal(completed.state.xp,imported.state.xp+25);assert.equal(completed.state.attendance['2|4'],true);assert.equal(Object.keys(completed.state.attendance).length,10);assert.equal(Object.keys(completed.state.homework).length,10);
 const writes=await page.evaluate(()=>__continuityWrites.slice());assert.equal(writes.length,1);assert.equal(writes[0],completed.raw);
 await atlasExpected(0);await onEvidence('kappa-day-done-floor0',page);assert.deepEqual(await snap(),completed);
 await page.reload();await id('continue-btn').waitFor({state:'visible'});const reloaded=await snap();assert.deepEqual(reloaded.state,completed.state);assert.equal(reloaded.raw,completed.raw);assert.equal(reloaded.storage,'saved');await click(id('continue-btn'));await click(id('menu-btn'));await atlasExpected(0);assert.deepEqual(await snap(),completed);
 console.log('Actual file import → direct art completion → result-return diary remount changes dynamic Kappa Atlas floor1 route-only to floor0 same-floor transfer, exact one lesson write and unchanged camera.');
};
