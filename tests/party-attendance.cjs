/* Exercise the real world and player planner, not a dance preview or UI mock. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const DIST=path.resolve(process.argv[2]||path.join(__dirname,'../docs')),PLAYER=path.resolve(process.argv[3]||path.join(DIST,'player.js'));
global.window=global;for(const f of ['faculty.js','world.js'])require(path.join(DIST,f));require(PLAYER);
const W=SchoolWorld,gym=W.rooms.find(r=>r.id==='ruch');assert(gym);
const events=new Map(),event={addEventListener(k,f){(events.get(k)||events.set(k,[]).get(k)).push(f);},removeEventListener(){}};
const doc={...event,hidden:false,getElementById:()=>null,defaultView:{...event,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
const p=SchoolPlayer.create({...event,ownerDocument:doc},W,{canInput:()=>true});
p.update(0,true);
const map=a=>W.physical?W.physical(a):a;
const start=p.npcs.map(n=>({...n})),pose=p.getPose(),dt=1/30;
assert(p.setPartyActive(true)>0);
assert.deepEqual(p.npcs.map(n=>[n.x,n.y,n.z]),start.map(n=>[n.x,n.y,n.z]),'Must not teleport when party starts.');
const fixed=p.npcs.filter(n=>String(n.id).startsWith('apel-uczen-'));assert.equal(fixed.length,4);assert(fixed.every(n=>n.dancing));
const mobile=W.npcs.filter(n=>n.waypoints?.length&&n.kind!=='teacher'&&n.kind!=='adult'&&!/^(opiekun|nauczyciel)/i.test(n.role||''));
let last=p.npcs.map(map),at=-1,maxStep=0,minGap=Infinity;
const blocked=n=>W.colliders.some(c=>{const x=Math.max(0,Math.abs(n.x-c.x)-c.w/2),z=Math.max(0,Math.abs(n.z-c.z)-c.d/2);return x*x+z*z<.15*.15-1e-10;});
for(let i=0;i<180/dt;i++){
 p.update(dt,true);if(i%400===0)assert.equal(p.setPartyActive(true,[116,124,132][Math.floor(i/400)%3]),0,'Song changes must not restart journeys.');
 for(let j=0;j<p.npcs.length;j++){
  const n=p.npcs[j],a=map(n),b=last[j];maxStep=Math.max(maxStep,Math.hypot(a.x-b.x,a.z-b.z));assert(Math.hypot(a.x-b.x,a.z-b.z)<=1.21*dt+.001,'Position jump');assert(Math.abs(a.y-b.y)<.075,'Vertical jump');last[j]=a;
  if(n.dancing){assert.equal(n.floor,gym.floor);assert(Math.abs(n.x-gym.x)<gym.w/2&&Math.abs(n.z-gym.z)<gym.d/2);assert(!blocked(n));for(let k=0;k<j;k++){const m=p.npcs[k];if(!m.dancing)continue;minGap=Math.min(minGap,Math.hypot(n.x-m.x,n.z-m.z));}}
 }
 const all=mobile.every(n=>p.npcs.find(a=>a.id===n.id)?.dancing);if(all&&at<0)at=i*dt;if(at>=0&&i*dt-at>3)break;
}
const winners=mobile.filter(n=>p.npcs.find(a=>a.id===n.id)?.dancing);
console.log({assemblyDancing:fixed.length,eligibleMobile:mobile.length,mobileDancing:winners.length,danceReachedAt:at,maxStep:+maxStep.toFixed(4),minGap:+minGap.toFixed(3)});
assert(winners.length>=Math.min(5,mobile.length));for(const n of W.npcs.filter(n=>/^student-(k|bolek)$/.test(n.id)))assert(winners.includes(n),'Special student reaches party');
assert(minGap>.8,'Dance floor crowd separation');const bpmState=p.npcs.map(n=>[n.x,n.y,n.z]);assert.equal(p.setPartyActive(true,132),0);assert(p.npcs.filter(n=>n.dancing).every(n=>n.danceBpm===132));assert.deepEqual(p.npcs.map(n=>[n.x,n.y,n.z]),bpmState);
const preStop=p.npcs.map(n=>[n.x,n.y,n.z]);assert(p.setPartyActive(false)>0);assert(p.npcs.every(n=>!n.dancing));assert.deepEqual(p.npcs.map(n=>[n.x,n.y,n.z]),preStop);
assert.deepEqual(p.getPose(),pose);assert.equal(p.setPartyActive(false),0);
for(let i=0;i<15/dt;i++)p.update(dt,true);
assert(p.npcs.some((n,i)=>n.x!==preStop[i][0]||n.z!==preStop[i][2]));
p.dispose();console.log('PASS party slots, actual walking, stable dances, stop/restore roaming, no save effects.');
