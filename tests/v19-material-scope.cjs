/* Independent depth/material visibility test for the fictional cast.
 * Geometry may be valid even when hair/skin covers a pupil or eyewear swallows
 * the eyes. Sample the true production triangles with a small z-buffer. Unlike
 * a beauty-render hash, this is insensitive to lighting, room and camera UI.
 * Set SCHOOL_DIST only to compare an archived build. Current runs load the embedded atlas; no external textures/dependencies.
 */
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
global.window=global;
const historical=!!process.env.SCHOOL_DIST,dist=process.env.SCHOOL_DIST||path.join(__dirname,'../dist');
for(const f of ['faculty','world','character-profiles','face-material','character-head','character-body','renderer']){
 const file=path.resolve(dist,f+'.js');
 // Archived pre-atlas distributions are an explicitly requested historical
 // comparison only. The default current entry must load the actual atlas.
 if(f==='face-material'&&historical&&!fs.existsSync(file)){console.log('Historical SCHOOL_DIST comparison without face material.');continue;}
 require(file);
}
const W=200,H=240, left=-.16,bottom=1.425,xscale=W/.32,yscale=H/.385;
const SKIN=24,HAIR=25,EYE=22;
function photo(mesh, yaw=0){
  const front=new Float32Array(W*H).fill(-Infinity), mat=new Uint8Array(W*H), lum=new Float32Array(W*H);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  for(let i=0;i<mesh.length;i+=36){
    const tri=[];
    for(let k=0;k<3;k++){
      const j=i+k*12,x=mesh[j],y=mesh[j+1],z=mesh[j+2];
      tri.push([(x*c+z*s-left)*xscale,(y-bottom)*yscale,z*c-x*s,mesh[j+6]*.2126+mesh[j+7]*.7152+mesh[j+8]*.0722]);
    }
    const [a,b,d]=tri,den=(b[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(b[1]-a[1]);if(Math.abs(den)<1e-8)continue;
    const minX=Math.max(0,Math.ceil(Math.min(a[0],b[0],d[0])-.5)),maxX=Math.min(W-1,Math.floor(Math.max(a[0],b[0],d[0])-.5));
    const minY=Math.max(0,Math.ceil(Math.min(a[1],b[1],d[1])-.5)),maxY=Math.min(H-1,Math.floor(Math.max(a[1],b[1],d[1])-.5));
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      const dx=x+.5-a[0],dy=y+.5-a[1],v=(dx*(d[1]-a[1])-dy*(d[0]-a[0]))/den,w=((b[0]-a[0])*dy-(b[1]-a[1])*dx)/den,u=1-v-w;
      if(u<0||v<0||w<0)continue;
      const z=u*a[2]+v*b[2]+w*d[2],p=y*W+x;if(z<front[p])continue;
      front[p]=z;mat[p]=mesh[i+9];lum[p]=u*a[3]+v*b[3]+w*d[3];
    }
  }
  return {front,mat,lum};
}
const quant=(vals,f)=>vals.slice().sort((a,b)=>a-b)[Math.floor((vals.length-1)*f)];
const stats={eyes:[Infinity,Infinity],eyeContrast:Infinity,profileProjection:[Infinity,-Infinity],materialVisibility:{skin:Infinity,hair:Infinity}};
const npcs=SchoolWorld.npcs.filter(p=>['student-k','tamara','teacher-kappa'].includes(p.id)), silhouette=new Set();let views=0;
for(const [idx,p] of npcs.entries()){
  let last;
  for(const lod of [.52,1.34]){
    const mesh=SchoolRenderer.inspectCharacterMesh(p,lod,idx).mesh;
    const face=photo(mesh),profile=photo(mesh,Math.PI/2),body=[];
    views+=2;
    const eyeL=[],eyeR=[];
    let visibleSkin=0,visibleHair=0;
    for(let q=0;q<face.mat.length;q++){
      const kind=face.mat[q];
      if(kind===SKIN)visibleSkin++;if(kind===HAIR)visibleHair++;
      const x=(q%W+.5)/xscale+left,y=(Math.floor(q/W)+.5)/yscale+bottom;
      if(kind===EYE&&y>1.585&&y<1.628&&Math.abs(x)>.01&&Math.abs(x)<.078)(x<0?eyeL:eyeR).push(face.lum[q]);
    }
    stats.materialVisibility.skin=Math.min(stats.materialVisibility.skin,visibleSkin);stats.materialVisibility.hair=Math.min(stats.materialVisibility.hair,visibleHair);
    assert(visibleSkin>1100&&visibleHair>300,p.id+': face or hairstyle almost wholly occluded at LOD '+lod);
    for(const [side,eye] of [eyeL,eyeR].entries()){
      stats.eyes[side]=Math.min(stats.eyes[side],eye.length);
      assert(eye.length>12,p.id+': '+['left','right'][side]+' eye disappears at LOD '+lod+' ('+eye.length+'px)');
      const delta=quant(eye,.85)-quant(eye,.1);stats.eyeContrast=Math.min(stats.eyeContrast,delta);
      assert(delta>.21,p.id+': sclera and iris/pupil no longer distinguishable at LOD '+lod+' ('+delta+')');
    }
    // Project the temple, nose, mouth and jaw in anatomical metres. Sampling a
    // short y-band avoids depending on exactly one ring vertex or raster row.
    for(const cy of [1.50,1.53,1.563,1.59,1.614]){
      const points=[];
      for(let y=Math.max(0,Math.floor((cy-.006-bottom)*yscale));y<Math.min(H,Math.ceil((cy+.006-bottom)*yscale));y++){
        for(let x=W-1;x>=0;x--){if(profile.mat[y*W+x]===SKIN){points.push((x+.5)/xscale+left);break;}}
      }
      assert(points.length,p.id+': skin profile missing around height '+cy);
      body.push(quant(points,.55));
    }
    const reach=body[2]-body[0];
    stats.profileProjection[0]=Math.min(stats.profileProjection[0],reach);stats.profileProjection[1]=Math.max(stats.profileProjection[1],reach);
    assert(reach>.001&&reach<.095,p.id+': flat or disconnected projected nose/jaw');
    if(last){const e=Math.max(...body.map((s,i)=>Math.abs(s-last[i])));
      assert(e<.037,p.id+': visible profile pops by '+Math.round(e*1000)+' mm between low/high detail');
      silhouette.add(body.map(n=>Math.round((n-body[0])*250)).join(','));
    }last=body;
  }
}
assert(silhouette.size>=3,'only '+silhouette.size+' distinct material-visible side profiles at 4mm precision');
console.log(JSON.stringify({actors:npcs.length,views,distinctProfiles:silhouette.size,stats},null,2));
