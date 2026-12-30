/* Fictional actor geometry and actual software-rasterizer regression tests.
 * No external renderer, assets, personal data or browser session required.
 * Optional: CHARACTER_PREVIEW_DIR=/tmp/school-actors node tests/characters.cjs
 */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const crypto=require('node:crypto'),{performance}=require('node:perf_hooks');
global.window=global;
const dist=path.resolve(__dirname,'../dist');
for(const file of ['faculty.js','world.js','character-profiles.js','face-material.js','character-head.js','character-body.js','renderer.js','character-gallery.js']){
  require(path.join(dist,file));
}
const W=SchoolWorld,R=SchoolRenderer;
assert.equal(typeof R.inspectCharacterMesh,'function','shared geometry inspection unavailable');
assert.equal(new Set(W.npcs.map(p=>p.id)).size,W.npcs.length);
assert.equal(W.npcs.length,33);
assert.equal(W.npcs.filter(p=>p.kind==='teacher').length,13);
assert.equal(W.npcs.filter(p=>p.kind==='adult'&&p.staffName).length,3);
const npcs=W.npcs;
const hash=(v)=>crypto.createHash('sha256').update(Buffer.from(Float64Array.from(v).buffer)).digest('hex');
const median=(list)=>{const a=list.slice().sort((x,y)=>x-y);return a[Math.floor(a.length/2)];};
const rounded=n=>Math.round(n*1e4)/1e4;
const levels=[.52,.83,1.34];
let counts=[],mid=new Map(),normalExt=[Infinity,-Infinity],peakBounds=[],shapeKeys=new Set(),teacherShapes=new Set(),headShapes=new Set();
for(const [index,npc] of npcs.entries()){
  let prev=0;
  for(const detail of levels){
    const t=performance.now(), m=R.inspectCharacterMesh(npc,detail,index);
    assert(m&&m.profile!==null && m.profile!==undefined,`${npc.id}: missing synthetic appearance profile`);
    assert(!m.fallback,`${npc.id}: legacy mesh used`);
    assert(Number.isFinite(m.scale)&&m.scale>.55&&m.scale<1.6,`${npc.id}: invalid model scale ${m.scale}`);
    const mesh=m.mesh;
    assert(mesh && mesh.length%36===0 && mesh.length>=36*200,`${npc.id}: invalid triangle buffer length ${mesh?.length}`);
    const vertices=mesh.length/12;
    // The total budget includes topology, duplicate face vertices and tiny features.
    assert(vertices<=30000,`${npc.id}: >30k vertices at detail ${detail}`);
    assert(vertices>=prev,`${npc.id}: LOD ${detail} less detailed than preceding tier`);
    prev=vertices;
    let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],shape=[],head=[],colors=new Set(),kinds=new Set(),bones=new Set(),badNormals=0;
    for(let i=0;i<mesh.length;i+=12){
      for(let j=0;j<12;j++)assert(Number.isFinite(mesh[i+j]),`${npc.id}: nonfinite vertex index ${i+j}`);
      for(let j=0;j<3;j++){min[j]=Math.min(min[j],mesh[i+j]);max[j]=Math.max(max[j],mesh[i+j]);}
      const len=Math.hypot(mesh[i+3],mesh[i+4],mesh[i+5]);
      normalExt[0]=Math.min(normalExt[0],len);normalExt[1]=Math.max(normalExt[1],len);
      if(len<.70||len>1.3)badNormals++;
      for(let j=6;j<9;j++)assert(mesh[i+j]>=0&&mesh[i+j]<=1.001,`${npc.id}: invalid RGB`);
      assert(Number.isInteger(mesh[i+11])&&mesh[i+11]>=0&&mesh[i+11]<=4,`${npc.id}: invalid bone index ${mesh[i+11]}`);
      bones.add(mesh[i+11]);kinds.add(mesh[i+9]);colors.add(mesh.slice(i+6,i+9).map(rounded).join(','));
      if(detail===levels[1]){const pos=Array.from(mesh.slice(i,i+3),rounded);shape.push(...pos);if(mesh[i+1]>1.45)head.push(...pos);}
    }
    assert(badNormals<=vertices*.005,`${npc.id}: ${badNormals} nonunit normals`);
    assert(bones.size===5,`${npc.id}: missing limbs, bones ${Array.from(bones)}`);
    assert(colors.size>=7,`${npc.id}: lacks material color variations`);
    assert(min[1]>-.18&&min[1]<.14&&max[1]>1.33&&max[1]<2.23,`${npc.id}: improbable vertical bounds ${min[1]}…${max[1]}`);
    assert(max[0]-min[0]>.24&&max[0]-min[0]<1.35,`${npc.id}: improbable shoulder/limb width`);
    assert(max[2]-min[2]>.12&&max[2]-min[2]<1.25,`${npc.id}: improbable depth`);
    counts.push({id:npc.id,detail,vertices,ms:performance.now()-t});
    if(detail===levels[1]){
      const shapeKey=hash(shape),key=hash(mesh);shapeKeys.add(shapeKey);headShapes.add(hash(head));
      if(npc.kind==='teacher')teacherShapes.add(shapeKey);
      mid.set(npc.id,key);peakBounds.push([npc.id,...min.map(rounded),...max.map(rounded),rounded(m.scale)]);
      const moved={...npc,x:npc.x+30,z:npc.z-50,yaw:2.7,moving:true};
      const rerender=R.inspectCharacterMesh(moved,detail,index+17);
      assert.equal(hash(rerender.mesh),key,`${npc.id}: mesh changes with movement or traversal order`);
      assert.equal(rerender.scale,m.scale,`${npc.id}: scale changes with movement`);
    }
  }
}
assert.equal(new Set(mid.values()).size,npcs.length,'every actor should have a unique render mesh');
assert.equal(teacherShapes.size,13,'teachers must have different silhouettes, not only coats');
assert(shapeKeys.size>=npcs.length*.85,'too many visually identical silhouettes');
assert(headShapes.size>=13,'insufficient head variations');

// Rendering via the real independent Canvas3D implementation. Use a minimal
// Canvas adapter that stores the output raster, not a mock of the renderer.
function fakeCanvas(w,h){
  let image;
  const context={
    createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
    putImageData:im=>{image={width:im.width,height:im.height,data:new Uint8ClampedArray(im.data)};},
    drawImage(){},fillText(){}
  };
  return{canvas:{width:w,height:h,clientWidth:w,clientHeight:h,getContext(kind){return kind==='2d'?context:null;},addEventListener(){},removeEventListener(){}},read:()=>image};
}
function writePPM(filename,im){
  const rgb=Buffer.alloc(im.width*im.height*3);
  for(let i=0;i<rgb.length;i+=3){const j=i/3*4;rgb[i]=im.data[j];rgb[i+1]=im.data[j+1];rgb[i+2]=im.data[j+2];}
  fs.writeFileSync(filename,Buffer.concat([Buffer.from(`P6\n${im.width} ${im.height}\n255\n`),rgb]));
}
function diffPixels(a,b){
  assert(a&&b&&a.width===b.width&&a.height===b.height);
  let count=0,xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;
  for(let i=0;i<a.data.length;i+=4){
    let delta=Math.abs(a.data[i]-b.data[i])+Math.abs(a.data[i+1]-b.data[i+1])+Math.abs(a.data[i+2]-b.data[i+2]);
    if(delta>18){count++;let pixel=i/4,x=pixel%a.width,y=Math.floor(pixel/a.width);xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);}
  }
  return{count,xmin,xmax,ymin,ymax};
}
const studio={
  boxes:[{kind:'floor',x:0,y:-.04,z:0,w:8,h:.08,d:8,color:'#d8d1c9',floor:0}],
  npcs:[],signs:[],floorZones:[{id:0,minX:-10,maxX:10,minZ:-10,maxZ:10,y:0}]
};
const preview=process.env.CHARACTER_PREVIEW_DIR;
if(preview){assert(path.resolve(preview).startsWith('/tmp/'));fs.mkdirSync(preview,{recursive:true});}
const dimensions=preview?512:320,frameTimes=[],renderHashes=new Set();
const canvas=fakeCanvas(dimensions,dimensions),renderer=R.create(canvas.canvas,studio);
assert.equal(renderer.mode,'Canvas 3D');
renderer.setQuality('high');renderer.setReducedMotion(true);
const cam={x:0,y:1.55,z:2.1,yaw:Math.PI,pitch:-.27};
renderer.render(cam,[],0);const background=canvas.read();
let renderStats=[];
for(const [i,npc] of npcs.entries()){
  const actor={...npc,x:0,z:0,yaw:0,moving:false,floor:0};
  const t=performance.now();renderer.render(cam,[actor],0);frameTimes.push(performance.now()-t);
  const image=canvas.read(),diff=diffPixels(image,background);
  const ratio=diff.count/(image.width*image.height);
  assert(ratio>.015&&ratio<.65,`${npc.id}: missing or implausibly large actor image area (${ratio})`);
  renderHashes.add(crypto.createHash('sha256').update(image.data).digest('hex'));
  renderStats.push({id:npc.id,changedPercent:+(100*ratio).toFixed(1),bbox:[diff.xmin,diff.ymin,diff.xmax,diff.ymax]});
  if(preview)writePPM(path.join(preview,String(i).padStart(2,'0')+'.ppm'),image);
}
assert.equal(renderHashes.size,npcs.length,'actual software rendering produced identical NPC images');

// Moving and differently oriented representative actors: distinguish real changes
// from blank raster, and exercise each renderer quality profile.
const p={...npcs.find(x=>x.kind==='teacher'),x:0,z:0,floor:0,yaw:0,moving:true};
renderer.setReducedMotion(false);
let profileResults=[];
for(const q of ['eco','balanced','high']){
  renderer.setQuality(q);let images=[];
  for(const [yaw,time] of [[0,0],[.58,.22],[1.22,.44],[2.65,.83]]){
    p.yaw=yaw;renderer.render(cam,[p],time);
    const im=canvas.read();assert(im&&im.data.length===im.width*im.height*4);
    images.push(crypto.createHash('sha256').update(im.data).digest('hex'));
  }
  assert.equal(new Set(images).size,4,`${q}: camera-facing geometry/animation did not change across frames`);
  profileResults.push(q);
}
renderer.dispose();

// Test the same cameras and explicit badge suppression used by the in-game
// gallery. A teacher badge should not become part of a head portrait.
const studioWithBackdrop={...studio,boxes:[...studio.boxes,{x:0,y:1.7,z:2.6,w:8,h:3.4,d:.12,color:'#b9c9c3',kind:'wall'}],floorZones:[]};
const galleryCanvas=fakeCanvas(dimensions,dimensions),gallery=R.create(galleryCanvas.canvas,studioWithBackdrop);
gallery.setQuality('high');gallery.setReducedMotion(true);gallery.setDaylight('10:30');
let galleryFrames=0;
for(const [i,npc] of npcs.entries()){
  const actor={...npc,x:0,y:0,z:0,yaw:Math.PI,floor:0,galleryPreview:true};
  const profile=SchoolCharacterProfiles.get(actor);
  for(const portrait of [false,true]){
    const gc=SchoolGalleryCamera.forProfile(profile,portrait?'portrait':'full');
    gallery.render(gc,[],0);const bg=galleryCanvas.read();
    gallery.render(gc,[actor],0);const im=galleryCanvas.read(),bounds=diffPixels(im,bg);
    const proportion=bounds.count/(im.width*im.height);
    assert(proportion>.012&&proportion<.65,`Gallery ${npc.id}: unusable image occupancy`);
    assert(bounds.ymin>0,`Gallery ${npc.id}: cropped hair or badge at top (${portrait?'portrait':'full'})`);
    assert(bounds.xmin>0&&bounds.xmax<im.width-1,`Gallery ${npc.id}: actor cropped on sides`);
    if(!portrait)assert(bounds.ymax<im.height-1,`Gallery ${npc.id}: bottom clipped`);
    galleryFrames++;
    if(preview)writePPM(path.join(preview,'gallery-'+(portrait?'portrait-':'full-')+String(i).padStart(2,'0')+'.ppm'),im);
  }
}
// Inspect stationary and animated versions of one cached actor at one camera angle.
// This catches a no-op walk toggle that a simple test rotating the actor can miss.
const warmFrameMs=[];
const walkActor={...npcs[0],x:0,y:0,z:0,floor:0,galleryPreview:true,yaw:Math.PI+.69};
const walkCamera=SchoolGalleryCamera.forProfile(SchoolCharacterProfiles.get(walkActor),'full');
gallery.setReducedMotion(false);
for(let i=0;i<16;i++){
  const t=performance.now();
  gallery.render(walkCamera,[{...walkActor,walkPhase:i*.47,walkBlend:.86}],i/20);
  if(i>=4)warmFrameMs.push(performance.now()-t);
}
const walkA=galleryCanvas.read();
gallery.render(walkCamera,[{...walkActor,walkPhase:(15*.47)+Math.PI,walkBlend:.86}],.75);
const walkB=galleryCanvas.read();
const walkDelta=diffPixels(walkA,walkB);
assert(walkDelta.count>walkA.width*walkA.height*.002,'walk cycle has negligible effect at a fixed gallery camera');
// Portrait at +65° vs straight on: camera, framing and materials are unchanged.
const portraitCases=[0,Math.floor(npcs.length/2),npcs.length-1];
let contrastedProfiles=0;
for(const i of portraitCases){
  const person={...npcs[i],x:0,y:0,z:0,floor:0,galleryPreview:true,walkPhase:0,walkBlend:0};
  const pc=SchoolGalleryCamera.forProfile(SchoolCharacterProfiles.get(person),'portrait');
  gallery.setReducedMotion(true);gallery.render(pc,[{...person,yaw:Math.PI}],0);const a=galleryCanvas.read();
  gallery.render(pc,[{...person,yaw:Math.PI+65*Math.PI/180}],0);const b=galleryCanvas.read();
  const delta=diffPixels(a,b);assert(delta.count>a.width*a.height*.008,`Gallery ${person.id}: profile angle produced negligible visual change`);
  if(preview)writePPM(path.join(preview,'gallery-quarter-'+String(i).padStart(2,'0')+'.ppm'),b);
  contrastedProfiles++;
}
gallery.dispose();
// Gallery has a 4:5 desktop stage and a wider 5:4 mobile stage. Use its real
// percentage camera anchors to test framing rather than only the square QA view.
let responsivePortraits=0;
for(const [w,h,layout] of [[288,360,'desktop'],[350,280,'mobile']]){
  const cc=fakeCanvas(w,h),rr=R.create(cc.canvas,studioWithBackdrop);
  rr.setQuality('high');rr.setReducedMotion(true);rr.setDaylight('10:30');
  for(const i of [0,Math.floor(npcs.length/2),npcs.length-1]){
    const person={...npcs[i],x:0,y:0,z:0,floor:0,galleryPreview:true,yaw:Math.PI+.56};
    const c=SchoolGalleryCamera.forProfile(SchoolCharacterProfiles.get(person),'portrait');
    rr.render(c,[],0);const bg=cc.read();rr.render(c,[person],0);const im=cc.read(),bb=diffPixels(im,bg);
    assert(bb.ymin>0&&bb.ymin<im.height*.48,`${layout}: cropped crown or excessive headroom`);
    const top=bb.ymin+Math.floor(im.height*.10); // face band, not sleeves of the portrait crop
    let hits=0,x0=Infinity,x1=-Infinity;
    for(let y=bb.ymin;y<=top;y++)for(let x=0;x<im.width;x++){
      const j=4*(y*im.width+x);const change=[0,1,2].reduce((z,k)=>z+Math.abs(im.data[j+k]-bg.data[j+k]),0);
      if(change>18){hits++;x0=Math.min(x,x0);x1=Math.max(x,x1);}
    }
    assert(hits>im.width*im.height*.001&&x0>0&&x1<im.width-1,`${layout}: head band is missing or clipped`);
    if(preview)writePPM(path.join(preview,'gallery-'+layout+'-'+String(i).padStart(2,'0')+'.ppm'),im);
    responsivePortraits++;
  }rr.dispose();
}

const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
for(const name of ['character-profiles.js','face-material.js','character-head.js','character-body.js']){
  assert(html.includes(name),`game entry point does not load ${name}`);
  assert(html.indexOf(name)<html.indexOf('renderer.js'),`script order wrong for ${name}`);
}
assert(html.indexOf('character-profiles.js')<html.indexOf('face-material.js')&&html.indexOf('face-material.js')<html.indexOf('character-head.js'),'face material must load before head');
const budget=levels.map(d=>{const group=counts.filter(x=>x.detail===d);return{detail:d,minVertices:Math.min(...group.map(x=>x.vertices)),maxVertices:Math.max(...group.map(x=>x.vertices)),medianVertices:median(group.map(x=>x.vertices)),medianGeometryMs:+median(group.map(x=>x.ms)).toFixed(2)};});
console.log(JSON.stringify({profiles:npcs.length,teacherShapes:teacherShapes.size,distinctSilhouettes:shapeKeys.size,distinctHeadShapes:headShapes.size,stableMeshes:mid.size,triangleBudget:budget,normalExt:normalExt.map(rounded),cpuDistinctRenders:renderHashes.size,galleryFrames,responsivePortraits,cpuMedianMs:+median(frameTimes).toFixed(2),warmFrames: warmFrameMs.length,warmRasterMedianMs:+median(warmFrameMs).toFixed(2),warmRasterP90Ms:+warmFrameMs.slice().sort((a,b)=>a-b)[Math.floor(warmFrameMs.length*.9)].toFixed(2),walkChangedPixels:walkDelta.count,contrastedProfiles,renderedProfiles:profileResults,renderStats,peakBounds},null,2));
