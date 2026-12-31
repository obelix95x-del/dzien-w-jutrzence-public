/* Static actual shared character mesh/frustum envelope regression. No browser,
 * no raster/FPS claim. Angles cover front, 3/4, side and back; portrait means
 * head (local y>=1.45), not all intentionally cropped lower body geometry. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;
const dist=path.resolve(__dirname,'../dist');
for(const f of ['faculty.js','world.js','character-profiles.js','face-material.js','character-head.js','character-body.js','renderer.js','character-gallery.js'])require(path.join(dist,f));
const camera=SchoolGalleryCamera.forProfile,aspects=[.8,1,1.25,1.6],angles=[0,20,45,90,135,180,-45,-90,-135],F=Math.tan(.99/2);
const legacy=(profile,shot)=>{const h=profile.height,portrait=shot==='portrait';return {x:0,y:portrait?h*.90:h*.52,z:portrait?-.68:-Math.max(1.98,h*1.25),yaw:0,pitch:0,floor:0};};
assert.deepEqual(camera(undefined,'portrait'),legacy({height:1.72},'portrait'));
assert.deepEqual(camera({height:1.72,build:1.18},'full'),legacy({height:1.72},'full'));
// Camera is at yaw/pitch 0 in studio; actor yaw is the exact gallery transform.
function envelope(mesh,scale,cam,angle,shot){
 const yaw=Math.PI+angle*Math.PI/180,s=Math.sin(yaw),c=Math.cos(yaw);let x=0,y=0,depth=Infinity,shoulderVisible=0,shoulderCandidates=0,vertices=0;
 for(let i=0;i<mesh.length;i+=12){
  const yy=mesh[i+1];if(shot==='portrait'&&yy<1.2)continue;
  const xx=(mesh[i]*c+mesh[i+2]*s)*scale,zz=(-mesh[i]*s+mesh[i+2]*c)*scale-cam.z,dy=yy*scale-cam.y;
  assert(Number.isFinite(xx+zz+dy)&&zz>.065,'invalid projected near depth');
  const nx=Math.abs(xx/zz/F),ny=Math.abs(dy/zz/F);
  if(shot==='portrait'&&yy<=1.5&&ny<=1){shoulderCandidates++;if(nx<=.8)shoulderVisible++;}
  if(shot==='portrait'&&yy<1.45)continue;
  depth=Math.min(depth,zz);x=Math.max(x,nx);y=Math.max(y,ny);vertices++;
 }
 assert(vertices>0);return {x,y,depth,shoulderVisible,shoulderCandidates,vertices};
}
assert.equal(SchoolWorld.npcs.length,34);
assert(SchoolWorld.npcs.some(p=>p.id==="student-bolek"),"The new cast member must participate in every frame-envelope check.");
let ordinary=0,checks=0,worst={full:0,portrait:0};const wider=[];
for(const [index,npc] of SchoolWorld.npcs.entries()){
 const p=SchoolCharacterProfiles.get(npc),m=SchoolRenderer.inspectCharacterMesh(npc,1.34,index);assert(!m.fallback&&m.mesh.length>0&&Number.isFinite(m.scale));
 if(p.build<=1.18)ordinary++;else wider.push(npc.id);
 for(const shot of ['full','portrait']){
  const old=legacy(p,shot),current=camera(p,shot);
  if(p.build<=1.18)assert.deepEqual(current,old,`${npc.id} ordinary framing changed`);
  else{const extra=p.build-1.18;assert.equal(current.z,shot==='portrait'?-(.68+extra*.45):-Math.max(1.98,p.height*1.25)-extra*.8);const expectedRise=shot==='portrait'&&npc.id==='student-k'?.04:0;assert(Math.abs(current.y-old.y-expectedRise)<1e-12);assert(current.z<old.z);}
  let shoulderNow=0,shoulderTotal=0,shoulderOld=0,shoulderOldTotal=0;
  for(const angle of angles){const projected=envelope(m.mesh,m.scale,current,angle,shot);
   for(const aspect of aspects){const horizontal=projected.x/aspect,vertical=projected.y;assert(horizontal<=1&&vertical<=1,`${npc.id} ${shot} static clip at ${angle}°, ${aspect}: ${horizontal}/${vertical}`);worst[shot]=Math.max(worst[shot],horizontal,vertical);checks++;}
   if(shot==='portrait'&&p.build>1.18){const prior=envelope(m.mesh,m.scale,old,angle,shot);shoulderNow+=projected.shoulderVisible;shoulderTotal+=projected.shoulderCandidates;shoulderOld+=prior.shoulderVisible;shoulderOldTotal+=prior.shoulderCandidates;}
  }
  if(shot==='portrait'&&p.build>1.18){assert(shoulderTotal&&shoulderOldTotal);assert(shoulderNow/shoulderTotal>=shoulderOld/shoulderOldTotal,`${npc.id} worsened narrow portrait shoulder projection`);console.log(`${npc.id}: portrait ${old.z}→${current.z}, visible-row shoulder vertices horizontally inside .8 aspect ${shoulderOld}/${shoulderOldTotal}→${shoulderNow}/${shoulderTotal}`);}
 }
}
assert.equal(ordinary,32);assert.deepEqual(wider.sort(),['student-k','teacher-alfa']);assert.equal(checks,34*2*angles.length*aspects.length);
console.log(`Gallery actual static mesh: ${checks} frame envelopes, 32 unchanged cameras, 2 adaptive, no full-body/head clipping, worst normalized ${JSON.stringify(worst)} PASS (no animated/raster claim).`);
