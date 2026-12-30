(function(){
"use strict";
const $=id=>document.getElementById(id);
const world=window.SchoolWorld, lessons=window.SchoolLessons, faculty=window.SchoolFaculty;
if(!world||!lessons||!window.SchoolRenderer||!window.SchoolPlayer||!window.SchoolSim){
 const e=$("start-screen")||document.body; const p=document.createElement("p");p.textContent="Nie udało się załadować wszystkich modułów gry. Odśwież stronę.";e.appendChild(p);return;
}
const canvas=$("game"), sim=window.SchoolSim.create();
const subj=id=>lessons.getSubject?lessons.getSubject(id):lessons.subjects.find(x=>x.id===id);
const label=id=>subj(id)?.label||id||"Przerwa";
const safe=(x)=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const facultyText=id=>(faculty?.forSubject(id)||[]).map(t=>t.name).join(" · ");
function teacherAttribution(id,teacherKey){
 const names=facultyText(id),selected=teacherKey&&world.interactables.find(i=>i.kind==="teacher"&&i.id===teacherKey);
 return '<div class="teacher-attribution"><span class="faculty-role">Kadra przedmiotu • w fikcyjnej grze</span><strong>'+safe(names||"Nie ustalono w fikcyjnej grze")+'</strong>'+(selected?'<span class="teacher-symbolic-label">Wybrany symboliczny awatar: '+safe(selected.staffName)+'</span>':'')+'<small>Materiały i postacie w grze są fikcyjne. Nie oznacza to potwierdzenia obsady klasy VIII.</small></div>';
}
function facultyDirectory(){
 if(!faculty)return "";
 const roles=lessons.subjects.map(s=>'<article class="faculty-card"><strong>'+safe(s.label)+'</strong><span class="faculty-role">'+safe(facultyText(s.id)||"Brak potwierdzonego przypisania")+'</span></article>').join("");
 const people=faculty.staff.map(p=>'<article class="faculty-card"><strong>'+safe(p.name)+'</strong><span class="faculty-role">'+safe(p.role)+'</span></article>').join("");
 return '<section class="faculty-section" aria-label="Kadra szkoły"><h3 id="journal-faculty" tabindex="-1">Kadra i przedmioty</h3><div id="teacher-shortcuts" class="action-row"></div><p class="source-note">Fikcyjna kadra i przedmioty w grze. Wszystkie osoby, harmonogramy, wygląd i zachowania są wymyślone.</p><div class="faculty-grid">'+roles+'</div><details><summary>Fikcyjne grono pedagogiczne ('+faculty.staff.length+')</summary><div class="faculty-grid">'+people+'</div></details></section>';
}
const button=(txt,fn,classes="secondary",parent)=>{const b=document.createElement("button");b.type="button";b.className=classes;b.textContent=txt;b.addEventListener("click",fn);if(parent)parent.appendChild(b);return b;};
let running=false,modal=null,activeLesson=null,quest=null,toastTimer,rendered=false,last=performance.now(),lastHUD=0,selectedTarget=null,gymWorkshop=null;
let animationFrame=null,modalOpener=null;
let floorTimer, classroomSession=null, classroomTimer=null;
let muted=false,soundVolume=.75,ambientSound=true,voiceAnnouncements=false,classroomRate=9,autoAdvance=false,controlPrefs={},qualityPrefs="balanced",motionPrefs=null,poseCache=null,poseSnapshot=null,poseProtected=false,lastPoseSave=0;
try {const s=JSON.parse(localStorage.getItem("jutrzenkaOptions")||"{}");muted=!!s.muted;ambientSound=s.ambientSound!==false;voiceAnnouncements=s.voiceAnnouncements===true;classroomRate=[1,3,9].includes(s.classroomRate)?s.classroomRate:9;soundVolume=Number.isFinite(s.soundVolume)?Math.max(0,Math.min(1,s.soundVolume)):.75;autoAdvance=!!s.autoAdvance;controlPrefs=typeof s.controls==="object"&&s.controls?s.controls:{};qualityPrefs=["eco","balanced","high"].includes(s.quality)?s.quality:"balanced";motionPrefs=typeof s.reducedMotion==="boolean"?s.reducedMotion:null;}catch{}
try{
 poseSnapshot=localStorage.getItem("jutrzenkaPose");
 if(poseSnapshot!==null){
  const stored=JSON.parse(poseSnapshot);
  if(stored&&Number.isFinite(stored.x)&&Number.isFinite(stored.z))poseCache=stored;
  else poseProtected=true;
 }
}catch{poseProtected=true;}
function prefs(){try{localStorage.setItem("jutrzenkaOptions",JSON.stringify({muted,soundVolume,ambientSound,voiceAnnouncements,classroomRate,autoAdvance,controls:controlPrefs,quality:qualityPrefs,reducedMotion:motionPrefs}));}catch{}}
const sound=window.SchoolAudio?.create?.();
sound?.setMuted(muted);sound?.setVolume(soundVolume);
function activateSound(){return sound&&!muted?Promise.resolve(sound.unlock()).catch(()=>false):Promise.resolve(false);}
document.addEventListener("pointerdown",activateSound,{capture:true,passive:true});
document.addEventListener("keydown",ev=>{if(!ev.repeat)activateSound();},{capture:true});
function chime(type){if(!muted&&sound){if(!sound.play(type))activateSound().then(ready=>{if(ready&&!muted)sound.play(type);});}}
let footDistance=0,previousPosition=null;
function stepSound(){if(!muted)sound?.play(floorID()===0&&player.camera.z<0?"stepOutdoor":"stepIndoor");}
function soundPanel(host){
 if(!host)return;host.className="sound-settings panel";
 const title=document.createElement("h3");title.textContent="Dźwięk gry";host.append(title);
 const status=document.createElement("p");status.className="audio-status";status.setAttribute("role","status");host.append(status);
 function refresh(){const r=sound?.getStatus?.();status.textContent=!r?.available?"Dźwięk nie jest dostępny w tej przeglądarce.":muted?"Dźwięk wyciszony.":soundVolume===0?"Głośność wynosi 0%.":r.state==="running"?"Dźwięk aktywny. Jeżeli nadal nic nie słyszysz, sprawdź głośność systemu i kartę przeglądarki.":"Kliknij test, aby uruchomić dźwięk w przeglądarce.";}
 const wrap=document.createElement("label");wrap.className="sound-control";wrap.textContent="Głośność efektów";
 const range=document.createElement("input");range.type="range";range.min="0";range.max="100";range.step="5";range.value=Math.round(soundVolume*100);range.setAttribute("aria-label","Głośność efektów");
 const out=document.createElement("output");out.textContent=range.value+"%";wrap.append(range,out);host.append(wrap);
 range.addEventListener("input",()=>{soundVolume=Number(range.value)/100;sound?.setVolume(soundVolume);out.textContent=range.value+"%";prefs();refresh();});
 const actions=document.createElement("div");actions.className="action-row";host.append(actions);
 const mute=button(muted?"Włącz dźwięk":"Wycisz dźwięk",()=>{muted=!muted;sound?.setMuted(muted);if(muted)stopReading();prefs();mute.textContent=muted?"Włącz dźwięk":"Wycisz dźwięk";if(!muted)activateSound();refresh();},"secondary",actions);
 button("Przetestuj dźwięk",async()=>{if(!sound){refresh();return;}muted=false;if(soundVolume===0){soundVolume=.75;range.value=75;out.textContent="75%";sound.setVolume(soundVolume);}sound.setMuted(false);mute.textContent="Wycisz dźwięk";prefs();try{await sound.unlock();sound.play("test");refresh();}catch{refresh();}},"primary",actions);
 const ambientLabel=document.createElement("label");ambientLabel.className="control-field";const ambientToggle=document.createElement("input");ambientToggle.type="checkbox";ambientToggle.checked=ambientSound;ambientToggle.addEventListener("change",()=>{ambientSound=ambientToggle.checked;prefs();});ambientLabel.append(ambientToggle,document.createTextNode("Subtelne odgłosy otoczenia"));host.append(ambientLabel);
 const voiceLabel=document.createElement("label");voiceLabel.className="control-field";const voiceToggle=document.createElement("input");voiceToggle.type="checkbox";voiceToggle.checked=voiceAnnouncements;voiceToggle.addEventListener("change",()=>{voiceAnnouncements=voiceToggle.checked;if(!voiceAnnouncements)stopReading();prefs();});voiceLabel.append(voiceToggle,document.createTextNode("Czytaj komunikaty szkolne (głos syntetyczny, jeśli dostępny)"));host.append(voiceLabel);
 refresh();
}
let nextAmbientAt=0;
function ambientTick(now){
 if(!running||modal||document.hidden||muted||!ambientSound||soundVolume===0){nextAmbientAt=now+3500;return;}
 if(now<nextAmbientAt)return;
 const room=currentRoom(),p=player.camera;const outdoors=!room&&floorID()===0&&p.z<0;const kind=outdoors?"ambienceOutdoor":!room||/korytarz|hol|przejście|schody/i.test(room.label)?"ambienceHall":"ambienceClass";
 sound?.play(kind);nextAmbientAt=now+5500+Math.random()*5500;
}
function updateSteps(){const p=player.camera;if(previousPosition&&canInput()){const d=Math.hypot(previousPosition.x-p.x,previousPosition.z-p.z);if(d<.6){footDistance+=d;if(footDistance>.82){footDistance=0;stepSound()}}else footDistance=0;}else footDistance=0;previousPosition={x:p.x,z:p.z};}
function toast(text){const el=$("toast");el.textContent=text;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3200);}
let renderer;
try {renderer=SchoolRenderer.create(canvas,world);}catch(error){console.error(error);toast("Nie udało się uruchomić grafiki 3D.");return;}
const canInput=()=>running&&!modal;
const player=SchoolPlayer.create(canvas,world,{onInteract:interact,onMap:()=>showMenu("atlas"),onPause:()=>{if(!running)return;if(modal)closeModal();else showMenu();},onToast:toast,canInput});
player.setSettings?.(controlPrefs);
renderer.setQuality?.(qualityPrefs);
renderer.setReducedMotion?.(motionPrefs);
player.setReducedMotion?.(motionPrefs);
if(sim.persistence==="saved"&&poseCache)player.restorePose?.(poseCache);
const SAVE_WARNINGS = Object.freeze({
 protected: "Istniejący zapis jest nieczytelny lub pochodzi z nowszej wersji. Nie nadpiszemy go. Możesz grać bez zapisu.",
 conflict: "W innej karcie zmienił się zapis. Pobierz kopię tej sesji w ustawieniach dziennika, a następnie odśwież stronę.",
 unavailable: "Pamięć przeglądarki jest niedostępna. Możesz grać w tej sesji i pobrać jej kopię w ustawieniach dziennika."
});
function updateSaveStatus(){
 const warning=SAVE_WARNINGS[sim.persistence]||"";
 for(const id of ["start-save-status","journal-save-status","lesson-save-status","hud-save-status"]){
  const node=$(id);if(!node)continue;
  const text=id==="hud-save-status"&&warning?"Bez zapisu · sprawdź dziennik":warning;
  if(node.textContent!==text)node.textContent=text;
  if(node.hidden!==!warning)node.hidden=!warning;
 }
}
function savePose(){
 if(!running||poseProtected||sim.persistence!=="saved"||!player.getPose)return;
 try{
  // Don't roll the camera back after a different tab has moved it.
  if(localStorage.getItem("jutrzenkaPose")!==poseSnapshot)return;
  const next=JSON.stringify(player.getPose());
  if(next!==poseSnapshot){
   localStorage.setItem("jutrzenkaPose",next);
   if(localStorage.getItem("jutrzenkaPose")===next)poseSnapshot=next;
   else poseProtected=true;
  }
 }catch{/* Session progress still works without a durable camera pose. */}
}
function saveProgress(){if(!running)return;if(sim.save())savePose();updateSaveStatus();}

function phase(){return sim.state.phase;}
function current(){return sim.current();}
function formatGrade(x){return typeof x==="number"?String(x):String(x??"—");}
function currentRoom(){const p=player.camera;return (world.rooms||[]).find(r=>Math.abs(p.x-r.x)<=r.w/2&&Math.abs(p.z-r.z)<=r.d/2);}
function floorID(){const p=player.camera;return (world.floorZones||[]).find(f=>p.x>=f.minX&&p.x<=f.maxX&&p.z>=f.minZ&&p.z<=f.maxZ)?.id??0;}
function floorName(id=floorID()){return (world.floorZones||[]).find(f=>f.id===id)?.label||(id===1?"Piętro 1":"Parter");}
function locationText(){const p=player.camera,play=world.interactables.find(i=>i.kind==="playground");if(play&&floorID()===0&&Math.hypot(p.x-play.x,p.z-play.z)<=play.radius+1.5)return "Plac zabaw";const r=currentRoom();if(r)return r.label;return floorID()===0&&p.z<0?"Dziedziniec":"Korytarz";}
function showScreen(){
 $("start-screen").hidden=running;
 canvas.inert=!running||!!modal; $("hud").inert=!!modal;
 updateSaveStatus();
 $("hud").hidden=!running;
 const isTouch=matchMedia("(pointer:coarse)").matches||navigator.maxTouchPoints>0;
 $("touch-pad").hidden=!(running&&!modal&&isTouch);
 if(!running){$("interact-hint").hidden=true;const st=sim.getStats();$("continue-btn").hidden=!(st.completedCount||st.xp||sim.state.day>1||sim.state.period>0||sim.persistence==="saved");$("start-btn").hidden=!$("continue-btn").hidden;
 const c=current(),s=sim.state,isSaved=!$("continue-btn").hidden;
 $("brief-eyebrow").textContent=(isSaved?"KONTYNUACJA":"TWÓJ PLAN DNIA")+" / DZIEŃ "+s.day;
 $("brief-title").textContent=s.mode==="free"?"Swobodne zwiedzanie":phase()==="done"?"Dzień zakończony":phase()==="break"?"Przerwa":(c?.time?c.time+" · ":"")+label(c?.subject);}
}
function updateHUD(){
 if(!running)return;
 updateSaveStatus();
 const s=sim.state,c=current();
 renderer.setDaylight?.(s.mode==="free"?"10:30":c?.time||"12:35");
 player.setTeachingSubject?.(s.mode==="school"&&phase()==="lesson"?c?.subject||null:null);
 $("day-label").textContent="Dzień "+s.day;
 $("floor-label").textContent=floorName();
 $("time-label").textContent=s.mode==="free"?"Swobodna gra":(c?.time||"Koniec lekcji");
 $("xp-label").textContent=(s.xp??0)+" XP";
 $("location-label").textContent=locationText();
 if(modal){$("interact-hint").hidden=true;return;}
 let goal=s.mode==="free"?"Odkrywaj szkołę i wybieraj lekcje":phase()==="break"?(c?.breakTitle||"Przerwa")+(c?.durationMinutes?" • "+c.durationMinutes+" min":"")+" — odpocznij lub przejdź dalej":phase()==="done"?"Dzień zakończony — zobacz dziennik":c?"Następna lekcja: "+label(c.subject):"Lekcje zakończone";
 const target=selectedTarget||(s.mode==="school"&&phase()==="lesson"&&c?world.interactables.find(i=>i.kind==="lesson"&&i.subject===c.subject):null);
 player.setNavigationTarget?.(target);
 if(target){
 if(player.getNear()?.id!==target.id){const route=modal?null:player.getRoute?.(target);
 const next=route?.next;goal=selectedTarget?"Cel: "+target.label:goal;
 if(route?.needsStairs){goal+=" • "+(route.via?.label||"Schody");if(player.getNear()?.id===route.via?.id){goal="E · "+route.via.label;}}
 if(next&&Number.isFinite(route.distance)){const dir=Math.atan2(next.x-player.camera.x,next.z-player.camera.z)-player.camera.yaw;const norm=Math.atan2(Math.sin(dir),Math.cos(dir));const marker=Math.abs(norm)<.5?"prosto":Math.abs(norm)>2.35?"zawróć":norm>0?"w prawo":"w lewo";goal+=" • "+Math.ceil(route.distance)+" m · "+marker;}
 else goal+=" • szukaj oznaczeń sali";}else goal="E · "+target.label;}
 $("goal-label").textContent=goal;
 const near=canInput()?player.getNear():null;
 $("goal-label").closest(".goal-chip")?.classList.toggle("is-teacher",target?.kind==="teacher"||near?.kind==="teacher");
 $("interact-btn").classList.toggle("is-teacher",near?.kind==="teacher");
 $("interact-hint").hidden=!near;
 if(near){
 const btn=$("interact-btn");btn.textContent="E · "+near.label;
 btn.setAttribute("aria-label","Wejdź w interakcję: "+near.label);
 }
}
function releasePointer(){try{if(document.pointerLockElement)document.exitPointerLock();}catch{}}
function disposeWorkshop(){gymWorkshop?.destroy();gymWorkshop=null;}
function showModal(which){
 if(!running)return;
 disposeClassroom();disposeWorkshop();clearTimeout(toastTimer);
 $("toast").hidden=true;player.clearInput?.();releasePointer();
 if(!modal)modalOpener=document.activeElement;
 modal=which;player.update(0,false);
 $("lesson-modal").hidden=which!=="lesson";$("menu-modal").hidden=which!=="menu";
 $("interact-hint").hidden=true;showScreen();
 const dialog=$(which==="menu"?"menu-modal":"lesson-modal");
 dialog.querySelector(".paper-body").scrollTop=0;
 requestAnimationFrame(()=>{
  if(modal===which&&!dialog.contains(document.activeElement))
   $(which==="lesson"?"close-lesson":"close-menu")?.focus({preventScroll:true});
 });
}
function closeModal(restoreOpener=false){if(!modal)return;disposeClassroom();disposeWorkshop();player.clearInput?.();modal=null;$("lesson-modal").hidden=true;$("menu-modal").hidden=true;activeLesson=null;quest=null;showScreen();requestFrame();updateHUD();const dest=restoreOpener===true&&modalOpener?.isConnected&&modalOpener.getClientRects().length?modalOpener:canvas;modalOpener=null;dest.focus({preventScroll:true});}
function go(mode){activateSound();running=true;sim.setMode(mode);showScreen();requestFrame();canvas.focus({preventScroll:true});updateHUD();toast(mode==="free"?"Swobodna eksploracja. Wybierz zajęcia w dowolnej sali.":phase()==="break"?"Witaj ponownie, Gracz! Trwa przerwa.":phase()==="done"?"Dzień zakończony. Możesz rozpocząć kolejny w dzienniku.":"Witaj, Gracz! Kieruj się na kolejną lekcję.");chime("bell");}
function enterSchool(){go("school");}
function showFacade(){if(modal)closeModal();if(!running)go(sim.state.mode||"school");const restored=player.restorePose?.({x:0,z:-10.65,yaw:0,pitch:.25});if(!restored?.restored)player.setRoom(0,-10.65,0);selectedTarget=null;invalidateScene();updateHUD();saveProgress();toast("Autorska fikcyjna elewacja.");}
function schedule(){
 const list=sim.getSchedule()||[], s=sim.state;
 return list.map((l,i)=>`<li class="${i===s.period&&s.phase==="lesson"?"current":""}"><span>${safe(l.time)}</span><strong>${safe(label(l.subject))}</strong><small>${safe(facultyText(l.subject)||"Brak potwierdzonego przypisania")}</small></li>`).join("");
}
function dayTimelineHTML(){
 const events=sim.getDayEvents?.();if(!Array.isArray(events)||!events.length)return "";
 const statuses={past:"Minęło",current:"Teraz",upcoming:"Przed Tobą",paused:"Tryb swobodny"};
 return '<section class="panel day-timeline"><h3>Przebieg dnia</h3><p class="inline-note">Fikcyjny przebieg dnia w grze. Możesz przejść do następnego etapu bez czekania. To nie jest rzeczywisty plan szkoły.</p><ol class="schedule-list">'+events.map(e=>{const done=e.attended===true?" · ukończono lekcję":e.activity?" · aktywność wykonana":"";return `<li class="${e.status==="current"?"current":""}"${e.status==="current"?' aria-current="step"':''}><span>${safe(e.time)}${e.end&&e.end!==e.time?"–"+safe(e.end):""}</span><strong>${safe(e.title||label(e.subject))}</strong><small>${safe(statuses[e.status]||"")}${e.durationMinutes?" · "+safe(e.durationMinutes)+" min":""}${done}${e.description?" · "+safe(e.description):""}</small></li>`;}).join("")+'</ol></section>';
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
function showMenu(initial="today"){if(!running)return;activeLesson=null;quest=null;showModal("menu");const stats=sim.getStats(), s=sim.state, m=$("menu-content"),c=current();
 const grades=(stats.grades||s.grades||[]);let rows=grades.length?grades.slice(-16).reverse().map(g=>`<li><strong>${safe(label(g.subject))}</strong><span>Ocena ${safe(formatGrade(g.grade??g.value))}</span><small>${safe(g.correct??"")} / ${safe(g.total??"")}</small></li>`).join(""):"<li>Nie ma jeszcze ocen. Ukończ pierwszą lekcję.</li>";
 const week=sim.getWeekReport?.();
 const weekHTML=week?`<h3>Tydzień szkolny</h3><div class="panel"><div class="action-row"><span class="pill">Powtórki: ${safe(week.homeworkCompleted??0)}</span><span class="pill">Lekcje z planu: ${safe(week.lessonsAttended)} / ${safe(week.plannedLessons)}</span><span class="pill">Cele: ${safe(week.completedGoals)} / ${safe(week.totalGoals)}</span></div><ul class="schedule-list">${(week.days||[]).map(d=>`<li><strong>${safe(d.dayName)}</strong><span>${d.started?safe(d.lessonsAttended)+" lekcji":"Jeszcze przed Tobą"}</span><small>${d.started?safe(d.goalsDone)+(d.goalsDone===1?" cel":d.goalsDone===0?" celów":" cele"):""}</small></li>`).join("")}</ul></div>`:"";
 const avg=stats.average!==null&&stats.average!==undefined?Number(stats.average).toFixed(2).replace(".",","):"—";
 m.innerHTML=`<p class="save-status" id="journal-save-status" role="status" hidden></p>
 <section role="tabpanel" class="journal-sheet" id="sheet-today" aria-labelledby="tab-today" tabindex="0"><h2>Dzień ${safe(s.day)} · ${safe(stats.dayName||"")} • ${s.mode==="free"?"Swobodna eksploracja":"Plan szkolny"}</h2><section class="next-stop"><p class="eyebrow">TWÓJ NASTĘPNY KROK</p><h3 id="next-stop-title"></h3><div class="action-row" id="day-actions"></div></section><p class="inline-note">Oceny i plan dotyczą tylko tego fikcyjnego dnia w grze.</p><div class="panel"><div class="action-row"><span class="pill">${safe(stats.xp??s.xp??0)} XP</span><span class="pill">Średnia ${safe(avg)}</span><span class="pill">Lekcje ${safe(stats.completedCount??0)}</span></div></div>
  <h3>Dzisiejsze cele</h3><div class="daily-goals">${(sim.getDailyGoals?.()||[]).map(g=>`<div class="goal-row ${g.done?"good":""}"><span>${g.done?"✓":"○"}</span><div><strong>${safe(g.label)}</strong><small>${safe(g.description)}</small></div></div>`).join("")}</div>
  <h3 id="journal-plan" tabindex="-1">Plan lekcji</h3><ol class="schedule-list">${schedule()}</ol>${dayTimelineHTML()}</section>
 <section role="tabpanel" class="journal-sheet" id="sheet-study" aria-labelledby="tab-study" tabindex="0">
  <h3 id="journal-homework" tabindex="-1">Praca domowa</h3><div id="homework-list" class="homework-list"></div>
  <h3 id="journal-review" tabindex="-1">Co warto powtórzyć?</h3><div id="review-list" class="study-review"></div>${subjectProgressHTML()}<h3>Ostatnie oceny</h3><ul class="schedule-list">${rows}</ul>${weekHTML}<h3>Osiągnięcia</h3><div class="action-row">${(stats.achievements||[]).map(a=>`<span class="pill" title="${safe(a.description)}">${a.earned?"★":"○"} ${safe(a.title)}</span>`).join("")}</div></section>
 <section role="tabpanel" class="journal-sheet" id="sheet-settings" aria-labelledby="tab-settings" tabindex="0">
  <h3 id="journal-options" tabindex="-1">Ustawienia i sterowanie</h3><p>WASD lub strzałki: ruch • mysz: rozglądanie • Shift: szybszy krok • Spacja: skok • E: interakcja • przytrzymaj G: prowadzenie do wybranej sali • Esc: menu. Pad: lewy drążek — ruch, prawy — kamera, A / X — interakcja, B / ○ — skok, LB / L1 — bieg, Y / △ — prowadzenie, Start — menu. Dotyk: przytrzymaj Prowadź, aby dojść do celu. Dwuklik w grę włącza sterowanie myszą, jeśli przeglądarka na to pozwala.</p><div class="action-row" id="prefs-actions"></div><div id="control-settings"></div><div id="graphics-settings"></div><div id="sound-settings"></div><p class="inline-note">Tryb grafiki: ${safe(renderer.mode||"3D")}. Zapis jest lokalny; kopia ułatwia przeniesienie go do innej przeglądarki. Układ sal jest fikcyjną wizją, nie mapą prawdziwego budynku.</p></section>
 <section role="tabpanel" class="journal-sheet" id="sheet-faculty" aria-labelledby="tab-faculty" tabindex="0">${facultyDirectory()}</section>
 <section role="tabpanel" class="journal-sheet" id="sheet-atlas" aria-labelledby="tab-atlas" tabindex="0"><div id="room-list"></div></section>`;
 const activateTab=setupJournalTabs(initial);updateSaveStatus();
 const teacherShortcuts=$("teacher-shortcuts");if(teacherShortcuts)button("Znajdź chodzącego nauczyciela",()=>{const el=$("room-filter");if(el){activateTab("atlas");el.value="awatar kadry";el.dispatchEvent(new Event("input",{bubbles:true}));el.scrollIntoView({block:"start"});el.focus({preventScroll:true});}},"primary",teacherShortcuts);
 const actions=$("day-actions");
 $("next-stop-title").textContent=s.mode==="free"?"Wybierz miejsce do odkrycia":phase()==="break"?"Przerwa między lekcjami":phase()==="done"?"Do zobaczenia jutro":((c?.time?c.time+" · ":"")+label(c?.subject));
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
 if(phase()==="break")button("Zakończ przerwę",()=>{sim.nextPeriod();selectedTarget=null;closeModal();chime("bell");toast("Dzwonek! Czas na następną lekcję.");if(voiceAnnouncements)readLessonText("Dzwonek. Czas na następną lekcję: "+label(current()?.subject)+".");},"primary",actions);
 else if(phase()==="done")button("Rozpocznij następny dzień",()=>{sim.startDay();player.reset();selectedTarget=null;saveProgress();closeModal();chime("bell");toast("Nowy dzień szkolny.");if(voiceAnnouncements)readLessonText("Dzień dobry. Rozpoczynamy nowy dzień szkolny.");},"primary",actions);
 else {
   const destination=world.interactables.find(item=>item.kind==="lesson"&&item.subject===c?.subject);
   if(destination)button("Wyznacz trasę do sali",()=>{
    selectedTarget=destination;closeModal();toast("Cel: "+destination.label+". Przytrzymaj G lub Prowadź, by iść do sali.");
   },"primary",actions);
  }
 button("Swobodna eksploracja",()=>{sim.setMode("free");closeModal();toast("Tryb swobodny.");},"secondary",actions);
 }else {
  button("Otwórz atlas miejsc",()=>activateTab("atlas",true),"primary",actions);
  button("Wróć do planu szkolnego",()=>{sim.setMode("school");closeModal();},"secondary",actions);
 }
 const prefsActions=$("prefs-actions");
 const gBox=$("graphics-settings");
 if(renderer.getQuality&&renderer.setQuality){
   const f=document.createElement("label");f.className="panel control-field";f.textContent="Jakość grafiki";
   const select=document.createElement("select");select.setAttribute("aria-label","Jakość grafiki");for(const [v,t] of [["eco","Eco — mniejsze obciążenie"],["balanced","Zrównoważona"],["high","Wysoka — więcej detali"]]){const opt=document.createElement("option");opt.value=v;opt.textContent=t;select.appendChild(opt)}
   select.value=qualityPrefs;select.addEventListener("change",()=>{qualityPrefs=renderer.setQuality(select.value)||select.value;invalidateScene();prefs();toast("Wybrano jakość: "+select.options[select.selectedIndex].textContent);});f.append(select);gBox.append(f);
 }
 if(renderer.setReducedMotion){const f=document.createElement("label");f.className="control-field";f.textContent="Ruch i animacja kamery";
 const select=document.createElement("select");select.setAttribute("aria-label","Ruch i animacja kamery");for(const [v,t] of [["system","Zgodnie z systemem"],["reduce","Ograniczony ruch"],["full","Pełna animacja"]]){const opt=document.createElement("option");opt.value=v;opt.textContent=t;select.appendChild(opt)}
 select.value=motionPrefs===null?"system":motionPrefs?"reduce":"full";select.addEventListener("change",()=>{motionPrefs=select.value==="system"?null:select.value==="reduce";renderer.setReducedMotion(motionPrefs);player.setReducedMotion?.(motionPrefs);invalidateScene();prefs();});f.append(select);gBox.append(f);
 }
 const inputStatus=player.getInputStatus?.();if(inputStatus){const p=document.createElement("p");p.className="inline-note";p.textContent=inputStatus.gamepadConnected?"Pad podłączony. Do dziennika i zadań możesz używać myszy lub klawiatury.":"Pad: nie wykryto. Obsługa ruchu i interakcji działa po podłączeniu zgodnego kontrolera.";$("control-settings").append(p);}


 soundPanel($("sound-settings"));
 button(autoAdvance?"Wyłącz pomoc w dojściu":"Włącz pomoc w dojściu",()=>{autoAdvance=!autoAdvance;prefs();showMenu("settings");},"secondary",prefsActions);
 button("Zobacz budynek",showFacade,"secondary",prefsActions);
 button("Ekran pełny",()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>toast("Tryb pełnego ekranu niedostępny."));else document.exitFullscreen?.();},"secondary",prefsActions);
 const controlBox=$("control-settings");
 if(player.getSettings&&player.setSettings){const cfg=player.getSettings();
 const wrap=document.createElement("label");wrap.className="panel control-field";wrap.textContent="Czułość myszy";
 const sensitivity=document.createElement("input");sensitivity.type="range";sensitivity.min="0.25";sensitivity.max="3";sensitivity.step="0.25";sensitivity.value=cfg.sensitivity||1;sensitivity.setAttribute("aria-label","Czułość myszy");const out=document.createElement("output");out.textContent=sensitivity.value+"×";wrap.append(sensitivity,out);controlBox.append(wrap);
 sensitivity.addEventListener("input",()=>{const v=Number(sensitivity.value);player.setSettings({sensitivity:v});out.textContent=v+"×";controlPrefs={...player.getSettings()};prefs()});
 for(const [key,title] of [["invertY","Odwróć pionową oś myszy"],["sprintToggle","Shift przełącza bieg (zamiast przytrzymywania)"]]){const l=document.createElement("label");l.className="control-field";const box=document.createElement("input");box.type="checkbox";box.checked=!!cfg[key];box.addEventListener("change",()=>{player.setSettings({[key]:box.checked});controlPrefs={...player.getSettings()};prefs()});l.append(box,document.createTextNode(title));controlBox.append(l)}
 }
 if(sim.exportSave&&sim.importSave){button("Pobierz kopię zapisu",()=>{
 try{const blob=new Blob([sim.exportSave()],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="Jutrzenka-zapis-dzien-"+sim.state.day+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);toast("Kopia Twojego zapisu przygotowana.");}catch{toast("Nie udało się przygotować kopii.");}
 },"secondary",prefsActions);
 const file=document.createElement("input");file.type="file";file.accept=".json,application/json";file.hidden=true;prefsActions.appendChild(file);
 button("Wczytaj kopię zapisu",()=>file.click(),"secondary",prefsActions);
 file.addEventListener("change",async()=>{const f=file.files?.[0];file.value="";if(!f)return;if(f.size>1000000){toast("Plik jest zbyt duży.");return;}
 try{const data=await f.text();if(!window.confirm(sim.persistence==="protected"?"Zastąpić nieczytelny lub nowszy zapis wybraną kopią? Dotychczasowego zapisu nie będzie można odzyskać w grze.":"Wczytać kopię i zastąpić obecny postęp w grze?"))return;const r=sim.importSave(data,{replaceProtected:true});if(r?.ok){selectedTarget=null;player.reset();savePose();showMenu("settings");updateHUD();toast(r.persisted===false?"Zapis wczytany tylko do tej sesji (pamięć przeglądarki niedostępna).":"Zaimportowano zapis gry.");}else {updateSaveStatus();toast(r?.reason==="conflict"?SAVE_WARNINGS.conflict:"Ten plik nie jest poprawną kopią zapisu.");}}catch{toast("Nie udało się wczytać kopii.");}
 });
 }
 button("Powrót do ekranu startowego",()=>{saveProgress();closeModal();running=false;showScreen();$("continue-btn").hidden=false;$("start-btn").hidden=true;$("continue-btn").focus({preventScroll:true});},"secondary",prefsActions);
 const rlist=$("room-list");rlist.innerHTML='<p class="eyebrow">NAWIGACJA / FIKCYJNY KAMPUS</p><h3>Atlas miejsc</h3><p class="inline-note">Wybierz miejsce, aby wyznaczyć trasę. W grze przytrzymaj G lub przycisk „Prowadź”, by iść za wskazówkami.</p><div class="atlas-query"><label>Szukaj miejsca<input id="room-filter" type="search" placeholder="np. matematyka" autocomplete="off"></label><label>Piętro<select id="room-floor"><option value="">Wszystkie</option></select></label></div><div class="atlas-summary"><span id="room-count" role="status"></span><button type="button" id="room-clear" class="secondary" hidden>Wyczyść filtry</button></div><div id="room-rows"></div>';
 const search=$("room-filter"),rowsEl=$("room-rows"),floorFilter=$("room-floor");
 for(const zone of world.floorZones||[]){
  const option=document.createElement("option");option.value=String(zone.id);option.textContent=floorName(zone.id);floorFilter.append(option);
 }
 const norm=t=>String(t||"").toLocaleLowerCase("pl").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l");
 function filterRooms(){
  const key=norm(search.value.trim()),floor=floorFilter.value;let count=0;
  for(const row of rowsEl.children){const match=row.dataset.search.includes(key)&&(!floor||row.dataset.floor===floor);row.hidden=!match;if(match)count++;}
  $("room-count").textContent=count?"Widoczne miejsca: "+count+" / "+rowsEl.childElementCount:"Brak pasujących miejsc. Zmień piętro lub wpisz inną nazwę.";
  $("room-clear").hidden=!key&&!floor;
 }
 search.addEventListener("input",filterRooms);floorFilter.addEventListener("change",filterRooms);
 $("room-clear").addEventListener("click",()=>{search.value="";floorFilter.value="";filterRooms();search.focus();});
 const rooms=(world.interactables||[]).filter(i=>["lesson","gym","library","npc","snack","rest","activity","director","stairs","teacher","washroom","toilet","assembly","playground"].includes(i.kind));
 for(const item of rooms){const row=document.createElement("div");row.className="action-row"+(item.kind==="teacher"?" teacher-row":"");const badge=document.createElement("span");badge.className="floor-badge";badge.textContent=floorName(item.floor||0);row.append(badge);row.dataset.floor=String(item.floor||0);row.dataset.search=norm([item.label,item.subject,label(item.subject),floorName(item.floor||0),facultyText(item.subject),item.staffName,item.kind==="teacher"?"awatar kadry nauczyciel":null,item.subjects?.map(label).join(" "),item.kind==="director"?"Dyrektor Alfa dyrektor dyrekcja":null,item.activitySlug,item.description].filter(Boolean).join(" "));button(item.label,()=>{selectedTarget=item;closeModal();toast("Cel: "+item.label);},"secondary",row);
 if(item.kind==="teacher"){const note=document.createElement("small");const pos=player.getInteractionPosition?.(item)||item;const room=(world.rooms||[]).find(r=>Math.abs(pos.x-r.x)<=r.w/2&&Math.abs(pos.z-r.z)<=r.d/2);note.textContent="Awatar • "+(room?.label||"Korytarz")+" • "+(item.subjects||[]).map(label).join(", ");row.append(note);}
 if(autoAdvance)button(item.kind==="teacher"?"Podejdź do awatara":"Przejdź do sali",()=>{selectedTarget=item;const dest=player.getInteractionPosition?.(item)||item;let result=item.kind==="teacher"&&player.goToInteraction?player.goToInteraction(item):item.kind==="washroom"&&player.restorePose?player.restorePose({x:dest.x,z:dest.z-.54,yaw:0,pitch:-.13}).restored:item.kind==="toilet"&&player.restorePose?player.restorePose({x:dest.x,z:dest.z,yaw:-.76,pitch:-.32}).restored:item.kind==="playground"&&player.restorePose?player.restorePose({x:dest.x,z:dest.z-1.10,yaw:-Math.PI/2,pitch:-.10}).restored:player.setRoom(dest.x,dest.z,player.camera.yaw);closeModal();toast(result===false?"Nie można przejść w to miejsce. Podejdź do sali.":item.label);},"secondary",row).setAttribute("aria-label","Przejdź do: "+item.label);rowsEl.appendChild(row)}
 filterRooms();
}
function openLesson(item,selectIndex){
 chime("page");
 const subject=subj(item.subject);if(!subject){toast("Ta sala nie ma jeszcze lekcji.");return;}
 activeLesson={item,subject,lesson:null,index:null};quest=null;showModal("lesson");
 const el=$("lesson-content");el.innerHTML=`<div class="eyebrow">SALA • ${safe(subject.label)}</div><h2>${safe(item.label)}</h2>${teacherAttribution(subject.id,item.teacherKey)}<p>${safe(subject.summary||"Wybierz temat lekcji.")}</p><div id="lesson-picker" class="choices"></div><p class="inline-note">Wybierz temat, a następnie pełną lekcję (45 min w grze) albo szybki test. Ocena jest zapisywana za rozwiązanie quizu.</p>`;
 for(let i=0;i<subject.lessons.length;i++){const l=subject.lessons[i];button(l.title+(sim.state.completed?.[sim.state.day+"|"+subject.id+"|"+l.id]?" (powtórka)":""),()=>beginQuiz(i),"choice", $("lesson-picker"))}
 if(Number.isInteger(selectIndex))beginQuiz(selectIndex);
}
function beginQuiz(index){
 const {subject,item}=activeLesson;
 const lesson=subject.lessons[index];
 activeLesson.lesson=lesson;activeLesson.index=index;
 quest={q:0,correct:0,answered:false,done:false};
 $("lesson-content").innerHTML=`<div class="eyebrow">${safe(subject.label)} • TEORIA</div><h2>${safe(lesson.title)}</h2>${teacherAttribution(subject.id,item.teacherKey)}<div class="teacher-board"><div class="eyebrow">DZIŚ NA TABLICY • ${safe(subject.label)}</div><p style="white-space:pre-line">${safe(lesson.explanation)}</p></div><div class="lesson-example"><strong>Przykład</strong><p style="white-space:pre-line">${safe(lesson.example)}</p></div><details class="teacher-help-card"><summary>Zapytaj nauczyciela o metodę</summary><div id="theory-help"></div></details><div class="action-row" id="theory-actions"></div>`;
 mountTeacherHelp($("theory-help"),subject.id,{credit:false});
 const rateBox=document.createElement("label");rateBox.className="control-field panel";rateBox.textContent="Tempo lekcji – zawsze 45 minut w grze";
 const rateSelect=document.createElement("select");rateSelect.setAttribute("aria-label","Tempo lekcji");for(const [v,t] of [[9,"Przyspieszone – 5 min naprawdę"],[3,"Umiarkowane – 15 min naprawdę"],[1,"Rzeczywiste – 45 min naprawdę"]]){const opt=document.createElement("option");opt.value=v;opt.textContent=t;rateSelect.append(opt);}rateSelect.value=String(classroomRate);rateSelect.addEventListener("change",()=>{const v=Number(rateSelect.value);if([1,3,9].includes(v)){classroomRate=v;prefs();}});rateBox.append(rateSelect);$("theory-actions").before(rateBox);
 button("Pełna lekcja • 45 min w grze",beginFullClassroom,"primary",$("theory-actions"));button("Szybki test",renderQuestion,"secondary",$("theory-actions"));button("Inny temat",()=>openLesson(item),"secondary",$("theory-actions"));
}
const classPhases=[["intro","Wprowadzenie",5],["theory","Teoria",10],["examples","Przykłady",10],["practice","Ćwiczenia",15],["summary","Podsumowanie",5]];
function stopReading(){try{window.speechSynthesis?.cancel();}catch{}}
function readLessonText(str){
 if(muted){toast("Dźwięk jest wyciszony. Włącz go w ustawieniach.");return;}
 try{const synth=window.speechSynthesis,voice=synth?.getVoices().find(v=>v.localService&&String(v.lang).toLowerCase().startsWith("pl"));if(!synth||!voice){toast("Brak lokalnego polskiego głosu. Możesz przeczytać tekst na ekranie.");return;}synth.cancel();const msg=new SpeechSynthesisUtterance(String(str).slice(0,3500));msg.voice=voice;msg.lang="pl-PL";msg.volume=soundVolume;msg.rate=.95;synth.speak(msg);}catch{toast("Nie udało się uruchomić czytania.");}
}
function disposeClassroom(){if(classroomTimer){clearInterval(classroomTimer);classroomTimer=null;}classroomSession?.clock.pause();if(classroomSession){player.leaveLessonSeat?.();invalidateScene();}classroomSession=null;stopReading();}
function beginFullClassroom(){
 if(!activeLesson?.lesson||!window.SchoolClassroomClock?.create||!window.SchoolClassroom?.get){toast("Pełna lekcja nie jest dostępna.");return;}
 const {subject,lesson,item}=activeLesson,data=SchoolClassroom.get(subject.id,lesson.id);
 if(!data){toast("Brak rozszerzonego materiału do tego tematu.");return;}
 disposeClassroom();const clock=SchoolClassroomClock.create({rate:classroomRate});
 classroomSession={clock,subject,lesson,item,data,notes:"",answers:{},lastPhase:null};
 // Advance virtual time at the chosen speed without misreporting actual study time.
 if(player.seatAtLesson?.(item))invalidateScene();clock.start();chime("bell");renderClassroom();if(voiceAnnouncements)readLessonText("Rozpoczynamy lekcję. Temat: "+lesson.title+".");
 classroomTimer=setInterval(updateClassroomClock,250);
}
const fmtClassTime=ms=>{const sec=Math.max(0,Math.ceil(Number(ms||0)/1000));return String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");};
const fmtClassElapsed=ms=>fmtClassTime(Math.floor(Math.max(0,Number(ms)||0)/1000)*1000);
function updateClassroomClock(){
 const cs=classroomSession;if(!cs||modal!=="lesson")return;
 const st=cs.clock.getState();
 if(st.phase!==cs.lastPhase){stopReading();renderClassroom();return;}
 const t=$("classroom-time");if(t)t.textContent=fmtClassElapsed(st.positionMs)+" / 45:00";
 const actual=$("classroom-actual");if(actual)actual.textContent="Rzeczywiście: "+fmtClassElapsed(st.elapsedMs)+" / "+fmtClassTime(st.totalMs/st.rate);
 const virtual=$("classroom-virtual");if(virtual)virtual.textContent="Pozostało w grze: "+fmtClassTime(st.remainingMs);
 const ph=$("classroom-phase-time");if(ph)ph.textContent=st.done?"Zakończono":"Ta część w grze: "+fmtClassTime(st.phaseRemainingMs);
 const pr=$("classroom-progress");if(pr)pr.value=Math.max(0,Math.min(2700,2700-(st.remainingMs||0)/1000));
 const pause=$("classroom-pause");if(pause)pause.textContent=st.running?"Pauza":"Wznów";
}
function renderClassroom(){
 const cs=classroomSession;if(!cs)return;const st=cs.clock.getState();cs.lastPhase=st.phase;if(st.done&&classroomTimer){clearInterval(classroomTimer);classroomTimer=null;chime("bell");}
 const {subject,lesson,data}=cs,el=$("lesson-content");
 const phases=classPhases.map(([id,n,min],i)=>'<li class="classroom-phase '+(i<st.index?"done":i===st.index?"current":"")+'"'+(i===st.index?' aria-current="step"':'')+'><strong>'+safe(n)+'</strong><small>'+min+' min'+(i<st.index?" · zakończono":i===st.index?" · teraz":"")+'</small></li>').join("");
 el.innerHTML=`<div class="classroom-session"><div class="eyebrow">PEŁNA LEKCJA • ${safe(subject.label)}</div><h2>${safe(lesson.title)}</h2>${teacherAttribution(subject.id,cs.item?.teacherKey)}<div class="classroom-clock"><span class="classroom-time-caption">MINĘŁO W GRZE</span><strong id="classroom-time" aria-label="Minęło w grze">${fmtClassElapsed(st.positionMs)} / 45:00</strong><small id="classroom-phase-time">${st.done?"Zakończono":"Ta część w grze: "+fmtClassTime(st.phaseRemainingMs)}</small><small id="classroom-actual">Rzeczywiście: ${fmtClassElapsed(st.elapsedMs)} / ${fmtClassTime(st.totalMs/st.rate)}</small><small id="classroom-virtual">Pozostało w grze: ${fmtClassTime(st.remainingMs)}</small><progress id="classroom-progress" max="2700" value="${Math.max(0,2700-(st.remainingMs||0)/1000)}" aria-label="Postęp planu 45 minut"></progress></div><ol class="classroom-phase-list">${phases}</ol><p class="inline-note">${st.rate===1?"Tempo rzeczywiste: 45 min.":"Tempo ×"+st.rate+": 45 min w grze odpowiada "+(45/st.rate)+" min naprawdę."} Możesz przejść dalej lub zrobić pauzę. Zegar symulacji jest oddzielony od rzeczywistego czasu. Po zakończeniu możesz rozwiązać quiz we własnym tempie.</p><div id="classroom-body"></div><div class="classroom-notes"><label for="classroom-note">Moje notatki (w tej sesji)</label><textarea id="classroom-note" rows="4" placeholder="Zapisz wzór, przykład lub pytanie…"></textarea></div><div id="classroom-nav" class="classroom-nav action-row"></div></div>`;
 const notes=$("classroom-note");notes.value=cs.notes;notes.addEventListener("input",()=>cs.notes=notes.value);
 const host=$("classroom-body");
 const block=(title,body)=>{const a=document.createElement("section");a.className="teacher-board";const h=document.createElement("h3");h.textContent=title;const p=document.createElement("p");p.textContent=body;a.append(h,p);host.append(a);return a;};
 const list=(title,rows)=>{const a=document.createElement("section");a.className="panel";const h=document.createElement("h3");h.textContent=title;const ul=document.createElement("ul");for(const s of rows||[]){const li=document.createElement("li");li.textContent=s;ul.append(li);}a.append(h,ul);host.append(a);return a;};
 const prep=(x,title,idx)=>{if(!x)return;const sec=document.createElement("section");sec.className="classroom-practice panel";const h=document.createElement("h3");h.textContent=title;const p=document.createElement("p");p.textContent=x.prompt;const l=document.createElement("label");l.textContent="Twoja odpowiedź";const ans=document.createElement("textarea");ans.rows=3;ans.value=cs.answers[idx]||"";ans.addEventListener("input",()=>cs.answers[idx]=ans.value);l.append(ans);sec.append(h,p,l);
  if(x.hint){const d=document.createElement("details");const t=document.createElement("summary");t.textContent="Wskazówka";const v=document.createElement("p");v.textContent=x.hint;d.append(t,v);sec.append(d);}
  const d=document.createElement("details");const t=document.createElement("summary");t.textContent="Sprawdź przykładowe rozwiązanie";const v=document.createElement("p");v.textContent=x.solution;d.append(t,v);sec.append(d);host.append(sec);};
 if(st.phase==="intro")list("Cele dzisiejszej lekcji",data.objectives);
 else if(st.phase==="theory"){block("Nauczyciel wyjaśnia",lesson.explanation);let h=document.createElement("details");h.className="teacher-help-card";let sm=document.createElement("summary");sm.textContent="Zapytaj o zagadnienie";let hbox=document.createElement("div");h.append(sm,hbox);host.append(h);mountTeacherHelp(hbox,subject.id,{credit:false});}
 else if(st.phase==="examples"){block("Przykład z tablicy",lesson.example);if(data.demo){block("Przykład do przeanalizowania",data.demo.prompt);block("Rozwiązanie krok po kroku",data.demo.solution);}}
 else if(st.phase==="practice"){(data.practice||[]).forEach((q,i)=>prep(q,"Ćwiczenie "+(i+1),i));}
 else{list("Podsumowanie",data.summary);if(data.homework)prep(data.homework,"Zadanie do utrwalenia","homework");}
 const nav=$("classroom-nav");
 if(!st.done){const pause=button(st.running?"Pauza":"Wznów",()=>{const x=cs.clock.getState();if(x.running)cs.clock.pause();else cs.clock.resume();updateClassroomClock();},"secondary",nav);pause.id="classroom-pause";
 button("Następna część",()=>{stopReading();cs.clock.nextPhase();renderClassroom();},"primary",nav);
 button("Zakończ wcześniej",()=>{stopReading();cs.clock.finishEarly();renderClassroom();},"secondary",nav);
 }else button("Zakończ i rozwiąż quiz",()=>{disposeClassroom();quest={q:0,correct:0,answered:false,done:false};renderQuestion();},"primary",nav);
 button("Odczytaj bieżący materiał",()=>{const text=st.phase==="intro"?(data.objectives||[]).join(". "):st.phase==="theory"?lesson.explanation:st.phase==="examples"?[lesson.example,data.demo?.prompt,data.demo?.solution].filter(Boolean).join(" "):st.phase==="practice"?(data.practice||[]).map(q=>q.prompt).join(". "):(data.summary||[]).join(". ");readLessonText(text);},"secondary",nav);button("Zatrzymaj czytanie",stopReading,"secondary",nav);
 button("Zakończ bez oceny",closeModal,"secondary",nav);
}
function renderQuestion(){
 if(!activeLesson||!quest||quest.done)return;
 const {lesson,subject}=activeLesson;
 const q=lesson.questions[quest.q],total=lesson.questions.length;
 if(!q){finishLesson();return;}
 quest.answered=false;
 const el=$("lesson-content");
 el.innerHTML=`<div class="eyebrow">${safe(subject.label)} • ${activeLesson.homework?"PRACA DOMOWA":activeLesson.review?"POWTÓRKA":"ZADANIE"} ${quest.q+1}/${total}</div><h2>${safe(lesson.title)}</h2><div class="lesson-progress"><progress value="${quest.q+1}" max="${total}" aria-label="Numer zadania"></progress><span>${quest.q+1}/${total}</span></div><p class="panel" style="white-space:pre-line">${safe(q.prompt)}</p><div class="choices" id="answers"></div><p class="inline-note">Możesz nacisnąć A, B, C lub D na klawiaturze.</p><div id="feedback" aria-live="polite"></div><div class="action-row" id="answer-actions"></div>`;
 q.choices.forEach((value,i)=>button(String.fromCharCode(65+i)+". "+value,()=>chooseAnswer(i),"choice",$("answers")));
}
function chooseAnswer(i){
 if(!quest||quest.answered||quest.done||!$("answers"))return;quest.answered=true;
 const {lesson}=activeLesson,q=lesson.questions[quest.q],yes=i===q.answer;
 if(yes)quest.correct++;
 chime(yes?"correct":"wrong");
 [...$("answers").children].forEach((b,j)=>{b.disabled=true;if(j===q.answer)b.classList.add("good");else if(j===i)b.classList.add("bad");});
 $("feedback").innerHTML=`<div class="panel ${yes?"good":"bad"}"><strong>${yes?"Dobrze!":"Nie tym razem."}</strong><p style="white-space:pre-line">${safe(q.why)}</p></div>`;
 button(quest.q+1===lesson.questions.length?"Zobacz wynik":"Następne zadanie",()=>{quest.q++;renderQuestion();},"primary",$("answer-actions")).focus({preventScroll:true});
}
function openHomework(task){
 if(task.done){toast("Ta powtórka jest już wykonana.");return;}
 const subject=subj(task.subject),original=subject?.lessons.find(l=>l.id===task.lessonId);
 if(!subject||!original||!sim.completeHomework){toast("Nie udało się otworzyć zadania.");return;}
 // Two deliberately rotated original questions consolidate the same lesson, with no second grade.
 const n=original.questions.length,offset=Math.max(0,Number(task.day||0))%n,questions=[original.questions[offset],original.questions[(offset+1)%n]];
 activeLesson={homework:task,subject,lesson:{...original,questions},item:null};quest={q:0,correct:0,answered:false,done:false};showModal("lesson");
 const el=$("lesson-content");el.innerHTML=`<div class="eyebrow">PRACA DOMOWA • ${safe(subject.label)}</div><h2>${safe(original.title)}</h2><div class="teacher-board"><strong>Powtórka w zeszycie</strong><p>Masz dwa pytania na przypomnienie metody. Nie ma oceny szkolnej ani limitu czasu.</p></div><div class="lesson-example"><strong>Przypomnienie</strong><p style="white-space:pre-line">${safe(original.example)}</p></div><div class="action-row" id="homework-actions"></div>`;button("Zacznij powtórkę",renderQuestion,"primary",$("homework-actions"));button("Wróć do dziennika",showMenu,"secondary",$("homework-actions"));
}
function openReview(r){
 const subject=subj(r.subject),lesson=subject?.lessons.find(l=>l.id===r.lessonId);
 if(!lesson||!sim.recordReview){toast("Powtórka jest niedostępna.");return;}
 activeLesson={review:r,subject,lesson,item:null};quest={q:0,correct:0,answered:false,done:false};showModal("lesson");
 $("lesson-content").innerHTML=`<div class="eyebrow">POWTÓRKA • ${safe(subject.label)}</div><h2>${safe(lesson.title)}</h2><div class="teacher-board"><p>${safe(lesson.explanation)}</p></div><div class="lesson-example"><strong>Przykład</strong><p>${safe(lesson.example)}</p></div><p class="inline-note">Bez oceny, XP i limitu czasu.</p><div class="action-row" id="review-actions"></div>`;
 button("Zacznij powtórkę",renderQuestion,"primary",$("review-actions"));button("Wróć do dziennika",showMenu,"secondary",$("review-actions"));
}
function finishReview(){
 const {subject,lesson}=activeLesson,correct=quest.correct,total=lesson.questions.length;
 const r=sim.recordReview({subject:subject.id,lessonId:lesson.id,correct,total});updateSaveStatus();
 $("lesson-content").innerHTML=`<div class="eyebrow">POWTÓRKA • ZAKOŃCZONA</div><h2>${safe(lesson.title)}</h2><div class="panel"><strong>${correct} / ${total}</strong><p>Bez zmiany oceny ani XP.</p></div><p>${r?.ok?(sim.persistence==="saved"?"Wynik powtórki został zapisany.":"Wynik powtórki jest dostępny tylko w tej sesji."):"Nie udało się zaliczyć powtórki."}</p><div class="action-row" id="review-done"></div>`;
 button("Dziennik",showMenu,"primary",$("review-done"));button("Wróć do szkoły",closeModal,"secondary",$("review-done"));
}
function finishHomework(){const h=activeLesson.homework,correct=quest.correct,total=activeLesson.lesson.questions.length;
 const r=sim.completeHomework({id:h.id,correct,total})||{};updateHUD();
 const el=$("lesson-content");el.innerHTML=`<div class="eyebrow">PRACA DOMOWA • ZAKOŃCZONA</div><h2>${safe(activeLesson.lesson.title)}</h2><div class="panel"><strong>${correct} / ${total}</strong><p>+${safe(r.xpEarned||0)} XP • Bez dopisywania oceny.</p></div><p>${r.ok?(sim.persistence==="saved"?"Powtórka jest zapisana w dzienniku.":"Praca domowa jest zaliczona tylko w tej sesji."):"Nie udało się zaliczyć pracy domowej."}</p><div class="action-row" id="homework-done"></div>`;
 button("Dziennik",showMenu,"primary",$("homework-done"));button("Wróć do szkoły",closeModal,"secondary",$("homework-done"));
}
function finishLesson(){
 if(!quest||quest.done)return;quest.done=true;
 if(activeLesson.homework){finishHomework();return;}
 if(activeLesson.review){finishReview();return;}
 const {subject,lesson}=activeLesson,correct=quest.correct,total=lesson.questions.length,currentBefore=current();
 const result=sim.recordLesson({subject:subject.id,lessonId:lesson.id,correct,total})||{};
 const scheduled=sim.state.mode==="school"&&phase()==="lesson"&&currentBefore?.subject===subject.id;
 if(scheduled)sim.nextPeriod();
 const dayDone=scheduled&&phase()==="done";updateSaveStatus();
 const e=$("lesson-content");e.innerHTML=`<div class="eyebrow">LEKCJA UKOŃCZONA</div><h2>${safe(lesson.title)}</h2><div class="panel"><p style="font-size:clamp(2rem,7vw,4rem);font-weight:800;margin:.2rem 0">${correct} / ${total}</p><p>${result.reason==="practice"?"Ocena treningowa":"Ocena"}: <strong>${safe(formatGrade(result.grade))}</strong> · +${safe(result.xpEarned??0)} XP</p>${result.reason==="practice"?"<p class='inline-note'>Powtórka bez dopisywania drugiej oceny ani XP.</p>":""}</div><p>${scheduled?(dayDone?"Koniec dzisiejszych lekcji. Następny dzień rozpoczniesz w dzienniku.":"Dzwonek na przerwę. Możesz odpocząć i rozpocząć kolejną lekcję z menu."):"Możesz teraz spróbować innego tematu."}</p><p class="inline-note">${sim.persistence==="saved"?"Postęp zapisany w tej przeglądarce.":"Ten wynik jest dostępny tylko w tej sesji."}</p><div class="action-row" id="finish-actions"></div>`;
 button("Wróć na korytarz",()=>{closeModal();updateHUD();chime("bell");if(scheduled)toast(dayDone?"Koniec dnia! Otwórz dziennik.":"Przerwa! Otwórz dziennik, żeby ruszyć dalej.");},"primary",$("finish-actions"));button("Dziennik",showMenu,"secondary",$("finish-actions"));
}
function openGym(item){
  activeLesson=null;quest=null;showModal("lesson");
  gymWorkshop=SchoolPEPhysics.mount($("lesson-content"),{onComplete:r=>{const credited=sim.markActivity("gym");updateHUD();chime(r.correct?"correct":"wrong");if(credited?.newlyCompleted)toast("Aktywna przerwa: +"+(credited.xpEarned||0)+" XP.");},onClose:closeModal});
}
function openPractical(item){
 if(!window.SchoolActivities?.mount){toast("Warsztat jest jeszcze niedostępny.");return;}
 activeLesson=null;quest=null;showModal("lesson");
 const map={circuit:"circuit",library:"library-practical",english:"english-practical",canteen:"canteen-practical"};
 gymWorkshop=SchoolActivities.mount($("lesson-content"),item.activitySlug,{onComplete:r=>{const kind=map[item.activitySlug];if(kind){const c=sim.markActivity(kind);updateHUD();chime(r.correct===r.total?"correct":"wrong");if(c?.newlyCompleted)toast("Warsztat ukończony: +"+c.xpEarned+" XP.");}},onClose:closeModal});
}
function openDialogue(item){
  activeLesson=null;quest=null;showModal("lesson");
  const host=$("lesson-content");host.innerHTML=`<div class="eyebrow">ŻYCIE SZKOLNE • ROZMOWA</div><h2>${safe(item.label)}</h2><p class="inline-note">${safe(item.role||"Fikcyjna postać szkolna")}</p><div class="dialogue-card panel" id="dialogue-lines"></div><div id="dialogue-choices" class="dialogue-choices choices"></div><div class="action-row" id="dialogue-controls"></div>`;
  const lines=Array.isArray(item.dialogue)&&item.dialogue.length?item.dialogue:[{line:item.description||"Cześć, Gracz! Miłego dnia w szkole!"}];
  let step=0,credited=false;
  function credit(){if(!credited){credited=true;const c=sim.markActivity("npc",item.id);updateHUD();if(c?.newlyCompleted&&c.xpEarned>0)toast("Rozmowa: +"+c.xpEarned+" XP.");}}
  const l=$("dialogue-lines"),choices=$("dialogue-choices"),controls=$("dialogue-controls");
  function next(){const data=lines[step];l.textContent=String(data?.line||"");choices.replaceChildren();controls.replaceChildren();
    if(Array.isArray(data?.choices)&&data.choices.length){for(const opt of data.choices){button(typeof opt==="string"?opt:opt.label,()=>{credit();choices.replaceChildren();const p=document.createElement("p");p.textContent=typeof opt==="string"?"Miłego dnia!":opt.reply||"Dziękuję za rozmowę.";l.append(p);forward();},"choice",choices)}}
    else {forward();}
  }
  function forward(){controls.replaceChildren();if(step+1<lines.length)button("Dalej",()=>{credit();step++;next()},"primary",controls);else button("Zakończ rozmowę",()=>{credit();closeModal()},"primary",controls);button("Wróć",closeModal,"secondary",controls);}
  next();
}
function mountTeacherHelp(host,subjectId,{credit=true}={}){
 if(!host)return;host.replaceChildren();
 const bank=window.SchoolTeacherHelp,qa=bank?.get(subjectId)||[];
 const intro=document.createElement("p");intro.className="source-note";intro.textContent="Odpowiedzi edukacyjne z banku gry. To nie są wypowiedzi prawdziwego nauczyciela.";host.append(intro);
 if(!qa.length){const p=document.createElement("p");p.textContent="Bank odpowiedzi nie jest dostępny dla tego tematu.";host.append(p);return;}
 const list=document.createElement("div");list.className="teacher-help-list choices";host.append(list);
 const response=document.createElement("div");response.className="teacher-response panel";response.hidden=true;response.setAttribute("role","status");response.setAttribute("aria-live","polite");host.append(response);
 function reveal(row){
  response.hidden=false;response.replaceChildren();const h=document.createElement("strong");h.textContent=row?.prompt||"Brak gotowej odpowiedzi";const p=document.createElement("p");p.textContent=row?.answer||"Wpisz krótsze pytanie związane z tym przedmiotem albo wybierz jedno z przygotowanych pytań.";response.append(h,p);
  if(row&&credit){const r=sim.markActivity("teacher-help");if(r?.newlyCompleted&&r.xpEarned>0){const bonus=document.createElement("small");bonus.textContent="Dobrowolna pomoc: +"+r.xpEarned+" XP.";response.append(bonus);updateHUD();}}
 }
 for(const row of qa)button(row.prompt,()=>reveal(row),"choice",list);
 const form=document.createElement("form");form.className="teacher-help-card";const lab=document.createElement("label");lab.textContent="Twoje krótkie pytanie";const input=document.createElement("input");input.type="search";input.placeholder="np. wzór, jednostka, przykład";input.maxLength=180;input.autocomplete="off";lab.append(input);const submit=document.createElement("button");submit.type="submit";submit.className="secondary";submit.textContent="Szukaj w banku odpowiedzi";form.append(lab,submit);
 form.addEventListener("submit",e=>{e.preventDefault();const query=input.value.trim();if(query)reveal(bank?.match?.(subjectId,query)||null);});host.insertBefore(form,response);
}
function openTeacher(item){
 chime("interaction");
 const name=item.staffName||item.name||item.label;
 const confirmed=faculty?.staff.find(p=>p.name===name);
 const subjects=(item.subjects||confirmed?.subjects||[]).filter(id=>subj(id));
 activeLesson=null;quest=null;showModal("lesson");
 const el=$("lesson-content");el.innerHTML=`<div class="eyebrow">ŻYCIE SZKOLNE • AWATAR KADRY</div><div class="teacher-profile"><div class="teacher-avatar-icon" aria-hidden="true"><svg viewBox="0 0 72 72" width="56" height="56"><circle cx="36" cy="24" r="13" fill="#d2a889"/><path d="M12 63c0-15 9-24 24-24s24 9 24 24" fill="#446b67"/><path d="m28 40 8 10 8-10" fill="#f3e7d4" stroke="#f3e7d4" stroke-width="2"/><rect x="43" y="46" width="19" height="14" rx="3" fill="#e0c493" stroke="#6b5843"/><path d="m46 50 12 0m-12 4 9 0" stroke="#6b5843" stroke-width="1.2"/></svg></div><div><h2>${safe(name)}</h2><p class="teacher-symbolic-label">Symboliczny awatar nauczyciela</p><p class="faculty-role">${safe(confirmed?.role||subjects.map(label).join(", "))}</p></div></div><p class="source-note">Fikcyjna postać i przedmioty. Wygląd, ruchy i wypowiedzi postaci, a także wirtualny plan zajęć, są fikcyjne.</p><div id="teacher-status" class="teacher-status panel"></div><h3>Wybierz przedmiot</h3><div id="teacher-subjects" class="teacher-subjects action-row"></div><div id="teacher-choice"></div><div class="action-row" id="teacher-exit"></div>`;
 const st=sim.getTeacherActivity?.(subjects);
 $("teacher-status").textContent=st?.label||"Wirtualny nauczyciel jest dostępny w grze do nauki i pytań.";
 const tabs=$("teacher-subjects"),choice=$("teacher-choice");
 function select(id){
  const sub=subj(id);if(!sub)return;for(const b of tabs.children)b.setAttribute("aria-pressed",String(b.dataset.subject===id));
  choice.replaceChildren();const h=document.createElement("h3");h.textContent=sub.label;choice.append(h);
  const p=document.createElement("p");p.textContent=sub.summary;choice.append(p);
  button("Rozpocznij lekcję",()=>openLesson({id:item.id,kind:"lesson",subject:id,label:sub.label,teacherKey:item.id}),"primary",choice);
  const help=document.createElement("details");help.className="teacher-help-card";help.open=true;const sm=document.createElement("summary");sm.textContent="Zapytaj o zagadnienie";const host=document.createElement("div");help.append(sm,host);choice.append(help);mountTeacherHelp(host,id);
 }
 for(const id of subjects){const b=button(label(id),()=>select(id),"secondary",tabs);b.dataset.subject=id;}
 if(subjects.length)select(st?.activeSubject&&subjects.includes(st.activeSubject)?st.activeSubject:subjects[0]);else choice.textContent="Ta postać prowadzi wirtualne informacje szkolne.";
 if(confirmed?.role.startsWith("Dyrektor"))button("Otwórz dyrekcję",openDirector,"secondary",$("teacher-exit"));
 button("Wróć na korytarz",closeModal,"secondary",$("teacher-exit"));
}
function openAssembly(){
 activeLesson=null;quest=null;showModal("lesson");
 chime("bell");const host=$("lesson-content");host.innerHTML='<div class="eyebrow">ŻYCIE SZKOLNE • APEL</div><h2>Apel szkolny</h2><section class="assembly-card panel"><p>Wirtualne spotkanie uczniów i kadry w sali gimnastycznej. To fikcyjny apel, nie prawdziwe ogłoszenie szkoły.</p><div class="teacher-attribution"><span class="faculty-role">Komunikat symulatora</span><strong>Rozpoczęcie dnia szkolnego</strong></div><div id="assembly-message"></div></section><div id="assembly-actions" class="action-row"></div>';
 const items=[["Dzień dobry, klaso VIII!","Dziś wybierzcie jeden cel nauki. Możecie skorzystać z sal, nauczycieli, pracowni i biblioteki."],["Praca i przerwy","W trakcie zajęć zapisujcie najważniejsze wzory i pojęcia. Podczas przerwy odpocznijcie i przygotujcie się do następnej lekcji."],["Powodzenia!","Uczcie się w swoim tempie, pomagajcie sobie z szacunkiem i korzystajcie z powtórek w dzienniku."]];
 let i=0;
 function render(){const [title,message]=items[i],box=$("assembly-message"),actions=$("assembly-actions");box.replaceChildren();let h=document.createElement("h3");h.textContent=title;let p=document.createElement("p");p.textContent=message;box.append(h,p);actions.replaceChildren();button("Odczytaj komunikat",()=>readLessonText(title+". "+message),"secondary",actions);button(i===items.length-1?"Zakończ apel":"Kolejny komunikat",()=>{stopReading();if(i===items.length-1){closeModal();chime("bell");}else {i++;render();}},"primary",actions);button("Wróć do szkoły",closeModal,"secondary",actions);}
 render();
}
function openToilet(){
 activeLesson=null;quest=null;showModal("lesson");
 const el=$("lesson-content");el.innerHTML='<div class="eyebrow">ŻYCIE SZKOLNE • TOALETA</div><h2>Fikcyjna kabina</h2><p class="inline-note">Zwykła czynność bez animowania prywatnych momentów. Żartobliwy tryb awarii to wyłącznie nieszkodliwy bulgot spłuczki.</p><div class="panel" id="toilet-feedback"><strong>Toaleta gotowa</strong><p>Skorzystaj, spłucz i umyj ręce.</p></div><div class="action-row" id="toilet-actions"></div>';
 const host=$("toilet-feedback"),actions=$("toilet-actions");
 button("Skorzystaj z toalety",()=>{host.className="panel";host.innerHTML="<strong>✓ Gotowe</strong><p>Teraz spłucz wodę i umyj ręce.</p>";},"secondary",actions);
 button("Spłucz wodę",()=>{chime("flush");host.className="panel good";host.innerHTML="<strong>✓ Spłukano</strong><p>Spłuczka działa prawidłowo. Pamiętaj o umyciu rąk.</p>";},"primary",actions);
 button("Tryb żartu: dziwny bulgot",()=>{chime("gurgle");host.className="panel inline-note";host.innerHTML="<strong>😳 O NIE, BULGOT!</strong><p>Spłuczka wydała przedziwny dźwięk. Po chwili wszystko działa normalnie. Nic się nie zniszczyło.</p>";},"secondary",actions);
 button("Umyj ręce",openWashroom,"secondary",actions);button("Wróć na korytarz",closeModal,"secondary",actions);
}
function openWashroom(){
 activeLesson=null;quest=null;showModal("lesson");
 const el=$("lesson-content");el.innerHTML='<div class="eyebrow">ŻYCIE SZKOLNE • HIGIENA</div><h2>Łazienka</h2><p class="inline-note">Fikcyjna przestrzeń szkolna. Możesz umyć ręce i wrócić na zajęcia.</p><div class="panel" id="wash-feedback"><strong>Umywalka</strong><p>Woda, mydło i ręcznik są dostępne w symulacji.</p></div><div class="action-row" id="wash-actions"></div>';
 const actions=$("wash-actions");const wash=button("Umyj ręce",()=>{chime("water");$("wash-feedback").innerHTML="<strong>✓ Ręce umyte</strong><p>Użyto wody, mydła i ręcznika w symulacji.</p>";wash.disabled=true;},"primary",actions);button("Wróć na korytarz",closeModal,"secondary",actions);
}
function openDirector(){
 activeLesson=null;quest=null;showModal("lesson");
 const head=faculty?.staff.find(t=>t.role.startsWith("Dyrektor"));
 $("lesson-content").innerHTML=`<div class="eyebrow">SZKOŁA • DYREKCJA</div><h2>Gabinet dyrekcji w grze</h2><div class="teacher-attribution"><span class="faculty-role">Dyrektor w grze</span><strong>${safe(head?.name||"Nie ustalono")}</strong><small>${safe(head?.role||"")}</small></div><p class="source-note">Fikcyjne stanowisko informacyjne, nie odwzorowanie prawdziwego gabinetu ani rozmowy z dyrektorem. Fikcyjny punkt informacyjny.</p><div class="panel"><h3>Sprawy szkolne w symulatorze</h3><p>Tu możesz sprawdzić swój plan, postępy i nauczycieli. Wszystkie oceny dotyczą gry.</p><p>Witaj w fikcyjnej społeczności szkolnej.</p></div><div class="action-row" id="director-actions"></div>`;
 const actions=$("director-actions");button("Otwórz dziennik",showMenu,"primary",actions);button("Zobacz kadrę",()=>{showMenu("faculty");$("journal-faculty")?.scrollIntoView({block:"start"});$("journal-faculty")?.focus({preventScroll:true});},"secondary",actions);button("Wróć na korytarz",closeModal,"secondary",actions);
}
function openPlayground(){
 showModal("lesson");chime("interaction");let next=1,errors=0;
 const host=$("lesson-content");host.innerHTML='<div class="eyebrow">PRZERWA • REKREACJA</div><h2>Plac zabaw</h2><p>Odpocznij na świeżym powietrzu albo zagraj w wirtualne klasy. Wybierz pola od 1 do 8 we właściwej kolejności, bez limitu czasu.</p><div id="playground-count" class="panel" role="status">Znajdź pole 1.</div><div id="playground-tiles" class="choices" aria-label="Pola do gry w klasy"></div><div class="action-row" id="playground-actions"></div>';
 const tiles=$("playground-tiles"),status=$("playground-count"),actions=$("playground-actions");
 const seq=[4,7,1,6,3,8,2,5];
 const reset=()=>{next=1;errors=0;status.textContent="Znajdź pole 1.";for(const b of tiles.children){b.disabled=false;b.classList.remove("good");}};
 for(const value of seq){const b=button(String(value),()=>{if(value!==next){errors++;chime("interaction");status.textContent="Szukamy pola "+next+". Spróbuj jeszcze raz.";return;}b.disabled=true;b.classList.add("good");chime("correct");next++;if(next<=8)status.textContent="Świetnie! Teraz pole "+next+".";else{const r=sim.markActivity("playground");status.textContent="Ukończono klasy! "+(errors===0?"Bez pomyłki. ":"Pomyłki: "+errors+". ")+(r?.message||"");updateHUD();}},"choice",tiles);b.setAttribute("aria-label","Pole "+value);}
 button("Jeszcze raz",reset,"secondary",actions);button("Odpocznij",()=>{const r=sim.markActivity("playground");status.textContent=r?.message||"Odpoczywasz na placu zabaw.";updateHUD();},"primary",actions);button("Wróć na dziedziniec",closeModal,"secondary",actions);
}
function transitionFloor(item){
 chime("interaction");
 const success=player.useStairs?player.useStairs(item):player.setRoom(item.targetX,item.targetZ,item.targetYaw);
 if(!success){toast("Przejście na piętro jest teraz niedostępne.");return;}
 clearTimeout(floorTimer);const fx=$("floor-transition");fx.textContent=floorName(item.targetFloor);fx.hidden=false;
 floorTimer=setTimeout(()=>fx.hidden=true,650);
 invalidateScene();updateHUD();saveProgress();toast(floorName()+" • Jesteś na miejscu.");
}
function interact(item){
 if(!canInput()||!item)return;
 if(selectedTarget?.id===item.id)selectedTarget=null;
 if(item.kind==="stairs"){transitionFloor(item);return;}
 if(item.kind==="gym"&&window.SchoolPEPhysics){openGym(item);return;}
 if(item.kind==="teacher"){openTeacher(item);return;}
 if(item.kind==="npc"){openDialogue(item);return;}
 if(item.kind==="activity"){openPractical(item);return;}
 if(item.kind==="lesson"){openLesson(item);return;}
 if(item.kind==="director"){openDirector();return;}
 if(item.kind==="washroom"){openWashroom();return;}
 if(item.kind==="toilet"){openToilet();return;}
 if(item.kind==="assembly"){openAssembly();return;}
 if(item.kind==="playground"){openPlayground();return;}
 if(item.kind==="notice"){showMenu();return;}
 if(item.kind==="entrance"){toast(item.description||"Witaj w szkolnej symulacji Jutrzence!");return;}
 if(item.kind==="library"||item.kind==="gym"||item.kind==="snack"||item.kind==="rest"||item.kind==="desk"){
 const r=sim.markActivity(item.kind);
 if(item.kind==="gym"&&phase()==="break")toast("Przerwa w sali gimnastycznej. Możesz wrócić na lekcję.");
 else toast((typeof r==="string"&&r)||r?.message||item.description||"Odpoczywasz w szkole.");
 return;
 }
 toast(item.description||item.label);
}
$("start-btn").addEventListener("click",enterSchool);
$("free-btn").addEventListener("click",()=>go("free"));
$("facade-btn").addEventListener("click",showFacade);
$("continue-btn").addEventListener("click",()=>go(sim.state.mode||"school"));
$("menu-btn").addEventListener("click",()=>showMenu("today"));
$("atlas-btn").addEventListener("click",()=>showMenu("atlas"));
$("close-menu").addEventListener("click",()=>closeModal(true));
$("close-lesson").addEventListener("click",()=>closeModal(true));
$("interact-btn").addEventListener("click",()=>player.interact());
document.addEventListener("keydown",ev=>{
 if(modal==="lesson"&&quest&&$("answers")&&!quest.answered&&!quest.done&&!ev.repeat&&/^Key[A-D]$/.test(ev.code)&&!ev.ctrlKey&&!ev.altKey&&!ev.metaKey){const i=ev.code.charCodeAt(3)-65;const q=activeLesson?.lesson?.questions[quest.q];if(q&&i>=0&&i<q.choices.length){ev.preventDefault();chooseAnswer(i);return;}}
 if(ev.code==="Escape"&&modal&&!ev.defaultPrevented){ev.preventDefault();closeModal(true);}
 if(ev.code==="Tab"&&modal){const root=$(modal==="menu"?"menu-modal":"lesson-modal");const focusables=[...root.querySelectorAll("button:not(:disabled),[href],input:not(:disabled),textarea:not(:disabled),select:not(:disabled),summary,[tabindex='0']")].filter(x=>!x.hidden&&x.tabIndex>=0&&x.getClientRects().length);if(focusables.length){const first=focusables[0],last=focusables[focusables.length-1];if(ev.shiftKey&&document.activeElement===first){ev.preventDefault();last.focus()}else if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first.focus()}}}
});
// A static welcome, paused journal or background tab should not burn frames.
function requestFrame(){
 if(animationFrame===null&&running&&!document.hidden)animationFrame=requestAnimationFrame(loop);
}
function stopFrame(){
 if(animationFrame!==null)cancelAnimationFrame(animationFrame);
 animationFrame=null;last=performance.now();
}
function invalidateScene(){rendered=false;requestFrame();}
window.addEventListener("resize",()=>{renderer.resize();invalidateScene();});
window.addEventListener("pagehide",e=>{
 stopFrame();saveProgress();sound?.silence?.();if(!e.persisted)sound?.dispose?.();
});
window.addEventListener("pageshow",()=>{last=performance.now();requestFrame();});
document.addEventListener("visibilitychange",()=>{
 if(!document.hidden){last=performance.now();requestFrame();return;}
 stopFrame();saveProgress();sound?.silence?.();player.clearInput?.();
 classroomSession?.clock.pause();stopReading();updateClassroomClock();
});
window.addEventListener("storage",e=>{
 // The simulation decides if anything has changed; do not touch camera data here.
 if(running&&(e.key===null||e.key==="szkola-jutrzenka.sim.v2"||e.key==="szkola-jutrzenka.sim.v1")){
  sim.save();updateSaveStatus();
 }
});
function loop(now){
 animationFrame=null;
 if(!running||document.hidden)return;
 try{
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
  if(!modal){player.update(dt,true);updateSteps();ambientTick(now);}
  if(!modal||!rendered){renderer.render(player.camera,player.npcs,now/1000);rendered=true;}
  if(!modal&&now-lastHUD>=180){lastHUD=now;updateHUD();}
  if(!modal&&now-lastPoseSave>=6000){lastPoseSave=now;saveProgress();}
 }catch(error){console.error(error);toast("Nie udało się odświeżyć sceny. Otwórz dziennik lub odśwież stronę.");return;}
 if(!modal)requestFrame();
}
showScreen();renderer.resize();
window.SchoolGame={world,lessons,sim,player,renderer,debug:{openLesson,beginQuiz,chooseAnswer,finishLesson,showMenu,closeModal,openHomework,openPractical},get running(){return running},get modal(){return modal}};
})();
