(function(){
"use strict";
const {$,button}=SchoolUI.dom(document),{safe,formatGrade}=SchoolUI;
const world=window.SchoolWorld, lessons=window.SchoolLessons, faculty=window.SchoolFaculty;
if(!world||!lessons||!window.SchoolRenderer||!window.SchoolPlayer||!window.SchoolSim){
 const e=$("start-screen")||document.body; const p=document.createElement("p");p.textContent="Nie udało się załadować wszystkich modułów gry. Odśwież stronę.";e.appendChild(p);return;
}
const canvas=$("game"), sim=window.SchoolSim.create();
const subj=id=>lessons.getSubject?lessons.getSubject(id):lessons.subjects.find(x=>x.id===id);
const label=id=>subj(id)?.label||id||"Przerwa";
const facultyText=id=>(faculty?.forSubject(id)||[]).map(t=>t.name).join(" · ");
function teacherAttribution(id,teacherKey){
 const names=facultyText(id),selected=teacherKey&&world.interactables.find(i=>i.kind==="teacher"&&i.id===teacherKey);
 return '<div class="teacher-attribution"><span class="faculty-role">Kadra przedmiotu • w fikcyjnej grze</span><strong>'+safe(names||"Nie ustalono w fikcyjnej grze")+'</strong>'+(selected?'<span class="teacher-symbolic-label">Wybrany symboliczny awatar: '+safe(selected.staffName)+'</span>':'')+'<small>Materiały i postacie w grze są fikcyjne. Nie oznacza to potwierdzenia obsady klasy VIII.</small></div>';
}
const screen=SchoolShell.createScreen({document,window}),scene=SchoolShell.createSceneGate();
let renderUnavailable=false,pageSuspended=false,disposed=false;
let toastTimer,last=performance.now(),lastHUD=0,selectedTarget=null;

let floorTimer;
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
function audioAllowed(){return !muted&&soundVolume>0&&!document.hidden&&!pageSuspended&&!disposed;}
const effectGate=window.SchoolAudio?.createEffectGate?.(sound,audioAllowed);
function activateSound(){return sound&&audioAllowed()?Promise.resolve(sound.unlock()).catch(()=>false):Promise.resolve(false);}
document.addEventListener("pointerdown",activateSound,{capture:true,passive:true});
document.addEventListener("keydown",ev=>{if(!ev.repeat)activateSound();},{capture:true});
function chime(type){effectGate?.play(type);}
let footDistance=0,previousPosition=null;
function soundZone(){return window.SchoolAudio?.acousticZone?.(currentRoom(),floorID(),player.camera.z)||"hall";}
function stepSound(){if(audioAllowed())sound?.play(soundZone()==="outdoor"?"stepOutdoor":"stepIndoor");}
function soundPanel(host){
 if(!host)return;host.className="sound-settings panel";
 const title=document.createElement("h3");title.textContent="Dźwięk gry";host.append(title);
 const status=document.createElement("p");status.className="audio-status";status.setAttribute("role","status");host.append(status);
 function refresh(){const r=sound?.getStatus?.();status.textContent=!r?.available?"Dźwięk nie jest dostępny w tej przeglądarce.":muted?"Dźwięk wyciszony.":soundVolume===0?"Głośność wynosi 0%.":r.state==="running"?"Dźwięk aktywny. Jeżeli nadal nic nie słyszysz, sprawdź głośność systemu i kartę przeglądarki.":"Kliknij test, aby uruchomić dźwięk w przeglądarce.";}
 const wrap=document.createElement("label");wrap.className="sound-control";wrap.textContent="Głośność efektów";
 const range=document.createElement("input");range.type="range";range.min="0";range.max="100";range.step="5";range.value=Math.round(soundVolume*100);range.setAttribute("aria-label","Głośność efektów");
 const out=document.createElement("output");out.textContent=range.value+"%";wrap.append(range,out);host.append(wrap);
 range.addEventListener("input",()=>{soundVolume=Number(range.value)/100;if(soundVolume===0)effectGate?.invalidate();sound?.setVolume(soundVolume);out.textContent=range.value+"%";prefs();refresh();});
 const actions=document.createElement("div");actions.className="action-row";host.append(actions);
 const mute=button(muted?"Włącz dźwięk":"Wycisz dźwięk",()=>{muted=!muted;if(muted)effectGate?.invalidate();sound?.setMuted(muted);if(muted)stopReading();prefs();mute.textContent=muted?"Włącz dźwięk":"Wycisz dźwięk";if(!muted)activateSound();refresh();},"secondary",actions);
 button("Przetestuj dźwięk",async()=>{if(!sound){refresh();return;}muted=false;if(soundVolume===0){soundVolume=.75;range.value=75;out.textContent="75%";sound.setVolume(soundVolume);}sound.setMuted(false);mute.textContent="Wycisz dźwięk";prefs();try{await effectGate?.play("test");if(host.isConnected)refresh();}catch{if(host.isConnected)refresh();}},"primary",actions);
 const ambientLabel=document.createElement("label");ambientLabel.className="control-field";const ambientToggle=document.createElement("input");ambientToggle.type="checkbox";ambientToggle.checked=ambientSound;ambientToggle.addEventListener("change",()=>{ambientSound=ambientToggle.checked;prefs();});ambientLabel.append(ambientToggle,document.createTextNode("Subtelne odgłosy otoczenia"));host.append(ambientLabel);
 const voiceLabel=document.createElement("label");voiceLabel.className="control-field";const voiceToggle=document.createElement("input");voiceToggle.type="checkbox";voiceToggle.checked=voiceAnnouncements;voiceToggle.addEventListener("change",()=>{voiceAnnouncements=voiceToggle.checked;if(!voiceAnnouncements)stopReading();prefs();});voiceLabel.append(voiceToggle,document.createTextNode("Czytaj komunikaty szkolne (głos syntetyczny, jeśli dostępny)"));host.append(voiceLabel);
 refresh();
}
let nextAmbientAt=0;
function ambientTick(now){
 if(!screen.running||screen.modal||document.hidden||muted||!ambientSound||soundVolume===0){nextAmbientAt=now+3500;return;}
 if(now<nextAmbientAt)return;
 const zone=soundZone(),kind=zone==="outdoor"?"ambienceOutdoor":zone==="hall"?"ambienceHall":"ambienceClass";
 sound?.play(kind);nextAmbientAt=now+5500+Math.random()*5500;
}
function updateSteps(){const p=world.physical?world.physical(player.camera):player.camera;if(previousPosition&&canInput()){const d=Math.hypot(previousPosition.x-p.x,previousPosition.z-p.z);if(d<.6){footDistance+=d;if(footDistance>=.82){footDistance-=.82;stepSound()}}else footDistance=0;}else footDistance=0;previousPosition={x:p.x,z:p.z};}
function toast(text){const el=$("toast");el.textContent=text;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3200);}
let renderer;
try {renderer=SchoolRenderer.create(canvas,world);}catch(error){console.error(error);toast("Nie udało się uruchomić grafiki 3D.");return;}
const meetingDialog=$("mp-dialog"),framePolicy=SchoolFramePolicy.create();
const worldActive=()=>!screen.modal&&!meetingDialog.open;
const canInput=()=>!meetingDialog.open&&screen.running&&!screen.modal&&!renderUnavailable&&!pageSuspended&&!disposed&&!document.hidden;
const player=SchoolPlayer.create(canvas,world,{onInteract:interact,onMap:()=>showMenu("atlas"),onPause:()=>{if(!screen.running||meetingDialog.open)return;if(screen.modal)closeModal();else showMenu();},onToast:toast,canInput});
player.setSettings?.(controlPrefs);
renderer.setQuality?.(qualityPrefs);
renderer.setReducedMotion?.(motionPrefs);
player.setReducedMotion?.(motionPrefs);
if(sim.persistence==="saved"&&poseCache)player.restorePose?.(poseCache);
function syncPlayerInput(){
 const enabled=canInput();
 player.setActive(enabled);
 $("touch-pad").inert=!enabled;
 if(!enabled){$("interact-hint").hidden=true;previousPosition=null;footDistance=0;}
}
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
 if(!screen.running||poseProtected||sim.persistence!=="saved"||!player.getPose)return;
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
function saveProgress(){if(!screen.running||learning.isUngradedPractice())return;if(sim.save())savePose();updateSaveStatus();}

function phase(){return sim.state.phase;}
function current(){return sim.current();}
function currentRoom(){const p=player.camera,level=floorID();return (world.rooms||[]).find(r=>(r.floor===undefined||r.floor===level)&&Math.abs(p.x-r.x)<=r.w/2&&Math.abs(p.z-r.z)<=r.d/2); }
function floorID(){return player.getFloor?.()??0;}
function floorName(id=floorID()){return (world.floorZones||[]).find(f=>f.id===id)?.label||(id===1?"Piętro 1":"Parter");}
function locationText(){const p=player.camera,play=world.interactables.find(i=>i.kind==="playground");if(play&&floorID()===0&&Math.hypot(p.x-play.x,p.z-play.z)<=play.radius+1.5)return "Plac zabaw";const r=currentRoom();if(r)return r.label;return floorID()===2?"Schody":floorID()===0&&p.z<0?"Dziedziniec":"Korytarz";}
function showScreen(){
 screen.sync();if(meetingDialog.open)$("touch-pad").hidden=true;updateSaveStatus();
 if(!screen.running){const st=sim.getOverview?.(0)||sim.getStats();$("continue-btn").hidden=!(st.completedCount||st.xp||sim.state.day>1||sim.state.period>0||sim.persistence==="saved");$("start-btn").hidden=!$("continue-btn").hidden;
 const c=current(),s=sim.state,isSaved=!$("continue-btn").hidden;
 $("brief-eyebrow").textContent=(isSaved?"KONTYNUACJA":"TWÓJ PLAN DNIA")+" / DZIEŃ "+s.day;
 $("brief-title").textContent=s.mode==="free"?"Swobodne zwiedzanie":phase()==="done"?"Dzień zakończony":phase()==="break"?"Przerwa":(c?.time?c.time+" · ":"")+label(c?.subject);}
}
function updateHUD(){
 if(!screen.running)return;
 updateSaveStatus();
 const s=sim.state,c=current();
 renderer.setDaylight?.(s.mode==="free"?"10:30":c?.time||"12:35");
 player.setTeachingSubject?.(s.mode==="school"&&phase()==="lesson"?c?.subject||null:null);
 $("day-label").textContent="Dzień "+s.day;
 $("floor-label").textContent=floorName();
 $("time-label").textContent=s.mode==="free"?"Swobodna gra":(c?.time||"Koniec lekcji");
 $("xp-label").textContent=(s.xp??0)+" XP";
 $("location-label").textContent=locationText();
 if(!worldActive()){$("interact-hint").hidden=true;return;}
 const seated=!!player.getFreeSeat?.();
 const target=seated?null:selectedTarget||(s.mode==="school"&&phase()==="lesson"&&c?world.interactables.find(i=>i.kind==="lesson"&&i.subject===c.subject):null);
 player.setNavigationTarget?.(target);
 const near=canInput()?player.getNear():null;
 const crouchBlocksRoute=!!target&&near?.id!==target.id&&!!player.isCrouched?.();
 const route=target&&near?.id!==target.id&&!crouchBlocksRoute?player.getRoute?.(target):null;
 const model=seated?{kicker:"ODPOCZYNEK",title:"Siedzisz",detail:"E / F · wstań",angle:null,kind:"idle"}:crouchBlocksRoute?{
  kicker:"KUCASZ",title:target.label,detail:"Wyprostuj się, aby użyć prowadzenia",angle:null,kind:"idle"
 }:SchoolUI.routeView({
  mode:s.mode,phase:phase(),explicit:!!selectedTarget,target,nearId:near?.id??null,physicalStairs:!!world.stair?.stacked,
  route,camera:player.camera,breakTitle:c?.breakTitle,breakMinutes:c?.durationMinutes
 });
 for(const [id,value] of [["goal-kicker",model.kicker],["goal-label",model.title],["route-detail",model.detail]]){
  const node=$(id);if(node.textContent!==value)node.textContent=value;
 }
 const atlas=$("atlas-btn"),direction=$("route-arrow"),hasAngle=model.angle!==null;
 atlas.dataset.route=model.kind;direction.toggleAttribute("hidden",!hasAngle);$("route-compass").toggleAttribute("hidden",hasAngle);
 if(hasAngle)direction.style.transform="rotate("+Math.round(model.angle)+"deg)";

 $("goal-label").closest(".goal-chip")?.classList.toggle("is-teacher",target?.kind==="teacher"||near?.kind==="teacher");
 $("interact-btn").classList.toggle("is-teacher",near?.kind==="teacher");
 const actionableNear=near&&!(world.stair?.stacked&&near.kind==="stairs");
 $("interact-hint").hidden=!actionableNear;
 if(actionableNear){
 const btn=$("interact-btn"),caption=btn.querySelector("span");if(caption.textContent!==near.label)caption.textContent=near.label;
 const seatAction=near.kind==="seat"||near.kind==="stand";
 const key=btn.querySelector("kbd");if(key)key.textContent=seatAction?"E / F":"E";
 btn.setAttribute("aria-label",near.label+" — "+(seatAction?"klawisz E lub F.":"interakcja. Klawisz E."));
 }
}
function releasePointer(){try{if(document.pointerLockElement)document.exitPointerLock();}catch{}}
function disposeWorkshop(){activityUI.dispose();}
function showModal(which){
 if(!screen.running)return;
 learning.disposeClassroom();disposeWorkshop();clearTimeout(toastTimer);
 $("toast").hidden=true;player.clearInput?.();releasePointer();
 screen.change(which);showScreen();syncPlayerInput();screen.focusDialog();
}
function closeModal(restoreOpener=false){
 if(!screen.modal)return;
 if(restoreOpener===true&&learning.hasUnsaved()&&!window.confirm("Przerwać trwającą lekcję? Nieukończone odpowiedzi i notatki w tej sesji przepadną."))return;
 const returnTab=screen.modal==="lesson"&&restoreOpener===true?learning.returnTab():null;
 if(returnTab==="home"&&learning.isUngradedPractice()){
  learning.clear();screen.change("home");stopFrame();showScreen();syncPlayerInput();
  $("study-start-btn").focus({preventScroll:true});return;
 }
 if(returnTab){showMenu(returnTab);return;}
 learning.disposeClassroom();disposeWorkshop();player.clearInput?.();
 screen.change("close");learning.clear();showScreen();
 screen.focusWorld(restoreOpener);syncPlayerInput();last=performance.now();
 requestFrame();updateHUD();
}
function go(mode){
 activateSound();screen.change("start");sim.setMode(mode);showScreen();screen.focusWorld();syncPlayerInput();last=performance.now();requestFrame();updateHUD();
 const recovered=sim.getOverview?.(0)?.recoveredFromBackup;
 const message=recovered?(sim.persistence==="protected"?"Wczytano poprzednią lokalną kopię do tej sesji. Oryginał pozostaje chroniony; sprawdź zapis w dzienniku.":"Wczytano poprzednią lokalną kopię postępów. Sprawdź stan zapisu w dzienniku."):
  mode==="free"?"Swobodna eksploracja. Wybierz zajęcia w dowolnej sali.":phase()==="break"?"Witaj ponownie, Gracz! Trwa przerwa.":phase()==="done"?"Dzień zakończony. Możesz rozpocząć kolejny w dzienniku.":"Witaj, Gracz! Kieruj się na kolejną lekcję.";
 toast(message);chime("bell");
}
function enterSchool(){go("school");}
function showFacade(){if(screen.modal)closeModal();if(!screen.running)go(sim.state.mode||"school");const restored=player.restorePose?.({x:0,z:-10.65,yaw:0,pitch:.25});if(!restored?.restored)player.setRoom(0,-10.65,0);selectedTarget=null;invalidateScene();updateHUD();saveProgress();toast("Autorska fikcyjna elewacja.");}
function leaveGame(){
 meeting.leave();saveProgress();closeModal();screen.change("home");stopFrame();showScreen();syncPlayerInput();
 $("continue-btn").hidden=false;$("start-btn").hidden=true;
 $("continue-btn").focus({preventScroll:true});
}
const journal=SchoolJournal.create({
 document,sim,world,faculty,lessons,player,renderer,subj,label,facultyText,floorName,phase,current,
 isJournalOpen:()=>screen.modal==="menu",saveCodec:window.SchoolSim,roomFilter:window.SchoolRoomFilter,openMeeting:()=>meeting.open(),
 confirmSaveReplacement:message=>window.confirm(message),downloadSave(text,filename){
  const blob=new Blob([text],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;
  document.body.append(a);try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);}
 },
 settings:()=>({qualityPrefs,motionPrefs,autoAdvance,controlPrefs,voiceAnnouncements}),
 updateSettings(patch){
  if("qualityPrefs" in patch)qualityPrefs=patch.qualityPrefs;
  if("motionPrefs" in patch)motionPrefs=patch.motionPrefs;
  if("autoAdvance" in patch)autoAdvance=patch.autoAdvance;
  if("controlPrefs" in patch)controlPrefs=patch.controlPrefs;
  prefs();
 },
 setTarget:target=>{selectedTarget=target;},
 saveProgress,savePose,updateSaveStatus,saveWarnings:SAVE_WARNINGS,
 toast,chime,readLessonText,soundPanel,showMenu,closeModal,showFacade,leaveGame,
 openHomework,openReview,openDirectLesson,showStudyCatalog,openStudyTopic,updateHUD,invalidateScene:invalidateFromControls
});
function showMenu(initial="today"){
 if(!screen.running)return;
 learning.clear();showModal("menu");
 // Synchronize the canonical lesson and roaming actors before Atlas snapshots their live floors.
 updateHUD();journal.mount(initial);
}
function stopReading(){try{window.speechSynthesis?.cancel();}catch{}}
function readLessonText(str){
 if(muted){toast("Dźwięk jest wyciszony. Włącz go w ustawieniach.");return;}
 try{const synth=window.speechSynthesis,voice=synth?.getVoices().find(v=>v.localService&&String(v.lang).toLowerCase().startsWith("pl"));if(!synth||!voice){toast("Brak lokalnego polskiego głosu. Możesz przeczytać tekst na ekranie.");return;}synth.cancel();const msg=new SpeechSynthesisUtterance(String(str).slice(0,3500));msg.voice=voice;msg.lang="pl-PL";msg.volume=soundVolume;msg.rate=.95;synth.speak(msg);}catch{toast("Nie udało się uruchomić czytania.");}
}
const learning=SchoolLearning.create({
 document,sim,world,player,lessons,subj,label,teacherAttribution,mountTeacherHelp,
 classroomClock:window.SchoolClassroomClock,classroomData:window.SchoolClassroom,
 quizPresentation:window.SchoolQuizPresentation,random:()=>Math.random(),
 onDirectStart:()=>{selectedTarget=null;player.setNavigationTarget?.(null);player.clearInput?.();},
 getRate:()=>classroomRate,setRate:value=>{classroomRate=value;prefs();},
 announcements:()=>voiceAnnouncements,isLessonOpen:()=>screen.modal==="lesson",
 showModal,closeModal,showMenu,updateSaveStatus,updateHUD,toast,chime,readLessonText,stopReading,invalidateScene,phase
});
function showStudyCatalog(...args){return learning.showStudyCatalog(...args);}
function openStudyTopic(...args){return learning.openStudyTopic(...args);}
function openLesson(...args){return learning.openLesson(...args);}
function openDirectLesson(...args){return learning.openDirectLesson(...args);}
function beginQuiz(...args){return learning.beginQuiz(...args);}
function chooseAnswer(...args){return learning.chooseAnswer(...args);}
function finishLesson(...args){return learning.finishLesson(...args);}
function openHomework(...args){return learning.openHomework(...args);}
function openReview(...args){return learning.openReview(...args);}
const activityUI=SchoolActivityUI.create({document,ui:SchoolUI,sim,faculty,subj,label,
 teacherBank:window.SchoolTeacherHelp,pePhysics:window.SchoolPEPhysics,footballBreak:window.SchoolFootballBreak,breakGame:window.SchoolBreakGame,practical:window.SchoolActivities,
 prepareActivity:()=>learning.clear(),isLessonOpen:()=>screen.modal==="lesson",
 showModal,closeModal,showMenu,openLesson,updateHUD,chime,toast,readLessonText,stopReading
});
const {openGym,openPractical,openCanteen,openDialogue,openTeacher,openAssembly,openToilet,openWashroom,openDirector,openPlayground}=activityUI;
function mountTeacherHelp(...args){return activityUI.mountTeacherHelp(...args);}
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
 if(item.kind==="stairs"&&world.stair){toast("Idź pieszo po stopniach — nie musisz naciskać E.");return;}
 if(selectedTarget?.id===item.id)selectedTarget=null;
 if(item.kind==="stairs"){transitionFloor(item);return;}
 if(item.kind==="staffroom"){activityUI.openStaffroom(item);return;}
 if(item.kind==="gym"&&window.SchoolPEPhysics){openGym(item);return;}
 if(item.kind==="teacher"){openTeacher(item);return;}
 if(item.kind==="npc"){openDialogue(item);return;}
 if(item.kind==="snack"){openCanteen();return;}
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
// The meeting has its own lifecycle. Neither connection codes nor another player's pose
// belong in SchoolSim, NPC AI, saved poses, lessons, or the classroom journal.
const meeting=(()=>{
 const dlg=meetingDialog;
 if(!dlg)return {open(){},leave(){},isOpen:()=>false,actors:()=>player.npcs,tick(){},badge(){}};
 const q=id=>$("mp-"+id);
 let session=null,sessionTransport=null,mode=null,role=null,ver=0,busy=false,state="idle",detail="",lastTx=-Infinity,txPos=null,ghost=null;
 const publicBuild=document.documentElement.dataset.multiplayer==="public";
 const RELAY_ENDPOINT="https://jutrzenka-wspolny-spacer.aliveprimrose64.chatgpt.site";
 const relaySupported=()=>publicBuild&&!!window.SchoolRelay&&typeof window.fetch==="function";
 const directSupported=()=>publicBuild&&typeof window.RTCPeerConnection==="function"&&!!window.SchoolMultiplayer&&!!window.crypto?.getRandomValues;
 const supported=()=>relaySupported()||directSupported();
 let transport=relaySupported()?"relay":"direct";
 q("transport").value=transport;
 function chooseTransport(next){transport=next==="relay"&&relaySupported()?"relay":directSupported()?"direct":"relay";q("transport").value=transport;}
 const statusText={idle:"Nie jesteś połączony.",gathering:"Przygotowywanie prywatnego kodu…","waiting-answer":"Zaproszenie gotowe. Czekasz na kod zwrotny.",connecting:"Oczekiwanie na połączenie z drugą osobą…",connected:"Połączono · 2 osoby w sesji.",closed:"Sesja zakończona.",error:"Połączenie nie powiodło się."};
 function note(text=""){q("message").textContent=text;q("message").hidden=!text;}
 function wipe(){q("input").value=q("output").value="";}
 function display(){
  const connected=state==="connected",setup=!mode&&!connected,netPick=(setup||mode==="join")&&!busy&&!["gathering","connecting","waiting-answer"].includes(state);
  dlg.dataset.state=state;
  q("public-link").hidden=publicBuild;
  q("state").textContent=!publicBuild?"Wspólny spacer jest dostępny na publicznej stronie gry. W tej wersji grasz samodzielnie, bez połączenia z serwerem spotkań.":!supported()?"Ta przeglądarka nie obsługuje wspólnej gry. Nadal możesz grać samodzielnie.":detail||(transport==="relay"&&state==="waiting-answer"?"Pokój gotowy. Czekasz, aż znajomy dołączy.":statusText[state])||statusText.idle;
  q("setup").hidden=!netPick||!publicBuild;q("net").disabled=!netPick;q("choose").hidden=!setup;
  q("transport-box").hidden=!relaySupported()||!directSupported()||!setup;
  q("transport").disabled=!setup||busy;
  q("relay-help").hidden=transport!=="relay";
  q("direct-settings").hidden=transport!=="direct";q("host").disabled=q("join").disabled=!supported()||busy;
  q("output-box").hidden=connected||!q("output").value;
  q("output-label").textContent=transport==="relay"?"Kod zaproszenia · tylko dla znajomego":role==="guest"?"2. Kod zwrotny dla gospodarza":"1. Twój kod zaproszenia";
  q("output-help").textContent=transport==="relay"?"Wyślij kod znajomemu. Wybiera „Mam zaproszenie”, wkleja kod i od razu dołącza. Zostaw tę kartę otwartą.":role==="guest"?"Odeślij ten kod osobie zapraszającej. Zostaw tę kartę otwartą.":"Wyślij kod znajomemu. Niech otworzy tę samą grę i wybierze „Mam zaproszenie”.";
  q("input-box").hidden=connected||!(mode==="join"&&(state==="idle"||state==="closed"||state==="error")||mode==="host"&&state==="waiting-answer"&&transport==="direct");
  q("input-label").textContent=role==="guest"?"1. Zaproszenie od znajomego":"2. Wklej kod zwrotny od znajomego";
  q("apply").textContent=role==="guest"?(transport==="relay"?"Dołącz do pokoju":"Przygotuj kod zwrotny"):"Połącz ze znajomym";q("apply").disabled=busy||!q("input").value.trim();
  q("reset").hidden=!mode&&!connected;q("reset").textContent=connected?"Rozłącz":state==="error"?"Spróbuj od nowa":"Anuluj";
  q("play").hidden=!connected;q("play").textContent=screen.running?"Wróć do wspólnej gry":"Wejdź do wspólnej gry";
  q("hud").hidden=!connected;
 }
 function stateChanged(s,msg){
  const wasConnected=state==="connected";state=s;detail=msg||"";
  if(s==="connected"||s==="error"||s==="closed"){if(!(s==="error"&&mode==="join"))wipe();else q("output").value="";note();ghost=txPos=null;lastTx=-Infinity;}
  if(s==="closed"){mode=role=null;session=null;sessionTransport=null;}
  display();
  if(!dlg.open&&screen.running){if(s==="connected")toast("Znajomy dołączył do wspólnej gry.");else if(wasConnected)toast("Znajomy rozłączył się. Możesz dalej grać solo.");}
 }
 function reset(){ver++;busy=false;mode=role=null;ghost=txPos=null;lastTx=-Infinity;session?.close();session=null;sessionTransport=null;state="idle";detail="";wipe();note();display();}
 function getSession(){
  if(!session){sessionTransport=transport;session=transport==="relay"?window.SchoolRelay.create({endpoint:RELAY_ENDPOINT,onState:stateChanged}):SchoolMultiplayer.create({onState:stateChanged});}
  return session;
 }
 async function action(kind){
  if(busy||!supported())return;
  const revision=++ver,config={internet:q("net").checked},input=q("input").value.trim();
  if(kind==="join"&&(input.startsWith("RELAY1.")||input.startsWith("KLASA1."))){
   const desired=input.startsWith("RELAY1.")?"relay":"direct";
   if(desired==="relay"&&!relaySupported()||desired==="direct"&&!directSupported()){note("Ten sposób połączenia jest niedostępny w tej przeglądarce.");return;}
   if(session&&sessionTransport!==desired){session.close();session=null;sessionTransport=null;mode="join";role="guest";state="idle";}
   chooseTransport(desired);
  }
  if(kind==="host"){if(session&&sessionTransport!==transport){session.close();session=null;sessionTransport=null;}mode="host";role="host";}busy=true;note();display();
  try{
   const api=getSession();
   const code=kind==="host"?await api.createOffer(config):kind==="join"?await api.acceptOffer(input,config):await api.acceptAnswer(input);
   if(revision!==ver)return;
   if(code&&state!=="connected")q("output").value=code;
   q("input").value="";
  }catch(e){if(revision===ver){const msg=e instanceof Error?e.message:"";note(msg&&msg.length<180?msg:"Nie udało się połączyć. Zacznij od nowego zaproszenia.");}}
  finally{if(revision===ver){busy=false;display();}}
 }
 function open(){if(dlg.open)return;player.clearInput?.();releasePointer();display();dlg.showModal();showScreen();syncPlayerInput();q("close").focus();}
 function badge(){
  if(state!=="connected")return;
  const r=session.getRemote(),c=player.camera;let hint="Znajomy · czekam na pozycję";
  if(r){if(r.floor!==floorID())hint="Znajomy · "+floorName(r.floor);
   else{const dx=r.x-c.x,dz=r.z-c.z,range=Math.hypot(dx,dz),a=Math.atan2(dx,dz)-c.yaw,dir=Math.atan2(Math.sin(a),Math.cos(a));hint=range<.7?"Znajomy · obok ciebie":("Znajomy "+(Math.abs(dir)<.6?"↑":Math.abs(dir)>2.5?"↓":dir>0?"→":"←")+" "+Math.round(range)+" m");}}
  if(q("hud").textContent!==hint)q("hud").textContent=hint;
 }
 function tick(now,dt){
  if(state!=="connected"||!screen.running||document.hidden)return;
  const c=player.camera,floor=floorID(),zone=world.floorZones?.find(f=>f.id===floor),st=world.stair;
  // Send feet, not the height of the camera: seated/crouching players stay on their floor,
  // jumping players rise, and the continuous stair uses its actual height.
  if(now-lastTx>=125){
   const ground=st&&floor===2?st.rise*Math.max(0,Math.min(1,(c.z-st.startZ)/(st.endZ-st.startZ))):zone?.y||0;
   const moving=!!txPos&&floor===txPos.floor&&Math.hypot(c.x-txPos.x,c.z-txPos.z)>.02;
   session.sendSnapshot({x:c.x,y:Math.max(ground,c.y-1.65),z:c.z,yaw:c.yaw,floor,moving});
   lastTx=now;txPos={x:c.x,z:c.z,floor};
  }
  const r=session.getRemote();if(!r){ghost=null;return;}
  // Relay receives at about 1 Hz, so an ordinary screen.running step spans multiple
  // metres. Ease to the latest reported position instead of teleporting each tick.
  // Never extrapolate, and reset instantly if the friend changes floor or jumps far.
  const rel=sessionTransport==="relay",jump=rel?7.5:2.2;
  if(!ghost||ghost.floor!==r.floor||Math.hypot(ghost.x-r.x,ghost.z-r.z)>jump){
   ghost={id:"guest-on-campus",name:"Znajomy",kind:"student",role:"Gość",color:"#328c81",x:r.x,y:r.y,z:r.z,floor:r.floor,yaw:r.yaw,moving:r.moving};return;
  }
  const k=1-Math.exp(-(rel?5.5:16)*dt);for(const n of ["x","z","y"])ghost[n]+=(r[n]-ghost[n])*k;
  const angle=r.yaw-ghost.yaw;ghost.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-(rel?9:16)*dt));ghost.moving=r.moving||(rel&&Math.hypot(ghost.x-r.x,ghost.z-r.z)>.1);
 }
 function actors(){if(!ghost||state!=="connected")return player.npcs;
  // Friends often start at the identical spawn point: never draw a face over your own camera.
  const c=player.camera;if(ghost.floor===floorID()&&Math.hypot(c.x-ghost.x,c.z-ghost.z)<.43)return player.npcs;
  return [...player.npcs,ghost];
 }
 q("open").addEventListener("click",open);q("hud").addEventListener("click",open);
 q("close").addEventListener("click",()=>dlg.close());dlg.addEventListener("close",()=>{showScreen();last=performance.now();syncPlayerInput();requestFrame();if(screen.running&&!screen.modal&&(document.activeElement===document.body||!document.activeElement))canvas.focus({preventScroll:true});});
 q("host").addEventListener("click",()=>action("host"));q("join").addEventListener("click",()=>{mode="join";role="guest";state="idle";detail="";note();display();q("input").focus();});
 q("transport").addEventListener("change",()=>{if(!mode&&!busy){chooseTransport(q("transport").value);display();}});
 q("input").addEventListener("input",()=>{const v=q("input").value.trim();if(mode==="join"&&!busy){if(relaySupported()&&v.startsWith("RELAY1."))chooseTransport("relay");else if(directSupported()&&v.startsWith("KLASA1."))chooseTransport("direct");display();}q("apply").disabled=busy||!v;});
 q("apply").addEventListener("click",()=>action(role==="guest"?"join":"reply"));
 q("copy").addEventListener("click",async()=>{const out=q("output");if(!out.value)return;try{await navigator.clipboard.writeText(out.value);note("Kod skopiowany. Prześlij go prywatnie.");}catch{out.focus();out.select();note("Kod zaznaczony. Skopiuj go skrótem Ctrl+C lub z menu kopiowania.");}});
 q("play").addEventListener("click",()=>{dlg.close();if(!screen.running)go(sim.state.mode||"free");else {if(screen.modal)closeModal();canvas.focus({preventScroll:true});}});
 q("reset").addEventListener("click",reset);
 window.addEventListener("pagehide",()=>{if(session||mode)reset();});
 return {open,leave:()=>{if(session||mode)reset();},isOpen:()=>dlg.open,tick,actors,badge};
})();

$("start-btn").addEventListener("click",enterSchool);
$("study-start-btn").addEventListener("click",()=>{
 // Open the catalogue without go(): selecting an ungraded exercise must not change mode or save.
 activateSound();screen.change("start");showStudyCatalog("home");updateHUD();
});
$("free-btn").addEventListener("click",()=>go("free"));
$("facade-btn").addEventListener("click",showFacade);
$("continue-btn").addEventListener("click",()=>go(sim.state.mode||"school"));
$("menu-btn").addEventListener("click",()=>showMenu("today"));
$("atlas-btn").addEventListener("click",()=>showMenu("atlas"));
$("close-menu").addEventListener("click",()=>closeModal(true));
$("close-lesson").addEventListener("click",()=>closeModal(true));
$("interact-btn").addEventListener("click",()=>player.interact());
window.addEventListener("keydown",event=>{
 if(meetingDialog.open)return;
 if(SchoolShell.isAtlasShortcut(event,screen.view)){
  event.preventDefault();player.clearInput?.();showMenu("atlas");
 }else if(renderUnavailable&&screen.view==="play"&&event.code==="Escape"&&!event.repeat&&!event.defaultPrevented){
  event.preventDefault();showMenu("today");
 }
},{capture:true});
document.addEventListener("keydown",ev=>{
 if(meetingDialog.open||learning.handleKey(ev))return;
 if(ev.code==="Escape"&&screen.modal&&!ev.defaultPrevented){ev.preventDefault();closeModal(true);}
 screen.trapTab(ev);
});
// A static welcome, paused journal or background tab should not burn frames.
const framePump=SchoolShell.createFramePump({
 request:callback=>requestAnimationFrame(callback),cancel:id=>cancelAnimationFrame(id),
 allowed:()=>screen.running&&!pageSuspended&&!disposed&&!document.hidden&&scene.needsFrame(worldActive()),onFrame:loop
});
function requestFrame(){framePump.schedule();}
function stopFrame(){framePolicy.reset();framePump.stop();last=performance.now();}
function setRenderStatus(outcome){
 const status=$("render-status");if(!status||outcome==="deferred")return;
 const unavailable=outcome==="unavailable";
 if(unavailable&&status.hidden)status.textContent="Grafika niedostępna. Ruch zatrzymany; dziennik działa.";
 if(status.hidden===unavailable)status.hidden=!unavailable;
}
function acceptRender(outcome){
 scene.accept(outcome);setRenderStatus(outcome);
 if(outcome==="unavailable"){
  renderUnavailable=true;syncPlayerInput();stopFrame();
 }else if(outcome==="drawn"&&renderUnavailable){
  renderUnavailable=false;last=performance.now();syncPlayerInput();
 }
}
function invalidateScene(restored=false){
 scene.invalidate(restored===true);requestFrame();
}

// Exceptions get a bounded backoff; actual context loss still waits for the
// native restore event. No polling RAF or physics catch-up under either fault.
let renderFailureCount=0,renderRetryTimer=null;
function clearRenderRetry(){if(renderRetryTimer!==null)clearTimeout(renderRetryTimer);renderRetryTimer=null;}
function retryTransientRender(){
 clearRenderRetry();if(disposed||!renderFailureCount)return;
 invalidateScene(true);
}
function reportTransientRender(error){
 if(!renderFailureCount)console.error(error);
 renderFailureCount++;acceptRender("unavailable");
 clearRenderRetry();
 if(renderFailureCount<=4)renderRetryTimer=setTimeout(retryTransientRender,1000*2**(renderFailureCount-1));
 else $("render-status").textContent="Grafika zatrzymana po czterech próbach. Zmień jakość grafiki w dzienniku lub rozmiar okna, aby spróbować ponownie.";
}
function invalidateFromControls(){
 const canRetry=renderFailureCount>0;
 if(canRetry){clearRenderRetry();renderFailureCount=0;}
 invalidateScene(canRetry);
}
window.addEventListener("resize",()=>{if(!disposed){renderer.resize();invalidateFromControls();}});
canvas.addEventListener("webglcontextlost",()=>{clearRenderRetry();renderFailureCount=0;acceptRender("unavailable");});
canvas.addEventListener("webglcontextrestored",()=>{
 if(disposed)return;last=performance.now();
 // Keep motion paused until the restored renderer actually accepts a frame.
 invalidateScene(true);
});
function suspendPage(){
 stopFrame();syncPlayerInput();saveProgress();effectGate?.invalidate();sound?.silence?.();learning.pause();activityUI.pause();stopReading();
}
window.addEventListener("pagehide",e=>{
 pageSuspended=true;suspendPage();
 if(!e.persisted){
  disposed=true;clearRenderRetry();learning.disposeClassroom();disposeWorkshop();clearTimeout(toastTimer);clearTimeout(floorTimer);
  player.dispose?.();sound?.dispose?.();renderer.dispose?.();
 }
});
window.addEventListener("pageshow",()=>{
 if(disposed)return;pageSuspended=false;last=performance.now();syncPlayerInput();requestFrame();
});
document.addEventListener("visibilitychange",()=>{
 if(document.hidden){suspendPage();return;}
 last=performance.now();syncPlayerInput();requestFrame();
});
window.addEventListener("storage",e=>{
 // The simulation decides if anything has changed; do not touch camera data here.
 if(screen.running&&(e.key===null||e.key==="szkola-jutrzenka.sim.v2"||e.key==="szkola-jutrzenka.sim.v1")){
  sim.save();updateSaveStatus();
 }
});
function loop(now){
 if(!screen.running||pageSuspended||disposed||document.hidden)return;
 try{
  const dt=Math.min(.10,Math.max(0,(now-last)/1000));last=now;
  if(canInput()){player.update(dt,true);updateSteps();ambientTick(now);meeting.tick(now,dt);}
  if(scene.needsFrame(worldActive())&&framePolicy.shouldRender(now,{running:screen.running,hidden:document.hidden,paused:!worldActive(),quality:qualityPrefs,dirty:scene.dirty})){
   const renderCamera={...player.camera,floor:floorID(),renderStanding:player.getRenderStanding()};
   const actors=meeting.actors();
   let raw;try{raw=typeof renderer.renderFrame==="function"?renderer.renderFrame(renderCamera,actors,now/1000):(renderer.render(renderCamera,actors,now/1000),"drawn");}
   catch(error){reportTransientRender(error);return;}
   const outcome=raw==="drawn"||raw==="deferred"?raw:"unavailable";
   if(outcome==="drawn"){clearRenderRetry();renderFailureCount=0;}
   acceptRender(outcome);
  }
  if(worldActive()&&now-lastHUD>=180){lastHUD=now;updateHUD();meeting.badge();}
  if(worldActive()&&now-lastPoseSave>=6000){lastPoseSave=now;saveProgress();}
 }catch(error){console.error(error);toast("Nie udało się odświeżyć sceny. Otwórz dziennik lub odśwież stronę.");return;}
 requestFrame();
}
showScreen();renderer.resize();
window.SchoolGame={world,lessons,sim,player,renderer,debug:{openLesson,beginQuiz,chooseAnswer,finishLesson,showMenu,closeModal,openHomework,openPractical,showStudyCatalog,openStudyTopic},get running(){return screen.running},get modal(){return screen.modal}};
})();
