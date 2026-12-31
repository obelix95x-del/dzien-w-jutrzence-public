/* Fictional Polish character voices. Uses only voice synthesis explicitly
 * reported as local by the browser. No microphone, recording, cloning, network,
 * service keys or reproduction of any real person's voice. */
(function(global){
'use strict';
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const finite=(v,d)=>Number.isFinite(v)?v:d;
const priorities=Object.freeze({ambient:0,narration:1,direct:2});
const owns=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const normalizePriority=p=>owns(priorities,p)?p:'direct';
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function profileOf(actor={},voices=[]){
 if(typeof actor==='string')actor={id:actor};actor=actor&&typeof actor==='object'?actor:{};
 const id=String(actor.id||actor.teacherKey||actor.voiceKey||'school-narrator');
 // Roles distinguish only fictional actor classes. Never infer a real age,
 // gender, voice, or identity from a name, photograph or an appearance.
 const tag=String(actor.kind||'').toLowerCase(),jobRole=String(actor.role||''),isTeacher=tag==='teacher'||id.startsWith('teacher-')||/nauczyciel|dyrektor/i.test(jobRole);
 const isAdult=isTeacher||tag==='adult'||id.startsWith('staff-support-')||id.startsWith('cleaner-')||id==='canteen-worker'||/opiekun|pracownik|sprzątacz/i.test(jobRole)||['jan','rozmowa-radosz','rozmowa-melania'].includes(id);
 const role=isTeacher?'teacher':isAdult?'adult':id==='school-narrator'||tag==='narrator'?'narrator':'student';
 // Several base designs with slight stable individual shifts; enough to be
 // distinct even if one system voice exists. The browser may quantize pitch/rate.
 const h=hash('fictional-school-voice-v35:'+id),r=(h&65535)/65535,p=(h>>>16)/65535;
 const ranges={teacher:[.86,1.08,.82,1.14],adult:[.88,1.10,.83,1.14],narrator:[.93,1.02,.92,1.04],student:[.94,1.14,1.01,1.29]};
 const limits=ranges[role],rate=+(limits[0]+(limits[1]-limits[0])*r).toFixed(4),pitch=+(limits[2]+(limits[3]-limits[2])*p).toFixed(4);
 const voice=voices.length?voices[hash('voice-choice:'+id)%voices.length]:null;
 // These three voices are generic fictional actors. Only intentional design
 // presets, not real names, real gender assumptions or real voices are used.
 // Explicit fictional casting choices: a short haircut need not imply a lower voice.
 const castHint=id.startsWith('staff-support-')||id==='tamara'?'soft':'';
 const design=String(actor.voicePresentation||castHint);let clipVoice=['gosia','darkman','mc_speech'][hash('bundled-voice:'+id)%3];
 if(design==='soft')clipVoice='gosia';else if(design==='deep')clipVoice='darkman';else if(design==='neutral')clipVoice='mc_speech';
 else if(role!=='narrator'&&global.SchoolCharacterProfiles?.get){
  // Optional costume/hairstyle design is itself fictional, and provides an
  // explicit authored presentation hint, not a guess about a real person.
  // Never look at staff names. A matching fictional style gets a plausible voice.
  const character=global.SchoolCharacterProfiles.get({id,kind:actor.kind,role:actor.role});
  if(character?.fictional){
   const soft=['tied','long','bob','wavy'].includes(character.hairStyle)||character.design?.cut==='cross-scarf';
   clipVoice=soft?'gosia':hash('low-voice:'+id)%2?'darkman':'mc_speech';
  }
 }
 const clipRate=+(role==='student'?.99+.15*r:.88+.23*r).toFixed(4);
 return Object.freeze({id,role,rate,pitch,clipVoice,clipRate,voiceName:voice?String(voice.name||'Lokalny głos polski'):null,voiceURI:voice?String(voice.voiceURI||''):null,voice});
}
function isLocalPolish(v){return v&&v.localService===true&&/^pl(?:[-_]|$)/i.test(String(v.lang||''));}
function normalText(text){return String(text??'').trim().slice(0,4800);}
function ownClipURL(value){
 // Packaged audio paths on this game origin, or embedded audio for the offline
 // build. An untrusted manifest cannot turn a school dialogue into a remote URL.
 if(typeof value!=='string'||!value.trim()||value.includes('\\'))return false;
 const s=value.trim();
 if(/^data:audio\/(?:mpeg|mp3|wav|ogg|webm|x-wav);base64,/i.test(s)||/^blob:/i.test(s))return true;
 if(/^\/\//.test(s))return false;
 if(/^[a-z][a-z0-9+.-]*:/i.test(s)){
  try{const u=new URL(s);return (u.protocol==='http:'||u.protocol==='https:')&&u.origin===global.location?.origin;}catch{return false;}
 }
 return !/[\x00-\x20]/.test(s);
}
function words(text){
 const raw=normalText(text),max=220,out=[];
 let s=raw.replace(/\s+/gu,' ').trim();
 // Short utterances avoid platform truncation/stalls on long teacher explanations.
 // Prefer sentence or clause boundaries. Don't split a Polish word unless it itself
 // exceeds the cap. A job owns all of its chunks (no interleaving).
 while(s.length>max){let cut=-1;
  for(let i=max;i>=Math.floor(max*.48);i--)if(/[.!?;:]/.test(s.charAt(i-1))&&/\s/.test(s.charAt(i))){cut=i;break;}
  if(cut<0){const split=s.lastIndexOf(' ',max);cut=split>0?split:max;}
  const piece=s.slice(0,cut).trim();if(piece)out.push(piece);s=s.slice(cut).trim();
 }
 if(s)out.push(s);return out;
}
function create(opts={}){
 const synth=owns(opts,'speechSynthesis')?opts.speechSynthesis:global.speechSynthesis;
 const Utterance=owns(opts,'Utterance')?opts.Utterance:global.SpeechSynthesisUtterance;
 const schedule=opts.setTimeout||global.setTimeout.bind(global),clearTimer=opts.clearTimeout||global.clearTimeout.bind(global);
 const now=typeof opts.now==='function'?opts.now:Date.now;
 const observer=typeof opts.onState==='function'?opts.onState:null;
 const AudioCtor=owns(opts,'Audio')?opts.Audio:global.Audio;
 const clipLookup=typeof opts.clipLookup==='function'?opts.clipLookup:typeof global.SchoolNPCClips?.lookup==='function'?((...args)=>global.SchoolNPCClips.lookup(...args)):null;
 const clipsSupported=typeof AudioCtor==='function'&&!!clipLookup;
 const ttsSupported=!!synth&&typeof synth.getVoices==='function'&&typeof synth.speak==='function'&&typeof synth.cancel==='function'&&typeof Utterance==='function';
 const supported=ttsSupported||clipsSupported;
 let enabled=opts.enabled!==false,volume=clamp(finite(opts.volume,1),0,1),unlocked=false,disposed=false,voices=[],queue=[],current=null,seq=0,generation=0,timeout=null,resumeTimer=null,pending=false,pumping=false,reason=supported?'locked':'unsupported',lastError=null,lastResult=null,changedHandler=null;
 const maxPending=6;
 const state=()=>Object.freeze({supported,available:!disposed&&(clipsSupported||voices.length>0),ttsSupported,clipsSupported,source:current?.source||null,localVoiceCount:voices.length,voices:Object.freeze(voices.map(v=>String(v.name||'Lokalny głos polski'))),unlocked,enabled,volume,speaking:!!current,queued:queue.length,priority:current?.job.priority||null,actorId:current?profileOf(current.job.actor,[]).id:null,reason,lastError,lastResult,disposed});
 function report(){if(observer)try{observer(state());}catch{}}
 function refresh(notify=true){
  if(disposed)return;
  if(!supported){reason='unsupported';if(notify)report();return;}
  if(ttsSupported)try{
   voices=Array.from(synth.getVoices()||[]).filter(isLocalPolish).sort((a,b)=>{const x=String(a.voiceURI||a.name||''),y=String(b.voiceURI||b.name||'');return x<y?-1:x>y?1:0;});
  }catch(e){voices=[];lastError='voice-list';}
  if(!current&&!pending)reason=!enabled||volume<=0?'disabled':!unlocked?'locked':!voices.length&&!clipsSupported?'unavailable':'ready';
  if(notify)report();
 }
 function finish(job,why){
  if(!job||job.done)return;job.done=true;lastResult=why;
  if(typeof job.onEnd==='function')try{job.onEnd(why);}catch{}
 }
 function removeQueued(predicate,why){
  const keep=[],discard=[];for(const j of queue)(predicate(j)?discard:keep).push(j);
  queue=keep;for(const j of discard)finish(j,why);
 }
 function cancelTimer(){if(timeout!==null){clearTimer(timeout);timeout=null;}}
 function delayedPump(ms=32){
  if(disposed||pending)return;
  pending=true;resumeTimer=schedule(()=>{pending=false;resumeTimer=null;pump();},ms);
 }
 function clipFor(text,actor){
  if(!clipsSupported)return null;
  try{
   const p=profileOf(actor,voices),clip=clipLookup(text,p,actor);
   if(clip&&ownClipURL(clip.src))return {src:clip.src,playbackRate:clamp(finite(clip.playbackRate,p.clipRate),.75,1.35)};
  }catch{}
  return null;
 }
 function silenceClip(a,release=true){
  if(!a?.audio)return;
  const audio=a.audio;a.audio=null;
  try{audio.onended=audio.onerror=audio.onloadedmetadata=null;}catch{}
  try{audio.pause();}catch{}
  if(release)try{audio.removeAttribute?.('src');audio.load?.();}catch{}
 }
 function cancelActive(why,wait=true){
  if(!current)return null;
  const a=current,former=a.job;current=null;++generation;cancelTimer();
  // Clear the generation before invoking cancel(): many engines emit a synchronous
  // onerror/onend, and stale asynchronous events can arrive much later.
  reason=why;
  if(wait&&!disposed)delayedPump();
  if(a.source==='clip')silenceClip(a);else if(ttsSupported)try{synth.cancel();}catch(e){lastError='cancel';}
  finish(former,why);report();return former;
 }
 function settleCurrent(token,why){
  if(disposed||!current||current.token!==token)return;
  if(why!=='end'){
   if(!lastError||why==='timeout')lastError=why;
   cancelActive(why);
   return;
  }
  cancelTimer();
  const a=current,job=a.job;
  if(a.source==='clip')silenceClip(a);
  if(a.source!=='clip'&&a.index+1<job.chunks.length){
   // A microtask/gap lets the synthesizer retire its ended utterance before
   // submitting the next. Keep the active job reserved while between chunks.
   current={job,index:a.index+1,token:++generation,utterance:null,source:'tts'};
   const next=current.token;pending=true;
   resumeTimer=schedule(()=>{
    pending=false;resumeTimer=null;
    if(!current||current.token!==next||disposed){pump();return;}
    launch(current);},0);
   report();return;
  }
  current=null;++generation;reason='completed';finish(job,'end');report();
  if(queue.length)delayedPump(16);
 }
 function retryTTS(token,why){
  if(disposed||!current||current.token!==token)return;
  const old=current,job=old.job;
  cancelTimer();current=null;++generation;silenceClip(old);lastError=why;
  // Playback trouble does not replay the clip; try the local browser synthesizer
  // once, with the original text. The same job and callback remain in charge.
  refresh(false);
  if(ttsSupported&&voices.length&&enabled&&volume>0){
   const next={job,index:0,token:++generation,utterance:null,source:'tts'};
   job.clip=null;current=next;launch(next);return;
  }
  reason='unavailable';finish(job,'unavailable');report();if(queue.length)delayedPump();
 }
 function launchClip(a){
  const job=a.job,clip=job.clip,token=a.token;a.source='clip';
  try{
   const audio=new AudioCtor();a.audio=audio;audio.preload='auto';
   audio.volume=clamp(volume*job.volume,0,1);audio.playbackRate=clip.playbackRate;
   // Couple modest tempo/pitch shifts (roughly two semitones at the extremes)
   // with the three generic base timbres. Players hear differing tone as well
   // as cadence, without cartoonish processing or real-person voice matching.
   for(const flag of ['preservesPitch','webkitPreservesPitch','mozPreservesPitch']){
    if(flag in audio)try{audio[flag]=false;}catch{}
   }
   audio.onended=()=>settleCurrent(token,'end');audio.onerror=()=>retryTTS(token,'clip-error');
   audio.onloadedmetadata=()=>{
    if(current?.token!==token||!Number.isFinite(audio.duration))return;
    cancelTimer();
    timeout=schedule(()=>retryTTS(token,'clip-timeout'),clamp(audio.duration*1000/clip.playbackRate+18000,18000,180000));
   };
   timeout=schedule(()=>retryTTS(token,'clip-timeout'),clamp(18000+Math.ceil(job.text.length*110),18000,160000));
   reason='speaking';lastError=null;report();
   if(current?.token!==token||disposed)return;audio.src=clip.src;
   if(current?.token!==token||disposed)return;
   const played=audio.play();if(played&&typeof played.catch==='function')played.catch(()=>retryTTS(token,'clip-play'));
  }catch(e){retryTTS(token,'clip-play');}
 }
 function launch(a){
  if(disposed||current!==a)return;
  if(a.job.clip&&a.index===0){launchClip(a);return;}
  a.source='tts';
  const {job,index,token}=a,txt=job.chunks[index],p=profileOf(job.actor,voices);
  if(!enabled||volume<=0){cancelActive('disabled');return;}
  if(!ttsSupported||!p.voice){cancelActive('unavailable');return;}
  try{
   const u=new Utterance(txt);a.utterance=u;u.voice=p.voice;u.lang=p.voice.lang||'pl-PL';u.rate=p.rate;u.pitch=p.pitch;u.volume=clamp(volume*job.volume,0,1);
   u.onend=()=>settleCurrent(token,'end');u.onerror=ev=>{if(current?.token!==token||disposed)return;lastError=String(ev?.error||'speech-error');settleCurrent(token,'error');};
   // Timeout from text length, with generous startup allowance. It also recovers
   // from engines that provide neither onend nor onerror.
   const estimated=Math.ceil(1000*txt.length/(12*Math.max(.65,p.rate))),wait=clamp(estimated+16000,18000,42000),start=now();
   timeout=schedule(()=>{if(current?.token!==token)return;lastError='timeout';settleCurrent(token,'timeout');},wait);
   reason='speaking';lastError=null;report();
   if(current?.token!==token||disposed)return;
   try{if(synth.paused&&!synth.speaking&&synth.resume)synth.resume();}catch{}
   synth.speak(u);a.startedAt=start;
  }catch(e){lastError='speech-error';settleCurrent(token,'error');}
 }
 function pump(){
  if(disposed||pending||pumping||current||!queue.length)return;
  pumping=true;
  try{
   if(!enabled||volume<=0||!unlocked){
    const why=!enabled||volume<=0?'disabled':'locked';
    reason=why;removeQueued(()=>true,why);report();return;
   }
   queue.sort((a,b)=>priorities[b.priority]-priorities[a.priority]||a.seq-b.seq);
   const job=queue.shift(),a={job,index:0,token:++generation,utterance:null,source:job.clip?'clip':'tts'};
   current=a;launch(a);
  }finally{pumping=false;if(!disposed&&!pending&&!current&&queue.length)delayedPump();}
 }
 function unlock(){
  if(disposed||!supported)return false;
  if(!unlocked){unlocked=true;refresh();pump();}
  else if(ttsSupported&&!voices.length&&!current)refresh(false);
  return voices.length>0||clipsSupported;
 }
 function say(req={}){
  req=req&&typeof req==='object'?req:{};
  const text=normalText(req.text),chunks=words(text),priority=normalizePriority(req.priority),actor=req.actor??{id:'school-narrator',kind:'narrator'};
  const job={text,chunks,clip:null,priority,actor,volume:clamp(finite(req.volume,1),0,1),onEnd:req.onEnd,seq:++seq,done:false};
  const reject=why=>{if(!current)reason=why;finish(job,why);report();return false;};
  if(disposed)return reject('disposed');
  if(!supported)return reject('unsupported');
  if(!enabled||volume<=0||job.volume<=0)return reject('disabled');
  if(!unlocked)return reject('locked');
  refresh(false);if(!chunks.length)return reject('empty');
  job.clip=clipFor(text,actor);if(!job.clip&&!voices.length)return reject('unavailable');
  // Background greetings are opportunistic. Never allow them to queue behind a
  // lesson or a player-selected response, nor pile up during an active greeting.
  if(priority==='ambient'&&(current||queue.length||pending))return reject('busy');
  if(priority!=='ambient')removeQueued(j=>j.priority==='ambient','preempted');
  if(queue.length>=maxPending){let low=queue.reduce((a,j,i)=>priorities[j.priority]<priorities[queue[a].priority]?i:a,0);
   if(priorities[queue[low].priority]>=priorities[priority])return reject('busy');
   const [drop]=queue.splice(low,1);finish(drop,'preempted');
  }
  queue.push(job);
  if(current&&priorities[priority]>priorities[current.job.priority])cancelActive('preempted');
  pump();if(current)reason='speaking';else if(queue.length)reason='queued';report();return true;
 }
 function stop(priority){
  if(disposed)return;
  const all=priority===undefined||priority===null;if(!all&&!owns(priorities,priority))return;
  const why='cancelled',which=j=>all||j.priority===priority;
  removeQueued(which,why);
  if(current&&which(current.job))cancelActive(why);
  else if(!current&&!queue.length){reason=why;report();}
 }
 function setEnabled(flag){if(disposed)return;enabled=!!flag;if(!enabled){removeQueued(()=>true,'disabled');cancelActive('disabled');reason='disabled';}else refresh(false);report();}
 function setVolume(v){if(disposed)return;volume=clamp(finite(v,volume),0,1);if(volume===0){removeQueued(()=>true,'disabled');cancelActive('disabled');reason='disabled';}else{if(current?.audio)try{current.audio.volume=volume*current.job.volume;}catch{}if(!current)refresh(false);}report();}
 function dispose(){
  if(disposed)return;disposed=true;enabled=false;cancelTimer();if(resumeTimer!==null){clearTimer(resumeTimer);resumeTimer=null;}pending=false;
  if(changedHandler){try{synth.removeEventListener?.('voiceschanged',changedHandler);}catch{}changedHandler=null;}
  removeQueued(()=>true,'disposed');cancelActive('disposed',false);voices=[];reason='disposed';report();
 }
 if(ttsSupported){
  changedHandler=()=>refresh();try{synth.addEventListener?.('voiceschanged',changedHandler);}catch{}
 }
 refresh(false);
 return Object.freeze({unlock,say,stop,setEnabled,setVolume,status:state,profile:actor=>profileOf(actor,voices),dispose});
}
global.SchoolNPCVoice=Object.freeze({create});
})(typeof window==='undefined'?globalThis:window);
