/** Browser-only actual seated direct-study preservation. Fresh school game. */
const assert=require("node:assert/strict");
module.exports=async function seatedDirectFlow({page,touch=true}){
 const id=x=>page.locator("#"+x),click=target=>touch?target.tap():target.click(),named=x=>page.getByRole("button",{name:x,exact:true});
 const pose=()=>page.evaluate(()=>SchoolGame.player.getPose());
 const seat=()=>page.evaluate(()=>SchoolGame.player.getFreeSeat());
 const camera=()=>page.evaluate(()=>({...SchoolGame.player.camera}));
 await click(id("start-btn"));await click(id("atlas-btn"));await id("atlas-fast-travel").check();await id("room-filter").fill("klub");
 await click(named("Przejdź do: Przerwa w klubie odkrywców"));await id("interact-btn").waitFor({state:"visible"});
 if(touch){
  if(await page.evaluate(()=>SchoolGame.player.getNear()?.kind)==="rest")await click(id("interact-btn"));
  if(await page.evaluate(()=>SchoolGame.player.getNear()?.kind)!=="seat"){
   const stick=await page.locator(".school-thumbstick").boundingBox(),cdp=await page.context().newCDPSession(page);
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{id:1,x:stick.x+stick.width*.5,y:stick.y+stick.height*.15}]});
   try{await page.waitForFunction(()=>SchoolGame.player.getNear()?.kind==="seat",null,{timeout:20000});}
   finally{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await cdp.detach();}
  }
  await page.waitForFunction(()=>SchoolGame.player.getNear()?.kind==="seat");
  // Observe inertial braking after genuine joystick release; do not assume a fixed delay.
  assert(await page.evaluate(async()=>{
   let last=JSON.stringify(SchoolGame.player.getPose()),stable=0;
   const deadline=performance.now()+15000;
   while(stable<3&&performance.now()<deadline){
    await new Promise(ok=>requestAnimationFrame(ok));
    const next=JSON.stringify(SchoolGame.player.getPose());stable=next===last?stable+1:0;last=next;
   }
   return stable>=3;
  }),"Touch standing pose did not settle");
  await click(id("interact-btn"));
 }else{await id("game").focus();await page.keyboard.press("f");}
 await page.waitForFunction(()=>!!SchoolGame.player.getFreeSeat());await page.waitForFunction(()=>document.getElementById("goal-label").textContent==="Siedzisz");
 const saved=await pose(),furniture=await seat(),seatedCamera=await camera();
 const preserve=async()=>{
  assert.deepEqual(await pose(),saved);assert.deepEqual(await seat(),furniture);
  assert.deepEqual(await camera(),seatedCamera);assert.equal(await page.evaluate(()=>SchoolGame.player.getLessonSeat()),null);
 };
 await click(id("menu-btn"));await click(named("Otwórz lekcję bez chodzenia"));
 await click(named("Pełna lekcja • 45 min w grze"));await click(named("Następna część"));await preserve();
 await id("classroom-note").fill("Notatka w ławce");
 page.once("dialog",async d=>d.accept());await click(id("close-lesson"));await id("sheet-today").waitFor({state:"visible"});await preserve();
 await click(named("Otwórz lekcję bez chodzenia"));await click(named("Szybki test"));await preserve();
 while(await id("answers").count()){
  await click(id("answers").locator("button").first());await click(id("answer-actions").locator("button"));
 }
 await click(named("Wróć do dziennika"));await preserve();
 assert.equal(await page.evaluate(()=>SchoolGame.sim.state.phase),"break");
 // A persisted pagehide records standing pose even though visible camera is seated.
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true})));
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem("jutrzenkaPose"))),saved);
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true})));
 await click(id("close-menu"));await page.waitForFunction(()=>document.getElementById("goal-label").textContent==="Siedzisz");
 assert.equal(await id("route-arrow").isHidden(),true);assert.equal(await page.evaluate(()=>SchoolGame.player.getNavigationStatus().available),false);
 if(touch)await click(id("interact-btn"));else await page.keyboard.press("e");
 await page.waitForFunction(()=>!SchoolGame.player.getFreeSeat());assert.deepEqual(await pose(),saved);
 console.log("Seated direct full/cancel and quick completion preserve free seat, camera and saved standing pose; actual stand restores safely. Synthetic persisted pagehide/pageshow verifies the guarded save fixture.");
};
