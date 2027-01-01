/* Mocked one-shot provider; no actual microphone, speech service or network. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const A=require(path.join(__dirname,'../docs/voice-question.js'));
class Events{
 constructor(){this.rows=new Map();this.hidden=false;}
 addEventListener(name,fn){if(!this.rows.has(name))this.rows.set(name,new Set());this.rows.get(name).add(fn);}
 removeEventListener(name,fn){this.rows.get(name)?.delete(fn);}
 fire(name){for(const f of [...(this.rows.get(name)||[])])f();}
 get count(){return [...this.rows.values()].reduce((s,r)=>s+r.size,0);}
}
class Rec{
 static instances=[];
 constructor(){Rec.instances.push(this);this.starts=this.stops=this.aborts=0;}
 start(){this.starts++;this.onstart?.();}
 stop(){this.stops++;}
 abort(){this.aborts++;this.onerror?.({error:'aborted'});this.onend?.();}
 result(text,isFinal=true){const row=[{transcript:text}];row.isFinal=isFinal;this.onresult?.({resultIndex:0,results:[row]});}
}
function fixture(opts={}){
 const doc=new Events(),events=new Events(),states=[],texts=[],timers=new Map();
 let seq=0,construct=Rec.instances.length;
 const control=A.create({Recognition:Rec,document:doc,events,setTimer:(f,ms)=>{assert.equal(ms,A.TIMEOUT_MS);timers.set(++seq,f);return seq;},clearTimer:id=>timers.delete(id),
  onState:s=>states.push(s),onTranscript:t=>texts.push(t),...opts});
 return {doc,events,states,texts,timers,control,initial:construct,last:()=>Rec.instances.at(-1),state:()=>states.at(-1)};
}
const u=fixture({Recognition:null});assert(!u.control.supported);assert(!u.control.listening);assert(!u.control.start());assert(!u.control.stop());assert(!u.control.cancel());assert.match(u.state().message,/przeglądarka/);assert.equal(u.doc.count,0);assert.equal(u.events.count,0);assert.equal(u.timers.size,0);assert.equal(Rec.instances.length,u.initial);u.control.destroy();
const f=fixture(),c=f.control;
assert(c.supported);assert(!c.listening);assert(!f.state().listening);assert.equal(Rec.instances.length,f.initial);assert.equal(f.timers.size,0);
assert.equal(f.doc.count,1);assert.equal(f.events.count,1);
assert(c.start());const one=f.last();assert(c.listening);assert.equal(one.lang,'pl-PL');assert.equal(one.continuous,false);assert.equal(one.interimResults,false);assert.equal(one.maxAlternatives,1);assert.equal(one.starts,1);assert.equal(f.timers.size,1);
assert(!c.start());assert.equal(Rec.instances.length,f.initial+1);assert(c.stop());assert(!c.stop());assert.equal(one.stops,1);assert(c.listening,'Stop permits a final response before release');
one.result('niedokończone',false);assert.equal(f.texts.length,0);assert(c.listening);
const staleResult=one.onresult,staleEnd=one.onend,staleError=one.onerror,staleTimer=[...f.timers.values()][0];
one.result('   Czy   masz  \n lekcje?   ');assert.deepEqual(f.texts,['Czy masz lekcje?']);assert(!c.listening);assert.equal(one.aborts,1);assert.equal(f.timers.size,0);assert(!one.onresult&&!one.onend&&!one.onerror&&!one.onstart);
assert(c.start());const two=f.last();assert(c.listening);staleResult({resultIndex:0,results:[Object.assign([{transcript:'spóźniona wiadomość'}],{isFinal:true})]});staleEnd();staleError({error:'network'});staleTimer();assert(c.listening);assert.equal(f.texts.length,1);assert.equal(two.aborts,0);
assert(c.cancel());assert(!c.listening);assert.equal(two.aborts,1);assert.equal(f.timers.size,0);
assert(c.start());f.last().result('x'.repeat(10000));assert.equal(f.texts.length,2);assert.equal(f.texts[1].length,A.MAX_TEXT);
for(const [error,fragment] of [['no-speech','głosu'],['not-allowed','dostępu'],['service-not-allowed','dostępu'],['network','siecią'],['audio-capture','mikrofonu'],['aborted','przerwano']]){
 assert(c.start());const r=f.last();r.onerror({error});assert(!c.listening);assert.equal(r.aborts,1);assert.equal(f.timers.size,0);assert.match(f.state().message,new RegExp(fragment));assert.match(f.state().message,/wpisać/);
}
assert(c.start());const r=f.last(),timeout=[...f.timers.values()][0];timeout();assert(!c.listening);assert.equal(r.aborts,1);assert.equal(f.timers.size,0);assert.match(f.state().message,/Upłynął czas/);
assert(c.start());const hidden=f.last();f.doc.hidden=true;f.doc.fire('visibilitychange');assert(!c.listening);assert.equal(hidden.aborts,1);assert(!c.start());
f.doc.hidden=false;f.doc.fire('visibilitychange');assert(!c.listening,'No automatic restart after visible');
assert(c.start());const page=f.last();f.events.fire('pagehide');assert(!c.listening);assert.equal(page.aborts,1);
assert(c.start());const ended=f.last();ended.onend();assert(!c.listening);assert.equal(ended.aborts,0);assert.equal(f.timers.size,0);
assert(c.start());const closing=f.last(),old=closing.onresult;const calls=f.states.length;c.destroy();c.destroy();assert(!c.listening);assert.equal(closing.aborts,1);assert.equal(f.doc.count,0);assert.equal(f.events.count,0);assert.equal(f.timers.size,0);assert.equal(f.states.length,calls);old({results:[Object.assign([{transcript:'late'}],{isFinal:true})]});assert.equal(f.texts.length,2);assert(!c.start());
const err=fixture({Recognition:class{start(){throw Error('InvalidStateError');}abort(){this.aborted=true;}}});assert(!err.control.start());assert(!err.control.listening);assert.equal(err.timers.size,0);assert.match(err.state().message,/wpisać/);err.control.destroy();
const ctor=fixture({Recognition:class{constructor(){throw Error('Unsupported runtime');}}});assert(!ctor.control.start());assert.equal(ctor.timers.size,0);ctor.control.destroy();
for(let i=0;i<200;i++){
 const x=fixture();assert.equal(x.timers.size,0);assert(x.control.start());x.control.destroy();assert(!x.control.listening);assert.equal(x.doc.count+x.events.count+x.timers.size,0);
}
console.log('PASS mock one-shot recognition: no idle provider/timer; manual stop final, stale events, denial/network/no-speech, hidden/pagehide/destroy, 10s cap, 240 chars, 200 open/start/close cycles no retained listeners/timers.');
