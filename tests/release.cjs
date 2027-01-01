const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
global.window=global;
const root=path.resolve(__dirname,".."),dist=path.join(root,"docs");
for(const file of ["faculty.js","world.js","lessons.js","classroom.js","classroom-clock.js","teacher-help.js","sim.js","pe-physics.js","activities.js"])require(path.join(dist,file));
const W=SchoolWorld,L=SchoolLessons,S=SchoolSim,C=SchoolPEPhysics;
assert.equal(L.subjects.length,16);
const ids=new Set(),answers=[0,0,0,0];let questions=0,lessons=0;
for(const subj of L.subjects){assert(subj.id&&subj.label&&subj.lessons.length>=1);assert(W.interactables.some(x=>x.subject===subj.id&&x.kind==="lesson"));
for(const lesson of subj.lessons){assert(lesson.explanation&&lesson.example&&!ids.has(lesson.id));ids.add(lesson.id);lessons++;
assert(lesson.questions.length>=3);for(const q of lesson.questions){assert(!ids.has(q.id));ids.add(q.id);questions++;assert(q.prompt&&q.why);assert.equal(q.choices.length,4);assert.equal(new Set(q.choices.map(x=>String(x).trim())).size,4);assert(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4);answers[q.answer]++;}}}
assert(new Set(W.interactables.map(x=>x.id)).size===W.interactables.length);
assert.equal(lessons,46);assert.equal(questions,156);
let extendedExercises=0;
for(const sub of L.subjects)for(const l of sub.lessons){const data=SchoolClassroom.get(sub.id,l.id);assert(data&&data.objectives?.length&&data.summary?.length);assert(data.demo?.prompt&&data.demo?.solution);assert(data.homework?.prompt&&data.homework?.solution);assert(data.practice?.length>=2);for(const q of data.practice){assert(q.prompt&&q.solution&&q.hint);extendedExercises++;}}
assert.equal(SchoolClassroom.get("bad","bad"),null);
let fakeNow=0;const timer=SchoolClassroomClock.create({now:()=>fakeNow});assert.equal(timer.start().remainingMs,2700000);fakeNow=300000;assert.equal(timer.getState().phase,"theory");timer.pause();fakeNow+=100000;assert.equal(timer.getState().elapsedMs,300000);timer.nextPhase();assert.equal(timer.getState().phase,"examples");timer.resume();fakeNow+=60000;assert.equal(timer.getState().elapsedMs,360000);assert(timer.finishEarly().done);assert.equal(timer.getState().elapsedMs,360000);

for(const rate of [1,3,9]){let t=0;const c=SchoolClassroomClock.create({rate,now:()=>t});assert.equal(c.start().positionMs,0);assert.equal(c.getState().actualRemainingMs,2700000/rate);t=300000/rate;assert.equal(c.getState().phase,"theory");c.pause();t+=12000;assert.equal(c.getState().positionMs,300000);c.resume();t+=2400000/rate;const end=c.getState();assert(end.done);assert.equal(end.positionMs,2700000);assert.equal(end.elapsedMs,2700000/rate);assert.equal(end.skippedMs,0);assert.equal(end.remainingMs,0);}
let rateNow=0;const fast=SchoolClassroomClock.create({rate:9,now:()=>rateNow});fast.start();rateNow=10000;assert.equal(fast.getState().positionMs,90000);fast.nextPhase();assert.equal(fast.getState().skippedMs,210000);rateNow+=10000;fast.finishEarly();assert.equal(fast.getState().elapsedMs,20000);assert.equal(fast.getState().positionMs,2700000);

assert.equal(SchoolFaculty.staff.length,26);
assert.equal(new Set(SchoolFaculty.staff.map(t=>t.name)).size,26);
for(const {name} of SchoolFaculty.staff){
 assert(!/^(Kadra |Dyrektor )/.test(name),name);
 assert(/^(?:ks\. )?\p{Lu}[\p{L}-]+ \p{Lu}[\p{L}-]+$/u.test(name),name);
}
assert.deepEqual(SchoolFaculty.forSubject('it').map(t=>t.name),['Radosław Młynarski','Grzegorz Sekulski']);
assert.equal(SchoolFaculty.staff.at(-1).name,'Paulina Wójcik');
assert.equal(new Set(SchoolFaculty.staff.map(t=>t.routeKey)).size,26);
for(const member of SchoolFaculty.staff.filter(t=>t.subjects.length)){
 const actor=W.npcs.find(n=>n.id==='teacher-'+member.routeKey);
 assert.equal(actor.name,member.name);
}
for(const s of L.subjects)assert.equal(SchoolFaculty.forSubject(s.id).length>0,s.id!=="civics","Faculty mapping: "+s.id);
assert.deepEqual(SchoolFaculty.forSubject("english").map(x=>x.name),["Ewelina Pędlowska-Janiec","Agnieszka Dudzik"]);
assert.equal(SchoolFaculty.forSubject("biology")[0].name,"Marzena Kruk");
assert.equal(SchoolFaculty.staff.find(x=>x.role.startsWith("Dyrektor")).name,"Radosław Młynarski");
const teacherNPCs=W.npcs.filter(x=>x.kind==="teacher"),teacherStations=W.interactables.filter(x=>x.kind==="teacher");
const director=teacherNPCs.find(p=>p.id==='teacher-alfa');
assert.equal(director.name,'Radosław Młynarski');
assert.deepEqual(director.subjects,['it','technology']);
assert.equal(teacherStations.find(s=>s.id===director.id).staffName,director.name);
assert.equal(teacherNPCs.length,13);assert.equal(teacherStations.length,13);assert.equal(W.interactables.length,62);assert(W.interactables.some(x=>x.kind==="playground"&&x.floor===0));assert(W.interactables.some(x=>x.kind==="assembly"&&x.floor===0));assert(W.interactables.some(x=>x.kind==="toilet"&&x.floor===1));assert(W.interactables.some(x=>x.kind==="washroom"&&x.floor===1));
assert.equal(new Set(teacherNPCs.map(x=>x.staffName)).size,13);
for(const npc of teacherNPCs){const staff=SchoolFaculty.staff.find(p=>p.name===npc.staffName);assert(staff&&npc.fictional&&npc.waypoints.length>=2);assert.deepEqual(npc.subjects,[...staff.subjects]);assert(teacherStations.some(t=>t.id===npc.id&&t.npcId===npc.id));}
assert.deepEqual(teacherNPCs.find(x=>x.staffName==="Marzena Kruk").subjects,["biology","geography","music","art"]);
for(const subj of L.subjects){let q=SchoolTeacherHelp.get(subj.id);assert.equal(q.length,7);assert(q.every(t=>t.prompt&&t.answer));}

assert(W.npcs.length>=6);
const r=.27,step=.25;
const blocked=(x,z)=>W.colliders.some(b=>{const dx=Math.max(0,Math.abs(x-b.x)-b.w/2),dz=Math.max(0,Math.abs(z-b.z)-b.d/2);return dx*dx+dz*dz<r*r-1e-8});
const floors=W.floorZones||[{id:0,minX:-17,maxX:17,minZ:-11,maxZ:42,y:0}];
const reach=[];let totalReach=0;
for(const f of floors){
 const xmin=f.minX,zmin=f.minZ,NX=Math.floor((f.maxX-xmin)/step)+1,NZ=Math.floor((f.maxZ-zmin)/step)+1;
 const seen=new Uint8Array(NX*NZ),grid=new Uint8Array(NX*NZ);
 for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++)grid[z*NX+x]=blocked(xmin+x*step,zmin+z*step)?0:1;
 const startpoint=f.id===0?W.spawn:f.id===2?{targetX:W.stair.stairX,targetZ:(W.stair.entryZ+W.stair.exitZ)/2}:W.interactables.find(x=>x.kind==="stairs"&&x.targetFloor===f.id);
 assert(startpoint,"Missing floor entrance "+f.id);
 const x0=f.id===0?startpoint.x:startpoint.targetX,z0=f.id===0?startpoint.z:startpoint.targetZ;
 const spx=Math.round((x0-xmin)/step),spz=Math.round((z0-zmin)/step),start=spz*NX+spx;assert(grid[start]);seen[start]=1;const queue=[start];
 for(let i=0;i<queue.length;i++){const k=queue[i],x=k%NX,z=Math.floor(k/NX);for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){const a=x+dx,b=z+dz;if(a<0||b<0||a>=NX||b>=NZ)continue;const y=b*NX+a;if(grid[y]&&!seen[y]){seen[y]=1;queue.push(y)}}}
 for(const p of W.interactables.filter(p=>(p.floor||0)===f.id)){assert(!blocked(p.x,p.z),"station center blocked: "+p.id);let ok=false;const radius=Math.min(.65,p.radius||1.6);for(let z=Math.max(0,Math.floor((p.z-radius-zmin)/step));z<Math.min(NZ,Math.ceil((p.z+radius-zmin)/step)+1);z++)for(let x=Math.max(0,Math.floor((p.x-radius-xmin)/step));x<Math.min(NX,Math.ceil((p.x+radius-xmin)/step)+1);x++){if(seen[z*NX+x]&&Math.hypot(xmin+x*step-p.x,zmin+z*step-p.z)<=radius)ok=true;}assert(ok,"unreachable station "+p.id);}
 totalReach+=queue.length;reach.push({floor:f.id,cells:queue.length});
}
if(floors.length===2){
 const up=W.interactables.find(i=>i.id==="stairs-up"),down=W.interactables.find(i=>i.id==="stairs-down");
 assert(up&&down&&up.targetFloor===1&&down.targetFloor===0);
 for(const p of [up,down]){assert(!blocked(p.targetX,p.targetZ));assert(floors.some(f=>f.id===p.targetFloor&&p.targetX>=f.minX&&p.targetX<=f.maxX&&p.targetZ>=f.minZ&&p.targetZ<=f.maxZ));}
}
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
const st=storage(),sim=S.create(st),graded=[];
for(let day=1;day<=5;day++){assert.equal(sim.state.day,day);for(let slot=0;slot<5;slot++){assert.equal(sim.state.phase,"lesson");const subject=sim.current().subject,lesson=L.subjects.find(x=>x.id===subject).lessons[0];const x={subject,lessonId:lesson.id,correct:3,total:3};
const record=sim.recordLesson(x);assert.equal(record.grade,6);assert(record.newlyCompleted);assert(!sim.recordLesson(x).newlyCompleted);graded.push(record);sim.nextPeriod();if(slot!==4){assert.equal(sim.state.phase,"break");sim.nextPeriod();}}
assert.equal(sim.state.phase,"done");if(day<5)sim.startDay();}
assert.equal(sim.getStats().completedCount,25);assert.equal(sim.getStats().xp,625);assert.equal(S.create(st).getStats().completedCount,25);
assert.equal(sim.getHomework().length,25);assert.equal(new Set(sim.getHomework().map(h=>h.id)).size,25);
const hw=sim.getHomework()[0],beforeHW=sim.getStats().xp;
const hwReceipt=sim.completeHomework({id:hw.id,correct:1,total:2});assert(hwReceipt.ok&&hwReceipt.newlyCompleted);assert.equal(hwReceipt.xpEarned,4);
assert.equal(sim.getStats().completedCount,25);assert.equal(sim.getStats().xp,beforeHW+4);
assert.equal(sim.completeHomework({id:hw.id,correct:2,total:2}).xpEarned,0);
assert.equal(S.create(st).getHomework().find(x=>x.id===hw.id).done,true);
assert.equal(sim.completeHomework({id:"not-a-real-homework",correct:2,total:2}).ok,false);
const activitySlugs=W.interactables.filter(x=>x.kind==="activity").map(x=>x.activitySlug).sort();assert.deepEqual(activitySlugs,["canteen","circuit","english","library"]);assert.deepEqual([...SchoolActivities.slugs].sort(),activitySlugs);
for(const kind of ["circuit","library-practical","english-practical","canteen-practical"]){assert.equal(sim.markActivity(kind).xpEarned,2);assert.equal(sim.markActivity(kind).xpEarned,0);}

const helpSim=S.create(storage());assert.equal(helpSim.getTeacherActivity(["math"]).phase,"teaching");assert.equal(helpSim.getTeacherActivity(["physics"]).phase,"available");assert.equal(helpSim.markActivity("teacher-help").xpEarned,2);assert.equal(helpSim.markActivity("teacher-help").xpEarned,0);assert.equal(helpSim.getStats().completedCount,0);
const report=helpSim.getSubjectProgress();assert.equal(report.length,16);assert.equal(report.find(x=>x.subject==="german").attempted,0);const german=L.subjects.find(x=>x.id==="german").lessons[0];assert(helpSim.recordLesson({subject:"german",lessonId:german.id,correct:4,total:4}).newlyCompleted);assert.equal(helpSim.getSubjectProgress().find(x=>x.subject==="german").attempted,1);assert.equal(helpSim.getSubjectProgress().find(x=>x.subject==="german").average,6);
const coach=W.npcs.find(n=>n.id==='chess-coach');
assert.equal(coach.name,'Pan Ziółkowski');
assert.equal(W.interactables.find(i=>i.npcId===coach.id).name,coach.name);
const timelineStore=storage(),timeline=S.create(timelineStore);const dayEvents=timeline.getDayEvents();assert.equal(dayEvents.length,11);
assert.deepEqual(dayEvents.filter(e=>e.kind==='club').map(e=>[e.time,e.end,e.durationMinutes]),[['15:00','16:00',60]]);assert.equal(dayEvents.filter(e=>e.kind==="lesson").length,5);assert.deepEqual(dayEvents.filter(e=>e.kind==="break").map(e=>e.durationMinutes),[10,10,20,10]);assert.equal(dayEvents.filter(e=>e.status==="current").length,1);timeline.nextPeriod();assert.equal(timeline.getDaySummary().currentEvent.kind,"break");assert.equal(timeline.markActivity("playground").xpEarned,2);assert.equal(timeline.markActivity("playground").xpEarned,0);assert.equal(timeline.getDaySummary().breaksWithActivity,1);assert.equal(S.create(timelineStore).getDaySummary().breaksWithActivity,1);timeline.setMode("free");assert.equal(timeline.getDayEvents().filter(e=>e.status==="paused").length,1);
const st2=storage(),v2=S.create(st2),first=L.subjects.find(x=>x.id===v2.current().subject).lessons[0];
assert.equal(v2.getDailyGoals().filter(g=>g.done).length,0);
v2.recordLesson({subject:v2.current().subject,lessonId:first.id,correct:2,total:3});
v2.nextPeriod();assert.equal(v2.state.phase,"break");
assert.equal(v2.markActivity("gym").xpEarned,2);assert.equal(v2.markActivity("gym").xpEarned,0);
assert.equal(v2.markActivity("npc","npc-one").xpEarned,2);assert.equal(v2.markActivity("npc","npc-two").xpEarned,0);
assert.equal(v2.getDailyGoals().filter(g=>g.done).length,3);
const v2xp=v2.getStats().xp;assert(v2.getReviewList().some(r=>r.lessonId===first.id));assert(v2.recordReview({subject:"math",lessonId:first.id,correct:3,total:3}).ok);assert(!v2.getReviewList().some(r=>r.lessonId===first.id));assert.equal(v2.getStats().xp,v2xp);
const exported=v2.exportSave(),imported=S.create(storage()),receipt=imported.importSave(exported);
assert(receipt.ok);assert.equal(imported.getStats().xp,v2.getStats().xp);assert.equal(imported.getDailyGoals().filter(g=>g.done).length,3);
assert.equal(imported.getReviewList().length,0);assert.equal(imported.importSave("{bad").ok,false);assert.equal(imported.exportSave(),exported);
const restored=S.create(st2);assert.equal(restored.getStats().xp,v2.getStats().xp);assert.equal(restored.getDailyGoals().filter(g=>g.done).length,3);

for(const [t,pos,v,a] of [[0,0,-6,2],[2,-8,-2,2],[3,-9,0,0],[4,-9,0,0]]){const t1=C.sample(t);assert.equal(t1.x,pos);assert.equal(t1.v,v);assert.equal(t1.a,a);}
console.log(JSON.stringify({subjects:L.subjects.length,lessons,questions,answers,stations:W.interactables.length,npcs:W.npcs.length,teacherAvatars:teacherNPCs.length,teacherHelpQuestions:L.subjects.length*7,extendedLessons:lessons,extendedExercises,reachableCells:totalReach,floors:reach,fullWeekLessons:graded.length,physicsEndpoints:"0,2,3,4s verified",dailyGoals:3,homeworkAssigned:25,homeworkCredit:"verified once without grade",practicalStations:4,portableSave:"verified export/import/reload and malformed rejection"},null,2));
