/** Browser-only bounded homework cards with synthetic historical fixture.
 * Actual visible learning controls; retire/complete/advance fixtures are
 * explicitly adversarial state changes to test stale UI revalidation.
 */
'use strict';
const assert=require('node:assert/strict');
module.exports=async function homeworkOverviewFlow({page,touch=false,onEvidence=()=>{}}){
 const id=n=>page.locator('#'+n),named=n=>page.getByRole('button',{name:n,exact:true}),click=l=>touch?l.tap():l.click();
 const model=()=>page.evaluate(()=>SchoolGame.sim.getHomeworkOverview());
 const state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(SchoolGame.sim.state)));
 const raw=()=>page.evaluate(()=>localStorage.getItem(SchoolSim.storageKey));
 const history=()=>page.evaluate(()=>JSON.parse(JSON.stringify(SchoolGame.sim.state.homework)));
 const legacy=()=>page.evaluate(()=>localStorage.getItem(SchoolSim.storageKey.replace(/2$/,'1')));
 const pendingCards=()=>id('homework-list').locator('[data-homework-state="pending"]');
 const doneCards=()=>id('homework-list').locator('[data-homework-state="done"]');
 const study=async()=>{await click(id('menu-btn'));await click(id('tab-study'));await id('sheet-study').waitFor({state:'visible'});};
 const displayed=async()=>{
  const overview=await model(),pending=await pendingCards().evaluateAll(rows=>rows.map(row=>row.dataset.homeworkId)),done=await doneCards().evaluateAll(rows=>rows.map(row=>row.dataset.homeworkId));
  assert.deepEqual(pending,overview.pending.map(row=>row.id));assert.deepEqual(done,overview.recentCompleted.map(row=>row.id));
  assert.match(await id('homework-overview-counts').innerText(),new RegExp(`Oczekujące \\(łącznie\\): ${overview.pendingCount} · dostępne: ${overview.playablePendingCount} · zakończone: ${overview.completedCount}`));
  return overview;
 };
 await id('continue-btn').waitFor({state:'visible'});await click(id('continue-btn'));
 await page.evaluate(()=>{
  window.__fullHomework=SchoolGame.sim.getHomework;window.__homeworkPointReads=0;
  SchoolGame.sim.getHomework=()=>{throw Error('UI unexpectedly cloned full homework history');};
  const point=SchoolGame.sim.getHomeworkTask;
  SchoolGame.sim.getHomeworkTask=(id)=>{__homeworkPointReads++;return point(id);};
  window.__catalogue=window.SchoolLessons;
 });
 await study();const initial=await displayed(),before=await state(),originalHistory=await history(),originalRaw=await raw(),originalLegacy=await legacy();
 assert(typeof originalLegacy==='string'&&originalLegacy.length>0,'Expected synthetic retained v1 sentinel');
 assert(initial.retiredPendingCount>=30&&initial.playablePendingCount>12);assert.equal(initial.pending.length,12);assert.equal(initial.recentCompleted.length,3);
 assert.equal(Object.keys(originalHistory).length>=50,true);assert.match(await id('homework-list').innerText(),new RegExp(`Zadania archiwalne: ${initial.retiredPendingCount}`));assert.match(await id('homework-list').innerText(),/nie blokują dostępnych powtórek/);assert.match(await id('homework-list').innerText(),/najstarsze 12 dostępnych/);
 assert(initial.pending.every(task=>!task.lessonId.startsWith('retired-')));assert(initial.recentCompleted.some(task=>task.lessonId.startsWith('retired-')),'Completed retired historical evidence must remain displayed');
 assert.deepEqual(await state(),before);assert.equal(await raw(),originalRaw);
 const fold=await page.evaluate(()=>{const body=document.querySelector('#menu-modal .paper-body').getBoundingClientRect(),button=document.querySelector('[data-homework-state="pending"] button').getBoundingClientRect();return {width:innerWidth,height:innerHeight,font:parseFloat(getComputedStyle(document.documentElement).fontSize),firstAction:button.top>=body.top-1&&button.bottom<=body.bottom+1};});
 if(touch&&fold.width<=320&&fold.height>=568&&fold.font<=17)assert(fold.firstAction,'First actionable homework should be fully visible at default 320×568 size');
 await onEvidence('bounded-homework',page);
 // The catalogue changes while an old visible card still exists. Do not
 // let the old subject closure grant credit for a now retired topic.
 const retiredFirst=initial.pending[0];await page.evaluate(task=>{const bank=__catalogue;window.SchoolLessons={...bank,subjects:bank.subjects.map(sub=>sub.id===task.subject?{...sub,lessons:sub.lessons.filter(topic=>topic.id!==task.lessonId)}:sub)};},retiredFirst);
 await click(pendingCards().first().getByRole('button',{name:'Odrób pracę domową'}));
 assert(await id('lesson-modal').isHidden());assert(await id('sheet-study').isVisible());assert.match(await id('toast').innerText(),/Zadanie się zmieniło/);
 const trimmed=await displayed();assert(trimmed.retiredPendingCount>initial.retiredPendingCount);assert(!trimmed.pending.some(task=>task.id===retiredFirst.id));assert.deepEqual(await state(),before);assert.equal(await raw(),originalRaw);
 // Temporarily unavailable catalogue preserves the entire ledger and count.
 await page.evaluate(()=>window.SchoolLessons=null);await click(id('close-menu'));await study();const unavailable=await displayed();
 assert.equal(unavailable.catalogAvailable,false);assert.equal(unavailable.playablePendingCount,0);assert.equal(unavailable.pendingCount,initial.pendingCount);assert.equal(unavailable.recentCompleted.length,3);assert.equal(await pendingCards().count(),0);assert.match(await id('homework-list').innerText(),/Materiały do pracy domowej są teraz niedostępne/);assert.deepEqual(await state(),before);assert.equal(await raw(),originalRaw);
 await page.evaluate(()=>window.SchoolLessons=__catalogue);await click(id('close-menu'));await study();assert.deepEqual(await displayed(),initial);
 // Retain a DOM button, remount the diary, then dispatch the old callback.
 await page.evaluate(()=>{window.__detachedHomework=document.querySelector('[data-homework-state="pending"] button');});await click(id('close-menu'));await study();
 await page.evaluate(()=>__detachedHomework.dispatchEvent(new MouseEvent('click',{bubbles:true})));assert(await id('lesson-modal').isHidden());assert.deepEqual(await state(),before);
 // Simulate another completion after rendering. The old card must lose no
 // existing progress and offer no duplicate credit, even when clicked.
 await page.evaluate(task=>SchoolGame.sim.completeHomework({id:task.id,correct:2,total:2}),retiredFirst);
 const afterExternal=await state(),externalRaw=await raw();assert.equal(afterExternal.xp,before.xp+4);
 await click(pendingCards().first().getByRole('button',{name:'Odrób pracę domową'}));assert(await id('lesson-modal').isHidden());assert.match(await id('toast').innerText(),/Zadanie się zmieniło/);assert.deepEqual(await state(),afterExternal);assert.equal(await raw(),externalRaw);
 let refreshed=await displayed();assert(!refreshed.pending.some(task=>task.id===retiredFirst.id));
 async function solve(task,open){
  const old=await state();await open();await click(named('Zacznij powtórkę'));
  const topic=await page.evaluate(task=>SchoolLessons.getSubject(task.subject).lessons.find(topic=>topic.id===task.lessonId),task),offset=task.day%topic.questions.length;
  for(let i=0;i<2;i++){
   const question=topic.questions[(offset+i)%topic.questions.length];
   assert.deepEqual((await id('answers').locator('button').allTextContents()).map(text=>text.slice(3)),question.choices);
   await click(id('answers').locator('button').nth(question.answer));await click(id('answer-actions').locator('button'));
  }
  const result=await state();assert.equal(result.xp,old.xp+4);assert.deepEqual(result.grades,old.grades);assert.equal(result.phase,old.phase);assert.equal(result.homework[task.id].done,true);
  await click(id('homework-done').getByRole('button',{name:'Dziennik',exact:true}));
 }
 // Genuine Study completion refills the twelve bounded cards and keeps history.
 const studyTask=refreshed.pending[0];await solve(studyTask,()=>click(pendingCards().first().getByRole('button',{name:'Odrób pracę domową'})));
 await id('sheet-study').waitFor({state:'visible'});refreshed=await displayed();assert.equal(refreshed.pending.length,12);assert.equal(refreshed.retiredPendingCount,initial.retiredPendingCount);assert.equal(refreshed.completedCount,initial.completedCount+2);
 // Timeline changes while a Today recommendation is displayed. The stale
 // guide rejects even though the same task may remain generally available.
 await click(id('tab-today'));const guideTask=refreshed.pending[0];const guide=id('guide-options').locator(`[data-homework-id="${guideTask.id}"]`);assert(await guide.isVisible());
 await page.evaluate(()=>SchoolGame.sim.startDay());const advanced=await state(),advancedRaw=await raw();
 await click(guide.getByRole('button',{name:'Odrób pracę domową'}));assert(await id('lesson-modal').isHidden());assert(await id('sheet-today').isVisible());assert.match(await id('toast').innerText(),/Propozycja się zmieniła/);assert.deepEqual(await state(),advanced);assert.equal(await raw(),advancedRaw);
 // Actual next-step guide opens current full task using point lookup, not a
 // truncated guide descriptor. Two rotated canonical answers and one award.
 const next=(await model()).pending[0];const currentGuide=id('guide-options').locator(`[data-homework-id="${next.id}"]`);
 await solve(next,()=>click(currentGuide.getByRole('button',{name:'Odrób pracę domową'})));await id('sheet-today').waitFor({state:'visible'});
 await click(id('tab-study'));const final=await displayed(),finalHistory=await history();assert.equal(final.pendingCount,initial.pendingCount-3);assert.equal(final.playablePendingCount,initial.playablePendingCount-3);assert.equal(final.retiredPendingCount,initial.retiredPendingCount);assert.equal(final.completedCount,initial.completedCount+3);
 assert.equal(Object.keys(finalHistory).length,Object.keys(originalHistory).length);assert.equal(await legacy(),originalLegacy);
 for(const row of Object.values(originalHistory))if(![retiredFirst.id,studyTask.id,next.id].includes(row.id))assert.deepEqual(finalHistory[row.id],row);
 assert(await page.evaluate(()=>__homeworkPointReads)>=4);
 const full=await page.evaluate(()=>{SchoolGame.sim.getHomework=__fullHomework;return SchoolGame.sim.getHomework().length;});assert.equal(full,Object.keys(originalHistory).length);
 console.log('Actual bounded 12 playable/3 completed cards with 30 retired oldest, accurate totals and no full-history UI clone; stale detached/catalogue/done/guide fixtures inert, actual Study + Today two-question completion/refill, all other historical records preserved.');
};

// Synthetic journal built with the exact frozen source's canonical codec in an
// isolated realm. No global module mutation, external data, or user records.
module.exports.makeFixture=function makeFixture(root=require('node:path').resolve(__dirname,'..')){
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
 const context=vm.createContext({});context.window=context;
 for(const name of ['lessons.js','sim-domain.js','sim-codec.js'])vm.runInContext(fs.readFileSync(path.join(root,'dist',name),'utf8'),context,{filename:name});
 return vm.runInContext(`(()=>{
  const D=SchoolSimDomain,C=SchoolSimCodec,catalog=SchoolLessons.subjects,dayCount=12,n=D.fresh();
  for(let day=1;day<=dayCount;day++)for(let p=0;p<5;p++){
   const subject=D.cycle[(day-1)%5][p],lesson=catalog.find(c=>c.id===subject).lessons[0],retired=day<=6||day===dayCount&&p===4,lessonId=retired?'retired-fictional-'+subject:lesson.id,total=lesson.questions.length;
   const g=D.buildEntry({subject,lessonId,correct:total,total},day,p);n.grades.push(g);n.completed[D.slot(day,subject,lessonId)]=true;n.xp+=g.xpEarned;n.attendance[day+'|'+p]=true;
   const id=D.homeworkId(day,p),done=day>6&&day%3===0,completedDay=done&&day===9?dayCount:day;
   n.homework[id]={id,subject,lessonId,day,period:p,done,...(done?{correct:2,total:2,completedDay}:{})};if(done)n.xp+=4;
  }
  n.day=dayCount;n.period=4;n.phase='done';const canonical=C.readLocal(C.compact(n));if(!canonical)throw new Error('Invalid synthetic homework fixture');return C.pretty(canonical);
 })()`,context);
};
