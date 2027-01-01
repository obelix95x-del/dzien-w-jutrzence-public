/* Deterministic full timeline, real Canvas raster and player aim. No external
 * assets, no real-world locations or identity data; no music/tool playback. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{performance}=require('node:perf_hooks'),fs=require('node:fs');
const D=path.resolve(process.argv[2]||path.join(__dirname,'../docs'));
global.window=global;for(const f of ['faculty.js','world.js','concert-hall.js','concert-audience.js','concert-sky.js','renderer.js','player.js'])require(path.join(D,f));
const W=SchoolWorld,S=SchoolConcertSky,R=SchoolRenderer;assert.equal(S.DURATION,42);assert(W.concertHall?.roofOpening);
const sky=S.create(W),center=W.concertHall.roofOpening,cam={x:3.8,y:1.65,z:66.976,yaw:Math.atan2(-3.8,(center.minZ+center.maxZ)*.5+2.7-66.976),pitch:1.08,floor:0};
assert.equal(sky.frame(cam,0,0,false),null);assert(!sky.setActive(42));assert(!sky.setActive(-1));assert(!sky.setActive(NaN));
const peaks=[],rawTimings=[];for(let q=0;q<3;q++){
 let max=0,distinct=new Set(),measured=0;const start=performance.now();
 for(let t=0;t<42;t+=.08){sky.setActive(t);const f=sky.frame(cam,t,q,false);assert(f&&f.mesh.length===f.triangles.length*3*7);assert(f.mesh.every(Number.isFinite));assert(f.triangles.length<=[224,420,780][q]);max=Math.max(max,f.triangles.length);if(f.shapes)distinct.add(f.act);for(const tri of f.triangles){assert(tri.points.every(([x,y,z,a])=>[x,y,z,a].every(Number.isFinite)&&Math.abs(x)<=12&&y>=8.6&&y<24&&z>=59.9&&z<=78.1&&a>=0&&a<=.72));}measured++;}
 assert.equal(distinct.size,4);peaks.push(max);rawTimings.push((performance.now()-start)/measured);
 sky.setActive(3);const still=sky.frame(cam,3,q,true);sky.setActive(39);assert.deepEqual(sky.frame(cam,39,q,true),still);assert.equal(sky.frame({...cam,z:-50},39,q,true),null);
}
const actor={id:'virtual-audience',kind:'student',celebrating:true,walkBlend:0};const pose=(t,leader=false,reduced=false,walking=0)=>R.inspectDancePose({...actor,celebrateAge:t,celebrateLeader:leader,walkBlend:walking},0,reduced,walking);let maxBob=0,minBob=0;
for(let i=0;i<420;i++){const t=i/10,p=pose(t,i%2===0);assert(p.angles.length===4&&p.angles.flat().every(Number.isFinite));assert(p.angles.flat().every(n=>Math.abs(n)<=1.95));assert(p.hop<=.24&&p.hop>=0);assert(p.bob>=-.181&&p.bob<=.365);if(t>=10.8)assert.equal(p.hop,0);maxBob=Math.max(maxBob,p.bob);minBob=Math.min(minBob,p.bob);}
assert.equal(pose(15).style,6);assert.equal(pose(15,true).style,7);assert.notDeepEqual(pose(15).angles,pose(25).angles);assert.notDeepEqual(pose(25).angles,pose(36).angles);assert(pose(42).angles.flat().every(a=>Math.abs(a)<1e-8));assert.equal(pose(36,false,true).style,0);assert.equal(pose(36,false,false,.8).style,0);
// Actual player orientation: explicit opt-in only, translate 0 m, preserve floor.
const fakeListeners={addEventListener(){},removeEventListener(){}},doc={...fakeListeners,hidden:false,getElementById:()=>null,defaultView:{...fakeListeners,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
let allowed=true;const p=SchoolPlayer.create({...fakeListeners,ownerDocument:doc},W,{canInput:()=>allowed});assert(p.setRoom(cam.x,cam.z,0));p.update(0,true);const before=p.getPose(),floor=p.getFloor();assert(!p.aimAt(NaN,1,1));assert(p.aimAt(0,15.7,71.7));for(let i=0;i<30;i++)p.update(1/60,true);const after=p.getPose();assert(after.pitch>.65);assert.equal(after.x,before.x);assert.equal(after.z,before.z);assert.equal(p.getFloor(),floor);p.setReducedMotion(true);assert(p.aimAt(0,3.8,79.2));assert(p.camera.pitch<.3);allowed=false;assert(!p.aimAt(0,1,0));assert.equal(p.camera.x,before.x);assert.equal(p.camera.z,before.z);p.dispose();
// Make actually rendered pixel evidence at the same camera. Software raster
// uses the real renderer and exact public fictional hall; not a mock picture.
let frame,width,height;const ctx={createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),putImageData(im){width=im.width;height=im.height;frame=new Uint8ClampedArray(im.data);},drawImage(){},fillText(){}};
const canvas={width:740,height:480,clientWidth:740,clientHeight:480,getContext:k=>k==='2d'?ctx:null,addEventListener(){},removeEventListener(){}};
const renderer=R.create(canvas,W);renderer.setAdaptiveResolution?.(false);renderer.setDaylight?.(630);
const pixelChange=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>20)n++;return n;};
const shots=process.env.FINALE_SHOTS;
function save(name){if(!shots)return;const {PNG}=require('pngjs');const png=new PNG({width,height});png.data=Buffer.from(frame);fs.writeFileSync(path.join(shots,name+'.png'),PNG.sync.write(png));}
const raster=[];for(const quality of ['eco','balanced','high']){
 renderer.setQuality(quality);renderer.setReducedMotion(false);renderer.setConcertSkyActive(false);renderer.render(cam,[],0);const off=frame;assert.equal(renderer.getRenderStats().concertSkyTriangles,0);if(quality==='balanced')save('raster-day');
 let prev=off;const changes=[];for(const t of [6,16,27,36]){renderer.setConcertSkyActive(t);renderer.render(cam,[],t);const d=pixelChange(prev,frame);assert(d>150,quality+' phase '+t+' visibly distinct');assert(renderer.getRenderStats().concertSkyTriangles>0);changes.push(d);prev=frame;if(quality==='balanced')save('raster-'+t);}
 // Reduced scene identical at two widely different times (actual same pixels).
 renderer.setReducedMotion(true);renderer.setConcertSkyActive(3);renderer.render(cam,[],3);const staticPixels=frame;renderer.setConcertSkyActive(39);renderer.render(cam,[],39);assert.deepEqual(frame,staticPixels);if(quality==='balanced')save('raster-reduced');
 renderer.setReducedMotion(false);renderer.setConcertSkyActive(false);renderer.render(cam,[],0);assert.deepEqual(frame,off);raster.push({quality,changes});
}
renderer.dispose();console.log(JSON.stringify({duration:S.DURATION,skyPeakTriangles:peaks,meanGeometryAndValidationMs:rawTimings,maxBob,minBob,zeroTranslation:before.x===after.x&&before.z===after.z,raster,staticReducedMotion:true,restoredDaylight:true},null,2));
