/*
 * Deterministic production-player/renderer continuity checks in synthetic open
 * and partitioned spaces (not a real school). CPU assertions use the actual
 * software-rasterized image, not just draw counters; WebGL1 and WebGL2 use an
 * instrumented context to prove per-actor submission, not GPU pixels.
 * No document assets, speech, music, network, or real-person fixtures.
 * Reproduce against older code:
 *   SCHOOL_VISIBILITY_RENDERER=/path/to/old/renderer.js node tests/npc-visibility-regression.cjs
 */
'use strict';
const A=require('node:assert/strict'),path=require('node:path');
global.window=global;
const docs=path.resolve(__dirname,'../docs');
for (const name of ['character-profiles','face-material','character-head','character-body','player'])
 require(path.join(docs,name+'.js'));
require(path.resolve(process.env.SCHOOL_VISIBILITY_RENDERER||path.join(docs,'renderer.js')));
const R=SchoolRenderer;
const actor=(id,x,z,kind='student')=>({
 id:'qa-fiction-'+id,kind,fictional:true,x,y:0,z,floor:0,yaw:Math.PI,
 walkPhase:0,walkBlend:0,moveSpeed:0
});
const floor={x:0,y:-.09,z:38,w:35,d:100,h:.18,kind:'floor',floor:0,color:'#b9b9b9'};
const wall=(x,w)=>({x,y:2.5,z:6,h:5,w,d:.24,kind:'wall',floor:0,color:'#747b85'});
const world=({people=[],extra=[],hall=false}={})=>({
 boxes:[floor,...extra],colliders:extra.map(b=>({...b})),npcs:people,rooms:[],interactables:[],
 signs:[],floorZones:[{id:0,minX:-30,maxX:30,minZ:-10,maxZ:85,y:0}],
 start:{x:0,z:0,yaw:0},
 ...(hall?{concertHall:{bounds:{minX:-30,maxX:30,minZ:-10,maxZ:85,height:10}}}:{})
});
function canvas(mode,w=520,h=340){
 let frame,gl=null,ct={
  createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
  putImageData(im){frame={width:im.width,height:im.height,data:new Uint8ClampedArray(im.data)};},drawImage(){},fillText(){}
 };
 if(mode){
  const en={},state={draws:[],pending:null};
  gl=new Proxy(state,{get(o,k){
   if(k in o)return o[k];
   if(k==='createVertexArray'&&mode===1)return undefined;
   if(k==='uniform4f')return (loc,x,y,z,a)=>{
    if(loc?.name==='uPerson')state.pending=a===1?[x,y,z]:null;
   };
   if(k==='drawArrays')return (m,f,n)=>{
    if(state.pending){
     A(n>0&&n%3===0,'NPC must have nonempty triangle geometry');
     state.draws.push(state.pending);
     state.pending=null;
    }
   };
   if(k==='getParameter')return p=>p===gl.MAX_VIEWPORT_DIMS?[4096,4096]:4096;
   if(k==='getExtension')return()=>null;
   if(k==='getAttribLocation')return(p,n)=>['aPos','aUV','aNormal','aColor','aKind','aAO','aBone'].indexOf(n);
   if(k==='getProgramParameter'||k==='getShaderParameter')return()=>true;
   if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;
   if(k==='getUniformLocation')return (p,name)=>({name});
   if(k.startsWith('create'))return()=>({});
   if(k.toUpperCase()===k)return en[k]??(en[k]=Object.keys(en).length+1);
   return()=>{};
  }});
 }
 return {get frame(){return frame;},gl,width:w,height:h,clientWidth:w,clientHeight:h,
  getContext:k=>k==='2d'?ct:k===(mode===2?'webgl2':'webgl')?gl:null,addEventListener(){},removeEventListener(){}};
}
function launch(mode,W,quality,w=520,h=340){
 const cv=canvas(mode,w,h),r=R.create(cv,W);
 r.setAdaptiveResolution?.(false);
 r.setQuality(quality);r.setReducedMotion(true);
 return {cv,r,draw(cam,people,t){
  if(mode)cv.gl.draws=[];
  r.render(cam,people,t);
  return {stats:r.getRenderStats(),frame:cv.frame,draws:mode?cv.gl.draws.slice():null};
 }};
}
const look=(x=0,z=0,yaw=0,pitch=0)=>({x,y:1.6,z,yaw,pitch,floor:0});
function project(cam,p,y,W,H){
 const dx=p.x-cam.x,dz=p.z-cam.z,dy=(p.y||0)+y-cam.y,s=Math.sin(cam.yaw),c=Math.cos(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch);
 const d=dx*s+dz*c,side=dx*c-dz*s,depth=d*cp+dy*sp,k=H/(2*Math.tan(.99/2));
 return {x:W*.5+k*side/depth,y:H*.5-k*(dy*cp-d*sp)/depth,scale:k/depth,depth};
}
// Upper-body mask excludes contact shadows on the floor. No such shadow
// can make a missing model pass this assertion.
function changedBody(cam,p,im,empty){
 A(im&&empty&&im.width===empty.width&&im.height===empty.height);
 const W=im.width,H=im.height,c=project(cam,p,1.05,W,H),top=project(cam,p,1.7,W,H),bot=project(cam,p,.55,W,H);
 const left=Math.max(0,Math.floor(c.x-c.scale*.55)),right=Math.min(W-1,Math.ceil(c.x+c.scale*.55)),
  y0=Math.max(0,Math.floor(top.y)),y1=Math.min(H-1,Math.ceil(bot.y));let count=0;
 for(let y=y0;y<=y1;y++)for(let x=left;x<=right;x++){
  const i=(y*W+x)*4,d=im.data,e=empty.data;
  if(Math.abs(d[i]-e[i])+Math.abs(d[i+1]-e[i+1])+Math.abs(d[i+2]-e[i+2])>30)count++;
 }
 return count;
}
function submitted(draw,p){return draw.draws.some(a=>Math.abs(a[0]-p.x)<1e-6&&Math.abs(a[1]-p.y)<1e-6&&Math.abs(a[2]-p.z)<1e-6);}
const failures=[],stats={frames:0,verifiedBodies:0,minBodyPixels:Infinity,glSubmissions:0};
function check(ok,msg){if(!ok)failures.push(msg);}
function visibleAll(mode,h,cam,people,time,label){
 const old=h.draw(cam,[],time),curr=h.draw(cam,people,time);
 stats.frames++;
 check(curr.stats.visibleActors===people.length,label+' visibleActors '+curr.stats.visibleActors+' expected '+people.length);
 if(mode){
  for(const p of people){check(submitted(curr,p),label+' missing draw for '+p.id);stats.glSubmissions++;}
 }else{
  for(const p of people){
   const count=changedBody(cam,p,curr.frame,old.frame);
   check(count>=4,label+' absent raster body '+p.id+' ('+count+' pixels)');
   stats.minBodyPixels=Math.min(stats.minBodyPixels,count);stats.verifiedBodies++;
  }
 }
}
// A slight displacement/rotation crosses the original software-renderer
// 45m center-depth cut in clear view. One fixture at 62m proves the wider
// visible population cannot disappear simply because it is far away.
const people=[
 actor('left-near',-4.3,9,'teacher'),
 actor('left-far',-10.2,45.10),
 actor('center-near',0,12),
 actor('right-far',12.4,62,'adult'),
 actor('right-near',4.5,9)
];
const W=world({people});
for(const mode of [0,1,2])for(const q of ['eco','balanced','high']){
 const h=launch(mode,W,q);
 // First rendered frame, warm frames, both sides of 45m, small yaw and
 // head pitch. Actors are all comfortably inside the real viewport.
 for(let i=0;i<8;i++){
  const a=i/7,cam=look(.05*Math.sin(i),.48-.94*a,.09*Math.sin(i*.65),.027*Math.sin(i));
  visibleAll(mode,h,cam,people,1+i/30,`open mode=${mode} q=${q} frame=${i}`);
 }
 // Turning fully away is legitimate culling; returning must immediately
 // give back every actor, with no deferred-frame hole after LOD changes.
 h.draw(look(0,0,Math.PI),people,2);
 check(h.r.getRenderStats().visibleActors===0,`backfacing mode=${mode} q=${q}`);
 visibleAll(mode,h,look(),people,2+1/30,`return mode=${mode} q=${q}`);
 h.r.dispose();
}
// Dense venue crowd: forcing the budget to switch multiple cold/warm LODs
// must never drop an actor. A separate angular slot lets us check each
// actor's actual body in Canvas even after cache pressure and quality changes.
{
 const crowd=Array.from({length:21},(_,i)=>actor('crowd-'+i,(i-10)*1.13,18,i%5===0?'adult':'student'));
 const scene=world({people:crowd,hall:true});
 for(const mode of [0,1,2]){
  const h=launch(mode,scene,'eco',660,340);
  for(const [i,q] of ['eco','balanced','high','eco','high','balanced'].entries()){
   const cam=look(.11*Math.sin(i),.20*Math.cos(i),.022*Math.sin(i*.65),.017);
   h.r.setQuality(q);
   visibleAll(mode,h,cam,crowd,4+i/30,`crowd mode=${mode} q=${q} frame=${i}`);
   check(h.r.getRenderStats().crowdActors===crowd.length,'crowd workload path exercised');
  }
  h.r.dispose();
 }
}
// Single actor behind a doorway remains visible during lateral steps;
// neighbor stays behind a completely opaque panel and may be culled or
// submitted to the depth buffer. We assert its actual CPU pixels are absent.
{
 const gaps=[wall(-10.65,19.7),wall(10.65,19.7)],open=actor('doorway',0,15),hidden=actor('wall',4,15,'teacher');
 const room=world({people:[open,hidden],extra:gaps});
 for(const mode of [0,1,2]){
  const h=launch(mode,room,'balanced');
  for(let i=0;i<5;i++){
   const cam=look(-.29+.14*i,.08*Math.sin(i),.035*Math.sin(i));
   const b=h.draw(cam,[],i/30),a=h.draw(cam,[open,hidden],i/30);stats.frames++;
   check(a.stats.visibleActors>=1,'doorway model count '+mode+' '+i);
   if(mode){check(submitted(a,open),'doorway submission '+mode+' '+i);stats.glSubmissions++;}
   else{
    check(changedBody(cam,open,a.frame,b.frame)>=8,'doorway pixels '+i);
    check(changedBody(cam,hidden,a.frame,b.frame)===0,'opaque panel should hide actor '+i);
    stats.verifiedBodies+=2;
   }
  }
  h.r.dispose();
 }
}
// Real player state + renderer: no authored paths/routines can remove any
// of these five anonymous stationary actors while the player moves around.
{
 const events={addEventListener(){},removeEventListener(){}};
 const doc={...events,hidden:false,getElementById:()=>null,defaultView:{...events,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
 const p=SchoolPlayer.create({...events,ownerDocument:doc},W,{canInput:()=>true,reducedMotion:true});
 const ids=p.npcs.map(n=>n.id),state=p.npcs.map(n=>[n.id,n.x,n.y,n.z]),h=launch(1,W,'eco');
 for(let i=0;i<18;i++){
  p.update(1/30,true);
  check(p.npcs.length===ids.length&&p.npcs.every((a,k)=>a.id===ids[k]&&[a.x,a.y,a.z].every(Number.isFinite)),'player actor roster continuity '+i);
  if(i%3===0){
   check(p.setRoom(.05*Math.sin(i),.18*Math.cos(i),.03*Math.sin(i)),'player camera pose accepted');
   visibleAll(1,h,{...p.camera,pitch:p.camera.pitch||0},p.npcs,2+i/30,'player/renderer '+i);
  }
 }
 A.deepEqual(p.npcs.map(n=>[n.id,n.x,n.y,n.z]),state,'stationary NPCs cannot move/teleport on player-only camera actions');
 p.dispose();h.r.dispose();
}
console.log(JSON.stringify({frames:stats.frames,verifiedBodies:stats.verifiedBodies,minBodyPixels:stats.minBodyPixels,glSubmissions:stats.glSubmissions,failures:failures.length,examples:failures.slice(0,12)}));
A.equal(failures.length,0,'NPC visibility regression: '+failures.slice(0,8).join('; '));
