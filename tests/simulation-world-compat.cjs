/* Validate the new read-model/domain against semantic world changes and a
 * complete fictional v2 save created by the pre-extraction v16 implementation.
 * SCHOOL_WORLD_DIST may point to a later upstream dist, without copying its
 * scene/character files into the simulation candidate.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),
  crypto=require('node:crypto');
const dist=path.resolve(__dirname,'../dist'),worldDist=path.resolve(process.env.SCHOOL_WORLD_DIST||dist);
global.window=global;require('../dist/lessons.js');require('../dist/sim.js');
const {create,storageKey:K}=SchoolSim;
const realm=vm.createContext({});realm.window=realm;
for(const name of ['faculty.js','world.js'])vm.runInContext(fs.readFileSync(path.join(worldDist,name),'utf8'),realm,{filename:name});
const world=realm.SchoolWorld,stations=world.interactables;
const v2=fs.readFileSync(path.join(__dirname,'fixtures/simulation-v2-upstream.json'),'utf8');
assert.equal(crypto.createHash('sha256').update(v2).digest('hex'),'b385d0b2a502eba4f615dd966c3d5db624602820e4cf6857cccb69dceebcfe28');
const parsed=JSON.parse(v2);assert.equal(parsed.version,2);
for(const field of ['completed','activities','attendance','breakActivities','breakVisits','npcVisits','homework','reviewEvidence'])assert(Object.keys(parsed[field]).length>0,'complete v2 fixture: '+field);
const memory=initial=>{let raw=initial??null,writes=0;return {get writes(){return writes},getItem:k=>k===K?raw:null,setItem(k,v){if(k===K){raw=v;writes++;}},removeItem(k){if(k===K)raw=null;}}};
const loadStore=memory(v2),saved=create(loadStore);
assert.equal(saved.persistence,'saved');assert.equal(loadStore.writes,0);assert.equal(loadStore.getItem(K),v2);
assert.equal(saved.exportSave(),v2);
assert.equal(saved.getStats().completedCount,6);assert.equal(saved.getStats().xp,77);
assert.equal(saved.getHomework().length,6);assert.equal(Object.keys(saved.state.npcVisits).length,4);
assert(saved.state.npcVisits['1|cleaner-one']&&saved.state.npcVisits['1|cleaner-two']);
assert.equal(saved.getDayGuide().primary.kind,'atlas');assert.equal(saved.getDayGuide().optional.some(a=>a.kind==='activity'),false);
const oldExport=saved.exportSave(),oldWrites=loadStore.writes;
saved.getDayGuide();saved.getOverview();saved.getWeekReport(1);assert.equal(saved.exportSave(),oldExport);assert.equal(loadStore.writes,oldWrites);
const imported=create(memory());assert(imported.importSave(v2).ok);assert.equal(imported.exportSave(),v2);
assert.deepEqual(imported.getWeekReport(1),saved.getWeekReport(1));
// The historical actor IDs are journal evidence even if actors are renamed,
// added, or absent in another fictional scene revision. Domain does not use
// their labels, coordinates, models or current presence.
assert.deepEqual(Object.keys(imported.state.npcVisits).sort(),Object.keys(parsed.npcVisits).sort());
const counter=stations.find(s=>s.id==='bufet');assert(counter&&counter.kind==='snack');
const linked=stations.filter(st=>st.kind==='npc'&&st.npcId);
for(const i of linked)assert(world.npcs.some(n=>n.id===i.npcId&&n.fictional===true));
const cook=world.npcs.find(n=>n.id==='canteen-worker'),studentVisits=linked.filter(i=>world.npcs.some(n=>n.id===i.npcId&&n.kind==='student'));
if(process.env.SCHOOL_WORLD_DIST){assert(cook?.fictional&&cook.kind==='adult');assert(linked.some(i=>i.npcId==='cleaner-one'));assert(linked.some(i=>i.npcId==='cleaner-two'));assert(studentVisits.length>0);}
assert(world.npcs.some(n=>n.kind==='student'&&n.fictional===true));
// Suggestions resolve by semantic station kind/slug, not by cast count,
// display names, location or model. No recommendation is an automatic visit.
const freshStore=memory(),sim=create(freshStore);sim.setMode('school');
const seen=new Set(),guideKinds=new Set();let slots=0;
for(let d=1;d<=10;d++){
 for(let period=0;period<5;period++){
   const before=sim.exportSave(),writes=freshStore.writes,guide=sim.getDayGuide(),action=guide.primary;
   assert.equal(guide.day,d);assert.equal(guide.period,period);assert.equal(action.kind,'lesson');
   const station=stations.find(i=>i.kind==='lesson'&&i.subject===action.subject);
   const lesson=SchoolLessons.getSubject(action.subject)?.lessons.find(l=>l.id===action.lessonId);
   assert(station&&lesson,'recommended current subject/stable topic resolves');assert.equal(sim.exportSave(),before);assert.equal(freshStore.writes,writes);
   // Direct entry is presentation only; use the same domain command and one
   // commit, without a location argument or second nextPeriod.
   assert(sim.finishLesson({subject:action.subject,lessonId:action.lessonId,correct:1,total:lesson.questions.length}).advanced);
   assert.equal(freshStore.writes,writes+1);
   if(d===1&&period===0&&linked.length){
     // New upstream students/support actors use existing conversation station
     // IDs, not name strings or character indexes. All visits share the daily
     // NPC activity XP and retain individual evidence.
     const xp=sim.state.xp;
     for(const i of linked){
       const first=sim.markActivity('npc',i.id);
       assert(first.newlyVisited);assert(sim.state.npcVisits['1|'+i.id]);
       assert.equal(sim.markActivity('npc',i.id).xpEarned,0);
     }
     assert.equal(sim.state.xp,xp+2);
     const restored=create(freshStore);assert.deepEqual(restored.state.npcVisits,sim.state.npcVisits);
     assert.equal(restored.exportSave(),sim.exportSave());
   }
   if(period<4){
     const b=sim.getDayGuide(),opt=b.optional.find(a=>a.kind==='activity');assert(opt);guideKinds.add(opt.activity);
     const place=stations.find(st=>st.kind===opt.stationKind&&(!opt.activitySlug||st.activitySlug===opt.activitySlug));assert(place,'semantic break place '+opt.activity);
     const repeat=sim.state.xp,first=sim.markActivity(opt.activity);assert.equal(sim.markActivity(opt.activity).xpEarned,0);assert.equal(sim.state.xp,repeat+first.xpEarned);
     slots++;assert.equal(sim.getDayGuide().optional.some(a=>a.kind==='activity'),false);seen.add(place.id);sim.nextPeriod();
   }
   for(const link of sim.getDayGuide().optional.filter(a=>a.kind==='homework'||a.kind==='review'))assert(SchoolLessons.getSubject(link.subject)?.lessons.some(l=>l.id===link.lessonId));
 }
 assert.equal(sim.getDayGuide().primary.kind,'start-day');if(d<10)sim.startDay();
}
assert(guideKinds.has('snack'));assert(guideKinds.has('library-practical'));assert(guideKinds.has('canteen-practical'));assert(guideKinds.size>=6);
assert.equal(sim.getStats().completedCount,50);assert.equal(sim.getWeekReport(10).breaksWithActivity,20);
imported.setMode('school');const xp=imported.state.xp;assert.equal(imported.markActivity('snack').xpEarned,0);assert.equal(imported.state.xp,xp);
assert.equal(imported.getDayGuide().primary.kind,'advance-break');
// Optional reciprocal check against the actual legacy implementation as a
// separate realm. New modules never store guide text, actor names or indices.
if(process.env.SCHOOL_LEGACY_SIM_SOURCE){
 const prior=vm.createContext({});prior.window=prior;
 for(const f of [path.join(dist,'lessons.js'),process.env.SCHOOL_LEGACY_SIM_SOURCE])vm.runInContext(fs.readFileSync(f,'utf8'),prior);
 const exported=sim.exportSave(),old=prior.SchoolSim.create(memory(exported));
 assert.equal(old.exportSave(),exported);assert.equal(old.getStats().xp,sim.state.xp);
}
console.log('Complete v2 fixture exact; '+slots+' break slots, '+guideKinds.size+' semantic activities, '+seen.size+' resolved stations; no automatic awards; fictional cast-independent read model.');
