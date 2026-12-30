/** Browser-only full-day and free-then-scheduled duplicate scenarios. */
const assert=require("node:assert/strict");
module.exports=async function directDayFlow({page,touch=false,duplicate=false}){
 const id=x=>page.locator("#"+x),click=target=>touch?target.tap():target.click();
 const named=x=>page.getByRole("button",{name:x,exact:true});
 const state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(SchoolGame.sim.state)));
 const pose=()=>page.evaluate(()=>({...SchoolGame.player.getPose(),cameraY:SchoolGame.player.camera.y}));
 const openToday=async()=>{await click(id("menu-btn"));await id("sheet-today").waitFor({state:"visible"});};
 const guide=()=>page.evaluate(()=>SchoolGame.sim.getDayGuide());
 let prior=null;
 await click(id(duplicate?"free-btn":"start-btn"));
 if(duplicate){
  await click(id("atlas-btn"));await id("atlas-fast-travel").check();await id("room-filter").fill("matematyka");
  await click(named("Przejdź do: Matematyka"));await click(id("interact-btn"));await click(id("lesson-picker").locator("button").first());
  const topic=await page.evaluate(()=>SchoolLessons.getSubject("math").lessons[0]);
  await quiz(topic);await click(named("Wróć na korytarz"));
  prior=await state();assert.equal(prior.mode,"free");assert.equal(prior.grades.length,1);
  await openToday();await click(named("Wróć do planu szkolnego"));
 }
 const before=await pose();
 await page.evaluate(()=>{
  window.__dayWrites=[];window.__daySeatMoves=0;
  const store=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==="szkola-jutrzenka.sim.v2")window.__dayWrites.push(String(value));return store.call(this,key,value);};
  for(const key of ["seatAtLesson","setRoom","restorePose","goToInteraction"]){
   const fn=SchoolGame.player[key];if(typeof fn!=="function")continue;
   SchoolGame.player[key]=(...args)=>{window.__daySeatMoves++;return fn.apply(SchoolGame.player,args);};
  }
 });
 async function quiz(topic){
  await click(named("Szybki test"));
  for(const [index,q] of topic.questions.entries()){
   assert.deepEqual((await id("answers").locator("button").allTextContents()).map(text=>text.slice(3)),q.choices,"Scheduled choices changed");
   await click(id("answers").locator("button").nth(q.answer));
   await click(id("answer-actions").locator("button"));
  }
 }
 for(let slot=0;slot<(duplicate?1:5);slot++){
  await openToday();const displayed=await guide();assert.equal(displayed.period,slot);assert.equal(displayed.phase,"lesson");
  await click(named("Otwórz lekcję bez chodzenia"));
  let topicId=displayed.primary.lessonId;
  if(duplicate){
   await click(named("Inny temat"));await click(id("lesson-picker").locator("button").first());topicId=prior.grades[0].lessonId;
  }
  const topic=await page.evaluate(topicId=>SchoolLessons.getById(topicId),topicId);
  await page.evaluate(()=>__dayWrites.length=0);
  await quiz(topic);
  const writes=await page.evaluate(()=>__dayWrites.map(JSON.parse));
  assert.equal(writes.length,1,"Slot committed more than once: "+slot);
  assert.equal(writes[0].attendance["1|"+slot],true);
  assert.equal(writes[0].phase,slot===4?"done":"break");
  await click(named("Wróć do dziennika"));await id("sheet-today").waitFor({state:"visible"});
  assert.deepEqual(await pose(),before,"Direct slot changed player pose");
  if(slot===4||duplicate)break;
  await click(named("Zakończ przerwę"));await id("menu-modal").waitFor({state:"hidden"});
 }
 const final=await state();assert.equal(await page.evaluate(()=>__daySeatMoves),0);
 if(duplicate){
  assert.equal(final.grades.length,prior.grades.length);assert.equal(final.xp,prior.xp);assert.equal(final.phase,"break");
  assert.equal(final.attendance["1|0"],true);assert.ok(Object.keys(final.homework).length>0);
  console.log("Prior free practice → same scheduled topic: attendance/homework and single advancement, no duplicate grade or XP.");
 }else{
  assert.equal(final.phase,"done");assert.equal(final.period,4);assert.equal(final.grades.length,5);
  assert.equal(Object.keys(final.attendance).filter(key=>key.startsWith("1|")).length,5);
  assert.equal(await named("Rozpocznij następny dzień").isVisible(),true);
  // Actual navigation exercises pagehide durable save and startup restore, not a synthetic lifecycle event.
  const expectedPose=await page.evaluate(()=>SchoolGame.player.getPose());
  await page.reload({waitUntil:"domcontentloaded"});
  await id("continue-btn").waitFor({state:"visible",timeout:45000});
  assert.equal(await page.evaluate(()=>SchoolGame.sim.persistence),"saved");
  assert.deepEqual(await state(),final,"Full day did not survive actual reload");
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem("jutrzenkaPose"))),expectedPose,"Durable pose differs from the original standing pose");
  await click(id("continue-btn"));await id("hud").waitFor({state:"visible"});
  assert.deepEqual(await pose(),before,"Reloaded camera/pose differs from spawn");
  await openToday();assert.equal(await named("Rozpocznij następny dzień").isVisible(),true);
  console.log("All five direct scheduled slots: five atomic commits, four explicit breaks, day done, unchanged spawn pose and actual durable reload/continue.");
 }
};
