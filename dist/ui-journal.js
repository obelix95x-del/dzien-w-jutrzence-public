/* Journal view/controller: injected domain reads and app actions; no game globals are mutated here. */
(function(global){
"use strict";
const UI=global.SchoolUI;
function createJournal({
 document,sim,world,faculty,lessons,player,renderer,subj,label,facultyText,floorName,phase,current,
 isJournalOpen,saveCodec,roomFilter,openMeeting,confirmSaveReplacement,downloadSave,
 settings,updateSettings,setTarget,saveProgress,savePose,updateSaveStatus,saveWarnings,
 toast,chime,readLessonText,soundPanel,showMenu,closeModal,showFacade,leaveGame,
 openHomework,openReview,openDirectLesson,showStudyCatalog,openStudyTopic,updateHUD,invalidateScene
}){
const {$,button}=UI.dom(document),{safe,formatGrade}=UI;
let recoveryUI=null,pendingSaveNotice="",journalGeneration=0;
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
function learningTrailHTML(trail){
 if(!trail?.milestones.length)return "";
 return '<section class="panel learning-trail" aria-labelledby="journal-trail"><h3 id="journal-trail" tabindex="-1">Szlak nauki</h3><div class="subject-progress-grid">'+trail.milestones.map(m=>{
  const target=Math.max(1,Number(m.target)||1),value=Math.max(0,Math.min(Number(m.progress)||0,target));
  return '<article class="subject-progress-card"><strong>'+safe(m.earned?"✓ "+m.title:m.title)+'</strong><p>'+safe(m.description)+'</p><progress max="'+target+'" value="'+value+'" aria-label="'+safe(m.title)+'"></progress><small>'+value+' / '+target+'</small></article>';
 }).join("")+'</div>'+(trail.next?'<p><strong>Co dalej? </strong>'+safe(trail.next.label)+'</p><p class="inline-note">'+safe(trail.next.reason)+'</p>':'')+'<div id="trail-actions" class="action-row"></div></section>';
}
const JOURNAL_SECTIONS=[
 ["today","Dziś"],["study","Nauka"],["atlas","Atlas"],["faculty","Kadra"],["settings","Opcje"]
];
function setupJournalTabs(initial,onActivate){
 const page=$("menu-modal").querySelector(".paper-body"),tabs=new Map();
 const nav=document.createElement("nav");nav.id="journal-tabs";nav.className="lesson-tabs";nav.setAttribute("role","tablist");nav.setAttribute("aria-label","Sekcje dziennika");
 $("journal-navigation").replaceChildren(nav);
 function activate(key,focus=false){
  if(!tabs.has(key))key="today";
  onActivate?.(key);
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
 recoveryUI?.invalidate();recoveryUI=null;const generation=++journalGeneration;
 const stats=sim.getOverview?.(16)||sim.getStats(),s=sim.state,m=$("menu-content"),c=current(),guide=sim.getDayGuide?.();
 const grades=(stats.grades||s.grades||[]);let rows=grades.length?grades.slice(-16).reverse().map(g=>`<li><strong>${safe(label(g.subject))}</strong><span>Ocena ${safe(formatGrade(g.grade??g.value))}</span><small>${safe(g.correct??"")} / ${safe(g.total??"")}</small></li>`).join(""):"<li>Nie ma jeszcze ocen. Ukończ pierwszą lekcję.</li>";
 const trail=sim.getLearningTrail?.(),week=sim.getWeekReport?.();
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
  ${learningTrailHTML(trail)}
  ${dayTimelineHTML()}<p class="journal-caption">Oceny i plan dotyczą wyłącznie fikcyjnej gry.</p>
 </section>
 <section role="tabpanel" class="journal-sheet" id="sheet-study" aria-labelledby="tab-study" tabindex="0">
  <div id="study-launch-actions" class="action-row"></div><h3 id="journal-homework" tabindex="-1">Praca domowa</h3><div id="homework-list" class="homework-list"></div>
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
 const activateTab=setupJournalTabs(initial,key=>{if(key!=="settings")recoveryUI?.invalidate();});updateSaveStatus();
 const teacherShortcuts=$("teacher-shortcuts");if(teacherShortcuts)button("Znajdź chodzącego nauczyciela",()=>{const el=$("room-filter");if(el){activateTab("atlas");$("room-floor").value="";$("room-category").value="teachers";el.value="awatar kadry";el.dispatchEvent(new Event("input",{bubbles:true}));el.scrollIntoView({block:"start"});el.focus({preventScroll:true});}},"primary",teacherShortcuts);
 // The suggested task is advisory. Recheck the live selector before changing screens;
 // a detached or hidden journal button must never reopen an old assignment.
 const live=(node,tab)=>generation===journalGeneration&&node.isConnected&&isJournalOpen()&&!$("sheet-"+tab).hidden;
 const training=button("Trening bez ocen",()=>{if(live(training,"study"))showStudyCatalog("study");},"secondary",$("study-launch-actions"));
 const trailActions=$("trail-actions");
 if(trailActions){
  const next=trail.next;
  const labels={homework:"Wykonaj polecaną powtórkę",review:"Powtórz polecany temat",lesson:"Przećwicz polecany temat"};
  if(next&&Object.hasOwn(labels,next.kind)&&next.subject&&next.lessonId){
   const launch=button(labels[next.kind],()=>{
    if(!live(launch,"today"))return;
    const fresh=sim.getLearningTrail()?.next;
    const stale=()=>{showMenu("today");toast("Polecany temat się zmienił. Sprawdź bieżący szlak nauki.");};
    if(!fresh||["kind","subject","lessonId","homeworkId"].some(k=>fresh[k]!==next[k])){stale();return;}
    if(fresh.kind==="lesson"){openStudyTopic(fresh.subject,fresh.lessonId,"today");return;}
    if(fresh.kind==="review"){openReview(fresh,{returnTab:"today"});return;}
    const task=homeworkForRequest({id:fresh.homeworkId,subject:fresh.subject,lessonId:fresh.lessonId});if(!task){stale();return;}
    openHomework(task,{returnTab:"today"});
   },"primary",trailActions);
  }
  const browse=button("Katalog tematów",()=>{if(live(browse,"today"))showStudyCatalog("today");},"secondary",trailActions);
 }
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
 const hList=$("homework-list"),homework=sim.getHomeworkOverview();
 const summary=document.createElement("section");summary.className="homework-overview-summary";summary.setAttribute("aria-label","Stan pracy domowej");
 summary.innerHTML='<p class="homework-summary-copy" id="homework-overview-counts">Dobrowolne powtórki po lekcjach. Nie wpływają na oceny. Oczekujące (łącznie): '+safe(homework.pendingCount)+' · dostępne: '+safe(homework.playablePendingCount)+' · zakończone: '+safe(homework.completedCount)+'.</p>';hList.replaceChildren(summary);
 // Historical/capacity context belongs after the playable cards, not above
 // their first action. Keep blocking/empty-state notices with the counts.
 const homeworkDetails=document.createElement("section");homeworkDetails.className="homework-overview-summary";homeworkDetails.setAttribute("aria-label","Archiwum i kolejne powtórki");
 const detailsHost=homework.pending.length?homeworkDetails:summary;
 function homeworkNote(text,host=summary){const p=document.createElement("p");p.className="homework-summary-copy";p.textContent=text;host.append(p);}
 if(!homework.catalogAvailable){homeworkNote("Materiały do pracy domowej są teraz niedostępne."+(homework.pendingCount?" Oczekujące zadania pozostają w historii; nie można ich otworzyć.":""));}
 else if(homework.retiredPendingCount){homeworkNote("Zadania archiwalne: "+homework.retiredPendingCount+". Brak ich tematów w tej wersji. Są w historii i nie blokują dostępnych powtórek.",detailsHost);}
 if(homework.playablePendingCount>homework.pending.length)homeworkNote("Wyświetlam najstarsze "+homework.pending.length+" dostępnych powtórek. Kolejne po ukończeniu poprzednich.",detailsHost);
 if(homework.catalogAvailable&&!homework.pendingCount)homeworkNote("Nowa praca domowa pojawi się po lekcji z planu.");
 else if(homework.catalogAvailable&&!homework.playablePendingCount)homeworkNote("Nie ma teraz dostępnych powtórek.");
 // A journal button is a request to open current material, not permission to
 // replay an outdated assignment. Point lookup preserves the full task/day
 // while the bounded live projection verifies catalogue availability.
 function homeworkForRequest(request){
  const task=sim.getHomeworkTask(request.id);
  if(!task||task.done||task.subject!==request.subject||task.lessonId!==request.lessonId||
   (request.day!==undefined&&task.day!==request.day)||(request.period!==undefined&&task.period!==request.period))return null;
  if(!sim.getHomeworkOverview().pending.some(row=>row.id===task.id&&row.subject===task.subject&&row.lessonId===task.lessonId))return null;
  const subject=subj(task.subject);return subject?.lessons.some(lesson=>lesson.id===task.lessonId)?task:null;
 }
 for(const task of homework.pending){
  const sub=subj(task.subject),lesson=sub?.lessons.find(l=>l.id===task.lessonId);if(!lesson)continue;
  const card=document.createElement("section");card.className="homework-card panel";card.dataset.homeworkId=task.id;card.dataset.homeworkState="pending";
  const title=document.createElement("strong");title.textContent=label(task.subject)+" · "+lesson.title;
  const detail=document.createElement("p");detail.textContent="Dzień "+task.day+" — krótka powtórka";card.append(title,detail);
  const launch=button("Odrób pracę domową",()=>{
   if(!launch.isConnected||!isJournalOpen()||$("sheet-study").hidden)return;
   const fresh=homeworkForRequest(task);
   if(!fresh){showMenu("study");toast("Zadanie się zmieniło. Sprawdź bieżący dziennik.");return;}
   openHomework(fresh,{returnTab:"study"});
  },"secondary",card);hList.append(card);
 }
 if(homeworkDetails.hasChildNodes())hList.append(homeworkDetails);
 for(const task of homework.recentCompleted){
  const card=document.createElement("div");card.className="homework-card done";card.dataset.homeworkId=task.id;card.dataset.homeworkState="done";
  const tag=document.createElement("strong");tag.textContent="✓ "+label(task.subject);
  const p=document.createElement("p");p.textContent="Ukończono: "+task.correct+"/"+task.total+" odpowiedzi";card.append(tag,p);hList.append(card);
 }
 const reviewHost=$("review-list"),review=sim.getReviewList?.(6)||[];
 const info=document.createElement("p");info.className="inline-note";info.textContent="Tematy dobrane na podstawie Twoich wyników w grze. Powtórki nie zmieniają ocen ani nie przyznają XP.";reviewHost.append(info);
 if(!review.length){const p=document.createElement("p");p.textContent="Na razie nie ma tematów do poprawy. Wróć po kolejnej lekcji.";reviewHost.append(p);}
 for(const r of review){const sub=subj(r.subject),lesson=sub?.lessons.find(l=>l.id===r.lessonId);if(!lesson)continue;const card=document.createElement("article");card.className="homework-card panel";const title=document.createElement("strong");title.textContent=sub.label+" · "+lesson.title;const detail=document.createElement("p");detail.textContent="Ostatni wynik: "+r.correct+" / "+r.total;card.append(title,detail);button("Powtórz temat",()=>openReview(r),"secondary",card);reviewHost.append(card);}
 // Timeline commands belong to the currently visible Today sheet and the
 // exact displayed slot. A detached/outdated command must not skip a class,
 // toggle a changed mode, or reset the camera when startDay is a no-op.
 const timeline=Object.freeze({day:s.day,period:s.period,phase:s.phase,mode:s.mode});
 function timelineButton(text,handler,classes="secondary"){
  const launch=button(text,()=>{
   if(generation!==journalGeneration||!launch.isConnected||!m.isConnected||!m.contains(launch)||!isJournalOpen()||$("sheet-today").hidden)return;
   const now=sim.state;
   if(now.day!==timeline.day||now.period!==timeline.period||now.phase!==timeline.phase||now.mode!==timeline.mode){showMenu("today");toast("Plan się zmienił. Sprawdź bieżący dziennik.");return;}
   handler(now);
  },classes,actions);return launch;
 }
 if(s.mode==="school"){
 if(phase()==="break")timelineButton("Zakończ przerwę",before=>{
  sim.nextPeriod();const after=sim.state;
  if(after.day!==before.day||after.period!==before.period+1||after.phase!=="lesson"||after.mode!==before.mode){showMenu("today");toast("Nie można teraz zakończyć przerwy.");return;}
  setTarget(null);closeModal();chime("bell");toast("Dzwonek! Czas na następną lekcję.");if(settings().voiceAnnouncements)readLessonText("Dzwonek. Czas na następną lekcję: "+label(current()?.subject)+".");
 },"primary");
 else if(phase()==="done")timelineButton("Rozpocznij następny dzień",before=>{
  sim.startDay();const after=sim.state;
  if(after.day!==before.day+1||after.period!==0||after.phase!=="lesson"||after.mode!==before.mode){showMenu("today");toast("Nie można teraz rozpocząć kolejnego dnia.");return;}
  player.reset();setTarget(null);saveProgress();closeModal();chime("bell");toast("Nowy dzień szkolny.");if(settings().voiceAnnouncements)readLessonText("Dzień dobry. Rozpoczynamy nowy dzień szkolny.");
 },"primary");
 else {
   const destination=world.interactables.find(item=>item.kind==="lesson"&&item.subject===c?.subject);
   if(destination&&planned)button("Otwórz lekcję bez chodzenia",()=>openDirectLesson(planned),"primary",actions);
   if(destination)button("Wyznacz trasę do sali",()=>{
    setTarget(destination);closeModal();toast("Cel: "+destination.label+". Przytrzymaj G lub Prowadź, by iść do sali.");
   },planned?"secondary":"primary",actions);
  }
 timelineButton("Swobodna eksploracja",()=>{sim.setMode("free");if(sim.state.mode!=="free"){showMenu("today");return;}closeModal();toast("Tryb swobodny.");});
 }else {
  button("Otwórz atlas miejsc",()=>activateTab("atlas",true),"primary",actions);
  timelineButton("Wróć do planu szkolnego",()=>{sim.setMode("school");if(sim.state.mode!=="school"){showMenu("today");return;}closeModal();});
 }
 const optionalHost=$("guide-options");
 for(const action of guide?.optional||[]){
  const card=document.createElement("article");card.className="guide-card";
  const title=document.createElement("strong"),reason=document.createElement("p");title.textContent=action.label;reason.textContent=action.reason||"";
  card.append(title,reason);
  const stale=()=>{showMenu("today");toast("Propozycja się zmieniła. Sprawdź bieżący dziennik.");};
  if(action.kind==="homework"){
   card.dataset.homeworkId=action.id;
   const launch=button("Odrób pracę domową",()=>{
    if(!launch.isConnected||!isJournalOpen()||$("sheet-today").hidden)return;
    const fresh=sim.getDayGuide();
    if(fresh.day!==guide.day||fresh.period!==guide.period||fresh.mode!==guide.mode||fresh.phase!==guide.phase||
     !fresh.optional.some(option=>option.kind==="homework"&&option.id===action.id&&option.subject===action.subject&&option.lessonId===action.lessonId)){stale();return;}
    const full=homeworkForRequest(action);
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
   const select=document.createElement("select");select.setAttribute("aria-label","Jakość grafiki");for(const [v,t] of [["eco","Eco"],["balanced","Balans"],["high","Wysoka"]]){const opt=document.createElement("option");opt.value=v;opt.textContent=t;select.appendChild(opt)}
   select.value=settings().qualityPrefs;select.addEventListener("change",()=>{updateSettings({qualityPrefs:renderer.setQuality(select.value)||select.value});invalidateScene();toast("Wybrano jakość: "+select.options[select.selectedIndex].textContent);});f.append(select);gBox.append(f);
 }
 if(renderer.setReducedMotion){const f=document.createElement("label");f.className="control-field";f.textContent="Ruch i animacja kamery";
 const select=document.createElement("select");select.setAttribute("aria-label","Ruch i animacja kamery");for(const [v,t] of [["system","Systemowy"],["reduce","Ograniczony"],["full","Pełny"]]){const opt=document.createElement("option");opt.value=v;opt.textContent=t;select.appendChild(opt)}
 select.value=settings().motionPrefs===null?"system":settings().motionPrefs?"reduce":"full";select.addEventListener("change",()=>{const motion=select.value==="system"?null:select.value==="reduce";updateSettings({motionPrefs:motion});renderer.setReducedMotion(motion);player.setReducedMotion?.(motion);invalidateScene();});
 const hint=document.createElement("span");hint.id="graphics-motion-system-help";hint.hidden=true;hint.textContent="Systemowy: zgodnie z preferencją ograniczonego ruchu ustawioną w systemie.";select.setAttribute("aria-describedby",hint.id);select.title=hint.textContent;f.append(select,hint);gBox.append(f);
 }
 const inputStatus=player.getInputStatus?.();if(inputStatus){const p=document.createElement("p");p.className="inline-note";p.textContent=inputStatus.gamepadConnected?"Pad podłączony. Do dziennika i zadań możesz używać myszy lub klawiatury.":"Pad: nie wykryto. Obsługa ruchu i interakcji działa po podłączeniu zgodnego kontrolera.";$("control-settings").append(p);}


 soundPanel($("sound-settings"));
 const travelLabel=enabled=>enabled?"Wyłącz szybkie przejście w atlasie":"Włącz szybkie przejście w atlasie";
 const travelToggle=button(travelLabel(settings().autoAdvance),()=>setTravel(!settings().autoAdvance),"secondary",prefsActions);
 travelToggle.id="settings-fast-travel";travelToggle.setAttribute("aria-describedby","settings-fast-travel-help");
 const travelHelp=document.createElement("p");travelHelp.id="settings-fast-travel-help";travelHelp.textContent="Pokazuje dodatkowe przyciski przejścia w atlasie."+(world.stair?" Na inne piętro przechodzisz pieszo.":"")+" Zwykłe prowadzenie (G / Prowadź) działa niezależnie.";prefsActions.insertAdjacentElement("afterend",travelHelp);
 function setTravel(enabled){
  updateSettings({autoAdvance:enabled});
  travelToggle.textContent=travelLabel(enabled);
  const atlasToggle=$("atlas-fast-travel");if(atlasToggle)atlasToggle.checked=enabled;
  for(const node of document.querySelectorAll(".atlas-travel"))node.hidden=!enabled;
 }
 button("Wspólny spacer · beta",openMeeting,"secondary",sessionActions);
 button("Zobacz budynek",showFacade,"secondary",sessionActions);
 button("Ekran pełny",()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>toast("Tryb pełnego ekranu niedostępny."));else document.exitFullscreen?.();},"secondary",displayActions);
 const controlBox=$("control-settings");
 if(player.getSettings&&player.setSettings){const cfg=player.getSettings();
 const wrap=document.createElement("label");wrap.className="panel control-field";wrap.textContent="Czułość myszy";
 const sensitivity=document.createElement("input");sensitivity.type="range";sensitivity.min="0.25";sensitivity.max="3";sensitivity.step="0.25";sensitivity.value=cfg.sensitivity||1;sensitivity.setAttribute("aria-label","Czułość myszy");const out=document.createElement("output");out.textContent=sensitivity.value+"×";wrap.append(sensitivity,out);controlBox.append(wrap);
 sensitivity.addEventListener("input",()=>{const v=Number(sensitivity.value);player.setSettings({sensitivity:v});out.textContent=v+"×";updateSettings({controlPrefs:{...player.getSettings()}})});
 for(const [key,title] of [["invertY","Odwróć pionową oś myszy"],["sprintToggle","Shift przełącza bieg (zamiast przytrzymywania)"]]){const l=document.createElement("label");l.className="control-field";const box=document.createElement("input");box.type="checkbox";box.checked=!!cfg[key];box.addEventListener("change",()=>{player.setSettings({[key]:box.checked});updateSettings({controlPrefs:{...player.getSettings()}})});l.append(box,document.createTextNode(title));controlBox.append(l)}
 }
 if(sim.exportSave&&sim.importSave){
  recoveryUI=SchoolSaveUI.mount({document,ui:UI,host:dataActions,sim,codec:saveCodec,
   isActive:()=>isJournalOpen()&&!$("sheet-settings").hidden,confirm:confirmSaveReplacement,download:downloadSave,
   updateSaveStatus,initialStatus:pendingSaveNotice,onImported(result,message){
    pendingSaveNotice=message;setTarget(null);player.reset();savePose();showMenu("settings");updateHUD();toast(message);
   }
  });pendingSaveNotice="";
 }
 button("Powrót do ekranu startowego",()=>{leaveGame();},"secondary",sessionActions);
 const rlist=$("room-list");rlist.innerHTML='<header class="atlas-heading"><h3>Atlas miejsc</h3><p id="atlas-fast-travel-help">Nazwa miejsca wyznacza trasę. Przytrzymaj G lub Prowadź. Tylko dodatkowy przycisk przejścia przenosi postać'+(world.stair?" na tym samym piętrze. Schody pokonujesz pieszo.":".")+'</p></header><div class="atlas-query"><label class="atlas-search">Szukaj miejsca<input id="room-filter" type="search" placeholder="np. matematyka, rzuty karne" autocomplete="off"></label><label>Piętro<select id="room-floor"><option value="">Wszystkie</option></select></label><label>Rodzaj<select id="room-category"><option value="">Wszystkie</option><option value="learn">Nauka</option><option value="people">Postacie</option><option value="teachers">Tylko nauczyciele</option><option value="lessons">Tylko sale lekcyjne</option><option value="practice">Warsztaty</option><option value="break">Przerwa</option><option value="campus">Kampus</option></select></label></div><label class="atlas-travel-option"><input id="atlas-fast-travel" type="checkbox" aria-describedby="atlas-fast-travel-help"> Pokaż przyciski szybkiego przejścia</label><div class="atlas-summary"><span id="room-count" role="status"></span><button type="button" id="room-clear" class="secondary" hidden>Wyczyść filtry</button></div><div id="room-rows"></div>';
 const atlasToggle=$("atlas-fast-travel");atlasToggle.checked=settings().autoAdvance;atlasToggle.addEventListener("change",()=>setTravel(atlasToggle.checked));
 const search=$("room-filter"),rowsEl=$("room-rows"),floorFilter=$("room-floor"),categoryFilter=$("room-category");
 const objective=sim.state.mode==="school"&&phase()==="lesson"?world.interactables.find(item=>item.kind==="lesson"&&item.subject===c?.subject):null;
 const rooms=(world.interactables||[]).filter(i=>UI.atlasCategory(i.kind)).sort((a,b)=>Number(b.id===objective?.id)-Number(a.id===objective?.id));
 const position=item=>player.getInteractionPosition?.(item)||item;
 const atlasRows=rooms.map(item=>({item,dest:position(item)})),destinationFloors=new Set(atlasRows.map(({item,dest})=>dest.floor??item.floor??0));
 for(const zone of world.floorZones||[]){
  if(!destinationFloors.has(zone.id))continue;
  const option=document.createElement("option");option.value=String(zone.id);option.textContent=floorName(zone.id);floorFilter.append(option);
 }
 const norm=UI.normalize;
 function filterRooms(){
  const text=search.value,floor=floorFilter.value,category=categoryFilter.value;let count=0;
  for(const row of rowsEl.children){
   const data=row.dataset;
   // The atlas uses live destinations; the team's directory adds aliases, multi-token
   // searches and overlapping activity roles (a gym is both practice and a break).
   const teamCategory={teachers:"teachers",lessons:"lessons",break:"breaks",campus:"places"}[category];
   const categoryOK=!category||data.category===category||!!teamCategory&&roomFilter.match(data,{category:teamCategory});
   const match=categoryOK&&roomFilter.match(data,{query:text,floor:floor||"all"});row.hidden=!match;if(match)count++;
  }
  $("room-count").textContent=count?"Widoczne miejsca: "+count+" / "+rowsEl.childElementCount:"Brak pasujących miejsc. Spróbuj innych filtrów.";
  $("room-clear").hidden=!text.trim()&&!floor&&!category;
 }
 search.addEventListener("input",filterRooms);floorFilter.addEventListener("change",filterRooms);categoryFilter.addEventListener("change",filterRooms);
 $("room-clear").addEventListener("click",()=>{search.value="";floorFilter.value="";categoryFilter.value="";filterRooms();search.focus();});
 function walkOnly(item,destination){
  if(!world.stair)return false;
  const here=player.getFloor?.(),there=destination.floor;
  return item.kind==="stairs"||here===2||there===2||!Number.isInteger(here)||!Number.isInteger(there)||here!==there;
 }
 for(const {item,dest} of atlasRows){
  const row=document.createElement("div");row.className="action-row"+(item.kind==="teacher"?" teacher-row":"");
  const floor=dest.floor??item.floor??0,badge=document.createElement("span");badge.className="floor-badge";badge.textContent=floorName(floor);row.append(badge);row.dataset.floor=String(floor);row.dataset.kind=item.kind;row.dataset.category=UI.atlasCategory(item.kind);
  if(item.id===objective?.id){row.classList.add("atlas-objective");const goal=document.createElement("small");goal.className="atlas-objective-label";goal.textContent="Aktualna lekcja";row.append(goal);}
  row.dataset.search=norm([item.label,item.subject,label(item.subject),floorName(floor),facultyText(item.subject),item.staffName,item.kind==="teacher"?"awatar kadry nauczyciel":null,item.subjects?.map(label).join(", "),item.kind==="director"?"Dyrektor Alfa dyrektor dyrekcja":null,item.activitySlug,item.description].filter(Boolean).join(" "));
  const live=control=>generation===journalGeneration&&control.isConnected&&m.isConnected&&m.contains(control)&&isJournalOpen()&&!$("sheet-atlas").hidden;
  const route=button(item.label,()=>{if(!live(route))return;setTarget(item);closeModal();toast("Cel: "+item.label);},"secondary",row);
  if(item.kind==="teacher"){const note=document.createElement("small");const room=(world.rooms||[]).find(r=>Math.abs(dest.x-r.x)<=r.w/2&&Math.abs(dest.z-r.z)<=r.d/2);note.textContent="Awatar • "+(room?.label||"Korytarz")+" • "+(item.subjects||[]).map(label).join(", ");row.append(note);}
  const initiallyWalkOnly=walkOnly(item,dest);
  const travel=button(initiallyWalkOnly?"Wyznacz trasę pieszo":item.npcId?"Podejdź do awatara":"Przejdź do sali",()=>{
   if(!live(travel))return;
   setTarget(item);const fresh=position(item);
   // Recheck the live floor before a transfer. A button presented as route-only
   // must never become a surprise teleport if the moving destination changes.
   if(initiallyWalkOnly||walkOnly(item,fresh)){closeModal();toast("Idź po schodach lub przytrzymaj G / Prowadź, aby dojść do celu.");return;}
   const result=item.npcId&&typeof player.goToInteraction==="function"?player.goToInteraction(item):item.kind==="washroom"&&player.restorePose?player.restorePose({x:fresh.x,z:fresh.z-.54,yaw:0,pitch:-.13}).restored:item.kind==="toilet"&&player.restorePose?player.restorePose({x:fresh.x,z:fresh.z,yaw:-.76,pitch:-.32}).restored:item.kind==="playground"&&player.restorePose?player.restorePose({x:fresh.x,z:fresh.z-1.10,yaw:-Math.PI/2,pitch:-.10}).restored:player.setRoom(fresh.x,fresh.z,player.camera.yaw);
   closeModal();toast(result===false?"Nie można przejść w to miejsce. Podejdź do sali.":item.label);
  },"secondary atlas-travel",row);
  travel.hidden=!settings().autoAdvance;travel.setAttribute("aria-label",(initiallyWalkOnly?"Wyznacz trasę pieszo: ":"Przejdź do: ")+item.label);rowsEl.appendChild(row);
 }
 filterRooms();
}
return Object.freeze({mount});
}
global.SchoolJournal=Object.freeze({create:createJournal});
})(window);
