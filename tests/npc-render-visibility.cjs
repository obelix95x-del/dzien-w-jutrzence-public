/* Renderer-path regression: an inactive floor layer must never act as an
 * invisible wall. Test synthetic geometry only; no real building or roster.
 * Canvas path is actual software pixels; GL paths instrument actor draws, not
 * GPU rasterization. Set SCHOOL_RENDERER_BASELINE=/path/to/old/renderer.js to
 * reproduce the original layer-cull failure. */
'use strict';
const A=require('node:assert/strict'),path=require('node:path');
global.window=global;
for(const f of ['character-profiles','face-material','character-head','character-body'])require(path.join(__dirname,'../docs',f+'.js'));
require(path.resolve(process.env.SCHOOL_RENDERER_BASELINE||path.join(__dirname,'../docs/renderer.js')));
const R=SchoolRenderer;
function canvas(mode){
 let frame,gl=null,ct={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(im){frame={width:im.width,height:im.height,data:new Uint8ClampedArray(im.data)};},drawImage(){},fillText(){}};
 if(mode){const values={},state={draws:[],pending:null};gl=new Proxy(state,{get(o,k){if(k in o)return o[k];
   if(k==='createVertexArray'&&mode===1)return undefined;
   if(k==='getUniformLocation')return(p,name)=>({name});
   if(k==='uniform4f')return(loc,x,y,z,a)=>{if(loc?.name==='uPerson')state.pending=a===1?[x,y,z]:null;};
   if(k==='drawArrays')return(m,f,n)=>{if(state.pending){A(n>0&&n%3===0);state.draws.push(state.pending);state.pending=null;}};
   if(k==='getParameter')return(p)=>p===gl.MAX_VIEWPORT_DIMS?[4096,4096]:4096;
   if(k==='getExtension')return()=>null;
   if(k==='getAttribLocation')return(p,n)=>['aPos','aUV','aNormal','aColor','aKind','aAO','aBone'].indexOf(n);
   if(k==='getShaderParameter'||k==='getProgramParameter')return()=>true;
   if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;
   if(k.startsWith('create'))return()=>({});
   if(k.toUpperCase()===k)return values[k]??(values[k]=Object.keys(values).length+1);
   return()=>{};
 }});}
 return {get frame(){return frame;},gl,width:640,height:360,clientWidth:640,clientHeight:360,getContext:n=>n==='2d'?ct:n===(mode===2?'webgl2':'webgl')?gl:null,addEventListener(){},removeEventListener(){}};
}
const floor={x:0,y:-.09,z:1,w:20,h:.18,d:8,kind:'floor',color:'#b7bbb8'},wall=(floor,z=6,w=3.4,h=5)=>({x:0,y:1.55,z,w,h,d:.22,kind:'wall',floor,color:'#8b8b8b'}),
 cam=(floor,x=0)=>({floor,x,y:1.6,z:0,pitch:0,yaw:0}),pupil=(floor,x,z=12)=>({id:'qa-fictional-one',fictional:true,kind:'student',floor,x,y:0,z,yaw:Math.PI,walkPhase:0,walkBlend:0});
function world(level,extra=[],exterior=true){return {boxes:[{...floor,floor:level},...extra],npcs:[],rooms:[],signs:[],floorZones:[],...(exterior?{stair:{stacked:true},exterior:{prepare:w=>w}}:{})};}
function run(mode,w,quality,fn){const cv=canvas(mode),r=R.create(cv,w);r.setQuality(quality);r.setAdaptiveResolution?.(false);r.setReducedMotion(true);let t=0;
 function render(c,people){if(mode)cv.gl.draws=[];r.render(c,people,t+=.04);return {stats:r.getRenderStats(),frame:cv.frame,draws:mode?cv.gl.draws.slice():null};}
 try{fn(render,r);}finally{r.dispose();}}
function torsoPixels(p,c,im,b){A(im&&b&&im.width===b.width&&im.height===b.height);const W=im.width,H=im.height,k=H/(2*Math.tan(.99/2)),z=p.z-c.z,scale=k/z,x=W*.5+(p.x-c.x)*scale,y=H*.5+(c.y-p.y-1.10)*scale;let count=0;
 for(let j=Math.max(0,Math.floor(y-.6*scale));j<=Math.min(H-1,Math.ceil(y+.6*scale));j++)for(let i=Math.max(0,Math.floor(x-.48*scale));i<=Math.min(W-1,Math.ceil(x+.48*scale));i++){
  const q=(j*W+i)*4;if(Math.abs(im.data[q]-b.data[q])+Math.abs(im.data[q+1]-b.data[q+1])+Math.abs(im.data[q+2]-b.data[q+2])>30)count++;}
 return count;
}
let visibleFrames=0,hiddenFrames=0;
function visible(mode,render,c,p,label){const empty=render(c,[]),draw=render(c,[p]);A.equal(draw.stats.visibleActors,1,label+' actor should be submitted');if(mode){A.deepEqual(draw.draws,[[p.x,p.y,p.z]],label+' actual draw');A.equal(draw.stats.occludedActors,0,label+' false wall occlusion');}else A(torsoPixels(p,c,draw.frame,empty.frame)>0,label+' actual torso pixels');visibleFrames++;}
function hidden(mode,render,c,p,label){const empty=render(c,[]),draw=render(c,[p]);if(mode){A.equal(draw.stats.occludedActors,1,label+' real wall should cull');A.deepEqual(draw.draws,[],label+' no wasted actor draw');}else A.equal(torsoPixels(p,c,draw.frame,empty.frame),0,label+' actual wall depth must conceal actor');hiddenFrames++;}
for(const mode of [0,1,2])for(const q of ['eco','balanced','high']){
 // A previously invisible shell/inner layer was still treated as opaque by
 // WebGL actor occlusion, so the *same* fictional person vanished midway
 // through the walk. Both directions through layer selection are covered.
 for(const [active,inactive,exterior] of [[0,3,true],[3,0,true],[0,9,false]])run(mode,world(active,[wall(inactive)],exterior),q,render=>{
  for(const x of [-6,0,6,0])visible(mode,render,cam(active),pupil(active,x),`inactive layer mode=${mode} q=${q} active=${active} x=${x}`);
 });
 run(mode,world(0,[wall(0)]),q,render=>{
   visible(mode,render,cam(0),pupil(0,-6),'real wall edge');hidden(mode,render,cam(0),pupil(0,0),'real wall center');visible(mode,render,cam(0),pupil(0,6),'real wall edge return');
 });
}
// Do not introduce x-ray NPCs by removing the software path's old 45m cap:
// static depth and the shared far clipping plane still apply at 100+ meters.
for(const mode of [0,1,2]){
 run(mode,world(0,[],false),'high',render=>{
   visible(mode,render,cam(0),pupil(0,0,100),'unblocked distant actor');
   A.equal(render(cam(0),[pupil(0,0,155)]).stats.visibleActors,0,'beyond actual far clip');
 });
 run(mode,world(0,[wall(0,100,16,16)],false),'high',render=>hidden(mode,render,cam(0),pupil(0,0,115),'opaque distant wall'));
}
// At the boundary above a low opaque panel, a lifted/turning actor may
// become visible even though its resting body is concealed. Check that the
// enlarged animation envelope permits actual rendering on both paths.
const dancer={...pupil(0,0,8),id:'qa-fictional-dancer',kind:'teacher',celebrating:true,celebrateLeader:true,celebrateAge:1.47};
const scale=R.inspectCharacterMesh(dancer,.52).scale,top=1.6+(1.80*scale-1.6)*.5+.035;
const panel={...wall(0,4,4,top),y:top/2};
for(const mode of [0,1,2])run(mode,world(0,[panel],false),'high',(render,r)=>{
 r.setReducedMotion(false);const c=cam(0),empty=render(c,[]),a=render(c,[dancer]);A.equal(a.stats.visibleActors,1,'active envelope intersects view above panel');
 if(mode)A.deepEqual(a.draws,[[dancer.x,dancer.y,dancer.z]],'raised pose must reach depth test');
 else {let diff=0;const H=a.frame.height,W=a.frame.width;for(let i=0;i<Math.floor(H*.54)*W*4;i+=4)if(Math.abs(a.frame.data[i]-empty.frame.data[i])+Math.abs(a.frame.data[i+1]-empty.frame.data[i+1])+Math.abs(a.frame.data[i+2]-empty.frame.data[i+2])>30)diff++;
  A(diff>0,'animated actor contributes visible pixels above real panel');}
 visibleFrames++;
});
console.log(`PASS NPC rendering: ${visibleFrames} visible frames, ${hiddenFrames} truly blocked frames; Canvas pixel and WebGL1/2 submission checks.`);
