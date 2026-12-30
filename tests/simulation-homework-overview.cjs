/* Fictional historical topics are evidence, not playable catalogue content.
 * A bounded journal view must never hide current tasks behind retired IDs,
 * clone the whole archive, or change any durable history. */
'use strict';
const assert=require('node:assert/strict');
global.window=global;require('../dist/lessons.js');require('../dist/sim.js');
const D=require('../dist/sim-domain.js'),C=require('../dist/sim-codec.js'),catalog=SchoolLessons.subjects,original=SchoolLessons;
const dayCount=600,n=D.fresh();
for(let day=1;day<=dayCount;day++)for(let p=0;p<5;p++){
 const subject=D.cycle[(day-1)%5][p],lesson=catalog.find(c=>c.id===subject).lessons[0];
 // Old catalogue IDs are legitimate historical evidence. In this synthetic
 // long journal the first 30 assignments have no current playable topic,
 // then live pending tasks follow; keep a retired completed row as well.
 const retired=day<=6||day===dayCount&&p===4,lessonId=retired?'retired-fictional-'+subject:lesson.id,total=lesson.questions.length;
 const g=D.buildEntry({subject,lessonId,correct:total,total},day,p);
 n.grades.push(g);n.completed[D.slot(day,subject,lessonId)]=true;n.xp+=g.xpEarned;n.attendance[day+'|'+p]=true;
 const id=D.homeworkId(day,p),done=day>6&&day%3===0;
 // Distinguish assignment ordering from completion ordering: old work
 // may be completed today without changing its original assignment date.
 const completedDay=done&&day===9?dayCount:day;
 n.homework[id]={id,subject,lessonId,day,period:p,done,...(done?{correct:2,total:2,completedDay}:{})};
 if(done)n.xp+=4;
}
n.day=dayCount;n.period=4;n.phase='done';
// Codec derives evidence from the valid historical record. Keep the
// canonical export as fixture so exact round-trip can be asserted.
const canonical=C.readLocal(C.compact(n));assert(canonical);const fixture=C.pretty(canonical);
const K=SchoolSim.storageKey,legacy=K.replace(/2$/,'1');let raw=fixture,old='preserve-v1-backup',writes=0,deletes=0;
const storage={getItem:k=>k===K?raw:k===legacy?old:null,setItem(k,v){assert.equal(k,K);raw=String(v);writes++;},removeItem(){deletes++;}};
const sim=SchoolSim.create(storage),initial=sim.state;assert.equal(initial.grades.length,dayCount*5);assert.equal(sim.exportSave(),fixture);
const history=sim.getHomework();
assert.equal(history.length,3000);assert(history.slice(0,30).every(h=>!h.done&&h.lessonId.startsWith('retired-')));
function expected(catalog){
 const bySubject=new Map((catalog||[]).map(s=>[s.id,new Set(s.lessons.map(l=>l.id))]));
 const pending=sim.getHomework().filter(h=>!h.done),valid=pending.filter(h=>bySubject.get(h.subject)?.has(h.lessonId)),done=sim.getHomework().filter(h=>h.done);
 return {catalogAvailable:Array.isArray(catalog),pendingCount:pending.length,playablePendingCount:valid.length,retiredPendingCount:pending.length-valid.length,completedCount:done.length,pending:valid.slice(0,12),recentCompleted:done.slice(-3).reverse()};
}
const nativeMap=Array.prototype.map,nativeHas=Set.prototype.has;
let mappedHomeworkRows=0,membershipChecks=0;
try{
 const expectedFirst=expected(catalog);
 assert.equal(expectedFirst.pending[0].day,7);assert.equal(expectedFirst.pending.length,12);assert.equal(expectedFirst.retiredPendingCount,30);
 assert.equal(expectedFirst.recentCompleted[0].lessonId,'retired-fictional-'+expectedFirst.recentCompleted[0].subject);
 Array.prototype.map=function(...args){if(this.length&&this[0]&&typeof this[0].id==='string'&&this[0].id.startsWith('hw-'))mappedHomeworkRows+=this.length;return nativeMap.apply(this,args);};
 Set.prototype.has=function(key){if(typeof key==='string'&&key.includes('|'))membershipChecks++;return nativeHas.call(this,key);};
 const view=sim.getHomeworkOverview();assert.deepEqual(view,expectedFirst);
 assert.equal(mappedHomeworkRows,15);const firstChecks=membershipChecks;assert.equal(firstChecks,view.pendingCount);
 assert.equal(view.pendingCount,view.playablePendingCount+view.retiredPendingCount);
 assert.equal(view.pendingCount+view.completedCount,history.length);
 const one=sim.getHomeworkTask(view.pending[0].id);assert.deepEqual(one,view.pending[0]);
 one.done=true;assert.equal(sim.getHomeworkTask(one.id).done,false);
 assert.equal(sim.getHomeworkTask('__proto__'),null);assert.equal(sim.getHomeworkTask('unknown'),null);assert.equal(sim.getHomeworkTask(null),null);
 assert.deepEqual(sim.getHomeworkTask(history[0].id),history[0]); // retired evidence remains queryable
 assert.equal(mappedHomeworkRows,15); // point lookup never clones the history
 assert.equal(sim.getDayGuide().optional.find(x=>x.kind==='homework').id,view.pending[0].id);
 // Read snapshots are ordinary independent values; editing them must not
 // affect the frozen ledger, a cached projection, or later rendering.
 view.pending[0].done=true;view.pending.shift();view.recentCompleted[0].correct=999;view.retiredPendingCount=999;
 for(let i=0;i<100;i++)assert.deepEqual(sim.getHomeworkOverview(),expectedFirst);
 assert.equal(mappedHomeworkRows,15*101);assert.equal(membershipChecks,firstChecks);
 assert.equal(writes,0);assert.equal(deletes,0);assert.equal(sim.state,initial);assert.equal(sim.exportSave(),fixture);assert.equal(raw,fixture);assert.equal(old,'preserve-v1-backup');
}finally{Array.prototype.map=nativeMap;Set.prototype.has=nativeHas;}
try{
 // Actual catalogue replacement invalidates the available/pending counts,
 // but not historic XP, assignments, grades or completion evidence.
 const first=sim.getHomeworkOverview().pending[0];
 const trimmed=catalog.map(s=>s.id===first.subject?{...s,lessons:s.lessons.filter(l=>l.id!==first.lessonId)}:s);
 global.SchoolLessons={subjects:trimmed};
 assert.deepEqual(sim.getHomeworkOverview(),expected(trimmed));
 assert(sim.getHomeworkOverview().retiredPendingCount>30);
 assert.notEqual(sim.getDayGuide().optional.find(x=>x.kind==='homework').id,first.id);
 global.SchoolLessons=null;
 const unavailable=sim.getHomeworkOverview();
 assert.equal(unavailable.catalogAvailable,false);assert.equal(unavailable.playablePendingCount,0);assert.equal(unavailable.retiredPendingCount,unavailable.pendingCount);assert.equal(unavailable.pending.length,0);
 assert.equal(unavailable.recentCompleted.length,3);assert(!sim.getDayGuide().optional.some(x=>x.kind==='homework'));
 assert.equal(sim.state,initial);assert.equal(writes,0);assert.equal(deletes,0);
}finally{global.SchoolLessons=original;}
assert.deepEqual(sim.getHomeworkOverview(),expected(catalog));
// Timeline-only changes preserve the homework branch and its projection.
const beforeMode=sim.getHomeworkOverview(),branch=sim.state.homework;sim.startDay();assert.equal(sim.state.homework,branch);assert.deepEqual(sim.getHomeworkOverview(),beforeMode);
// Completing a real currently actionable task changes the projection once,
// updates all counts and XP exactly; repeat completion grants no new credit.
const task=sim.getHomeworkOverview().pending[0],xp=sim.state.xp;
assert(sim.completeHomework({id:task.id,correct:2,total:2}).ok);
const after=sim.getHomeworkOverview();
assert.equal(after.playablePendingCount,beforeMode.playablePendingCount-1);assert.equal(after.pendingCount,beforeMode.pendingCount-1);
assert.equal(after.completedCount,beforeMode.completedCount+1);assert.equal(after.retiredPendingCount,beforeMode.retiredPendingCount);
assert.equal(sim.state.xp,xp+4);assert(!after.pending.some(t=>t.id===task.id));assert.deepEqual(after,expected(catalog));assert.equal(sim.getHomeworkTask(task.id).done,true);
const afterWrites=writes;assert(sim.completeHomework({id:task.id,correct:2,total:2}).ok);assert.equal(writes,afterWrites);assert.equal(sim.state.xp,xp+4);
assert(sim.importSave(fixture).ok);assert.equal(sim.exportSave(),fixture);assert.deepEqual(sim.getHomeworkOverview(),expected(catalog));assert.equal(old,'preserve-v1-backup');assert.equal(deletes,0);
assert.deepEqual(sim.getHomework(),history);
// A new raw observation may replace the whole state. Point lookup and
// bounded read model must not hold rows from the preceding archived save.
const previouslyShown=sim.getHomeworkOverview().pending[0],beforeLoadWrites=writes;
raw=C.pretty(D.fresh());assert(sim.load());
assert.equal(sim.getHomeworkTask(previouslyShown.id),null);
assert.deepEqual(sim.getHomeworkOverview(),{catalogAvailable:true,pendingCount:0,playablePendingCount:0,retiredPendingCount:0,completedCount:0,pending:[],recentCompleted:[]});
raw=fixture;assert(sim.load());assert.deepEqual(sim.getHomeworkOverview(),expected(catalog));
assert.deepEqual(sim.getHomeworkTask(previouslyShown.id),previouslyShown);assert.equal(writes,beforeLoadWrites);assert.equal(deletes,0);
console.log('3,000 historical assignments: retired first 30 cannot hide current first 12; latest completed 3 preserve assignment ordering and retired evidence; bounded copies/cached scans, catalogue/load/import/homework invalidation, no read-only writes — pass.');
