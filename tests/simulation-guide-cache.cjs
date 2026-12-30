/* A guide on a settled archive must not repeatedly scan all homework.
 * Use operation counts and immutable-reference invalidation, not timing. */
'use strict';
const assert=require('node:assert/strict');
global.window=global;require('../dist/lessons.js');require('../dist/sim.js');
const D=require('../dist/sim-domain.js'),C=require('../dist/sim-codec.js');
const state=D.fresh(),days=100,catalog=SchoolLessons.subjects;
for(let day=1;day<=days;day++)for(let p=0;p<5;p++){
 const subject=D.cycle[(day-1)%5][p],lesson=catalog.find(c=>c.id===subject).lessons[0],total=lesson.questions.length;
 const g=D.buildEntry({subject,lessonId:lesson.id,correct:total,total},day,p);
 state.grades.push(g);state.completed[D.slot(day,subject,lesson.id)]=true;state.xp+=g.xpEarned;state.attendance[day+'|'+p]=true;
 const id=D.homeworkId(day,p),done=day<days||p<4;
 state.homework[id]={id,subject,lessonId:lesson.id,day,period:p,done,...(done?{correct:2,total:2,completedDay:day}:{})};
 if(done){state.xp+=4;state.reviewEvidence[D.reviewKey(subject,lesson.id)]=D.evidence(subject,lesson.id,'homework',day,2,2);}
 else state.reviewEvidence[D.reviewKey(subject,lesson.id)]=D.evidence(subject,lesson.id,'lesson',day,total,total);
}
state.day=days;state.period=4;state.phase='done';
const K=SchoolSim.storageKey,original=SchoolLessons;let raw=C.pretty(state),writes=0,deletes=0;
const sim=SchoolSim.create({getItem:k=>k===K?raw:null,setItem(k,v){raw=v;writes++;},removeItem(){deletes++;}});
assert.equal(sim.state.grades.length,500);
const nativeFind=Array.prototype.find;let historyFinds=0;
try{
 Array.prototype.find=function(...args){if(this.length===500&&this[0]&&typeof this[0].id==='string'&&this[0].id.startsWith('hw-'))historyFinds++;return nativeFind.apply(this,args);};
 let guide=sim.getDayGuide(),homework=guide.optional.find(x=>x.kind==='homework');
 assert.equal(homework.id,D.homeworkId(days,4));assert.equal(historyFinds,1);
 for(let i=0;i<100;i++)assert.deepEqual(sim.getDayGuide(),guide);
 assert.equal(historyFinds,1);assert.equal(writes,0);
 sim.startDay();guide=sim.getDayGuide();assert(guide.optional.some(x=>x.kind==='homework'));
 assert.equal(historyFinds,1);
 // Retiring a topic changes catalogue identity and stops recommending a
 // now-unavailable task. The durable ledger is still present.
 global.SchoolLessons={subjects:catalog.map(s=>s.id===homework.subject?{...s,lessons:s.lessons.filter(l=>l.id!==homework.lessonId)}:s)};
 assert(!sim.getDayGuide().optional.some(x=>x.kind==='homework'));assert.equal(historyFinds,2);
 global.SchoolLessons=original;
 assert(sim.getDayGuide().optional.some(x=>x.kind==='homework'));assert.equal(historyFinds,3);
 assert(sim.completeHomework({id:homework.id,correct:2,total:2}).ok);assert.equal(sim.state.homework[homework.id].done,true);
 assert(!sim.getDayGuide().optional.some(x=>x.kind==='homework'));assert.equal(historyFinds,4);
 const before=sim.state,writesBefore=writes;
 for(let i=0;i<100;i++)assert(!sim.getDayGuide().optional.some(x=>x.kind==='homework'));
 assert.equal(historyFinds,4);assert.equal(sim.state,before);assert.equal(writes,writesBefore);assert.equal(deletes,0);
}finally{Array.prototype.find=nativeFind;global.SchoolLessons=original;}
console.log('500-homework guide pending and empty recommendation cached by immutable map/catalogue, timeline stable, retirement/completion invalidates, no read-only writes — pass.');
