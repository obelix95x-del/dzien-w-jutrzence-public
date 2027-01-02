/* Regression for a presentation-only seam in a fictional miniature.
   No school plans, real people, external assets or network. */
'use strict';
const A=require('node:assert/strict');
global.window=global;
global.SchoolWorld={grounds:[],groundsSigns:[]};
require('../docs/campus.js');
const exterior=SchoolWorld.exterior;
const npc=(id,x,z,floor=0,y=0)=>({id,kind:'student',x,z,y,yaw:0,floor,walkBlend:0,walkPhase:0});
const cam=(z,x=0)=>({x,y:1.55,z,yaw:0,pitch:0,floor:0});
const expectedA=npc('test-front',0,.8),expectedB=npc('test-open',.3,-1.7),interior=npc('test-interior',0,8),
  upstairs=npc('test-upper',0,.8,1,3.9),side=npc('test-side',4,.8);
const actors=[expectedA,expectedB,interior,upstairs,side];
function through(c,a=actors){let result;exterior.draw((camera,people)=>{result={camera,people};},c,a,1);return result;}
const original=JSON.stringify(actors);
// Reproduce both directions of the render-chart crossing. Originally the
// actor standing in the open recess vanished on the exterior side.
for(const z of [-.76,-.75,-.74,-.73,-.75,-.76]){
 const {camera,people}=through(cam(z));
 A(people.some(p=>p.id===expectedA.id),'the visible recess actor must persist');
 A(people.some(p=>p.id===expectedB.id),'the exterior actor must persist');
 A.equal(new Set(people.map(p=>p.id)).size,people.length,'no duplicate actor IDs');
 if(camera.floor===3){
   A.equal(people.length,2,'no unrelated interior or upper-level avatars on exterior chart');
   const front=people.find(p=>p.id===expectedA.id);A.equal(front.floor,3);A(front.y>.30&&front.y<.35);
 }
}
// Walking across the seam with a stationary exterior camera previously caused
// the same disappearance. The exterior position transform remains continuous.
let lastY;
for(const z of [-.79,-.75,-.74,-.72,-.05,0,.03,.8]){
 const figure=npc('test-walker',0,z),{people}=through(cam(-2),[figure]);
 A.equal(people.length,1);A.equal(people[0].floor,3);
 if(lastY!==undefined)A(Math.abs(people[0].y-lastY)<.06,'no artificial height jump across front landing');
 lastY=people[0].y;
}
A.equal(through({...cam(-10),aerial:true}).people.length,0);
A.equal(JSON.stringify(actors),original,'drawing must not mutate simulation actor state');

// Real CPU rasterizer, with a tiny abstract fixture using the presentation
// transform only. A retained actor is drawn in open space but not through
// a solid wall. No visual interference with depth-buffer occlusion.
for(const f of ['character-profiles','face-material','character-head','character-body','renderer'])require('../docs/'+f+'.js');
function canvas(){let frame;const ctx={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(im){frame=new Uint8ClampedArray(im.data);},drawImage(){},fillText(){}};
 return{get frame(){return frame;},width:380,height:250,clientWidth:380,clientHeight:250,getContext:k=>k==='2d'?ctx:null,addEventListener(){},removeEventListener(){}};
}
const frontCam=cam(-1.6),identity=p=>({...p,floor:p.floor??0});
for(const blocked of [false,true]){
 const cv=canvas(),W={rooms:[],floorZones:[],signs:[],npcs:[],physical:identity,exterior:{prepare:w=>w,draw:exterior.draw},boxes:blocked?[{kind:'wall',floor:3,x:0,y:1.65,z:.1,w:12,h:3.3,d:.2,color:'#c4bcb0'}]:[]};
 const r=SchoolRenderer.create(cv,W);r.setAdaptiveResolution?.(false);r.setQuality('balanced');r.setReducedMotion(true);
 r.render(frontCam,[],1);const empty=cv.frame;r.render(frontCam,[expectedA],1);
 let changed=0;for(let i=0;i<empty.length;i+=4)if(Math.abs(empty[i]-cv.frame[i])+Math.abs(empty[i+1]-cv.frame[i+1])+Math.abs(empty[i+2]-cv.frame[i+2])>30)changed++;
 if(blocked)A.equal(changed,0,'opaque occluder must still hide retained actor');
 else {A.equal(r.getRenderStats().visibleActors,1);A(changed>100,'retained actor must actually produce visible pixels');}
 r.dispose();
}
console.log('PASS fictional entrance-chart continuity for camera and walkers, upper/interior concealment, no duplicate IDs, stable landing height and actual depth-tested Canvas 3D pixels.');
