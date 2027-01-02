/* Fictional dialogue regressions; no media playback, real names, network or filesystem writes. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const D=path.join(__dirname,'..','docs');
global.window=global;for(const name of ['faculty','world','campus','concert-hall','concert-audience','newyear-concert','dialogue-content','dialogue-scene'])require(path.join(D,name+'.js'));
const C=SchoolDialogueContent, ids=SchoolWorld.npcs.map(p=>p.id),spoken=new Set(),hello=new Set();
for(const p of SchoolWorld.npcs){
 const role=p.kind==='teacher'?'teacher':p.kind==='adult'?'staff':'student';
 const text=C.greeting(role,'corridor',p.id);
 assert(text.length>8&&text.length<=150&&!hello.has(text),p.id+' must have a distinct, readable first line');
 assert.equal(C.greeting(role,'corridor',p.id),text);hello.add(text);
}
const kindTypes=['students','student-teacher','teachers','student-staff','staff','student','teacher','staff-alone'],ctx=['outside','canteen','library','classroom','corridor','break','general'];
for(const e of C.writtenEntries){
 assert(Object.isFrozen(e)&&Object.isFrozen(e.turns));
 assert(!spoken.has(e.id));spoken.add(e.id);
 for(const [i,t] of e.turns.entries()){
  assert.equal(t.speaker,i%2);assert(t.text.length>3&&t.text.length<=150&&!/[<>@]|https?:/i.test(t.text),e.id);
  assert(/[.!?…]$/u.test(t.text),e.id);
 }
}
for(const kind of kindTypes)for(const context of ctx){
 const a=C.choose({kind,context,actorIds:['alpha','beta']},()=>0);
 assert(a.id.startsWith('day-')&&a.context===context&&a.kind===kind);
 const b=C.choose({kind,context,actorIds:['alpha','beta'],excludeIds:[a.id]},()=>0);
 assert(b.id.startsWith('day-')&&b.id!==a.id);
 const voiced=C.choose({kind,context,actorIds:['alpha','beta']},()=>.99);
 assert(C.entries.includes(voiced),'recorded fallback should remain reachable');
}
const options=SchoolWorld.interactables.filter(x=>x.kind==='npc'&&x.dialogue);
for(const i of options){
 const before=JSON.stringify(i.dialogue), first=C.scripted(i.id,i.dialogue),second=C.scripted(i.id,i.dialogue);
 assert.notEqual(first,i.dialogue);assert.notEqual(first[0].line,second[0].line);assert.equal(C.scripted(i.id,i.dialogue),first);
 assert.equal(JSON.stringify(i.dialogue),before);assert.equal(first[0].choices.length,i.dialogue[0].choices.length);
 assert(first[0].choices.every(c=>c.label&&c.reply&&Object.isFrozen(c)));
}
const input=[{}];assert.equal(C.scripted('__proto__',input),input);assert.equal(C.scripted('not-an-actor',input),input);
// Go through actual scheduler and its actor ordering, rather than only testing the selector.
const people=[{id:'teacher-iota',kind:'teacher',x:1,z:0,floor:0},{id:'rozmowa-irys',kind:'student',x:1.9,z:0,floor:0}];
const scene=SchoolDialogueScene.create({content:C,rng:()=>.1});const frame={active:true,phase:'lesson',context:'classroom',world:{npcs:people,rooms:[],colliders:[]},actors:people,player:{x:0,z:0,floor:0}};
scene.update({now:0,...frame});scene.update({now:300,...frame});const t=scene.getTurn();
assert(t&&t.sceneId.startsWith('day-student-teacher-')&&t.actorId===people[1].id);
assert(scene.finishTurn(t.id,400));scene.update({now:1500,...frame});assert.equal(scene.getTurn().actorId,people[0].id);
console.log('PASS '+ids.length+' stable distinct avatar openings; '+C.writtenEntries.length+' new local scenes across '+kindTypes.length*ctx.length+' combinations; '+options.length+' round-trip choice conversations and real ambient scheduler.');
