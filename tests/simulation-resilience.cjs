/* Run on a clean checkout: node tests/simulation-resilience.cjs */
'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../dist/sim.js');require('../dist/classroom-clock.js');
const {create,storageKey:K}=SchoolSim, legacy=K.replace(/2$/,'1');
function memory(){
  const data=new Map(),api={reads:true,writes:true,setItem(k,v){if(!api.writes)throw Error('quota');data.set(k,String(v));},
    getItem(k){if(!api.reads)throw Error('unavailable');return data.get(k)??null;},removeItem(k){data.delete(k);}};
  return api;
}
function lesson(sim){return sim.recordLesson({subject:'math',lessonId:'m1',correct:2,total:3});}
function test(label,fn){fn();console.log('PASS '+label);}
const source=create(memory());lesson(source);const backup=source.exportSave();
test('a stale tab cannot erase a grade by saving, resetting or importing',()=>{
  const store=memory(),a=create(store),b=create(store);lesson(a);
  const bytes=store.getItem(K);
  b.markActivity('gym');assert.equal(b.persistence,'conflict');
  assert.equal(b.save(),false);b.reset();assert.equal(b.persistence,'conflict');
  assert.equal(b.importSave(backup,{replaceProtected:true}).reason,'conflict');
  assert.equal(store.getItem(K),bytes);
  assert(b.load());assert.equal(b.getStats().completedCount,1);b.markActivity('rest');
  assert.equal(create(store).getStats().xp,a.getStats().xp+2);
});
test('future, malformed and partially unrecoverable saves remain byte-exact',()=>{
  for(const raw of ['','{bad',JSON.stringify({version:3,day:1}),JSON.stringify({version:2,day:1,grades:{}}),
    JSON.stringify({version:2,day:1,activities:{'1|missing':true}})]){
    const s=memory();s.setItem(K,raw);s.setItem(legacy,backup);const g=create(s);assert.equal(g.persistence,'protected');
    g.setMode('free');lesson(g);g.reset();assert.equal(g.save(),false);assert.equal(g.importSave(backup).reason,'protected');
    assert.equal(s.getItem(K),raw);assert.equal(s.getItem(legacy),backup);
    assert(g.importSave(backup,{replaceProtected:true}).persisted);assert.equal(create(s).getStats().completedCount,1);
  }
});
test('migration works without deleting the v1 backup, including after a write failure',()=>{
  const s=memory(),old=JSON.parse(backup);old.version=1;delete old.reviewEvidence;
  const bytes=JSON.stringify(old);s.setItem(legacy,bytes);s.writes=false;
  const g=create(s);assert.equal(g.getStats().completedCount,1);assert.equal(g.persistence,'unavailable');
  assert.equal(s.getItem(legacy),bytes);assert.equal(s.getItem(K),null);
  s.writes=true;assert(g.save());assert.equal(s.getItem(legacy),bytes);assert.equal(create(s).getStats().xp,source.getStats().xp);
});
test('an unread slot is not overwritten when read access later returns',()=>{
  const s=memory();s.setItem(K,backup);s.reads=false;const g=create(s);
  assert.equal(g.persistence,'unavailable');s.reads=true;g.setMode('free');assert.equal(s.getItem(K),backup);
  assert(g.load());assert.equal(g.state.mode,'school');g.setMode('free');assert.equal(create(s).state.mode,'free');
});
test('rollback during study never double counts a completed interval',()=>{
  let t=1000;const c=SchoolClassroomClock.create({now:()=>t,rate:3});c.start();t=1100;assert.equal(c.getState().elapsedMs,100);
  t=800;assert.equal(c.getState().elapsedMs,100);t=1100;assert.equal(c.getState().elapsedMs,100);
  t=1120;assert.equal(c.getState().positionMs,360);c.pause();t=2000;c.resume();t=2020;
  assert.equal(c.getState().positionMs,420);c.nextPhase();assert.equal(c.getState().phase,'theory');
  assert.equal(c.getState().elapsedMs,140);
});
test('large journals retain the latest practice result and stable deterministic exports',()=>{
  const s=memory(),g=create(s);
  const n=JSON.parse(backup);n.day=100;n.grades=[];n.reviewEvidence={};delete n.homework;delete n.attendance;
  for(let i=0;i<2000;i++){
    const id='topic-'+i;n.grades.push({day:1,period:0,subject:'math',lessonId:id,correct:1,total:2});
    n.reviewEvidence['math|'+id]={subject:'math',lessonId:id,source:'practice',day:100,correct:i%3,total:2};
  }
  assert(g.importSave(JSON.stringify(n)).ok);const stable=g.exportSave();
  assert.equal(create(s).exportSave(),stable);assert.equal(g.state.grades.length,2000);
  n.reviewEvidence['math|topic-1'].source='lesson';assert.equal(g.importSave(JSON.stringify(n)).ok,false);
  assert.equal(g.exportSave(),stable);
});
test('read-back distinguishes a winning concurrent write from this candidate',()=>{
  const s=memory(),g=create(s),set=s.setItem;
  s.setItem=(k,v)=>{set(k,v);set(k,backup);};g.markActivity('gym');
  assert.equal(g.persistence,'conflict');assert.equal(g.getStats().xp,2);
  assert.equal(s.getItem(K),backup);assert.equal(g.save(),false);
});
test('a late write exception recovers only the exact pending candidate',()=>{
  const s=memory(),g=create(s),set=s.setItem;
  s.setItem=(k,v)=>{set(k,v);throw Error('uncertain');};g.markActivity('gym');
  assert.equal(g.persistence,'unavailable');s.setItem=set;
  g.markActivity('rest');assert.equal(g.persistence,'saved');assert.equal(create(s).getStats().xp,4);
  s.setItem=(k,v)=>{set(k,v);throw Error('uncertain');};g.markActivity('snack');s.setItem=set;
  s.setItem(K,backup);assert.equal(g.save(),false);assert.equal(g.persistence,'conflict');assert.equal(s.getItem(K),backup);
});
test('invalid scores and surprising dictionary keys never grant credit',()=>{
  const s=memory(),g=create(s);
  for(const subject of [null,4,{},['math'],{toString:0},'__proto__','valueOf','constructor']){
    assert.equal(g.recordLesson({subject,lessonId:'x',correct:1,total:1}).xpEarned,0);
    assert.equal(g.markActivity(subject).xpEarned,0);
  }
  for(const n of [undefined,null,Infinity,-Infinity,NaN,Number.MAX_SAFE_INTEGER+1,-1,.3,10001,'2']){
    assert.equal(g.recordLesson({subject:'math',lessonId:'x',correct:n,total:3}).xpEarned,0);
    assert.equal(g.recordLesson({subject:'math',lessonId:'x',correct:0,total:n}).xpEarned,0);
  }
  assert.equal(g.getStats().xp,0);assert.equal(s.getItem(K),null);
  const tampered=JSON.parse(backup);tampered.grades[0].period=500;assert.equal(g.importSave(JSON.stringify(tampered)).ok,false);
  const polluted=JSON.parse(backup);polluted.activities=JSON.parse('{"__proto__":{"bad":true},"constructor":true}');
  assert.equal(g.importSave(JSON.stringify(polluted)).ok,false);assert.equal({}.bad,undefined);
  assert.equal(s.getItem(K),null);
});
