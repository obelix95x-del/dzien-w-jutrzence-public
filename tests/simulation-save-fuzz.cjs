/* Seeded mutation/replay audit of the actual complete fictional v2 fixture.
 * Fail closed on authoritative damage; derived counters are reconstructed,
 * unknown historical IDs survive. No user/real-school data is used.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
global.window=global;require('../dist/lessons.js');require('../dist/sim.js');
const {create,storageKey:K}=SchoolSim,legacy=K.replace(/2$/,'1');
const fixture=fs.readFileSync(path.join(__dirname,'fixtures/simulation-v2-upstream.json'),'utf8');
const parse=()=>JSON.parse(fixture),catalog=SchoolLessons;
function storage(initial=null,backup=null){
 const data=new Map();if(initial!==null)data.set(K,initial);if(backup!==null)data.set(legacy,backup);
 return {writes:0,deletes:0,getItem:k=>data.get(k)??null,setItem(k,v){this.writes++;data.set(k,String(v));},removeItem(k){this.deletes++;data.delete(k);}};
}
let seed=0x9b01ad6e;
const pick=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n;
const badValue=()=>[null,[],{},'2',-1,Number.MAX_SAFE_INTEGER+1,1.25][pick(7)];
const grade=(r)=>r.grades[pick(r.grades.length)];
const record=(o)=>o[Object.keys(o)[pick(Object.keys(o).length)]];
const inject=(map,key,value=true)=>Object.defineProperty(map,key,{value,enumerable:true,configurable:true,writable:true});
const mutations=[
 ['unsupported version',r=>{r.version=[0,3,-1,'2',null,pick(100)+4][pick(6)];}],
 ['envelope mismatch',r=>({version:2,state:{...r,version:1}})],
 ['envelope array',r=>({...r,state:[]})],
 ['invalid day',r=>{r.day=badValue();}],
 ['invalid period',r=>{r.period=[4.5,'0',-1,7,null,{}][pick(6)];}],
 ['invalid phase',r=>{r.phase=['paused','free','',null,[]][pick(5)];}],
 ['invalid mode',r=>{r.mode=['done','school2',null,{},[]][pick(5)];}],
 ['inconsistent timeline',r=>{r.phase='break';r.period=4;}],
 ['grades shape',r=>{r.grades={fake:true};}],
 ['grade day coercion',r=>{grade(r).day='1';}],
 ['grade future day',r=>{grade(r).day=r.day+1;}],
 ['grade period excess',r=>{grade(r).period=99;}],
 ['grade period coercion',r=>{grade(r).period='2';}],
 ['grade future same day',r=>{r.grades.find(g=>g.day===r.day).period=r.period+2;}],
 ['grade subject coercion',r=>{grade(r).subject=['math'];}],
 ['grade subject unknown',r=>{grade(r).subject='constructor';}],
 ['grade topic control code',r=>{grade(r).lessonId='historic\x00bad';}],
 ['grade topic excess',r=>{grade(r).lessonId='x'.repeat(121);}],
 ['grade total coercion',r=>{grade(r).total='3';}],
 ['grade total excess',r=>{grade(r).total=10001;}],
 ['grade correct excess',r=>{const g=grade(r);g.correct=g.total+1;}],
 ['grade correct fraction',r=>{grade(r).correct=.5;}],
 ['duplicate grade',r=>{r.grades.push({...grade(r)});}],
 ['invalid activity map',r=>{r.activities=[];}],
 ['activity prototype key',r=>{inject(r.activities,'__proto__',{polluted:true});}],
 ['attendance constructor key',r=>{inject(r.attendance,'constructor');}],
 ['activity truth coercion',r=>{r.activities[Object.keys(r.activities)[0]]='true';}],
 ['break future slot',r=>{r.breakVisits['2|3']='snack';}],
 ['break unknown activity',r=>{r.breakActivities['2|constructor']=true;}],
 ['future same day attendance',r=>{
   // Day 2, period 0, Tuesday: math belongs to period 2. A voluntary
   // math grade at period 0 is legitimate, its future attendance is not.
   r.grades.push({day:2,period:0,subject:'math',lessonId:'historical-math',correct:1,total:2});
   delete r.reviewEvidence;r.attendance['2|2']=true;
 }],
 ['NPC extra delimiter',r=>{r.npcVisits['1|bad|id']=true;}],
 ['NPC invalid id',r=>{r.npcVisits['1|źły wpis']=true;}],
 ['homework period excess',r=>{record(r.homework).period=5;}],
 ['homework done coercion',r=>{record(r.homework).done='true';}],
 ['review future day',r=>{record(r.reviewEvidence).day=r.day+1;}],
 ['review source unknown',r=>{record(r.reviewEvidence).source='constructor';}],
 ['review map prototype key',r=>{inject(r.reviewEvidence,'__proto__',{polluted:true});}]
];
function mutation([name,change]){
 const r=parse(),replacement=change(r);return [name,JSON.stringify(replacement===undefined?r:replacement)];
}
let damaged=0;
function mustProtect(name,raw){
 const st=storage(raw,fixture),g=create(st);
 assert.equal(g.persistence,'protected',name+' local classification');
 // Ordinary play/save/restart attempts and an unconfirmed replacement must
 // never clobber the exact protected current or preserved older raw slot.
 g.setMode('free');g.markActivity('gym');g.save();g.reset();
 assert.equal(g.importSave(fixture).ok,false,name+' unconfirmed recovery');
 assert.equal(st.getItem(K),raw,name+' current raw');assert.equal(st.getItem(legacy),fixture,name+' legacy raw');
 assert.equal(st.writes,0,name+' writes');assert.equal(st.deletes,0,name+' deletes');
 const original=storage(fixture),healthy=create(original),state=healthy.state;
 assert.equal(healthy.importSave(raw).ok,false,name+' portable rejection');assert.strictEqual(healthy.state,state);
 assert.equal(original.getItem(K),fixture,name+' healthy slot');assert.equal(original.writes,0);
 assert.equal({}.polluted,undefined);damaged++;
}
for(const m of mutations)mustProtect(...mutation(m));
for(let i=0;i<180;i++)mustProtect(...mutation(mutations[pick(mutations.length)]));
for(let i=0;i<80;i++)mustProtect('truncated-'+i,fixture.slice(0,pick(fixture.length)));
mustProtect('blank slot','');mustProtect('invalid JSON','{not-json');
{
 const st=storage(fixture),g=create(st);
 assert.equal(g.importSave(' '.repeat(10_000_001)).reason,'invalid-file');assert.equal(st.writes,0);
}
// Legacy saves with omitted evidence/timeline continue to migrate where
// reconstructable. Never relabel an explicitly impossible future period.
{
 const old=JSON.stringify({version:1,day:1,grades:[{day:1,subject:'math',lessonId:'historical-topic',correct:1,total:2}]});
 const st=storage(null,old),g=create(st);assert.equal(g.persistence,'saved');assert.equal(g.state.grades[0].period,0);
 assert.equal(st.getItem(legacy),old);assert.equal(create(st).exportSave(),g.exportSave());
 const contradiction=JSON.stringify({version:1,day:1,period:0,phase:'lesson',grades:[{day:1,period:4,subject:'math',lessonId:'historical-topic',correct:1,total:2}]});
 const b=storage(null,contradiction),x=create(b);assert.equal(x.persistence,'protected');assert.equal(x.save(),false);assert.equal(b.getItem(legacy),contradiction);assert.equal(b.getItem(K),null);
}
// Cached XP, marks and completed keys are deliberately derived, not trusted.
// Normalizing these does not erase any authoritative progress.
{
 const r=parse();r.xp=Number.MAX_SAFE_INTEGER;r.grades.forEach(g=>{g.grade=999;g.xpEarned=999;});
 r.completed=JSON.parse('{"__proto__":{"polluted":true},"constructor":true}');
 const raw=JSON.stringify(r),st=storage(raw),g=create(st);
 assert.equal(g.persistence,'saved');assert.equal(g.exportSave(),fixture);assert(g.save());assert.equal(create(st).exportSave(),fixture);
 const imported=create(storage());assert(imported.importSave(raw).ok);assert.equal(imported.exportSave(),fixture);assert.equal({}.polluted,undefined);
}
// Retired fictional topics/actors retain historical evidence but do not
// become live catalogue suggestions. Seeded current commands and portable
// checkpoints keep one-time credits and canonical v2 parity.
const st=storage(fixture);let g=create(st),steps=0,receipts=0;
const retired={subject:'math',lessonId:'retired-fictional-topic',correct:1,total:3};
assert(g.recordLesson(retired).newlyCompleted);assert.equal(g.recordLesson({...retired,correct:3}).xpEarned,0);
assert(g.markActivity('npc','retired-fictional-actor').newlyVisited);
assert.equal(g.markActivity('npc','retired-fictional-actor').xpEarned,0);
assert(g.state.completed[g.state.day+'|math|'+retired.lessonId]);assert(g.state.npcVisits[g.state.day+'|retired-fictional-actor']);
assert(!g.getReviewList(100).some(r=>r.lessonId===retired.lessonId));assert(!g.getDayGuide().optional.some(a=>a.lessonId===retired.lessonId));
const verifyLedger=()=>{
 const expected=g.state.grades.reduce((a,x)=>a+x.xpEarned,0)+2*Object.keys(g.state.activities).length+4*Object.values(g.state.homework).filter(h=>h.done).length;
 assert.equal(g.state.xp,expected);assert.equal(Object.keys(g.state.completed).length,g.state.grades.length);
 const sameDay=g.state.grades.filter(r=>r.day===g.state.day);assert(sameDay.every(r=>r.period<=g.state.period));
 for(const k of Object.keys(g.state.attendance)){const [day,period]=k.split('|').map(Number);assert(day<g.state.day||period<=g.state.period);}
};
for(let i=0;i<180;i++){
 const before=g.state.xp,action=pick(8);let r;
 if(action===0)g.setMode(pick(2)?'school':'free');
 else if(action===1)g.nextPeriod();
 else if(action===2)g.startDay();
 else if(action===3||action===4){
   const current=action===4&&g.state.phase==='lesson'?catalog.getSubject(g.current().subject):null;
   const subject=current||catalog.subjects[pick(catalog.subjects.length)],lesson=subject.lessons[pick(subject.lessons.length)];
   const data={subject:subject.id,lessonId:lesson.id,correct:pick(lesson.questions.length+1),total:lesson.questions.length};
   r=action===4?g.finishLesson(data):g.recordLesson(data);
 }else if(action===5)r=g.markActivity(['snack','gym','rest','library-practical','npc'][pick(5)],'synthetic-'+pick(4));
 else if(action===6){
   const pending=g.getHomework().filter(h=>!h.done);if(pending.length)r=g.completeHomework({id:pending[pick(pending.length)].id,correct:pick(3),total:2});
 }else{
   const reviews=Object.values(g.state.reviewEvidence);if(reviews.length){const e=reviews[pick(reviews.length)];r=g.recordReview({subject:e.subject,lessonId:e.lessonId,correct:pick(e.total+1),total:e.total});}
 }
 assert.equal(g.state.xp-before,r?.xpEarned||0);if(r)receipts++;
 verifyLedger();steps++;
 const out=g.exportSave(),restored=create(st);assert.equal(restored.exportSave(),out);
 const copy=create(storage());assert(copy.importSave(out).ok);assert.equal(copy.exportSave(),out);
 g=restored;
}
if(process.env.SCHOOL_LEGACY_SIM_SOURCE){
 const prior=vm.createContext({});prior.window=prior;
 for(const f of [path.join(__dirname,'../dist/lessons.js'),process.env.SCHOOL_LEGACY_SIM_SOURCE])vm.runInContext(fs.readFileSync(f,'utf8'),prior);
 const old=prior.SchoolSim.create(storage(g.exportSave()));assert.equal(old.exportSave(),g.exportSave());
}
console.log('Seeded '+damaged+' damaged fixture variants protected with zero destructive writes/deletes; '+steps+' valid steps/'+receipts+' receipts and exact restore/import checkpoints; retired IDs and derived counter normalization verified.');
