/* Journal view/controller: injected domain reads and app actions; no game globals are mutated here. */
(function(global){
"use strict";
const UI=global.SchoolUI;
function createJournal({
 document,sim,world,faculty,lessons,player,renderer,subj,label,facultyText,floorName,phase,current,
 settings,updateSettings,setTarget,saveProgress,savePose,updateSaveStatus,saveWarnings,
 toast,chime,readLessonText,soundPanel,showMenu,closeModal,showFacade,leaveGame,
 openHomework,openReview,openDirectLesson,updateHUD,invalidateScene
}){
const {$,button}=UI.dom(document),{safe,formatGrade}=UI;
function facultyDirectory(){
 if(!faculty)return "";
 const roles=lessons.subjects.map(s=>'<article class="faculty-card"><strong>'+safe(s.label)+'</strong><span class="faculty-role">'+safe(facultyText(s.id)||"Brak potwierdzonego przypisania")+'</span></article>').join("");
 const people=faculty.staff.map(p=>'<article class="faculty-card"><strong>'+safe(p.name)+'</strong><span class="faculty-role">'+safe(p.role)+'</span></article>').join("");
 return '<section class="faculty-section" aria-label="Kadra szkoły"><h3 id="journal-faculty" tabindex="-1">Kadra i przedmioty</h3><div id="teacher-shortcuts" class="action-row"></div><p class="source-note">Fikcyjna kadra i przedmioty w grze. Wszystkie osoby, harmonogramy, wygląd i zachowania są wymyślone.</p><div class="faculty-grid">'+roles+'</div><details><summary>Fikcyjne grono pedagogiczne ('+faculty.staff.length+')</summary><div class="faculty-grid">'+people+'</div></details></section>';
}
function schedule(){
 const statuses={current:"Teraz",past:"Minęło",upcoming:"Przed Tobą",paused:"Wstrzymano"};
 return sim.getDayEvents().filter(event=>event.kind==="lesson").map(item=>{
  const status=Object.hasOwn(statuses,item.status)?item.status:"upcoming",current=status==="current";
  const caption=status==="past"&&item.attended===true?"Ukończono":statuses[status];
  return '<li class="'+status+'"'+(current?' aria-current="step"':'')+'><span class="schedule-time">'+safe(item.time)+'</span><strong>'+safe(label(item.subject))+'</strong><small>'+safe(caption)+'</small></li>';
 }).join("");
}
function dayTimelineHTML(){
 const events=sim.getDayEvents?.();if(!Array.isArray(events)||!events.length)return "";
 const statuses={past:"Minęło",current:"Teraz",upcoming:"Przed Tobą",paused:"Tryb swobodny"};
 return '<details class="day-timeline"><summary>Pełny przebieg dnia wraz z przerwami</summary><p class="inline-note">Fikcyjny przebieg dnia w grze. Możesz przejść do następnego etapu bez czekania. To nie jest rzeczywisty plan szkoły.</p><ol class="schedule-list">'+events.map(e=>{const done=e.attended===true?" · ukończono lekcję":e.activity?" · aktywność wykonana":"";return `<li class="${e.status==="current"?"current":""}"${e.status==="current"?' aria-current="step"':''}><span>${safe(e.time)}${e.end&&e.end!==e.time?"–"+safe(e.end):""}</span><strong>${safe(e.title||label(e.subject))}</strong><small>${safe(statuses[e.status]||"")}${e.durationMinutes?" · "+safe(e.durationMinutes)+" min":""}${done}${e.description?" · "+safe(e.description):""}</small></li>`;}).join("")+'</ol></details>';
}
function subjectProgressHTML(){
 const items=sim.getSubjectProgress?.()||[];
 if(!items.length)return "";
 return '<h3 id="journal-subject-progress" tabindex="-1">Moje przedmioty</h3><p class="inline-note">Postęp w fikcyjnej grze: liczba przerobionych tematów, najlepsza pełna lekcja oraz tematy do powtórki.</p><div class="subject-progress-grid">'+items.map(q=>{
  const count=Math.max(0,Number(q.attempted)||0),total=Math.max(0,Number(q.totalLessons)||0);
  const average=q.average==null?"—":Number(q.average).toFixed(2).replace(".",",");
  const best=q.bestCorrect==null||!q.totalQuestions?"—":safe(q.bestCorrect)+" / "+safe(q.totalQuestions);
  return '<article class="subject-progress-card"><strong>'+safe(q.label||label(q.subject))+'</strong><div class="subject-progress-meter">'+(total?'<progress max="'+total+'" value="'+Math.min(count,total)+'" aria-label="Przerobione tematy: '+safe(q.label||label(q.subject))+'"></progress>':'')+'<span>'+count+' / '+(total||"—")+'</span></div><small>Oceny w grze: '+average+' · najlepsza lekcja: '+best+'</small><small>'+safe(q.needsReview||0)+' do powtórki · '+safe(q.homeworkPending||0)+' prac domowych</small></article>';
 }).join("")+'</div>';
}
const JOURNAL_SECTIONS=[
 ["today","Dziś"],["study","Nauka"],["atlas","Atlas"],["faculty","Kadra"],["settings","Opcje"]
];
function setupJournalTabs(initial){
 const page=$("menu-modal").querySelector(".paper-body"),tabs=new Map();
 const nav=document.createElement("nav");nav.id="journal-tabs";nav.className="lesson-tabs";nav.setAttribute("role","tablist");nav.setAttribute("aria-label","Sekcje dziennika");
 $("journal-navigation").replaceChildren(nav);
 function activate(key,focus=false){
  if(!tabs.has(key))key="today";
  for(const [id,tab] of tabs){
   const active=id===key;
   tab.setAttribute("aria-selected",String(active));tab.tabIndex=active?0:-1;
   $("sheet-"+id).hidden=!active;
  }
  page.scrollTop=0;
  if(focus)tabs.get(key).focus({preventScroll:true});
 }
 for(const [key,text] of JOURNAL_SECTIONS){
  const tab=button(text,()=>activate(key),"secondary",nav);tab.id="tab-"+key;
  tab.setAttribute("role","tab");tab.setAttribute("aria-controls","sheet-"+key);tabs.set(key,tab);
 }
 nav.addEventListener("keydown",ev=>{
  const keys=[...tabs.keys()],index=keys.findIndex(k=>tabs.get(k)===ev.target);if(index<0)return;
  const next=ev.key==="ArrowRight"?(index+1)%keys.length:ev.key==="ArrowLeft"?(index+keys.length-1)%keys.length:ev.key==="Home"?0:ev.key==="End"?keys.length-1:-1;
  if(next>=0){ev.preventDefault();activate(keys[next],true);}
 });
 activate(initial);return activate;
}
function mount(initial="today"){
 const stats=sim.getOverview?.(16)||sim.getStats(),s=sim.state,m=$("menu-content"),c=current(),guide=sim.getDayGuide?.();
 const grades=(stats.grades||s.grades||[]);let rows=grades.length?grades.slice(-16).reverse().map(g=>`<li><strong>${safe(label(g.subject))}</strong><span>Ocena ${safe(formatGrade(g.grade??g.value))}</span><small>${safe(g.correct??"")} / ${safe(g.total??"")}</small></li>`).join(""):"<li>Nie ma jeszcze ocen. Ukończ pierwszą lekcję.</li>";
 const week=sim.getWeekReport?.();
 const weekHTML=week?`<h3>Tydzień szkolny</h3><div class="panel"><div class="action-row"><span class="pill">Powtórki: ${safe(week.homeworkCompleted??0)}</span><span class="pill">Lekcje z planu: ${safe(week.lessonsAttended)} / ${safe(week.plannedLessons)}</span><span class="pill">Cele: ${safe(week.completedGoals)} / ${safe(week.totalGoals)}</span></div><ul class="schedule-list">${(week.days||[]).map(d=>`<li><strong>${safe(d.dayName)}</strong><span>${d.started?safe(d.lessonsAttended)+" lekcji":"Jeszcze przed Tobą"}</span><small>${d.started?safe(d.goalsDone)+(d.goalsDone===1?" cel":d.goalsDone===0?" celów":" cele"):""}</small></li>`).join("")}</ul></div>`:"";
 const avg=stats.average!==null&&stats.average!==undefined?Number(stats.average).toFixed(2).replace(".",","):"—";
 m.innerHTML=`<p class="save-status" id="journal-save-status" role="status" hidden></p>
 <section role="tabpanel" class="journal-sheet" id="sheet-today" aria-labelledby="tab-today" tabindex="0">
  <header class="journal-day-heading"><h2>Dzień ${safe(s.day)} · ${safe(stats.dayName||"")}</h2><span class="day-mode">${s.mode==="free"?"Swobodna eksploracja":"Plan szkolny"}</span></header>
  <section class="next-stop"><p class="eyebrow">TWÓJ NASTĘPNY KROK</p><h3 id="next-stop-title"></h3><div id="next-topic" class="guide-topic" hidden></div><div class="action-row" id="day-actions"></div></section>
  <div class="day-stats" role="group" aria-label="Twój postęp">
   <div><small>Punkty</small><strong>${safe(stats.xp??s.xp??0)} XP</strong></div><div><small>Średnia</small><strong>${safe(avg)}</strong></div><div><small>Lekcje</small><strong>${safe(stats.completedCount??0)}</strong></div>
  </div>
  <h3 id="journal-plan" tabindex="-1">Plan lekcji</h3><ol class="schedule-list compact-schedule">${schedule()}</ol><section id="guide-optional" class="guide-optional" hidden aria-labelledby="guide-optional-title"><h3 id="guide-optional-title">Dobrowolne propozycje</h3><div id="guide-options"></div></section>
  <h3>Dzisiejsze cele</h3><div class="daily-goals">${(sim.getDailyGoals?.()||[]).map(g=>`<div class="goal-row ${g.done?"good":""}"><span>${g.done?"✓":"○"}</span><div><strong>${safe(g.label)}</strong><small>${safe(g.description)}</small></div></div>`).join("")}</div>
  ${dayTimelineHTML()}<p class="journal-caption">Oceny i plan dotyczą wyłącznie fikcyjnej gry.</p>
 </section>
 <section role="tabpanel" class="journal-sheet" id="sheet-study" aria-labelledby="tab-study" tabindex="0">
  <h3 id="journal-homework" tabindex="-1">Praca domowa</h3><div id="homework-list" class="homework-list"></div>
  <h3 id="journal-review" tabindex="-1">Co warto powtórzyć?</h3><div id="review-list" class="study-review"></div>${subjectProgressHTML()}<h3>Ostatnie oceny</h3><ul class="schedule-list">${rows}</ul>${weekHTML}<h3>Osiągnięcia</h3><div class="action-row">${(stats.achievements||[]).map(a=>`<span class="pill" title="${safe(a.description)}">${a.earned?"★":"○"} ${safe(a.title)}</span>`).join("")}</div></section>
 <section role="tabpanel" class="journal-sheet" id="sheet-settings" aria-labelledby="tab-settings" tabindex="0">
  <h3 id="journal-options" tabindex="-1">Ustawienia gry</h3>
  <section class="settings-block" aria-labelledby="input-settings-heading"><h4 id="input-settings-heading">Sterowanie</h4>
   <div class="action-row" id="prefs-actions"></div><div id="control-settings"></div>
   <details class="controls-guide"><summary>Skróty i wskazówki</summary><p>WASD lub strzałki: ruch · mysz: rozglądanie · Shift: szybszy krok · Spacja: skok · C / Ctrl (przytrzymaj): kucanie · E: interakcja · E / F: usiądź lub wstań · G (przytrzymaj): prowadzenie · M: atlas · Esc: dziennik. Dwuklik w grę włącza sterowanie myszą, jeśli przeglądarka na to pozwala.</p><p>Pad: lewy drążek — ruch, prawy — kamera, A / X — interakcja, B / ○ — skok, X / □ — kucanie, LB / L1 — bieg, Y / △ — prowadzenie, Start — menu. Dotyk: przytrzymaj Prowadź, aby dojść do celu. Przycisk Kucnij przełącza pozycję; przy siedzeniu użyj Wstań.</p></details>
  </section>
  <section class="settings-block" aria-labelledby="graphics-settings-heading"><h4 id="graphics-settings-heading">Obraz i animacje</h4><div id="graphics-settings"></div><div id="display-actions" class="action-row"></div><p class="journal-caption">Silnik: ${safe(renderer.mode||"3D")}</p></section>
  <div id="sound-settings"></div>
  <section class="settings-block" aria-labelledby="data-settings-heading"><h4 id="data-settings-heading">Postęp i kopie</h4><p id="storage-caption" class="journal-caption">Postęp jest lokalny. Kopia umożliwia przeniesienie go do innej przeglądarki.</p><div id="data-actions" class="action-row"></div></section>
  <section class="settings-block" aria-labelledby="session-settings-heading"><h4 id="session-settings-heading">Sesja</h4><div id="session-actions" class="action-row"></div></section>
 </section>
 <section role="tabpanel" class="journal-sheet" id="sheet-faculty" aria-labelledby="tab-faculty" tabindex="0">${facultyDirectory()}</section>
 <section role="tabpanel" class="journal-sheet" id="sheet-atlas" aria-labelledby="tab-atlas" tabindex="0"><div id="room-list"></div></section>`;
 const activateTab=setupJournalTabs(initial);updateSaveStatus();
 const teacherShortcuts=$("teacher-shortcuts");if(teacherShortcuts)button("Znajdź chodzącego nauczyciela",()=>{const el=$("room-filter");if(el){activateTab("atlas");el.value="awatar kadry";el.dispatchEvent(new Event("input",{bubbles:true}));el.scrollIntoView({block:"start"});el.focus({preventScroll:true});}},"primary",teacherShortcuts);
 const actions=$("day-actions");
 $("next-stop-title").textContent=s.mode==="free"?"Wybierz miejsce do odkrycia":phase()==="break"?"Przerwa między lekcjami":phase()==="done"?"Do zobaczenia jutro":((c?.time?c.time+" · ":"")+label(c?.subject));
 const planned=guide?.primary?.kind==="lesson"&&guide.mode==="school"&&guide.phase==="lesson"&&guide.day===s.day&&guide.period===s.period&&guide.primary.subject===c?.subject&&guide.primary.lessonId?Object.freeze({
  day:guide.day,period:guide.period,subject:guide.primary.subject,lessonId:guide.primary.lessonId
 }):null;
 if(planned){
  const nextTopic=$("next-topic"),title=document.createElement("strong"),reason=document.createElement("small");
  title.textContent=guide.primary.topic||"Proponowany temat";reason.textContent=guide.primary.reason||"";
  nextTopic.append(title,reason);nextTopic.hidden=false;
 }
 const hList=$("homework-list");
 const tasks=sim.getHomework?.()||[];
 const pending=tasks.filter(h=>!h.done),finished=tasks.filter(h=>h.done);
 hList.innerHTML=`<p class="inline-note">Dobrowolne powtórki po lekcjach. Nie wpływają na oceny. Do zrobienia: ${pending.length} · zakończone: ${finished.length}.</p>`;
 if(pending.length>12){const more=document.createElement("p");more.className="inline-note";more.textContent="Wyświetlam najstarsze 12 powtórek. Kolejne pojawią się wraz z ukończeniem poprzednich.";hList.append(more);}
 if(!pending.length){let p=document.createElement("p");p.textContent="Nowa praca domowa pojawi się po lekcji z planu.";hList.append(p);}
 for(const task of pending.slice(0,12)){const sub=subj(task.subject),lesson=sub?.lessons.find(l=>l.id===task.lessonId);if(!lesson)continue;const card=document.createElement("section");card.className="homework-card panel";const title=document.createElement("strong");title.textContent=label(task.subject)+" · "+lesson.title;const detail=document.createElement("p");detail.textContent="Dzień "+task.day+" — krótka powtórka";card.append(title,detail);button("Odrób pracę domową",()=>openHomework(task),"secondary",card);hList.append(card);}for(const task of finished.slice(-3).reverse()){const card=document.createElement("div");card.className="homework-card done";const tag=document.createElement("strong");tag.textContent="✓ "+label(task.subject);const p=document.createElement("p");p.textContent="Ukończono: "+task.correct+"/"+task.total+" odpowiedzi";card.append(tag,p);hList.append(card);}
 const reviewHost=$("review-list"),review=sim.getReviewList?.(6)||[];
 const info=document.createElement("p");info.className="inline-note";info.textContent="Tematy dobrane na podstawie Twoich wyników w grze. Powtórki nie zmieniają ocen ani nie przyznają XP.";reviewHost.append(info);
 if(!review.length){const p=document.createElement("p");p.textContent="Na razie nie ma tematów do poprawy. Wróć po kolejnej lekcji.";reviewHost.append(p);}
 for(const r of review){const sub=subj(r.subject),lesson=sub?.lessons.find(l=>l.id===r.lessonId);if(!lesson)continue;const card=document.createElement("article");card.className="homework-card panel";const title=document.createElement("strong");title.textContent=sub.label+" · "+lesson.title;const detail=document.createElement("p");detail.textContent="Ostatni wynik: "+r.correct+" / "+r.total;card.append(title,detail);button("Powtórz temat",()=>openReview(r),"secondary",card);reviewHost.append(card);}
 if(s.mode==="school"){
 if(phase()==="break")button("Zakończ przerwę",()=>{sim.nextPeriod();setTarget(null);closeModal();chime("bell");toast("Dzwonek! Czas na następną lekcję.");if(settings().voiceAnnouncements)readLessonText("Dzwonek. Czas na następną lekcję: "+label(current()?.subject)+".");},"primary",actions);
 else if(phase()==="done")button("Rozpocznij następny dzień",()=>{sim.startDay();player.reset();setTarget(null);saveProgress();closeModal();chime("bell");toast("Nowy dzień szkolny.");if(settings().voiceAnnouncements)readLessonText("Dzień dobry. Rozpoczynamy nowy dzień szkolny.");},"primary",actions);
 else {
   const destination=world.interactables.find(item=>item.kind==="lesson"&&item.subject===c?.subject);
   if(destination&&planned)button("Otwórz lekcję bez chodzenia",()=>openDirectLesson(planned),"primary",actions);
   if(destination)button("Wyznacz trasę do sali",()=>{
    setTarget(destination);closeModal();toast("Cel: "+destination.label+". Przytrzymaj G lub Prowadź, by iść do sali.");
   },planned?"secondary":"primary",actions);
  }
 button("Swobodna eksploracja",()=>{sim.setMode("free");closeModal();toast("Tryb swobodny.");},"secondary",actions);
 }else {
  button("Otwórz atlas miejsc",()=>activateTab("atlas",true),"primary",actions);
  button("Wróć do planu szkolnego",()=>{sim.setMode("school");closeModal();},"secondary",actions);
 }
 const optionalHost=$("guide-options");
 for(const action of guide?.optional||[]){
  const card=document.createElement("article");card.className="guide-card";
  const title=document.createElement("strong"),reason=document.createElement("p");title.textContent=action.label;reason.textContent=action.reason||"";
  card.append(title,reason);
  const stale=()=>{showMenu("today");toast("Propozycja się zmieniła. Sprawdź bieżący dziennik.");};
  if(action.kind==="homework"){
   button("Odrób pracę domową",()=>{
    const full=sim.getHomework?.().find(task=>task.id===action.id&&!task.done&&task.subject===action.subject&&task.lessonId===action.lessonId);
    if(!full){stale();return;}openHomework(full,{returnTab:"today"});
   },"secondary",card);
  }else if(action.kind==="review"){
   button("Powtórz temat",()=>{
    const full=sim.getReviewList?.(100).find(row=>row.subject===action.subject&&row.lessonId===action.lessonId);
    if(!full){stale();return;}openReview(full,{returnTab:"today"});
   },"secondary",card);
  }else if(action.kind==="activity"){
   const destination=world.interactables.find(item=>item.kind===action.stationKind&&(!action.activitySlug||item.activitySlug===action.activitySlug));
   if(!destination)continue;
   button("Wyznacz trasę",()=>{
    const fresh=sim.getDayGuide?.();
    if(fresh?.day!==guide.day||fresh?.period!==guide.period||fresh?.mode!==guide.mode||fresh?.phase!==guide.phase||!fresh.optional?.some(option=>option.kind==="activity"&&option.activity===action.activity)){stale();return;}
    setTarget(destination);closeModal();toast("Cel: "+destination.label);
   },"secondary",card);
  }else continue;
  optionalHost.append(card);
 }
 $("guide-optional").hidden=!optionalHost.childElementCount;
 const prefsActions=$("prefs-actions"),dataActions=$("data-actions"),sessionActions=$("session-actions"),displayActions=$("display-actions");
 const gBox=$("graphics-settings");
 if(renderer.getQuality&&renderer.setQuality){
   const f=document.createElement("label");f.className="panel control-field";f.textContent="Jakość grafiki";
   const select=document.createElement("select");select.setAttribute("aria-label","Jakość grafiki");for(const [v,t] of [["eco","Eco — mniejsze obciążenie"],["balanced","Zrównoważona"],["high","Wysoka — więcej detali"]]){const opt=document.createElement("option");opt.value=v;opt.textContent=t;select.appendChild(opt)}
   select.value=settings().qualityPrefs;select.addEventListener("change",()=>{updateSettings({qualityPrefs:renderer.setQuality(select.value)||select.value});invalidateScene();toast("Wybrano jakość: "+select.options[select.selectedIndex].textContent);});f.append(select);gBox.append(f);
 }
 if(renderer.setReducedMotion){const f=document.createElement("label");f.className="control-field";f.textContent="Ruch i animacja kamery";
 const select=document.createElement("select");select.setAttribute("aria-label","Ruch i animacja kamery");for(const [v,t] of [["system","Zgodnie z systemem"],["reduce","Ograniczony ruch"],["full","Pełna animacja"]]){const opt=document.createElement("option");opt.value=v;opt.textContent=t;select.appendChild(opt)}
 select.value=settings().motionPrefs===null?"system":settings().motionPrefs?"reduce":"full";select.addEventListener("change",()=>{const motion=select.value==="system"?null:select.value==="reduce";updateSettings({motionPrefs:motion});renderer.setReducedMotion(motion);player.setReducedMotion?.(motion);invalidateScene();});f.append(select);gBox.append(f);
 }
 const inputStatus=player.getInputStatus?.();if(inputStatus){const p=document.createElement("p");p.className="inline-note";p.textContent=inputStatus.gamepadConnected?"Pad podłączony. Do dziennika i zadań możesz używać myszy lub klawiatury.":"Pad: nie wykryto. Obsługa ruchu i interakcji działa po podłączeniu zgodnego kontrolera.";$("control-settings").append(p);}


 soundPanel($("sound-settings"));
 const travelToggle=button(settings().autoAdvance?"Wyłącz pomoc w dojściu":"Włącz pomoc w dojściu",()=>setTravel(!settings().autoAdvance),"secondary",prefsActions);
 function setTravel(enabled){
  updateSettings({autoAdvance:enabled});
  travelToggle.textContent=enabled?"Wyłącz pomoc w dojściu":"Włącz pomoc w dojściu";
  const atlasToggle=$("atlas-fast-travel");if(atlasToggle)atlasToggle.checked=enabled;
  for(const node of document.querySelectorAll(".atlas-travel"))node.hidden=!enabled;
 }
 button("Zobacz budynek",showFacade,"secondary",sessionActions);
 button("Ekran pełny",()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>toast("Tryb pełnego ekranu niedostępny."));else document.exitFullscreen?.();},"secondary",displayActions);
 const controlBox=$("control-settings");
 if(player.getSettings&&player.setSettings){const cfg=player.getSettings();
 const wrap=document.createElement("label");wrap.className="panel control-field";wrap.textContent="Czułość myszy";
 const sensitivity=document.createElement("input");sensitivity.type="range";sensitivity.min="0.25";sensitivity.max="3";sensitivity.step="0.25";sensitivity.value=cfg.sensitivity||1;sensitivity.setAttribute("aria-label","Czułość myszy");const out=document.createElement("output");out.textContent=sensitivity.value+"×";wrap.append(sensitivity,out);controlBox.append(wrap);
 sensitivity.addEventListener("input",()=>{const v=Number(sensitivity.value);player.setSettings({sensitivity:v});out.textContent=v+"×";updateSettings({controlPrefs:{...player.getSettings()}})});
 for(const [key,title] of [["invertY","Odwróć pionową oś myszy"],["sprintToggle","Shift przełącza bieg (zamiast przytrzymywania)"]]){const l=document.createElement("label");l.className="control-field";const box=document.createElement("input");box.type="checkbox";box.checked=!!cfg[key];box.addEventListener("change",()=>{player.setSettings({[key]:box.checked});updateSettings({controlPrefs:{...player.getSettings()}})});l.append(box,document.createTextNode(title));controlBox.append(l)}
 }
 if(sim.exportSave&&sim.importSave){button("Pobierz kopię zapisu",()=>{
 try{const blob=new Blob([sim.exportSave()],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="Jutrzenka-zapis-dzien-"+sim.state.day+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);toast("Kopia Twojego zapisu przygotowana.");}catch{toast("Nie udało się przygotować kopii.");}
 },"secondary",dataActions);
 const file=document.createElement("input");file.type="file";file.accept=".json,application/json";file.hidden=true;dataActions.appendChild(file);
 button("Wczytaj kopię zapisu",()=>file.click(),"secondary",dataActions);
 file.addEventListener("change",async()=>{const f=file.files?.[0];file.value="";if(!f)return;if(f.size>1000000){toast("Plik jest zbyt duży.");return;}
 try{const data=await f.text();if(!window.confirm(sim.persistence==="protected"?"Zastąpić nieczytelny lub nowszy zapis wybraną kopią? Dotychczasowego zapisu nie będzie można odzyskać w grze.":"Wczytać kopię i zastąpić obecny postęp w grze?"))return;const r=sim.importSave(data,{replaceProtected:true});if(r?.ok){setTarget(null);player.reset();savePose();showMenu("settings");updateHUD();toast(r.persisted===false?"Zapis wczytany tylko do tej sesji (pamięć przeglądarki niedostępna).":"Zaimportowano zapis gry.");}else {updateSaveStatus();toast(r?.reason==="conflict"?saveWarnings.conflict:"Ten plik nie jest poprawną kopią zapisu.");}}catch{toast("Nie udało się wczytać kopii.");}
 });
 }
 button("Powrót do ekranu startowego",()=>{leaveGame();},"secondary",sessionActions);
 const rlist=$("room-list");rlist.innerHTML='<header class="atlas-heading"><h3>Atlas miejsc</h3><p>Wyznacz trasę · w grze przytrzymaj G lub Prowadź.</p></header><div class="atlas-query"><label class="atlas-search">Szukaj miejsca<input id="room-filter" type="search" placeholder="np. matematyka" autocomplete="off"></label><label>Piętro<select id="room-floor"><option value="">Wszystkie</option></select></label><label>Rodzaj<select id="room-category"><option value="">Wszystkie</option><option value="learn">Nauka</option><option value="people">Postacie</option><option value="practice">Warsztaty</option><option value="break">Przerwa</option><option value="campus">Kampus</option></select></label></div><label class="atlas-travel-option"><input id="atlas-fast-travel" type="checkbox"> Szybkie przejście do miejsca</label><div class="atlas-summary"><span id="room-count" role="status"></span><button type="button" id="room-clear" class="secondary" hidden>Wyczyść filtry</button></div><div id="room-rows"></div>';
 const atlasToggle=$("atlas-fast-travel");atlasToggle.checked=settings().autoAdvance;atlasToggle.addEventListener("change",()=>setTravel(atlasToggle.checked));
 const search=$("room-filter"),rowsEl=$("room-rows"),floorFilter=$("room-floor"),categoryFilter=$("room-category");
 for(const zone of world.floorZones||[]){
  const option=document.createElement("option");option.value=String(zone.id);option.textContent=floorName(zone.id);floorFilter.append(option);
 }
 const norm=UI.normalize;
 function filterRooms(){
  const text=search.value,floor=floorFilter.value,category=categoryFilter.value;let count=0;
  for(const row of rowsEl.children){const match=UI.matchesRoom(row.dataset,{text,floor,category});row.hidden=!match;if(match)count++;}
  $("room-count").textContent=count?"Widoczne miejsca: "+count+" / "+rowsEl.childElementCount:"Brak pasujących miejsc. Spróbuj innych filtrów.";
  $("room-clear").hidden=!text.trim()&&!floor&&!category;
 }
 search.addEventListener("input",filterRooms);floorFilter.addEventListener("change",filterRooms);categoryFilter.addEventListener("change",filterRooms);
 $("room-clear").addEventListener("click",()=>{search.value="";floorFilter.value="";categoryFilter.value="";filterRooms();search.focus();});
 const objective=sim.state.mode==="school"&&phase()==="lesson"?world.interactables.find(item=>item.kind==="lesson"&&item.subject===c?.subject):null;
 const rooms=(world.interactables||[]).filter(i=>UI.atlasCategory(i.kind)).sort((a,b)=>Number(b.id===objective?.id)-Number(a.id===objective?.id));

 for(const item of rooms){const row=document.createElement("div");row.className="action-row"+(item.kind==="teacher"?" teacher-row":"");const badge=document.createElement("span");badge.className="floor-badge";badge.textContent=floorName(item.floor||0);row.append(badge);row.dataset.floor=String(item.floor||0);row.dataset.category=UI.atlasCategory(item.kind);
 if(item.id===objective?.id){row.classList.add("atlas-objective");const goal=document.createElement("small");goal.className="atlas-objective-label";goal.textContent="Aktualna lekcja";row.append(goal);}
 row.dataset.search=norm([item.label,item.subject,label(item.subject),floorName(item.floor||0),facultyText(item.subject),item.staffName,item.kind==="teacher"?"awatar kadry nauczyciel":null,item.subjects?.map(label).join(" "),item.kind==="director"?"Dyrektor Alfa dyrektor dyrekcja":null,item.activitySlug,item.description].filter(Boolean).join(" "));button(item.label,()=>{setTarget(item);closeModal();toast("Cel: "+item.label);},"secondary",row);
 if(item.kind==="teacher"){const note=document.createElement("small");const pos=player.getInteractionPosition?.(item)||item;const room=(world.rooms||[]).find(r=>Math.abs(pos.x-r.x)<=r.w/2&&Math.abs(pos.z-r.z)<=r.d/2);note.textContent="Awatar • "+(room?.label||"Korytarz")+" • "+(item.subjects||[]).map(label).join(", ");row.append(note);}
 const travel=button(item.npcId?"Podejdź do awatara":"Przejdź do sali",()=>{setTarget(item);const dest=player.getInteractionPosition?.(item)||item;let result=item.npcId&&typeof player.goToInteraction==="function"?player.goToInteraction(item):item.kind==="washroom"&&player.restorePose?player.restorePose({x:dest.x,z:dest.z-.54,yaw:0,pitch:-.13}).restored:item.kind==="toilet"&&player.restorePose?player.restorePose({x:dest.x,z:dest.z,yaw:-.76,pitch:-.32}).restored:item.kind==="playground"&&player.restorePose?player.restorePose({x:dest.x,z:dest.z-1.10,yaw:-Math.PI/2,pitch:-.10}).restored:player.setRoom(dest.x,dest.z,player.camera.yaw);closeModal();toast(result===false?"Nie można przejść w to miejsce. Podejdź do sali.":item.label);},"secondary atlas-travel",row);travel.hidden=!settings().autoAdvance;travel.setAttribute("aria-label","Przejdź do: "+item.label);rowsEl.appendChild(row)}
 filterRooms();
}
return Object.freeze({mount});
}
global.SchoolJournal=Object.freeze({create:createJournal});
})(window);
