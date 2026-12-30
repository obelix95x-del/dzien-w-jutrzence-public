/** Browser-only v18 regression: direct scheduled study, guide and explicit review.
 * Start from fresh state; every actual learning action uses visible controls.
 */
const assert=require("node:assert/strict");
module.exports=async function directFlow({page,touch=false}){
 const id=x=>page.locator("#"+x),click=target=>touch?target.tap():target.click();
 const named=x=>page.getByRole("button",{name:x,exact:true});
 const state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(SchoolGame.sim.state)));
 const pose=()=>page.evaluate(()=>({...SchoolGame.player.getPose(),cameraY:SchoolGame.player.camera.y}));
 const openToday=async()=>{await click(id("menu-btn"));await id("sheet-today").waitFor({state:"visible"});};
 const directButton=()=>named("Otwórz lekcję bez chodzenia");
 const guideButton=name=>id("guide-options").getByRole("button",{name,exact:true});
 const choices=()=>id("answers").locator("button").allTextContents().then(rows=>rows.map(x=>x.slice(3)));
 await click(id("start-btn"));await openToday();
 const before=await pose(),initial=await state();
 const guide=await page.evaluate(()=>SchoolGame.sim.getDayGuide());
 assert.equal(guide.primary.kind,"lesson");assert.match(await id("next-topic").innerText(),new RegExp(guide.primary.topic.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")));
 await page.evaluate(()=>{
  window.__directSeats=0;window.__directMoves=0;window.__directWrites=[];
  const player=SchoolGame.player;
  for(const key of ["seatAtLesson","setRoom","restorePose","goToInteraction"]){
   if(typeof player[key]!=="function")continue;
   const call=player[key].bind(player);
   player[key]=(...args)=>{if(key==="seatAtLesson")window.__directSeats++;else window.__directMoves++;return call(...args);};
  }
  const store=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){if(key==="szkola-jutrzenka.sim.v2")window.__directWrites.push(String(value));return store.call(this,key,value);};
 });
 // A displayed recommendation is not authorization after the slot changes.
 await page.evaluate(()=>SchoolGame.sim.setMode("free"));await click(directButton());
 assert.equal(await id("lesson-modal").isHidden(),true);
 assert.equal(await id("sheet-today").isVisible(),true);assert.match(await id("toast").innerText(),/Plan się zmienił/);
 assert.deepEqual(await pose(),before);
 await click(named("Wróć do planu szkolnego"));await openToday();
 await click(directButton());
 assert.match(await id("lesson-content").innerText(),/pozycja w grze się nie zmieni/);
 await click(named("Inny temat"));await click(id("lesson-picker").locator("button").first());
 assert.match(await id("lesson-content").innerText(),/Lekcja bez chodzenia/);
 await click(named("Pełna lekcja • 45 min w grze"));await click(named("Następna część"));
 assert.deepEqual(await pose(),before);
 assert.deepEqual(await page.evaluate(()=>[__directSeats,__directMoves]),[0,0],"Direct learning moved or seated player");
 await id("classroom-note").fill("Notatka w sesji");
 page.once("dialog",async d=>d.dismiss());await click(id("close-lesson"));
 assert.equal(await id("classroom-note").inputValue(),"Notatka w sesji");
 page.once("dialog",async d=>d.accept());await click(id("close-lesson"));await id("sheet-today").waitFor({state:"visible"});
 assert.equal((await state()).grades.length,initial.grades.length);
 assert.deepEqual(await pose(),before);
 // Scheduled quick lesson remains canonical and advances exactly once.
 await click(directButton());await page.evaluate(()=>{window.__staleStart=[...document.querySelectorAll("#theory-actions button")].find(b=>b.textContent==="Szybki test");});await click(named("Szybki test"));
 const lesson=await page.evaluate(lessonId=>SchoolLessons.getById(lessonId),guide.primary.lessonId);
 assert.ok(lesson&&lesson.questions.length>=3);
 await page.evaluate(()=>{__directWrites.length=0;SchoolGame.debug.chooseAnswer(-1);SchoolGame.debug.finishLesson();});
 assert.equal(await id("feedback").innerText(),"");
 assert.equal((await state()).grades.length,0);
 for(let i=0;i<lesson.questions.length;i++){
  const q=lesson.questions[i];assert.deepEqual(await choices(),q.choices,"Scheduled choices changed order");
  if(i===0)await page.evaluate(()=>{window.__staleAnswer=document.querySelector("#answers button");});
  await click(id("answers").locator("button").nth((q.answer+1)%q.choices.length));
  if(i===0){
   const feedback=await id("feedback").innerText();
   await page.evaluate(()=>__staleStart.dispatchEvent(new MouseEvent("click",{bubbles:true})));
   assert.equal(await id("feedback").innerText(),feedback,"Detached start reset a scored question");
   assert.equal(await id("answers").locator("button:disabled").count(),4);
   await page.evaluate(()=>{window.__staleNext=document.querySelector("#answer-actions button");});
  }
  await click(id("answer-actions").locator("button"));
  if(i===0){
   const text=await page.locator("#lesson-content>.eyebrow").innerText();
   await page.evaluate(()=>__staleNext.dispatchEvent(new MouseEvent("click",{bubbles:true})));
   assert.equal(await page.locator("#lesson-content>.eyebrow").innerText(),text,"Detached next callback advanced a later question");
   await page.evaluate(()=>__staleAnswer.dispatchEvent(new MouseEvent("click",{bubbles:true})));
   assert.equal(await id("feedback").innerText(),"","Detached answer scored a later question");
  }
 }
 assert.equal(await id("finish-actions").isVisible(),true);
 const writes=await page.evaluate(()=>__directWrites.map(JSON.parse));
 assert.equal(writes.length,1,"Direct scheduled lesson did not commit exactly once");
 assert.equal(writes[0].phase,"break");assert.equal(writes[0].attendance["1|0"],true);
 await click(named("Wróć do dziennika"));await id("sheet-today").waitFor({state:"visible"});
 assert.deepEqual(await pose(),before);assert.deepEqual(await page.evaluate(()=>[__directSeats,__directMoves]),[0,0]);
 const completed=await state();assert.equal(completed.grades.length,1);assert.equal(completed.phase,"break");
 // Optional break guide selects only a destination, never credits a visit.
 if(await guideButton("Wyznacz trasę").count()){
  await click(guideButton("Wyznacz trasę"));await id("menu-modal").waitFor({state:"hidden"});
  const after=await state();
  for(const key of ["xp","activities","breakVisits","breakActivities"])assert.deepEqual(after[key],completed[key]);
  assert.deepEqual(await pose(),before);await openToday();
 }
 // Resolve descriptor into full homework task; two canonical rotated questions.
 const homework=await page.evaluate(()=>SchoolGame.sim.getHomework().find(task=>!task.done));
 assert.ok(homework);await click(guideButton("Odrób pracę domową"));await click(named("Zacznij powtórkę"));
 const offset=homework.day%lesson.questions.length;
 for(let i=0;i<2;i++){
  const q=lesson.questions[(offset+i)%lesson.questions.length];assert.deepEqual(await choices(),q.choices,"Homework choices were permuted");
  await click(id("answers").locator("button").nth((q.answer+1)%4));await click(id("answer-actions").locator("button"));
 }
 const afterHomework=await state();assert.equal(afterHomework.xp,completed.xp+4);assert.equal(afterHomework.grades.length,1);assert.equal(afterHomework.phase,"break");
 await click(id("homework-done").getByRole("button",{name:"Dziennik",exact:true}));await id("sheet-today").waitFor({state:"visible"});
 const canonicalState=await state();
 async function reviewAttempt(seed,fullyCorrect){
  const review=await page.evaluate(()=>SchoolGame.sim.getReviewList(100).find(row=>row.lessonId===SchoolGame.sim.state.grades[0].lessonId));
  assert.ok(review,"Expected current review recommendation");
  // Deterministic test RNG is installed only for the explicit prepare call.
  await page.evaluate(seed=>{window.__savedRandom=Math.random;Math.random=()=>seed;},seed);
  await click(guideButton("Powtórz temat"));
  await page.evaluate(()=>{Math.random=window.__savedRandom;});
  const prepared=await page.evaluate(({lessonId,seed})=>SchoolQuizPresentation.prepare(SchoolLessons.getById(lessonId).questions,()=>seed),{lessonId:lesson.id,seed});
  await click(named("Zacznij powtórkę"));
  for(let i=0;i<prepared.length;i++){
   const q=prepared[i];assert.deepEqual(await choices(),q.choices);
   if(seed===0)assert.notDeepEqual(q.choices,lesson.questions[i].choices,"Review presentation did not change");
   const correct=fullyCorrect||i===0,index=correct?q.answer:(q.answer+1)%4;
   if(!touch&&i===0)await page.keyboard.press(String.fromCharCode(97+index));else await click(id("answers").locator("button").nth(index));
   assert.match(await id("feedback").innerText(),correct?/Dobrze!/:/Nie tym razem/);
   assert.equal(await id("answers").locator("button.good").innerText(),"ABCD".charAt(q.answer)+". "+q.choices[q.answer]);
   await click(id("answer-actions").locator("button"));
  }
  const result=await state();
  for(const key of ["xp","phase","day","period","grades","attendance","homework","activities","breakVisits","breakActivities"])
   assert.deepEqual(result[key],canonicalState[key],"Review mutated "+key);
  await click(id("review-done").getByRole("button",{name:"Dziennik",exact:true}));await id("sheet-today").waitFor({state:"visible"});
  return result;
 }
 await reviewAttempt(0,false);
 const improved=await reviewAttempt(.999999,true);
 assert.equal(improved.reviewEvidence["math|"+lesson.id].correct,lesson.questions.length);
 assert.equal(await page.evaluate(lessonId=>SchoolGame.sim.getReviewList(100).some(r=>r.lessonId===lessonId),lesson.id),false);
 assert.deepEqual(await pose(),before);assert.deepEqual(await page.evaluate(()=>[__directSeats,__directMoves]),[0,0]);
 console.log("Direct study stale guard, no seat/teleport, full cancellation, one scheduled commit, optional route, canonical homework and two explicit shuffled reviews PASS. Synthetic adversarial stale descriptor, detached callbacks and invalid debug indices verified separately from real control actions.");
};
