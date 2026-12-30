/* A scheduled lesson is one immutable domain transition and one durable write.
 * These tests observe the raw slot, not just the adapter receipt. */
'use strict';
const assert=require('node:assert/strict');
global.window=global;require('../dist/sim.js');
const {create,storageKey:K}=SchoolSim;
function memory(initial=null){
  let raw=initial;const trail=[];const st={trail,getItem:key=>key===K?raw:null,
    setItem(key,value){if(key===K){raw=value;trail.push(value);}},removeItem(key){if(key===K)raw=null;}};
  return st;
}
const score={subject:'math',lessonId:'sim-topic',correct:2,total:3};
const gradeXP=5+Math.round(20*score.correct/score.total);
{
  const store=memory(),sim=create(store);const empty=sim.state;
  const r=sim.finishLesson(score);assert.deepEqual(r,{grade:3,xpEarned:gradeXP,newlyCompleted:true,scheduled:true,advanced:true,dayDone:false});
  assert.equal(store.trail.length,1);const committed=JSON.parse(store.trail[0]);
  assert.equal(committed.phase,'break');assert.equal(committed.period,0);assert.equal(committed.grades.length,1);
  assert.equal(committed.attendance['1|0'],true);assert.equal(committed.homework['hw-1-1'].lessonId,score.lessonId);assert.equal(committed.xp,gradeXP);
  assert.equal(create(store).exportSave(),sim.exportSave());assert.equal(empty.grades.length,0);assert.equal(empty.phase,'lesson');
  assert(Object.isFrozen(sim.state));assert(Object.isFrozen(sim.state.grades[0]));assert(Object.isFrozen(sim.state.homework['hw-1-1']));
  assert.throws(()=>{sim.state.xp=999;},TypeError);assert.throws(()=>{sim.state.homework['hw-1-1'].done=true;},TypeError);
  const completed=sim.state,duplicate=sim.finishLesson(score);assert.equal(duplicate.advanced,false);assert.equal(duplicate.xpEarned,0);
  assert.strictEqual(sim.state,completed);assert.equal(store.trail.length,1);
  const bad=sim.finishLesson({...score,correct:99});assert.equal(bad.reason,'invalid');assert.equal(bad.advanced,false);
  assert.strictEqual(sim.state,completed);
}
{
  const store=memory(),sim=create(store);sim.setMode('free');const initial=sim.finishLesson(score);assert.equal(initial.advanced,false);
  assert.equal(sim.state.phase,'lesson');assert.equal(sim.getHomework().length,0);sim.setMode('school');
  const before=store.trail.length;const scheduled=sim.finishLesson(score);
  assert.equal(scheduled.reason,'practice');assert.equal(scheduled.xpEarned,0);assert(scheduled.advanced);
  assert.equal(store.trail.length,before+1);assert.equal(sim.getHomework().length,1);assert.equal(create(store).state.phase,'break');
}
{
  // Fail before commit and recover the same complete in-memory candidate.
  const store=memory(),sim=create(store);sim.setMode('school');const old=store.getItem(K),set=store.setItem;
  store.setItem=()=>{throw Error('quota');};
  assert(sim.finishLesson(score).advanced);assert.equal(sim.persistence,'unavailable');
  assert.equal(store.getItem(K),old);assert.equal(create(store).state.phase,'lesson');
  assert.equal(sim.state.phase,'break');assert.equal(sim.getHomework().length,1);
  store.setItem=set;assert(sim.save());const resumed=create(store);assert.equal(resumed.state.phase,'break');assert.equal(resumed.state.xp,gradeXP);
  assert.equal(resumed.getHomework().length,1);
}
{
  // Commit before a reported exception. Read-back recovery does not repeat
  // the grade or advance a second time.
  const store=memory(),sim=create(store),set=store.setItem;
  store.setItem=(k,v)=>{set(k,v);throw Error('uncertain');};
  assert(sim.finishLesson(score).advanced);assert.equal(sim.persistence,'unavailable');
  assert.equal(create(store).state.phase,'break');store.setItem=set;
  assert(sim.save());assert.equal(store.trail.length,1);
  assert.equal(sim.finishLesson(score).xpEarned,0);assert.equal(sim.state.period,0);
}
{
  // First phase/mode commit still distinguishes two tabs that opened empty.
  const store=memory(),a=create(store),b=create(store);a.setMode('free');b.setMode('school');
  assert.equal(b.persistence,'conflict');assert.equal(create(store).state.mode,'free');
}
{
  // End of day has a distinct result; invalid/off-plan completion does not
  // advance even when it records a valid voluntary grade.
  const store=memory(),s=create(store);for(let i=0;i<8;i++)s.nextPeriod();
  assert.equal(s.state.period,4);const subject=s.current().subject;
  const other=s.finishLesson({...score,lessonId:'voluntary'});assert.equal(other.advanced,false);
  const scheduled=s.finishLesson({...score,subject,lessonId:'last'});assert.equal(scheduled.dayDone,true);
  assert.equal(create(store).state.phase,'done');
  assert.equal(s.finishLesson({...score,lessonId:'after'}).reason,'day-ended');
}
console.log('Atomic lesson/advance, frozen state, replay, last period, failed/uncertain writes, voluntary grade, and stale first start — pass.');
{
  const valid=create(memory());valid.recordLesson(score);const snapshot=JSON.parse(valid.exportSave());
  for(const patch of [{phase:'broken',period:3},{period:99},{phase:'break',period:4},{mode:[]},{grades:'broken'}]){
    const raw=JSON.stringify({...snapshot,...patch});const store=memory(raw),sim=create(store);
    assert.equal(sim.persistence,'protected');sim.markActivity('gym');assert.equal(store.getItem(K),raw);
  }
  // Old sparse v1 save: retain evidenced grade and migrate the known final
  // break normalization, without needing newer maps or cached counters.
  const legacy=JSON.stringify({version:1,day:1,period:4,phase:'break',grades:[{day:1,period:0,...score}]});
  const old=create(memory(legacy));assert.equal(old.state.phase,'done');assert.equal(old.state.xp,gradeXP);
}
{
  // Inject a change in the slot after serializing a candidate but before the
  // write. No later read-back can recover bytes already clobbered, so check
  // the exact raw again BEFORE writing.
  const store=memory(),sim=create(store);sim.setMode('school');
  const stringify=JSON.stringify,external=stringify({...sim.state,mode:'free'}),set=store.setItem;
  try{
    JSON.stringify=function(value,...args){
      const v=stringify(value,...args);
      if(value?.version===2&&value.activities?.['1|gym'])set(K,external);
      return v;
    };
    sim.markActivity('gym');
  }finally{JSON.stringify=stringify;}
  assert.equal(sim.persistence,'conflict');assert.equal(store.getItem(K),external);
}
console.log('Malformed timeline protected; sparse v1 and pre-write conflict after serialization verified.');
