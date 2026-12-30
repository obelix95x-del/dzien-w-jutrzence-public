/** Real-browser regression for v16 learning controller. Fresh game/context. */
const assert=require("node:assert/strict");
module.exports=async function learningFlow({page,touch=false}){
 const id=name=>page.locator("#"+name),click=target=>touch?target.tap():target.click();
 const named=name=>page.getByRole("button",{name,exact:true});
 await click(id("start-btn"));await click(id("atlas-btn"));
 await id("atlas-fast-travel").check();await id("room-filter").fill("matematyka");
 await click(named("Przejdź do: Matematyka"));await id("interact-btn").waitFor({state:"visible"});
 async function enter(){await click(id("interact-btn"));await click(id("lesson-picker").locator("button").first());}
 await enter();
 // Controlled virtual time: automatic phase change, not duration waited in real life.
 await page.clock.install();
 await click(named("Pełna lekcja • 45 min w grze"));
 await id("classroom-note").fill("Moja notatka w sesji");
 await id("classroom-note").focus();
 await page.evaluate(()=>{
  const note=document.getElementById("classroom-note");
  note.setSelectionRange(3,8);note.dataset.qaIdentity="same-note";
 });
 const snapshot=()=>page.evaluate(()=>{
  const note=document.getElementById("classroom-note");
  return [note.dataset.qaIdentity,note.value,note.selectionStart,note.selectionEnd,document.activeElement.id];
 });
 const before=await snapshot();
 assert.match(await page.locator(".classroom-phase.current").innerText(),/Wprowadzenie/);
 await page.clock.fastForward(34_000); // five virtual minutes at default 9x
 assert.match(await page.locator(".classroom-phase.current").innerText(),/Teoria/);
 assert.deepEqual(await snapshot(),before,"Automatic phase change replaces note DOM or loses selection/focus");
 // Closing is reversible until confirmation; cancellation must preserve the session.
 let dialogs=0;
 page.once("dialog",async dialog=>{dialogs++;assert.match(dialog.message(),/notatki/);await dialog.dismiss();});
 await click(id("close-lesson"));assert.equal(dialogs,1);assert.equal(await id("lesson-modal").isVisible(),true);
 assert.equal(await id("classroom-note").inputValue(),before[1]);
 page.once("dialog",async dialog=>{dialogs++;await dialog.accept();});
 await click(id("close-lesson"));assert.equal(dialogs,2);await id("lesson-modal").waitFor({state:"hidden"});
 assert.equal(await page.evaluate(()=>SchoolGame.sim.getStats().completedCount),0);
 await id("interact-btn").waitFor({state:"visible"});await enter();await click(named("Szybki test"));
 await click(id("answers").locator("button").first());await click(named("Następne zadanie"));
 assert.match(await page.locator("#lesson-content>.eyebrow").innerText(),/2\//);
 assert.equal(await page.evaluate(()=>document.activeElement===document.querySelector("#lesson-content>h2")),true);
 assert.equal(await id("lesson-content").evaluate(e=>e.scrollTop),0);
 page.once("dialog",async dialog=>{dialogs++;await dialog.dismiss();});
 await click(id("close-lesson"));assert.equal(dialogs,3);assert.equal(await id("answers").isVisible(),true);
 page.once("dialog",async dialog=>{dialogs++;await dialog.accept();});
 await click(id("close-lesson"));assert.equal(dialogs,4);
 assert.equal(await page.evaluate(()=>SchoolGame.sim.getStats().completedCount),0);
 console.log("Timed note identity/focus/selection; explicit abandonment; quiz focus and scroll: pass");
};
