'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;const dist=process.env.SCHOOL_DIST||path.join(__dirname,'../docs');
for(const f of ['faculty','world','concert-hall'])require(path.join(dist,f+'.js'));
const w=SchoolWorld,original={boxes:w.boxes.length,signs:w.signs.length,colliders:w.colliders.length,rooms:w.rooms.length,npcs:w.npcs.length,interactions:w.interactables.length};
require(path.join(dist,'concert-roof-sign.js'));
const R=SchoolConcertRoofSign,s=R.create(w);assert(s&&Object.isFrozen(s));assert.equal(s.text,'Sylwester z Dwójką');assert.equal(R.text,s.text);
assert(s.width>26&&s.width<31);assert(s.height>3&&s.height<4.2);assert(s.center.z<55&&s.center.y>10);
assert(s.boxes.length<120&&s.boxes.length>50);assert.equal(s.letters.map(g=>g.character).join(''),s.text.replaceAll(' ',''));
assert(s.letterBoxes.length>50);
for(const b of s.boxes){
 assert(b.concertRoofSign===true&&b.floor===0);assert(Object.isFrozen(b));assert([b.x,b.y,b.z,b.w,b.h,b.d].every(Number.isFinite));
 assert(b.y>b.h*.5);assert(b.w>0&&b.h>0&&b.d>0);assert.match(b.color,/^#[a-f0-9]{6}$/i);
 assert(b.x-b.w*.5>=-16&&b.x+b.w*.5<=16);assert(b.z-b.d*.5>=54.1&&b.z+b.d*.5<=55.5);
 if(b.part==='letter')assert(b.y-b.h*.5>9.3,'letter clips roofline');
}
assert(s.letterBoxes.some(b=>b.character==='ó'&&b.row===0),'acute accent is actual geometry');
assert(s.letterBoxes.some(b=>b.character==='ą'&&b.rowEnd===9),'ogonek is actual geometry');
assert(s.letterBoxes.some(b=>b.character==='j'&&b.rowEnd===8),'descender is actual geometry');
assert.equal(s.boxes.length,s.supports.length+s.letterBoxes.length);
assert.deepEqual({boxes:w.boxes.length,signs:w.signs.length,colliders:w.colliders.length,rooms:w.rooms.length,npcs:w.npcs.length,interactions:w.interactables.length},original);
assert(!w.boxes.some(b=>b.concertRoofSign),'transient lettering must not enter permanent world geometry');
assert.equal(R.create({}),null);
const still=s.frame(1,true),still2=s.frame(100,true);assert.equal(still,still2);assert.equal(still,s.boxes);
const a=s.frame(0,false),same=s.frame(.01,false);assert.equal(a,same,'quantised animation frame cache');
const b=s.frame(3.2,false);assert(a.some((u,i)=>u.color!==b[i].color),'there must be an actual color animation');
for(let i=0;i<a.length;i++){for(const key of ['x','y','z','w','h','d','part','letterIndex'])assert.equal(a[i][key],b[i][key]);
 const c=u=>[1,3,5].map(k=>parseInt(u.color.slice(k,k+2),16)),base=c(s.boxes[i]),now=c(b[i]);for(let k=0;k<3;k++)assert(Math.abs(now[k]-base[k])<=40,'no harsh flashing or color swing');
}
for(const t of [NaN,Infinity,-Infinity,-100,0,1800])assert(s.frame(t,false).every(b=>/^#[a-f0-9]{6}$/i.test(b.color)));
console.log(JSON.stringify({text:s.text,letters:s.letters.length,letterBoxes:s.letterBoxes.length,boxes:s.boxes.length,triangles:s.boxes.length*12,width:s.width,height:s.height,center:s.center,polishDiacritics:true,transient:true,reducedMotion:true}));
