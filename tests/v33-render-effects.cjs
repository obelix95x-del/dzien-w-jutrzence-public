// Orthogonal to render-actor-envelope.cjs: the native K trio's bend adds an
// inward X displacement before the normal arm rotations. Bound the full
// continuous interval, not just a collection of hand-picked poses.
// With --browser, prove that all three actual raster backends show the same
// lifecycle (not identical shading): birth, floor dwell, expiry and reset.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const mods=['faculty','world','character-profiles','face-material','character-head','character-body','renderer','render-visibility'];
const file=name=>path.resolve(__dirname,'../dist',name+'.js');
global.window=global;for(const m of mods)require(file(m));
const k=SchoolWorld.npcs.find(n=>n.id==='student-k'),R=SchoolRenderer;
const cap=SchoolRenderVisibility.ENVELOPE;let shifted=0,maxRadius=0;
for(const detail of [.52,.83,1.34]){
 const {mesh,profile}=R.inspectCharacterMesh(k,detail);assert.equal(profile.accessory,'snacks');
 for(let i=0;i<mesh.length;i+=12){
  if(mesh[i+11]!==4)continue;const [x,y,z]=mesh.slice(i,i+3);
  const a=Math.max(0,Math.min(1,(1.37-y-.10)/.40)),d=.35*a*a*(3-2*a);
  const xx=Math.max(Math.abs(x),Math.abs(x-d)); // all bites in [0,1]
  const radial=Math.hypot(y-1.115,z)+Math.abs(1.115-1.37),radius=Math.hypot(xx,radial);
  assert(radius<=cap.r && 1.37-radial-.165>=cap.bottom && 1.37+radial+.118<=cap.top);
  if(d>0)shifted++;maxRadius=Math.max(radius,maxRadius);
 }
}
assert(shifted>100);const bite=(p,t)=>R.inspectCosmeticMotion(p,t,false)[0];
assert(bite(k,2.3)>.99&&bite(k,0)<.13);
for(const n of [0,.5,2.3,8.5])assert.equal(bite({...k,nativeSnackDemo:true,snackTime:.1},n),bite(k,.1));
assert.equal(bite({...k,snackKind:'burger'},2.3),0);
assert.equal(bite({...k,nativeSnackDemo:false},0),bite({...k,nativeSnackDemo:false},99));
console.log(JSON.stringify({nativeTrioRightArmVertices:shifted,radiusCeiling:maxRadius,cap:cap.r}));
if(!process.argv.includes('--browser'))return;
const {chromium}=require('playwright-core');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{for(const kind of ['webgl2','webgl','2d']){
  const page=await browser.newPage({viewport:{width:360,height:320},reducedMotion:'no-preference'});const errors=[],requests=[];
  await page.route(/https?:.*/,r=>{requests.push(r.request().url());return r.abort();});
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.setContent('<canvas style="width:360px;height:320px"></canvas>');for(const m of mods)await page.addScriptTag({path:file(m)});
  const result=await page.evaluate(kind=>{
   const canvas=document.querySelector('canvas'),orig=canvas.getContext.bind(canvas);let ctx;
   canvas.getContext=(k,...args)=>k===kind?(ctx=orig(k,...args)):null;
   const source=SchoolWorld.npcs.find(p=>p.id==='student-bolek');
   const n={...source,x:0,y:0,z:0,floor:0,yaw:0,walkBlend:0,walkPhase:0};
   const world={boxes:[{kind:'floor',x:0,y:-.04,z:0,w:8,h:.08,d:8,color:'#d7d9d4',floor:0}],signs:[],npcs:[n],rooms:[],floorZones:[]};
   const e=SchoolRenderer.create(canvas,world),mode=e.mode;e.setQuality('high');e.setReducedMotion(false);
   const cam={x:.4,y:.56,z:1.55,yaw:Math.PI,pitch:-.42,floor:0},away={...n,x:35};
   function pixels(src,t){
    e.render(cam,[src],t);
    if(kind==='2d')return ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const out=new Uint8Array(canvas.width*canvas.height*4);ctx.readPixels(0,0,canvas.width,canvas.height,ctx.RGBA,ctx.UNSIGNED_BYTE,out);
    if(ctx.getError()!==ctx.NO_ERROR)throw Error('GL error');return out;
   }
   function diff(a,b){if(a.length!==b.length)throw Error('mismatched render dimensions');let count=0;for(let i=0;i<a.length;i+=4){if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>6)count++;}return count;}
   // Move the source well outside the view; only its first detached slip
   // remains. Comparing to a later identical view isolates it from the actor.
   pixels(n,0);const landed=pixels(away,1.2),still=pixels(away,3.8),expired=pixels(away,5.2);
   e.setReducedMotion(true);const reduced=pixels(away,5.5);e.setReducedMotion(false);
   const gallery={...n,galleryPreview:true,cashDemo:false};pixels(gallery,6);
   const idle=pixels({...gallery,x:35},7.2);
   const origPeek={...gallery,cashDemo:true,cashTrailDemo:true};pixels({...origPeek,cashTime:0},50);
   const galleryLand=pixels({...origPeek,x:35,cashTime:1.2},80);
   const galleryWait=pixels({...origPeek,x:35,cashTime:1.2},190);
   const galleryOff=pixels({...gallery,x:35},200);
   cam.y=.98;cam.pitch=0;cam.z=2.1;cam.x=0;const native={...SchoolWorld.npcs.find(p=>p.id==='student-k'),x:0,y:0,z:0,floor:0,yaw:0,walkBlend:0,walkPhase:0,galleryPreview:true,nativeSnackDemo:true,snackKind:null};
   const rest=pixels({...native,snackTime:0},0),peak=pixels({...native,snackTime:2.3},0);
   e.setReducedMotion(true);const staticA=pixels({...native,snackTime:0},0),staticB=pixels({...native,snackTime:2.3},0);
   e.dispose();return {mode,bite:diff(rest,peak),staticBite:diff(staticA,staticB),landed:diff(landed,expired),dwell:diff(landed,still),reduced:diff(expired,reduced),idle:diff(idle,expired),gallery:diff(galleryLand,galleryOff),frozen:diff(galleryLand,galleryWait)};
  },kind);console.log(JSON.stringify({kind,...result}));
  assert.equal(result.mode,kind==='webgl2'?'WebGL 2':kind==='webgl'?'WebGL 1':'Canvas 3D');assert(result.landed>15&&result.gallery>15&&result.bite>30);for(const k of ['dwell','reduced','idle','frozen','staticBite'])assert.equal(result[k],0,k);assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await page.close();
 }}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
