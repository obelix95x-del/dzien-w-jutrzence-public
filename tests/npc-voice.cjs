'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;
const dist=process.env.SCHOOL_DIST||path.join(__dirname,'../docs');
require(path.join(dist,'npc-voice.js'));
const PL={name:'Polski lokalny A',lang:'pl-PL',voiceURI:'local-a',localService:true};
const PL2={name:'Polski lokalny B',lang:'pl',voiceURI:'local-b',localService:true};
const REMOTE={name:'Polski z chmury',lang:'pl-PL',voiceURI:'remote',localService:false};
const EN={name:'Local EN',lang:'en-US',voiceURI:'en',localService:true};
const UNDECL={name:'Unverified',lang:'pl-PL'};
function setup(initial=[PL,REMOTE,EN]){
 let time=0,timerID=0,events=new Map(),listener=new Set(),active=null,voices=initial,mode='idle';
 const clock={
  setTimeout(fn,ms){const id=++timerID;events.set(id,{fn,at:time+ms});return id;},
  clearTimeout(id){events.delete(id);},
  tick(ms){let target=time+ms,steps=0;while(true){let due=[...events].filter(([,e])=>e.at<=target).sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])[0];if(!due)break;events.delete(due[0]);time=due[1].at;due[1].fn();if(++steps>1000)throw Error('timer loop');}time=target;},
  now:()=>time,
  count:()=>events.size
 };
 class Utterance{constructor(txt){this.text=txt;}}
 let speakOps=[],cancels=0,maxActive=0,states=[],completions=[];
 const synth={getVoices:()=>voices.slice(),addEventListener(e,fn){assert.equal(e,'voiceschanged');listener.add(fn);},removeEventListener(e,fn){listener.delete(fn);},
  speak(u){assert(!active,'overlap: two utterances are active');assert.equal(u.voice.localService,true);assert.match(u.lang,/^pl(?:-|$)/i);speakOps.push(u);
   if(mode==='throw')throw Error('simulated platform error');active=u;maxActive=Math.max(maxActive,active?1:0);
   if(mode==='syncEnd'){active=null;u.onend?.();}
  },cancel(){cancels++;const a=active;active=null;a?.onerror?.({error:'canceled'});},
  get speaking(){return !!active;}
 };
 const engine=SchoolNPCVoice.create({speechSynthesis:synth,Utterance,now:clock.now,setTimeout:clock.setTimeout,clearTimeout:clock.clearTimeout,onState:s=>states.push(s)});
 function say(text,priority='direct',actor={id:'teacher-fikcyjny',kind:'teacher'},volume=1,label=text){
  return engine.say({text,priority,actor,volume,onEnd:why=>completions.push([label,why])});
 }
 function end(){let u=active;assert(u,'no speech active');active=null;u.onend?.();return u;}
 function error(error='not-allowed'){let u=active;assert(u);active=null;u.onerror?.({error});return u;}
 return {engine,clock,synth,say,end,error,states,completions,speakOps,active:()=>active,listener,voices(v){voices=v;for(let fn of listener)fn();},mode(v){mode=v},cancels:()=>cancels,maxActive:()=>maxActive};
}
// No local Polish voice: remote/unverified voices MUST NOT be sent the transcript.
{
 const t=setup([REMOTE,EN,UNDECL]);assert.equal(t.engine.status().supported,true);assert.equal(t.engine.status().available,false);assert.equal(t.engine.status().reason,'locked');
 assert.equal(t.say('przed zgodą'),false);assert.equal(t.engine.unlock(),false);assert.equal(t.say('bez głosu'),false);
 assert.deepEqual(t.completions,[['przed zgodą','locked'],['bez głosu','unavailable']]);assert.equal(t.speakOps.length,0);
 t.voices([REMOTE,PL]);assert.equal(t.engine.status().available,true);assert(t.say('Dzień dobry!'));assert(t.active());t.end();assert.deepEqual(t.completions.at(-1),['Dzień dobry!','end']);t.engine.dispose();assert.equal(t.listener.size,0);
}
// Audience priority: direct preempts an already speaking ambient; late callbacks
// from that cancelled utterance may not end or restart the new one.
{
 const t=setup();t.engine.unlock();
 assert(t.say('przerwa','ambient'));const old=t.active();
 assert(!t.say('nie przerywaj','ambient'));assert(t.say('odpowiedź','direct'));assert.equal(t.cancels(),1);
 assert.equal(t.active(),null);old.onend();old.onerror({error:'canceled'});t.clock.tick(32);
 const answer=t.active();assert.equal(answer.text,'odpowiedź');assert(t.say('materiał','narration'));assert(t.say('druga odpowiedź','direct'));
 old.onend();assert.equal(t.active(),answer);t.end();t.clock.tick(16);assert.equal(t.active().text,'druga odpowiedź');t.end();t.clock.tick(16);assert.equal(t.active().text,'materiał');t.end();
 assert.deepEqual(t.completions,[['nie przerywaj','busy'],['przerwa','preempted'],['odpowiedź','end'],['druga odpowiedź','end'],['materiał','end']]);assert.equal(t.engine.status().speaking,false);assert.equal(t.maxActive(),1);
}
// Long lesson text is split into sequential utterances; no interleaving by
// same/low-priority requests; onEnd fires only once per accepted job.
{
 const t=setup();t.engine.unlock();const phrase='Pierogi poruszają się w prawo. ';const long=phrase.repeat(38).trim();
 assert(t.say(long,'narration',undefined,1,'lekcja'));assert(t.say('kolejna lekcja','narration'));
 let chunks=[],count=0;
 while(t.active()?.text!=='kolejna lekcja'){
  assert(t.active());chunks.push(t.active().text);assert(t.active().text.length<=220);let old=t.end();old.onend();t.clock.tick(16);if(++count>40)throw Error('never completed');
 }
 assert.equal(chunks.join(' '),long);assert.deepEqual(t.completions,[['lekcja','end']]);t.end();assert.deepEqual(t.completions.at(-1),['kolejna lekcja','end']);
}
// Errors, timeouts, mute, cancelling filtered priorities and disposal.
{
 const t=setup();t.engine.unlock();t.say('błąd');t.say('następna');const err=t.error();assert.equal(t.engine.status().lastError,'not-allowed');t.clock.tick(32);assert.equal(t.active().text,'następna');err.onend();assert(t.active());t.clock.tick(43000);assert.deepEqual(t.completions,[['błąd','error'],['następna','timeout']]);
 t.say('test');t.engine.stop('ambient');assert(t.active());t.engine.setVolume(0);assert(!t.active());assert(!t.say('cisza'));t.engine.setVolume(.5);t.clock.tick(32);t.say('półgłośno','direct',undefined,.4);assert.equal(t.active().volume,.2);t.engine.stop('direct');t.clock.tick(32);
 t.say('jeszcze');t.say('kolejka','narration');t.engine.setEnabled(false);assert(!t.active());assert(!t.say('wyłączone'));t.engine.setEnabled(true);t.clock.tick(32);t.say('koniec');const last=t.active();t.engine.dispose();last.onend();t.clock.tick(99999);assert.equal(t.clock.count(),0);assert.equal(t.listener.size,0);assert.equal(t.engine.status().reason,'disposed');
 assert.deepEqual(t.completions.filter(([key])=>key==='koniec'),[['koniec','disposed']]);assert.equal(t.speakOps.filter(u=>u.voice===REMOTE).length,0);
}
// The platform may throw or emit onend synchronously during its speak() call.
{
 const t=setup();t.engine.unlock();t.mode('throw');t.say('platforma');assert.deepEqual(t.completions,[['platforma','error']]);t.mode('syncEnd');t.clock.tick(32);t.say('szybki koniec');assert.deepEqual(t.completions.at(-1),['szybki koniec','end']);
}
// Cancel while between two chunks, before next scheduled speech; stale timers
// cannot launch a cancelled job.
{
 const t=setup();t.engine.unlock();t.say('dłuższe zdanie '.repeat(60),'narration',undefined,1,'stare');t.end();
 t.say('nowe','direct');t.clock.tick(32);assert.equal(t.active()?.text,'nowe');t.end();
 assert.deepEqual(t.completions,[['stare','preempted'],['nowe','end']]);t.engine.dispose();
}
// Distinct stable profiles across all fictional world roles and 13 gallery-only
// staff. Public aliases also stay stable. No personal name is consulted.
{
 for(const f of ['faculty','world','character-profiles'])require(path.join(dist,f+'.js'));
 const roles=[...SchoolWorld.npcs,...['02','03','04','05','06','07','15','21','22','23','24','25','26'].map(n=>({id:'staff-support-'+n,kind:'adult'}))];
 const t=setup([REMOTE,PL,PL2]);
 const profiles=new Set(),clipProfiles=new Set();for(const actor of roles){let p=t.engine.profile(actor);assert(['teacher','adult','student'].includes(p.role));assert(p.rate>.80&&p.rate<1.20);assert(p.pitch>.80&&p.pitch<1.35);assert(p.voice.localService);
  profiles.add(p.rate+'/'+p.pitch);assert(['gosia','darkman','mc_speech'].includes(p.clipVoice));assert(p.clipRate>=.88&&p.clipRate<=1.15);clipProfiles.add(p.clipVoice+'/'+p.clipRate);assert.deepEqual(p,t.engine.profile({...actor,name:'ignored',x:200,z:300,waypoints:[]}));
  if(actor.kind==='teacher')assert.equal(p.role,'teacher');if(actor.id.startsWith('staff-support-'))assert.equal(p.role,'adult');
 }
 assert.equal(roles.length,47);assert.equal(profiles.size,47,'every actor should have a unique rate/pitch combination');assert.equal(clipProfiles.size,47,'every actor should have a unique bundled voice/rate combination');
 const first=roles[0],p=t.engine.profile(first);t.voices([PL2,REMOTE,PL]);assert.equal(t.engine.profile(first).voiceName,p.voiceName,'system list reordering altered actor voice');
 t.voices([PL]);const single=new Set(roles.map(a=>{let b=t.engine.profile(a);return b.rate+'/'+b.pitch}));assert.equal(single.size,roles.length);
 console.log('Fictional voices: '+roles.length+' stable distinct pitch/rate profiles, local Polish only; priority, chunking, cancellation, delayed voices, timeout and teardown verified.');
}
// Completely unsupported/missing browser implementation.
{
 let outcome;const e=SchoolNPCVoice.create({speechSynthesis:null,Utterance:null});assert.equal(e.unlock(),false);assert.equal(e.say({text:'bez głosu',onEnd:o=>outcome=o}),false);assert.equal(outcome,'unsupported');assert.equal(e.status().supported,false);e.dispose();
}
function clipSetup({voices=[PL],audioMode='good',lookup}={}){
 let time=0,tid=0,timers=new Map(),sample=null,playing=null,stopped=0,ends=[],reads=[],plays=[],tts=[],allInstances=[],mode=audioMode;
 class Audio{
  constructor(){allInstances.push(this);this.duration=NaN;this.preservesPitch=true;this.src='';}
  play(){assert(!playing&&!sample,'more than one source played');plays.push([this.src,this.playbackRate,this.volume]);playing=this;
   if(mode==='throw')throw Error('missing media');
   if(mode==='reject')return {catch(fn){fn();}};
   return {catch(){}};
  }
  pause(){if(playing===this)playing=null;stopped++;}
  removeAttribute(k){if(k==='src')this.src='';}
  load(){}
 }
 class Utterance{constructor(txt){this.text=txt}}
 function tick(ms){let target=time+ms,j=0;while(true){let due=[...timers].filter(([,v])=>v.t<=target).sort((a,b)=>a[1].t-b[1].t||a[0]-b[0])[0];if(!due)break;timers.delete(due[0]);time=due[1].t;due[1].f();if(++j>1000)throw Error('loop')}time=target;}
 const synth={getVoices:()=>voices,speak(v){assert(!playing&&!sample,'TTS and audio overlap');tts.push(v);sample=v},cancel(){sample=null},addEventListener(){},removeEventListener(){}};
 const engine=SchoolNPCVoice.create({speechSynthesis:synth,Utterance,Audio,now:()=>time,setTimeout:(f,ms)=>{const k=++tid;timers.set(k,{f,t:time+ms});return k;},clearTimeout:k=>timers.delete(k),
 clipLookup:(txt,p,a)=>{reads.push([txt,p.clipVoice,p.clipRate]);return lookup?lookup(txt,p,a):txt.startsWith('gotowy')?{src:'audio/voice/'+p.clipVoice+'.mp3'}:null;}});
 const say=(text,priority='direct',actor={id:'teacher-fikcyjny',kind:'teacher'})=>engine.say({text,priority,actor,onEnd:why=>ends.push([text,why])});
 const endAudio=()=>{assert(playing);const a=playing;playing=null;a.onended?.();return a;};
 const endSpeech=()=>{assert(sample);const a=sample;sample=null;a.onend?.();return a;};
 return {engine,say,tick,mode:v=>mode=v,ends,reads,plays,tts,allInstances,endAudio,endSpeech,activeAudio:()=>playing,activeSpeech:()=>sample,stopped:()=>stopped,timers};
}
// Clip is preferred over OS speech even if both available. Long pre-rendered
// dialogue remains one job and one play, not split into speech fragments.
{
 const t=clipSetup();assert(t.engine.status().clipsSupported);assert(t.engine.unlock());
 const text='gotowy tekst. '.repeat(60).trim();assert(t.say(text));assert.equal(t.engine.status().source,'clip');assert.equal(t.tts.length,0);assert.equal(t.reads[0][0],text);assert.equal(t.plays.length,1);const p=t.engine.profile({id:'teacher-fikcyjny',kind:'teacher'});assert.equal(t.plays[0][0],'audio/voice/'+p.clipVoice+'.mp3');assert.equal(t.plays[0][1],p.clipRate);assert.equal(t.activeAudio().preservesPitch,false,'stable actor-specific tone and tempo');assert.equal(t.engine.status().priority,'direct');
 t.endAudio();assert.deepEqual(t.ends,[[text,'end']]);assert.equal(t.engine.status().speaking,false);assert.equal(t.engine.status().priority,null);t.engine.dispose();
}
// Packaged voices remain actually playable even without any OS Polish voice.
{
 const t=clipSetup({voices:[]});assert(t.engine.unlock());assert(t.engine.status().available);assert.equal(t.engine.status().localVoiceCount,0);
 assert(t.say('gotowy komunikat'));assert(t.activeAudio());t.endAudio();assert(!t.say('nieznany'));assert.deepEqual(t.ends,[['gotowy komunikat','end'],['nieznany','unavailable']]);t.engine.dispose();
}
// Audio-play failure retries local TTS once and completes the same job. Failed
// bundled clip and late old events cannot interrupt the replacement.
{
 const t=clipSetup({audioMode:'reject'});t.engine.unlock();assert(t.say('gotowy wykład'));assert(t.activeSpeech());assert.equal(t.plays.length,1);assert.equal(t.tts.length,1);assert.equal(t.engine.status().source,'tts');
 let old=t.allInstances[0];old.onended?.();old.onerror?.();assert(t.activeSpeech());t.endSpeech();assert.deepEqual(t.ends,[['gotowy wykład','end']]);t.engine.dispose();
 const no=clipSetup({voices:[],audioMode:'throw'});no.engine.unlock();assert(no.say('gotowy dialog'));assert.equal(no.plays.length,1);assert.deepEqual(no.ends,[['gotowy dialog','unavailable']]);no.engine.dispose();
}
// One priority queue across clip/TTS; preempted ambient and stale media event
// cannot overlap with direct response. Stop and volume apply to both sources.
{
 const t=clipSetup();t.engine.unlock();assert(t.say('gotowy szum','ambient'));assert.equal(t.engine.status().priority,'ambient');const old=t.activeAudio(),late=old.onended,lateErr=old.onerror;
 assert(t.say('bez pliku','direct'));assert(!t.activeAudio());t.tick(32);assert(t.activeSpeech());
 late();lateErr();assert(t.activeSpeech());assert(t.say('gotowy kolejny','direct'));t.endSpeech();t.tick(16);assert.equal(t.engine.status().source,'clip');
 t.engine.setVolume(.45);assert.equal(t.activeAudio().volume,.45);t.engine.stop('direct');assert.equal(t.activeAudio(),null);
 assert.deepEqual(t.ends,[['gotowy szum','preempted'],['bez pliku','end'],['gotowy kolejny','cancelled']]);t.engine.dispose();assert.equal(t.timers.size,0);
}
// Play timeout, local-only URL policy and no loss of local clip status.
{
 const t=clipSetup({lookup:()=>({src:'https://example.invalid/audio.mp3'})});t.engine.unlock();assert(t.say('zły adres'));assert.equal(t.plays.length,0);assert(t.activeSpeech());t.endSpeech();assert.deepEqual(t.ends,[['zły adres','end']]);t.engine.dispose();
 const h=clipSetup();h.engine.unlock();h.say('gotowy bez końca');h.tick(180000);assert.equal(h.plays.length,1);assert.equal(h.tts.length,1);assert.equal(h.activeAudio(),null);assert.deepEqual(h.ends,[['gotowy bez końca','timeout']]);h.engine.dispose();
}
console.log('Packaged generic voices: preferred local clips, no OS-voice dependency, same-source fallback, cross-source queue, mute, stale events and URL guard verified.');
