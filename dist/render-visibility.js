/* Conservative visual culling for the invented campus. No gameplay collision,
 * navigation, NPC state or nameplate behavior changes. Unknown meshes remain
 * on the previous path. */
(function(global){
'use strict';
const ENVELOPE=Object.freeze({r:1.0,bottom:-.27,top:2.35});
function actorBounds(p,scale,baseY){
 if(!p||p.galleryPreview||p.seated||p.sitting||p.crouching||p.crouchAmount>0||p.freeSeat||p.pose&&!['standing','walking'].includes(p.pose)||![p.x,p.z,scale].every(Number.isFinite)||scale<.5||scale>1.5)return null;
 const y=Number.isFinite(p.y)?p.y:baseY,r=ENVELOPE.r*scale;if(!Number.isFinite(y))return null;
 return {lo:[p.x-r,y+ENVELOPE.bottom*scale,p.z-r],hi:[p.x+r,y+ENVELOPE.top*scale,p.z+r]};
}
function cameraPlanes(cam,aspect,fov=.99,near=.065,far=148){
 if(!cam||![cam.x,cam.y,cam.z,cam.yaw,cam.pitch??0,aspect,fov,near,far].every(Number.isFinite)||aspect<=0||fov<=0||fov>=Math.PI||near<=0||far<=near)return null;
 const sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),sp=Math.sin(cam.pitch||0),cp=Math.cos(cam.pitch||0),
       forward=[sy*cp,sp,cy*cp],right=[cy,0,-sy],up=[-sy*sp,cp,-cy*sp],eye=[cam.x,cam.y,cam.z],
       tx=Math.tan(fov/2)*aspect,ty=Math.tan(fov/2),
       add=(u,v,s,t)=>u.map((x,i)=>x*s+v[i]*t);
 const planes=[
  [forward,-near],[forward.map(x=>-x),far],
  [add(forward,right,tx,1),0],[add(forward,right,tx,-1),0],
  [add(forward,up,ty,1),0],[add(forward,up,ty,-1),0]];
 return {eye,forward,planes,near,standing:cam.renderStanding===true};
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function frustumVisible(a,view){
 if(!a||!view)return true;
 const center=a.lo.map((v,i)=>(v+a.hi[i])*.5-view.eye[i]),half=a.lo.map((v,i)=>(a.hi[i]-v)*.5);
 for(const [n,b] of view.planes){
  const max=dot(n,center)+b+Math.abs(n[0])*half[0]+Math.abs(n[1])*half[1]+Math.abs(n[2])*half[2];
  if(max<-.015)return false; // subpixel/float margin
 }
 return true;
}
function wallBox(b){
 if(!b||b.kind!=='wall'||b.shape||b.rotX||b.rotZ||![b.x,b.y,b.z,b.w,b.h,b.d].every(Number.isFinite))return null;
 const shrink=.014,c=[b.x,b.y,b.z],half=[b.w*.5-shrink,b.h*.5-shrink,b.d*.5-shrink];
 if(half.some(x=>x<=0))return null;
 return {lo:c.map((x,i)=>x-half[i]),hi:c.map((x,i)=>x+half[i]),rawLo:c.map((x,i)=>x-half[i]-shrink),rawHi:c.map((x,i)=>x+half[i]+shrink)};
}
function rayInterior(eye,d,wall,nearT){
 let lo=nearT,hi=.9995;
 for(let i=0;i<3;i++){
  if(Math.abs(d[i])<1e-10){if(eye[i]<=wall.lo[i]||eye[i]>=wall.hi[i])return false;continue;}
  let a=(wall.lo[i]-eye[i])/d[i],b=(wall.hi[i]-eye[i])/d[i];if(a>b){const t=a;a=b;b=t;}
  lo=Math.max(lo,a);hi=Math.min(hi,b);if(lo>=hi)return false;
 }
 return true;
}
function standingEye(view,baseY){
 const h=view?.eye[1]-baseY;return view?.standing===true&&Number.isFinite(h)&&h>=1.40&&h<=1.90;
 }
 function coveredBy(a,view,walls){
 if(!a||!view||!walls.length)return false;
 const eye=view.eye,forward=view.forward,
       center=a.lo.map((x,i)=>(x+a.hi[i])*.5-eye[i]),
       half=a.lo.map((x,i)=>(a.hi[i]-x)*.5),depth=dot(center,forward),
       nearDepth=depth-Math.abs(forward[0])*half[0]-Math.abs(forward[1])*half[1]-Math.abs(forward[2])*half[2];
 // If any corner crosses the near plane, fail open.
 if(nearDepth<=view.near+.04)return false;
 const centerT=(view.near+.025)/depth;let rays=null;
 // A SINGLE convex opaque wall must cover every expanded AABB corner.
 // The set of points behind a convex occluder is a convex cone: if all
 // corners have an interior intersection of the shrunken wall after the
 // near plane and before the vertex, the entire actor AABB is covered.
 // Combining partial coverage from multiple walls is deliberately avoided.
 outer:for(const wall of walls){
  if(eye.every((v,i)=>v>=wall.rawLo[i]&&v<=wall.rawHi[i]))continue;
  if(!rayInterior(eye,center,wall,centerT))continue;
  // A single-wall proof must include the center, so pay for corner rays
  // only after the cheaper center slab intersects an actual wall.
  if(!rays){rays=[];for(let mask=0;mask<8;mask++){
   const d=eye.map((x,i)=>((mask&(1<<i))?a.hi[i]:a.lo[i])-x);
   rays.push({d,t:(view.near+.025)/dot(d,forward)});
  }}
  for(const ray of rays)if(!rayInterior(eye,ray.d,wall,ray.t))continue outer;
  return true;
 }
 return false;
}

global.SchoolRenderVisibility=Object.freeze({ENVELOPE,actorBounds,cameraPlanes,frustumVisible,wallBox,standingEye,coveredBy});
})(typeof window==='undefined'?globalThis:window);
