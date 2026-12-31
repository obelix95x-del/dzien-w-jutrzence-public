/** Browser-only activity controller and authored teacher suggestion regression.
 * Actual visible interactions exercise all activity entry points. Deliberately
 * retained DOM nodes / synthetic lifecycle events verify stale callback guards.
 */
'use strict';
const assert=require('node:assert/strict');
module.exports=async function activityFlow({page,touch=false,onEvidence=()=>{}}){
 const id=x=>page.locator('#'+x),named=x=>page.getByRole('button',{name:x,exact:true}),click=l=>touch?l.tap():l.click();
 const state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(SchoolGame.sim.state)));
 const saved=()=>page.evaluate(()=>localStorage.getItem(SchoolSim.storageKey));
 const heading=async()=>{assert.equal(await page.evaluate(()=>document.activeElement===document.querySelector('#lesson-content h2')),true,'Activity heading must receive initial focus');};
 const navigate=async(search,label,expected)=>{
  await click(id('atlas-btn'));await id('sheet-atlas').waitFor({state:'visible'});
  if(!await id('atlas-fast-travel').isChecked())await id('atlas-fast-travel').check();
  await id('room-filter').fill(search);
  const walking=named('Wyznacz trasę pieszo: '+label),transfer=named('Przejdź do: '+label);
  if(await walking.isVisible()){
   const before=await page.evaluate(()=>({pose:SchoolGame.player.getPose(),floor:SchoolGame.player.getFloor()}));
   assert.equal(await transfer.count(),0,'Cross-floor transfer must not expose teleport control');
   await click(walking);await id('menu-modal').waitFor({state:'hidden'});await page.waitForFunction(expected=>SchoolGame.player.getNavigationStatus().targetId===expected,expected);
   assert.deepEqual(await page.evaluate(()=>SchoolGame.player.getPose()),before.pose,'Cross-floor action cannot teleport');
   await page.evaluate(()=>{window.__activityLevels=[SchoolGame.player.getFloor()];});
   let cdp=null;
   if(touch){const button=page.locator('.school-guide-btn');await button.waitFor({state:'visible'});const r=await button.boundingBox();assert(r);cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:1}]});}
   else{await id('game').focus();await page.keyboard.down('g');}
   try{await page.waitForFunction(expected=>{const p=SchoolGame.player,f=p.getFloor();if(__activityLevels.at(-1)!==f)__activityLevels.push(f);return p.getNear()?.id===expected;},expected,{timeout:90000});}
   finally{if(cdp){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}else await page.keyboard.up('g');}
   await page.waitForFunction(()=>!SchoolGame.player.getNavigationStatus().active);
   assert.deepEqual(await page.evaluate(()=>__activityLevels),before.floor===0?[0,2,1]:[1,2,0],'Actual guide must visit the intervening stair chart');
  }else await click(transfer);
  await id('menu-modal').waitFor({state:'hidden'});await id('interact-btn').waitFor({state:'visible'});
  await page.waitForFunction(expected=>SchoolGame.player.getNear()?.id===expected,expected,{timeout:10000});
 };
 const enter=async(search,label,expected)=>{await navigate(search,label,expected);await click(id('interact-btn'));await id('lesson-modal').waitFor({state:'visible'});await heading();};
 const leave=()=>click(id('close-lesson'));
 async function noChange(action){const before=await state(),raw=await saved();await action();assert.deepEqual(await state(),before);assert.equal(await saved(),raw);}
 await click(id('free-btn'));await id('hud').waitFor({state:'visible'});
 // Choose but abandon a meal; a detached enabled Eat button cannot award XP.
 await enter('stołówka','Stołówka — Pan Adam','bufet');assert(await named('Zjedz i oddaj tacę').isDisabled());
 await click(named('Zupa pomidorowa'));
 await page.evaluate(()=>{window.__oldEat=[...document.querySelectorAll('#meal-actions button')][0];});
 await leave();await noChange(()=>page.evaluate(()=>__oldEat.dispatchEvent(new MouseEvent('click',{bubbles:true}))));
 await click(id('interact-btn'));await heading();await click(named('Makaron z warzywami'));
 const xpMeal=(await state()).xp;await click(named('Zjedz i oddaj tacę'));assert.equal((await state()).xp,xpMeal+2);
 await leave();await click(id('interact-btn'));await click(named('Woda i owoc'));await noChange(()=>click(named('Zjedz i oddaj tacę')));await leave();
 // Actual mathematical avatar. Unknown lookup only presents authored prompts.
 await enter('Kadra Iota','Nauczyciel: Kadra Iota','teacher-iota');
 const search=id('teacher-choice').locator('input[type="search"]'),submit=named('Szukaj w banku odpowiedzi');
 await search.fill('funkci liniowej');await noChange(()=>click(submit));
 const recommendations=id('teacher-choice').locator('.teacher-suggestions');
 assert(await recommendations.isVisible());assert.match(await recommendations.innerText(),/To propozycje, nie odpowiedzi/);
 const suggested=recommendations.locator('button');assert(await suggested.count()>=1&&await suggested.count()<=3);
 const prompts=await page.evaluate(()=>SchoolTeacherHelp.suggest('math','funkci liniowej',3).map(row=>row.prompt));
 assert.deepEqual(await suggested.allTextContents(),prompts.map(prompt=>'Zobacz gotowe pytanie: '+prompt));
 assert(await recommendations.locator('h4').evaluate(el=>el===document.activeElement));
 if(touch)assert(await suggested.first().evaluate(el=>{const box=el.getBoundingClientRect(),body=document.querySelector('#lesson-modal .paper-body').getBoundingClientRect();return box.top>=body.top-1&&box.bottom<=body.bottom+1;}),'First suggested question must be immediately visible after search');
 await onEvidence('teacher-suggestions',page);
 assert.match(await id('teacher-choice').locator('.teacher-response').innerText(),/Brak gotowej odpowiedzi/);
 await page.evaluate(()=>{window.__oldSuggestion=document.querySelector('.teacher-suggestions button');});
 await search.fill('xyzzy');assert(await recommendations.isHidden());
 await noChange(()=>page.evaluate(()=>__oldSuggestion.dispatchEvent(new MouseEvent('click',{bubbles:true}))));
 await noChange(()=>click(submit));assert(await recommendations.isHidden());
 // Changed numerical task may offer a general concept, never the old worked answer.
 const modifiedNumeric=await page.evaluate(()=>SchoolTeacherHelp.get('math')[5].prompt.replace(/\d+/g,'999'));
 await search.fill(modifiedNumeric);await noChange(()=>click(submit));
 assert.match(await id('teacher-choice').locator('.teacher-response').innerText(),/Brak gotowej odpowiedzi/);
 const generic=await page.evaluate(()=>SchoolTeacherHelp.get('math').slice(0,5).map(row=>'Zobacz gotowe pytanie: '+row.prompt));
 assert(await suggested.count()>=1);for(const text of await suggested.allTextContents())assert(generic.includes(text));
 await search.fill('funkci liniowej');await noChange(()=>click(submit));
 const helpXP=(await state()).xp,expectedPrompt=prompts[0];await click(suggested.first());
 const authored=await page.evaluate(prompt=>SchoolTeacherHelp.get('math').find(row=>row.prompt===prompt),expectedPrompt);
 const response=id('teacher-choice').locator('.teacher-response');assert.match(await response.innerText(),new RegExp(authored.prompt.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
 assert.equal(await response.locator('p').innerText(),authored.answer);assert.equal((await state()).xp,helpXP+2);
 assert(await recommendations.isHidden());assert(await response.evaluate(el=>document.activeElement===el));await onEvidence('teacher-response',page);
 await page.evaluate(()=>{window.__oldTeacherForm=document.querySelector('#teacher-choice form');});
 await leave();await noChange(()=>page.evaluate(()=>__oldTeacherForm.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))));
 // Changed nonnumeric worked narrative example also cannot be suggested as an answer.
 await enter('Kadra Theta','Nauczyciel: Kadra Theta','teacher-theta');
 const modifiedText=await page.evaluate(()=>SchoolTeacherHelp.get('polish')[5].prompt.replace('zeszyt','książkę').replace('szmer','śmiech'));
 const narrativeInput=id('teacher-choice').locator('input[type="search"]');await narrativeInput.fill(modifiedText);await noChange(()=>click(submit));
 assert.match(await id('teacher-choice').locator('.teacher-response').innerText(),/Brak gotowej odpowiedzi/);
 const narrativePrompts=id('teacher-choice').locator('.teacher-suggestions button');assert(await narrativePrompts.count()>=1);
 const generalPolish=await page.evaluate(()=>SchoolTeacherHelp.get('polish').slice(0,5).map(row=>'Zobacz gotowe pytanie: '+row.prompt));
 for(const text of await narrativePrompts.allTextContents())assert(generalPolish.includes(text));
 await leave();
 // Real gym playback; simulated persisted pagehide must stop the independent PE RAF.
 await enter('Przerwa na rozruch','Przerwa na rozruch','szatnia-klub');
 await click(named('Próba Kane’a · fizyka ruchu'));
 await click(named('B. 2 m/s w lewo'));await click(named('Uruchom animację'));
 await named('Wstrzymaj animację').waitFor({state:'visible'});
 const time=id('lesson-content').locator('.pitch-workshop .pill').first();
 await page.waitForFunction(()=>document.querySelector('.pitch-workshop .pill')?.textContent!=='t = 0,0 s');
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 assert(await named('Wznów animację').isVisible());const paused=await time.innerText();
 await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(ok)))));
 assert.equal(await time.innerText(),paused,'PE animation continued during simulated BFCache suspend');
 const gymXP=(await state()).xp;await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
 assert(await named('Wznów animację').isVisible());await click(named('Wznów animację'));
 await page.waitForFunction(()=>[...document.querySelectorAll('.pitch-workshop button')].some(b=>b.textContent==='Powtórz próbę'&&!b.disabled),null,{timeout:25000});
 assert.equal((await state()).xp,gymXP+2);
 await page.evaluate(()=>{window.__oldGymBack=[...document.querySelectorAll('.pitch-workshop button')].find(b=>b.textContent==='Wróć do szkoły');});
 await click(named('Wróć do szkoły'));
 // A previously destroyed gym's callback cannot close a new practical workshop.
 await enter('Warsztat obwodów','Warsztat obwodów','warsztat-obwod');
 await noChange(()=>page.evaluate(()=>__oldGymBack.dispatchEvent(new MouseEvent('click',{bubbles:true}))));
 assert(await id('lesson-content').locator('.practical-workshop').isVisible());
 const circuitXP=(await state()).xp;
 for(const [index,answer] of ['Układ równoległy','0,5 A i 6 V','4 razy'].entries()){
  await click(named(answer));await click(named(index===2?'Zobacz wynik':'Następny etap'));
 }
 assert.equal((await state()).xp,circuitXP+2);assert.match(await id('lesson-content').innerText(),/Poprawne odpowiedzi: 3 \/ 3/);
 await click(named('Wróć do szkoły'));
 // No credited visit before genuine conversation choice. Detached choice cannot reply twice.
 await enter('Pani Ada','Porozmawiaj: Pani Ada','cleaner-one');
 await page.evaluate(()=>{window.__oldDialogue=document.querySelector('#dialogue-choices button');});
 const dialogueXP=(await state()).xp;await click(named('W czym mogę pomóc?'));
 assert.equal((await state()).xp,dialogueXP+2);const reply=await id('dialogue-lines').innerText();
 await noChange(()=>page.evaluate(()=>__oldDialogue.dispatchEvent(new MouseEvent('click',{bubbles:true}))));
 assert.equal(await id('dialogue-lines').innerText(),reply);assert(await named('Zakończ rozmowę').evaluate(el=>document.activeElement===el));
 await click(named('Zakończ rozmowę'));
 // Assembly paging and return to in-world focus. No graded/XP progress.
 await enter('Apel szkolny','Apel szkolny (w grze)','apel');
 const ceremony=await state();await click(named('Kolejny komunikat'));assert.equal(await id('assembly-message').locator('h3').innerText(),'Praca i przerwy');
 assert(await id('assembly-message').locator('h3').evaluate(el=>el===document.activeElement));
 await click(named('Kolejny komunikat'));await click(named('Zakończ apel'));assert.deepEqual(await state(),ceremony);
 // Hygiene switching within same modal destroys previous session and focuses new heading.
 await enter('Toaleta','Toaleta (w grze)','toaleta');await click(named('Skorzystaj z toalety'));await click(named('Spłucz wodę'));assert.match(await id('toilet-feedback').innerText(),/Spłukano/);
 await click(named('Umyj ręce'));await heading();await click(named('Umyj ręce'));assert.match(await id('wash-feedback').innerText(),/Ręce umyte/);
 assert(await named('Wróć na korytarz').evaluate(el=>el===document.activeElement));await click(named('Wróć na korytarz'));
 // Director links into actual diary, not a second independent menu.
 await enter('Dyrekcja','Dyrekcja (w grze)','dyrekcja');await click(named('Zobacz kadrę'));await id('sheet-faculty').waitFor({state:'visible'});await click(id('close-menu'));
 // Playground uses actual tiles, one award; keyboard focus persists after disabling tile.
 await enter('Plac zabaw','Plac zabaw (w grze)','playground');const games=(await state()).xp;
 for(let i=1;i<=8;i++){await click(named('Pole '+i));assert(await id('playground-count').evaluate(el=>el===document.activeElement));}
 assert.equal((await state()).xp,games+2);await noChange(()=>click(named('Odpocznij')));await click(named('Wróć na dziedziniec'));
 const final=await state();assert.equal(final.mode,'free');assert.equal(final.grades.length,0);assert.equal(final.phase,'lesson');
 console.log('Actual activity entries, meal/teacher/gym/circuit/dialogue/playground one-time XP, changed numerical and nonnumeric worked questions excluded, assembly/hygiene/director navigation and focus PASS. Synthetic detached meal/teacher/gym/dialogue callbacks and persisted PE pagehide/pageshow guard PASS.');
};

module.exports.nestedTeacherFlow=async function nestedTeacherFlow({page,touch=false}){
 const id=x=>page.locator('#'+x),named=x=>page.getByRole('button',{name:x,exact:true}),click=l=>touch?l.tap():l.click();
 await click(id('free-btn'));await click(id('atlas-btn'));await id('atlas-fast-travel').check();await id('room-filter').fill('matematyka');
 await click(named('Przejdź do: Matematyka'));await id('interact-btn').waitFor({state:'visible'});await click(id('interact-btn'));
 await click(id('lesson-picker').locator('button').first());await click(page.getByText('Zapytaj nauczyciela o metodę',{exact:true}));
 const before=await page.evaluate(()=>JSON.parse(JSON.stringify(SchoolGame.sim.state)));assert.equal(before.xp,0);
 await id('theory-help').locator('input[type="search"]').fill('funkci liniowej');await click(id('theory-help').getByRole('button',{name:'Szukaj w banku odpowiedzi',exact:true}));
 await click(id('theory-help').locator('.teacher-suggestions button').first());
 assert.match(await id('theory-help').locator('.teacher-response').innerText(),/funkcji liniowej/);
 assert.deepEqual(await page.evaluate(()=>JSON.parse(JSON.stringify(SchoolGame.sim.state))),before);
 assert(await id('theory-help').locator('.teacher-response').evaluate(el=>el===document.activeElement));
 await click(id('close-lesson'));assert(await id('lesson-modal').isHidden());
 console.log('Actual nested lesson theory teacher suggestion reveals authored answer with zero progress/XP (credit:false), focused response.');
};
