/* Standalone regression cases for the public sim entry points. Run with node. */
const assert=require('node:assert/strict');
globalThis.window=globalThis;
require('../dist/lessons.js');
require('../dist/sim.js');
const {create:createPort,storageKey:primary}=globalThis.SchoolSim;
const create=storage=>createPort(storage,{rollingBackup:true});
const catalog=globalThis.SchoolLessons.subjects;
function bucket(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};}
const storage=bucket(),sim=create(storage);
const m=(id)=>sim.getLearningTrail().milestones.find(row=>row.id===id);
const math=catalog.find(s=>s.id==='math'),polish=catalog.find(s=>s.id==='polish');
const record=(subject,lesson,correct,total=4)=>sim.recordLesson({subject:subject.id,lessonId:lesson.id,correct,total});
const count=()=>sim.getStats().completedCount;
const allMilestones=()=>sim.getLearningTrail().milestones;
const newDay=()=>{while(sim.current())sim.nextPeriod();sim.startDay();};
assert.equal(sim.getLearningTrail().next.lessonId, math.lessons[0].id);
assert(!allMilestones().some(r=>r.earned));assert.equal(sim.getLearningTrail().next.kind,'lesson');
record(math,math.lessons[0],2);assert.equal(sim.getLearningTrail().next.kind,'review');
const before=sim.getStats().xp;
assert(sim.recordReview({subject:'math',lessonId:math.lessons[0].id,correct:4,total:4}).ok);
assert.equal(sim.getStats().xp,before);assert.equal(count(),1);
assert.equal(sim.getLearningTrail().next.kind,'homework');
const homework=sim.getLearningTrail().next.homeworkId;
sim.completeHomework({id:homework,correct:3,total:3});
assert.equal(sim.getLearningTrail().next.lessonId, math.lessons[1].id);
record(math,math.lessons[0],2);assert.equal(m('trail-topics').progress,1);
record(math,math.lessons[1],3);sim.nextPeriod();sim.nextPeriod();
record(polish,polish.lessons[0],4);assert(m('trail-topics').earned);
const hw2=sim.getHomework().find(h=>!h.done);
sim.completeHomework({id:hw2.id,correct:0,total:4});
assert(m('trail-work').earned);assert(!m('trail-spaced').earned);
sim.markActivity('circuit');sim.markActivity('circuit');assert.equal(m('trail-practice').progress,1);
sim.markActivity('library-practical');assert(m('trail-practice').earned);
newDay();sim.recordReview({subject:'math',lessonId:math.lessons[1].id,correct:4,total:4});
assert(m('trail-spaced').earned);assert(allMilestones().every(r=>r.earned));
assert(sim.getStats().achievements.some(row=>row.id==='trail-spaced'&&row.earned));
const after=sim.exportSave(),copy=create(bucket());
assert(copy.importSave(after).ok);assert.deepEqual(copy.getLearningTrail(),sim.getLearningTrail());
assert.deepEqual(create(storage).getLearningTrail(),sim.getLearningTrail());
const forgery=JSON.parse(after);forgery.completed.fake=true;
// The v24 codec rebuilds derived completion keys from validated grades.
assert(copy.importSave(JSON.stringify(forgery)).ok);assert.equal(copy.exportSave(),after);
assert(!Object.hasOwn(copy.state.completed,'fake'));
delete forgery.completed.fake;forgery.grades[0].period=200;
assert(!copy.importSave(JSON.stringify(forgery)).ok);assert.equal(copy.exportSave(),after);
const derived=JSON.parse(after);derived.xp=999999;assert(copy.importSave(JSON.stringify(derived)).ok);
assert.equal(copy.getStats().xp,sim.getStats().xp);
const legacy=JSON.parse(after);legacy.version=1;delete legacy.completed;delete legacy.reviewEvidence;delete legacy.grades[0].period;
assert(create(bucket()).importSave(JSON.stringify(legacy)).ok);
const damaged=bucket(),r=create(damaged);
r.recordLesson({subject:math.id,lessonId:math.lessons[0].id,correct:3,total:3});
const one=r.exportSave();r.markActivity('npc','kolega');r.save(); // duplicate save should not rotate backup
const sidecar=primary+'.previous',previous=damaged.getItem(sidecar);
assert.equal(JSON.stringify(JSON.parse(previous)),JSON.stringify(JSON.parse(one)));
damaged.setItem(primary,'{truncated');const restored=create(damaged);
assert(restored.getStats().recoveredFromBackup);assert.equal(restored.exportSave(),one);
assert.equal(restored.persistence,'protected');assert.equal(restored.save(),false);
assert.equal(damaged.getItem(primary),'{truncated');assert.equal(damaged.getItem(sidecar),previous);
// An explicit healthy restore is required to replace the damaged primary;
// the prior checkpoint is not overwritten with the damaged primary bytes.
const {guard}=restored.captureImportGuard();assert(guard);
assert(restored.importSave(one,{guard,replaceProtected:true}).persisted);
const repaired=create(damaged);assert(!repaired.getStats().recoveredFromBackup);assert.equal(repaired.exportSave(),one);
damaged.setItem(primary,JSON.stringify({version:2,day:1,xp:0,grades:[]}));
const partial=create(damaged);assert(partial.getStats().recoveredFromBackup);
assert.equal(partial.persistence,'protected');assert.equal(partial.exportSave(),one);
assert(partial.importSave(one,{replaceProtected:true}).persisted);
partial.reset();const fresh=create(damaged);assert.equal(fresh.getStats().xp,0);assert.equal(fresh.persistence,'empty');
assert.equal(damaged.getItem(sidecar),null);
// Recover an older v28 installation left with only its backup and no active
// slots. A concurrent change during decode must not promote the stale copy.
const sole=bucket();sole.setItem(sidecar,previous);
const adopted=create(sole);assert.equal(adopted.exportSave(),one);assert.equal(adopted.persistence,'saved');
assert(adopted.getStats().recoveredFromBackup);assert.equal(create(sole).exportSave(),one);
const changed=bucket();changed.setItem(sidecar,previous);const get=changed.getItem;let seen=0;
changed.getItem=k=>{if(k===sidecar&&++seen===2)changed.setItem(sidecar,'other-tab');return get(k);};
const blocked=create(changed);assert.equal(blocked.persistence,'conflict');assert.equal(changed.getItem(primary),null);
assert.equal(changed.getItem(sidecar),'other-tab');
// A blocked, malformed or concurrently changed optional sidecar is not an
// excuse to overwrite someone else's backup or fail a verified primary write.
for(const other of ['{broken',JSON.stringify({day:1}),JSON.stringify({version:87,day:7})]){
 const fork=bucket();fork.setItem(sidecar,other);const own=create(fork);
 own.recordLesson({subject:'math',lessonId:math.lessons[0].id,correct:1,total:2});
 assert.equal(own.persistence,'saved');assert.equal(fork.getItem(sidecar),other);
}
const racing=bucket(),session=create(racing);
session.recordLesson({subject:'math',lessonId:math.lessons[0].id,correct:1,total:2});
racing.setItem(sidecar,'other-tab');session.markActivity('gym');
assert.equal(session.persistence,'saved');assert.equal(racing.getItem(sidecar),'other-tab');
assert.equal(create(racing).exportSave(),session.exportSave());
// Backup storage must not block a valid primary save when browser storage is tight.
const small=bucket(),set=small.setItem;small.setItem=(key,val)=>{if(key!==primary)throw Error('quota');set(key,val);};
const limited=create(small);assert(limited.importSave(after).persisted);assert.equal(create(small).exportSave(),after);
const unavailable=create({setItem(){throw Error('denied');},getItem(){throw Error('denied');}});
assert.equal(unavailable.importSave(after).persisted,false);assert.equal(unavailable.exportSave(),after);
// Bulk import uses the same public path as the file picker. Generate only
// fictional lesson attempts; ensure evidence isn't lost when a journal grows.
const mass=JSON.parse(create(bucket()).exportSave());
for(let i=0;i<3000;i++){
  const id='demo-'+i,key='math|'+id;
  mass.grades.push({day:1,period:0,subject:'math',lessonId:id,correct:1,total:2});
  mass.completed['1|'+key]=true;
  mass.reviewEvidence[key]={source:'lesson',day:1,subject:'math',lessonId:id,correct:1,total:2};
}
const bulk=create(bucket()),bulkJson=JSON.stringify(mass),start=Date.now();
assert(bulk.importSave(bulkJson).ok);const elapsed=Date.now()-start;
assert.equal(bulk.getStats().completedCount,3000);assert.equal(bulk.getStats().xp,45000);
console.log('Bulk restore: 3,000 topics / '+(bulkJson.length/1024|0)+' KiB in '+elapsed+' ms (informational).');
console.log('PASS: learning trail, evidence, recommendations, backup recovery, portable and legacy saves, rollback, storage limits.');
