/* Local stage lighting regression via exact module and renderer entry.
 * No external/private data. Canvas raster is actual; GL adapter audits calls.
 */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;const root=process.argv[2]||path.resolve(__dirname,'../docs');
require(path.join(root,'concert-lighting.js'));require(path.join(root,'renderer.js'));
const L=SchoolConcertLighting,R=SchoolRenderer;
const hall={rooms:[{id:'party-hall',x:0,z:70.4,w:32,d:30.8}],concertHall:{roomId:'party-hall'},boxes:[
 {kind:'floor',x:0,z:70.4,y:-.09,w:32,d:30.8,h:.18,color:'#252e43',floor:0},
 {kind:'floor',x:0,z:81.75,y:.525,w:20,d:6.1,h:1.05,color:'#303951',floor:0},
 {kind:'wall',x:0,z:85.7,y:4.3,w:32,d:.2,h:8.6,color:'#28364c',floor:0},
 {kind:'wall',x:-15.9,z:70.4,y:4.3,w:.2,d:30.8,h:8.6,color:'#253247',floor:0},
 {kind:'wall',x:15.9,z:70.4,y:4.3,w:.2,d:30.8,h:8.6,color:'#253247',floor:0},
 {kind:'roof',x:0,z:70.4,y:8.6,w:32,d:30.8,h:.18,color:'#253247',floor:0}
],npcs:[],signs:[],floorZones:[]};
const cam={x:0,y:1.6,z:63,yaw:0,pitch:.10,floor:0};
const l=L.create(hall);assert.equal(L.create({...hall,rooms:[]}).frame(cam,.5,2),null);assert.equal(l.frame({...cam,z:20},.5,2),null);assert.equal(l.frame({...cam,floor:1},.5,2),null);
const triangles=[];
for(let q=0;q<3;q++){
 const a=l.frame(cam,1,q),b=l.frame(cam,1.001,q);assert.equal(a,b,'bounded cue update reused');
 assert.equal(a.beams,[2,3,5][q]);assert.equal(a.mesh.length,a.triangles.length*21);assert(a.triangles.length<=256);assert(a.mesh.every(Number.isFinite));
 assert.notDeepEqual(a.mesh,l.frame(cam,2,q).mesh);assert.deepEqual(l.frame(cam,3,q,true).mesh,l.frame(cam,19,q,true).mesh);
 triangles.push(a.triangles.length);
}
l.setActive(false);assert.deepEqual(l.frame(cam,2,2).mesh,l.frame(cam,42,2).mesh);l.setActive(true);assert.notDeepEqual(l.frame(cam,2,2).mesh,l.frame(cam,42,2).mesh);
function canvas(mode){
 let frame,gl=null,ct={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(im){frame=new Uint8ClampedArray(im.data);},drawImage(){},fillText(){}};
 if(mode){
  const en={},state={draws:0,bytes:0,uploads:0,changes:[],blend:false,writes:true};gl=new Proxy(state,{get(o,k){if(k in o)return o[k];if(k==='createVertexArray'&&mode===1)return undefined;if(k==='drawArrays'||k==='drawElements')return()=>state.draws++;
   if(k==='bufferData')return(t,d,h)=>{state.uploads++;state.bytes+=d.byteLength;};
   if(k==='enable')return e=>{if(e===gl.BLEND)state.blend=true;};if(k==='disable')return e=>{if(e===gl.BLEND)state.blend=false;};if(k==='depthMask')return v=>{state.writes=v;state.changes.push(v);};
   if(k==='getParameter')return(p)=>p===gl.MAX_VIEWPORT_DIMS?[4096,4096]:4096;if(k==='getExtension')return()=>null;if(k==='getAttribLocation')return(p,n)=>['aPos','aUV','aNormal','aColor','aKind','aAO','aBone'].indexOf(n);
   if(k==='getProgramParameter'||k==='getShaderParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;
   if(k.startsWith('create')||k==='getUniformLocation')return()=>({});if(k.toUpperCase()===k)return en[k]??(en[k]=Object.keys(en).length+1);return ()=>{};}});
 }
 return {get frame(){return frame;},gl,width:350,height:250,clientWidth:350,clientHeight:250,getContext:k=>k==='2d'?ct:k===(mode===2?'webgl2':'webgl')?gl:null,addEventListener(){},removeEventListener(){}};
}
const delta=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>15)n++;return n;};
const c=canvas(0),r=R.create(c,hall),plain=canvas(0),other=R.create(plain,{...hall,concertHall:null,rooms:[]}),changes=[];
r.setAdaptiveResolution?.(false);other.setAdaptiveResolution?.(false);
for(const q of ['eco','balanced','high']){
 r.setQuality(q);other.setQuality(q);r.setConcertActive(true);other.setConcertActive(true);r.render(cam,[],1);const a=c.frame;assert(r.getRenderStats().concertTriangles>0);
 r.render(cam,[],2);const b=c.frame;assert(delta(a,b)>30,q+': beams animate actual pixels');other.render(cam,[],1);assert(delta(a,plain.frame)>70,q+': effects add visible pixels');
 r.setReducedMotion(true);r.render(cam,[],3);const n=c.frame;r.render(cam,[],7);assert.deepEqual(n,c.frame,'reduced cue visibly static');
 r.setReducedMotion(false);r.setConcertActive(false);r.render(cam,[],1);assert.equal(r.getRenderStats().concertTriangles,0,'daily gym hides event beams');const idle=c.frame;r.render(cam,[],5);assert.deepEqual(idle,c.frame,'daily gym is static');r.setConcertActive(true);
 r.render({...cam,z:20},[],1);assert.equal(r.getRenderStats().concertTriangles,0);other.render({...cam,z:20},[],1);assert.deepEqual(c.frame,plain.frame,'outside hall pixel-identical');
 changes.push([q,delta(a,b)]);
}
r.dispose();other.dispose();
for(let mode=1;mode<=2;mode++){
 const c=canvas(mode),g=c.gl,r=R.create(c,hall);r.setQuality('eco');r.setConcertActive(true);r.render(cam,[],1);assert.equal(r.getRenderStats().concertTriangles,triangles[0]);assert.deepEqual(g.changes.slice(-2),[false,true]);assert.equal(g.blend,false);assert.equal(g.writes,true);
 g.draws=g.bytes=g.uploads=0;r.render(cam,[],1.001);assert.equal(g.uploads,0,'cached cue no uploads');const draws=g.draws;g.draws=0;r.render(cam,[],1.12);assert.equal(g.draws,draws,'no draw count growth');assert.equal(g.uploads,1);assert(g.bytes<32768);
 r.render({...cam,z:20},[],3);assert.equal(r.getRenderStats().concertTriangles,0);r.dispose();
}
console.log(JSON.stringify({triangles,changes,allTests:true},null,2));
