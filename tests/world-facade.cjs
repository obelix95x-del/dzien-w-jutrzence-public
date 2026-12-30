'use strict';
// Fictional facade visibility regression over actual world boxes. The two
// peripheral plaques were behind canopy supports from the ordinary spawn.
const assert=require('node:assert/strict');
global.window=global;require('../dist/faculty.js');require('../dist/world.js');
const w=SchoolWorld,occluders=w.boxes.map(b=>typeof w.physical==='function'?w.physical(b):b),ids=['SZKOŁA','WITAJ W GRZE!'];
const signs=ids.map(t=>{const s=w.signs.filter(x=>x.text===t);assert.equal(s.length,1,t);return s[0];});
assert.equal(w.signs.filter(s=>s.text==='SZKOŁA • JUTRZENKA').length,1);
for(const s of signs){
 const b=w.boxes.find(b=>b.kind==='sign'&&Math.abs(b.x-s.x)<1e-8&&Math.abs(b.y-s.y)<1e-8&&Math.abs(b.z-.036-s.z)<1e-8);
 assert(b,s.text+' plaque backdrop missing');
 assert.equal(s.normal.x,0);assert.equal(s.normal.z,-1);
 assert(Math.abs(b.z+b.d/2+.11)<.001,s.text+' backdrop not mounted on facade');
 if(s.text==='SZKOŁA')assert(s.y-s.height/2>.735&&s.y+s.height/2<1.147,'left sign overlaps sill/base trim');
 else assert(s.y-s.height/2>2.855&&s.y+s.height/2<3.65,'welcome sign overlaps window/roof');
}
function hit(p,q,b){let lo=0,hi=1;for(const [i,k,dim] of [[0,'x','w'],[1,'y','h'],[2,'z','d']]){
 const delta=q[i]-p[i],low=b[k]-b[dim]/2,high=b[k]+b[dim]/2;
 if(Math.abs(delta)<1e-9){if(p[i]<low||p[i]>high)return false;}else{const u=(low-p[i])/delta,v=(high-p[i])/delta;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>hi)return false;}
}return lo<.99999&&hi>0;}
const eyes=[[w.spawn.x,1.62,w.spawn.z],[0,1.62,-6],[0,1.62,-4.7],[-.60,1.62,-6],[.60,1.62,-6]];
let count=0;
for(const c of eyes)for(const s of signs)for(let i=0;i<9;i++)for(let j=0;j<3;j++){
 const q=[s.x+(i-4)*s.width*.09,s.y+(j-1)*s.height*.23,s.z-.001];
 const obstructed=occluders.find(b=>b.z-b.d/2<q[2]&&b.z+b.d/2>c[2]&&!b.rotX&&!b.rotZ&&hit(c,q,b));
 assert(!obstructed,s.text+' obstructed from '+c.join(',')+' by '+JSON.stringify(obstructed));
 count++;
}
console.log(JSON.stringify({plaques:signs.length,views:eyes.length,clearStaticSamples:count,actors:w.npcs.length,stations:w.interactables.length,seats:w.seats.length}));
