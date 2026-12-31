/* Fictional venue only: a digital sky-light sculpture above the open canopy.
 * No projectiles, explosions, particles with physics, sound or damage.
 * Explicit 24-second display timeline; fixed centers and bounded geometry.
 */
(function(global){'use strict';
const colors=[[.98,.33,.68],[.24,.79,1],[1,.77,.24],[.57,.37,.98],[.31,.91,.72]],TAU=Math.PI*2;
const plans=[[-5.7,14.4,66.1,0],[5.3,15.2,72.1,1],[0,17.1,69.2,2],[-3.4,20.0,74.1,3],[6.5,18.3,64.9,4]];
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a)),smooth=a=>{a=clamp(a,0,1);return a*a*(3-2*a);};
function create(world){
 const aperture=world?.concertHall?.roofOpening;
 let elapsed=null,lastKey='',last=null;
 function setActive(value){elapsed=typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<24?value:null;if(elapsed===null){lastKey='';last=null;}return elapsed!==null;}
 function frame(cam,time,quality,reduced){
  if(elapsed===null||!aperture||!cam||![cam.x,cam.y,cam.z].every(Number.isFinite)||Math.abs(cam.x)>48||cam.z<32||cam.z>108||cam.y>24)return null;
  const level=clamp(Math.round(Number(quality)||0),0,2),rate=[12,20,30][level],
   t=reduced?10:Math.floor(elapsed*rate)/rate,key=level+':'+t+':'+!!reduced;
  if(key===lastKey&&last)return last;
  const shapeCount=[2,3,5][level],spokes=[8,10,12][level],triangles=[],mesh=[];
  const point=(x,y,z,a)=>[x,y,z,clamp(a,0,.74)];
  function tri(a,b,c,color){triangles.push({points:[a,b,c],color});for(const v of [a,b,c])mesh.push(v[0],v[1],v[2],color[0],color[1],color[2],v[3]);}
  const fade=reduced?1:smooth(t/.65)*smooth((24-t)/1.1);
  // Fixed geometric light sculptures: no launch, falling objects or trajectories.
  for(let k=0;k<shapeCount;k++){
   const [x,y,z,ci]=plans[k],phase=t*.47+k*1.41,c=colors[ci],
    pulse=.62+.38*(.5+.5*Math.sin(phase)),radius=(2.0+.45*Math.sin(phase*.79+1.6))*pulse,rotate=phase*.18,
    opacity=fade*(.40+.25*pulse),width=.073+.015*level;
   for(let j=0;j<spokes;j++){
    const a=TAU*j/spokes+rotate,dx=Math.cos(a),dz=Math.sin(a),dy=.15*Math.sin(2*a+k),rx=-Math.sin(a),rz=Math.cos(a);
    const inner=.40*radius,outer=radius*(j%2?.83:1);
    const p0=point(x+dx*inner+rx*width,y+dy*inner,z+dz*inner+rz*width,opacity*.65);
    const p1=point(x+dx*inner-rx*width,y+dy*inner,z+dz*inner-rz*width,opacity*.65);
    const p2=point(x+dx*outer-rx*width*.32,y+dy*outer,z+dz*outer-rz*width*.32,opacity);
    const p3=point(x+dx*outer+rx*width*.32,y+dy*outer,z+dz*outer+rz*width*.32,opacity);
    tri(p0,p1,p2,c);tri(p0,p2,p3,c);
    const sz=.12+.08*pulse,xx=x+dx*outer,yy=y+dy*outer,zz=z+dz*outer;
    tri(point(xx-sz,yy,zz,opacity),point(xx,yy,zz+sz,opacity),point(xx+sz,yy,zz,opacity),c);
    tri(point(xx-sz,yy,zz,opacity),point(xx+sz,yy,zz,opacity),point(xx,yy,zz-sz,opacity),c);
   }
   // The center is a soft, geometrically simple diamond visible from below.
   const s=.26*pulse,a=point(x,y,z,opacity*.9);
   for(let i=0;i<4;i++){const u=i*Math.PI/2,v=(i+1)*Math.PI/2;tri(a,point(x+s*Math.cos(u),y,z+s*Math.sin(u),.09*fade),point(x+s*Math.cos(v),y,z+s*Math.sin(v),.09*fade),c);}
  }
  lastKey=key;return last={mesh:new Float32Array(mesh),triangles,shapes:shapeCount};
 }
 return Object.freeze({setActive,frame,getElapsed:()=>elapsed});
}
global.SchoolConcertSky=Object.freeze({create});if(typeof module!=='undefined'&&module.exports)module.exports=global.SchoolConcertSky;
})(typeof window==='undefined'?globalThis:window);
