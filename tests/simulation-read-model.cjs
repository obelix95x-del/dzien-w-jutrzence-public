/* Historical aggregates and cached branch identity. No performance threshold
 * depends on host speed; count the repeated history construction instead. */
'use strict';
const assert=require('node:assert/strict');
global.window=global;require('../dist/lessons.js');require('../dist/sim.js');
const sim=SchoolSim.create(null);
for(let day=1;day<=10;day++){
 for(let period=0;period<5;period++){
   const subject=SchoolLessons.getSubject(sim.current().subject),lesson=subject.lessons[0];
   assert(sim.finishLesson({subject:subject.id,lessonId:lesson.id,correct:1,total:lesson.questions.length}).advanced);
   if(period<4){sim.markActivity('gym');sim.nextPeriod();}
 }
 if(day<10)sim.startDay();
}
// A homework assigned in week 1 and done in week 2 belongs to both
// categories under different dates. Historical read models preserve this.
const work=sim.getHomework(1)[0];assert(sim.completeHomework({id:work.id,correct:1,total:2}).ok);
const w1=sim.getWeekReport(2),w2=sim.getWeekReport(9);
assert.equal(w1.homeworkAssigned,25);assert.equal(w1.homeworkCompleted,0);assert.equal(w1.homeworkPending,24);
assert.equal(w2.homeworkAssigned,25);assert.equal(w2.homeworkCompleted,1);assert.equal(w2.homeworkPending,25);
assert.equal(w1.xpEarned+w2.xpEarned,sim.state.xp);
const safe=sim.exportSave(),before=sim.getWeekReport(9),stats=sim.getStats();
stats.grades[0].grade=999;const workRows=sim.getHomework();workRows[0].done=false;
const subjects=sim.getSubjectProgress();subjects[0].attempted=999;
assert.deepEqual(sim.getWeekReport(9),before);assert.equal(sim.exportSave(),safe);
assert.notEqual(sim.getStats().grades[0].grade,999);assert.equal(sim.getHomework(1)[0].done,true);
assert.notEqual(sim.getSubjectProgress()[0].attempted,999);
// Construct fresh independent read selectors and count homework map scans:
// repeated reports and a mode change reuse an index tied to that immutable
// branch; actual homework completion invalidates it.
const Q=require('../dist/sim-selectors.js'),query=Q.bind(()=>sim.state,()=>SchoolLessons.subjects,()=>sim.persistence);
const values=Object.values;let reads=0,watched=sim.state.homework;
try{
 Object.values=function(x){if(x===watched)reads++;return values(x);};
 query.getWeekReport(9);
 assert.equal(reads,1);
 for(let i=0;i<30;i++){query.getOverview(8);query.getSubjectProgress();query.getWeekReport(2);query.getHomework(1);}
 assert.equal(reads,1);
 sim.setMode('free');query.getWeekReport(9);assert.equal(reads,1);
 sim.completeHomework({id:sim.getHomework(2)[0].id,correct:1,total:2});watched=sim.state.homework;
 query.getWeekReport(2);assert.equal(reads,2);query.getOverview(8);assert.equal(reads,2);
}finally{Object.values=values;}
console.log('Cross-week assignment/completion, query isolation and branch-index invalidation — pass.');
