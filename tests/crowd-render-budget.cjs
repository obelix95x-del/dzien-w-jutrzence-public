/* Fictional 49-person concert, actual renderer paths and no personal data.
 * Tests workload bounds and visibility; timings are deliberately not asserted. */
'use strict';
const A=require('node:assert/strict'),path=require('node:path');
global.window=global;const root=process.argv[2]||path.resolve(__dirname,'../docs');
for(const f of ['character-profiles','face-material','character-head','character-body','concert-hall','concert-lighting','renderer'])require(path.join(root,f+'.js'));
const R=SchoolRenderer,W={boxes:[{floor:0,x:0,z:46.6,y:.35,w:39.6,h:.7,d:.2,kind:'wall',color:'#64778a'}],colliders:[{floor:0,x:0,z:46.6,w:39.6,d:.2}],signs:[],rooms:[],interactables:[],floorZones:[{id:0,minX:-20,maxX:20,minZ:0,maxZ:46.7,y:0}],npcs:[]};A(SchoolConcertHall.apply(W).active);
const actors=Array.from({length:49},(_,i)=>({id:'qa-anonymous-crowd-'+i,kind:'student',concertAudience:i>=37,fictional:true,x:-8.7+2.9*(i%7)+(Math.floor(i/7)%2)*.22,z:64.8+1.72*Math.floor(i/7),y:0,yaw:0,floor:0,walkBlend:0,walkPhase:0,dancing:true,celebrating:true,celebrateAge:1.3,celebrateDelay:i%4*.045}));
const cam={x:0,y:1.65,z:57.5,pitch:0,yaw:0,floor:0};
function canvas(mode){
 let frame,gl=null,ct={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(im){frame=new Uint8ClampedArray(im.data);},drawImage(){},fillText(){}};
 if(mode){
  const en={},state={draws:0,bytes:0,refs:0};gl=new Proxy(state,{get(o,k){if(k in o)return o[k];if(k==='createVertexArray'&&mode===1)return undefined;if(k==='drawArrays')return(m,f,n)=>{state.draws++;state.refs+=n;};if(k==='drawElements')return(m,n)=>{state.draws++;state.refs+=n;};
   if(k==='bufferData')return(t,d,h)=>{state.bytes+=d.byteLength;};
   if(k==='getParameter')return(p)=>p===gl.MAX_VIEWPORT_DIMS?[4096,4096]:4096;if(k==='getExtension')return()=>null;if(k==='getAttribLocation')return(p,n)=>['aPos','aUV','aNormal','aColor','aKind','aAO','aBone'].indexOf(n);
   if(k==='getProgramParameter'||k==='getShaderParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;
   if(k.startsWith('create')||k==='getUniformLocation')return()=>({});if(k.toUpperCase()===k)return en[k]??(en[k]=Object.keys(en).length+1);return ()=>{};}});
 }
 return {get frame(){return frame;},gl,width:640,height:360,clientWidth:640,clientHeight:360,getContext:k=>k==='2d'?ct:k===(mode===2?'webgl2':'webgl')?gl:null,addEventListener(){},removeEventListener(){}};
}
const results=[];
for(const mode of [0,1,2]){
 const c=canvas(mode),r=R.create(c,W);r.setAdaptiveResolution?.(false);
 for(const q of ['eco','balanced','high']){
   r.setQuality(q);r.render(cam,actors,1);const a=r.getRenderStats();A.equal(a.crowdActors,49);A(a.visibleActors>=40,'all in-view audience should remain present');A(a.crowdSimplified>=25,'distant rig budget applies');A(a.promotedActors<=1);
   if(mode===0){A(a.actorCacheBytes<=28*1024*1024);A(a.actorCacheCount<=64);A(a.actorTriangles<120000);const first=c.frame;r.render(cam,actors.map(p=>({...p,celebrateAge:2.4})),2);A.notDeepEqual(first,c.frame,'distant rig still animates');
    r.setReducedMotion(true);r.render(cam,actors,3);const still=c.frame;r.render(cam,actors,8);A.deepEqual(still,c.frame,'reduced crowd remains still');r.setReducedMotion(false);
   }else{A(c.gl.refs>0);}
   results.push([mode,q,a.visibleActors,a.crowdSimplified,a.actorCacheBytes||0]);
 }
 r.setQuality('eco');const near={...cam,z:64.1};for(let k=0;k<5;k++)r.render(near,actors,3+k/30);
 const d=r.getRenderStats();A(d.visibleActors>d.crowdSimplified,'nearest actors retain detailed meshes');
 r.render(cam,actors.slice(0,8),5);A.equal(r.getRenderStats().crowdActors,0,'ordinary small group unaffected');
 r.dispose();
}
console.log(JSON.stringify({results,allTests:true},null,2));
