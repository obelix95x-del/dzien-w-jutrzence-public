/* Preplaced synthetic audience + actual SchoolPlayer routes for every existing game character. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const DIST=path.resolve(process.argv[2]||path.join(__dirname,'../docs'));
const PLAYER=path.resolve(process.argv[3]||path.join(DIST,'player.js'));
const AUD=path.resolve(process.argv[4]||path.join(DIST,'concert-audience.js'));
global.window=global;for(const f of ['faculty.js','world.js','concert-hall.js','newyear-concert.js'])require(path.join(DIST,f));
const W=SchoolWorld,H=W.concertHall;assert(H);
const existing=W.npcs.filter(n=>!n.stageOnly&&n.id!=='chess-coach');assert.equal(existing.length,34);assert(W.npcs.find(n=>n.id==='chess-coach').ambientDisabled);
const moduleApi=require(AUD);assert.equal(moduleApi.COUNT,12);assert.equal(moduleApi.install(W).length,12);
require(PLAYER);
const e={addEventListener(){},removeEventListener(){}},doc={...e,hidden:false,getElementById:()=>null,defaultView:{...e,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
const p=SchoolPlayer.create({...e,ownerDocument:doc},W,{canInput:()=>true}),crowd=p.npcs.filter(n=>n.concertAudience),controller=moduleApi.create(p.npcs);
assert.equal(crowd.length,12);assert.equal(controller.count,12);
const blocked=n=>W.colliders.some(c=>{const x=Math.max(0,Math.abs(n.x-c.x)-c.w/2),z=Math.max(0,Math.abs(n.z-c.z)-c.d/2);return x*x+z*z<.15*.15-1e-10;});
const crowdPos=crowd.map(n=>[n.x,n.y,n.z]);for(const n of crowd){assert(n.ambientDisabled&&!n.stageOnly&&!n.dancing&&!blocked(n));assert(H.dance.minX<=n.x&&H.dance.maxX>=n.x&&H.dance.minZ<=n.z&&H.dance.maxZ>=n.z);assert(/^Fikcyjny widz /i.test(n.name));}
assert.equal(W.interactables.filter(q=>q.id.startsWith('concert-audience')).length,0);
controller.update({playing:true,tempo:142});assert(crowd.every(n=>n.dancing&&n.danceBpm===142));controller.update({playing:true,tempo:142,speech:true});assert(crowd.every(n=>!n.dancing));
const before=p.npcs.map(n=>[n.x,n.y,n.z]);p.setPartyDancing(false);assert.equal(p.setPartyActive(true,142),existing.length);assert.deepEqual(before,p.npcs.map(n=>[n.x,n.y,n.z]));
const dt=1/30,map=n=>W.physical?W.physical(n):n;let last=p.npcs.map(map),ready=0,allAt=-1,lowest=Infinity,max=0;
assert(p.setRoom(0,73.4,0));const pose=p.getPose();
for(let i=0;i<420/dt;i++){
 p.update(dt,true);
 for(let j=0;j<p.npcs.length;j++){const n=p.npcs[j],a=map(n),b=last[j],step=Math.hypot(a.x-b.x,a.z-b.z);max=Math.max(max,step);assert(step<.043,'Teleport');assert(Math.abs(a.y-b.y)<.076,'Height jump');last[j]=a;if(n.partyPresent){assert(n.floor===0&&n.z>55);assert(!blocked(n));for(let k=0;k<j;k++){const m=p.npcs[k];if(m.partyPresent||m.concertAudience)lowest=Math.min(lowest,Math.hypot(n.x-m.x,n.z-m.z));}}
 }
 ready=existing.filter(n=>p.npcs.find(a=>a.id===n.id)?.partyPresent).length;
 if(ready===existing.length){allAt=i*dt;break;}
}
const specials=p.npcs.filter(a=>/^student-(k|bolek)$/.test(a.id));console.log({preplaced:crowd.length,schoolReady:ready,schoolTotal:existing.length,allAt,maxStep:+max.toFixed(4),minGap:+lowest.toFixed(3),specials:specials.map(a=>[a.id,a.partyPresent])});
if(ready!==existing.length)console.log('en route',p.npcs.filter(n=>existing.some(a=>a.id===n.id)&&!n.partyPresent).map(n=>({id:n.id,partyRole:n.partyRole,x:n.x,z:n.z,floor:n.floor,moving:n.moving})));
assert(ready===existing.length,'Whole school should reach hall by seven simulated minutes');assert(specials.every(a=>a.partyPresent));assert(!p.npcs.some(n=>n.partyPresent&&n.dancing),'Paused music participants wait in place');
assert.deepEqual(crowd.map(n=>[n.x,n.y,n.z]),crowdPos);
p.setPartyDancing(true);assert(p.npcs.filter(n=>n.partyRole==='dance'&&n.partyPresent).every(n=>n.dancing));assert(p.npcs.filter(n=>n.partyRole==='watch'&&n.partyPresent).every(n=>!n.dancing));assert.equal(p.setPartyActive(true,132),0);
p.setPartyDancing(false);assert(p.npcs.every(n=>!n.partyPresent||!n.dancing));
const atStop=p.npcs.map(n=>[n.x,n.y,n.z]);assert.equal(p.setPartyActive(false),existing.length);assert.deepEqual(p.npcs.map(n=>[n.x,n.y,n.z]),atStop);assert.deepEqual(p.getPose(),pose);
const fixed=existing.filter(n=>!n.waypoints?.length);let homeCount=0,returnAt=-1;
for(let i=0;i<420/dt;i++){
 p.update(dt,true);
 if(i%30!==0)continue;
 homeCount=fixed.filter(src=>{const a=p.npcs.find(n=>n.id===src.id);return Math.hypot(a.x-src.x,a.z-src.z)<.025&&a.floor===src.floor;}).length;
 if(homeCount===fixed.length){returnAt=i*dt;break;}
}
console.log({fixedHome:homeCount,fixedTotal:fixed.length,returnAt});
assert.equal(homeCount,fixed.length,'Original fixed characters return to their original place by walking');
const fixedStation=W.interactables.find(q=>q.id.startsWith('rozmowa-'));if(fixedStation){const n=p.npcs.find(a=>a.id===fixedStation.id),pos=p.getInteractionPosition(fixedStation);assert(Math.hypot(n.x-pos.x,n.z-pos.z)<1e-8);}
p.dispose();
console.log('PASS instant fictional audience, all school routes, pause/resume dance, no teleport, unchanged player pose.');
