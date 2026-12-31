const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;const dist=path.resolve(__dirname,'../dist');
for(const f of ['faculty.js','world.js','character-profiles.js','player.js','lessons.js','sim.js'])require(path.join(dist,f));
const W=SchoolWorld;
const cook=W.npcs.find(n=>n.id==='canteen-worker'),counter=W.interactables.find(n=>n.id==='bufet');
assert(cook?.fictional&&cook.kind==='adult'&&counter.kind==='snack');
const cleaners=W.npcs.filter(n=>n.id.startsWith('cleaner-'));assert.equal(cleaners.length,2);
for(const n of [cook,...cleaners])assert(SchoolCharacterProfiles.get(n).adult);
const events=new Map(),eventTarget={addEventListener(k,f){(events.get(k)||events.set(k,[]).get(k)).push(f);},removeEventListener(){}};
const doc={...eventTarget,hidden:false,getElementById:()=>null,defaultView:{...eventTarget,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
const opened=[];const p=SchoolPlayer.create({...eventTarget,ownerDocument:doc},W,{canInput:()=>true,onInteract:item=>opened.push(item.id)});
const emit=(type,code)=>{for(const cb of events.get(type)||[])cb({code,repeat:false,preventDefault(){},target:{tagName:'CANVAS'}});};
p.update(0,true);let sameFloor=0,crossFloor=0;
function approach(target){
 const dest=p.getInteractionPosition(target),startFloor=p.getFloor();assert(dest);
 if(W.stair?.stacked&&startFloor!==dest.floor){
  // Authored walkable stairs replace the old instant cross-floor shortcut.
  // Verify rejection leaves the exact camera/save pose unchanged, then use
  // the real held guide and fixed-step movement through all adjacent charts.
  const saved=p.getPose(),camera={...p.camera};assert(!p.goToInteraction(target));assert.deepEqual(p.getPose(),saved);assert.deepEqual(p.camera,camera);
  assert(p.setNavigationTarget(target));emit('keydown','KeyG');const levels=[startFloor];let prev=W.physical(p.camera),arrived=false;
  try{for(let i=0;i<5500;i++){
   if(p.getNear()===target){arrived=true;break;}assert(p.getNavigationStatus().active,'Guide stopped before '+target.id);
   p.update(1/30,true);const floor=p.getFloor(),actual=W.physical(p.camera);
   assert(Math.hypot(actual.x-prev.x,actual.z-prev.z)<.10&&Math.abs(actual.y-prev.y)<.13,'Unexpected visible discontinuity');
   if(floor!==levels.at(-1))levels.push(floor);prev=actual;
  }}finally{emit('keyup','KeyG');}
  assert(arrived,'Guide did not reach '+target.id);assert.deepEqual(levels,[startFloor,2,dest.floor]);assert(!p.getNavigationStatus().active);crossFloor++;
 }else{assert(p.goToInteraction(target));sameFloor++;}
 assert.equal(p.getNear()?.id,target.id);
 assert.equal(p.interact()?.id,target.id);assert.equal(opened.at(-1),target.id,'Actual interaction callback not reached');p.setNavigationTarget(null);
}
for(const n of cleaners){
 const target=W.interactables.find(i=>i.npcId===n.id);assert(target?.dialogue?.[0]?.choices.length===2);
 const start=p.getInteractionPosition(target);
 for(let i=0;i<600;i++)p.update(1/60,true);
 const end=p.getInteractionPosition(target);assert(end.floor===n.floor);assert(Math.hypot(start.x-end.x,start.z-end.z)>.1,'cleaner must walk');
 approach(target);
}
approach(counter);
const data=new Map(),sim=SchoolSim.create({getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)});
sim.nextPeriod();assert.equal(sim.markActivity('snack').xpEarned,2);assert.equal(sim.markActivity('snack').xpEarned,0);assert.equal(sim.getDaySummary().breaksWithActivity,1);
const student=W.npcs.find(n=>n.id==='student-k'),station=W.interactables.find(n=>n.id==='student-k');
assert(student?.fictional&&student.kind==='student'&&station?.npcId===student.id);
const profile=SchoolCharacterProfiles.get(student);assert(!profile.adult&&profile.build>1.10);
approach(station);
const bolek=W.npcs.find(n=>n.id==='student-bolek'),bolekStation=W.interactables.find(n=>n.npcId==='student-bolek');
assert(bolek?.fictional&&bolek.name==='Bolek'&&bolek.kind==='student'&&bolekStation&&bolek.fictionalCash===true);
assert(p.npcs.find(n=>n.id==='student-bolek').fictionalCash===true);assert(p.npcs.filter(n=>n.id!=='student-bolek').every(n=>!n.fictionalCash));
const bolekStart=p.getInteractionPosition(bolekStation);
for(let i=0;i<420;i++)p.update(1/60,true);
const bolekEnd=p.getInteractionPosition(bolekStation);assert(Math.hypot(bolekEnd.x-bolekStart.x,bolekEnd.z-bolekStart.z)>.1,'Bolek follows his hallway route');
assert.deepEqual(new Set(bolekStation.dialogue[0].choices.map(c=>c.label)),new Set(['Opowiedz o swoim stylu','Co robicie na kole?','Do zobaczenia!','Uważaj na kieszeń!','Pogadajmy o finansach']));
approach(bolekStation);
assert(sameFloor>0,'Same-floor instant interaction shortcut must remain tested');if(W.stair?.stacked)assert(crossFloor>0,'Actual cross-floor walking must remain tested');
assert.deepEqual(opened,[...cleaners.map(n=>W.interactables.find(i=>i.npcId===n.id).id),counter.id,station.id,bolekStation.id]);
p.dispose();console.log('34 actors; cook, two walking cleaners, fictional student, interactions and meal credit verified', {sameFloor,crossFloor});
