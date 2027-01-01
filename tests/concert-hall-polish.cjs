/* Public fictional venue regression: static geometry budget, attachment and
 * lighting visibility, naturally framed guided arrival and unchanged controls. */
'use strict';const A=require('node:assert/strict'),path=require('node:path');
global.window=global;const dist=process.env.SCHOOL_DIST||path.join(__dirname,'../docs');
for(const f of ['faculty','world','concert-hall','concert-audience','newyear-concert','character-profiles','face-material','character-head','character-body','concert-lighting','renderer','player'])require(path.join(dist,f+'.js'));
const W=SchoolWorld,H=W.concertHall,stats=SchoolConcertHall.stats();A(stats.active);A(stats.boxes<=539&&stats.boxes>=500);A.equal(stats.signs,7);A.equal(stats.colliders,17);A.equal(stats.triangles,stats.boxes*12+stats.signs*2);
const geometry=W.boxes.filter(b=>b.eventDecor==='concert-hall-v40');
const daily=geometry.filter(b=>b.hallPresentation==='daily'),eventVisuals=geometry.filter(b=>b.hallPresentation==='event');
A(daily.length>=30&&eventVisuals.length>100,'both decor presentations exist');A(W.colliders.every(b=>!b.hallPresentation),'conditional visuals never participate in collisions');A.equal(geometry.length,stats.totalBoxes);A(stats.dailyBoxes<stats.eventBoxes);
const boxes=geometry.filter(b=>b.hallPresentation!=='daily');
const findSign=text=>W.signs.find(s=>s.eventDecor==='concert-hall-v40'&&s.text===text);
const subtitle=findSign('SYLWESTER  ·  2027'),headline=findSign('PULS NOWEGO ROKU'),counter=findSign('PRZEKĄSKI · NAPOJE');
A(subtitle.y-subtitle.height/2>5.47,'stage subtitle must be ABOVE the year & live desk');
A(subtitle.y+subtitle.height/2<headline.y-headline.height/2,'no subtitle/headline overlap');
A(counter.x<12.78&&counter.normal.x===-1,'concession lettering must be outside counter, not embedded');
for(const dir of [-1,1]){
 const mount=boxes.find(b=>b.x===dir*11.6&&b.kind==='board'&&b.w===3.44);
 A(mount&&mount.z+mount.d/2>=85.65,'side LED chassis attached to rear wall');
 const holder=boxes.find(b=>b.x===dir*15.79&&b.kind==='board'&&b.d===.84);
 A(holder&&Math.abs(holder.x)+holder.w/2>=15.86,'side ornaments mounted on wall');
}
const cable=boxes.find(b=>b.z===58.4&&b.y===6.65&&b.w===31.74);A(cable&&cable.w/2>=15.86,'garland attached to both walls');
const flags=boxes.filter(b=>b.z===58.4&&b.rotZ&&b.w===.34);A.equal(flags.length,9);
for(const f of flags){const holder=boxes.find(b=>b.x===f.x&&b.z===f.z&&b.w===.024);A(holder&&Math.abs(holder.y+holder.h/2-cable.y)<.003,'every flag connected by a hanger');A(Math.abs(holder.y-holder.h/2-(f.y+.34/Math.sqrt(2)))<.003);}
// Flush dance-decor layers must no longer hide the existing dynamic light pools.
const plane=(H.dance.minZ+H.dance.maxZ)/2,panels=boxes.filter(b=>b.y>-.005&&b.y<.09&&Math.abs(b.x)<10.3&&Math.abs(b.z-plane)<(H.dance.maxZ-H.dance.minZ)/2+1);
A(panels.length>=8);A(panels.every(b=>b.y+b.h/2<.029),'no floor ornament protrudes through floor glow');
// Actual guided walk from spawn, no camera lock or artificial movement.
const events=new Map(),event={addEventListener(k,f){(events.get(k)||events.set(k,[]).get(k)).push(f);},removeEventListener(){}};
const doc={...event,hidden:false,getElementById:()=>null,defaultView:{...event,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
const p=SchoolPlayer.create({...event,ownerDocument:doc},W,{canInput:()=>true});p.update(0,true);
const station=W.interactables.find(s=>s.id===H.stationId);A(station);A.equal(station.z,68.4);A.equal(station.x,3);A.equal(station.radius,1.65);
function emit(type,code){for(const cb of events.get(type)||[])cb({code,repeat:false,preventDefault(){},target:{tagName:'CANVAS'}});}
p.setNavigationTarget(station);A(p.getRoute(station));emit('keydown','KeyG');let last={...p.camera},maxStep=0,total=0;
for(let i=0;i<150*60;i++){p.update(1/60,true);const c=p.camera,d=Math.hypot(c.x-last.x,c.z-last.z);maxStep=Math.max(maxStep,d);total+=d;last={...c};if(p.getNear()===station){p.update(1/60,true);break;}}
emit('keyup','KeyG');A.equal(p.getNear()?.id,station.id);A(maxStep<.05&&total>40);A(p.camera.z<69&&p.camera.z>66);const arrival={...p.camera};
// 16:9 perspective camera, same vertical FOV (.99 rad) as production renderer.
function project(c,[x,y,z],a=16/9){const dx=x-c.x,dz=z-c.z,dy=y-c.y,h=dx*Math.sin(c.yaw)+dz*Math.cos(c.yaw),d=h*Math.cos(c.pitch)+dy*Math.sin(c.pitch),side=dx*Math.cos(c.yaw)-dz*Math.sin(c.yaw),up=dy*Math.cos(c.pitch)-h*Math.sin(c.pitch),f=Math.tan(.99/2);return [side/(d*f*a),up/(d*f),d];}
const probes=[[-8.3,1.4,84.22],[-8.3,6.91,84.22],[8.3,1.4,84.22],[8.3,6.91,84.22],[5.5,1.29,78.043],[0,2.7,79.4],[-4.8,2.7,81.3],[4.8,2.7,81.9]];
for(const v of probes){const [x,y,d]=project(arrival,v);A(d>0&&Math.abs(x)<.97&&Math.abs(y)<.96,'whole central display, host, band or digital console cropped at natural G arrival');}
const pose=p.getPose();A(p.restorePose(pose).restored);A.deepEqual(p.getPose(),pose);emit('keydown','ArrowRight');p.update(.05,true);emit('keyup','ArrowRight');A.notEqual(p.camera.yaw,arrival.yaw);A.equal(p.camera.x,arrival.x);A.equal(p.camera.z,arrival.z);p.dispose();
function canvas(){let frame;const c={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(im){frame=new Uint8ClampedArray(im.data);},drawImage(){},fillText(){}};return {width:640,height:360,clientWidth:640,clientHeight:360,get frame(){return frame;},getContext:k=>k==='2d'?c:null,addEventListener(){},removeEventListener(){}};}
const cam={x:0,z:63,y:1.65,yaw:0,pitch:0,floor:0};const lit=canvas(),unlit=canvas();const r=SchoolRenderer.create(lit,W),saved=SchoolConcertLighting;
global.SchoolConcertLighting=undefined;const plain=SchoolRenderer.create(unlit,W);global.SchoolConcertLighting=saved;
for(const q of [r,plain]){q.setConcertActive(true);q.setReducedMotion(true);q.setAdaptiveResolution?.(false);q.setQuality('eco');q.setDaylight('18:30');q.render(cam,[],11.2);}
A(r.getRenderStats().concertTriangles>0);A.equal(plain.getRenderStats().concertTriangles,0);A(lit.frame.length===unlit.frame.length);
// The same frame must return exactly after toggling event mode and back.
r.setConcertActive(false);r.render(cam,[],11.2);const dailyFrame=lit.frame.slice();A.equal(r.getRenderStats().concertTriangles,0);
r.setConcertActive(true);r.render(cam,[],11.2);A(r.getRenderStats().concertTriangles>0);A.notDeepEqual(lit.frame,dailyFrame);
r.setConcertActive(false);r.render(cam,[],11.2);A.deepEqual(lit.frame,dailyFrame,'daily visual state returns exactly');r.setConcertActive(true);r.render(cam,[],11.2);
// Probe actual on-floor colored pool around the centre of one renderer-produced
// low-detail pool triangle. This avoids counting only overhead beams.
const shape=saved.create(W).frame(cam,11.2,0,true),centers=shape.triangles.filter(t=>Math.abs(t.points[0][1]-.029)<1e-5&&t.points[0][3]>.23).map(t=>t.points[0]);
A(centers.length>0);let floorLit=0;const rs=r.getRenderStats(),ww=rs.width,hh=rs.height;A.equal(lit.frame.length,ww*hh*4);
for(const point of centers){const [px,py,d]=project(cam,point,ww/hh);if(d<=0||Math.abs(px)>.94||Math.abs(py)>.94)continue;const x=Math.round((px+1)*ww/2),y=Math.round((1-py)*hh/2);for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const i=((y+dy)*ww+x+dx)*4;if(Math.max(lit.frame[i]-unlit.frame[i],lit.frame[i+1]-unlit.frame[i+1],lit.frame[i+2]-unlit.frame[i+2])>5)floorLit++;}}
A(floorLit>5,'actual software raster must show light pools on the floor, not merely beam meshes');r.dispose();plain.dispose();
console.log(JSON.stringify({staticHall:stats,fullStageFrame:true,visibleFloorGlowSamples:floorLit,actualArrival:arrival,routeMeters:+total.toFixed(2),maxStep:+maxStep.toFixed(4),cameraControls:true,signsMounted:true}));
