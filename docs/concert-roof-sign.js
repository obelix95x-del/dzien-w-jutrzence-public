/* V41: original extruded lettering for the invented concert hall, never a
 * broadcaster logo. The only inscription is the requested title. The geometry
 * is transient: it is NOT inserted into world.boxes, signs, collisions, saves
 * or maps. The renderer decides whether the event is currently active. */
(function(global){
'use strict';
const TITLE='Sylwester z Dwójką',TAG='concert-roof-sign-v41';
// Original 10-row pixel lettering. Rows 0-1 carry accents, lower-case body
// is rows 3-7, and rows 8-9 show descenders/ogonek. Actual mixed case is used.
const font={
 S:['00000','01111','10000','10000','01110','00001','00001','11110','00000','00000'],
 y:['0000','0000','0000','1001','1001','1001','1001','0111','0001','0110'],
 l:['00','10','10','10','10','10','10','11','00','00'],
 w:['00000','00000','00000','10001','10001','10101','10101','01010','00000','00000'],
 e:['0000','0000','0000','0110','1001','1111','1000','0111','0000','0000'],
 s:['0000','0000','0000','0111','1000','0110','0001','1110','0000','0000'],
 t:['000','010','010','111','010','010','010','011','000','000'],
 r:['0000','0000','0000','1011','1100','1000','1000','1000','0000','0000'],
 z:['0000','0000','0000','1111','0001','0010','0100','1111','0000','0000'],
 D:['00000','11110','10001','10001','10001','10001','10001','11110','00000','00000'],
 ó:['0010','0100','0000','0110','1001','1001','1001','0110','0000','0000'],
 j:['000','001','000','001','001','001','001','001','101','010'],
 k:['0000','1000','1000','1001','1010','1100','1010','1001','0000','0000'],
 ą:['0000','0000','0000','0110','0001','0111','1001','0111','0010','0001']
};
const tones=['#ffe19a','#ffcf69','#f9eabc','#c2e9e9','#7fd9df','#a4e8e8'];
const r=n=>+n.toFixed(3),clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function tint(hex,f){
 const c=[1,3,5].map(i=>clamp(Math.round(parseInt(hex.slice(i,i+2),16)*f),0,255).toString(16).padStart(2,'0'));
 return '#'+c.join('');
}
// Merge adjacent pixels vertically when they have identical horizontal runs.
// The lettering is true 3D rectangular extrusion, not a textured photo/font,
// and the entire sign remains a small number of ordinary renderer primitives.
function rectangles(rows){
 const out=[],open=new Map();
 for(let j=0;j<rows.length;j++){
  const row=rows[j],present=new Set();
  for(let i=0;i<row.length;){if(row[i]!=='1'){i++;continue;}const start=i;while(i<row.length&&row[i]==='1')i++;
   const key=start+':'+i;present.add(key);const old=open.get(key);
   if(old)old.row2=j;else open.set(key,{col:start,col2:i-1,row:j,row2:j});
  }
  for(const [key,rect] of [...open])if(!present.has(key)){out.push(rect);open.delete(key);}
 }
 out.push(...open.values());return out;
}
function create(world=global.SchoolWorld){
 const h=world?.concertHall;if(!h?.bounds||h.roomId!=='party-hall')return null;
 const {minX,maxX,minZ}=h.bounds;
 if(![minX,maxX,minZ].every(Number.isFinite)||maxX-minX<20)return null;
 const centerX=(minX+maxX)/2,front=minZ-.34;
 let cells=0;
 for(const ch of TITLE)cells+=(ch===' '?2:font[ch].at(0).length+1);
 cells--; // no tracking after the final character
 const unit=Math.min(.342,(maxX-minX-2.6)/cells),width=cells*unit,backW=width+.65,height=unit*10+.24;
 const bottom=9.30,top=bottom+height,midY=(bottom+top)/2,glyphTop=top-.12;
 const boxes=[],letterBoxes=[],supports=[];
 function box(x,y,z,w,H,d,color,part='support',extra={}){
  const b=Object.freeze({x:r(x),y:r(y),z:r(z),w:r(w),h:r(H),d:r(d),color,kind:part==='letter'||part==='rim'?'light':'furniture',floor:0,concertRoofSign:true,eventDecor:TAG,part,...extra});
  boxes.push(b);if(part==='letter')letterBoxes.push(b);else supports.push(b);return b;
 }
 // Deep matte, original neutral frame and metallic edge. It stands above the
 // fictional roof ridge and gives the alternating gold/ice lettering contrast.
 // Roof supports are part of the same event-only render object.
 box(centerX,midY,front+.10,backW,height,.28,'#222c41');
 box(centerX,top-.045,front-.069,backW,.088,.095,'#cfb575','rim');
 box(centerX,bottom+.045,front-.069,backW,.088,.095,'#80c9d2','rim');
 for(const s of [-1,1])box(centerX+s*(backW*.5-.045),midY,front-.069,.085,height,.095,'#7fa5b7','rim');
 for(const x of [-12,-8,-4,0,4,8,12]){
  const X=centerX+x*(backW/28),roofY=7.40+1.78*clamp(1-Math.abs(X-centerX)/((maxX-minX)*.5),0,1);
  const y0=roofY-.14,y1=bottom+.18;
  box(X,(y0+y1)/2,front+.48,.19,y1-y0,.23,'#64798c');
 }
 let offset=0,index=0;
 const letters=[];
 for(const ch of TITLE){
  if(ch===' '){offset+=2;index++;continue;}
  const rows=font[ch],w=rows[0].length;
  const X=centerX-width*.5+offset*unit,colour=index<10?tones[index%3]:tones[3+index%3];
  const glyph=Object.freeze({character:ch,index,x:r(X+w*unit*.5),width:r(w*unit),rectangles:rectangles(rows).length});
  letters.push(glyph);
  for(const q of rectangles(rows)){
   const x=X+(q.col+q.col2+1)*unit*.5,y=glyphTop-(q.row+q.row2+1)*unit*.5;
   // A narrow seam is intentionally retained to read like physical LED block
   // lettering, with a solid projection shadow and side faces.
   box(x,y,front-.125,(q.col2-q.col+1)*unit-.009,(q.row2-q.row+1)*unit-.009,.25,colour,'letter',
    {letterIndex:index,character:ch,baseColor:colour,row:q.row,rowEnd:q.row2,col:q.col,colEnd:q.col2});
  }
  offset+=w+1;index++;
 }
 const center=Object.freeze({x:r(centerX),y:r(midY),z:r(front),floor:0});
 const bounds=Object.freeze({minX:r(centerX-backW*.5),maxX:r(centerX+backW*.5),minY:r(Math.min(...boxes.map(b=>b.y-b.h*.5))),maxY:r(top),minZ:r(front-.25),maxZ:r(front+.60)});
 Object.freeze(boxes);Object.freeze(letterBoxes);Object.freeze(supports);Object.freeze(letters);
 let key='',cached=null;
 function frame(time=0,reduced=false){
  // A slow wave of warm/cool brightness passes over the lettering; no rapid
  // flashing, zero geometry changes, no animation when reduced motion is set.
  const seconds=Number.isFinite(Number(time))?Math.max(0,Number(time)):0,t=reduced?0:Math.floor(seconds*8)/8,k=reduced?'still':String(t);
  if(k===key&&cached)return cached;
  key=k;
  if(reduced){cached=boxes;return cached;}
  cached=Object.freeze(boxes.map(b=>{
   if(b.part!=='letter')return b;
   const wave=.94+.055*Math.sin(t*.83-b.letterIndex*.49)+.020*Math.sin(t*.43+b.letterIndex*.13);
   return Object.freeze({...b,color:tint(b.baseColor,wave)});
  }));
  return cached;
 }
 return Object.freeze({text:TITLE,tag:TAG,boxes,letterBoxes,supports,letters,bounds,center,width:r(backW),height:r(height),frame});
}
global.SchoolConcertRoofSign=Object.freeze({create,text:TITLE,tag:TAG});
if(typeof module!=='undefined'&&module.exports)module.exports=global.SchoolConcertRoofSign;
})(typeof window==='undefined'?globalThis:window);
