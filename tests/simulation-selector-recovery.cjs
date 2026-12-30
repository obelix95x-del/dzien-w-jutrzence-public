/* A new immutable branch identity after load/import/reset must invalidate
 * cached projections. A catalogue change filters unavailable topics without
 * mutating their historical evidence; a status-only change stays visible.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=global;require('../dist/lessons.js');require('../dist/sim.js');
const {create,storageKey:K}=SchoolSim,fixture=fs.readFileSync(path.join(__dirname,'fixtures/simulation-v2-upstream.json'),'utf8');
function store(initial=null){
 let raw=initial;return {writes:0,getItem:k=>k===K?raw:null,setItem(k,v){if(k===K){raw=v;this.writes++;}},removeItem(k){if(k===K)raw=null;}};
}
function reports(g){return [g.getOverview(16),g.getWeekReport(),g.getSubjectProgress(),g.getHomework(),g.getReviewList(100),g.getDayGuide()];}
const st=store(fixture),g=create(st),before=reports(g),state=g.state;
const original=SchoolLessons,review=g.getReviewList(100)[0],writes=st.writes;
try{
 global.SchoolLessons={subjects:original.subjects.map(sub=>sub.id===review.subject?{...sub,lessons:sub.lessons.filter(l=>l.id!==review.lessonId)}:sub)};
 assert(!g.getReviewList(100).some(r=>r.lessonId===review.lessonId));
 assert.equal(g.getOverview().reviewCount,before[0].reviewCount-1);
 assert.equal(g.getSubjectProgress().find(r=>r.subject===review.subject).totalLessons,before[2].find(r=>r.subject===review.subject).totalLessons-1);
 assert.strictEqual(g.state,state);assert.equal(g.exportSave(),fixture);assert.equal(st.writes,writes);
}finally{global.SchoolLessons=original;}
assert.deepEqual(reports(g),before);
const alternate=create(store());alternate.setMode('school');
const subject=SchoolLessons.getSubject(alternate.current().subject),lesson=subject.lessons[0];
assert(alternate.finishLesson({subject:subject.id,lessonId:lesson.id,correct:1,total:lesson.questions.length}).advanced);
alternate.markActivity('gym');
const candidate=alternate.exportSave();
// Status-only conflict must remain visible even while state/history branch
// identities have not changed. Reload then rebuild every affected index.
st.setItem(K,candidate);assert.equal(g.save(),false);assert.strictEqual(g.state,state);
assert.equal(g.getOverview().persistence,'conflict');assert.equal(g.getOverview().completedCount,before[0].completedCount);
assert.deepEqual(g.getWeekReport(),before[1]);assert(g.load());assert.notStrictEqual(g.state,state);
assert.deepEqual(reports(g),reports(alternate));
// Explicit import of previously saved progress and reset must not use a
// memo that belongs to the preceding imported instance.
assert(g.importSave(fixture).ok);assert.deepEqual(reports(g),before);
g.reset();const fresh=create(store());assert.deepEqual(reports(g),reports(fresh));assert.equal(g.state.grades.length,0);
console.log('Catalogue change, stale status, load/import/reset all invalidate only the relevant report branches; no historical evidence lost.');
