/* Ancillary activities controller: session-owned controls, workshop lifecycle and focus.
 * Classic script, explicit injected ports; does not own screen, player or storage. */
/** @param {{SchoolActivityUI:SchoolActivityUIAPI}} global */
(function(global){
"use strict";
/** @param {ActivityUIContext} context @returns {ActivityUIController} */
function createActivities({document,ui,sim,faculty,subj,label,teacherBank,pePhysics,footballBreak,breakGame,practical,
 prepareActivity,isLessonOpen,showModal,closeModal,showMenu,openLesson,
 updateHUD,chime,toast,readLessonText,stopReading}){
const {required:$,button,focusStage}=ui.dom(document),{safe}=ui;
/** @type {ActivityUISession|null} */
let active=null;
/** @param {ActivityUISession} session */
function valid(session){return active===session&&isLessonOpen()&&session.host.isConnected;}
/** @param {string} kind @returns {ActivityUISession|null} */
function begin(kind){
 prepareActivity();showModal("lesson");
 if(!isLessonOpen())return null;
 /** @type {ActivityUISession} */
 const session={kind,host:$("lesson-content"),workshop:null,listeners:[]};
 active=session;return session;
}
/** @param {ActivityUISession} session @param {string} text @param {(event:MouseEvent)=>void} handler @param {string} [classes] @param {Element|null} [parent] */
function action(session,text,handler,classes="secondary",parent=null){
 /** @type {HTMLButtonElement} */
 let node;
 /** @param {MouseEvent} event */
 const listener=event=>{if(valid(session)&&node.isConnected&&!node.disabled)handler(event);};
 node=button(text,listener,classes,parent);session.listeners.push([node,listener]);return node;
}
/** @param {ActivityUISession} session @param {ActivityUIWorkshop|null} workshop */
function mountWorkshop(session,workshop){
 if(!valid(session)){workshop?.destroy?.();return;}
 session.workshop=workshop;
 if(!workshop){session.host.replaceChildren();const h=document.createElement("h2");h.textContent="Warsztat niedostępny";session.host.append(h);action(session,"Wróć do szkoły",()=>closeModal(),"primary",session.host);}
 focusStage(session.host);
}
function dispose(){
 const session=active;active=null;
 if(!session)return;
 for(const [node,listener] of session.listeners)node.removeEventListener("click",listener);
 session.listeners.length=0;session.workshop?.destroy?.();session.workshop=null;
}
function pause(){active?.workshop?.pause?.();}
function openGym(){
 const session=begin("gym-menu");if(!session)return;
 session.host.innerHTML='<div class="eyebrow">SALA GIMNASTYCZNA • PRZERWA</div><h2>Aktywna przerwa</h2><p>Wybierz ćwiczenie. To dobrowolny trening, nie ocena z WF-u.</p><div id="gym-break-choices" class="choices"></div><div class="action-row" id="gym-break-controls"></div>';
 const choices=$("gym-break-choices");
 action(session,"Próba Kane’a · fizyka ruchu",openGymPhysics,"choice",choices);
 action(session,"Rzuty karne · trening celności",()=>openBreakWorkshop("gym"),"choice",choices);
 action(session,"Wróć na salę",()=>closeModal(),"secondary",$("gym-break-controls"));
 focusStage(session.host);
}
/** @param {"gym"|"playground"} kind */
function openBreakWorkshop(kind){
 const module=kind==="gym"?footballBreak:breakGame;
 if(!module){toast("Trening jest chwilowo niedostępny.");return;}
 const session=begin(kind);if(!session)return;
 mountWorkshop(session,module.mount(session.host,{
  onComplete(){if(!valid(session))return;const receipt=sim.markActivity(kind);updateHUD();chime("correct");return receipt;},
  onClose(){if(valid(session))closeModal();}
 }));
}
function openGymPhysics(){
 if(!pePhysics?.mount){toast("Warsztat jest jeszcze niedostępny.");return;}
 const opened=begin("gym");if(!opened)return;const session=opened;
 const workshop=pePhysics.mount(session.host,{onComplete:r=>{
  if(!valid(session))return;
  const credited=sim.markActivity("gym");updateHUD();chime(r.correct?"correct":"wrong");
  if(credited?.newlyCompleted)toast("Aktywna przerwa: +"+(credited.xpEarned||0)+" XP.");
 },onClose:()=>{if(valid(session))closeModal();}});
 mountWorkshop(session,workshop);
}
/** @param {ActivityUIItem} item */
function openPractical(item){
 if(!practical?.mount){toast("Warsztat jest jeszcze niedostępny.");return;}
 const opened=begin("practical");if(!opened)return;const session=opened;
 /** @type {Readonly<Record<string,string>>} */
 const map={circuit:"circuit",library:"library-practical",english:"english-practical",canteen:"canteen-practical"};
 const slug=item.activitySlug||"";
 const workshop=practical.mount(session.host,slug,{onComplete:r=>{
  if(!valid(session))return;
  const kind=Object.hasOwn(map,slug)?map[slug]:null;if(kind){const c=sim.markActivity(kind);updateHUD();chime(r.correct===r.total?"correct":"wrong");if(c?.newlyCompleted)toast("Warsztat ukończony: +"+c.xpEarned+" XP.");}
 },onClose:()=>{if(valid(session))closeModal();}});
 mountWorkshop(session,workshop);
}
function openCanteen(){
 const opened=begin("canteen");if(!opened)return;const session=opened;
 const host=$("lesson-content");
 host.innerHTML='<div class="eyebrow">STOŁÓWKA • PRZERWA</div><h2>Pan Adam – wydawanie posiłków</h2><p>Fikcyjny pracownik stołówki: Dzień dobry! Co dziś zjesz?</p><div class="panel" id="meal-feedback" role="status">Wybierz posiłek.</div><div class="choices" id="meal-options"></div><div class="action-row" id="meal-actions"></div>';
 const meals=["Zupa pomidorowa","Kanapka i jabłko","Makaron z warzywami","Woda i owoc"];
 const feedback=$("meal-feedback"),opts=$("meal-options"),actions=$("meal-actions");
 /** @type {string|null} */
 let selected=null;let served=false;
 const eat=action(session,"Zjedz i oddaj tacę",()=>{
  if(!selected||served)return;
  served=true;const result=sim.markActivity("snack");
  feedback.textContent="Smacznego! Posiłek zjedzony: "+selected+". "+(result?.message||"");
  eat.disabled=true;for(const choice of Array.from(opts.querySelectorAll("button")))choice.disabled=true;
  updateHUD();chime("interaction");back.focus();
 },"primary",actions);eat.disabled=true;
 for(const meal of meals){
  const choice=action(session,meal,()=>{
   if(served)return;selected=meal;
   for(const node of Array.from(opts.children))node.setAttribute("aria-pressed",String(node===choice));
   feedback.textContent="Pan Adam podaje tacę: "+meal+". Smacznego!";
   eat.disabled=false;chime("interaction");
  },"choice",opts);choice.setAttribute("aria-pressed","false");
 }
 const back=action(session,"Wróć do szkoły",()=>closeModal(true),"secondary",actions);
 focusStage(host);
}
/** @param {ActivityUIItem} item */
function openDialogue(item){
  const opened=begin("dialogue");if(!opened)return;const session=opened;
  const host=$("lesson-content");host.innerHTML=`<div class="eyebrow">ŻYCIE SZKOLNE • ROZMOWA</div><h2>${safe(item.label)}</h2><p class="inline-note">${safe(item.role||"Fikcyjna postać szkolna")}</p><div class="dialogue-card panel" id="dialogue-lines" role="status" aria-live="polite" tabindex="-1"></div><div id="dialogue-choices" class="dialogue-choices choices"></div><div class="action-row" id="dialogue-controls"></div>`;
  const lines=Array.isArray(item.dialogue)&&item.dialogue.length?item.dialogue:[{line:item.description||"Cześć, Gracz! Miłego dnia w szkole!"}];
  let step=0,credited=false;
  function credit(){if(!credited){credited=true;const c=sim.markActivity("npc",item.id);updateHUD();if(c?.newlyCompleted&&c.xpEarned>0)toast("Rozmowa: +"+c.xpEarned+" XP.");}}
  const l=$("dialogue-lines"),choices=$("dialogue-choices"),controls=$("dialogue-controls");
  function next(focus=false){const data=lines[step];l.textContent=String(data?.line||"");choices.replaceChildren();controls.replaceChildren();
   if(Array.isArray(data?.choices)&&data.choices.length){
    for(const opt of data.choices)action(session,typeof opt==="string"?opt:opt.label,()=>{
     credit();choices.replaceChildren();const p=document.createElement("p");p.textContent=typeof opt==="string"?"Miłego dnia!":opt.reply||"Dziękuję za rozmowę.";l.append(p);forward(true);
    },"choice",choices);
    action(session,"Wróć",()=>closeModal(),"secondary",controls);
   }else forward();
   if(focus)l.focus({preventScroll:true});
  }
  function forward(focus=false){controls.replaceChildren();let nextButton;
   if(step+1<lines.length)nextButton=action(session,"Dalej",()=>{credit();step++;next(true);},"primary",controls);
   else nextButton=action(session,"Zakończ rozmowę",()=>{credit();closeModal();},"primary",controls);
   action(session,"Wróć",()=>closeModal(),"secondary",controls);if(focus)nextButton.focus({preventScroll:true});
  }
  next();focusStage(host);
}
/** @param {HTMLElement|null} host @param {string} subjectId @param {{credit?:boolean}} [options] */
function mountTeacherHelp(host,subjectId,{credit=true}={}){
 if(!host)return;host.replaceChildren();
 const qa=teacherBank?.get(subjectId)||[];
 const intro=document.createElement("p");intro.className="source-note";intro.textContent="Odpowiedzi edukacyjne z banku gry. To nie są wypowiedzi prawdziwego nauczyciela.";host.append(intro);
 if(!qa.length){const p=document.createElement("p");p.textContent="Bank odpowiedzi nie jest dostępny dla tego tematu.";host.append(p);return;}
 const list=document.createElement("div");list.className="teacher-help-list choices";
 const response=document.createElement("div");response.className="teacher-response panel";response.hidden=true;response.setAttribute("role","status");response.setAttribute("aria-live","polite");response.tabIndex=-1;host.append(response);
 const recommendations=document.createElement("section");recommendations.className="teacher-suggestions panel";recommendations.hidden=true;host.append(recommendations);
 const owner=active;
 const live=()=>isLessonOpen()&&host.isConnected&&response.isConnected&&(!owner||valid(owner));
 function clearSuggestions(){recommendations.replaceChildren();recommendations.hidden=true;}
 /** @param {ActivityUITeacherRow|null} row @param {boolean} [focus] */
 function reveal(row,focus=false){
  if(!live())return;
  clearSuggestions();response.hidden=false;response.replaceChildren();const h=document.createElement("strong");h.textContent=row?.prompt||"Brak gotowej odpowiedzi";const p=document.createElement("p");p.textContent=row?.answer||"Nie znaleziono odpowiedzi na to pytanie. Możesz wybrać gotowe pytanie z banku gry.";response.append(h,p);
  if(row&&credit){const result=sim.markActivity("teacher-help");if(result?.newlyCompleted&&result.xpEarned>0){const bonus=document.createElement("small");bonus.textContent="Dobrowolna pomoc: +"+result.xpEarned+" XP.";response.append(bonus);}updateHUD();}
  if(focus){response.focus({preventScroll:true});response.scrollIntoView({block:"nearest"});}
 }
 /** @param {string} text @param {()=>void} fn @param {Element} parent */
 function helpButton(text,fn,parent){
  /** @type {HTMLButtonElement} */
  let node;node=button(text,()=>{if(live()&&node.isConnected&&!node.disabled)fn();},"choice",parent);return node;
 }
 for(const row of qa)helpButton(row.prompt,()=>reveal(row,true),list);
 const form=document.createElement("form");form.className="teacher-help-card";const lab=document.createElement("label");lab.textContent="Twoje krótkie pytanie";const input=document.createElement("input");input.type="search";input.placeholder="np. wzór, jednostka, przykład";input.maxLength=180;input.autocomplete="off";lab.append(input);const submit=document.createElement("button");submit.type="submit";submit.className="secondary";submit.textContent="Szukaj w banku odpowiedzi";form.append(lab,submit);
 form.addEventListener("submit",event=>{
  event.preventDefault();if(!live()||!form.isConnected)return;
  const query=input.value.trim();if(!query)return;
  const row=teacherBank?.match?.(subjectId,query)||null;
  reveal(row,!!row);if(row)return;
  // Suggestions are authored *question names*, never generated answers. Only
  // an explicit choice of that exact bank row may reveal an answer/earn credit.
  const options=[],seen=new Set();
  for(const entry of teacherBank?.suggest?.(subjectId,query,3)||[]){
   const exact=qa.find(item=>item.prompt===entry.prompt);
   if(exact&&!seen.has(exact.prompt)&&options.length<3){options.push(exact);seen.add(exact.prompt);}
  }
  if(!options.length){response.focus({preventScroll:true});response.scrollIntoView({block:"nearest"});return;}
  const count=document.createElement("small");count.textContent=options.length===1?"Poniżej jest jedno gotowe pytanie.":"Poniżej są "+options.length+" gotowe pytania.";response.append(count);
  const title=document.createElement("h4");title.textContent="Podobne gotowe pytania z banku";title.tabIndex=-1;
  const note=document.createElement("p");note.className="inline-note";note.textContent="To propozycje, nie odpowiedzi na wpisane pytanie. Wybierz, aby przeczytać gotową odpowiedź.";
  const choices=document.createElement("div");choices.className="choices";
  recommendations.setAttribute("aria-label","Podobne gotowe pytania z banku");recommendations.append(title,note,choices);
  for(const exact of options)helpButton("Zobacz gotowe pytanie: "+exact.prompt,()=>reveal(exact,true),choices);
  recommendations.hidden=false;title.focus({preventScroll:true});recommendations.scrollIntoView({block:"nearest"});
 });
 input.addEventListener("input",()=>{if(live()&&form.isConnected){clearSuggestions();response.hidden=true;response.replaceChildren();}});
 host.insertBefore(form,response);
 const bankTitle=document.createElement("h4");bankTitle.className="teacher-bank-heading";bankTitle.textContent="Gotowe pytania z banku";host.append(bankTitle,list);
}
/** @param {ActivityUIItem} item */
function openTeacher(item){
 chime("interaction");
 const name=item.staffName||item.name||item.label;
 const confirmed=faculty?.staff.find(p=>p.name===name);
 const subjects=(item.subjects||confirmed?.subjects||[]).filter(id=>subj(id));
 const opened=begin("teacher");if(!opened)return;const session=opened;
 const el=$("lesson-content");el.innerHTML=`<div class="eyebrow">ŻYCIE SZKOLNE • AWATAR KADRY</div><div class="teacher-profile"><div class="teacher-avatar-icon" aria-hidden="true"><svg viewBox="0 0 72 72" width="56" height="56"><circle cx="36" cy="24" r="13" fill="#d2a889"/><path d="M12 63c0-15 9-24 24-24s24 9 24 24" fill="#446b67"/><path d="m28 40 8 10 8-10" fill="#f3e7d4" stroke="#f3e7d4" stroke-width="2"/><rect x="43" y="46" width="19" height="14" rx="3" fill="#e0c493" stroke="#6b5843"/><path d="m46 50 12 0m-12 4 9 0" stroke="#6b5843" stroke-width="1.2"/></svg></div><div><h2>${safe(name)}</h2><p class="teacher-symbolic-label">Symboliczny awatar nauczyciela</p><p class="faculty-role">${safe(confirmed?.role||subjects.map(label).join(", "))}</p></div></div><p class="source-note">Fikcyjna postać i przedmioty. Wygląd, ruchy i wypowiedzi postaci, a także wirtualny plan zajęć, są fikcyjne.</p><div id="teacher-status" class="teacher-status panel"></div><h3>Wybierz przedmiot</h3><div id="teacher-subjects" class="teacher-subjects action-row"></div><div id="teacher-choice"></div><div class="action-row" id="teacher-exit"></div>`;
 const st=sim.getTeacherActivity?.(subjects);
 $("teacher-status").textContent=st?.label||"Wirtualny nauczyciel jest dostępny w grze do nauki i pytań.";
 const tabs=$("teacher-subjects"),choice=$("teacher-choice");
 /** @param {string} id */
 function select(id){
  const sub=subj(id);if(!sub)return;for(const b of Array.from(tabs.querySelectorAll("button")))b.setAttribute("aria-pressed",String(b.dataset.subject===id));
  choice.replaceChildren();const h=document.createElement("h3");h.textContent=sub.label;choice.append(h);
  const p=document.createElement("p");p.textContent=sub.summary;choice.append(p);
  action(session,"Rozpocznij lekcję",()=>openLesson({id:item.id,kind:"lesson",subject:id,label:sub.label,teacherKey:item.id}),"primary",choice);
  const help=document.createElement("details");help.className="teacher-help-card";help.open=true;const sm=document.createElement("summary");sm.textContent="Zapytaj o zagadnienie";const host=document.createElement("div");help.append(sm,host);choice.append(help);mountTeacherHelp(host,id);
 }
 for(const id of subjects){const b=action(session,label(id),()=>select(id),"secondary",tabs);b.dataset.subject=id;}
 if(subjects.length)select(st?.activeSubject&&subjects.includes(st.activeSubject)?st.activeSubject:subjects[0]);else choice.textContent="Ta postać prowadzi wirtualne informacje szkolne.";
 if(confirmed?.role.startsWith("Dyrektor"))action(session,"Otwórz dyrekcję",openDirector,"secondary",$("teacher-exit"));
 action(session,"Wróć na korytarz",()=>closeModal(),"secondary",$("teacher-exit"));focusStage(el);
}
function openAssembly(){
 const opened=begin("assembly");if(!opened)return;const session=opened;
 chime("bell");const host=$("lesson-content");host.innerHTML='<div class="eyebrow">ŻYCIE SZKOLNE • APEL</div><h2>Apel szkolny</h2><section class="assembly-card panel"><p>Wirtualne spotkanie uczniów i kadry w sali gimnastycznej. To fikcyjny apel, nie prawdziwe ogłoszenie szkoły.</p><div class="teacher-attribution"><span class="faculty-role">Komunikat symulatora</span><strong>Rozpoczęcie dnia szkolnego</strong></div><div id="assembly-message"></div></section><div id="assembly-actions" class="action-row"></div>';
 const items=[["Dzień dobry, klaso VIII!","Dziś wybierzcie jeden cel nauki. Możecie skorzystać z sal, nauczycieli, pracowni i biblioteki."],["Praca i przerwy","W trakcie zajęć zapisujcie najważniejsze wzory i pojęcia. Podczas przerwy odpocznijcie i przygotujcie się do następnej lekcji."],["Powodzenia!","Uczcie się w swoim tempie, pomagajcie sobie z szacunkiem i korzystajcie z powtórek w dzienniku."]];
 let i=0;
 function render(focus=false){const [title,message]=items[i],box=$("assembly-message"),actions=$("assembly-actions");box.replaceChildren();let h=document.createElement("h3");h.textContent=title;h.tabIndex=-1;let p=document.createElement("p");p.textContent=message;box.append(h,p);actions.replaceChildren();action(session,"Odczytaj komunikat",()=>readLessonText(title+". "+message),"secondary",actions);action(session,i===items.length-1?"Zakończ apel":"Kolejny komunikat",()=>{stopReading();if(i===items.length-1){closeModal();chime("bell");}else {i++;render(true);}},"primary",actions);action(session,"Wróć do szkoły",()=>closeModal(),"secondary",actions);if(focus)h.focus({preventScroll:true});}
 render();focusStage(host);
}
function openToilet(){
 const opened=begin("toilet");if(!opened)return;const session=opened;
 const el=$("lesson-content");el.innerHTML='<div class="eyebrow">ŻYCIE SZKOLNE • TOALETA</div><h2>Fikcyjna kabina</h2><p class="inline-note">Zwykła czynność bez animowania prywatnych momentów. Żartobliwy tryb awarii to wyłącznie nieszkodliwy bulgot spłuczki.</p><div class="panel" id="toilet-feedback" role="status"><strong>Toaleta gotowa</strong><p>Skorzystaj, spłucz i umyj ręce.</p></div><div class="action-row" id="toilet-actions"></div>';
 const host=$("toilet-feedback"),actions=$("toilet-actions");
 action(session,"Skorzystaj z toalety",()=>{host.className="panel";host.innerHTML="<strong>✓ Gotowe</strong><p>Teraz spłucz wodę i umyj ręce.</p>";},"secondary",actions);
 action(session,"Spłucz wodę",()=>{chime("flush");host.className="panel good";host.innerHTML="<strong>✓ Spłukano</strong><p>Spłuczka działa prawidłowo. Pamiętaj o umyciu rąk.</p>";},"primary",actions);
 action(session,"Tryb żartu: dziwny bulgot",()=>{chime("gurgle");host.className="panel inline-note";host.innerHTML="<strong>😳 O NIE, BULGOT!</strong><p>Spłuczka wydała przedziwny dźwięk. Po chwili wszystko działa normalnie. Nic się nie zniszczyło.</p>";},"secondary",actions);
 action(session,"Umyj ręce",openWashroom,"secondary",actions);action(session,"Wróć na korytarz",()=>closeModal(),"secondary",actions);focusStage(el);
}
function openWashroom(){
 const opened=begin("washroom");if(!opened)return;const session=opened;
 const el=$("lesson-content");el.innerHTML='<div class="eyebrow">ŻYCIE SZKOLNE • HIGIENA</div><h2>Łazienka</h2><p class="inline-note">Fikcyjna przestrzeń szkolna. Możesz umyć ręce i wrócić na zajęcia.</p><div class="panel" id="wash-feedback" role="status"><strong>Umywalka</strong><p>Woda, mydło i ręcznik są dostępne w symulacji.</p></div><div class="action-row" id="wash-actions"></div>';
 const actions=$("wash-actions");const wash=action(session,"Umyj ręce",()=>{chime("water");$("wash-feedback").innerHTML="<strong>✓ Ręce umyte</strong><p>Użyto wody, mydła i ręcznika w symulacji.</p>";wash.disabled=true;back.focus({preventScroll:true});},"primary",actions);const back=action(session,"Wróć na korytarz",()=>closeModal(),"secondary",actions);focusStage(el);
}
function openDirector(){
 const opened=begin("director");if(!opened)return;const session=opened;
 const head=faculty?.staff.find(t=>t.role.startsWith("Dyrektor"));
 $("lesson-content").innerHTML=`<div class="eyebrow">SZKOŁA • DYREKCJA</div><h2>Gabinet dyrekcji w grze</h2><div class="teacher-attribution"><span class="faculty-role">Dyrektor w grze</span><strong>${safe(head?.name||"Nie ustalono")}</strong><small>${safe(head?.role||"")}</small></div><p class="source-note">Fikcyjne stanowisko informacyjne, nie odwzorowanie prawdziwego gabinetu ani rozmowy z dyrektorem. Fikcyjny punkt informacyjny.</p><div class="panel"><h3>Sprawy szkolne w symulatorze</h3><p>Tu możesz sprawdzić swój plan, postępy i nauczycieli. Wszystkie oceny dotyczą gry.</p><p>Witaj w fikcyjnej społeczności szkolnej.</p></div><div class="action-row" id="director-actions"></div>`;
 const actions=$("director-actions");action(session,"Otwórz dziennik",()=>showMenu(),"primary",actions);action(session,"Zobacz kadrę",()=>{showMenu("faculty");document.getElementById("journal-faculty")?.scrollIntoView({block:"start"});document.getElementById("journal-faculty")?.focus({preventScroll:true});},"secondary",actions);action(session,"Wróć na korytarz",()=>closeModal(),"secondary",actions);focusStage(session.host);
}
function openStaffroom(){
 const opened=begin("staffroom");if(!opened)return;const session=opened,host=session.host;
 host.innerHTML='<div class="eyebrow">SZKOŁA • KADRA</div><h2>Pokój nauczycielski</h2><p>W tej fikcyjnej przestrzeni nauczyciele przygotowują lekcje i odpoczywają na przerwie.</p><div class="panel">Stół konferencyjny, krzesła i regał z materiałami do lekcji.</div><div class="action-row" id="staffroom-actions"></div>';
 action(session,"Wróć do gry",()=>closeModal(true),"primary",$("staffroom-actions"));focusStage(host);
}
function openPlayground(){
 const opened=begin("playground");if(!opened)return;const session=opened;chime("interaction");let next=1,errors=0;
 const host=$("lesson-content");host.innerHTML='<div class="eyebrow">PRZERWA • REKREACJA</div><h2>Plac zabaw</h2><p>Odpocznij na świeżym powietrzu albo zagraj w wirtualne klasy. Wybierz pola od 1 do 8 we właściwej kolejności, bez limitu czasu.</p><div id="playground-count" class="panel" role="status" tabindex="-1">Znajdź pole 1.</div><div id="playground-tiles" class="choices" role="group" aria-label="Pola do gry w klasy"></div><div class="action-row" id="playground-actions"></div>';
 const tiles=$("playground-tiles"),status=$("playground-count"),actions=$("playground-actions");
 const seq=[4,7,1,6,3,8,2,5];
 const reset=()=>{next=1;errors=0;status.textContent="Znajdź pole 1.";for(const b of Array.from(tiles.querySelectorAll("button"))){b.disabled=false;b.classList.remove("good");}status.focus({preventScroll:true});};
 for(const value of seq){const b=action(session,String(value),()=>{if(value!==next){errors++;chime("interaction");status.textContent="Szukamy pola "+next+". Spróbuj jeszcze raz.";return;}b.disabled=true;b.classList.add("good");chime("correct");next++;if(next<=8)status.textContent="Świetnie! Teraz pole "+next+".";else{const r=sim.markActivity("playground");status.textContent="Ukończono klasy! "+(errors===0?"Bez pomyłki. ":"Pomyłki: "+errors+". ")+(r?.message||"");updateHUD();}status.focus({preventScroll:true});},"choice",tiles);b.setAttribute("aria-label","Pole "+value);}
 action(session,"Jeszcze raz",reset,"secondary",actions);action(session,"Kredowe echo · gra pamięciowa",()=>openBreakWorkshop("playground"),"primary",actions);action(session,"Odpocznij",()=>{const r=sim.markActivity("playground");status.textContent=r?.message||"Odpoczywasz na placu zabaw.";updateHUD();},"primary",actions);action(session,"Wróć na dziedziniec",()=>closeModal(),"secondary",actions);focusStage(host);
}
return Object.freeze({openGym,openPractical,openCanteen,openDialogue,mountTeacherHelp,openTeacher,openAssembly,openToilet,openWashroom,openDirector,openStaffroom,openPlayground,dispose,pause});
}
global.SchoolActivityUI=Object.freeze({create:createActivities});
})(/** @type {{SchoolActivityUI:SchoolActivityUIAPI}} */ (/** @type {unknown} */ (typeof window==="object"?window:globalThis)));
