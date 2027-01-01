'use strict';
// Unit/placement checks for the ornamental garden; no live services or named characters.
const assert=require('node:assert/strict');
global.window=global;require('../docs/faculty.js');require('../docs/world.js');
const w=SchoolWorld,a=w.boxes.filter(q=>q.gardenArt),part=k=>a.filter(q=>q.gardenArt===k);
const replacedTiles=4*23;
assert(a.length>0&&a.length-replacedTiles<=120,'net garden geometry must stay inexpensive');
assert(a.every(q=>q.floor===0&&q.kind==='furniture'&&/^#[a-f0-9]{6}$/i.test(q.color)));
assert(a.every(q=>[q.x,q.y,q.z,q.w,q.h,q.d,q.rotZ||0].every(Number.isFinite)&&[q.w,q.h,q.d].every(n=>n>0)));
assert(a.every(q=>q.z-q.d/2>45||q.z+q.d/2<42.3),'keep decorative pieces outside the garden walk');
for(const group of [w.interactables,w.colliders,w.seats,w.npcs,w.rooms])assert(!group.some(q=>q.gardenArt));
assert(w.interactables.some(q=>q.id==='ogrod-odpoczynek'&&q.kind==='rest'),'existing rest station');
const near=(x,y,n=1e-4)=>Math.abs(x-y)<n;
for(const x of [-10.5,-1.7,10.5]){
 const local=k=>part(k).filter(q=>near(q.x,x,.67));
 assert.equal(local('soil').length,1);assert.equal(local('clay-rim').length,4);
 assert.equal(local('stem').length,4);assert.equal(local('leaf').length,8);
 assert.equal(local('lavender').length,2);assert.equal(local('daisy').length,2);
 for(const q of local('stem'))assert(near(q.y-q.h/2,.104,.001),'stem touches soil');
 assert(local('leaf').some(q=>q.rotZ<0)&&local('leaf').some(q=>q.rotZ>0));
}
for(const x of [-4.4,12.4]){
 assert.equal(w.seats.filter(q=>q.benchX===x&&q.z===45.3).length,3);
 assert.equal(part('seat-slat').filter(q=>q.x===x).length,3);
}
const tiles=part('botanical-tile');assert.equal(new Set(tiles.map(q=>q.color)).size,7);
for(const x of [-9,-3,6,9]){
 const panel=tiles.filter(q=>near(q.x,x,1.32));
 assert.equal(new Set(panel.map(q=>q.y)).size,8);
 assert(panel.some(q=>q.w>.5),'adjacent, same-colour tesserae share one mesh');
 assert(panel.every(q=>Math.abs(q.x-x)+q.w/2<1.32&&q.y-q.h/2>1.22&&q.y+q.h/2<2.58));
}
console.log('Garden: 3 planted beds, 2 refinished usable benches, 4 botanical panels; +'+(a.length-replacedTiles)+' static boxes net.');
