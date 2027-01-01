/* Fictional rectangular scene proving conservative opaque hall-wall culling.
 * No real layouts, actor identities, data or network. Optional exact old
 * raster comparison: HALL_VISIBILITY_BASELINE=/path/to/old/renderer.js. */
'use strict';
const A=require('node:assert/strict'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),file=process.argv[2]||path.resolve(__dirname,'../docs/renderer.js'),baseline=process.argv[3]==='baseline';
global.window=global;require(path.resolve(file));
const R=SchoolRenderer,tag='concert-hall-test',wall=(x,y,z,w,h,d)=>({x,y,z,w,h,d,kind:'wall',floor:0,color:'#334158',eventDecor:tag}),external=(x,y,z,w,h,d,color='#a5baa2')=>({x,y,z,w,h,d,kind:'wall',floor:0,color});
const W={concertHall:{roomId:'party-hall',bounds:{minX:-10,maxX:10,minZ:0,maxZ:20,height:8.6}},rooms:[],floorZones:[],signs:[],npcs:[],boxes:[
 {kind:'floor',x:0,y:-.09,z:0,w:64,h:.18,d:90,color:'#c4d2cc'},
 wall(-5.65,4,0,8.7,8,.24),wall(5.65,4,0,8.7,8,.24), // real doorway gap in invented wall
 wall(-10,4,10,.24,8,20),wall(10,4,10,.24,8,20),
 external(-23,2,-23,3,4,3),external(23,2,-23,3,4,3), // wholly behind panels
 external(.05,1.3,-26,.6,2.4,.5,'#c24e52'), // visible through the gap
 external(2.4,18,-22,3,3,3,'#e6c34c'), // may be visible through open air
 {kind:'light',x:-4,y:3,z:10,w:1,h:.2,d:.2,color:'#8ec4ef',eventDecor:tag} // hall group never skipped
]};
function canvas(mode,w=480,h=300){
 let frame,gl=null,ct={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(im){frame=new Uint8ClampedArray(im.data);},drawImage(){},fillText(){}};
 if(mode){const en={},o={draws:0,refs:0};gl=new Proxy(o,{get(t,k){if(k in t)return t[k];if(k==='createVertexArray'&&mode===1)return undefined;if(k==='drawArrays')return(m,f,n)=>{t.draws++;t.refs+=n;};if(k==='drawElements')return(m,n)=>{t.draws++;t.refs+=n;};if(k==='getParameter')return(p)=>p===gl.MAX_VIEWPORT_DIMS?[4096,4096]:4096;if(k==='getExtension')return()=>null;if(k==='getAttribLocation')return(p,n)=>['aPos','aUV','aNormal','aColor','aKind','aAO','aBone'].indexOf(n);if(k==='getProgramParameter'||k==='getShaderParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;if(k.startsWith('create')||k==='getUniformLocation')return()=>({});if(k.toUpperCase()===k)return en[k]??(en[k]=Object.keys(en).length+1);return ()=>{};}});}
 return {get frame(){return frame;},gl,width:w,height:h,clientWidth:w,clientHeight:h,getContext:k=>k==='2d'?ct:k===(mode===2?'webgl2':'webgl')?gl:null,addEventListener(){},removeEventListener(){}};
}
const cams=[
 ['inside',{x:0,y:1.6,z:12,yaw:Math.PI,pitch:0,floor:0}],
 ['door-near',{x:-5,y:1.6,z:.18,yaw:Math.PI,pitch:0,floor:0}],
 ['door-gap',{x:0,y:1.6,z:.45,yaw:Math.PI,pitch:0,floor:0}],
 ['outside',{x:0,y:1.6,z:-1,yaw:0,pitch:0,floor:0}],
 ['open-roof',{x:1,y:1.6,z:12,yaw:Math.PI,pitch:1.05,floor:0}],
 ['other-floor',{x:0,y:1.6,z:12,yaw:Math.PI,pitch:0,floor:1}]
];
const hashes=[],metrics=[];
for(const mode of (baseline?[0]:[0,1,2]))for(const q of ['eco','balanced','high']){
 const cv=canvas(mode),r=R.create(cv,W);r.setAdaptiveResolution?.(false);r.setQuality(q);r.setReducedMotion(true);
 for(const [id,cam] of cams){r.render(cam,[],1);const s=r.getRenderStats();if(mode===0)hashes.push(crypto.createHash('sha256').update(cv.frame).digest('hex'));
  if(!baseline){if(id==='inside')A(s.occludedWorldBatches>=2,'two fully hidden exterior batches should be culled');
   if(['door-near','door-gap','outside','other-floor'].includes(id))A.equal(s.occludedWorldBatches,0,id+' conservative fallback');
   metrics.push([mode,q,id,s.occludedWorldBatches]);}
 }
 r.dispose();
}
if(baseline){console.log(JSON.stringify(hashes));process.exit(0);}
for(const w of [{...W,concertHall:null},{...W,concertHall:{...W.concertHall,bounds:{...W.concertHall.bounds,height:undefined}}},{...W,boxes:W.boxes.map(b=>({...b,eventDecor:undefined}))},{...W,boxes:W.boxes.map(b=>({...b,transparent:true}))}]){const cv=canvas(1),r=R.create(cv,w);r.setQuality('eco');r.render(cams[0][1],[],1);A.equal(r.getRenderStats().occludedWorldBatches,0,'missing venue metadata must fall back');r.dispose();}
if(process.env.HALL_VISIBILITY_BASELINE){const old=JSON.parse(cp.execFileSync(process.execPath,[__filename,path.resolve(process.env.HALL_VISIBILITY_BASELINE),'baseline'],{encoding:'utf8'}));A.deepEqual(hashes,old,'all synthetic old/new raster frames exactly equal');}
console.log(JSON.stringify({exactCpuHashes:hashes.length,baselineCompared:!!process.env.HALL_VISIBILITY_BASELINE,metrics,allTests:true},null,2));
