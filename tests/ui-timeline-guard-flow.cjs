/** Browser-only timeline controls. Actual visible flow; deliberately synthetic
 * retained callbacks and phase changes exercise stale descriptor guards. */
'use strict';
const assert=require('node:assert/strict');
function helpers(page,touch){
 const id=n=>page.locator('#'+n),named=n=>page.getByRole('button',{name:n,exact:true}),click=l=>touch?l.tap():l.click();
 const state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(SchoolGame.sim.state)));
 const pose=()=>page.evaluate(()=>SchoolGame.player.getPose());
 const today=async()=>{await click(id('menu-btn'));await id('sheet-today').waitFor({state:'visible'});};
 const trackResets=()=>page.evaluate(()=>{window.__timelineResets=0;const reset=SchoolGame.player.reset;SchoolGame.player.reset=(...args)=>{__timelineResets++;return reset.apply(SchoolGame.player,args);};});
 const resets=()=>page.evaluate(()=>__timelineResets);
 const travel=async()=>{await click(id('atlas-btn'));if(!await id('atlas-fast-travel').isChecked())await id('atlas-fast-travel').check();await id('room-filter').fill('matematyka');await click(named('Przejdź do: Matematyka'));await id('menu-modal').waitFor({state:'hidden'});};
 return {id,named,click,state,pose,today,trackResets,resets,travel};
}
module.exports=async function timelineGuardFlow({page,touch=false}){
 const {id,named,click,state,pose,today,trackResets,resets,travel}=helpers(page,touch);
 await click(id('start-btn'));await trackResets();await today();await click(named('Otwórz lekcję bez chodzenia'));await click(named('Szybki test'));
 while(await id('answers').count()){await click(id('answers').locator('button').first());await click(id('answer-actions').locator('button'));}
 await click(named('Wróć do dziennika'));await id('sheet-today').waitFor({state:'visible'});const breakState=await state(),breakPose=await pose();assert.equal(breakState.phase,'break');assert.equal(breakState.period,0);assert.equal(breakState.grades.length,1);
 await page.evaluate(()=>{window.__oldBreak=[...document.querySelectorAll('#day-actions button')].find(b=>b.textContent==='Zakończ przerwę');});
 // The same old control is still connected but cannot execute in a hidden tab.
 await click(id('tab-study'));await page.evaluate(()=>__oldBreak.dispatchEvent(new MouseEvent('click',{bubbles:true})));assert(await id('sheet-study').isVisible());assert.deepEqual(await state(),breakState);assert.deepEqual(await pose(),breakPose);
 await click(id('tab-today'));await click(named('Zakończ przerwę'));await id('menu-modal').waitFor({state:'hidden'});
 const lessonState=await state();assert.equal(lessonState.phase,'lesson');assert.equal(lessonState.period,1);assert.equal(lessonState.day,1);assert.equal(await resets(),0);
 // Retained callback after modal close and after a new mount is inert.
 await page.evaluate(()=>__oldBreak.dispatchEvent(new MouseEvent('click',{bubbles:true})));assert.deepEqual(await state(),lessonState);assert.deepEqual(await pose(),breakPose);
 await today();await page.evaluate(()=>__oldBreak.dispatchEvent(new MouseEvent('click',{bubbles:true})));assert(await id('sheet-today').isVisible());assert.deepEqual(await state(),lessonState);assert.deepEqual(await pose(),breakPose);
 // A stale mode command must not close a current journal or activate a changed timeline.
 await page.evaluate(()=>SchoolGame.sim.setMode('free'));const free=await state();
 await click(named('Swobodna eksploracja'));assert(await id('sheet-today').isVisible());assert.match(await id('toast').innerText(),/Plan się zmienił/);assert.deepEqual(await state(),free);assert.deepEqual(await pose(),breakPose);
 await click(named('Wróć do planu szkolnego'));await id('menu-modal').waitFor({state:'hidden'});assert.equal((await state()).mode,'school');
 // Synthetic day-end fixture: remaining school periods intentionally skipped.
 await page.evaluate(()=>{while(SchoolGame.sim.state.phase!=='done')SchoolGame.sim.nextPeriod();});
 await travel();const away=await pose();assert.notDeepEqual(away,breakPose,'Actual atlas travel establishes a non-spawn standing pose');
 await today();const done=await state();assert.equal(done.phase,'done');assert.equal(done.day,1);
 // Another timeline change while the old visible next-day action remains.
 await page.evaluate(()=>SchoolGame.sim.startDay());const advanced=await state();assert.equal(advanced.day,2);assert.equal(advanced.period,0);assert.equal(advanced.phase,'lesson');
 await click(named('Rozpocznij następny dzień'));assert(await id('sheet-today').isVisible());assert.match(await id('toast').innerText(),/Plan się zmienił/);assert.deepEqual(await state(),advanced);assert.deepEqual(await pose(),away);assert.equal(await resets(),0);
 // Genuine normal day rollover resets position exactly once, only after transition.
 await page.evaluate(()=>{while(SchoolGame.sim.state.phase!=='done')SchoolGame.sim.nextPeriod();});await click(id('close-menu'));await today();
 await page.evaluate(()=>{window.__oldNextDay=[...document.querySelectorAll('#day-actions button')].find(b=>b.textContent==='Rozpocznij następny dzień');});
 await click(named('Rozpocznij następny dzień'));await id('menu-modal').waitFor({state:'hidden'});const next=await state(),spawn=await pose();
 assert.equal(next.day,3);assert.equal(next.period,0);assert.equal(next.mode,'school');assert.equal(next.phase,'lesson');assert.equal(await resets(),1);assert.notDeepEqual(spawn,away);
 await page.evaluate(()=>__oldNextDay.dispatchEvent(new MouseEvent('click',{bubbles:true})));assert.deepEqual(await state(),next);assert.deepEqual(await pose(),spawn);assert.equal(await resets(),1);
 console.log('Actual scheduled quiz, normal break/day transition and mode return preserve intended behavior; synthetic hidden/detached break, stale changed mode/day and detached next-day callbacks cannot skip/move/reset.');
};
module.exports.maxDay=async function maxDay({page,touch=false}){
 const {id,named,click,state,pose,today,trackResets,resets,travel}=helpers(page,touch);
 await click(id('continue-btn'));await trackResets();await travel();const before=await state(),away=await pose();assert.equal(before.day,1000000);assert.equal(before.phase,'done');
 await today();await click(named('Rozpocznij następny dzień'));assert(await id('sheet-today').isVisible());assert.match(await id('toast').innerText(),/Nie można teraz rozpocząć kolejnego dnia/);
 assert.deepEqual(await state(),before);assert.deepEqual(await pose(),away);assert.equal(await resets(),0);
 console.log('Actual max-day no-op click leaves journal, state and non-spawn pose unchanged; no reset. Synthetic canonical seed only.');
};
module.exports.makeMaxFixture=function makeMaxFixture(root=require('node:path').resolve(__dirname,'..')){
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');const context=vm.createContext({});context.window=context;
 for(const name of ['lessons.js','sim-domain.js','sim-codec.js'])vm.runInContext(fs.readFileSync(path.join(root,'dist',name),'utf8'),context,{filename:name});
 return vm.runInContext(`(()=>{const n=SchoolSimDomain.fresh();n.day=1000000;n.period=4;n.phase='done';const c=SchoolSimCodec.readLocal(SchoolSimCodec.compact(n));if(!c)throw Error('Invalid canonical max-day fixture');return SchoolSimCodec.pretty(c);})()`,context);
};
