const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;const dist=path.resolve(__dirname,'../docs');
for(const f of ['faculty.js','world.js','character-profiles.js','player.js','lessons.js','sim.js'])require(path.join(dist,f));
const W=SchoolWorld;
const cook=W.npcs.find(n=>n.id==='canteen-worker'),counter=W.interactables.find(n=>n.id==='bufet');
assert(cook?.fictional&&cook.kind==='adult'&&counter.kind==='snack');assert.equal(cook.name,'Pan Marek');assert.equal(cook.staffName,'Pan Marek');assert.equal(counter.label,'Stołówka — Pan Marek');
const cleaners=W.npcs.filter(n=>n.id.startsWith('cleaner-'));assert.equal(cleaners.length,2);
for(const n of [cook,...cleaners])assert(SchoolCharacterProfiles.get(n).adult);
const eventTarget={addEventListener(){},removeEventListener(){}};
const doc={...eventTarget,hidden:false,getElementById:()=>null,defaultView:{...eventTarget,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
const p=SchoolPlayer.create({...eventTarget,ownerDocument:doc},W,{canInput:()=>true});
p.update(0,true);
for(const n of cleaners){
 const target=W.interactables.find(i=>i.npcId===n.id);assert(target?.dialogue?.[0]?.choices.length===2);
 const start=p.getInteractionPosition(target);
 for(let i=0;i<600;i++)p.update(1/60,true);
 const end=p.getInteractionPosition(target);assert(end.floor===n.floor);assert(Math.hypot(start.x-end.x,start.z-end.z)>.1,'cleaner must walk');
 assert(p.goToInteraction(target));assert.equal(p.getNear().id,target.id);
}
assert(p.goToInteraction(counter));assert.equal(p.getNear().id,counter.id);assert.equal(p.getNear().label,'Stołówka — Pan Marek');
const data=new Map(),sim=SchoolSim.create({getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)});
sim.nextPeriod();assert.equal(sim.markActivity('snack').xpEarned,2);assert.equal(sim.markActivity('snack').xpEarned,0);assert.equal(sim.getDaySummary().breaksWithActivity,1);
const student=W.npcs.find(n=>n.id==='student-k'),station=W.interactables.find(n=>n.id==='student-k');
assert(student?.fictional&&student.kind==='student'&&station?.npcId===student.id);assert.equal(student.name,'Kacper Kozłowski');assert.equal(station.label,'Porozmawiaj: Kacper Kozłowski');const bolek=W.npcs.find(n=>n.id==='student-bolek');assert(bolek?.fictional);assert.equal(bolek.name,'Bolek');
const profile=SchoolCharacterProfiles.get(student);assert(!profile.adult&&profile.build>1.10);
assert(p.goToInteraction(station));assert.equal(p.getNear().id,student.id);
p.dispose();console.log('Actors; cook, two walking cleaners, fictional student, interactions and meal credit verified');
