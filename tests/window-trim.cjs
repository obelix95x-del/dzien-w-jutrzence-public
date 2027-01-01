'use strict';
// Pure decoration regression: no accounts, real staff, layout changes, or gameplay geometry.
const A=require('node:assert/strict'),path=require('node:path');global.window=global;
require(path.resolve(process.env.SCHOOL_DIST||path.join(__dirname,'../docs'),'world.js'));const world=SchoolWorld;
const part=k=>world.boxes.filter(q=>q.fixtureFinish===k),near=(a,b,t=.003)=>Math.abs(a-b)<=t;
function overlap(a,b,e=0){return a.floor===b.floor&&['x','y','z'].every(k=>{const dim={x:'w',y:'h',z:'d'}[k];return Math.abs(a[k]-b[k])<=(a[dim]+b[dim])/2+e;});}
const cases=part('window-blind-casing'),lips=part('window-blind-lip'),boards=part('upper-teaching-board'),windows=world.boxes.filter(q=>q.kind==='window');
A.equal(cases.length,4);A.equal(lips.length,4);
A(!world.boxes.some(q=>q.floor===1&&q.color==='#cdbb95'&&near(q.w,.12)&&near(q.h,1.35)&&near(q.d,.20)),'old protruding panels removed');
for(const q of [...cases,...lips]){A.equal(q.floor,1);A(!boards.some(b=>overlap(q,b,.01)),'trim clear of board');A(!windows.some(b=>overlap(q,b,.003)),'glass and frame unobstructed');const frames=windows.filter(w=>w.floor===1&&near(q.z,w.z)&&near(w.h,1.59)&&Math.abs(q.x-w.x)<.30);A.equal(frames.length,1,'aligned above matching fictional window');A(q.y-q.h/2>frames[0].y+frames[0].h/2,'entire trim above frame');}
for(const q of cases){const lip=lips.find(l=>near(q.z,l.z)&&Math.abs(q.x-l.x)<.10);A(lip&&overlap(q,lip,.002),'lip connects to housing');A(world.boxes.some(w=>w.kind==='wall'&&overlap(q,w,.004)),'housing flush to existing plaster');}
for(const list of ['colliders','interactables','seats','rooms','npcs','signs'])A(world[list].every(q=>!q.fixtureFinish));
if(process.env.SCHOOL_TRIM_BASELINE){delete global.SchoolWorld;require(path.join(process.env.SCHOOL_TRIM_BASELINE,'world.js'));const old=SchoolWorld;for(const k of ['colliders','interactables','seats','rooms','npcs','signs','floorZones','stair','spawn'])A.deepEqual(world[k],old[k],k+' unchanged');A.equal(world.boxes.length,old.boxes.length,'same static geometry budget');const stripOld=old.boxes.filter(q=>!(q.floor===1&&q.color==='#cdbb95'&&near(q.w,.12)&&near(q.h,1.35)&&near(q.d,.20)));const stripNew=world.boxes.filter(q=>q.fixtureFinish!=='window-blind-casing'&&q.fixtureFinish!=='window-blind-lip');A.deepEqual(stripNew,stripOld,'only the eight decorative trim boxes changed');}
console.log('PASS: four compact blind housings and lips above clear window frames, away from teaching boards; no geometry budget, functional or architectural changes.');
