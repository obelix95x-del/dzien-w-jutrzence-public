'use strict';
const assert=require('node:assert/strict');
const {mount,build,actorCount}=require('../docs/chaplain-art');
const {createHash}=require('node:crypto');
assert.equal(actorCount,5);
const hash=faces=>createHash('sha256').update(JSON.stringify(faces)).digest('hex');
const prayer=build('prayer',0,true),listening=build('invitation',0,true);
assert(prayer.length>750&&prayer.length<3000);assert.notEqual(hash(prayer),hash(listening),'The voluntary action changes the actual geometry.');
assert.equal(hash(prayer),hash(build('prayer',80,true)),'No time-dependent motion when accessibility preference enabled.');
assert.notEqual(hash(build('prayer',0)),hash(build('prayer',.9)),'Quiet bow/breath motion is actually implemented.');
assert(new Set(prayer.map(p=>p.color)).size>85,'Distinct materials and facets.');
let prev=Infinity;for(const f of prayer){
 assert(Number.isFinite(f.depth)&&f.depth<=prev&&f.depth>0);prev=f.depth;
 assert(f.points.length>=3&&f.points.every(p=>p.every(Number.isFinite)));
 for(const [x,y] of f.points){for(const [w,h,k] of [[320,320/1.65,1.26],[600,600/2.2,.975]]){
  assert(.485*w+x*w*k>0&&.485*w+x*w*k<w);assert(.46*h-y*w*k>0&&.46*h-y*w*k<h);
 }}
}
function harness(reduced=false,hidden=false,deviceWidth=340){
 let paths=0,gradient=0,raf=new Map(),seq=0,removed=false,clock=10;const listeners=new Map(),media=new Map(),watch={},ctx={
  beginPath(){},moveTo(x,y){assert(Number.isFinite(x+y));},lineTo(x,y){assert(Number.isFinite(x+y));},fill(){paths++;},closePath(){},fillRect(){},
  createLinearGradient(){gradient++;return{addColorStop(){}}}
 };
 const el={style:{},setAttribute(a,v){this[a]=v;},getContext:k=>k==='2d'?ctx:null,remove(){removed=true;}};
 const doc={hidden,createElement:n=>{assert.equal(n,'canvas');return el;},addEventListener:(k,fn)=>listeners.set(k,fn),removeEventListener:k=>listeners.delete(k)};
 doc.defaultView={devicePixelRatio:2,performance:{now:()=>clock},matchMedia:()=>({matches:reduced,addEventListener:(k,fn)=>media.set(k,fn),removeEventListener:k=>media.delete(k)}),
  requestAnimationFrame(fn){const id=++seq;raf.set(id,fn);return id;},cancelAnimationFrame:id=>raf.delete(id),
  ResizeObserver:class{constructor(fn){watch.resize=fn;}observe(){}disconnect(){delete watch.resize;}},
  IntersectionObserver:class{constructor(fn){watch.intersect=fn;}observe(){}disconnect(){delete watch.intersect;}}
 };
 let host={clientWidth:deviceWidth,ownerDocument:doc,appendChild(c){assert.equal(c,el);}};
 let api=mount(host,{reducedMotion:false});assert.equal(el['aria-hidden'],'true');
 return {el,get paths(){return paths;},get frames(){return raf.size;},get gradients(){return gradient;},get removed(){return removed;},
  api,doc,watch,media,listeners,frame(ms){clock+=ms;let p=[...raf];raf.clear();p.forEach(([,fn])=>fn(clock));}};
}
let m=harness(true);assert(m.paths>1000&&m.frames===0&&m.el.width===510);let p=m.paths;
m.api.setPhase('prayer');assert(m.paths>p&&m.frames===0);m.api.dispose();m.api.dispose();assert(m.removed&&m.media.size===0&&m.listeners.size===0);assert.deepEqual(m.watch,{});
m=harness(false,false,620);assert.equal(m.frames,1);assert.equal(m.el.width,900);m.frame(160);p=m.gradients;
m.frame(12);assert.equal(m.gradients,p);m.frame(80);assert.equal(m.gradients,p+1);
m.watch.intersect([{isIntersecting:false}]);assert.equal(m.frames,0);p=m.paths;m.api.setPhase('silence');assert.equal(m.paths,p);
m.watch.intersect([{isIntersecting:true}]);assert.equal(m.frames,1);m.doc.hidden=true;m.listeners.get('visibilitychange')();assert.equal(m.frames,0);
m.doc.hidden=false;m.listeners.get('visibilitychange')();assert.equal(m.frames,1);m.api.dispose();assert.equal(m.frames,0);
let empty=mount(null,{});empty.setPhase('prayer');empty.dispose();
console.log('PASS 5 fictional 3D figures, depth-sorted faces, actual phase/pose differences, two responsive layouts, reduced motion, throttling, offscreen/visibility pause and idempotent disposal.');
