/* Exact-pixel contact-shadow reuse + WebGL index-buffer VAO retention.
   No real roster, network, GPU dependency or source files beyond renderer.
   Optional RENDER_REUSE_BASELINE=/path/to/old/renderer.js compares every CPU frame. */
'use strict';
const A=require('node:assert/strict'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const root=process.argv[2]||path.resolve(__dirname,'../docs/renderer.js'),baseline=process.argv[3]==='baseline';
global.window=global;require(path.resolve(root));
const R=SchoolRenderer,W={rooms:[],floorZones:[],signs:[],npcs:[],boxes:[
 {kind:'floor',x:0,y:-.09,z:8,w:42,h:.18,d:40,color:'#c4d2cc'},
 {kind:'wall',x:-8,y:1.75,z:10,w:.18,h:3.5,d:38,color:'#dbe0dd'},
 {kind:'wall',x:5,y:1.5,z:20,w:16,h:3,d:.2,color:'#c2d0cb'},
 {kind:'furniture',x:0,y:.50,z:6,w:.8,h:1,d:.7,color:'#bda487'},
 {kind:'wall',x:1,y:1.75,z:32,w:8,h:3.5,d:.2,color:'#d8e0de'}
]};
function GL(mode){
 let base={attrs:{},ix:null},va=base,ab=null,serial=0;const en={},attrs=['aPos','aUV','aNormal','aColor','aKind','aAO','aBone'];
 const createVA=()=>({attrs:{},ix:null}),bindVA=v=>{va=v||base;},delVA=()=>{};
 const o={indexed:0,draws:0,binds:0,refs:0,vaoCount:0,
  getExtension(k){return mode==='oes'&&k==='OES_vertex_array_object'?{createVertexArrayOES:createVA,bindVertexArrayOES:bindVA,deleteVertexArrayOES:delVA}:null;},
  getParameter(k){return k===g.MAX_VIEWPORT_DIMS?[4096,4096]:4096;},getAttribLocation(p,n){return attrs.indexOf(n);},
  getProgramParameter:()=>1,getShaderParameter:()=>1,getUniformLocation:()=>0,checkFramebufferStatus(){return g.FRAMEBUFFER_COMPLETE;},
  createBuffer(){return {id:++serial,size:0};},createVertexArray:mode==='gl2'?createVA:undefined,bindVertexArray:bindVA,deleteVertexArray:delVA,
  bindBuffer(target,b){if(target===g.ARRAY_BUFFER)ab=b;else if(target===g.ELEMENT_ARRAY_BUFFER){va.ix=b;o.binds++;}},
  bufferData(target,d){const b=target===g.ARRAY_BUFFER?ab:va.ix;A.ok(b);b.size=d.byteLength;if(target===g.ELEMENT_ARRAY_BUFFER)b.indices=new Uint16Array(d);},
  vertexAttribPointer(slot,count,type,norm,stride,offset){va.attrs[slot]={buf:ab,stride,offset};},
  drawArrays(k,from,count){o.draws++;o.refs+=count;},
  drawElements(k,count,type,off){A.equal(type,g.UNSIGNED_SHORT);const ix=va.ix;A.ok(ix?.indices&&ix.indices.length>=count);const p=va.attrs[0];A.ok(p?.buf&&p.buf.size>=count/6*4*p.stride);o.draws++;o.indexed++;o.refs+=count;},
 };
 const g=new Proxy(o,{get(t,k){if(k in t)return t[k];if(k.toUpperCase()===k)return en[k]??(en[k]=Object.keys(en).length+1);if(k.startsWith('create'))return()=>({id:++serial});return()=>{};}});
 return g;
}
function canvas(mode='cpu',w=420,h=250){
 let image;const handlers=new Map(),gl=mode==='cpu'?null:GL(mode),ct={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData:im=>{image=im;},drawImage(){},fillText(){}};
 return {gl,get image(){return image;},width:w,height:h,clientWidth:w,clientHeight:h,getContext:n=>n==='2d'?ct:n===(mode==='gl2'?'webgl2':'webgl')?gl:null,addEventListener(n,f){handlers.set(n,f);},removeEventListener(n){handlers.delete(n);},fire(n){handlers.get(n)?.({preventDefault(){}});}};
}
const hashes=[],counts=[],p0={id:'anonymous-1',kind:'student',x:-.9,z:4,y:0,yaw:Math.PI,walkBlend:0,walkPhase:0,color:'#446972'},p1={...p0,id:'anonymous-2',x:.2,z:5,color:'#876941'},cam={x:0,y:1.6,z:0,yaw:0,pitch:-.08,floor:0};
for(const q of ['eco','balanced','high']){
 const c=canvas(),r=R.create(c,W);r.setQuality(q);r.setReducedMotion(true);r.setAdaptiveResolution?.(false);
 const run=(people,cc=cam,t=1)=>{r.render(cc,people,t);A.ok(c.image);const h=crypto.createHash('sha256').update(c.image.data).digest('hex');hashes.push(h);const s=r.getRenderStats();if(!baseline)counts.push([s.shadowRestamps,s.shadowReuses]);};
 run([p0,p1]);run([{...p0},{...p1}]);run([p0,p1],{...cam,x:.17});
 const moved={...p0,x:p0.x+.021};
 run([moved,p1]);run([{...moved,yaw:0},p1]);run([p1,moved]);run([moved]);r.setDaylight('15:40');run([moved]);run([{...moved}],cam,9);
 if(!baseline){const s=counts.slice(-9);A.deepEqual(s,[[1,0],[1,1],[1,2],[2,2],[2,3],[3,3],[4,3],[5,3],[5,4]],q+' exact invalidation/reuse');}
 r.dispose();
}
if(baseline){console.log(JSON.stringify(hashes));process.exit(0);}
if(process.env.RENDER_REUSE_BASELINE){const old=JSON.parse(cp.execFileSync(process.execPath,[__filename,path.resolve(process.env.RENDER_REUSE_BASELINE),'baseline'],{encoding:'utf8'}));A.deepEqual(old,hashes,'all 27 old/new raster hashes exact');}
const gpu=[];
for(const mode of ['gl1','oes','gl2']){
 const c=canvas(mode),r=R.create(c,W),g=c.gl;r.setQuality('eco');r.render(cam,[],0);g.draws=g.indexed=g.refs=g.binds=0;r.render(cam,[],1);const warm={draws:g.draws,indexed:g.indexed,refs:g.refs,binds:g.binds};A(warm.indexed>0);A.equal(warm.binds,mode==='gl1'?warm.indexed:0,'retained index binding policy');
 // A restored context configures and binds its own new VAOs before reuse.
 c.fire('webglcontextlost');c.fire('webglcontextrestored');g.draws=g.indexed=g.refs=g.binds=0;r.render(cam,[],2);A(g.indexed>0&&g.binds>=g.indexed);
 g.draws=g.indexed=g.refs=g.binds=0;r.render(cam,[],3);A.equal(g.refs,warm.refs);A.equal(g.draws,warm.draws);A.equal(g.binds,warm.binds);gpu.push({mode,...warm});r.dispose();
}
console.log(JSON.stringify({exactCpuHashes:hashes.length,baselineCompared:!!process.env.RENDER_REUSE_BASELINE,gpu,allTests:true},null,2));
