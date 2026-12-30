/* Fictional green/cream decorative paper, not real currency or gameplay rewards. */
"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),hash=require("node:crypto");
global.window=global;
for(const f of ["character-profiles","face-material","character-head","character-body","renderer"])require(path.resolve(__dirname,"../dist/"+f+".js"));
const R=global.SchoolRenderer,base={id:"student-bolek",kind:"student",x:0,z:0,y:0,yaw:0,walkBlend:0,walkPhase:0};
const p={...base,fictionalCash:true},demo={...p,galleryPreview:true,cashDemo:true};
const pose=(t,n=demo,reduced=false)=>R.inspectFallingNotes({...n,cashTime:t},0,reduced);
assert.deepEqual(pose(.6,base),[]);assert.deepEqual(pose(.6,{...demo,cashDemo:false}),[]);assert.deepEqual(pose(.6,demo,true),[]);
assert.equal(pose(0).length,0);assert.equal(pose(.26).length,1);assert.equal(pose(.42).length,2);assert.equal(pose(.65).length,3);assert.equal(pose(2.3).length,0);
for(const [a,b] of pose(4.8+.65).map((note,i)=>[note,pose(.65)[i]]))assert(a.center.every((v,i)=>Math.abs(v-b.center[i])<1e-8));
const early=pose(.26)[0],middle=pose(.65)[0],late=pose(1.05)[0];
assert(early.center[0]>.13&&early.center[0]<.35&&early.center[1]>.62&&early.center[1]<.90,"begin by the side pocket");
assert(middle.center[1]<early.center[1]&&late.center[1]<middle.center[1],"fall toward floor");
assert(middle.center[0]>early.center[0]);assert.notDeepEqual(early.u,middle.u,"flutter rotates the paper");
for(let t=0;t<2.4;t+=.025){
 const notes=pose(t);assert(notes.length<=3);
 for(const note of notes){
  assert([...note.center,...note.u,...note.v,...note.normal].every(Number.isFinite));
  assert(Math.abs(Math.hypot(...note.normal)-1)<1e-7);
  assert(note.center[1]-(Math.abs(note.u[1])+Math.abs(note.v[1]))*.5>=0,"cannot penetrate floor");
 }
}
const moved=pose(.65,{...demo,x:1,z:2,y:3,yaw:Math.PI/2})[0];
assert(Math.abs(moved.center[0]-(1+middle.center[2]))<1e-8);
assert(Math.abs(moved.center[2]-(2-middle.center[0]))<1e-8);assert(Math.abs(moved.center[1]-(3+middle.center[1]))<1e-8);
// Actual Canvas rasterizer, not a mock of renderer.
function surface(){
 let img=null,commits=0;
 const ct={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(im){img=new Uint8ClampedArray(im.data);commits++;}};
 return {canvas:{width:320,height:320,clientWidth:320,clientHeight:320,getContext:k=>k==="2d"?ct:null,addEventListener(){},removeEventListener(){}},read:()=>img,commits:()=>commits};
}
const scene={boxes:[{x:0,y:-.04,z:0,w:8,h:.08,d:8,color:"#d7d9d4",kind:"floor"}],signs:[],npcs:[base],rooms:[],floorZones:[]};
const cam={x:0,y:.82,z:2.05,yaw:Math.PI,pitch:0},s=surface(),engine=R.create(s.canvas,scene);
assert.equal(engine.mode,"Canvas 3D");engine.setQuality("high");engine.setReducedMotion(false);
const digest=im=>hash.createHash("sha256").update(im).digest("hex");
engine.render(cam,[base],0);const background=s.read();
engine.render(cam,[{...demo,cashTime:.65}],0);const fall=s.read();let diff=0;for(let i=0;i<fall.length;i+=4)if(Math.abs(fall[i]-background[i])+Math.abs(fall[i+1]-background[i+1])+Math.abs(fall[i+2]-background[i+2])>15)diff++;
assert(diff>12,"falling paper should be visible");
engine.render(cam,[{...demo,cashTime:2.3}],0);assert.equal(digest(s.read()),digest(background));
engine.setReducedMotion(true);engine.render(cam,[base],0);const still=digest(s.read());engine.render(cam,[{...demo,cashTime:.65}],0);assert.equal(digest(s.read()),still);
const n=s.commits();engine.dispose();engine.render(cam,[base]);assert.equal(s.commits(),n);
// Recorder for real GL API calls and buffer ownership; bounded 4 simultaneous
// actors and 3 paper slips each; no retained state across GL disposal.
function recordingGL(){
 const allocated=new Map(), uniform=new Map(),dynamic=[];let serial=0,buffers=0;
 const gl={MAX_TEXTURE_SIZE:1,MAX_RENDERBUFFER_SIZE:2,MAX_VIEWPORT_DIMS:3,FRAMEBUFFER_COMPLETE:4,COMPILE_STATUS:5,LINK_STATUS:6,VERTEX_SHADER:7,FRAGMENT_SHADER:8,STATIC_DRAW:9,DYNAMIC_DRAW:10};
 gl.getParameter=k=>k===gl.MAX_VIEWPORT_DIMS?[1024,512]:1024;
 for(const kind of ["Buffer","Texture","Framebuffer","Renderbuffer","Program","Shader"]){
  gl["create"+kind]=()=>{if(kind==="Buffer")buffers++;const id={kind,n:++serial};allocated.set(id,kind);return id;};
  gl["delete"+kind]=id=>assert(allocated.delete(id),"deleted an unowned "+kind);
 }
 gl.bufferData=(_,a,usage)=>{if(usage===10)dynamic.push(Array.from(a));};
 gl.getShaderParameter=gl.getProgramParameter=()=>true;
 gl.getAttribLocation=(_,s)=>["aPos","aUV","aNormal","aColor","aKind","aAO","aBone"].indexOf(s);
 gl.getUniformLocation=(_,s)=>s;
 for(const n of ["1f","2f","3f","4f","1i","2fv","3fv","4fv"])gl["uniform"+n]=(k,...v)=>uniform.set(k,v);
 gl.checkFramebufferStatus=()=>gl.FRAMEBUFFER_COMPLETE;
 return {gl:new Proxy(gl,{get:(g,k)=>k in g?g[k]:/^[A-Z_0-9]+$/.test(k)?-123:()=>{}}),uniform,dynamic,allocated,buffers:()=>buffers};
}
for(const type of ["webgl","webgl2"]){
 const rec=recordingGL(),listeners=new Map(),canvas={width:320,height:320,clientWidth:320,clientHeight:320,getContext:k=>k===type?rec.gl:null,addEventListener:(k,fn)=>listeners.set(k,fn),removeEventListener:k=>listeners.delete(k)};
 const v=R.create(canvas,scene);
 v.setReducedMotion(false);v.render(cam,[base],0);const baseline=rec.buffers();assert.equal(rec.dynamic.length,0);
 v.render(cam,[{...demo,cashTime:.26}],0);
 assert.equal(rec.buffers(),baseline+1);assert.equal(rec.dynamic.length,1);const first=rec.dynamic.at(-1),firstMax=Math.max(...first.filter((_,idx)=>idx%12===0));
 assert(first.length>100&&first.every(Number.isFinite));
 v.render(cam,[{...demo,x:1,cashTime:.30}],0);const next=rec.dynamic.at(-1),nextMax=Math.max(...next.filter((_,idx)=>idx%12===0));
 assert(Math.abs(nextMax-firstMax)<.15,"released paper should not follow moving actor");
 v.render(cam,[{...demo,cashTime:.65}],0);assert.equal(rec.dynamic.at(-1).length,first.length*3);
 v.render(cam,[{...demo,cashTime:2.3}],0);const stop=rec.dynamic.length;v.render(cam,[{...demo,cashTime:3.3}],0);assert.equal(rec.dynamic.length,stop);
 for(let i=0;i<4;i++){v.render(cam,[{...demo,cashTime:.65}],0);v.render(cam,[{...demo,cashTime:3.2}],0);}
 assert.equal(rec.buffers(),baseline+1);
 const crowd=Array.from({length:10},(_,i)=>({...demo,id:"fictional-paper-"+i,x:i*.04,cashTime:.65}));
 v.render(cam,crowd,0);assert(rec.dynamic.at(-1).length<=first.length*12);
 const count=rec.dynamic.length;v.setReducedMotion(true);v.render(cam,[{...demo,cashTime:.65}],0);assert.equal(rec.dynamic.length,count);
 v.dispose();assert.equal(rec.allocated.size,0);assert.equal(listeners.size,0);
}
console.log("Falling fictional paper: deterministic stagger, pocket origin, downward flutter, floor clearance, real Canvas pixels ("+diff+" changed), WebGL 1/2 bounded buffer reuse and movement anchor, reduced motion, cleanup — pass.");
