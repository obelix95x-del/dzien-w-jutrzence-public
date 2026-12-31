/* Fictional concert lighting. No collision, physics, access, save or external
 * data. A bounded additive mesh for the existing depth buffer. One draw call,
 * no lights that cast additional world shadows, no flashes/strobe.
 */
(function(global){'use strict';
const ROOM='party-hall',C=['#5cc9ff','#a380ff','#ffd27e','#fd72b9','#758cff','#88efe8'];
const palettes=C.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255));
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t,TAU=2*Math.PI;
const configs=Object.freeze([{x:-10,color:0,phase:.2},{x:-6,color:1,phase:2.1},{x:-2,color:2,phase:3.5},{x:2,color:3,phase:3.2},{x:6,color:4,phase:1.6},{x:10,color:5,phase:4.7}]);
const budget=Object.freeze([[1,4],[0,2,5],[0,1,2,4,5]].map(Object.freeze));
function create(world){
 const hall=world?.rooms?.find(r=>r.id===(world?.concertHall?.roomId||ROOM)&&[r.x,r.z,r.w,r.d].every(Number.isFinite));
 let active=true,previousKey='',previous=null;
 function setActive(value){value=value!==false;if(value!==active){active=value;previousKey='';previous=null;}return active;}
 function frame(cam,time=0,quality=1,reduced=false){
  if(!hall||!cam||![cam.x,cam.z,cam.y].every(Number.isFinite)||(Number.isInteger(cam.floor)&&cam.floor!==0)||cam.y>8.8||cam.y<-.3||
   Math.abs(cam.x-hall.x)>hall.w*.5||Math.abs(cam.z-hall.z)>hall.d*.5)return null;
  const level=clamp(Math.round(Number(quality)||0),0,2),animated=active&&!reduced,rate=[12,20,30][level],
   t=animated?Math.floor(Math.max(0,Number(time)||0)*rate)/rate:11.2,key=level+':'+animated+':'+t;
  if(previous&&key===previousKey)return previous;
  const triangles=[],mesh=[];
  const point=(x,y,z,a)=>[x,y,z,clamp(a,0,.42)];
  function tri(a,b,c,color){triangles.push({points:[a,b,c],color});for(const v of [a,b,c])mesh.push(v[0],v[1],v[2],color[0],color[1],color[2],v[3]);}
  function pool(x,z,y,rx,rz,color,strength){
   const count=[8,12,16][level],center=point(x,y,z,strength);
   for(let j=0;j<count;j++){let a=TAU*j/count,b=TAU*(j+1)/count;tri(center,point(x+rx*Math.cos(a),y,z+rz*Math.sin(a),0),point(x+rx*Math.cos(b),y,z+rz*Math.sin(b),0),color);}
  }
  for(const i of budget[level]){
   const row=configs[i],p=t*.52+row.phase,stage=i===2,
    // Outer lights rake the audience. Centre fixture illuminates the stage.
    x=clamp(row.x*.58+4.0*Math.sin(p),-11,11),z=stage?81.05+.8*Math.cos(p):69.7+4.3*Math.cos(.78*p),y=stage?1.082:.026,
    sx=row.x,sy=6.89,sz=78.58,dx=x-sx,dy=y-sy,dz=z-sz,len=Math.hypot(dx,dy,dz)||1,
    horizontal=Math.hypot(dx,dz)||1,ux=-dz/horizontal,uz=dx/horizontal,
    // Two perpendicular soft sheets produce a volumetric impression without
    // ray marching. Their triangulated centre-to-edge gradients do not occlude.
    vx=-dy*dx/(len*horizontal),vy=horizontal/len,vz=-dy*dz/(len*horizontal),
    color=palettes[row.color],width=stage?.67:.82+.16*Math.sin(.53*p),brightness=.075+.026*Math.sin(.61*p+.5),
    a=point(sx,sy,sz,brightness),center=point(x,y,z,brightness*.62);
   const cross=[[ux,0,uz],[vx,vy,vz]];
   if(level===2)cross.push([(ux+vx)*.707,vy*.707,(uz+vz)*.707]);
   for(const [nx,ny,nz] of cross){
    // End positions remain above the relevant floor; shallow edge can be clipped
    // by the venue geometry, never extend through a wall.
    const ey=stage?Math.max(y,y+ny*width):Math.max(y,y+ny*width),ey2=Math.max(y,y-ny*width);
    tri(a,center,point(x+nx*width,ey,z+nz*width,0),color);
    tri(a,point(x-nx*width,ey2,z-nz*width,0),center,color);
   }
   pool(x,z,y+.003,width*1.65,width*1.09,color,.29+(stage?.05:0));
  }
  // Restrained front-of-stage wash. Small glow patches at the lip never alter
  // room labels, meshes, or the user's controls.
  const n=level===0?5:level===1?7:9;
  for(let j=0;j<n;j++){
   const x=-8.8+j*17.6/(n-1),c=palettes[(j+2)%palettes.length],a=.18+.035*Math.sin(t*.63+j*.72);
   pool(x,78.96,1.079,.54,.24,c,a);
  }
  previousKey=key;previous={mesh:new Float32Array(mesh),triangles,beams:budget[level].length,animated};
  return previous;
 }
 return Object.freeze({frame,setActive,getActive:()=>active});
}
global.SchoolConcertLighting=Object.freeze({create,ROOM,budget});
if(typeof module!=='undefined'&&module.exports)module.exports=global.SchoolConcertLighting;
})(typeof window==='undefined'?globalThis:window);
