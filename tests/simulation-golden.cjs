/* Golden API traces were captured from v15 commit b44cc46 on the same
 * synthetic fixtures, before the v16 domain/store rework. The old code is not
 * needed to run the test. Override SCHOOL_SIM_GOLDEN_SOURCE only for audit. */
'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=process.env.SCHOOL_SIM_GOLDEN_SOURCE,dist=path.resolve(__dirname,'../dist');
function run(seed){
  const ctx=vm.createContext({});ctx.window=ctx;vm.runInContext(fs.readFileSync(path.join(dist,'lessons.js'),'utf8'),ctx);
  if(src)vm.runInContext(fs.readFileSync(src,'utf8'),ctx);
  else for(const name of ['sim-domain.js','sim-codec.js','sim-storage.js','sim-selectors.js','sim.js'])vm.runInContext(fs.readFileSync(path.join(dist,name),'utf8'),ctx);
  const api=ctx.SchoolSim,subjects=ctx.SchoolLessons.subjects,m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
  let sim=api.create(storage),random=seed;
  const n=limit=>((random=(Math.imul(random,1664525)+1013904223)>>>0)>>>8)%limit;
  const trace=[],record=(name,r)=>trace.push([name,r]);
  for(let day=1;day<=5;day++){
    record('start',sim.setMode('school'));record('timeline-start',sim.getDayEvents());
    for(let i=0;i<5;i++){
      const c=sim.current(),sub=subjects.find(s=>s.id===c.subject),l=sub.lessons[n(sub.lessons.length)];
      const total=l.questions.length,correct=n(total+1),data={subject:sub.id,lessonId:l.id,total,correct};
      if(n(2))record('free',sim.setMode('free'));
      record('lesson',sim.recordLesson(data));record('school',sim.setMode('school'));
      record('replay',sim.recordLesson({...data,correct:total}));
      const h=sim.getHomework(day).find(x=>x.period===i);assert(h);
      if(n(3))record('homework',sim.completeHomework({id:h.id,correct:n(3),total:2}));
      record('review',sim.recordReview({...data,correct:n(total+1)}));
      record('next',sim.nextPeriod());
      if(i<4){for(const kind of ['rest','npc',n(2)?'gym':'playground'])record('activity',sim.markActivity(kind,'fictional-npc'));record('next',sim.nextPeriod());}
      record('summary',sim.getDaySummary());record('goals',sim.getDailyGoals());record('week',sim.getWeekReport());record('review-list',sim.getReviewList());
      const save=sim.exportSave();record('export',save);sim=api.create(storage);assert.equal(sim.exportSave(),save);
    }
    record('subject-progress',sim.getSubjectProgress());if(day<5)record('next-day',sim.startDay());
  }
  // v28 adds four named trail milestones and an out-of-band recovery flag.
  // Compare *every* original field/badge to the unchanged v15 golden hashes.
  // The added API is tested independently in progression-expansion.cjs.
  const snapshot=sim.getStats();delete snapshot.recoveredFromBackup;
  snapshot.achievements=snapshot.achievements.filter(row=>!['trail-topics','trail-work','trail-practice','trail-spaced'].includes(row.id));
  record('stats',snapshot);return crypto.createHash('sha256').update(JSON.stringify(trace)).digest('hex');
}
const expected={32:"b88b884045acd61484cac6aafb017d9e02aca1b3231cd80617a4ea506922fc29",1001:"d3383abe48e059dbd71f2b0c1ead4780e86ea0bd56658707c6467c212164a7be",19971:"8c442c2e7254e04b32e6f71aac5a10fa83e499175234754737c82c758b42c20c"};
const observed=Object.fromEntries([32,1001,19971].map(seed=>[seed,run(seed)]));
if(src)console.log(JSON.stringify(observed));else {assert.deepEqual(observed,expected);console.log('Three complete five-day golden public API traces match v15 byte-for-byte.');}
