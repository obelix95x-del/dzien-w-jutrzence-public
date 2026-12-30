/* Rail-edge walkability: independent swept oracle and original real-browser
 * guide→manual handoff ordering, exercised in pure fixed-step controller. */
'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');global.window=global;for(const f of ['faculty','world','navigation-geometry'])require('../dist/'+f+'.js');
const W=SchoolWorld,st=W.stair,Geometry=SchoolNavigationGeometry,G=Geometry.create(W),R=.27,shifts=[0,st.upperX-st.lowerX,st.stairX-st.lowerX];
// Observe each actual fixed-step capsule slide (not merely an outer-frame
// chord, which can falsely cut a corner after an axis slide/seam transition).
let onSlide=null;global.SchoolNavigationGeometry=Object.freeze({...Geometry,create(world){const g=Geometry.create(world),observer=onSlide;return Object.freeze({...g,slide(x,z,dx,dz){const result=g.slide(x,z,dx,dz);if(observer)observer({x,z,dx,dz},result);return result;}});}});require('../dist/player.js');
const boxes=W.colliders.map(b=>({l:b.x-b.w*.5,r:b.x+b.w*.5,n:b.z-b.d*.5,f:b.z+b.d*.5}));
function segmentDistanceSquared(x,z,tx,tz,b){const dx=tx-x,dz=tz-z,times=[0,1];for(const [a,d,edge] of [[x,dx,b.l],[x,dx,b.r],[z,dz,b.n],[z,dz,b.f]])if(d){const t=(edge-a)/d;if(t>0&&t<1)times.push(t);}times.sort((a,b)=>a-b);
 function d2(t){const a=x+t*dx,c=z+t*dz,ux=Math.max(0,b.l-a,a-b.r),uz=Math.max(0,b.n-c,c-b.f);return ux*ux+uz*uz;}
 let best=Infinity;for(let i=1;i<times.length;i++){const lo=times[i-1],hi=times[i],mid=(lo+hi)/2,px=x+mid*dx,pz=z+mid*dz,ax=px<b.l?x-b.l:px>b.r?x-b.r:0,az=pz<b.n?z-b.n:pz>b.f?z-b.f:0,bx=px<b.l||px>b.r?dx:0,bz=pz<b.n||pz>b.f?dz:0,den=bx*bx+bz*bz,t=den?Math.max(lo,Math.min(hi,-(ax*bx+az*bz)/den)):lo;best=Math.min(best,d2(lo),d2(hi),d2(t));}return best;}
function safeSweep(x,z,tx,tz){const l=Math.min(x,tx)-R,r=Math.max(x,tx)+R,n=Math.min(z,tz)-R,f=Math.max(z,tz)+R;for(const b of boxes){if(b.r<l||b.l>r||b.f<n||b.n>f)continue;if(segmentDistanceSquared(x,z,tx,tz,b)<R*R-2e-8)return false;}return true;}
function sweep(x,z,tx,tz){assert(safeSweep(x,z,tx,tz),'independent swept capsule clip');}
function zone(x,z){return W.floorZones.find(q=>x>=q.minX-1e-8&&x<=q.maxX+1e-8&&z>=q.minZ-1e-8&&z<=q.maxZ+1e-8)?.id;}
function split(a,b,seam,px){const from=zone(a.x,a.z),to=zone(b.x,b.z),left=px+shifts[from],right=px+shifts[to];return safeSweep(a.x,a.z,left,seam)&&safeSweep(right,seam,b.x,b.z);}
function observeSlide(start,end){const {x,z,dx,dz}=start;assert(Math.hypot(dx,dz)<.065+1e-8,'single fixed-step slide required');const a={x,z},b={x:end.x,z:end.z},from=zone(a.x,a.z),to=zone(b.x,b.z);
 if(from===to){const axis=zone(b.x,a.z)===from&&safeSweep(a.x,a.z,b.x,a.z)&&safeSweep(b.x,a.z,b.x,b.z);assert(safeSweep(a.x,a.z,b.x,b.z)||axis,'independent direct or x-then-z capsule clip');return null;}
 assert(Math.abs([0,2,1].indexOf(from)-[0,2,1].indexOf(to))===1);const seam=from===0||to===0?st.entryZ:st.exitZ;const ax=a.x-shifts[from],bx=b.x-shifts[to],t=(seam-a.z)/(b.z-a.z);assert(t>=-1e-8&&t<=1+1e-8);const directX=ax+(bx-ax)*t,axisX=bx,mid={x:axisX+shifts[from],z:a.z},aperture=px=>Math.abs(px-st.lowerX)<=st.width*.5-R+1e-7;
 if(aperture(directX)&&split(a,b,seam,directX))return {from,to,x:directX,z:seam};
 assert(aperture(axisX)&&zone(mid.x,mid.z)===from&&safeSweep(a.x,a.z,mid.x,mid.z)&&split(mid,b,seam,axisX),'independent split sweep clip');return {from,to,x:axisX,z:seam};
}
function snap(p){return {...p.camera,floor:p.getFloor()};}
function observeFrame(a,b,dt){const aa=W.physical(a),bb=W.physical(b),xz=Math.hypot(bb.x-aa.x,bb.z-aa.z),y=Math.abs(b.y-a.y);assert(xz<=3.45*(Math.min(.10,dt)+1/120)+.02&&y<=.68*xz+.20,'physical movement discontinuity');if(a.floor!==b.floor)assert(Math.abs([0,2,1].indexOf(a.floor)-[0,2,1].indexOf(b.floor))===1);}
function rig(){const events=new Map(),e={addEventListener(k,f){(events.get(k)||events.set(k,[]).get(k)).push(f);},removeEventListener(){}};let time=0;const doc={...e,defaultView:{...e,navigator:{getGamepads:()=>[]},performance:{now:()=>time}},getElementById:()=>null},crossings=[];onSlide=(a,b)=>{const q=observeSlide(a,b);if(q)crossings.push(q);};const p=SchoolPlayer.create({...e,ownerDocument:doc},W,{reducedMotion:true,prewarmNavigation:false});onSlide=null;p.setActive(true);return {p,crossings,tick(dt){const before=snap(p);time+=dt*1000;p.update(dt,true);observeFrame(before,snap(p),dt);},key(t,code){for(const f of events.get(t)||[])f({code,repeat:false,target:{tagName:'CANVAS'},preventDefault(){}});}};}
const staff=W.interactables.find(q=>q.id==='pokoj-nauczycielski'),math=W.interactables.find(q=>q.id==='math');
function original(dt,mirror=false){let r=rig(),p=r.p;
 function until(pred,max=160){for(let n=0;n<Math.ceil(max/dt);n++){if(pred())return n*dt;r.tick(dt);}return null;}
 function guide(target,floor,dir){p.setNavigationTarget(target);r.key('keydown','KeyG');const time=until(()=>{const q=p.getRoute(target);return p.getFloor()===floor&&p.getNavigationStatus().active&&q?.stairStage==='crossing'&&Math.cos(p.camera.yaw)*dir>.95;});assert.notEqual(time,null,'guide seam approach');r.key('keyup','KeyG');return p.camera.yaw;}
 function holdW(pred,max=25){r.key('keydown','KeyW');const time=until(pred,max);r.key('keyup','KeyW');assert.notEqual(time,null,'Manual W stuck at chart seam');for(let i=0;i<20;i++)r.tick(dt);return time;}
 try{guide(staff,0,1);holdW(()=>p.getFloor()===2&&p.camera.z>(st.startZ+st.endZ)/2);const saved=p.getPose();assert.deepEqual(r.crossings.map(q=>[q.from,q.to]),[[0,2]]);p.dispose();r=rig();p=r.p;assert.deepEqual(p.restorePose(saved).pose,saved);
 holdW(()=>p.getFloor()===1&&p.camera.z>st.exitZ+.6);assert.deepEqual(r.crossings.map(q=>[q.from,q.to]),[[2,1]]);
 // The negative-direction variant uses genuine turn-key input before guiding,
 // not an artificial pose/yaw injection after the ascent.
 if(mirror){r.key('keydown','ArrowLeft');for(let i=0;i<Math.ceil(.23/dt);i++)r.tick(dt);r.key('keyup','ArrowLeft');for(let i=0;i<Math.ceil(.20/dt);i++)r.tick(dt);}
 const yaw=guide(math,1,-1);assert(mirror?yaw<0:yaw>0);const downTime=holdW(()=>p.getFloor()===0&&p.camera.z<st.entryZ-.5,20);assert.deepEqual(r.crossings.map(q=>[q.from,q.to]),[[2,1],[1,2],[2,0]]);return {dt,mirror,yaw,downTime,seamX:r.crossings.at(-1).x};
 }finally{p.dispose();}
}
test('original full guide/manual/reload/reverse handoff succeeds at both yaw signs and all frame partitions',()=>{
 const evidence=[];for(const dt of [1/30,1/60,.1])for(const mirror of [false,true])evidence.push(original(dt,mirror));
 const edge=evidence.filter(q=>Math.abs(q.seamX-st.lowerX)>st.width*.5-R-.10);assert(edge.some(q=>q.seamX>st.lowerX)&&edge.some(q=>q.seamX<st.lowerX),'exercise both old false-negative aperture margins');console.log(JSON.stringify({manualHandoffs:evidence}));
});
test('manual rail-hugging drift crosses each ascent/descent rail edge without collision or chart teleport',()=>{
 for(const dir of [-1,1])for(const side of [-1,1]){const r=rig(),p=r.p;try{const x=st.stairX+side*1.08,z=(st.entryZ+st.exitZ)/2,yaw=side*(dir===1?.18:Math.PI-.18);assert(p.setRoom(x,z,yaw));assert.equal(p.camera.x,x);r.key('keydown','KeyW');for(let i=0;i<600&&p.getFloor()===2;i++)r.tick(1/60);r.key('keyup','KeyW');assert.equal(p.getFloor(),dir===1?1:0);assert.equal(r.crossings.length,1);assert(Math.abs(r.crossings[0].x-st.lowerX)>st.width*.5-R-.10);assert(Math.abs(r.crossings[0].x-st.lowerX)<=1.090001,'rail swept clearance');}finally{p.dispose();}}
});
test('radius aperture plus exact split sweeps still reject real rail collisions, out-of-width and invalid staircase',()=>{
 const legs=[[0,2,st.lowerX,st.entryZ,1],[2,1,st.stairX,st.exitZ,1],[1,2,st.upperX,st.exitZ,-1],[2,0,st.stairX,st.entryZ,-1]];
 for(const [from,to,center,seam,dir] of legs)for(const side of [-1,1]){
  const x=center+side*1.085,z=seam-dir*.02,tz=seam+dir*.02,c=G.crossStair(x,z,x,tz);assert(c,`${from}→${to} lawful rail margin`);assert.equal(c.next,to);sweep(x,z,x,seam);sweep(c.x,seam,c.x,tz);
  for(const off of [1.10,st.width*.5-R+.001]){const bad=center+side*off;assert.equal(G.crossStair(bad,z,bad,tz),null);}
 }
 const malformed=SchoolNavigationGeometry.create({...W,stair:{...st,width:.4}});assert.equal(malformed.stair,null);assert.equal(malformed.crossStair(st.lowerX,st.entryZ-.02,st.lowerX,st.entryZ+.02),null);
 // Side entry far from either seam remains impossible; the real rail protects
 // the flight chart from lateral escape despite overlapping rendering.
 const z=(st.entryZ+st.exitZ)/2,m=G.slide(st.stairX+1.08,z,.30,0);assert.equal(G.zoneAt(m.x,m.z).id,2);assert(m.x<=st.stairX+1.090001);
});
