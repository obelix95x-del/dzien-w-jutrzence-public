/* Fictional snack props and their shared skinned CPU/WebGL animation. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),hash=require("node:crypto");
global.window=global;
for(const f of ["character-profiles","face-material","character-head","character-body","renderer"])require(path.resolve(__dirname,"../dist/"+f+".js"));
const R=global.SchoolRenderer,base={id:"student-k",kind:"student",x:0,z:0,y:0,yaw:0,walkBlend:0,walkPhase:0},kinds=["chips","burger","fries"];
const plain=R.inspectCharacterMesh(base,.52),profile=SchoolCharacterProfiles.get(base);
assert(!R.inspectSnackPose(base));
assert(!R.inspectSnackPose({...base,snackKind:null,snackDemo:true}));
assert(!R.inspectSnackPose({...base,snackKind:"bad-value"}));
assert.equal(R.inspectSnackPose({...base,snackDemo:true}).kind,"chips");
assert.equal(R.inspectSnackPose({...base,snackKind:"snack-fries"}).kind,"fries");
assert.equal(plain.profile.accessory,profile.accessory);
const rgbaHash=im=>hash.createHash("sha256").update(im).digest("hex");
// Independently transform bind geometry around the same anatomical pivots.
// Every food prop should reach the lower cheek area without entering the head.
function snackPositions(mesh,pose){
 const pts=[];for(let i=0;i<mesh.length;i+=12){if(mesh[i+9]!==29)continue;assert.equal(mesh[i+11],4);
  let [x,y,z]=mesh.slice(i,i+3);const rotate=(pivot,theta)=>{const a=y-pivot,c=Math.cos(theta),s=Math.sin(theta);y=pivot+c*a-s*z;z=s*a+c*z;};
  rotate(1.115,pose.flex);rotate(1.37,pose.swing);const c=Math.cos(pose.twist),s=Math.sin(pose.twist),dx=x-pose.pivot;
  pts.push([pose.pivot+c*dx+s*z,y,-s*dx+c*z]);
 }
 return pts;
}
let variants=new Set();
for(const kind of kinds){
 const p={...base,snackKind:kind,snackTime:1.55};
 for(const lod of [.52,.83,1.34]){
  const m=R.inspectCharacterMesh(p,lod);
  assert.equal(m.profile.accessory,"snack-"+kind);assert.equal(m.profile.id,profile.id);assert.equal(m.scale,plain.scale);
  const mid=R.inspectSnackPose(p),low=R.inspectSnackPose({...p,snackTime:0}),peak=snackPositions(m.mesh,mid),rest=snackPositions(m.mesh,low);
  assert.equal(mid.lift,1);assert.equal(low.lift,0);assert(peak.length>100&&peak.length===rest.length);
  assert(peak.every(q=>q.every(Number.isFinite)&&q[1]>1.39&&q[1]<1.67&&q[2]>.096&&q[2]<.34));
  const avg=(pts,axis)=>pts.reduce((a,q)=>a+q[axis],0)/pts.length;
  assert(avg(peak,1)-avg(rest,1)>.25);
  for(const time of [0,.5,1.3,1.55,2.4,3.8,4.2]){
   const pose=R.inspectSnackPose({...p,snackTime:time});assert(pose.lift>=0&&pose.lift<=1);
  }
  assert.equal(R.inspectSnackPose(p,0,.9).lift,0,"no arm raising while walking");
  assert.deepEqual(R.inspectSnackPose(p,0,0,true),R.inspectSnackPose({...p,snackTime:4.7},0,0,true));
  assert.equal(R.inspectSnackPose({...p,snackTime:4.2}).lift,0);
  assert(Math.abs(R.inspectSnackPose({...p,snackTime:.7}).lift-R.inspectSnackPose({...p,snackTime:.71}).lift)<.03);
  if(lod===.52){const packed=Float32Array.from(m.mesh.filter((_,idx)=>m.mesh[Math.floor(idx/12)*12+9]===29));variants.add(rgbaHash(Buffer.from(packed.buffer)));}
 }
}
assert.equal(variants.size,3);assert.equal(SchoolCharacterProfiles.get(base).accessory,plain.profile.accessory);
assert.equal(R.inspectCharacterMesh(base,.52).mesh.length,plain.mesh.length);
function surface(){
 let img=null,commits=0;
 const ct={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(im){img=new Uint8ClampedArray(im.data);commits++;}};
 return {canvas:{width:260,height:240,clientWidth:260,clientHeight:240,getContext:k=>k==="2d"?ct:null,addEventListener(){},removeEventListener(){}},read:()=>img,commits:()=>commits};
}
const scene={boxes:[{x:0,y:-.04,z:0,w:8,h:.08,d:8,color:"#d7d9d4",kind:"floor"}],signs:[],npcs:[base],rooms:[],floorZones:[]};
const cam={x:0,y:1.20,z:1.85,yaw:Math.PI,pitch:0},s=surface(),engine=R.create(s.canvas,scene);
assert.equal(engine.mode,"Canvas 3D");engine.setQuality("high");engine.setReducedMotion(true);
engine.render(cam,[base],0);const nothing=rgbaHash(s.read()),foods=[];
for(const kind of kinds){
 const p={...base,snackKind:kind};
 engine.render(cam,[{...p,snackTime:0}],0);const a=rgbaHash(s.read());assert.notEqual(a,nothing);
 engine.render(cam,[{...p,snackTime:1.55}],20);assert.equal(rgbaHash(s.read()),a,"reduced motion is static");
 foods.push(a);
}
assert.equal(new Set(foods).size,3);
engine.render(cam,[base],0);assert.equal(rgbaHash(s.read()),nothing,"restored ordinary profile/cache key");
engine.setReducedMotion(false);
engine.render(cam,[{...base,snackKind:"burger",snackTime:0}],0);const low=rgbaHash(s.read());
engine.render(cam,[{...base,snackKind:"burger",snackTime:1.55}],0);assert.notEqual(rgbaHash(s.read()),low);
const n=s.commits();engine.dispose();engine.render(cam,[base],0);assert.equal(s.commits(),n);
// GL contract: both backends receive the same pulse/pivots; the mesh buffer
// cache reuses a variant after swapping to the next food. Record shader pairs
// for optional offline EGL compilation without needing a browser.
function recordingGL(){
 const allocated=new Map(), uniform=new Map(), shaders=[];let serial=0,buffers=0;
 const gl={MAX_TEXTURE_SIZE:1,MAX_RENDERBUFFER_SIZE:2,MAX_VIEWPORT_DIMS:3,FRAMEBUFFER_COMPLETE:4,COMPILE_STATUS:5,LINK_STATUS:6,VERTEX_SHADER:7,FRAGMENT_SHADER:8};
 gl.getParameter=k=>k===gl.MAX_VIEWPORT_DIMS?[1024,512]:1024;
 for(const kind of ["Buffer","Texture","Framebuffer","Renderbuffer","Program","Shader"]){
  gl["create"+kind]=()=>{if(kind==="Buffer")buffers++;const id={kind,n:++serial};allocated.set(id,kind);return id;};
  gl["delete"+kind]=id=>assert(allocated.delete(id),"deleted an unowned "+kind);
 }
 gl.shaderSource=(_,s)=>shaders.push(s);
 gl.getShaderParameter=gl.getProgramParameter=()=>true;
 gl.getAttribLocation=(_,s)=>["aPos","aUV","aNormal","aColor","aKind","aAO","aBone"].indexOf(s);
 gl.getUniformLocation=(_,s)=>s;
 for(const n of ["1f","2f","3f","4f","1i","2fv","3fv","4fv"])gl["uniform"+n]=(k,...v)=>uniform.set(k,v);
 gl.checkFramebufferStatus=()=>gl.FRAMEBUFFER_COMPLETE;
 return {gl:new Proxy(gl,{get:(g,k)=>k in g?g[k]:/^[A-Z_0-9]+$/.test(k)?-123:()=>{}}),uniform,shaders,allocated,buffers:()=>buffers};
}
for(const type of ["webgl","webgl2"]){
 const rec=recordingGL(),listeners=new Map(),canvas={width:260,height:240,clientWidth:260,clientHeight:240,getContext:k=>k===type?rec.gl:null,addEventListener:(k,fn)=>listeners.set(k,fn),removeEventListener:k=>listeners.delete(k)};
 const v=R.create(canvas,scene);
 v.setReducedMotion(false);v.render(cam,[base],0);const baseline=rec.buffers();assert.deepEqual(rec.uniform.get("uSnack"),[0,0,0,0]);
 for(const kind of kinds){
  const p={...base,snackKind:kind,snackTime:1.55};
  v.render(cam,[p],0);const pose=R.inspectSnackPose(p);
  assert.deepEqual(rec.uniform.get("uSnack"),[pose.swing,pose.flex,pose.twist,pose.pivot]);
 }
 assert.equal(rec.buffers(),baseline+2*kinds.length,'one indexed vertex/index buffer pair per snack');
 for(const kind of kinds)v.render(cam,[{...base,snackKind:kind,snackTime:0}],0);
 assert.equal(rec.buffers(),baseline+2*kinds.length,'one indexed vertex/index buffer pair per snack');v.setReducedMotion(true);
 const p={...base,snackKind:"burger",snackTime:1.55};
 v.render(cam,[p],10);const pose=R.inspectSnackPose(p,10,0,true);
 assert.deepEqual(rec.uniform.get("uSnack"),[pose.swing,pose.flex,pose.twist,pose.pivot]);
 v.render(cam,[base],0);assert.deepEqual(rec.uniform.get("uSnack"),[0,0,0,0]);
 assert(rec.shaders.find(s=>s.includes("bool snack=aBone>3.5")));
 if(process.env.SNACK_SHADER_DUMP_DIR)fs.writeFileSync(path.join(process.env.SNACK_SHADER_DUMP_DIR,"snack-"+type+".json"),JSON.stringify(rec.shaders));
 v.dispose();assert.equal(rec.allocated.size,0);assert.equal(listeners.size,0);
}
console.log("Snack animation: 3 distinct props × 3 LOD, shared deterministic hand pose, clearance at mouth, static reduced motion, actual CPU raster, WebGL1 and 2 uniform/cache/cleanup contracts — pass.");
