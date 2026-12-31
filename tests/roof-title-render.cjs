/* Transient roof text regression via production renderer, real Canvas raster,
 * counting GL dispatch, actual authored letter geometry from tested module.
 * No accounts, private data, network or browser dependency. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;const root=process.argv[2]||path.resolve(__dirname,'../docs');require(path.join(root,'concert-roof-sign.js'));require(path.join(root,'renderer.js'));
const R=SchoolRenderer,S=SchoolConcertRoofSign;
const hall={concertHall:{roomId:'party-hall',bounds:{minX:-16,maxX:16,minZ:55,maxZ:85.8,height:8.6}},rooms:[{id:'party-hall',x:0,z:70.4,w:32,d:30.8}],boxes:[
 {kind:'floor',x:0,z:30,y:-.09,w:70,d:100,h:.18,color:'#515a70',floor:0},
 {kind:'wall',x:0,z:55,y:3.55,w:32,d:.2,h:7.1,color:'#303b50',floor:0},
 {kind:'roof',x:0,z:70.4,y:7.25,w:32,d:30.8,h:.18,color:'#34445a',floor:0}
],npcs:[],signs:[],floorZones:[]};
const title=S.create(hall);assert.equal(title.text,'Sylwester z Dwójką');assert(title.boxes.length>50);assert(!hall.boxes.some(b=>b.concertRoofSign));
function canvas(mode){
 let frame,gl=null,ct={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(im){frame=new Uint8ClampedArray(im.data);},drawImage(){},fillText(){}};
 if(mode){
  const en={},state={draws:0,bytes:0,uploads:0};gl=new Proxy(state,{get(o,k){if(k in o)return o[k];if(k==='createVertexArray'&&mode===1)return undefined;if(k==='drawArrays'||k==='drawElements')return()=>state.draws++;
   if(k==='bufferData')return(t,d,h)=>{state.uploads++;state.bytes+=d.byteLength;};
   if(k==='getParameter')return(p)=>p===gl.MAX_VIEWPORT_DIMS?[4096,4096]:4096;if(k==='getExtension')return()=>null;if(k==='getAttribLocation')return(p,n)=>['aPos','aUV','aNormal','aColor','aKind','aAO','aBone'].indexOf(n);
   if(k==='getProgramParameter'||k==='getShaderParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;
   if(k.startsWith('create')||k==='getUniformLocation')return()=>({});if(k.toUpperCase()===k)return en[k]??(en[k]=Object.keys(en).length+1);return ()=>{};}});
 }
 return {get frame(){return frame;},gl,width:540,height:340,clientWidth:540,clientHeight:340,getContext:k=>k==='2d'?ct:k===(mode===2?'webgl2':'webgl')?gl:null,addEventListener(){},removeEventListener(){}};
}
const cam={x:0,y:1.6,z:27,yaw:0,pitch:.26,floor:0},away={...cam,yaw:Math.PI};
const delta=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>15)n++;return n;};
const c=canvas(0),r=R.create(c,hall),plain=canvas(0),other=R.create(plain,{...hall,concertHall:null}),changes=[];
r.setAdaptiveResolution?.(false);other.setAdaptiveResolution?.(false);
for(const q of ['eco','balanced','high']){
 r.setQuality(q);other.setQuality(q);r.render(cam,[],1);const off=c.frame;assert.equal(r.getRenderStats().concertTitleActive,false);assert.equal(r.getRenderStats().concertTitleTriangles,0);other.render(cam,[],1);assert.deepEqual(off,plain.frame,'off exact');
 r.setConcertTitleActive(true);r.render(cam,[],1);const a=c.frame;assert(r.getRenderStats().concertTitleTriangles>0);assert(delta(off,a)>100,'title visibly appears');
 r.render(cam,[],3);const b=c.frame;assert(delta(a,b)>100,'title animates real pixels');changes.push([q,delta(off,a),delta(a,b)]);
 r.setReducedMotion(true);r.render(cam,[],1);const aa=c.frame;r.render(cam,[],7);assert.deepEqual(aa,c.frame,'reduced title static');
 r.setReducedMotion(false);r.render(away,[],1);assert.equal(r.getRenderStats().concertTitleTriangles,0,'behind camera culled');
 r.setConcertTitleActive(false);r.render(cam,[],1);assert.deepEqual(c.frame,off,'off removes all sign geometry');
}
r.dispose();other.dispose();
for(let mode=1;mode<=2;mode++){
 const c=canvas(mode),g=c.gl,r=R.create(c,hall);r.setQuality('eco');r.render(cam,[],1);assert.equal(r.getRenderStats().concertTitleTriangles,0);g.draws=g.bytes=g.uploads=0;r.render(cam,[],1.2);const ordinary=g.draws;assert.equal(g.uploads,0);
 r.setConcertTitleActive(true);g.draws=g.bytes=g.uploads=0;r.render(cam,[],1.2);assert.equal(r.getRenderStats().concertTitleTriangles,title.boxes.length*12);assert.equal(g.draws,ordinary+1,'one title batch');
 g.draws=g.bytes=g.uploads=0;r.render(cam,[],4);assert.equal(g.uploads,0,'no dynamic title uploads');assert.equal(g.draws,ordinary+1);
 r.setConcertTitleActive(false);g.draws=g.uploads=0;r.render(cam,[],4);assert.equal(g.draws,ordinary);assert.equal(g.uploads,0);assert.equal(r.getRenderStats().concertTitleTriangles,0);r.dispose();
}
console.log(JSON.stringify({boxes:title.boxes.length,triangles:title.boxes.length*12,changes,allTests:true},null,2));
