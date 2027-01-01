/* Fictional digital light-art display confined to the virtual hall canopy.
 * Nothing is launched, dropped, detonated or physically simulated. The whole
 * installation is a preauthored, smooth 42-second light sculpture timeline.
 */
(function(global){'use strict';
const DURATION=42,TAU=Math.PI*2;
const PALETTE={ice:[.31,.86,1],rose:[1,.34,.66],violet:[.61,.39,1],mint:[.40,1,.80],gold:[1,.78,.28],warm:[1,.94,.66],white:[.89,.96,1]};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const window=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c));
const lerp=(a,b,u)=>a+(b-a)*u;
const mix=(a,b,u)=>a.map((v,i)=>lerp(v,b[i],u));
const acts=Object.freeze([{start:0,end:10.8,id:'welcome',title:'1 / 4 · Powitanie 2027'},{start:10.8,end:21,id:'aurora',title:'2 / 4 · Taniec zorzy'},{start:21,end:32,id:'orbit',title:'3 / 4 · Korony światła'},{start:32,end:DURATION,id:'gold',title:'4 / 4 · Złoty finał'}].map(Object.freeze));
function actAt(t){return acts.find(x=>t>=x.start&&t<x.end)||null;}
function create(world){
 const aperture=world?.concertHall?.roofOpening;
 let elapsed=null,lastKey='',last=null;
 function setActive(value){elapsed=typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<DURATION?value:null;if(elapsed===null){lastKey='';last=null;}return elapsed!==null;}
 function frame(cam,time,quality,reduced){
  if(elapsed===null||!aperture||!cam||![cam.x,cam.y,cam.z].every(Number.isFinite)||Math.abs(cam.x)>48||cam.z<32||cam.z>108||cam.y>24)return null;
  const level=clamp(Math.round(Number(quality)||0),0,2),rate=[10,16,24][level],
   t=reduced?36:Math.floor(elapsed*rate)/rate,key=level+':'+t+':'+!!reduced;
  if(key===lastKey&&last)return last;
  const mesh=[],triangles=[];
  const greet=reduced?0:window(t,1.4,3.8,9.0,12.0),aurora=reduced?0:window(t,9.3,12.6,20.0,23.0),orbits=reduced?0:window(t,19.5,23.1,30.5,34.0),gold=reduced?1:window(t,30.4,34.6,39.7,42.0);
  const layers=Number(greet>.005)+Number(aurora>.005)+Number(orbits>.005)+Number(gold>.005);
  // Cross-fades share the same bounded triangle budget, never truncating a
  // sculpture halfway around its loop. Eco 10 Hz, balanced 16 Hz, high 24 Hz.
  const maxTriangles=[224,420,780][level],segments=Math.round([22,32,48][level]*(layers>1?.64:1)),detail=[6,8,12][level];
  const cx=(aperture.minX+aperture.maxX)*.5,cz=(aperture.minZ+aperture.maxZ)*.5;
  const sx=Math.min(1,(aperture.maxX-aperture.minX)/24),sz=Math.min(1,(aperture.maxZ-aperture.minZ)/18.2);
  const fade=reduced?1:ease((t-1.4)/1.6)*ease((DURATION-t)/2.3);
  const point=(x,y,z,a)=>[cx+x*sx,y,cz+z*sz,clamp(a*fade,0,.72)];
  function tri(a,b,c,color){if(triangles.length>=maxTriangles)return;triangles.push({points:[a,b,c],color});for(const v of [a,b,c])mesh.push(v[0],v[1],v[2],color[0],color[1],color[2],v[3]);}
  // Continuous translucent bands. Wide soft outer layer at low intensity plus
  // a narrow bright core with distinct edge alpha, rather than flashing sprites.
  function band(path,width,col,alpha,n=segments,glow=false){
   if(alpha<.005)return;
   const corners=(u,w,a)=>{const p=path(u),left=path(Math.max(0,u-.004)),right=path(Math.min(1,u+.004)),dx=right[0]-left[0],dz=right[2]-left[2],length=Math.max(.001,Math.hypot(dx,dz)),nx=-dz/length,nz=dx/length;
    // Width lies mostly in the horizontal canopy plane, so a viewer looking
    // upward sees the ribbon face and glow instead of a razor-thin edge.
    return [point(p[0]-nx*w,p[1]-.17*w,p[2]-nz*w,a),point(p[0]+nx*w,p[1]+.17*w,p[2]+nz*w,a)];};
   if(glow&&level>0){let a=corners(0,width*1.8,alpha*.24);for(let i=1;i<=n;i++){const b=corners(i/n,width*1.8,alpha*.24);tri(a[0],a[1],b[1],col);tri(a[0],b[1],b[0],col);a=b;}}
   let a=corners(0,width,alpha);
   for(let i=1;i<=n;i++){const b=corners(i/n,width,alpha);tri(a[0],a[1],b[1],col);tri(a[0],b[1],b[0],col);a=b;}
  }
  function ribbon(k,alpha){
   const phase=t*.29+k*1.1,col=[PALETTE.ice,PALETTE.rose,PALETTE.mint][k];
   band(u=>{const x=(u-.5)*18.3,phi=u*TAU+phase;return [x,12.6+1.6*k+Math.sin(phi)*1.13,1.3+2.55*Math.cos(phi+.4*k)+1.55*k];},.52+.08*k,col,alpha*.84,segments,k===0);
  }
  // Sculpted concentric halos in gently tilted planes, with fixed center and
  // smoothly varying vertical orientation. No objects follow trajectories.
  function halo(x,y,z,r,alpha,col,k=0){
   const omega=t*.14+k*.71,tilt=.40+.13*Math.cos(omega),rot=omega*.46;
   band(u=>{const a=TAU*u+rot,ripple=1+.07*Math.sin(a*4+omega);return [x+r*ripple*Math.cos(a),y+r*ripple*Math.sin(a)*tilt,z+r*ripple*Math.sin(a)*.70];},.22+.025*k,col,alpha*.88,segments,k===0);
  }
  function diamond(x,y,z,r,alpha,col){
   if(alpha<.005)return;
   const a=point(x,y,z,alpha),b=point(x-r,y,z,alpha*.05),c=point(x,y+r*.50,z+r,alpha*.05),d=point(x+r,y,z,alpha*.05),e=point(x,y-r*.50,z-r,alpha*.05);
   tri(a,b,c,col);tri(a,c,d,col);tri(a,d,e,col);tri(a,e,b,col);
  }

  // Persistent dim star-like accents are fixed parts of the artwork, not
  // individually moving particles. This backdrop is also static in reduced mode.
  for(let i=0;i<detail;i++){
   const a=TAU*(i+.33)/detail;
   diamond(9.4*Math.cos(a),20.9+.48*Math.sin(2*a),1.2+5.25*Math.sin(a),.18+.08*(i%3),.31,PALETTE.white);
  }
  // First act: a symmetrical welcome overhead, a calm, readable glimmer.
  if(greet>.005){
   halo(-4.65,14.4,1.7,2.52,greet,PALETTE.ice,0);halo(4.65,15.2,3.2,2.9,greet,PALETTE.rose,1);
   for(let i=0;i<detail;i++){const a=i/detail*TAU;diamond(5.5*Math.cos(a),16.7+.35*Math.sin(a),3.7+2.2*Math.sin(a),.55,greet*.84,PALETTE.warm);}
  }
  // Second act: a wave of aurora-like ribbons through the canopy, slowly
  // blending from teal to rose, with no sudden luminance reversals.
  if(aurora>.005){for(let k=0;k<[2,2,3][level];k++)ribbon(k,aurora);}
  // Third act: three orbital crowns of light in different heights.
  if(orbits>.005){
   halo(0,14.7,2.8,5.25,orbits,PALETTE.violet,0);halo(0,17.1,2.9,6.45,orbits,PALETTE.ice,1);
   if(level>0)halo(0,19.3,2.4,4.0,orbits,PALETTE.rose,2);
   for(let i=0;i<detail;i++){const a=TAU*i/detail+t*.10;diamond(7.5*Math.cos(a),17.9+.3*Math.sin(a),2.9+3.4*Math.sin(a),.55,orbits*.74,PALETTE.mint);}
  }
  // Final act: a wide golden crown with graceful curves and mirrored starlets.
  // Reduced motion holds exactly this one scene with no time-varying geometry.
  if(gold>.005){
   halo(0,15.4,2.6,6.25,gold,PALETTE.gold,0);halo(0,18.3,2.3,4.6,gold,PALETTE.warm,1);
   const curve=u=>{const a=TAU*u,phase=t*.10;return [8.8*Math.cos(a),14.9+2.4*(.5+.5*Math.cos(a*4+phase)),2.8+3.9*Math.sin(a)];};
   band(curve,.28,mix(PALETTE.gold,PALETTE.white,.26),gold*.82,segments,false);
   for(let i=0;i<detail;i++){const a=i/detail*TAU;diamond(8.7*Math.cos(a),18.1+.77*Math.cos(2*a),2.6+3.8*Math.sin(a),.66,gold*.90,i%3===0?PALETTE.rose:PALETTE.warm);}
  }
  lastKey=key;return last={mesh:new Float32Array(mesh),triangles,shapes:layers,act:actAt(t)?.id||'welcome'};
 }
 return Object.freeze({setActive,frame,getElapsed:()=>elapsed});
}
global.SchoolConcertSky=Object.freeze({create,DURATION,acts,actAt});if(typeof module!=='undefined'&&module.exports)module.exports=global.SchoolConcertSky;
})(typeof window==='undefined'?globalThis:window);
