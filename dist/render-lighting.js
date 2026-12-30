/* Fictional room-constrained stylized light probes. No DOM/GPU ownership. */
(function(global){
'use strict';
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)),floor=o=>Number.isFinite(o?.floor)?o.floor:0;
const validRect=o=>o&&[o.x,o.z,o.w,o.d].every(Number.isFinite)&&o.w>0&&o.d>0;
const boxContains=(r,x,z)=>Math.abs(x-r.x)<r.w*.5&&Math.abs(z-r.z)<r.d*.5;
function create({rooms=[],boxes=[],windows=[],floorY=()=>0,color=()=>[0,0,0]}={}){
 const byFloor=new Map();
 for(const r of rooms.filter(validRect).slice().sort((a,b)=>a.w*a.d-b.w*b.d)){
  const id=floor(r);if(!byFloor.has(id))byFloor.set(id,[]);
  byFloor.get(id).push({r,lamps:[],windows:[],inside:false});
 }
 function owner(id,x,z){return byFloor.get(id)?.find(q=>boxContains(q.r,x,z));}
 // Only modeled high luminous panels emit: their trim/colored frame does not.
 const roofs=new Map();
 for(const b of boxes){
  if(!validRect(b)||!Number.isFinite(b.y))continue;
  const id=floor(b),base=floorY(id);
  if(b.kind==='roof'&&b.y-base>2.25){if(!roofs.has(id))roofs.set(id,[]);roofs.get(id).push(b);}
  if(b.kind!=='light'||b.y-base<2.1)continue;
  if(Math.max(...color(b.color))<.84)continue;
  const q=owner(id,b.x,b.z);if(q){q.lamps.push(b);q.inside=true;}
 }
 for(const [id,list] of byFloor)for(const q of list){
  // A roof/ceiling over the center marks a covered alcove even without a
  // fixture inside its own sub-zone. Explicit tags, when authored, win.
  if(!q.inside)q.inside=(roofs.get(id)||[]).some(b=>b.w>=q.r.w*.68&&b.d>=q.r.d*.68&&boxContains(b,q.r.x,q.r.z));
  if(q.r.lighting==='exterior')q.inside=false;
  else if(q.r.lighting==='interior')q.inside=true;
 }
 for(const p of windows){
  if(!p||![p.x,p.z,p.nx,p.nz,p.w].every(Number.isFinite))continue;
  const q=owner(floor(p),p.x+p.nx*.48,p.z+p.nz*.48);
  if(q?.inside)q.windows.push(p);
 }
 const enabled=byFloor.size>0;
 function sample(id,x,z,out=[0,0,0]){
  out[0]=out[1]=out[2]=0;
  const q=owner(id,x,z);if(!q?.inside)return out;
  let lamp=0,win=0;
  for(const b of q.lamps){
   const dx=(x-b.x)/3.35,dz=(z-b.z)/4.3,v=Math.max(0,1-dx*dx-dz*dz);lamp+=v*v;
  }
  for(const p of q.windows){
   const x0=p.x+p.nx*1.65,z0=p.z+p.nz*1.65,
      dx=(x-x0)/(p.nx?3.9:p.w+1.3),dz=(z-z0)/(p.nz?3.9:p.w+1.3),
      v=Math.max(0,1-dx*dx-dz*dz);
   win=Math.max(win,v*v);
  }
  out[0]=clamp(lamp,0,1);out[1]=clamp(win,0,1);out[2]=1;return out;
 }
 function pack(id,field){
  const {w,h,rect}=field,data=new Uint8Array(w*h*4),v=[0,0,0];
  for(let z=0;z<h;z++){
   const wz=rect[1]+(z+.5)/h/rect[3];
   for(let x=0;x<w;x++){
    const wx=rect[0]+(x+.5)/w/rect[2],i=z*w+x,b=i*4;
    sample(id,wx,wz,v);data[b]=field.data[i];data[b+1]=Math.round(255*v[0]);
    data[b+2]=Math.round(255*v[1]);data[b+3]=255*v[2];
   }
  }
  return {...field,data};
 }
 // Canvas's broad lighting is intentionally a scalar approximation of the
 // GPU probe. Keep per-pixel rasterizer work unchanged; evaluate at vertices.
 function diffuse(n,x,z,id,dayAlt=.8){
  const [lamp,win,indoors]=sample(id,x,z);
  if(!indoors)return .79+.12*Math.max(n[1],0)-.055*Math.max(-n[1],0)+.19*Math.max(0,-.43*n[0]+.88*n[1]-.30*n[2]);
  const hemi=.5+.5*n[1],ceiling=1-hemi,practical=(.09+.30*ceiling+.26*lamp)*(.40+.60*lamp),
   dayFill=(.075+.31*win)*(.66+.34*dayAlt),
   energy=.443+.135*hemi+.98*practical+.887*dayFill;
  return Math.pow(Math.max(.01,energy),1/2.2);
 }
 function stats(){return [...byFloor.entries()].flatMap(([id,rows])=>rows.map(q=>({floor:id,id:q.r.id,interior:q.inside,lamps:q.lamps.length,windows:q.windows.length})));}
 return Object.freeze({enabled,sample,pack,diffuse,stats});
}
global.SchoolRoomLighting=Object.freeze({create});
})(typeof window==='undefined'?globalThis:window);
