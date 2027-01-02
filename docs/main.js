(function(){
"use strict";
const $=id=>document.getElementById(id);
const world=window.SchoolWorld, lessons=window.SchoolLessons, faculty=window.SchoolFaculty;
if(!world||!lessons||!window.SchoolRenderer||!window.SchoolPlayer||!window.SchoolSim){
 const e=$("start-screen")||document.body; const p=document.createElement("p");p.textContent="Nie udało się załadować wszystkich modułów gry. Odśwież stronę.";e.appendChild(p);return;
}
const canvas=$("game"), sim=window.SchoolSim.create();
const subj=id=>lessons.subjects.find(x=>x.id===id);
const label=id=>subj(id)?.label||id||"Przerwa";
const safe=(x)=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function studentGroupDirectory(){const groups=window.SchoolWorld?.studentGroups||[];if(!groups.length)return '';
 return '<section class="student-directory" id="journal-student-groups" tabindex="-1"><h3>Uczniowie • fikcyjne grupy</h3><p class="inline-note">Przykładowy katalog wymyślonych postaci, nie prawdziwy wykaz uczniów, klas ani frekwencji. Liczby oznaczają projekty modeli. Tylko dotychczasowe postacie chodzą po grze; pozostałe obejrzysz w galerii.</p><div class="student-groups">'+groups.map(group=>'<details class="panel student-group"><summary><strong>'+safe(group.label)+'</strong><span class="student-count">'+safe(group.samples.length)+' modeli</span></summary>'+(group.homeroom?'<p class="student-homeroom">'+safe(group.homeroom)+'</p>':'')+'<ul class="student-samples">'+group.samples.map(p=>'<li><button type="button" class="secondary" data-student-model="'+safe(p.id)+'"><span>'+safe(p.alias)+'</span><small>'+ (p.active?'Postać w grze':'Podgląd modelu') +'</small></button></li>').join('')+'</ul></details>').join('')+'</div></section>';
}
const facultyText=id=>(faculty?.forSubject(id)||[]).map(t=>t.name).join(" · ");
function teacherAttribution(id,teacherKey){
 const names=facultyText(id),selected=teacherKey&&world.interactables.find(i=>i.kind==="teacher"&&i.id===teacherKey);
 return '<div class="teacher-attribution"><span class="faculty-role">Prowadzący przedmiot</span><strong>'+safe(names||"Brak przypisania w wykazie")+'</strong>'+(selected?'<span class="teacher-symbolic-label">Wybrana postać • '+safe(selected.staffName)+'</span>':'')+'<small>Przydział przedmiotów dotyczy symulacji.</small></div>';
}
function facultyDirectory(){
 if(!faculty)return "";
 const roles=lessons.subjects.map(s=>'<article class="faculty-card"><strong>'+safe(s.label)+'</strong><span class="faculty-role">'+safe(facultyText(s.id)||"Brak potwierdzonego przypisania")+'</span></article>').join("");
 const director=faculty.staff.find(p=>p.routeKey==='alfa');
 const people=faculty.staff.map(p=>'<article class="faculty-card"><strong>'+safe(p.name)+'</strong><span class="faculty-role">'+safe(p.role)+'</span></article>').join("");
 return '<section class="faculty-section" aria-label="Kadra szkoły"><h3 id="journal-faculty" tabindex="-1">Kadra i przedmioty</h3>'+(director?directorCard(director):'')+'<div id="teacher-shortcuts"  class="action-row"></div><p class="source-note">Nazwiska i zajęcia według <a href="'+safe(faculty.source)+'" target="_blank" rel="noopener noreferrer">wykazu PSP nr 3 w Rudniku nad Sanem</a>. Plan dnia i rozmowy są fikcyjne.</p><div class="faculty-grid">'+roles+'</div><details id="faculty-list"><summary>Pełny wykaz kadry ('+faculty.staff.length+')</summary><label class="staff-search">Szukaj w wykazie<input id="staff-search" type="search" placeholder="Nazwisko, przedmiot lub funkcja"></label><p id="staff-count" role="status"></p><div class="faculty-grid">'+people+'</div></details></section>';
}
const button=(txt,fn,classes="secondary",parent)=>{const b=document.createElement("button");b.type="button";b.className=classes;b.textContent=txt;b.addEventListener("click",fn);if(parent)parent.appendChild(b);return b;};
let running=false,modal=null,activeLesson=null,quest=null,toastTimer,focusReturn=null,rendered=false,last=performance.now(),lastHUD=0,selectedTarget=null,gymWorkshop=null,voiceDialogue=null;
let classroomSession=null, classroomTimer=null;
// Only choose a conservative first-run default; an explicit preference always wins.
const qualityNames={eco:"Eco · słabszy komputer",balanced:"Zrównoważona",high:"Wysoka jakość"};
const qualityNotes={eco:"Limit 30 kl./s, mniejsza rozdzielczość i tańsze efekty. Polecany przy zacinaniu.",balanced:"Limit 60 kl./s, szczegółowa scena z dopasowaniem rozdzielczości.",high:"Limit 90 kl./s, więcej szczegółów. Dla wydajniejszych komputerów."};
const validQuality=v=>Object.prototype.hasOwnProperty.call(qualityNames,v);
function initialQuality(){try{const n=window.navigator||{};if((Number(n.deviceMemory)>0&&Number(n.deviceMemory)<=4)||(Number(n.hardwareConcurrency)>0&&Number(n.hardwareConcurrency)<=4))return "eco";}catch{}return "balanced";}
let muted=false,soundVolume=.75,ambientSound=true,voiceAnnouncements=false,classroomRate=9,autoAdvance=false,controlPrefs={},qualityPrefs=initialQuality(),motionPrefs=null,poseCache=null,lastPoseSave=0,explicitQuality=false,adaptivePrefs=true,fpsPrefs=false,npcVoices=true,ambientVoices=true,voiceVolume=.85,npcSubtitles=true;
let fpsSampleStart=null,fpsFrames=0,lastFPS=null;
try {const s=JSON.parse(localStorage.getItem("jutrzenkaOptions")||"{}");muted=!!s.muted;ambientSound=s.ambientSound!==false;voiceAnnouncements=s.voiceAnnouncements===true;classroomRate=[1,3,9].includes(s.classroomRate)?s.classroomRate:9;soundVolume=Number.isFinite(s.soundVolume)?Math.max(0,Math.min(1,s.soundVolume)):.75;autoAdvance=!!s.autoAdvance;controlPrefs=typeof s.controls==="object"&&s.controls?s.controls:{};if(validQuality(s.quality)){qualityPrefs=s.quality;explicitQuality=true;}adaptivePrefs=s.adaptiveResolution!==false;fpsPrefs=s.showFPS===true;npcVoices=s.npcVoices!==false;ambientVoices=s.ambientVoices!==false;voiceVolume=Number.isFinite(s.voiceVolume)?Math.max(0,Math.min(1,s.voiceVolume)):.85;npcSubtitles=s.npcSubtitles!==false;motionPrefs=typeof s.reducedMotion==="boolean"?s.reducedMotion:null;poseCache=JSON.parse(localStorage.getItem("jutrzenkaPose")||"null");}catch{}
function prefs(){try{localStorage.setItem("jutrzenkaOptions",JSON.stringify({muted,soundVolume,ambientSound,voiceAnnouncements,classroomRate,autoAdvance,controls:controlPrefs,quality:qualityPrefs,reducedMotion:motionPrefs,adaptiveResolution:adaptivePrefs,showFPS:fpsPrefs,npcVoices,ambientVoices,voiceVolume,npcSubtitles}));}catch{}}
const sound=window.SchoolAudio?.create?.();
let voiceStateCache=null;
const PARTY_CHEER_MS=10800;
let partyGatherUntil=0,partySpeechUntil=0,partyCheerStarted=-Infinity,partyAudioAllowed=false,partyWasCheering=false,partyWasSpeaking=false,partyDirector=null;
const partyAnnouncements=window.SchoolNewYearAnnouncements?.create?.();
function partySpeechActive(){return performance.now()<partySpeechUntil;}
function partyCheerActive(now=performance.now()){return now-partyCheerStarted<PARTY_CHEER_MS;}
function partyEventSpeaking(){return partySpeechActive()||partyCheerActive()||!!partyAnnouncements?.status?.().playing;}
function eventSpeech({demo=false,offsetSec=0}={}){
 const offset=Math.max(0,Math.min(60,Number(offsetSec)||0));partyGatherUntil=Math.max(partyGatherUntil,performance.now()+300000);partySpeechUntil=performance.now()+(60-offset)*1000;partyCheerStarted=-Infinity;stopNPCSpeech();
 partyAnnouncements?.start?.("speech",{offsetSec:offset,allowed:(demo||partyAudioAllowed)&&npcVoices&&!muted&&soundVolume>0&&voiceVolume>0&&!document.hidden,level:soundVolume*voiceVolume});
}
function eventCelebrate({demo=false}={}){
 partyGatherUntil=Math.max(partyGatherUntil,performance.now()+300000);partySpeechUntil=0;partyCheerStarted=performance.now();stopNPCSpeech();rendered=false;
 partyAnnouncements?.start?.("cheer",{allowed:(demo||partyAudioAllowed)&&npcVoices&&!muted&&soundVolume>0&&voiceVolume>0&&!document.hidden,level:soundVolume*voiceVolume});
}
function updatePartyActors(now,st){
 // The first voice/cheer and its ducking remain 10.8 s. The remaining
 // visual finale has its own lifecycle, including early dismissal.
 const cheering=!!st?.celebrating,speech=now<partySpeechUntil,age=Number.isFinite(st?.celebrationElapsedSec)?st.celebrationElapsedSec:0;
 if(!cheering&&!speech&&!partyWasCheering&&!partyWasSpeaking)return;
 const changed=cheering!==partyWasCheering;partyWasCheering=cheering;partyWasSpeaking=speech;if(changed)rendered=false;
 const director=partyDirector||(partyDirector=player.npcs.find(n=>n.kind==="teacher"&&/dyrektor/i.test(n.role||"")));
 const speechActor=world.concertHall&&!director?.partyPresent?player.npcs.find(n=>n.stageOnly&&n.performerRole==="host")||director:director;
 for(const a of player.npcs){
  // The host and the fictional pupils/cast celebrate; do not single out or
  // imitate real teaching staff. All movement remains in the generic rig.
  const leader=a.id==="canteen-worker";
  const participant=leader||a.stageOnly===true||a.kind==="student"||a.partyRole==="dance"||(!a.kind&&/ucze[nń]|uczennic/i.test(a.role||""));
  const venue=world.concertHall?.bounds;
  const present=!venue||a.stageOnly===true||a.concertAudience===true||a.partyPresent===true&&a.floor===0&&a.x>=venue.minX&&a.x<=venue.maxX&&a.z>=venue.minZ&&a.z<=venue.maxZ;
  if(cheering&&participant&&present){
   if(!a.celebrating){let seed=0;for(const c of String(a.id||''))seed=(seed*31+c.charCodeAt(0))>>>0;
    a.celebrateLeader=leader;a.celebrateDelay=leader?0:(seed%9)*.045;}
   a.celebrating=true;a.celebrateAge=age;
  }else if(a.celebrating){a.celebrating=false;a.celebrateAge=0;a.celebrateLeader=false;a.celebrateDelay=0;}
  if(a===speechActor&&speech){a.partySpeech=true;a.speaking=true;a.talkAmount=.87;}else if(a.partySpeech){a.partySpeech=false;a.speaking=false;a.talkAmount=0;}
 }
}

const npcVoice=window.SchoolNPCVoice?.create?.({onState:state=>{voiceStateCache=state;refreshVoiceStatus(state);}});
let dialogueScene=null;
const narratorActor={id:"school-narrator",kind:"narrator",role:"Narrator"};
function refreshVoiceStatus(nextState){
 const el=$("npc-voice-status"),state=nextState?.supported!==undefined?nextState:voiceStateCache||npcVoice?.status?.();
 if(!el)return;
 el.textContent=!state?.supported?"Głosy nieobsługiwane w tej przeglądarce. Napisy pozostają dostępne.":muted||soundVolume===0||voiceVolume===0?"Mowa jest wyciszona.":!state.unlocked?"Kliknij „Przetestuj głos”, aby odblokować audio.":state.clipsSupported?"Polskie nagrania postaci są gotowe. Dodatkowe odpowiedzi: lokalny syntezator, jeśli dostępny.":state.localVoiceCount?"Dostępny lokalny polski syntezator.":"Brak polskiego głosu. Pozostają napisy.";
}
function syncVoiceVolume(){npcVoice?.setVolume?.(muted?0:soundVolume*voiceVolume);refreshVoiceStatus();}
function stopNPCSpeech(){dialogueScene?.stop?.(performance.now());npcVoice?.stop?.();hideNPCCaption();}
function hideNPCCaption(){const el=$("npc-caption");if(el)el.hidden=true;}
function speakNPC(text,actor,priority="direct",onEnd,force=false){
 if(partyEventSpeaking()||(!force&&!npcVoices&&priority!=="narration"))return false;
 if(muted||soundVolume===0||voiceVolume===0||document.hidden)return false;
 if(voiceDialogue?.listening)voiceDialogue.cancel();
 if(priority==="direct")npcVoice?.stop?.("direct");else if(priority==="narration")npcVoice?.stop?.("narration");
 return npcVoice?.say?.({text,actor:actor||narratorActor,priority,volume:1,onEnd})||false;
}
function actorFor(item,kind="student"){
 return player?.npcs?.find(a=>a.id===item?.npcId||a.id===item?.id)||{id:item?.npcId||item?.id||("fictional-"+kind),kind:item?.kind==="teacher"?"teacher":kind,subjects:Array.isArray(item?.subjects)?item.subjects:[],role:item?.role||""};
}
function teacherFor(subjectId,teacherKey){
 const t=teacherKey&&player?.npcs?.find(a=>a.id===teacherKey);
 return t||player?.npcs?.find(a=>a.kind==="teacher"&&a.subjects?.includes(subjectId))||{id:"teacher-subject-"+(subjectId||"school"),kind:"teacher"};
}
// Only the fictional role and stable game ID enter the dialogue system. Never
// pass staff names, camera coordinates, group membership or the player save.
function conversationKind(actor){
 if(!actor)return "adult";
 const id=actor?.id,kind=actor?.kind,role=String(actor?.role||"");
 if(id==="fictional-chaplain"||kind==="chaplain")return "chaplain";
 if(id==="teacher-alfa"||kind==="director")return "director";
 if(id==="canteen-worker")return "canteen";
 if(kind==="teacher"||/^nauczyciel/i.test(role))return "teacher";
 if(kind==="adult"||kind==="staff"||kind==="cleaner"||/opiekun|pracowni[kc]|sprząt/i.test(role))return "adult";
 return "student"; // Earlier versions did not set a kind on school-club pupils.
}
function greetActor(actor,context="corridor"){
 const k=conversationKind(actor),role=k==="teacher"||k==="director"?"teacher":k==="student"?"student":"staff-alone";
 return window.SchoolDialogueContent?.greeting?.(role,context,actor?.id)||"Dzień dobry! Wybierz temat rozmowy.";
}
window.SchoolNPCSpeak=Object.freeze({
 preview(actor){npcVoice?.unlock?.();return speakNPC(greetActor(actor,"general"),actor,"direct",undefined,true);},
 isSpeaking(id){const st=voiceStateCache;return st?.speaking&&st.priority==="direct"&&st.actorId===id;},
 stopPreview(){npcVoice?.stop?.("direct");}
});
syncVoiceVolume();
sound?.setMuted(muted);sound?.setVolume(soundVolume);
function activateSound(){partyAudioAllowed=true;npcVoice?.unlock?.();return sound&&!muted?Promise.resolve(sound.unlock()).catch(()=>false):Promise.resolve(false);}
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
 range.addEventListener("input",()=>{soundVolume=Number(range.value)/100;sound?.setVolume(soundVolume);syncVoiceVolume();out.textContent=range.value+"%";prefs();refresh();});
 const actions=document.createElement("div");actions.className="action-row";host.append(actions);
 const mute=button(muted?"Włącz dźwięk":"Wycisz dźwięk",()=>{muted=!muted;sound?.setMuted(muted);syncVoiceVolume();if(muted)stopReading();prefs();mute.textContent=muted?"Włącz dźwięk":"Wycisz dźwięk";if(!muted)activateSound();refresh();},"secondary",actions);
 button("Przetestuj dźwięk",async()=>{if(!sound){refresh();return;}muted=false;if(soundVolume===0){soundVolume=.75;range.value=75;out.textContent="75%";sound.setVolume(soundVolume);}sound.setMuted(false);syncVoiceVolume();mute.textContent="Wycisz dźwięk";prefs();try{await sound.unlock();sound.play("test");refresh();}catch{refresh();}},"primary",actions);
 const ambientLabel=document.createElement("label");ambientLabel.className="control-field";const ambientToggle=document.createElement("input");ambientToggle.type="checkbox";ambientToggle.checked=ambientSound;ambientToggle.addEventListener("change",()=>{ambientSound=ambientToggle.checked;prefs();});ambientLabel.append(ambientToggle,document.createTextNode("Subtelne odgłosy otoczenia"));host.append(ambientLabel);
 const voiceLabel=document.createElement("label");voiceLabel.className="control-field";const voiceToggle=document.createElement("input");voiceToggle.type="checkbox";voiceToggle.checked=voiceAnnouncements;voiceToggle.addEventListener("change",()=>{voiceAnnouncements=voiceToggle.checked;if(!voiceAnnouncements)stopReading();prefs();});voiceLabel.append(voiceToggle,document.createTextNode("Czytaj komunikaty szkolne (głos syntetyczny, jeśli dostępny)"));host.append(voiceLabel);
 const voicesTitle=document.createElement("h3");voicesTitle.textContent="Głosy i rozmowy postaci";host.append(voicesTitle);
 const vstatus=document.createElement("p");vstatus.id="npc-voice-status";vstatus.className="audio-status";vstatus.setAttribute("role","status");host.append(vstatus);
 function voiceCheck(labelText,checked,change){const row=document.createElement("label");row.className="control-field";const checkbox=document.createElement("input");checkbox.type="checkbox";checkbox.checked=checked;checkbox.setAttribute("aria-label",labelText);checkbox.addEventListener("change",()=>{change(checkbox.checked);prefs();refreshVoiceStatus()});row.append(checkbox,document.createTextNode(labelText));host.append(row);}
 voiceCheck("Głosy postaci",npcVoices,v=>{npcVoices=v;if(!v){npcVoice?.stop?.("ambient");npcVoice?.stop?.("direct");}const ctl=$("launch-npc-voices");if(ctl)ctl.checked=v;});
 voiceCheck("Rozmowy na korytarzach",ambientVoices,v=>{ambientVoices=v;if(!v){dialogueScene?.stop?.(performance.now());hideNPCCaption();}});
 voiceCheck("Napisy rozmów",npcSubtitles,v=>{npcSubtitles=v;if(!v)hideNPCCaption();});
 const vl=document.createElement("label");vl.className="sound-control";vl.textContent="Głośność głosów";const vr=document.createElement("input");vr.type="range";vr.min="0";vr.max="100";vr.step="5";vr.value=Math.round(voiceVolume*100);vr.setAttribute("aria-label","Głośność głosów");const vo=document.createElement("output");vo.textContent=vr.value+"%";vl.append(vr,vo);host.append(vl);vr.addEventListener("input",()=>{voiceVolume=Number(vr.value)/100;vo.textContent=vr.value+"%";syncVoiceVolume();prefs();});
 const voiceActions=document.createElement("div");voiceActions.className="action-row";host.append(voiceActions);
 button("Przetestuj głos",()=>{npcVoice?.unlock?.();if(muted){muted=false;sound?.setMuted?.(false);mute.textContent="Wycisz dźwięk";}if(soundVolume===0){soundVolume=.75;range.value=75;out.textContent="75%";sound?.setVolume?.(soundVolume);}if(voiceVolume===0){voiceVolume=.85;vr.value=85;vo.textContent="85%";}syncVoiceVolume();prefs();speakNPC("Głos postaci działa. Do zobaczenia na szkolnym korytarzu!",{id:"voice-demo",kind:"adult"},"direct",refreshVoiceStatus,true);refreshVoiceStatus();},"primary",voiceActions);
 button("Zatrzymaj głos",()=>{stopNPCSpeech();refreshVoiceStatus()},"secondary",voiceActions);
 const note=document.createElement("p");note.className="source-note";note.textContent="Głosy są fikcyjne, syntetyczne. Nie nagrywamy rozmów i nie imitujemy rzeczywistych osób. Nagrania: lokalny Piper; dane głosu bazowego Hi-Fi TTS (reader 92) CC BY 4.0, OHF Voice CC0. ";const credit=document.createElement("a");credit.href=window.SchoolNPCClipData?"https://www.openslr.org/109/":"voices/CREDITS.txt";credit.textContent="Źródła i licencje głosów";credit.target="_blank";credit.rel="noopener noreferrer";note.append(credit);host.append(note);
 refreshVoiceStatus();refresh();
}
let nextAmbientAt=0;
function ambientTick(now){
 if(!running||modal||galleryOpen()||party?.isOpen?.()||$("mp-dialog")?.open||document.hidden||muted||!ambientSound||soundVolume===0){nextAmbientAt=now+3500;return;}
 if(now<nextAmbientAt)return;
 const room=currentRoom(),p=player.camera;const outdoors=!room&&floorID()===0&&p.z<0;const kind=outdoors?"ambienceOutdoor":!room||/korytarz|hol|przejście|schody/i.test(room.label)?"ambienceHall":"ambienceClass";
 sound?.play(kind);nextAmbientAt=now+5500+Math.random()*5500;
}
function updateSteps(){const p=world.physical?world.physical(player.camera):player.camera;if(previousPosition&&canInput()){const d=Math.hypot(previousPosition.x-p.x,previousPosition.z-p.z);if(d<.6){footDistance+=d;if(footDistance>.82){footDistance=0;stepSound()}}else footDistance=0;}else footDistance=0;previousPosition={x:p.x,z:p.z};}
function toast(text){const el=$("toast");el.textContent=text;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3200);}
let renderer;
try {renderer=SchoolRenderer.create(canvas,world);}catch(error){console.error(error);toast("Nie udało się uruchomić grafiki 3D.");return;}
const galleryDialog=$("character-gallery");
const galleryOpen=()=>!!galleryDialog?.open;
const party=window.SchoolNewYearParty?.create?.({
 trackTitles:["Korytarz disco","Północny błysk","Trójka odlicza"],onSpeech:eventSpeech,onCelebrate:eventCelebrate,
 getShowCueStatus:()=>player.getDigitalShowCueStatus?.(),
 canShowView:()=>running&&nearConcert()&&!modal&&!galleryOpen()&&!meeting.isOpen(),
 onShowView(view){
  if(!running||!nearConcert()||modal||galleryOpen()||meeting.isOpen())return false;
  const roof=world.concertHall?.roofOpening,stage=world.concertHall?.stage;
  if(!roof||!player.aimAt)return false;
  // The actual view is from wherever the player chose to stand. No camera
  // rails, translation, teleport or automatic steering; mouse/pad still work.
  const x=(roof.minX+roof.maxX)*.5,z=(roof.minZ+roof.maxZ)*.5+2.7;
  const ok=view==='stage'?player.aimAt(0,3.8,stage?.minZ??79.2):player.aimAt(x,15.7,z);
  if(ok){rendered=false;canvas.focus({preventScroll:true});}return ok;
 },
 onHallDemo(){if(!running||!nearConcert())return false;partyGatherUntil=Math.max(partyGatherUntil,performance.now()+300000);return true;},
 onOpen(){partyAudioAllowed=true;player.clearInput?.();releasePointer();stopNPCSpeech();rendered=false;},
 onClose(){rendered=false;if(running&&!modal)canvas.focus({preventScroll:true});},
 onJoin(){partyGatherUntil=Math.max(partyGatherUntil,performance.now()+300000);if(modal)closeModal();if(!running)go("free");const station=world.interactables.find(p=>p.id===(world.concertHall?.stationId||"apel"));if(station){selectedTarget=station;updateHUD();toast(world.concertHall?"Wielka hala koncertowa · przytrzymaj G, aby dojść tam pieszo.":"Sylwester w sali gimnastycznej. Przytrzymaj G, aby dojść do imprezy.");}}
});
function openParty(opener){if(!party)return;party.open(opener);}
let aerial=null;
const canInput=()=>!aerial&&running&&!modal&&!$("mp-dialog")?.open&&!galleryOpen()&&!party?.isOpen?.();
const player=SchoolPlayer.create(canvas,world,{onInteract:interact,onToiletAction:toiletAction,onPause:()=>{if(!running)return;if(modal)closeModal();else showMenu();},onToast:toast,canInput});
player.setSettings?.(controlPrefs);
const concertShow=window.SchoolConcertShow?.create?.({world,onCue:cue=>{if(cue?.text&&!party?.status?.().local&&!partyEventSpeaking())toast(cue.text);}});
const concertAudience=window.SchoolConcertAudience?.create?.(player.npcs);
const campusDialogueActors=player.npcs.filter(n=>!n.stageOnly&&!n.ambientDisabled&&!n.concertAudience);
dialogueScene=window.SchoolDialogueScene?.create?.({
 content:window.SchoolDialogueContent,
 onTurn(turn){
  const caption=$("npc-caption");
  if(caption&&npcSubtitles){caption.hidden=false;const who=$("npc-caption-speaker"),body=$("npc-caption-text");if(who)who.textContent=(turn.actor?.name||turn.actor?.staffName||"Postać w szkole")+(turn.actor?.cohortLabel?" · "+turn.actor.cohortLabel:"");if(body)body.textContent=turn.text;}
  if(npcVoices&&!muted&&soundVolume>0&&voiceVolume>0){
   npcVoice?.say?.({text:turn.text,actor:turn.actor,priority:"ambient",volume:turn.volume,onEnd:reason=>{if(reason==="end")dialogueScene?.finishTurn?.(turn.token,performance.now());}});
  }
 },
 onStop(){hideNPCCaption();npcVoice?.stop?.("ambient");}
});
const startVoices=$("launch-npc-voices");if(startVoices){startVoices.checked=npcVoices;startVoices.addEventListener("change",()=>{npcVoices=startVoices.checked;if(!npcVoices){npcVoice?.stop?.("ambient");npcVoice?.stop?.("direct");}prefs();});}
$("launch-voice-test")?.addEventListener("click",()=>{npcVoice?.unlock?.();if(muted){muted=false;sound?.setMuted?.(false);}if(soundVolume===0){soundVolume=.75;sound?.setVolume?.(soundVolume);}if(voiceVolume===0)voiceVolume=.85;syncVoiceVolume();prefs();speakNPC("Głos postaci działa. Do zobaczenia na szkolnym korytarzu!",{id:"voice-demo",kind:"adult"},"direct",reason=>{if(reason==="unavailable"||reason==="unsupported")toast("Dźwięk nie jest dostępny. Sprawdź głośność przeglądarki.");},true);});
const framePolicy=SchoolFramePolicy.create();
if(!explicitQuality&&/Canvas/i.test(renderer.mode||""))qualityPrefs="eco";
renderer.setQuality?.(qualityPrefs);
renderer.setAdaptiveResolution?.(adaptivePrefs);
document.documentElement.dataset.quality=qualityPrefs;
function resetFPS(){fpsSampleStart=null;fpsFrames=0;lastFPS=null;}
function refreshFPSBadge(){const badge=$("perf-hud");if(!badge)return;badge.hidden=!fpsPrefs;badge.textContent=lastFPS===null?"FPS · pomiar…":lastFPS+" FPS · "+qualityNames[qualityPrefs];}
function sampleFPS(now){if(fpsSampleStart===null){fpsSampleStart=now;fpsFrames=0;return;}fpsFrames++;if(now-fpsSampleStart>=1200){lastFPS=Math.round(fpsFrames*1000/(now-fpsSampleStart));fpsSampleStart=now;fpsFrames=0;refreshFPSBadge();}}
function applyQuality(next){if(!validQuality(next))return;qualityPrefs=renderer.setQuality?.(next)||next;explicitQuality=true;renderer.setAdaptiveResolution?.(adaptivePrefs);document.documentElement.dataset.quality=qualityPrefs;rendered=false;resetFPS();refreshFPSBadge();prefs();}
function graphicsControl(host,compact=false){
 if(!host||!renderer.setQuality)return;
 host.replaceChildren();
 const label=document.createElement("label");label.className=compact?"launch-quality-label":"panel control-field";label.textContent="Jakość grafiki";
 const select=document.createElement("select");select.setAttribute("aria-label","Jakość grafiki");
 for(const [value,name] of Object.entries(qualityNames)){const opt=document.createElement("option");opt.value=value;opt.textContent=name;select.append(opt);}
 select.value=qualityPrefs;label.append(select);host.append(label);
 const note=document.createElement("p");note.className="graphics-quality-note";host.append(note);
 let toggle=null,check=null;
 if(!compact&&renderer.setAdaptiveResolution){toggle=document.createElement("label");toggle.className="panel control-field";check=document.createElement("input");check.type="checkbox";check.checked=adaptivePrefs;toggle.append(check,document.createTextNode("Automatycznie dostosowuj rozdzielczość"));host.append(toggle);check.addEventListener("change",()=>{adaptivePrefs=check.checked;renderer.setAdaptiveResolution(adaptivePrefs);rendered=false;prefs();update();});}
 if(!compact){const fpsLabel=document.createElement("label");fpsLabel.className="panel control-field";const fpsCheck=document.createElement("input");fpsCheck.type="checkbox";fpsCheck.checked=fpsPrefs;fpsLabel.append(fpsCheck,document.createTextNode("Pokaż licznik FPS podczas gry"));host.append(fpsLabel);fpsCheck.addEventListener("change",()=>{fpsPrefs=fpsCheck.checked;refreshFPSBadge();prefs();});}
 function update(){select.value=qualityPrefs;note.textContent=qualityNotes[qualityPrefs]+(compact?"":" Tryb: "+(renderer.mode||"3D")+". Rozdzielczość sceny: "+canvas.width+" × "+canvas.height+(lastFPS===null?"":". Ostatni pomiar: "+lastFPS+" FPS")+".");if(check){check.checked=adaptivePrefs;check.disabled=qualityPrefs==="high";}}
 select.addEventListener("change",()=>{applyQuality(select.value);update();if(!compact){graphicsControl($("launch-graphics"),true);toast("Wybrano: "+qualityNames[qualityPrefs]);}});update();
}
graphicsControl($("launch-graphics"),true);refreshFPSBadge();
renderer.setReducedMotion?.(motionPrefs);
player.setReducedMotion?.(motionPrefs);
if(sim.persistence==="saved"&&poseCache)player.restorePose?.(poseCache);
function savePose(){if(!running||!player.getPose)return;try{localStorage.setItem("jutrzenkaPose",JSON.stringify(player.getPose()));}catch{}}
function saveProgress(){sim.save();savePose();}

function phase(){return sim.state.phase;}
function current(){return sim.current();}
function formatGrade(x){return typeof x==="number"?String(x):String(x??"—");}
function currentRoom(){const p=player.camera;return (world.rooms||[]).find(r=>Math.abs(p.x-r.x)<=r.w/2&&Math.abs(p.z-r.z)<=r.d/2);}
function floorID(){return player.getFloor?.()??0;}
function floorName(id=floorID()){return (world.floorZones||[]).find(f=>f.id===id)?.label||(id===1?"Piętro 1":"Parter");}
function locationText(){const p=player.camera,play=world.interactables.find(i=>i.kind==="playground");if(play&&floorID()===0&&Math.hypot(p.x-play.x,p.z-play.z)<=play.radius+1.5)return "Plac zabaw";const r=currentRoom();if(r)return r.label;return floorID()===0&&p.z<0?"Dziedziniec":"Korytarz";}
function showScreen(){
 $("start-screen").hidden=!(!running);
 $("hud").hidden=!running;
 const isTouch=matchMedia("(pointer:coarse)").matches||navigator.maxTouchPoints>0;
 $("touch-pad").hidden=!(canInput()&&isTouch);
 if(!running){$("interact-hint").hidden=true;const st=sim.getStats();$("continue-btn").hidden=!(st.completedCount||st.xp||sim.state.day>1||sim.state.period>0||sim.persistence==="saved");$("start-btn").hidden=!$("continue-btn").hidden;}
}
function setHUDText(el,value){if(el.textContent!==value)el.textContent=value;}
function updateHUD(){
 if(!running)return;
 const s=sim.state,c=current();
 renderer.setDaylight?.(s.mode==="free"?"10:30":c?.time||"12:35");
 player.setTeachingSubject?.(s.mode==="school"&&phase()==="lesson"?c?.subject||null:null);
 setHUDText($("day-label"),"Dzień "+s.day);
 setHUDText($("floor-label"),floorName());
 setHUDText($("time-label"),s.mode==="free"?"Swobodna gra":(c?.time||"Koniec lekcji"));
 setHUDText($("xp-label"),(s.xp??0)+" XP");
 setHUDText($("location-label"),locationText());
 if(modal){const hint=$("interact-hint");if(!hint.hidden)hint.hidden=true;return;}
 let goal=s.mode==="free"?"Odkrywaj szkołę i wybieraj lekcje":phase()==="break"?(c?.breakTitle||"Przerwa")+(c?.durationMinutes?" • "+c.durationMinutes+" min":"")+" — odpocznij lub przejdź dalej":phase()==="done"?"Dzień zakończony — zobacz dziennik":c?"Następna lekcja: "+label(c.subject):"Lekcje zakończone";
 const target=player.getFreeSeat?.()?null:selectedTarget||(s.mode==="school"&&phase()==="lesson"&&c?world.interactables.find(i=>i.kind==="lesson"&&i.subject===c.subject):null);
 player.setNavigationTarget?.(target);
 if(target){
 if(player.getNear()?.id!==target.id){const route=modal?null:player.getRoute?.(target);
 const next=route?.next;goal=selectedTarget?"Cel: "+target.label:goal;
 if(route?.needsStairs){goal+=" • "+(route.via?.label||"Schody");if(player.getNear()?.id===route.via?.id){goal="E · "+route.via.label;}}
 if(next&&Number.isFinite(route.distance)){const dir=Math.atan2(next.x-player.camera.x,next.z-player.camera.z)-player.camera.yaw;const norm=Math.atan2(Math.sin(dir),Math.cos(dir));const marker=Math.abs(norm)<.5?"prosto":Math.abs(norm)>2.35?"zawróć":norm>0?"w prawo":"w lewo";goal+=" • "+Math.ceil(route.distance)+" m · "+marker;}
 else goal+=" • szukaj oznaczeń sali";}else goal="E · "+target.label;}
 const seated=player.getFreeSeat?.(),toiletSeated=seated?.kind==="toilet";
 setHUDText($("goal-label"),toiletSeated?"Siedzisz • E wstań / F skorzystaj":seated?"Siedzisz • E / F, aby wstać":goal);
 const near=canInput()?player.getNear():null;
 $("goal-label").closest(".goal-chip")?.classList.toggle("is-teacher",target?.kind==="teacher"||near?.kind==="teacher");
 $("interact-btn").classList.toggle("is-teacher",near?.kind==="teacher");
 const hint=$("interact-hint");if(hint.hidden!==!near)hint.hidden=!near;
 const quick=$("toilet-use");
 if(quick){const visible=!!near&&toiletSeated;if(quick.hidden===visible)quick.hidden=!visible;if(visible){if(quick.disabled!==!!seated.used)quick.disabled=!!seated.used;setHUDText(quick,seated.used?"Gotowe":"F • Skorzystaj");}}
 if(near){
 const btn=$("interact-btn"),nearLabel=near.label+(near.cohortLabel?" · "+near.cohortLabel:"");setHUDText(btn,"E · "+nearLabel);
 const prompt="Wejdź w interakcję: "+nearLabel;if(btn.getAttribute?.("aria-label")!==prompt)btn.setAttribute("aria-label",prompt);
 }
}
function releasePointer(){try{if(document.pointerLockElement)document.exitPointerLock();}catch{}}
let chaplainScene=null;
function disposeWorkshop(){
 gymWorkshop?.destroy();gymWorkshop=null;voiceDialogue?.destroy?.();voiceDialogue=null;
 const scene=chaplainScene;chaplainScene=null;
 if(typeof scene==="function")scene();else scene?.dispose?.();
}
function openChaplainScene(){
 if(!running||!window.SchoolChaplainScene?.mount)return;
 activeLesson=null;quest=null;showModal("lesson");
 const host=$("lesson-content");host.replaceChildren();
 chaplainScene=window.SchoolChaplainScene.mount(host,{onClose:closeModal,muted:muted||soundVolume===0,reducedMotion:!!player.getReducedMotion?.()?.effective});
}
function mountFreeConversation(host,actor){
 if(!host||typeof host.querySelector!=="function"||!window.SchoolFreeDialogue?.mount)return;
 voiceDialogue?.destroy?.();
 const id=String(actor?.id||"fictional-adult"),kind=conversationKind(actor);
 const subjects=(Array.isArray(actor?.subjects)?actor.subjects:[]).filter(s=>typeof s==="string"&&/^[a-z][a-z-]{0,32}$/.test(s)).slice(0,8);
 voiceDialogue=window.SchoolFreeDialogue.mount(host,{actor:{id,kind,subjects},prepare:stopNPCSpeech,speak:(text,speaker,onEnd,force)=>speakNPC(text,speaker,"direct",onEnd,force===true)});
}
function showModal(which){if(!running)return;stopNPCSpeech();disposeClassroom();disposeWorkshop();clearTimeout(toastTimer);$("toast").hidden=true;player.clearInput?.();releasePointer();focusReturn=document.activeElement;modal=which;$("lesson-modal").hidden=which!=="lesson";$("menu-modal").hidden=which!=="menu";$("interact-hint").hidden=true;showScreen();requestAnimationFrame(()=>$(which==="lesson"?"close-lesson":"close-menu")?.focus({preventScroll:true}));}
function closeModal(){if(!modal)return;stopNPCSpeech();disposeClassroom();disposeWorkshop();player.clearInput?.();modal=null;$("lesson-modal").hidden=true;$("menu-modal").hidden=true;activeLesson=null;quest=null;showScreen();updateHUD();canvas.focus({preventScroll:true});}
function go(mode){activateSound();running=true;sim.setMode(mode);showScreen();canvas.focus({preventScroll:true});updateHUD();toast(mode==="free"?"Swobodna eksploracja. Wybierz zajęcia w dowolnej sali.":phase()==="break"?"Witaj ponownie, Gracz! Trwa przerwa.":phase()==="done"?"Dzień zakończony. Możesz rozpocząć kolejny w dzienniku.":"Witaj, Gracz! Kieruj się na kolejną lekcję.");chime("bell");}
function enterSchool(){go("school");}
function showExterior(x,z,yaw,pitch,label){if(modal)closeModal();if(!running)go(sim.state.mode||"school");const restored=player.restorePose?.({x,z,yaw,pitch});if(!restored?.restored)player.setRoom(x,z,yaw);selectedTarget=null;rendered=false;updateHUD();saveProgress();toast(label);}
function showFacade(){showExterior(-1.6,-24.47,.06,.105,"Widok z chodnika naprzeciwko szkoły.");}
function schedule(){
 const list=sim.getSchedule()||[], s=sim.state;
 return list.map((l,i)=>`<li class="${i===s.period&&s.phase==="lesson"?"current":""}"><span>${safe(l.time)}</span><strong>${safe(label(l.subject))}</strong><small>${safe(facultyText(l.subject)||"Brak potwierdzonego przypisania")}</small></li>`).join("");
}
function dayTimelineHTML(){
 const events=sim.getDayEvents?.();if(!Array.isArray(events)||!events.length)return "";
 const statuses={optional:"Dla chętnych",past:"Minęło",current:"Teraz",upcoming:"Przed Tobą",paused:"Tryb swobodny"};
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
function showMenu(){if(!running)return;activeLesson=null;quest=null;showModal("menu");const stats=sim.getStats(), s=sim.state, m=$("menu-content"),c=current();
 const grades=(stats.grades||s.grades||[]);let rows=grades.length?grades.slice(-16).reverse().map(g=>`<li><strong>${safe(label(g.subject))}</strong><span>Ocena ${safe(formatGrade(g.grade??g.value))}</span><small>${safe(g.correct??"")} / ${safe(g.total??"")}</small></li>`).join(""):"<li>Nie ma jeszcze ocen. Ukończ pierwszą lekcję.</li>";
 const week=sim.getWeekReport?.();
 const weekHTML=week?`<h3>Tydzień szkolny</h3><div class="panel"><div class="action-row"><span class="pill">Powtórki: ${safe(week.homeworkCompleted??0)}</span><span class="pill">Lekcje z planu: ${safe(week.lessonsAttended)} / ${safe(week.plannedLessons)}</span><span class="pill">Cele: ${safe(week.completedGoals)} / ${safe(week.totalGoals)}</span></div><ul class="schedule-list">${(week.days||[]).map(d=>`<li><strong>${safe(d.dayName)}</strong><span>${d.started?safe(d.lessonsAttended)+" lekcji":"Jeszcze przed Tobą"}</span><small>${d.started?safe(d.goalsDone)+(d.goalsDone===1?" cel":d.goalsDone===0?" celów":" cele"):""}</small></li>`).join("")}</ul></div>`:"";
 const avg=stats.average!==null&&stats.average!==undefined?Number(stats.average).toFixed(2).replace(".",","):"—";
 m.innerHTML=`<div class="eyebrow">MÓJ DZIENNIK</div><nav id="journal-tabs" class="lesson-tabs" aria-label="Sekcje dziennika"></nav><h2>Dzień ${safe(s.day)} · ${safe(stats.dayName||"")} • ${s.mode==="free"?"Swobodna eksploracja":"Plan szkolny"}</h2><p class="inline-note">To fikcyjna symulacja szkolna. Oceny są wyłącznie w grze, bez konsekwencji dla prawdziwego dziennika.</p><div class="panel"><div class="action-row"><span class="pill">${safe(stats.xp??s.xp??0)} XP</span><span class="pill">Średnia ${safe(avg)}</span><span class="pill">Lekcje ${safe(stats.completedCount??0)}</span></div></div><h3>Dzisiejsze cele</h3><div class="daily-goals">${(sim.getDailyGoals?.()||[]).map(g=>`<div class="goal-row ${g.done?"good":""}"><span>${g.done?"✓":"○"}</span><div><strong>${safe(g.label)}</strong><small>${safe(g.description)}</small></div></div>`).join("")}</div><h3 id="journal-plan" tabindex="-1">Plan lekcji</h3><ol class="schedule-list">${schedule()}</ol><div class="action-row" id="day-actions"></div>${dayTimelineHTML()}<h3 id="journal-homework" tabindex="-1">Praca domowa</h3><div id="homework-list" class="homework-list"></div><h3 id="journal-review" tabindex="-1">Co warto powtórzyć?</h3><div id="review-list" class="study-review"></div>${subjectProgressHTML()}<h3>Ostatnie oceny</h3><ul class="schedule-list">${rows}</ul>${weekHTML}<h3>Osiągnięcia</h3><div class="action-row">${(stats.achievements||[]).map(a=>`<span class="pill" title="${safe(a.description)}">${a.earned?"★":"○"} ${safe(a.title)}</span>`).join("")}</div><h3 id="journal-options" tabindex="-1">Ustawienia i sterowanie</h3><p>WASD lub strzałki: ruch • mysz: rozglądanie • Shift: szybszy krok • Spacja: skok • E: interakcja • przytrzymaj G: prowadzenie do wybranej sali • Esc: menu. Pad: lewy drążek — ruch, prawy — kamera, A / X — interakcja, B / ○ — skok, LB / L1 — bieg, Y / △ — prowadzenie, Start — menu. Dotyk: przytrzymaj Prowadź, aby dojść do celu. Dwuklik w grę włącza sterowanie myszą, jeśli przeglądarka na to pozwala.</p><div class="action-row" id="prefs-actions"></div><div id="control-settings"></div><div id="graphics-settings"></div><div id="sound-settings"></div><p class="inline-note">Tryb grafiki: ${safe(renderer.mode||"3D")}. Zapis jest lokalny; kopia ułatwia przeniesienie go do innej przeglądarki. Układ sal jest fikcyjną wizją, nie mapą prawdziwego budynku.</p>${facultyDirectory()}${studentGroupDirectory()}`;
 const tabs=$("journal-tabs");
 if(window.SchoolChaplainScene?.mount)button("Spotkanie modlitewne (fikcyjne)",openChaplainScene,"secondary",tabs);
 const objectLink=button("Pracownia przedmiotów",()=>{activeLesson=null;quest=null;showModal("lesson");gymWorkshop=window.SchoolObjectLab.mount($("lesson-content"),{reducedMotion:()=>renderer.getReducedMotion?.(),onClose:()=>{showMenu();requestAnimationFrame(()=>document.querySelector("#journal-object-lab")?.focus({preventScroll:true}));}});},"primary",tabs);objectLink.id="journal-object-lab";
 const labLink=button("Laboratorium ruchu",()=>{activeLesson=null;quest=null;showModal("lesson");gymWorkshop=window.SchoolMotionLab.mount($("lesson-content"),{onClose:()=>{showMenu();requestAnimationFrame(()=>document.querySelector("#journal-motion-lab")?.focus({preventScroll:true}));}});},"primary",tabs);labLink.id="journal-motion-lab";
 for(const [text,id] of [["Plan lekcji","journal-plan"],["Praca domowa","journal-homework"],["Powtórki","journal-review"],["Postępy","journal-subject-progress"],["Kadra","journal-faculty"],["Uczniowie","journal-student-groups"],["Ustawienia","journal-options"],["Sale i warsztaty","room-list"]])button(text,()=>{const el=$(id);if(el){el.scrollIntoView({block:"start",behavior:"auto"});if(el.hasAttribute("tabindex"))el.focus({preventScroll:true});}},"secondary",tabs);
 const staffSearch=$('staff-search');
 if(staffSearch){
  const fold=s=>s.toLocaleLowerCase('pl').replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const cards=[...$('faculty-list').querySelectorAll('.faculty-card')];
  const keywords=faculty.staff.map(t=>fold(t.name+' '+t.role));
  staffSearch.addEventListener('input',()=>{
   const words=fold(staffSearch.value.trim()).split(/\s+/);
   let count=0;
   cards.forEach((card,i)=>{
    card.hidden=!words.every(word=>keywords[i].includes(word));
    if(!card.hidden)count++;
   });
   $('staff-count').textContent=count?'Znaleziono '+count+' z '+cards.length:'Brak wyników. Spróbuj innego nazwiska lub przedmiotu.';
  });
 }
 const studentDirectory=$("journal-student-groups");if(studentDirectory)for(const modelButton of studentDirectory.querySelectorAll?.('[data-student-model]')||[])modelButton.addEventListener('click',()=>window.SchoolStudentStudio?.show?.(modelButton.dataset.studentModel,modelButton));
 const teacherShortcuts=$("teacher-shortcuts");const directorTarget=world.interactables.find(t=>t.id==='teacher-alfa');
 if(teacherShortcuts&&directorTarget)button('Prowadź do dyrektora',()=>{
  selectedTarget=directorTarget;
  closeModal();
  toast('Cel wybrany. Przytrzymaj G, aby podejść do dyrektora.');
 },'primary',teacherShortcuts);
 if(teacherShortcuts)button("Znajdź nauczyciela" ,()=>{const el=$("room-filter");if(el){$("room-floor").value="all";$("room-category").value="teachers";el.value="awatar kadry";el.dispatchEvent(new Event("input",{bubbles:true}));el.scrollIntoView({block:"start"});el.focus({preventScroll:true});}},"primary",teacherShortcuts);
 button("Wspólny spacer · beta",meeting.open,"secondary",tabs);
 const actions=$("day-actions");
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
 else button("Wróć do lekcji",closeModal,"primary",actions);
 button("Swobodna eksploracja",()=>{sim.setMode("free");closeModal();toast("Tryb swobodny.");},"secondary",actions);
 }else button("Wróć do planu szkolnego",()=>{sim.setMode("school");closeModal();},"primary",actions);
 const coach=world.interactables.find(t=>t.id==='chess-coach');
 if(coach){
  button('Szachy · 15:00–16:00',openChessClub,'primary',actions);
  button('Znajdź instruktora w czytelni',()=>{selectedTarget=coach;closeModal();toast('Przytrzymaj G, aby podejść do pana Ziółkowskiego.');},'secondary',actions);
 }
 const prefsActions=$("prefs-actions");
 const gBox=$("graphics-settings");
 graphicsControl(gBox);

 if(renderer.setReducedMotion){const f=document.createElement("label");f.className="control-field";f.textContent="Ruch i animacja kamery";
 const select=document.createElement("select");select.setAttribute("aria-label","Ruch i animacja kamery");for(const [v,t] of [["system","Zgodnie z systemem"],["reduce","Ograniczony ruch"],["full","Pełna animacja"]]){const opt=document.createElement("option");opt.value=v;opt.textContent=t;select.appendChild(opt)}
 select.value=motionPrefs===null?"system":motionPrefs?"reduce":"full";select.addEventListener("change",()=>{motionPrefs=select.value==="system"?null:select.value==="reduce";renderer.setReducedMotion(motionPrefs);player.setReducedMotion?.(motionPrefs);rendered=false;prefs();});f.append(select);gBox.append(f);
 }
 const inputStatus=player.getInputStatus?.();if(inputStatus){const p=document.createElement("p");p.className="inline-note";p.textContent=inputStatus.gamepadConnected?"Pad podłączony. Do dziennika i zadań możesz używać myszy lub klawiatury.":"Pad: nie wykryto. Obsługa ruchu i interakcji działa po podłączeniu zgodnego kontrolera.";$("control-settings").append(p);}


 soundPanel($("sound-settings"));
 button(autoAdvance?"Wyłącz pomoc w dojściu":"Włącz pomoc w dojściu",()=>{autoAdvance=!autoAdvance;prefs();showMenu();},"secondary",prefsActions);
 button("Zobacz budynek",showFacade,"secondary",prefsActions);button("Szkoła z góry",openAerial,"secondary",prefsActions);button("Plan wnętrz",openPlan,"secondary",prefsActions);
 for(const [label,x,z,yaw,pitch] of [["Wiata rowerowa",-25,-17,0,.03],["Bok szkoły",22,-7,-.43,.14],["Dziedziniec przy hali",-17.4,22,0,.12],["Za halą",0,101,Math.PI,.16]])
   button(label,()=>showExterior(x,z,yaw,pitch,label),"secondary",prefsActions);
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
 try{const data=await f.text();if(!window.confirm("Wczytać kopię i zastąpić obecny postęp w grze?"))return;const r=sim.importSave(data);if(r?.ok){selectedTarget=null;player.reset();savePose();showMenu();updateHUD();toast(r.persisted===false?"Zapis wczytany tylko do tej sesji (pamięć przeglądarki niedostępna).":"Zaimportowano zapis gry.");}else toast("Ten plik nie jest poprawną kopią zapisu.");}catch{toast("Nie udało się wczytać kopii.");}
 });
 }
 button("Powrót do ekranu startowego",()=>{saveProgress();closeModal();running=false;showScreen();$("continue-btn").hidden=false;},"secondary",prefsActions);
 const rlist=$("room-list");rlist.innerHTML="<h3>Miejsca i sale</h3><p class='inline-note'>Wybierz cel. Między piętrami przechodzisz pieszo po schodach; G prowadzi do celu.</p><div class='room-filter-panel'><label class='control-field wide'>Szukaj sali, rozmowy lub warsztatu<input id='room-filter' type='search' placeholder='np. matematyka piętro, rzuty karne' autocomplete='off'></label><label class='control-field'>Poziom<select id='room-floor'><option value='all'>Wszystkie poziomy</option><option value='0'>Parter</option><option value='1'>Piętro 1</option><option value='2'>Schody</option></select></label><label class='control-field'>Rodzaj miejsca<select id='room-category'><option value='all'>Wszystkie miejsca</option><option value='lessons'>Lekcje</option><option value='teachers'>Nauczyciele</option><option value='workshops'>Warsztaty i WF</option><option value='breaks'>Przerwa i rozmowy</option><option value='places'>Pozostałe miejsca</option></select></label><div class='room-filter-summary'><span id='room-count' role='status'></span><button type='button' id='room-clear' class='secondary'>Wyczyść filtry</button></div></div><div id='room-rows'></div><p id='room-empty' class='panel' hidden>Nie ma pasujących miejsc. Zmień filtr lub wyczyść wyszukiwanie.</p>";
 const search=$("room-filter"),rowsEl=$("room-rows"),level=$("room-floor"),category=$("room-category");
 function updateRoomFilter(){
  const filter={query:search.value,floor:level.value,category:category.value};let count=0;
  for(const row of rowsEl.children){const found=SchoolRoomFilter.match({search:row.dataset.search,kind:row.dataset.kind,floor:row.dataset.floor},filter);row.hidden=!found;if(found)count++;}
  $("room-count").textContent="Wyniki: "+count+" / "+rowsEl.children.length;$("room-empty").hidden=count!==0;
  $("room-clear").disabled=!search.value&&level.value==="all"&&category.value==="all";
 }
 search.addEventListener("input",updateRoomFilter);level.addEventListener("change",updateRoomFilter);category.addEventListener("change",updateRoomFilter);
 $("room-clear").addEventListener("click",()=>{search.value="";level.value="all";category.value="all";updateRoomFilter();search.focus();});
 const rooms=(world.interactables||[]).filter(i=>["lesson","gym","library","npc","snack","rest","activity","director","stairs","teacher","washroom","toilet","assembly","playground","staffroom"].includes(i.kind));
 for(const item of rooms){const row=document.createElement("div");row.className="action-row"+(item.kind==="teacher"?" teacher-row":"");row.dataset.kind=item.kind;row.dataset.floor=String(item.floor||0);const badge=document.createElement("span");badge.className="floor-badge";badge.textContent=floorName(item.floor||0);row.append(badge);row.dataset.search=[item.label,item.subject,label(item.subject),floorName(item.floor||0),facultyText(item.subject),item.staffName,item.kind==="teacher"?"awatar kadry nauczyciel":null,item.subjects?.map(label).join(" "),item.kind==="director"?[faculty?.staff.find(t=>t.role.startsWith("Dyrektor"))?.name,"dyrektor dyrekcja"].join(" "):null,item.activitySlug,item.description].filter(Boolean).join(" ");button(item.label,()=>{selectedTarget=item;closeModal();toast("Cel: "+item.label);},"secondary",row);
 if(item.kind==="teacher"){const note=document.createElement("small");const pos=player.getInteractionPosition?.(item)||item;const room=(world.rooms||[]).find(r=>Math.abs(pos.x-r.x)<=r.w/2&&Math.abs(pos.z-r.z)<=r.d/2);note.textContent="Awatar • "+(room?.label||"Korytarz")+" • "+(item.subjects||[]).map(label).join(", ");row.append(note);}
 if(autoAdvance)button(item.kind==="teacher"?"Podejdź do nauczyciela":"Przejdź do sali",()=>{selectedTarget=item;const dest=player.getInteractionPosition?.(item)||item;const walkVenue=world.concertHall&&(item.id===world.concertHall.stationId||currentRoom()?.id===world.concertHall.roomId||player.camera.z>=world.concertHall.gate?.z);if(walkVenue||world.stair&&(dest.floor!==floorID()||item.kind==="stairs")){closeModal();toast(walkVenue?"Przejdź pieszo do celu lub przytrzymaj G.":"Idź po schodach lub przytrzymaj G, aby dojść do celu.");return;}let result=item.kind==="teacher"&&player.goToInteraction?player.goToInteraction(item):item.kind==="washroom"&&player.restorePose?player.restorePose({x:dest.x,z:dest.z-.54,yaw:0,pitch:-.13}).restored:item.kind==="toilet"&&player.restorePose?player.restorePose({x:dest.x,z:dest.z,yaw:-.76,pitch:-.32}).restored:item.kind==="playground"&&player.restorePose?player.restorePose({x:dest.x,z:dest.z-1.10,yaw:-Math.PI/2,pitch:-.10}).restored:player.setRoom(dest.x,dest.z,player.camera.yaw);closeModal();toast(result===false?"Nie można przejść w to miejsce. Podejdź do sali.":item.label);},"secondary",row).setAttribute("aria-label","Przejdź do: "+item.label);rowsEl.appendChild(row)}
 updateRoomFilter();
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
function stopReading(){npcVoice?.stop?.("narration");}
function readLessonText(str){
 if(muted||soundVolume===0||voiceVolume===0){toast("Dźwięk jest wyciszony. Włącz go w ustawieniach.");return;}
 npcVoice?.unlock?.();
 const actor=activeLesson?.subject?teacherFor(activeLesson.subject.id,activeLesson.item?.teacherKey):narratorActor;
 if(!speakNPC(str,actor,"narration",reason=>{if(reason==="unavailable"||reason==="unsupported")toast("Brak nagrania i lokalnego polskiego głosu dla tego materiału. Tekst pozostaje na ekranie.");},true))return;
}
function disposeClassroom(){if(classroomTimer){clearInterval(classroomTimer);classroomTimer=null;}classroomSession?.clock.pause();if(classroomSession){player.leaveLessonSeat?.();rendered=false;}classroomSession=null;stopReading();}
function beginFullClassroom(){
 if(!activeLesson?.lesson||!window.SchoolClassroomClock?.create||!window.SchoolClassroom?.get){toast("Pełna lekcja nie jest dostępna.");return;}
 const {subject,lesson,item}=activeLesson,data=SchoolClassroom.get(subject.id,lesson.id);
 if(!data){toast("Brak rozszerzonego materiału do tego tematu.");return;}
 disposeClassroom();const clock=SchoolClassroomClock.create({rate:classroomRate});
 classroomSession={clock,subject,lesson,item,data,notes:"",answers:{},lastPhase:null};
 // Advance virtual time at the chosen speed without misreporting actual study time.
 if(player.seatAtLesson?.(item))rendered=false;clock.start();chime("bell");renderClassroom();if(voiceAnnouncements)readLessonText("Rozpoczynamy lekcję. Temat: "+lesson.title+".");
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
 const priorNote=$("classroom-note");const caret=priorNote&&document.activeElement===priorNote?[priorNote.selectionStart,priorNote.selectionEnd,priorNote.selectionDirection,priorNote.scrollTop]:null;
 const phases=classPhases.map(([id,n,min],i)=>'<li class="classroom-phase '+(i<st.index?"done":i===st.index?"current":"")+'"'+(i===st.index?' aria-current="step"':'')+'><strong>'+safe(n)+'</strong><small>'+min+' min'+(i<st.index?" · zakończono":i===st.index?" · teraz":"")+'</small></li>').join("");
 el.innerHTML=`<div class="classroom-session"><div class="eyebrow">PEŁNA LEKCJA • ${safe(subject.label)}</div><h2>${safe(lesson.title)}</h2>${teacherAttribution(subject.id,cs.item?.teacherKey)}<div class="classroom-clock"><span class="classroom-time-caption">MINĘŁO W GRZE</span><strong id="classroom-time" aria-label="Minęło w grze">${fmtClassElapsed(st.positionMs)} / 45:00</strong><small id="classroom-phase-time">${st.done?"Zakończono":"Ta część w grze: "+fmtClassTime(st.phaseRemainingMs)}</small><small id="classroom-actual">Rzeczywiście: ${fmtClassElapsed(st.elapsedMs)} / ${fmtClassTime(st.totalMs/st.rate)}</small><small id="classroom-virtual">Pozostało w grze: ${fmtClassTime(st.remainingMs)}</small><progress id="classroom-progress" max="2700" value="${Math.max(0,2700-(st.remainingMs||0)/1000)}" aria-label="Postęp planu 45 minut"></progress></div><ol class="classroom-phase-list">${phases}</ol><p class="inline-note">${st.rate===1?"Tempo rzeczywiste: 45 min.":"Tempo ×"+st.rate+": 45 min w grze odpowiada "+(45/st.rate)+" min naprawdę."} Możesz przejść dalej lub zrobić pauzę. Zegar symulacji jest oddzielony od rzeczywistego czasu. Po zakończeniu możesz rozwiązać quiz we własnym tempie.</p><div id="classroom-body"></div><div class="classroom-notes"><label for="classroom-note">Moje notatki (w tej sesji)</label><textarea id="classroom-note" rows="4" placeholder="Zapisz wzór, przykład lub pytanie…"></textarea></div><div id="classroom-nav" class="classroom-nav action-row"></div></div>`;
 const notes=$("classroom-note");notes.value=cs.notes;notes.addEventListener("input",()=>cs.notes=notes.value);if(caret){notes.focus({preventScroll:true});notes.setSelectionRange(Math.min(caret[0],notes.value.length),Math.min(caret[1],notes.value.length),caret[2]);notes.scrollTop=caret[3];}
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
 if(!st.done){const pause=button(st.running?"Pauza":"Wznów",()=>{const x=cs.clock.getState();if(x.running){cs.clock.pause();stopReading();}else cs.clock.resume();updateClassroomClock();},"secondary",nav);pause.id="classroom-pause";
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
 el.innerHTML=`<div class="eyebrow">${safe(subject.label)} • ${activeLesson.homework?"PRACA DOMOWA":activeLesson.review?"POWTÓRKA":"ZADANIE"} ${quest.q+1}/${total}</div><h2>${safe(lesson.title)}</h2><div class="lesson-progress"><progress value="${quest.q+1}" max="${total}" aria-label="Numer zadania"></progress><span>${quest.q+1}/${total}</span></div><p class="panel" id="lesson-question-prompt" tabindex="-1" style="white-space:pre-line">${safe(q.prompt)}</p><div class="choices" id="answers"></div><p class="inline-note">Możesz nacisnąć A, B, C lub D na klawiaturze.</p><div id="feedback" aria-live="polite"></div><div class="action-row" id="answer-actions"></div>`;
 q.choices.forEach((value,i)=>button(String.fromCharCode(65+i)+". "+value,()=>chooseAnswer(i),"choice",$("answers")));
 $("lesson-question-prompt").focus({preventScroll:true});
}
function chooseAnswer(i){
 if(!quest||quest.answered||quest.done||!$("answers"))return;quest.answered=true;
 const {lesson}=activeLesson,q=lesson.questions[quest.q],yes=i===q.answer;
 if(yes)quest.correct++;
 chime(yes?"correct":"wrong");
 [...$("answers").children].forEach((b,j)=>{b.disabled=true;if(j===q.answer)b.classList.add("good");else if(j===i)b.classList.add("bad");});
 $("feedback").innerHTML=`<div class="panel ${yes?"good":"bad"}"><strong>${yes?"Dobrze!":"Nie tym razem."}</strong>${yes?"":'<p>Twój wybór: '+safe(String.fromCharCode(65+i)+". "+q.choices[i])+'</p><p>Poprawna odpowiedź: '+safe(String.fromCharCode(65+q.answer)+". "+q.choices[q.answer])+'</p>'}<p style="white-space:pre-line">${safe(q.why)}</p></div>`;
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
 const r=sim.recordReview({subject:subject.id,lessonId:lesson.id,correct,total});
 $("lesson-content").innerHTML=`<div class="eyebrow">POWTÓRKA • ZAKOŃCZONA</div><h2>${safe(lesson.title)}</h2><div class="panel"><strong>${correct} / ${total}</strong><p>Bez zmiany oceny ani XP.</p></div><p>${r?.ok?"Wynik powtórki został zapisany.":"Nie udało się zapisać wyniku."}</p><div class="action-row" id="review-done"></div>`;
 button("Dziennik",showMenu,"primary",$("review-done"));button("Wróć do szkoły",closeModal,"secondary",$("review-done"));
}
function finishHomework(){const h=activeLesson.homework,correct=quest.correct,total=activeLesson.lesson.questions.length;
 const r=sim.completeHomework({id:h.id,correct,total})||{};updateHUD();
 const el=$("lesson-content");el.innerHTML=`<div class="eyebrow">PRACA DOMOWA • ZAKOŃCZONA</div><h2>${safe(activeLesson.lesson.title)}</h2><div class="panel"><strong>${correct} / ${total}</strong><p>+${safe(r.xpEarned||0)} XP • Bez dopisywania oceny.</p></div><p>${r.ok?"Dobra robota. Powtórka jest zapisana w dzienniku.":"Nie udało się zapisać powtórki."}</p><div class="action-row" id="homework-done"></div>`;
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
 const dayDone=scheduled&&phase()==="done";
 const e=$("lesson-content");e.innerHTML=`<div class="eyebrow">LEKCJA UKOŃCZONA</div><h2>${safe(lesson.title)}</h2><div class="panel"><p style="font-size:clamp(2rem,7vw,4rem);font-weight:800;margin:.2rem 0">${correct} / ${total}</p><p>${result.reason==="practice"?"Ocena treningowa":"Ocena"}: <strong>${safe(formatGrade(result.grade))}</strong> · +${safe(result.xpEarned??0)} XP</p>${result.reason==="practice"?"<p class='inline-note'>Powtórka bez dopisywania drugiej oceny ani XP.</p>":""}</div><p>${scheduled?(dayDone?"Koniec dzisiejszych lekcji. Następny dzień rozpoczniesz w dzienniku.":"Dzwonek na przerwę. Możesz odpocząć i rozpocząć kolejną lekcję z menu."):"Temat zapisany w dzienniku gry. Możesz spróbować innego tematu."}</p><div class="action-row" id="finish-actions"></div>`;
 button("Wróć na korytarz",()=>{closeModal();updateHUD();chime("bell");if(scheduled)toast(dayDone?"Koniec dnia! Otwórz dziennik.":"Przerwa! Otwórz dziennik, żeby ruszyć dalej.");},"primary",$("finish-actions"));button("Dziennik",showMenu,"secondary",$("finish-actions"));
}
function openGym(item){
  activeLesson=null;quest=null;showModal("lesson");
  const host=$("lesson-content");host.innerHTML='<div class="eyebrow">SALA GIMNASTYCZNA • PRZERWA</div><h2>Aktywna przerwa</h2><p>Wybierz ćwiczenie. To dobrowolny trening, nie ocena z WF-u.</p><div id="gym-break-choices" class="choices"></div><div class="action-row" id="gym-break-controls"></div>';
  button("Próba Kane’a · fizyka ruchu",()=>openGymPhysics(item),"choice",$("gym-break-choices"));
  button("Rzuty karne · trening celności",()=>openFootballBreak(item),"choice",$("gym-break-choices"));
  button("Wróć na salę",closeModal,"secondary",$("gym-break-controls"));
}
function openFootballBreak(item){
 if(!window.SchoolFootballBreak?.mount){toast("Trening piłkarski jest chwilowo niedostępny.");return;}
 activeLesson=null;quest=null;showModal("lesson");
 gymWorkshop=SchoolFootballBreak.mount($("lesson-content"),{onComplete:r=>{const credited=sim.markActivity("gym");updateHUD();chime("correct");return credited;},onClose:closeModal});
}
function openGymPhysics(item){
  activeLesson=null;quest=null;showModal("lesson");
  gymWorkshop=SchoolPEPhysics.mount($("lesson-content"),{onComplete:r=>{const credited=sim.markActivity("gym");updateHUD();chime(r.correct?"correct":"wrong");if(credited?.newlyCompleted)toast("Aktywna przerwa: +"+(credited.xpEarned||0)+" XP.");},onClose:closeModal});
}
function openPractical(item){
 if(!window.SchoolActivities?.mount){toast("Warsztat jest jeszcze niedostępny.");return;}
 activeLesson=null;quest=null;showModal("lesson");
 const map={circuit:"circuit",library:"library-practical",english:"english-practical",canteen:"canteen-practical"};
 gymWorkshop=SchoolActivities.mount($("lesson-content"),item.activitySlug,{onComplete:r=>{const kind=map[item.activitySlug];if(kind){const c=sim.markActivity(kind);updateHUD();chime(r.correct===r.total?"correct":"wrong");if(c?.newlyCompleted)toast("Warsztat ukończony: +"+c.xpEarned+" XP.");}},onClose:closeModal});
}
function openCanteen(){
 const speaker={id:"canteen-worker",kind:"adult"};
 activeLesson=null;quest=null;showModal("lesson");speakNPC("Proszę, wybierz posiłek.",speaker);
 const host=$("lesson-content");host.innerHTML='<div class="eyebrow">STOŁÓWKA • PRZERWA</div><h2>Pan Marek – wydawanie posiłków</h2><p>Fikcyjny pracownik stołówki: Dzień dobry! Co dziś zjesz?</p><div id="canteen-voice-dialogue"></div><div class="panel" id="meal-feedback" role="status">Wybierz posiłek.</div><div class="choices" id="meal-options"></div><div class="action-row" id="meal-actions"></div>';
 mountFreeConversation($("canteen-voice-dialogue"),speaker);
 const meals=["Zupa pomidorowa","Kanapka i jabłko","Makaron z warzywami","Woda i owoc"];
 const feedback=$("meal-feedback"),opts=$("meal-options"),actions=$("meal-actions");
 let selected=null;
 const eat=button("Zjedz i oddaj tacę",()=>{if(!selected)return;const r=sim.markActivity("snack");feedback.textContent="Smacznego! Posiłek zjedzony: "+selected+". "+r.message;eat.disabled=true;for(const b of opts.children)b.disabled=true;updateHUD();chime("interaction");},"primary",actions);eat.disabled=true;
 for(const meal of meals)button(meal,()=>{selected=meal;feedback.textContent="Pan Marek podaje tacę: "+meal+". Smacznego!";eat.disabled=false;chime("interaction");speakNPC("Smacznego!",speaker);},"choice",opts);
 button("Wróć do szkoły",closeModal,"secondary",actions);
}
function openDialogue(item){
  activeLesson=null;quest=null;showModal("lesson");
  const hasDialogue=Array.isArray(item.dialogue)&&item.dialogue.length, note=item.dialogueNote||(!hasDialogue?item.description:null);
  const host=$("lesson-content");host.innerHTML=`<div class="eyebrow">ŻYCIE SZKOLNE • ROZMOWA</div><h2>${safe(item.label)}</h2><p class="inline-note">${safe(item.role||"Fikcyjna postać szkolna")}${item.cohortLabel?" · "+safe(item.cohortLabel)+" (fikcyjna grupa)":""}</p>${note?`<p class="inline-note" id="dialogue-note">${safe(note)}</p>`:""}<div class="dialogue-card panel" id="dialogue-lines"></div><div id="actor-voice-dialogue"></div><div id="dialogue-choices" class="dialogue-choices choices"></div><div class="action-row" id="dialogue-controls"></div>`;
  const authored=window.SchoolDialogueContent?.scripted?.(item.id,item.dialogue);
  const lines=Array.isArray(authored)&&authored.length?authored:hasDialogue?item.dialogue:[{line:"Dzień dobry!"}];
  let step=0,credited=false;
  function credit(){if(!credited){credited=true;const c=sim.markActivity("npc",item.id);updateHUD();if(c?.newlyCompleted&&c.xpEarned>0)toast("Rozmowa: +"+c.xpEarned+" XP.");}}
  const l=$("dialogue-lines"),choices=$("dialogue-choices"),controls=$("dialogue-controls"),actor=actorFor(item);let lastSpoken="";
  function next(){const data=lines[step];l.textContent=String(data?.line||"");lastSpoken=l.textContent;speakNPC(lastSpoken,actor);choices.replaceChildren();controls.replaceChildren();
    if(Array.isArray(data?.choices)&&data.choices.length){button("Powtórz głos",()=>speakNPC(lastSpoken,actor,"direct",undefined,true),"secondary",controls);for(const opt of data.choices){button(typeof opt==="string"?opt:opt.label,()=>{credit();choices.replaceChildren();const p=document.createElement("p");p.textContent=typeof opt==="string"?"Miłego dnia!":opt.reply||"Dziękuję za rozmowę.";lastSpoken=p.textContent;speakNPC(lastSpoken,actor);l.append(p);forward();},"choice",choices)}}
    else {forward();}
  }
  function forward(){controls.replaceChildren();button("Powtórz głos",()=>speakNPC(lastSpoken,actor,"direct",undefined,true),"secondary",controls);if(step+1<lines.length)button("Dalej",()=>{credit();step++;next()},"primary",controls);else button("Zakończ rozmowę",()=>{credit();closeModal()},"primary",controls);button("Wróć",closeModal,"secondary",controls);}
  next();mountFreeConversation($("actor-voice-dialogue"),actor);
}
function mountTeacherHelp(host,subjectId,{credit=true,actor=null}={}){
 if(!host)return;host.replaceChildren();
 const bank=window.SchoolTeacherHelp,qa=bank?.get(subjectId)||[];
 const intro=document.createElement("p");intro.className="source-note";intro.textContent="Odpowiedzi edukacyjne z banku gry. To nie są wypowiedzi prawdziwego nauczyciela.";host.append(intro);
 if(!qa.length){const p=document.createElement("p");p.textContent="Bank odpowiedzi nie jest dostępny dla tego tematu.";host.append(p);return;}
 const list=document.createElement("div");list.className="teacher-help-list choices";host.append(list);
 const response=document.createElement("div");response.className="teacher-response panel";response.hidden=true;response.setAttribute("role","status");response.setAttribute("aria-live","polite");host.append(response);
 function reveal(row){
  response.hidden=false;response.replaceChildren();const h=document.createElement("strong");h.textContent=row?.prompt||"Brak gotowej odpowiedzi";const p=document.createElement("p");p.textContent=row?.answer||"Wpisz krótsze pytanie związane z tym przedmiotem albo wybierz jedno z przygotowanych pytań.";response.append(h,p);const speaker=actor||teacherFor(subjectId,activeLesson?.item?.teacherKey);if(row){speakNPC(row.answer,speaker);button("Odsłuchaj odpowiedź",()=>speakNPC(row.answer,speaker,"direct",undefined,true),"secondary",response);}else speakNPC("Nie mam gotowej odpowiedzi na to pytanie. Spróbuj wybrać inne zagadnienie.",speaker);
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
 const el=$("lesson-content");el.innerHTML=`<div class="eyebrow">KADRA SZKOŁY</div><div class="teacher-profile"><div class="teacher-avatar-icon" aria-hidden="true"><svg viewBox="0 0 72 72" width="56" height="56"><circle cx="36" cy="24" r="13" fill="#d2a889"/><path d="M12 63c0-15 9-24 24-24s24 9 24 24" fill="#446b67"/><path d="m28 40 8 10 8-10" fill="#f3e7d4" stroke="#f3e7d4" stroke-width="2"/><rect x="43" y="46" width="19" height="14" rx="3" fill="#e0c493" stroke="#6b5843"/><path d="m46 50 12 0m-12 4 9 0" stroke="#6b5843" stroke-width="1.2"/></svg></div><div><h2>${safe(name)}</h2><p class="teacher-symbolic-label">Symboliczny awatar nauczyciela</p><p class="faculty-role">${safe(confirmed?.role||subjects.map(label).join(", "))}</p></div></div><p class="source-note">Wypowiedzi i plan zajęć stworzono na potrzeby gry.</p><p id="teacher-hello" class="teacher-response panel"></p><div id="teacher-status" class="teacher-status panel"></div><div id="teacher-voice-dialogue"></div><h3>Wybierz przedmiot</h3><div id="teacher-subjects" class="teacher-subjects action-row"></div><div id="teacher-choice"></div><div class="action-row" id="teacher-exit"></div>`;
 if(confirmed?.routeKey==='alfa'){
  el.querySelector('.teacher-profile').outerHTML=directorCard(confirmed);
 }
 const st=sim.getTeacherActivity?.(subjects);
 $("teacher-status").textContent=st?.label||"Wirtualny nauczyciel jest dostępny w grze do nauki i pytań.";
 const tabs=$("teacher-subjects"),choice=$("teacher-choice"),actor=actorFor(item,"teacher");
 const hello=greetActor(actor,"classroom");$("teacher-hello").textContent=hello;speakNPC(hello,actor);mountFreeConversation($("teacher-voice-dialogue"),actor);
 if(subjects.includes("religion")&&window.SchoolChaplainScene?.mount){
  button("Osobna scena: spotkanie modlitewne (fikcyjne)",openChaplainScene,"secondary",$("teacher-exit"));
 }
 function select(id,read=false){
  const sub=subj(id);if(!sub)return;for(const b of tabs.children)b.setAttribute("aria-pressed",String(b.dataset.subject===id));
  choice.replaceChildren();const h=document.createElement("h3");h.textContent=sub.label;choice.append(h);
  const p=document.createElement("p");p.textContent=sub.summary;choice.append(p);if(read)speakNPC(sub.summary,actor);
  button("Rozpocznij lekcję",()=>openLesson({id:item.id,kind:"lesson",subject:id,label:sub.label,teacherKey:item.id}),"primary",choice);
  const help=document.createElement("details");help.className="teacher-help-card";help.open=true;const sm=document.createElement("summary");sm.textContent="Zapytaj o zagadnienie";const host=document.createElement("div");help.append(sm,host);choice.append(help);mountTeacherHelp(host,id,{actor});
 }
 for(const id of subjects){const b=button(label(id),()=>select(id,true),"secondary",tabs);b.dataset.subject=id;}
 button("Posłuchaj głosu",()=>speakNPC(greetActor(actor,"classroom"),actor,"direct",undefined,true),"secondary",$("teacher-exit"));
 if(subjects.length)select(st?.activeSubject&&subjects.includes(st.activeSubject)?st.activeSubject:subjects[0]);else choice.textContent="Ta postać prowadzi wirtualne informacje szkolne.";
 if(confirmed?.role.startsWith("Dyrektor"))button("Otwórz dyrekcję",openDirector,"secondary",$("teacher-exit"));
 button("Wróć na korytarz",closeModal,"secondary",$("teacher-exit"));
}
function openAssembly(){
 activeLesson=null;quest=null;showModal("lesson");
 chime("bell");const host=$("lesson-content");host.innerHTML='<div class="eyebrow">ŻYCIE SZKOLNE • APEL</div><h2>Apel szkolny</h2><section class="assembly-card panel"><p>Wirtualne spotkanie uczniów i kadry w sali gimnastycznej. To fikcyjny apel, nie prawdziwe ogłoszenie szkoły.</p><div class="teacher-attribution"><span class="faculty-role">Komunikat symulatora</span><strong>Rozpoczęcie dnia szkolnego</strong></div><div id="assembly-message"></div></section><div id="assembly-actions" class="action-row"></div>';
 const items=[["Dzień dobry, klaso VIII!","Dziś wybierzcie jeden cel nauki. Możecie skorzystać z sal, nauczycieli, pracowni i biblioteki."],["Praca i przerwy","W trakcie zajęć zapisujcie najważniejsze wzory i pojęcia. Podczas przerwy odpocznijcie i przygotujcie się do następnej lekcji."],["Powodzenia!","Uczcie się w swoim tempie, pomagajcie sobie z szacunkiem i korzystajcie z powtórek w dzienniku."]];
 let i=0;
 function render(){const [title,message]=items[i],box=$("assembly-message"),actions=$("assembly-actions");box.replaceChildren();let h=document.createElement("h3");h.textContent=title;let p=document.createElement("p");p.textContent=message;box.append(h,p);actions.replaceChildren();button("Odczytaj komunikat",()=>readLessonText(title+". "+message),"secondary",actions);button(i===items.length-1?"Zakończ apel":"Kolejny komunikat",()=>{stopReading();if(i===items.length-1){closeModal();chime("bell");}else {i++;render();}},"primary",actions);button("🎉 Sylwester z Trójką",()=>{closeModal();openParty($("party-open"));},"secondary",actions);button("Wróć do szkoły",closeModal,"secondary",actions);}
 render();
}
let toiletFeedbackTimer=0;
function toiletAction(action,id){
 if(selectedTarget?.id===id)selectedTarget=null;
 const status=$("toilet-status"),messages={sit:"Siedzisz. Użyj F, aby skorzystać.",use:"Gotowe. Wstań i spłucz wodę.",stand:"Wstałeś.",flush:"Spłukano wodę. Umyj ręce."};
 if(!status||!messages[action])return;
 chime(action==="flush"?"flush":action==="use"?"water":"interaction");
 clearTimeout(toiletFeedbackTimer);status.dataset.action=action;status.hidden=false;status.textContent=messages[action];
 toiletFeedbackTimer=setTimeout(()=>{status.hidden=true;},action==="flush"?2100:1250);
 rendered=false;updateHUD();
}
function openWashroom(){
 activeLesson=null;quest=null;showModal("lesson");
 const el=$("lesson-content");el.innerHTML='<div class="eyebrow">ŻYCIE SZKOLNE • HIGIENA</div><h2>Łazienka</h2><p class="inline-note">Fikcyjna przestrzeń szkolna. Możesz umyć ręce i wrócić na zajęcia.</p><div class="panel" id="wash-feedback"><strong>Umywalka</strong><p>Woda, mydło i ręcznik są dostępne w symulacji.</p></div><div class="action-row" id="wash-actions"></div>';
 const actions=$("wash-actions");const wash=button("Umyj ręce",()=>{chime("water");$("wash-feedback").innerHTML="<strong>✓ Ręce umyte</strong><p>Użyto wody, mydła i ręcznika w symulacji.</p>";wash.disabled=true;},"primary",actions);button("Wróć na korytarz",closeModal,"secondary",actions);
}
function directorCard(head){
 return `<section class="director-card"><span class="director-emblem" aria-hidden="true"><svg viewBox="0 0 64 64" width="64" height="64"><circle cx="32" cy="22" r="11" fill="#d5b49b"/><path d="M8 60C8 43 20 35 32 35s24 8 24 25z" fill="#62878a"/><path d="m25 37 7 11 7-11" fill="#eee3d7"/><path d="m32 47-3 10h6z" fill="#8a3947"/></svg></span><div><span>Dyrektor szkoły</span><h2>${safe(head.name)}</h2><p>${safe(head.subjects.map(label).join(" · "))}</p></div></section>`;
}
function openDirector(){
 activeLesson=null;quest=null;showModal("lesson");
 const head=faculty?.staff.find(t=>t.role.startsWith("Dyrektor"));
 $("lesson-content").innerHTML=`<div class="eyebrow">SZKOŁA • DYREKCJA</div>${directorCard(head)}<div class="panel"><h3>Sprawy szkolne w symulatorze</h3><p>Tu możesz sprawdzić swój plan, postępy i nauczycieli. Wszystkie oceny dotyczą gry.</p><p>Witaj w fikcyjnej społeczności szkolnej.</p></div><div id="director-voice-dialogue"></div><div class="action-row" id="director-actions"></div>`;
 mountFreeConversation($("director-voice-dialogue"),{id:"teacher-alfa",kind:"director"});
 const actions=$("director-actions");button("Otwórz dziennik",showMenu,"primary",actions);button("Zobacz kadrę",()=>{showMenu();$("journal-faculty")?.scrollIntoView({block:"start"});$("journal-faculty")?.focus({preventScroll:true});},"secondary",actions);button("Wróć na korytarz",closeModal,"secondary",actions);
}
function openBreakGame(){
 if(!window.SchoolBreakGame?.mount){toast("Gra pamięciowa jest chwilowo niedostępna.");return;}
 activeLesson=null;quest=null;showModal("lesson");
 gymWorkshop=SchoolBreakGame.mount($("lesson-content"),{onComplete:()=>{const r=sim.markActivity("playground");updateHUD();chime("correct");return r;},onClose:closeModal});
}
function openPlayground(){
 showModal("lesson");chime("interaction");let next=1,errors=0;
 const host=$("lesson-content");host.innerHTML='<div class="eyebrow">PRZERWA • REKREACJA</div><h2>Plac zabaw</h2><p>Odpocznij na świeżym powietrzu albo zagraj w wirtualne klasy. Wybierz pola od 1 do 8 we właściwej kolejności, bez limitu czasu.</p><div id="playground-count" class="panel" role="status">Znajdź pole 1.</div><div id="playground-tiles" class="choices" aria-label="Pola do gry w klasy"></div><div class="action-row" id="playground-actions"></div>';
 const tiles=$("playground-tiles"),status=$("playground-count"),actions=$("playground-actions");
 const seq=[4,7,1,6,3,8,2,5];
 const reset=()=>{next=1;errors=0;status.textContent="Znajdź pole 1.";for(const b of tiles.children){b.disabled=false;b.classList.remove("good");}};
 for(const value of seq){const b=button(String(value),()=>{if(value!==next){errors++;chime("interaction");status.textContent="Szukamy pola "+next+". Spróbuj jeszcze raz.";return;}b.disabled=true;b.classList.add("good");chime("correct");next++;if(next<=8)status.textContent="Świetnie! Teraz pole "+next+".";else{const r=sim.markActivity("playground");status.textContent="Ukończono klasy! "+(errors===0?"Bez pomyłki. ":"Pomyłki: "+errors+". ")+(r?.message||"");updateHUD();}},"choice",tiles);b.setAttribute("aria-label","Pole "+value);}
 button("Jeszcze raz",reset,"secondary",actions);button("Kredowe echo · gra pamięciowa",openBreakGame,"primary",actions);button("Odpocznij",()=>{const r=sim.markActivity("playground");status.textContent=r?.message||"Odpoczywasz na placu zabaw.";updateHUD();},"primary",actions);button("Wróć na dziedziniec",closeModal,"secondary",actions);
}
function openStaffRoom(){
 showModal("lesson");
 const el=$("lesson-content");el.innerHTML='<div class="eyebrow">SZKOŁA • POKÓJ NAUCZYCIELSKI</div><h2>Spotkaj kadrę</h2><p>Wybierz osobę z listy. Zobaczysz jej rolę i możesz obejrzeć jej fikcyjny model 3D. To miejsce w grze, nie rzeczywisty dyżur.</p><label>Osoba z kadry <select id="staff-room-person"></select></label><div class="panel" id="staff-room-card" aria-live="polite"></div><div class="action-row" id="staffroom-actions"></div>';
 const selector=$("staff-room-person"),card=$("staff-room-card"),items=faculty?.staff||[],actions=$("staffroom-actions");
 for(const [i,p] of items.entries()){const o=document.createElement("option");o.value=String(i);o.textContent=p.name;selector.appendChild(o);}
 const refresh=()=>{
  const p=items[Number(selector.value)];card.replaceChildren();if(!p)return;
  const header=document.createElement("h3");header.textContent=p.name;const info=document.createElement("p");info.textContent=p.role;card.append(header,info);
  const lessonsHere=(p.subjects||[]).map(subj).filter(Boolean);
  const note=document.createElement("small");note.textContent=lessonsHere.length?"Przedmioty z lekcjami w grze: "+lessonsHere.map(s=>s.label).join(", ")+".":"Ta rola nie ma osobnej lekcji w symulatorze.";card.append(note);
 };
 selector.addEventListener("change",refresh);refresh();
 const roomActor=()=>{const p=items[Number(selector.value)];if(!p)return null;return player.npcs.find(a=>a.kind==="teacher"&&a.staffName===p.name)||{id:"staff-support-"+String(Number(selector.value)+1).padStart(2,"0"),kind:"adult",role:p.role};};
 if(window.SchoolStaffStudio&&items.length){const portrait=button("Obejrzyj postać w 3D",()=>window.SchoolStaffStudio.show(items[Number(selector.value)].name,portrait),"primary",actions);}
 button("Porozmawiaj z wybraną postacią",()=>{const a=roomActor();if(a)speakNPC(greetActor(a,"break"),a,"direct",undefined,true);},"primary",actions);
 button("Wróć do gry",closeModal,"secondary",actions);
}
function openChessClub(){
 showModal('lesson');
 $('lesson-content').innerHTML='<div id="chess-workshop"></div><div id="chess-coach-dialogue"></div>';
 window.SchoolChessClub.open({host:$('chess-workshop'),dayNumber:sim.state.day,exit:closeModal,motionAllowed:()=>!player.getReducedMotion?.().effective,onMate:()=>{chime('correct');speakNPC('Szachmat!',narratorActor,'direct');}});
 mountFreeConversation($('chess-coach-dialogue'),{id:'chess-coach',kind:'adult'});
}
function interact(item){
 if(!canInput()||!item)return;
 if(selectedTarget?.id===item.id)selectedTarget=null;
 if(item.kind==="stairs"){toast("Idź pieszo po stopniach — nie musisz naciskać E.");return;}if(item.kind==="staffroom"){openStaffRoom();return;}
 if(item.kind==="gym"&&window.SchoolPEPhysics){openGym(item);return;}
 if(item.kind==="teacher"){openTeacher(item);return;}
 if(item.id==="chess-coach"){openChessClub();return;}
 if(item.kind==="npc"){openDialogue(item);return;}
 if(item.kind==="snack"){openCanteen();return;}
 if(item.kind==="activity"){openPractical(item);return;}
 if(item.kind==="lesson"){openLesson(item);return;}
 if(item.kind==="director"){openDirector();return;}
 if(item.kind==="washroom"){openWashroom();return;}
 if(item.kind==="toilet"){toast("Podejdź do toalety i użyj małego przycisku interakcji.");return;}
 if(world.concertHall&&item.id===world.concertHall.stationId){openParty($("interact-btn"));return;}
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
 const dlg=$("mp-dialog");
 if(!dlg)return {open(){},isOpen:()=>false,actors:()=>player.npcs,tick(){},badge(){}};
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
  q("state").textContent=!publicBuild?"Wspólny spacer działa w symulatorze szkoły. Wyślij znajomemu ten sam link.":!supported()?"Ta przeglądarka nie obsługuje wspólnej gry. Nadal możesz grać samodzielnie.":detail||(transport==="relay"&&state==="waiting-answer"?"Pokój gotowy. Czekasz, aż znajomy dołączy.":statusText[state])||statusText.idle;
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
  q("play").hidden=!connected;q("play").textContent=running?"Wróć do wspólnej gry":"Wejdź do wspólnej gry";
  q("hud").hidden=!connected;
 }
 function stateChanged(s,msg){
  const wasConnected=state==="connected";state=s;detail=msg||"";
  if(s==="connected"||s==="error"||s==="closed"){if(!(s==="error"&&mode==="join"))wipe();else q("output").value="";note();ghost=txPos=null;lastTx=-Infinity;}
  if(s==="closed"){mode=role=null;session=null;sessionTransport=null;}
  display();
  if(!dlg.open&&running){if(s==="connected")toast("Znajomy dołączył do wspólnej gry.");else if(wasConnected)toast("Znajomy rozłączył się. Możesz dalej grać solo.");}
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
 function open(){if(dlg.open)return;if(modal)closeModal();player.clearInput?.();releasePointer();display();dlg.showModal();showScreen();q("close").focus();}
 function badge(){
  if(state!=="connected")return;
  const r=session.getRemote(),c=player.camera;let hint="Znajomy · czekam na pozycję";
  if(r){if(r.floor!==floorID())hint="Znajomy · "+floorName(r.floor);
   else{const dx=r.x-c.x,dz=r.z-c.z,range=Math.hypot(dx,dz),a=Math.atan2(dx,dz)-c.yaw,dir=Math.atan2(Math.sin(a),Math.cos(a));hint=range<.7?"Znajomy · obok ciebie":("Znajomy "+(Math.abs(dir)<.6?"↑":Math.abs(dir)>2.5?"↓":dir>0?"→":"←")+" "+Math.round(range)+" m");}}
  if(q("hud").textContent!==hint)q("hud").textContent=hint;
 }
 function tick(now,dt){
  if(state!=="connected"||!running||document.hidden)return;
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
  // Relay receives at about 1 Hz, so an ordinary running step spans multiple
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
 q("close").addEventListener("click",()=>dlg.close());dlg.addEventListener("close",()=>{showScreen();if(running)canvas.focus({preventScroll:true});});
 q("host").addEventListener("click",()=>action("host"));q("join").addEventListener("click",()=>{mode="join";role="guest";state="idle";detail="";note();display();q("input").focus();});
 q("transport").addEventListener("change",()=>{if(!mode&&!busy){chooseTransport(q("transport").value);display();}});
 q("input").addEventListener("input",()=>{const v=q("input").value.trim();if(mode==="join"&&!busy){if(relaySupported()&&v.startsWith("RELAY1."))chooseTransport("relay");else if(directSupported()&&v.startsWith("KLASA1."))chooseTransport("direct");display();}q("apply").disabled=busy||!v;});
 q("apply").addEventListener("click",()=>action(role==="guest"?"join":"reply"));
 q("copy").addEventListener("click",async()=>{const out=q("output");if(!out.value)return;try{await navigator.clipboard.writeText(out.value);note("Kod skopiowany. Prześlij go prywatnie.");}catch{out.focus();out.select();note("Kod zaznaczony. Skopiuj go skrótem Ctrl+C lub z menu kopiowania.");}});
 q("play").addEventListener("click",()=>{dlg.close();if(!running)go(sim.state.mode||"free");else canvas.focus({preventScroll:true});});
 q("reset").addEventListener("click",reset);
 window.addEventListener("pagehide",()=>{if(session||mode)reset();});
 return {open,isOpen:()=>dlg.open,tick,actors,badge};
})();

$("start-btn").addEventListener("click",enterSchool);
$("free-btn").addEventListener("click",()=>go("free"));
function openAerial(){
 if(aerial)return;
 if(modal)closeModal();
 releasePointer();player.clearInput();
 const pane=document.createElement("section");
 pane.id="aerial-view";pane.setAttribute("aria-label","Szkoła z góry");
 pane.style.cssText="position:fixed;inset:0;z-index:10000;touch-action:none;cursor:grab;display:flex;align-items:center;justify-content:end;flex-direction:column;padding:16px;box-sizing:border-box";
 const bar=document.createElement("div");
 bar.style.cssText="background:#153633ee;border:1px solid #ffffff50;border-radius:20px;box-shadow:0 6px 24px #0003;padding:8px;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;max-width:100%";
 pane.append(bar);
 const hidden=[...document.querySelectorAll('#start-screen,#hud,#touch-pad,#toast,#interact-hint')].map(e=>[e,e.hidden]);
 hidden.forEach(([e])=>e.hidden=true);
 let yaw=.34,elev=1.04,radius=89,drag=null;
 function paint(){
   elev=Math.max(.22,Math.min(Math.PI/2,elev));
   radius=Math.max(26,Math.min(115,radius));
   const viewRadius=radius*Math.max(1,Math.min(1.33,.84*innerHeight/innerWidth));const range=viewRadius*Math.cos(elev);
   aerial={x:-6-range*Math.sin(yaw),z:21-range*Math.cos(yaw),y:3+viewRadius*Math.sin(elev),yaw,pitch:-elev,aerial:true};rendered=false;
 }
 function close(){
   pane.remove();document.removeEventListener('keydown',key,true);aerial=null;rendered=false;
   hidden.forEach(([e,h])=>e.hidden=h);showScreen();(running?canvas:$('aerial-btn')).focus({preventScroll:true});
 }
 function key(e){
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return;}
   if(e.key==='Tab'){const all=[...bar.querySelectorAll('button')];e.preventDefault();all[(all.indexOf(document.activeElement)+(e.shiftKey?-1:1)+all.length)%all.length].focus();return;}
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();
   if(e.key==='ArrowLeft')yaw-=.11;if(e.key==='ArrowRight')yaw+=.11;
   if(e.key==='ArrowUp')elev+=.08;if(e.key==='ArrowDown')elev-=.08;
   if(e.key==='+')radius-=4;if(e.key==='-')radius+=4;paint();
 }
 document.addEventListener('keydown',key,true);
 pane.onpointerdown=e=>{if(e.target!==pane)return;pane.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,elev];};
 pane.onpointermove=e=>{if(!drag)return;yaw=drag[2]+(drag[0]-e.clientX)*.006;elev=drag[3]+(e.clientY-drag[1])*.005;paint();};
 pane.onlostpointercapture=pane.onpointerup=pane.onpointercancel=()=>drag=null;
 pane.onwheel=e=>{e.preventDefault();radius+=Math.sign(e.deltaY)*4;paint();};
 for(const [text,fn] of [["Z góry",()=>{yaw=0;elev=Math.PI/2;radius=85;}],["Od ulicy",()=>{yaw=.16;elev=.52;radius=67;}],["Od hali",()=>{yaw=3.63;elev=.57;radius=69;}],["−",()=>radius+=7],["+",()=>radius-=7]]){
   const el=button(text,()=>{fn();paint();},"secondary",bar);el.style.cssText="background:#f8f3e7;color:#153633;min-height:38px;padding:8px 14px";
   if(text.length===1)el.setAttribute('aria-label',text==='+'?'Przybliż':'Oddal');
 }
 const exit=button("Wróć",close,"primary",bar);
 document.body.append(pane);exit.focus();paint();
}
$("aerial-btn").addEventListener("click",openAerial);
function openPlan(){
 const standalone=location.protocol==="file:"&&!location.pathname.endsWith("/index.html");
 window.open(standalone?"https://obelix95x-del.github.io/dzien-w-jutrzence-public/plan.html":"./plan.html","_blank","noopener");
}
$("plan-btn").addEventListener("click",openPlan);

$("facade-btn").addEventListener("click",showFacade);
$("continue-btn").addEventListener("click",()=>go(sim.state.mode||"school"));
$("party-launch")?.addEventListener("click",ev=>openParty(ev.currentTarget));
$("party-open")?.addEventListener("click",ev=>openParty(ev.currentTarget));
$("menu-btn").addEventListener("click",showMenu);
$("close-menu").addEventListener("click",closeModal);
$("close-lesson").addEventListener("click",closeModal);
$("interact-btn").addEventListener("click",()=>player.interact());
{
 const hint=$("interact-hint"),quick=document.createElement("button"),status=document.createElement("div");
 quick.id="toilet-use";quick.type="button";quick.className="interact";quick.hidden=true;quick.textContent="F • Skorzystaj";quick.setAttribute("aria-label","Skorzystaj z toalety");
 quick.addEventListener("click",()=>player.useToilet?.());
 status.id="toilet-status";status.hidden=true;status.setAttribute("role","status");status.setAttribute("aria-live","polite");hint.append(quick,status);
}
document.addEventListener("keydown",ev=>{
 if($("character-gallery")?.open||party?.isOpen?.())return;
 if(modal==="lesson"&&quest&&$("answers")&&!quest.answered&&!quest.done&&!ev.repeat&&/^Key[A-D]$/.test(ev.code)&&!ev.ctrlKey&&!ev.altKey&&!ev.metaKey){const i=ev.code.charCodeAt(3)-65;const q=activeLesson?.lesson?.questions[quest.q];if(q&&i>=0&&i<q.choices.length){ev.preventDefault();chooseAnswer(i);return;}}
 if(ev.code==="Escape"&&modal&&!ev.defaultPrevented){ev.preventDefault();closeModal();}
 if(ev.code==="Tab"&&modal){const root=$(modal==="menu"?"menu-modal":"lesson-modal");const focusables=[...root.querySelectorAll("button:not(:disabled),[href],input:not(:disabled),select:not(:disabled),summary,[tabindex='0']")].filter(x=>!x.hidden&&x.getClientRects().length);if(focusables.length){const first=focusables[0],last=focusables[focusables.length-1];if(ev.shiftKey&&document.activeElement===first){ev.preventDefault();last.focus()}else if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first.focus()}}}
});
window.addEventListener("resize",()=>{renderer.resize();rendered=false;});
window.addEventListener("pagehide",()=>{saveProgress();stopNPCSpeech();partyAnnouncements?.stop?.();});
document.addEventListener("visibilitychange",()=>{if(document.hidden){player.clearInput?.();saveProgress();classroomSession?.clock.pause();stopNPCSpeech();updateClassroomClock();}last=performance.now();fpsSampleStart=null;fpsFrames=0;framePolicy.reset();rendered=false;});
let renderRetry=0,renderErrors=0;
let digitalCueStarted=false,digitalCueNotice=false;
let partyDanceActive=false,partyDanceCheckAt=0,partyDanceBpm=124,partyMusicActive=false,partyVisualActive=false;
function nearConcert(){const h=world.concertHall?.bounds,c=player.camera;return !!h&&c.x>=h.minX&&c.x<=h.maxX&&c.z>=h.minZ&&c.z<=h.maxZ;}
function updatePartyAttendance(now,st){
 const playing=!!(running&&!document.hidden&&st?.playing&&!partyEventSpeaking()&&!st?.celebrating);
 const intent=!!(st?.wants||st?.demoRemaining!==null&&st?.demoRemaining!==undefined);
 const nearby=nearConcert(),lastMinutes=Number.isFinite(st?.remaining)&&st.remaining>0&&st.remaining<=240;
 if(running&&(intent||nearby&&partyGatherUntil>now||lastMinutes&&(nearby||partyGatherUntil>now)))partyGatherUntil=Math.max(partyGatherUntil,now+300000);
 const active=!!(running&&partyGatherUntil>now),bpm=st?.local?124:Number.isFinite(st?.bpm)?st.bpm:[116,124,132][st?.track]||124;
 if(active!==partyDanceActive||bpm!==partyDanceBpm){partyDanceActive=active;partyDanceBpm=bpm;player.setPartyActive?.(active,bpm);}
 player.setPartyDancing?.(playing);concertAudience?.update?.({playing,tempo:bpm,speech:partyEventSpeaking(),hidden:document.hidden});
 const music=!!(running&&!document.hidden&&st?.wants);
 const visual=!!(running&&!document.hidden&&(music||st?.celebrating));
 if(visual!==partyVisualActive){partyVisualActive=visual;renderer.setConcertActive?.(visual);}
 if(music!==partyMusicActive){partyMusicActive=music;renderer.setConcertTitleActive?.(music);}
}

function loop(now){
 try{
  // Preserve real walking time down to 10 FPS; large stalls are bounded, never replayed.
  const dt=Math.min(.10,Math.max(0,(now-last)/1000));last=now;
  if(aerial){if(!rendered&&!document.hidden){renderer.render(aerial,[],now/1000);rendered=true;}requestAnimationFrame(loop);return;}
  const studio=galleryOpen(),paused=!!modal||meeting.isOpen()||studio||!!party?.isOpen?.();
  partyAnnouncements?.update?.({muted,volume:soundVolume*voiceVolume,hidden:document.hidden});
  party?.update?.({now,active:running,muted,masterVolume:soundVolume,speaking:!!voiceStateCache?.speaking||partyEventSpeaking(),hidden:document.hidden,reducedMotion:player.getReducedMotion?.().effective});
  const st=party?.status?.();
  const finaleDuration=window.SchoolConcertSky?.DURATION||42;
  renderer.setConcertSkyActive?.(Number.isFinite(st?.celebrationElapsedSec)&&st.celebrationElapsedSec>=0&&st.celebrationElapsedSec<finaleDuration?st.celebrationElapsedSec:false);
  if(now>=partyDanceCheckAt){partyDanceCheckAt=now+200;updatePartyAttendance(now,st);}
  concertShow?.update?.({now,active:running,playing:!!st?.playing,wants:!!st?.wants,track:st?.local?1:st?.track,timeSec:st?.timeSec,durationSec:st?.durationSec,hidden:document.hidden,midnightSpeaking:partyEventSpeaking()||!!st?.celebrating,nearby:!!world.concertHall&&Math.abs(player.camera.x)<=16&&player.camera.z>=55&&player.camera.z<=85.8,reducedMotion:player.getReducedMotion?.().effective,actors:player.npcs});
  if(!running||document.hidden||paused){fpsSampleStart=null;fpsFrames=0;}
  updatePartyActors(now,st);
  // Countdown and historical midnight remain authoritative. A visible, opt-in
  // fictional character cue may prepare during the final seconds of either.
  const prep=st?.demoRemaining!==null&&st?.demoRemaining!==undefined?st.demoRemaining:!st?.afterMidnight?st?.remaining:null;
  const preparing=Number.isFinite(prep)&&prep>0&&prep<=6;
  const showActive=!!st?.celebrating||partyCheerActive(now);
  let paintCue=false;
  if(running&&!document.hidden&&!studio&&!meeting.isOpen()&&!modal){
   if(!preparing){digitalCueStarted=false;digitalCueNotice=false;}
   else if(nearConcert()&&!showActive&&!digitalCueStarted&&prep>=4){
    if(player.beginDigitalShowCue?.()){digitalCueStarted=true;toast("Pan Marek podchodzi do dekoracyjnej konsoli cyfrowego pokazu.");}
   }else if(nearConcert()&&!showActive&&!digitalCueStarted&&prep<=3&&!digitalCueNotice){digitalCueNotice=true;toast("Pan Marek jeszcze idzie do hali — gdy będzie przy scenie, uruchom próbę ponownie.");}
   paintCue=!!player.updateDigitalShowCue?.(dt,{showActive,demoActive:preparing});
  }
  if(!document.hidden){player.update(dt,canInput());updateSteps();ambientTick(now);meeting.tick(now,dt);}
  const speakingForeground=partyEventSpeaking()||!!st?.celebrating||(voiceStateCache?.speaking&&voiceStateCache.priority!=="ambient");
  dialogueScene?.update?.({now,active:running&&!document.hidden&&!studio&&!paused&&!speakingForeground&&ambientVoices&&(npcVoices||npcSubtitles)&&(npcSubtitles||(!muted&&soundVolume>0&&voiceVolume>0)),player:player.camera,actors:campusDialogueActors,phase:phase(),world});
  const paintCelebration=(partyCheerActive(now)||now<partySpeechUntil||st?.celebrating||paintCue)&&!!party?.isOpen?.()&&!modal&&!studio&&!meeting.isOpen();
  if(framePolicy.shouldRender(now,{running,hidden:document.hidden||studio,paused:paused&&!paintCelebration,quality:qualityPrefs,dirty:!rendered})&&now>=renderRetry){
   try{renderer.render(player.camera,dialogueScene?.decorate?.(meeting.actors(),now)||meeting.actors(),now/1000);rendered=true;renderErrors=0;if(!paused)sampleFPS(now);}
   catch(e){if(!renderErrors){console.error(e);toast("Błąd grafiki. Ponawiam próbę wyświetlenia; dziennik nadal działa.");}renderErrors++;renderRetry=now+Math.min(8000,1000*2**Math.min(3,renderErrors-1));rendered=false;}
  }
  if(running&&!document.hidden&&!studio&&now-lastHUD>=180){lastHUD=now;updateHUD();meeting.badge();}
  if(running&&!document.hidden&&!paused&&now-lastPoseSave>=6000){lastPoseSave=now;savePose();}
 }catch(e){console.error(e);toast("Błąd gry. Odśwież stronę, zapis powinien pozostać.");return}
 requestAnimationFrame(loop);
}
showScreen();renderer.resize();requestAnimationFrame(loop);
window.SchoolGame={world,lessons,sim,player,renderer,debug:{openLesson,beginQuiz,chooseAnswer,finishLesson,showMenu,closeModal,openHomework,openPractical,openDialogue,openTeacher},get running(){return running},get modal(){return modal}};
})();
