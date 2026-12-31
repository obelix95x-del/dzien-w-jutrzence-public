/* Seasonal decoration for the invented school gym, 2027. Purely cosmetic:
 * no new collision, entrances, stations, save data, animation loops or particles.
 * Load after world.js, before renderer/player instantiation. */
(function(global){
'use strict';
const TAG='newyear-2027',year=2027,roomId='ruch',stationId='apel';
const palette={night:'#202c4c',midnight:'#35436a',gold:'#e8be62',pale:'#fff0c1',plum:'#895db2',pink:'#dc83ac',cyan:'#6ebabf',silver:'#b7c9d8',blue:'#7b94cf',cream:'#f4e3bf',wire:'#6e7184'};
const shades=[palette.gold,palette.pink,palette.cyan,palette.blue,palette.plum];
const r=n=>+n.toFixed(3);
function stats(world){
 const b=world?.boxes?.filter(x=>x.eventDecor===TAG).length||0,s=world?.signs?.filter(x=>x.eventDecor===TAG).length||0;
 return Object.freeze({year,roomId,stationId,active:b>0,boxes:b,signs:s,triangles:b*12+s*2});
}
function apply(world=global.SchoolWorld){
 if(!world||!Array.isArray(world.boxes)||!Array.isArray(world.signs)||!Array.isArray(world.rooms))return stats(world);
 if(stats(world).active)return stats(world);
 const room=world.rooms.find(x=>x.id===roomId&&(!Number.isInteger(x.floor)||x.floor===0));
 if(!room||![room.x,room.z,room.w,room.d].every(Number.isFinite)||room.w<8||room.d<6)return stats(world);
 // Coordinates are relative to the existing fictional room only. No exterior
 // structures or real-world details enter this decoration.
 const x0=room.x-room.w/2,x1=room.x+room.w/2,z0=room.z-room.d/2,z1=room.z+room.d/2;
 const cx=room.x+.65,back=z1-.26;
 const boxes=[],signs=[];
 function box(x,y,z,w,h,d,color,kind='furniture',rotZ=0,rotX=0){
  if(![x,y,z,w,h,d,rotZ,rotX].every(Number.isFinite)||Math.min(w,h,d)<=0)throw Error('Invalid decorative box');
  const q={x:r(x),y:r(y),z:r(z),w:r(w),h:r(h),d:r(d),color,kind,floor:0,eventDecor:TAG};
  if(rotZ)q.rotZ=r(rotZ);if(rotX)q.rotX=r(rotX);
  boxes.push(q);
 }
 function plaque(x,y,z,width,height,text,nx=0,nz=-1,bg=palette.night,ink=palette.pale){
  // Identical sign contract to world.js. A plain 3D panel remains if the text
  // atlas is full or unavailable. The gold digits are actual geometry.
  box(x,y,z,nx?.045:width,height,nz?.045:width,bg,'sign');
  signs.push({x:r(x+nx*.036),y:r(y),z:r(z+nz*.036),text,color:ink,normal:{x:nx,z:nz},width:r(width),height:r(height),bg,floor:0,eventDecor:TAG});
 }
 function segment(x,y,X,Y,z,thick,c,kind='furniture'){
  const dx=X-x,dy=Y-y,length=Math.hypot(dx,dy);if(length<=.005)return;
  box((x+X)/2,(y+Y)/2,z,length,thick,thick,c,kind,Math.atan2(dy,dx));
 }
 // Main wall installation (above the existing sports net): navy backdrop,
 // metallic border and raised 2027 numerals. This is legible even when the
 // text atlas is disabled on low-end hardware.
 const panelW=4.22,panelH=1.30,py=2.57;
 box(cx,py,back,panelW,panelH,.075,palette.night,'board');
 for(const dy of [-1,1])box(cx,py+dy*panelH*.5,back-.045,panelW+.06,.046,.055,palette.gold);
 for(const dx of [-1,1])box(cx+dx*panelW*.5,py,back-.045,.046,panelH,.055,palette.gold);
 const glyphs={'2':'abged','0':'abcfed','7':'abc'};
 const digitWidth=.62,digitHeight=.63,bar=.080,zDigit=back-.089;
 for(const [i,d] of String(year).split('').entries()){
  const X=cx+(i-1.5)*.81,Y=py-.03,w=digitWidth,h=digitHeight;
  const lines={a:[X-w*.35,Y+h*.5,X+w*.35,Y+h*.5],
   b:[X+w*.43,Y+h*.43,X+w*.43,Y+.05],c:[X+w*.43,Y-.05,X+w*.43,Y-h*.43],
   d:[X-w*.35,Y-h*.5,X+w*.35,Y-h*.5],e:[X-w*.43,Y-.05,X-w*.43,Y-h*.43],
   f:[X-w*.43,Y+h*.43,X-w*.43,Y+.05],g:[X-w*.35,Y,X+w*.35,Y]};
  for(const k of glyphs[d]){const p=lines[k];segment(...p,zDigit,bar,palette.gold,'light');}
 }
 plaque(cx,py+.49,back-.073,3.54,.22,'SYLWESTER W SZKOLE');
 plaque(cx,py-.49,back-.073,3.54,.22,'SZCZĘŚLIWEGO NOWEGO ROKU!');
 // A small wayfinding label above the designated assembly corner.
 plaque(x1-.29,3.03,room.z+2.55,1.98,.33,'IMPREZA 2027',-1,0,palette.midnight,palette.pale);
 // Decorative light bars frame the backdrop. They are static coloured surfaces,
 // never real flashing lights, shadows, or an extra render pass.
 for(const side of [-1,1]){
  const X=cx+side*2.15;
  for(let i=0;i<3;i++){
   const Y=2.20+i*.40,c=[palette.cyan,palette.plum,palette.pink][i];
   box(X+side*.11,Y,back-.08,.075,.29,.085,c,'light',side*.12);
  }
  // Two hanging stars built from crossed bars rather than a texture.
  for(const [X,Y,sz] of [[cx+side*1.76,3.21,.22],[cx+side*2.42,3.02,.16]]){
   for(const a of [0,Math.PI/2,Math.PI/4,-Math.PI/4])box(X,Y,back-.12,sz,.037,.04,palette.pale,'light',a);
  }
 }
 // A high, shallow arc of bunting on the back wall. Thin decorations remain
 // above ordinary player reach and cannot obstruct sports or the walkways.
 const garlandLeft=x0+.72,garlandRight=x1-.78,arc=t=>3.44-.11*Math.sin(t*Math.PI);
 const span=garlandRight-garlandLeft,segments=12,gz=back-.14;
 for(let i=0;i<segments;i++){
  const t=i/segments,u=(i+1)/segments,x=garlandLeft+span*t,X=garlandLeft+span*u;
  segment(x,arc(t),X,arc(u),gz,.022,palette.gold);
  const mid=(t+u)*.5,xx=(x+X)*.5;
  box(xx,arc(mid)-.09,gz-.013,.22,.16,.028,shades[i%shades.length],'furniture',(i%2?.13:-.13));
  box(xx,arc(mid)-.205,gz-.013,.11,.11,.025,shades[i%shades.length],'furniture',Math.PI/4);
 }
 // Faceted birthday-style balloons: five thin bands read as a soft rounded
 // silhouette in the simple box renderer. No physics or drifting props.
 function balloon(x,y,z,c,size){
  const k=size/.40;for(const [dy,w,h] of [[-.142,.17,.078],[-.077,.29,.071],[.014,.365,.105],[.106,.28,.078],[.160,.16,.044]])box(x,y+dy*k,z,w*k,h*k,w*.73*k,c);
  box(x-.08*k,y+.079*k,z-.12*k,.050*k,.101*k,.022,palette.pale,'light',-.23);
  box(x,y-.205*k,z,.070*k,.047*k,.055*k,c);
  box(x,y-.355*k,z,.015,.25*k,.015,palette.cream,'furniture',-.10);
 }
 for(const side of [-1,1]){
  const x=cx+side*2.85;
  balloon(x-.26,2.50,back-.32,palette.pink,.38);
  balloon(x,2.77,back-.30,palette.gold,.44);
  balloon(x+.27,2.51,back-.34,palette.cyan,.39);
 }
 // Small mirror-ball silhouette hangs safely under the fictional ceiling.
 // Facets are static colours, with no shimmering animation or flicker.
 const bx=room.x,bz=room.z,by=3.19;
 box(bx,3.49,bz,.030,.28,.030,palette.wire);
 for(const [dy,w,h,c] of [[-.15,.15,.076,palette.blue],[-.080,.27,.078,palette.silver],[0,.37,.09,palette.silver],[.082,.27,.074,palette.gold],[.14,.15,.05,palette.pale]])box(bx,by+dy,bz,w,h,w,c,'furniture');
 for(const d of [-1,1]){
  box(bx+d*.112,by+.012,bz-.181,.10,.063,.021,palette.blue,'light');
  box(bx+d*.13,by-.068,bz+.105,.038,.06,.10,palette.cream,'light');
 }
 // Static confetti at the room margins, sparse and paper-thin. Existing
 // basketball and football court lines, tables and interaction locations stay
 // untouched. The seeded scatter is identical every run and edition.
 let seed=2027;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<22;i++){
  const t=random(),side=i%3,xx=side===0?x0+.38+random()*.72:x1-1.22+random()*.72;
  const zz=side===2?z0+.42+t*.80:z1-.78-t*.66;
  box(xx,.059+(i%3)*.0004,zz,.065+random()*.060,.007,.035+random()*.052,shades[i%shades.length]);
 }
 // Validate before touching the world to make partial decoration impossible.
 if(boxes.length>165||signs.length>3)return stats(world);
 world.boxes.push(...boxes);world.signs.push(...signs);
 return stats(world);
}
function remove(world=global.SchoolWorld){
 // This optional pre-render-only operation supports other editions; the active
 // renderer treats world geometry as static. A reload is required after toggle.
 if(!world)return stats(world);
 for(const a of [world.boxes,world.signs])if(Array.isArray(a))for(let i=a.length-1;i>=0;i--)if(a[i].eventDecor===TAG)a.splice(i,1);
 return stats(world);
}
global.SchoolNewYearDecor=Object.freeze({apply,remove,stats,year,roomId,stationId});
apply();
})(typeof window==='undefined'?globalThis:window);
