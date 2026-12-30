'use strict';
// Bound all source triangles under the production rig transforms without
// relying on finite sampled animations. Head idle maximum uses the sum of
// two rotation displacement bounds. Update this guard whenever the authored
// cast, rig or assembly code changes; unknown profiles remain uncullable.
const assert=require('node:assert/strict');
global.window=global;for(const f of ['faculty','world','character-profiles','face-material','character-head','character-body','renderer','render-visibility'])require('../dist/'+f+'.js');
const cap=SchoolRenderVisibility.ENVELOPE;
let extrema={r:0,bottom:Infinity,top:-Infinity},headDisplacement=0,meshes=0;
for(const [i,p] of SchoolWorld.npcs.entries())for(const lod of [.52,.83,1.34]){
 const {mesh}=SchoolRenderer.inspectCharacterMesh(p,lod,i);meshes++;
 for(let j=0;j<mesh.length;j+=12){
  const x=mesh[j],y=mesh[j+1],z=mesh[j+2],kind=mesh[j+9],bone=mesh[j+11];
  let h=Math.hypot(x,z),yl=y,yh=y;
  if(bone){
   const pivot=bone>=3?1.37:.82,joint=bone>=3?1.115:.49;
   // Blending identity and rotation cannot increase YZ vector norm.
   const radial=Math.hypot(y-joint,z)+Math.abs(joint-pivot);
   h=Math.hypot(x,radial);yl=pivot-radial;yh=pivot+radial;
  }else if(y>1.414&&kind>=22&&kind<=26){
   // Max yaw .060, pitch .035 around fixed neck y1.442, each weighted ≤1.
   // Eye contraction moves toward y1.61 (never beyond its maximum); add
   // .005m to source radius for brow/other local expression conservatism.
   const radius=Math.max(Math.hypot(x,y-1.442,z),kind===22?Math.hypot(x,1.61-1.442,z):0)+.005,
       displacement=radius*(2*Math.sin(.060/2)+2*Math.sin(.035/2));
   h+=displacement;yl=Math.min(y,kind===22?1.61:y)-displacement;yh=Math.max(y,kind===22?1.61:y)+displacement;
   headDisplacement=Math.max(headDisplacement,displacement);
  }
  yl-=.16+.005;yh+=.11+.005+.003; // gait bob, breath, eyebrow movement
  extrema.r=Math.max(extrema.r,h);extrema.bottom=Math.min(extrema.bottom,yl);extrema.top=Math.max(extrema.top,yh);
  assert(h<=cap.r&&yl>=cap.bottom&&yh<=cap.top,JSON.stringify({id:p.id,lod,vertex:j/12,h,yl,yh,cap}));
 }
}
assert.equal(meshes,SchoolWorld.npcs.length*3);
console.log(JSON.stringify({actors:SchoolWorld.npcs.length,meshes,extrema,cap,headDisplacement}));
