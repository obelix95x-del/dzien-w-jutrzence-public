/* Fictional concert cast and show program. Original instrumentals and new public-domain
   score arrangements stored locally in party/. No imitation of living artists, avatar copying,
   navigation targets, collision, saves, timing events or network access. */
(function(root){
"use strict";
const ids={host:"concert-host",keys:"concert-keys",drums:"concert-drums"};
const cast=Object.freeze({
 host:Object.freeze({name:"Iskra • prowadzenie",role:"Prowadzenie koncertu · fikcyjny wykonawca",color:"#bc6785",fallback:{x:0,z:79.4,y:1.07,yaw:Math.PI}}),
 keys:Object.freeze({name:"Echo • klawisze",role:"Klawisze · fikcyjny wykonawca",color:"#325f92",fallback:{x:-4.8,z:81.3,y:1.07,yaw:Math.PI}}),
 drums:Object.freeze({name:"Puls • rytm",role:"Perkusja · fikcyjny wykonawca",color:"#ac7a38",fallback:{x:4.8,z:81.9,y:1.07,yaw:Math.PI}})
});
const PROGRAM=Object.freeze([
 {file:"disco.mp3",label:"Korytarz disco",genre:"Disco · 116 BPM",bpm:116,title:"I. Rozgrzewka taneczna",announcement:"Dobry wieczór! Zaczynamy od szkolnego disco. Zapraszamy na parkiet!",encourage:"Podkręcamy energię! Kto ma ochotę zatańczyć?",closing:"Brawo! Wielkie dzięki za wspólny taniec."},
 {file:"pop.mp3",label:"Północny błysk",genre:"Pop · 124 BPM",bpm:124,title:"II. Światła koncertu",announcement:"Przed nami Północny błysk. Czas na światła i wspólny rytm!",encourage:"Niech cała sala złapie ten sam rytm!",closing:"Dzięki za waszą energię. Przed nami kolejna część programu."},
 {file:"electro.mp3",label:"Trójka odlicza",genre:"Electro · 132 BPM",bpm:132,title:"III. Elektroniczny finał",announcement:"A teraz elektroniczny finał! Zespół gra jeszcze jeden numer.",encourage:"Brawo, parkiet! Jeszcze trochę wspólnej zabawy.",closing:"Dziękujemy za koncert! Chwile odpoczynku też są częścią imprezy."},
 {"file":"funiculi.mp3","label":"Funiculì Funiculà (1880)","genre":"Tarantela · 132 BPM","bpm":132,"title":"IV. Włoski taniec","announcement":"Przed nami Funiculì Funiculà (1880), nowa wersja instrumentalna dawnej melodii.","encourage":"Zapraszamy do wspólnego tańca!","closing":"Brawo! A teraz chwila noworocznej atmosfery."},
 {"file":"auld-lang-syne-2027.mp3","label":"Auld Lang Syne (1806)","genre":"Noworoczny pop · 118 BPM","bpm":118,"title":"V. Noworoczne pożegnanie","announcement":"Czas na Auld Lang Syne (1806), nową aranżację tradycyjnej melodii.","encourage":"Wspólny rytm i życzenia na Nowy Rok!","closing":"Dziękujemy za wspólne świętowanie. Muzyka może grać dalej."}
].map(Object.freeze));
const roles=Object.keys(cast),stageIds=new Set(roles.map(r=>ids[r]));
const finite=n=>Number.isFinite(n);
function install(world=root.SchoolWorld){
 if(!world?.concertHall||!Array.isArray(world.npcs))return [];
 const floor=world.concertHall.stageActors||{},added=[];
 for(const role of roles){
  const id=ids[role],design=cast[role],pos=floor[role]||design.fallback;
  // A static stage performer intentionally has no playable approach or roaming AI.
  // Position must be on the invented hall's elevated stage (not a real school).
  const xyz=[pos.x,pos.z,pos.y??1.07,pos.yaw??Math.PI];
  if(!xyz.every(finite)||Math.abs(xyz[0])>10||xyz[1]<78.7||xyz[1]>84.8||xyz[2]<1.05||xyz[2]>1.20)continue;
  const existing=world.npcs.find(a=>a.id===id);
  if(existing){if(existing.stageOnly&&existing.performerRole===role)added.push(existing);continue;}
  const actor={id,name:design.name,role:design.role,kind:"adult",fictional:true,stageOnly:true,ambientDisabled:true,performerRole:role,color:design.color,floor:0,x:xyz[0],z:xyz[1],y:xyz[2],yaw:xyz[3],waypoints:[],walkBlend:0,walkPhase:0,speed:0,dancing:false,performing:false,danceBpm:116,showBeat:0,showPhase:"idle"};
  world.npcs.push(actor);added.push(actor);
 }
 return added;
}
function create({world=root.SchoolWorld,onCue}={}){
 const source=install(world);
 let lastActors=null,stage=source,previousNow=null,lastTrack=-1,lastSeconds=0,age=0,lastPlaying=false,knownDuration=null,phase="idle",cue="Scena gotowa. Uruchom muzykę, aby rozpocząć koncert.",seen=0,epoch=0,beat=0,track=0;
 function setStage(next){
  const list=Array.isArray(next)?next:world?.npcs;
  if(list===lastActors)return;
  lastActors=list;
  stage=Array.isArray(list)?list.filter(a=>a.stageOnly&&stageIds.has(a.id)):source;
 }
 function notify(key,text,elapsed,allow){
  const mask=key==="intro"?1:key==="encourage"?2:4;
  if(seen&mask)return;
  seen|=mask;cue=text;
  if(allow&&typeof onCue==="function"){
   const actor=stage.find(a=>a.performerRole==="host")||source.find(a=>a.performerRole==="host")||null;
   onCue({id:"concert-"+epoch+"-"+key,actor,role:"host",text,track,phase:key,elapsed});
  }
 }
 function update({now=0,active=false,playing=false,wants=playing,track:i=track,timeSec,durationSec,hidden=false,midnightSpeaking=false,reducedMotion=false,actors,nearby=true}={}){
  setStage(actors);
  const position=Number.isFinite(timeSec)&&timeSec>=0?timeSec:null;
  const next=Number.isInteger(i)&&i>=0&&i<PROGRAM.length?i:track;
  const running=!!(active&&playing&&!hidden),dt=Number.isFinite(now)&&previousNow!==null?Math.max(0,Math.min(.25,(now-previousNow)/1000)):0;
  if(Number.isFinite(now))previousNow=now;
  const seekBack=position!==null&&next===lastTrack&&position<lastSeconds-2;
  const naturalRestart=lastPlaying&&!running&&position!==null&&position===0&&lastSeconds>2;
  if(next!==lastTrack||seekBack||naturalRestart){
   lastTrack=next;track=next;age=0;seen=0;epoch++;knownDuration=null;
   cue="Za chwilę: "+PROGRAM[track].label+".";
  }
  if(finite(durationSec)&&durationSec>0)knownDuration=durationSec;
  if(position!==null)age=position;else if(running)age+=dt;
  lastPlaying=running;lastSeconds=age;
  const number=PROGRAM[track];beat=(age*number.bpm/60)%1;
  const end=knownDuration!==null&&knownDuration>14&&age>=knownDuration-7;
  const middle=knownDuration!==null?Math.max(8,Math.min(24,knownDuration*.48)):24;
  if(!running)phase=hidden?"hidden":wants?"paused":"idle";
  else if(midnightSpeaking)phase="midnight";
  else if(age<6)phase="intro";
  else if(end)phase="finale";
  else phase="playing";
  if(running){
   const allow=!!(!midnightSpeaking&&nearby);
   // Late entry or a scrub never plays an entire backlog of introductions.
   if(age<=6)notify("intro",number.announcement,age,allow);else seen|=1;
   if(age>=middle&&age<middle+3&&!end)notify("encourage",number.encourage,age,allow);else if(age>=middle+3)seen|=2;
   if(end)notify("closing",number.closing,age,allow&&age<(knownDuration-1));
  }
  const moving=running&&!midnightSpeaking&&!reducedMotion;
  for(const a of stage){
   a.performing=running&&!midnightSpeaking;
   a.dancing=moving;a.danceBpm=number.bpm;a.showBeat=beat;a.showPhase=phase;
   // Presentation gesture only: a prerecorded PA announcement is optional.
   // Do not simulate singing lyrics over the instrumental or steal midnight speech.
   const announcing=moving&&a.performerRole==="host"&&(phase==="intro"||(age>=middle&&age<middle+3&&!end));
   if(announcing){a.concertSpeaking=true;a.speaking=true;a.talkAmount=.55;}else if(a.concertSpeaking){a.concertSpeaking=false;a.speaking=false;a.talkAmount=0;}
  }
  return phase;
 }
 function status(){
  return Object.freeze({track,program:PROGRAM[track],phase,cue,playing:phase==="playing"||phase==="intro"||phase==="finale",elapsed:age,duration:knownDuration,bpm:PROGRAM[track].bpm,beat,performers:stage.length});
 }
 return Object.freeze({update,status});
}
const api=Object.freeze({install,create,PROGRAM});root.SchoolConcertShow=api;
if(root.SchoolWorld)install(root.SchoolWorld);
if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window==="undefined"?globalThis:window);
