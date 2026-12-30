/* Candidate derived guide: recommendations are deterministic but optional.
 * No journal schema writes, no navigation side effects, no extra XP. */
'use strict';
const assert=require('node:assert/strict');
global.window=global;require('../dist/lessons.js');require('../dist/sim.js');
const {create,storageKey:K}=SchoolSim;let raw=null,writes=0;
const storage={getItem:k=>k===K?raw:null,setItem(k,v){if(k===K){raw=v;writes++;}},removeItem(){}};
let g=create(storage),periods=0,breaks=0;
const check=()=>{
 const state=g.state,bytes=g.exportSave(),before=writes,guide=g.getDayGuide();
 assert.deepEqual(g.getDayGuide(),guide);assert.strictEqual(g.state,state);assert.equal(g.exportSave(),bytes);assert.equal(writes,before);
 return guide;
};
g.setMode('school');
for(let day=1;day<=5;day++){
 assert.equal(g.state.day,day);
 for(let i=0;i<5;i++){
  const start=check();assert.equal(start.primary.kind,'lesson');assert.equal(start.primary.subject,g.current().subject);
  const subject=SchoolLessons.getSubject(start.primary.subject),lesson=subject.lessons.find(l=>l.id===start.primary.lessonId);assert(lesson);
  assert(g.finishLesson({subject:subject.id,lessonId:lesson.id,correct:1,total:lesson.questions.length}).advanced);periods++;
  if(i<4){
   const b=check(),suggestion=b.optional.find(a=>a.kind==='activity');assert.equal(b.primary.kind,'advance-break');assert(suggestion);
   const before=g.state.xp,r=g.markActivity(suggestion.activity);assert.equal(g.state.xp,before+r.xpEarned);
   const same=g.markActivity(suggestion.activity);assert.equal(same.xpEarned,0);assert(!check().optional.some(a=>a.kind==='activity'));breaks++;
   g.nextPeriod();
  }else assert.equal(check().primary.kind,'start-day');
  g=create(storage);check();
 }
 if(day<5)g.startDay();
}
g.setMode('free');const f=check();assert.equal(f.primary.kind,'atlas');assert(!f.optional.some(a=>a.kind==='activity'));
const all=g.getStats(),short=g.getOverview(3);assert.equal(short.completedCount,all.completedCount);
assert.deepEqual(short.grades,all.grades.slice(-3));assert.deepEqual(g.getOverview(0).grades,[]);
const save=g.exportSave();const copy=create({getItem:()=>null,setItem(){},removeItem(){}});assert(copy.importSave(save).ok);
assert.deepEqual(copy.getDayGuide(),g.getDayGuide());
// A retired topic may survive historical records, but a suggestion must
// never link to an unavailable catalogue lesson.
const old=create(null);old.finishLesson({subject:'math',lessonId:'retired-topic',correct:0,total:2});
assert.equal(old.getHomework().length,1);assert(!old.getDayGuide().optional.some(a=>a.lessonId==='retired-topic'));
console.log('Day guide: '+periods+' plan recommendations, '+breaks+' different break slots, deterministic reload/import, no guide writes; valid topics, free mode, retired topic filtering.');
