/* Seeded domain checks. Deliberately retain state through every public save
 * boundary; verify XP against a separate ledger, not the save's cached total. */
'use strict';
const assert=require('node:assert/strict');
global.window=global;require('../dist/lessons.js');require('../dist/sim.js');
const {create}=SchoolSim;
function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};}
const ignoredGrade={subject:'__proto__',lessonId:'x',correct:NaN,total:1};
let snapshots=0,periods=0;
for(const seed of [7,383,5561,70121,81073]){
  let rand=seed;const pick=n=>((rand=(Math.imul(rand,1664525)+1013904223)>>>0)>>>8)%n;
  const store=storage(),subjects=SchoolLessons.subjects;
  let sim=create(store),xp=0,grades=0,homeworks=0;const keys=new Set();
  const act=kind=>{const key=sim.state.day+'|'+kind,r=sim.markActivity(kind);
    assert.equal(r.xpEarned,keys.has(key)?0:2);if(!keys.has(key))xp+=2;keys.add(key);};
  function checkpoint(){
    const snap=sim.exportSave(),stats=sim.getStats();
    assert.equal(stats.xp,xp);assert.equal(stats.completedCount,grades);assert.equal(stats.homeworkCompleted,homeworks);
    const copy=create(storage()),receipt=copy.importSave(snap);
    assert.equal(receipt.persisted,true);assert.equal(copy.exportSave(),snap);
    const next=create(store);assert.equal(next.persistence,'saved');assert.equal(next.exportSave(),snap);
    assert.deepEqual(next.getReviewList(),sim.getReviewList());sim=next;snapshots++;
  }
  for(let day=1;day<=5;day++){
    assert.equal(sim.state.day,day);
    for(let period=0;period<5;period++){
      periods++;assert.equal(sim.state.period,period);assert.equal(sim.state.phase,'lesson');
      const subject=subjects.find(s=>s.id===sim.current().subject),l=subject.lessons[pick(subject.lessons.length)];
      const total=l.questions.length,correct=pick(total+1),input={subject:subject.id,lessonId:l.id,total,correct};
      if(pick(2))sim.setMode('free');
      assert.equal(sim.recordLesson(ignoredGrade).xpEarned,0);
      assert.equal(sim.recordLesson(input).xpEarned,5+Math.round(20*correct/total));
      grades++;xp+=5+Math.round(20*correct/total);sim.setMode('school');
      assert.equal(sim.recordLesson(input).xpEarned,0); // Free practice first must not preclude attendance.
      assert.equal(sim.getDaySummary().lessonsAttended,period+1);
      const h=sim.getHomework(day).find(x=>x.period===period);assert(h&&!h.done);
      if(pick(3)!==0){
        const score={id:h.id,correct:pick(3),total:2};assert.equal(sim.completeHomework(score).xpEarned,4);
        assert.equal(sim.completeHomework(score).xpEarned,0);xp+=4;homeworks++;
      }
      const result=sim.recordReview({...input,correct:pick(total+1)});assert(result.ok);assert.equal(result.xpEarned,0);
      checkpoint();sim.nextPeriod();
      if(period<4){
        assert.equal(sim.state.phase,'break');const kind=['rest','gym','library','playground'][pick(4)];
        act(kind);act(kind);act('npc');sim.nextPeriod();
      }else assert.equal(sim.state.phase,'done');
      checkpoint();
    }
    assert.equal(sim.getDaySummary().breaksWithActivity,4);
    if(day<5)sim.startDay();
  }
  const week=sim.getWeekReport();assert.equal(week.lessonCount,25);assert.equal(week.lessonsAttended,25);
  assert.equal(week.breaksWithActivity,20);assert.equal(week.xpEarned,xp);assert.equal(week.activitiesCount,keys.size);
}
console.log('Seeded '+periods+' scheduled periods and '+snapshots+' exact save/import/reload checkpoints; XP/reviews/homework/attendance verified.');
