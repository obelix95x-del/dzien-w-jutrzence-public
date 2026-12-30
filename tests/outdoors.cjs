const assert=require("node:assert/strict"),path=require("node:path");
global.window=global;const dist=path.resolve(__dirname,"../dist");
for(const n of ["faculty.js","world.js","player.js"])require(path.join(dist,n));
const W=SchoolWorld,floor=W.floorZones[0],margin=.28;
const blocked=(x,z)=>W.colliders.some(b=>Math.hypot(Math.max(0,Math.abs(x-b.x)-b.w/2),Math.max(0,Math.abs(z-b.z)-b.d/2))<margin);
const loop=[[-16.8,-2.5],[-16.8,44.1],[16.8,44.1],[16.8,-2.5],[-16.8,-2.5]];
let samples=0;for(let i=1;i<loop.length;i++){const [x0,z0]=loop[i-1],[x1,z1]=loop[i],steps=Math.ceil(Math.hypot(x1-x0,z1-z0)/.1);for(let n=0;n<=steps;n++){const q=n/steps,x=x0+(x1-x0)*q,z=z0+(z1-z0)*q;assert(x>floor.minX&&x<floor.maxX&&z>floor.minZ&&z<floor.maxZ);assert(!blocked(x,z),'Blocked walk loop '+x+','+z);samples++;}}
assert(W.interactables.some(x=>x.id==="ogrod-odpoczynek"&&x.kind==="rest"));assert(W.boxes.filter(b=>b.playArt===true&&(b.rotX||b.rotZ)).length>=12);
const listeners=new Map();const eventTarget={addEventListener(k,f){(listeners.get(k)||listeners.set(k,[]).get(k)).push(f);},removeEventListener(){}};
const doc={...eventTarget,hidden:false,getElementById:()=>null,defaultView:{...eventTarget,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
const p=SchoolPlayer.create({...eventTarget,ownerDocument:doc},W,{canInput:()=>true});
p.update(0,true);assert(p.setRoom(-16.8,20,0));const initial={...p.camera};assert(p.startJump());assert(!p.startJump());let maxY=0;for(let i=0;i<60;i++){p.update(1/60,true);maxY=Math.max(maxY,p.camera.y);}
assert(maxY-initial.y>.79&&maxY-initial.y<.81);assert(Math.abs(p.camera.y-initial.y)<1e-8);assert.equal(p.camera.x,initial.x);assert.equal(p.camera.z,initial.z);
assert(p.startJump());p.update(.1,true);p.update(.1,false);assert.equal(p.camera.y,initial.y);assert(!p.startJump());
p.update(0,true);const key={code:"Space",repeat:false,preventDefault(){},target:{tagName:"CANVAS"}};for(const f of listeners.get("keydown")||[])f(key);p.update(.1,true);assert(p.camera.y>initial.y);p.clearInput();assert.equal(p.camera.y,initial.y);
p.setReducedMotion(true);assert(p.startJump());let reducedMax=0;for(let i=0;i<60;i++){p.update(1/60,true);reducedMax=Math.max(reducedMax,p.camera.y-initial.y);}assert(reducedMax>.11&&reducedMax<.13);assert(Math.abs(p.camera.y-initial.y)<1e-8);p.dispose();console.log({perimeterSamples:samples,jumpHeight:maxY-initial.y,keyboard:true,pauseReset:true,decorationOnly:true});
