"use strict";
const assert=require("node:assert/strict");
global.window=global;
require("../dist/faculty.js");require("../dist/lessons.js");require("../dist/classroom.js");require("../dist/teacher-help.js");
const L=SchoolLessons,H=SchoolTeacherHelp;
// v16 changes construction and schema boundaries, not authored educational
// content. This golden digest deliberately pins the v15 catalog and answer IDs.
assert.equal(require("node:crypto").createHash("sha256").update(JSON.stringify(L.subjects)).digest("hex"),
 "61541c7862e986f83780a984c61d3faf5efb6854bc8492be5aaa24310b1d47a2");

let lessons=0,questions=0,answers=0;
assert.equal(SchoolFaculty.staff.length,26);
for(const member of SchoolFaculty.staff){
 assert.equal(SchoolFaculty.getByName(member.name),member);
 for(const id of member.subjects)assert.ok(SchoolFaculty.forSubject(id).includes(member));
}
const imported=SchoolFaculty.forSubject("english");imported.length=0;
assert.equal(SchoolFaculty.forSubject("english").length,2);
assert.equal(SchoolFaculty.getByName("__proto__"),null);
for(const subject of L.subjects){
 assert.ok(Object.isFrozen(subject)&&Object.isFrozen(subject.lessons));
 assert.equal(L.getSubject(subject.id),subject);
 assert.equal(L.get(subject.id,-1),null);
 for(const [i,l] of subject.lessons.entries()){
  lessons++;
  assert.equal(L.get(subject.id,i),l);assert.equal(L.getById(l.id),l);
  assert.ok(Object.isFrozen(l)&&Object.isFrozen(l.questions));
  const plan=SchoolClassroom.get(subject.id,l.id);
  assert.ok(plan&&plan.practice.length);
  const original=plan.objectives[0];plan.objectives[0]="tamper";
  assert.equal(SchoolClassroom.get(subject.id,l.id).objectives[0],original);
  for(const q of l.questions){
   questions++;assert.equal(L.getQuestion(q.id),q);
   assert.ok(Object.isFrozen(q)&&Object.isFrozen(q.choices));
   assert.throws(()=>q.choices.push("tamper"),TypeError);
  }
 }
 for(const row of H.get(subject.id)){
  assert.deepEqual(H.match(subject.id,row.prompt),row);
  row.answer="tamper";assert.notEqual(H.match(subject.id,row.prompt).answer,"tamper");answers++;
 }
}
assert.deepEqual([lessons,questions,answers],[46,156,112]);
assert.equal(L.getSubject("__proto__"),null);assert.equal(H.match("__proto__","test"),null);
assert.equal(H.match("math","pierwiastki dla początkujących").prompt,H.get("math")[0].prompt);
assert.equal(H.match("math","pierwiastki i rabaty"),null);
assert.equal(H.match("math","niezwiązany tekst"),null);
assert.equal(H.match("math","pierwiastki "+ "x".repeat(2050)),null);

// Mock audio timeline: strict voice budget across overlapping effects,
// gesture-driven context, and cancellation on hide or mute.
class Param{
 constructor(){this.value=0;}
 cancelScheduledValues(){} setValueAtTime(v){this.value=v;}
 exponentialRampToValueAtTime(v){this.value=v;} setTargetAtTime(v){this.value=v;}
}
let contexts=[];
class Source{
 constructor(c){this.c=c;this.frequency=new Param();this.gain=new Param();this.Q=new Param();}
 connect(){} disconnect(){this.disconnected=true;}
 start(){this.c.started.push(this);}
 stop(at){if(at===undefined)this.stopped=true;}
}
class MockAudioContext{
 constructor(){this.currentTime=0;this.sampleRate=100;this.state="suspended";this.destination={};this.started=[];contexts.push(this);}
 createGain(){return new Source(this);} createOscillator(){return new Source(this);}
 createBufferSource(){return new Source(this);} createBiquadFilter(){return new Source(this);}
 createBuffer(_n,len,rate){return {duration:len/rate,getChannelData:()=>new Float32Array(len)};}
 async resume(){this.state="running";} async close(){this.state="closed";}
}
global.AudioContext=MockAudioContext;
require("../dist/audio.js");
(async()=>{
 const audio=SchoolAudio.create();
 assert.equal(audio.play("correct"),false);
 assert.equal(await audio.unlock(),true);
 const ctx=contexts[0];
 assert.equal(audio.play("bell"),true);assert.equal(ctx.started.length,9);
 assert.equal(audio.play("bell"),false);
 ctx.currentTime=1;assert.equal(audio.play("bell"),true);assert.equal(ctx.started.length,18);
 ctx.currentTime=2;assert.equal(audio.play("bell"),false);
 assert.equal(audio.play("test"),true);assert.equal(audio.play("water"),true);assert.equal(audio.play("flush"),true);
 assert.equal(ctx.started.length,24);assert.equal(audio.play("correct"),false);
 assert.equal(audio.play("constructor"),false);
 audio.silence();assert.ok(ctx.started.every(s=>s.stopped&&s.disconnected));
 ctx.currentTime=3;assert.equal(audio.play("correct"),true);
 audio.setMuted(true);assert.equal(audio.play("correct"),false);assert.equal(await audio.unlock(),false);
 audio.setMuted(false);assert.equal(await audio.dispose(),true);assert.equal(ctx.state,"closed");
 assert.equal(await audio.unlock(),true);assert.equal(contexts.length,2);
 await audio.dispose();
 console.log("Foundations: 46 lessons, 156 questions, 112 help entries, immutable indexes & audio voice/lifecycle checks.");
})().catch(err=>{console.error(err);process.exitCode=1;});
