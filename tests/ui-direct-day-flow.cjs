/** Browser-only full-day and free-then-scheduled duplicate scenarios. */
const assert=require("node:assert/strict");
module.exports=async function directDayFlow({page,touch=false,duplicate=false,onSchedule=()=>{}}){
 const id=x=>page.locator("#"+x),click=target=>touch?target.tap():target.click();
 const named=x=>page.getByRole("button",{name:x,exact:true});
 const state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(SchoolGame.sim.state)));
 const pose=()=>page.evaluate(()=>({...SchoolGame.player.getPose(),cameraY:SchoolGame.player.camera.y}));
 const openToday=async()=>{await click(id("menu-btn"));await id("sheet-today").waitFor({state:"visible"});};
 const guide=()=>page.evaluate(()=>SchoolGame.sim.getDayGuide());
 const assertSchedule=async()=>{
  const view=await page.evaluate(()=>({
   events:SchoolGame.sim.getDayEvents().filter(e=>e.kind==="lesson"),
   rows:[...document.querySelectorAll(".compact-schedule>li")].map(row=>({status:row.className,caption:row.querySelector("small").textContent,aria:row.getAttribute("aria-current"),time:row.querySelector(".schedule-time").textContent}))
  }));
  const captions={past:"Minęło",current:"Teraz",upcoming:"Przed Tobą",paused:"Wstrzymano"};
  assert.equal(view.rows.length,5);
  assert.deepEqual(view.rows,view.events.map(e=>({status:e.status,caption:e.status==="past"&&e.attended?"Ukończono":captions[e.status],aria:e.status==="current"?"step":null,time:e.time})),"Compact plan must reflect canonical event status and attendance");
  return view.rows;
 };
 let prior=null;
 await click(id(duplicate?"free-btn":"start-btn"));
 if(duplicate){
  await click(id("atlas-btn"));await id("atlas-fast-travel").check();await id("room-filter").fill("matematyka");
  await click(named("Przejdź do: Matematyka"));await click(id("interact-btn"));await click(id("lesson-picker").locator("button").first());
  const topic=await page.evaluate(()=>SchoolLessons.getSubject("math").lessons[0]);
  await quiz(topic);await click(named("Wróć na korytarz"));
  prior=await state();assert.equal(prior.mode,"free");assert.equal(prior.grades.length,1);
  await openToday();const paused=await assertSchedule();assert.equal(paused[0].status,"paused");assert.equal(paused[0].aria,null);await onSchedule("free-paused",page);await click(named("Wróć do planu szkolnego"));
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
  const beforeRows=await assertSchedule();assert.equal(beforeRows[slot].status,"current");assert.equal(beforeRows[slot].aria,"step");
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
  const afterRows=await assertSchedule();assert.equal(afterRows[slot].status,"past");assert.equal(afterRows[slot].caption,"Ukończono");assert.equal(afterRows[slot].aria,null);
  assert.equal(afterRows.some(row=>row.status==="current"),false,"Break/day complete must not highlight a lesson");
  if(slot===0)await onSchedule("first-break",page);
  if(slot===4)await onSchedule("day-done",page);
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
  assert.equal((await assertSchedule()).every(row=>row.caption==="Ukończono"&&row.status==="past"),true);
  // Actual navigation exercises pagehide durable save and startup restore, not a synthetic lifecycle event.
  const expectedPose=await page.evaluate(()=>SchoolGame.player.getPose());
  await page.reload({waitUntil:"domcontentloaded"});
  await id("continue-btn").waitFor({state:"visible",timeout:45000});
  assert.equal(await page.evaluate(()=>SchoolGame.sim.persistence),"saved");
  assert.deepEqual(await state(),final,"Full day did not survive actual reload");
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem("jutrzenkaPose"))),expectedPose,"Durable pose differs from the original standing pose");
  await click(id("continue-btn"));await id("hud").waitFor({state:"visible"});
  assert.deepEqual(await pose(),before,"Reloaded camera/pose differs from spawn");
  await openToday();assert.equal(await named("Rozpocznij następny dzień").isVisible(),true);assert.equal((await assertSchedule()).every(row=>row.caption==="Ukończono"&&row.status==="past"),true);
  console.log("All five direct scheduled slots: five atomic commits, four explicit breaks, day done, unchanged spawn pose and actual durable reload/continue.");
 }
};

// Separate synthetic legacy/explicitly skipped slot fixture. The app UI does not skip a class;
// canonical sim phase is advanced solely to reproduce a past but unattended lesson.
module.exports.skippedFixture=async function skippedFixture({page}){
 const id=x=>page.locator("#"+x);await id("start-btn").click();
 await page.evaluate(()=>SchoolGame.sim.nextPeriod());await id("menu-btn").click();await id("sheet-today").waitFor({state:"visible"});
 const first=id("sheet-today").locator(".compact-schedule>li").first();assert.equal(await first.getAttribute("class"),"past");assert.equal(await first.locator("small").innerText(),"Minęło");assert.equal(await first.getAttribute("aria-current"),null);
 assert.equal(await page.evaluate(()=>SchoolGame.sim.getDayEvents().find(event=>event.kind==="lesson").attended),false);
 console.log("Synthetic skipped/unattended canonical slot displays Minęło, not Ukończono.");
};
