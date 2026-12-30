/* Offline renderer contract: real software pixels plus a strict resource recorder
 * for WebGL 1/2 setup, preference changes, context loss/restoration and disposal.
 * No downloads, school map, personal data or third-party assets. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../dist/renderer.js'),'utf8');
function load(media={matches:false}, extra={}){
  const box={matchMedia:()=>media, devicePixelRatio:1, performance, ...extra};
  vm.runInNewContext(source,box);return box.SchoolRenderer;
}
const floor={x:0,y:-.04,z:2,w:5,h:.08,d:5,color:'#728984',kind:'floor',floor:0};
const cam={x:0,y:1.55,z:0,pitch:.1,yaw:0,floor:0};
function cpuSurface(){
  const view={width:160,height:90,clientWidth:160,clientHeight:90};
  let frame=null, commits=0;
  const ct={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
    putImageData(img){frame=new Uint8ClampedArray(img.data);commits++;}};
  view.getContext=k=>k==='2d'?ct:null;
  return {view,pixels:()=>frame,commits:()=>commits};
}
{
 const media={matches:true}, hi=[];
 class Floats extends Float32Array{constructor(...a){super(...a);hi.push(this.length);}}
 const r=load(media,{Float32Array:Floats}),s=cpuSurface(),v=r.create(s.view,{boxes:[],signs:[]});
 assert.equal(v.mode,'Canvas 3D');v.render(cam);assert(s.pixels().length>0);
 assert(Math.max(...hi)<100000,'an empty sky must not bake a high-resolution floor');
 assert.equal(v.getReducedMotion(),true);media.matches=false;assert.equal(v.getReducedMotion(),false);
 v.setReducedMotion(true);assert(v.getReducedMotion());v.setReducedMotion(null);assert(!v.getReducedMotion());
 assert.equal(v.setQuality('wrong'),'balanced');assert.equal(v.setQuality('eco'),'eco');
 v.render(cam);const noon=s.pixels();v.setDaylight('08:00');v.render(cam);
 assert.notDeepEqual(noon,s.pixels(),'sky colour must follow the actual game time');
 assert.equal(v.setDaylight('not a time'),'08:00');
 const n=s.commits();v.dispose();v.dispose();v.render(cam);assert.equal(s.commits(),n);
}
{
 const badStaging={createElement:()=>({getContext:()=>null})};
 const r=load(undefined,{document:badStaging}),s=cpuSurface();
 const a=r.create(s.view,{boxes:[floor],physical:p=>({...p})});
 a.setReducedMotion(true);a.setQuality('high');
 a.render(null);assert.equal(s.commits(),0);
 a.render(cam,[null],0);const background=s.pixels();
 const actor={id:'figure',x:0,z:2.5,y:0,yaw:Math.PI};
 a.render(cam,[actor],0);const still=s.pixels();assert.notDeepEqual(still,background,'actor visible with the real Canvas rasterizer');
 a.render(cam,[{...actor,walkBlend:1,walkPhase:2}],.9);
 assert.deepEqual(still,s.pixels(),'reduced motion preserves a stable actor pose');
 a.dispose();
}
// This recorder checks GL ownership and the actual uniform arguments. It is not
// a GLSL compiler and does not stand in for a browser smoke test.
function recordingGL(){
 const allocated=new Map(), uniform=new Map(), shaders=[];
 let lost=false,serial=0,writes=0;
 const gl={MAX_TEXTURE_SIZE:1,MAX_RENDERBUFFER_SIZE:2,MAX_VIEWPORT_DIMS:3,FRAMEBUFFER_COMPLETE:4,
  COMPILE_STATUS:5,LINK_STATUS:6,VERTEX_SHADER:7,FRAGMENT_SHADER:8};
 gl.getParameter=k=>k===gl.MAX_VIEWPORT_DIMS?[1024,512]:1024;
 for(const kind of ['Buffer','Texture','Framebuffer','Renderbuffer','Program','Shader']){
   gl['create'+kind]=()=>{const id={kind,n:++serial}; allocated.set(id,kind);return id;};
   gl['delete'+kind]=id=>assert(allocated.delete(id),'deleted an unowned '+kind);
 }
 gl.shaderSource=(_,s)=>shaders.push(s);
 gl.getShaderParameter=gl.getProgramParameter=()=>true;
 gl.getAttribLocation=(_,s)=>['aPos','aUV','aNormal','aColor','aKind','aAO','aBone'].indexOf(s);
 gl.getUniformLocation=(_,s)=>s;
 for(const n of ['1f','2f','3f','4f','1i','2fv','3fv','4fv'])gl['uniform'+n]=(k,...v)=>uniform.set(k,v);
 gl.checkFramebufferStatus=()=>gl.FRAMEBUFFER_COMPLETE;
 gl.drawArrays=()=>{assert(!lost,'draw after context loss');writes++;};
 const prox=new Proxy(gl,{get:(g,k)=>k in g?g[k]:/^[A-Z_0-9]+$/.test(k)?-123:()=>{}});
 return {gl:prox,uniform,shaders,allocated,writes:()=>writes,lose(){lost=true;allocated.clear();},restore(){lost=false;}};
}
for(const type of ['webgl','webgl2']){
 const rec=recordingGL(),listeners=new Map(),view={width:2,height:2,clientWidth:160,clientHeight:90,
 getContext:k=>k===type?rec.gl:null,
 addEventListener:(name,f)=>listeners.set(name,f),removeEventListener:name=>listeners.delete(name)};
 const engine=load(), v=engine.create(view,{boxes:[floor],signs:[]});
 assert.equal(v.mode,type==='webgl'?'WebGL 1':'WebGL 2');
 v.render(cam);assert(rec.writes()>0);assert.equal(rec.uniform.get('uSkyDetail')[0],1);
 assert.equal(rec.uniform.get('uShadowStep')[0],1/1024);
 const original=rec.uniform.get('uAngles');v.render({...cam,yaw:cam.yaw+2*Math.PI});
 const wrapped=rec.uniform.get('uAngles');assert(wrapped.every((x,i)=>Math.abs(x-original[i])<1e-10));
 v.setReducedMotion(true);v.render(cam);assert.equal(rec.uniform.get('uSkyDetail')[0],0);
 view.clientWidth=16200;view.clientHeight=8500;v.resize();assert(view.width<=1024&&view.height<=512,'GPU viewport budget');
 const preloss=rec.writes();rec.lose();let handled=false;
 listeners.get('webglcontextlost')({preventDefault(){handled=true;}});v.render(cam);assert(handled);assert.equal(rec.writes(),preloss);
 rec.restore();listeners.get('webglcontextrestored')();v.render(cam);assert(rec.writes()>preloss);assert(v.getReducedMotion());
 assert(rec.shaders.some(s=>s.includes('vec3 ray=normalize(')),'sky uses a direction in world space');
 v.dispose();v.dispose();assert.equal(listeners.size,0);assert.equal(rec.allocated.size,0,'renderer leaks GL resources');
}
console.log('OK: Canvas pixels, sky and system preferences, stable reduced-motion pose, graceful 2D fallback, memory budget, both WebGL lifecycles.');
