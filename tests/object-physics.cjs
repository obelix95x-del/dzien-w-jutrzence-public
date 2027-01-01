/* Deterministic isolated tabletop animation, no world references. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const A=require(path.join(__dirname,'../docs/object-physics.js'));
const snapshot=g=>g.props.map(({id,x,y,z,vx,vy,vz})=>({id,x,y,z,vx,vy,vz}));
const within=g=>g.props.every(p=>
 [p.x,p.y,p.z,p.vx,p.vy,p.vz,p.radius].every(Number.isFinite)&&
 p.y>=-1e-9&&p.y<=.45+1e-9&&
 p.x>=g.bounds.minX+p.radius-1e-9&&p.x<=g.bounds.maxX-p.radius+1e-9&&
 p.z>=g.bounds.minZ+p.radius-1e-9&&p.z<=g.bounds.maxZ-p.radius+1e-9);
const g=A.create(),orig=snapshot(g),refs=g.props.slice();
assert.deepEqual(g.props.map(p=>p.id),['book','ball','plant']);
assert.equal(g.held,null);assert(!g.moving);assert.equal(g.tick(.2),0);
assert(!g.pick('bad'));assert(!g.pick({id:'book'}));assert(!g.move(0,0));assert(!g.drop());assert(!g.toss());
assert(g.pick('book'));assert.equal(g.held,refs[0]);assert.equal(g.held.y,.45);
assert(!g.pick('plant'));assert(!g.move(NaN,0));assert(!g.move(0,Infinity));assert(!g.move('1',0));
assert(g.move(1e8,-1e8));assert(within(g));assert.equal(g.held.x,g.bounds.maxX-g.held.radius);
const x=g.held.x,z=g.held.z;
assert(g.drop());assert(!g.held);assert(g.moving);assert(!g.drop());
assert.equal(g.tick(3600),A.MAX_STEPS);assert(g.moving,'A long stall must not catch up instantly');
for(let i=0;i<60;i++){g.tick(1/120);assert(within(g));}
assert(!g.moving);assert.equal(refs[0].y,0);assert.equal(refs[0].x,x);assert.equal(refs[0].z,z);
assert.deepEqual([refs[0].vx,refs[0].vy,refs[0].vz],[0,0,0]);
assert(g.pick('ball'));assert(g.move(1.2,.3));assert(g.toss());assert.equal(g.tick(1/60),2);
assert(g.pick('ball'),'Current easing can be interrupted with a pick');assert.equal(g.held.y,.45);
assert.deepEqual([g.held.vx,g.held.vy,g.held.vz],[0,0,0]);
assert(!g.moving);assert(g.reset());assert.deepEqual(snapshot(g),orig);assert.deepEqual(g.props,refs);
function run(hz,action,seconds){
 const g=A.create();assert(g.pick('plant'));g.move(-1.3,-.6);assert(g[action]());
 let steps=0;
 for(let i=0;i<seconds*hz;i++){steps+=g.tick(1/hz);assert(within(g));}
 return {state:snapshot(g),steps,moving:g.moving};
}
for(const action of ['drop','toss']){
 for(const sec of [.2,.6]){
  const a=run(30,action,sec),b=run(60,action,sec),c=run(120,action,sec);
  assert.deepEqual(a,b);assert.deepEqual(b,c);
  if(sec===.6)assert(!a.moving);
  console.log(action,sec+'s',a.steps+' fixed steps, identical state at 30/60/120 updates/s');
 }
}
let peak=0,total=0;
for(let i=0;i<1000;i++){
 assert(g.pick('book'));assert(g.move(i%2?-50:50,i%2?50:-50));assert(g.toss());
 for(let j=0;j<20;j++){const n=g.tick(.25);peak=Math.max(peak,n);total+=n;assert(within(g));}
 assert(!g.moving);g.reset();
}
assert.equal(g.props.length,3);assert(peak<=A.MAX_STEPS);
assert.equal(g.tick(Infinity),0);assert.equal(g.tick(NaN),0);assert.equal(g.tick(-2),0);
console.log('PASS 1,000 cycles, bounded inventory of 3, max '+peak+' catch-up steps/callback; '+total+' tested logical steps.');


const heights=A.create(),ball=heights.props[1];
assert(heights.pick('ball'));assert(heights.drop());
let y=ball.y,lowered=false,rebounded=false;
for(let i=0;i<80;i++){heights.tick(1/120);assert(within(heights));if(ball.y<.03)lowered=true;if(lowered&&ball.y>y+.001)rebounded=true;y=ball.y;}
assert(rebounded,'Ball shows a small visible scripted rebound on mat');assert.equal(ball.y,0);
const book=heights.props[0];assert(heights.pick('book'));assert(heights.drop());let last=book.y;
for(let i=0;i<80;i++){heights.tick(1/120);assert(book.y<=last+1e-10,'Book settles softly without rebounding');last=book.y;}
assert.equal(book.y,0);
console.log('PASS distinct cosmetic fall and small ball rebounds, no collision or damage.');
