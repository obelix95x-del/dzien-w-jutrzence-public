/* node tests/motion-performance.cjs [path/to/dist] [--bench]
   Deterministic gameplay probes; optional BENCH numbers measure CPU queries, not FPS. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const DIST=path.resolve(process.argv.slice(2).find(a=>!a.startsWith('--'))||path.join(__dirname,'../docs'));
global.window=global;for(const f of ['faculty.js','world.js','player.js'])require(path.join(DIST,f));
function start(world){
 const listeners=new Map(),event={addEventListener(k,f){(listeners.get(k)||listeners.set(k,[]).get(k)).push(f);},removeEventListener(){}};
 const doc={...event,hidden:false,getElementById:()=>null,defaultView:{...event,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
 const p=SchoolPlayer.create({...event,ownerDocument:doc},world,{canInput:()=>true});
 p.update(0,true);
 return {p,emit:(type,code)=>{for(const f of listeners.get(type)||[])f({code,repeat:false,preventDefault(){},target:{tagName:'CANVAS'}});}};
}
// Synthetic interaction seam, exact ties (both source orders), walking teacher and obstruction.
for(const mobileFirst of [true,false]){
 const f={id:'board',kind:'lesson',x:3.85,z:0,radius:1.55};
 const m={id:'tutor',kind:'teacher',x:3.85,z:0,radius:1.55};
 const w={npcs:[{...m,waypoints:[{x:5,z:0}]}],interactables:mobileFirst?[m,f]:[f,m],
   colliders:[{x:0,z:0,w:.2,d:4}],spawn:{x:4.15,z:0,yaw:0}};
 const {p}=start(w);assert.equal(p.getNear(),mobileFirst?m:f);
 assert(p.setRoom(5.48,0,0));assert.equal(p.getNear(),null);
 p.npcs[0].x=5.1;assert.equal(p.getNear(),m); // Query must see the current mobile position.
 p.npcs[0].x=-.4;assert(p.setRoom(.4,0,0));assert.equal(p.getNear(),null);
 p.npcs[0].x=1.2;assert.equal(p.getNear(),m);p.dispose();
}
// Same distance, with an unobstructed lane, at 10/15/30/60/120 updates a second.
const speeds=[];for(const fps of [10,15,30,60,120]){
 const {p,emit}=start({npcs:[],colliders:[],seats:[],spawn:{x:0,z:0},interactables:[]});emit('keydown','KeyW');
 for(let i=0;i<fps*2;i++)p.update(1/fps,true);
 speeds.push(p.getPose().z);assert(p.getPose().z>6.5);p.dispose();
}
assert(Math.max(...speeds)-Math.min(...speeds)<1e-8);
// Full-game interaction sweep with no mutation of the real school or of any saved state.
const {p}=start(SchoolWorld);const poses=[];
for(const i of SchoolWorld.interactables){let pos=p.getInteractionPosition(i);if(pos)for(const d of [0,.67,1.34])poses.push([pos.x+d,pos.z]);}
for(const s of SchoolWorld.seats)poses.push([s.x+.72,s.z]);
const hits=[];for(const [x,z] of poses)if(p.setRoom(x,z,0))hits.push(p.getNear()?.id||'');
const crc=require('node:crypto').createHash('sha256').update(JSON.stringify(hits)).digest('hex').slice(0,16);
console.log(JSON.stringify({queries:hits.length,promptDigest:crc,walkAt10and120:speeds.map(v=>+v.toFixed(5))}));
if(process.argv.includes('--bench')){
 const places=poses.slice(0,100), samples=[],ct=55,reps=10,batch=()=>{
  for(const [x,z] of places){p.setRoom(x,z,0);for(let n=0;n<ct;n++)p.getNear();}
 };
 batch();for(let i=0;i<reps;i++){const t=performance.now();batch();samples.push(performance.now()-t);}
 samples.sort((a,b)=>a-b);
 console.log(JSON.stringify({bench:'near+seat',queriesPerRun:places.length*ct,reps,medianMs:+((samples[4]+samples[5])/2).toFixed(2)}));
 const cold=[];for(let i=0;i<10;i++){const {p}=start(SchoolWorld);const t=performance.now();assert(p.getRoute(SchoolWorld.interactables.find(x=>x.kind==='lesson')));cold.push(performance.now()-t);p.dispose();}cold.sort((a,b)=>a-b);
 console.log(JSON.stringify({firstRouteMedianMs:+((cold[4]+cold[5])/2).toFixed(2)}));
}
