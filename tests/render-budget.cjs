/* Regression for the actual renderer entry: no network, accounts or GPU required.
   GL adapter audits indexed ranges, VAO state and submissions; Canvas really rasterizes.
   It verifies structural workload (not player FPS or driver speed). */
'use strict';
const a=require('node:assert/strict'),path=require('node:path');
global.window=global;
const root=process.env.SCHOOL_DIST||path.join(__dirname,'../docs');
for(const f of ['faculty','world','character-profiles','face-material','character-head','character-body','renderer'])require(path.resolve(root,f+'.js'));
const R=SchoolRenderer,W=SchoolWorld;
function GL(v){
 const en=new Map(), uniform={}, attrs=['aPos','aUV','aNormal','aColor','aKind','aAO','aBone'];
 let ab=null,va={attrs:{},ix:null},base=va,states=new Map(),serial=0;
 const o={submissions:0,indexed:0,triangles:0,uploads:0,lost:false,atlasSizes:[],getExtension(){return null;},
 getParameter(k){return k===g.MAX_VIEWPORT_DIMS?[4096,4096]:4096;},getAttribLocation(p,n){return attrs.indexOf(n);},getProgramParameter:()=>1,getShaderParameter:()=>1,
 getUniformLocation:()=>uniform,checkFramebufferStatus(){return g.FRAMEBUFFER_COMPLETE;},
 createBuffer(){return {id:++serial,size:0};},createVertexArray:v===2?()=>({attrs:{},ix:null}):undefined,
 bindVertexArray(x){va=x||base;},bindBuffer(target,b){if(target===g.ARRAY_BUFFER)ab=b;else if(target===g.ELEMENT_ARRAY_BUFFER)va.ix=b;},
 bufferData(target,data){const b=target===g.ARRAY_BUFFER?ab:va.ix;a.ok(b);b.size=data.byteLength;
  if(target===g.ELEMENT_ARRAY_BUFFER)b.indices=new Uint16Array(data);this.uploads+=b.size;},
 vertexAttribPointer(slot,count,type,norm,stride,offset){va.attrs[slot]={buf:ab,stride,offset};},
 texImage2D(...xs){if(xs.length===9)o.atlasSizes.push(xs[3]);},
 drawArrays(k,from,count){o.submissions++;o.triangles+=count/3;a.ok(count>=0);},
 drawElements(k,count,type,off){a.equal(type,g.UNSIGNED_SHORT);const ix=va.ix;a.ok(ix&&ix.indices&&ix.indices.length>=count);a.equal(off,0);const pos=va.attrs[0];a.ok(pos?.buf);a.ok(count===0||count/6*4*pos.stride<=pos.buf.size,'indices exceed vertex buffer');o.submissions++;o.indexed++;o.triangles+=count/3;},
 };
 const g=new Proxy(o,{get(t,k){if(k in t)return t[k];if(k.toUpperCase()===k){if(!en.has(k))en.set(k,en.size+1);return en.get(k);}
 if(k.startsWith('create'))return()=>({id:++serial});return()=>{};}});
 return g;
}
function canvas(mode,w=192,h=116){
 let image;const handlers=new Map(),gl=mode?GL(mode):null,ct={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData:im=>{image=im;},drawImage(){},fillText(){}};
 return {gl,get image(){return image;},width:w,height:h,clientWidth:w,clientHeight:h,getContext:n=>n==='2d'?ct:n===(mode===2?'webgl2':'webgl')?gl:null,addEventListener(n,f){handlers.set(n,f);},removeEventListener(n){handlers.delete(n);},fire(n){handlers.get(n)?.({preventDefault(){}});}};
}
const room={boxes:[{kind:'floor',x:0,y:-.09,z:8,w:32,h:.18,d:40,color:'#c4d2cc'},{kind:'wall',x:0,y:1.75,z:6,w:12,h:3.5,d:.2,color:'#c88975'}],signs:[],floorZones:[],rooms:[],npcs:[]};
const cam={x:0,y:1.55,z:0,pitch:0,yaw:0,floor:0};
for(const mode of [1,2]){
 const c=canvas(mode),r=R.create(c,room),g=c.gl;
 a.equal(r.mode,'WebGL '+mode);a.equal(r.getRenderStats().shadowSize,1);a.equal(g.submissions,0);
 const actor={...W.npcs[0],x:0,z:13,y:0,floor:0},visible={...W.npcs[1],x:0,z:2.7,y:0,floor:0};
 r.setQuality('eco');r.render(cam,[actor,visible],0);let q=r.getRenderStats();
 a.equal(q.visibleActors,1);a.equal(q.occludedActors,1);a.ok(g.indexed>0);a.equal(q.shadowSize,1);a.deepEqual(g.atlasSizes,[1]);
 const before=g.submissions;let t=0;for(let i=0;i<70;i++)r.render(cam,[],t+=.06);
 a.ok(r.getRenderStats().scale<1);a.ok(g.submissions>before);const idle=r.getRenderStats().scale;r.render(cam,[],t+=20);a.equal(r.getRenderStats().scale,idle);
 r.setAdaptiveResolution(false);r.render(cam,[],t+=.05);a.equal(r.getRenderStats().scale,1);
 r.setAdaptiveResolution(true);r.setQuality('balanced');r.render(cam,[],t+=.016);a.equal(r.getRenderStats().shadowSize,512);
 r.setQuality('high');for(let i=0;i<42;i++)r.render(cam,[],t+=.06);a.equal(r.getRenderStats().scale,1);a.equal(r.getRenderStats().adaptive,false);
 const portrait={...visible,galleryPreview:true,galleryFinePortrait:true};r.render(cam,[portrait],0);const fine=r.getRenderStats().worldAndActorTriangles;
 r.setQuality('eco');r.render(cam,[portrait],0);a.equal(r.getRenderStats().worldAndActorTriangles,fine);
 r.render(cam,[{...portrait,galleryFinePortrait:false}],0);a.ok(r.getRenderStats().worldAndActorTriangles<fine,'Eco and static portrait are distinct detail tiers');
 c.fire('webglcontextlost');a.equal(r.mode,'Utracono kontekst 3D');c.fire('webglcontextrestored');r.render(cam,[actor],0);a.equal(r.getRenderStats().occludedActors,1);r.dispose();
}
const c=canvas(0),r=R.create(c,room);a.equal(r.mode,'Canvas 3D');
for(const quality of ['eco','balanced','high']){r.setQuality(quality);r.render(cam,[],0);const colors=new Set(new Uint32Array(c.image.data.buffer));a.ok(colors.size>18,quality+': actual CPU pixels');a.equal(r.getRenderStats().adaptive,quality!=='high');}
r.setAdaptiveResolution(false);r.setQuality('eco');a.equal(r.getRenderStats().adaptive,false);r.dispose();
console.log('PASS: WebGL1 + WebGL2 indexed batches, wall occlusion, WebGL context restore, Eco shadow budget, adaptive resolution, static portrait, 3 quality levels and actual Canvas pixels.');
