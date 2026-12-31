'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;
const dist=process.env.SCHOOL_DIST||path.join(__dirname,'../docs');
for(const f of ['faculty','world','character-profiles','face-material','character-head','character-body','renderer'])require(path.resolve(dist,f+'.js'));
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

const R=SchoolRenderer,P=SchoolCharacterProfiles,WORLD=SchoolWorld;
let worstEyes=Infinity,max=0,glasses=0,people=0;
for(const n of WORLD.npcs){
 const p=P.get(n),m=R.inspectDistantCharacter(n).mesh;assert(m.length%36===0);
 assert(m.every(Number.isFinite));const count=m.length/12;max=Math.max(max,count);assert(count<2800,'proxy budget exceeded');
 const image=photo(m),eye=[[],[]];let glassPixels=0;
 for(let q=0;q<image.mat.length;q++){
  const y=(Math.floor(q/W)+.5)/yscale+bottom,x=(q%W+.5)/xscale+left;
  if(y>1.596&&y<1.626&&Math.abs(x)>.01&&Math.abs(x)<.078){
   if(image.mat[q]===22)eye[x<0?0:1].push(image.lum[q]);
   if(image.mat[q]===26)glassPixels++;
  }
 }
 for(const side of eye){worstEyes=Math.min(worstEyes,side.length);assert(side.length>20,n.id+' proxy eye missing');assert(Math.max(...side)-Math.min(...side)>.18,n.id+' proxy pupil/white contrast absent');}
 if(p.glasses){glasses++;assert(glassPixels>20,n.id+' glasses vanished on proxy');}
 people++;
}
const director=WORLD.npcs.filter(x=>x.kind==='teacher').find(n=>P.get(n).formalPortrait);
assert(director);const formal=P.get(director);assert(formal.fictional&&formal.formalTie&&formal.glasses&&formal.build>=1.35);
assert(formal.headWidth>=1.12,'formal face should be proportional to torso');
for(const detail of [.52,.83,1.34]){
 const m=R.inspectCharacterMesh(director,detail).mesh;assert(m.length/12<47000);
 const im=photo(m);let leftEye=0,rightEye=0,visibleGlasses=0;
 for(let q=0;q<im.mat.length;q++){
  const y=(Math.floor(q/W)+.5)/yscale+bottom,x=(q%W+.5)/xscale+left;
  if(y>1.586&&y<1.63&&Math.abs(x)>.012&&Math.abs(x)<.085){
   if(im.mat[q]===22){if(x<0)leftEye++;else rightEye++;}
   if(im.mat[q]===26)visibleGlasses++;
  }
 }
 assert(leftEye>20&&rightEye>20&&visibleGlasses>20,'formal face visibility in detailed tier '+detail);
}
console.log(JSON.stringify({people,maxProxyVertices:max,minVisibleEyePixels:worstEyes,glasses,formal:true,detailTiers:3}));
