'use strict';
const assert=require('node:assert/strict');
require('../dist/render-pacer.js');
function fake(){
 let serial=0,t=0,lost=false,answer=1;const handles=new Set(),calls=[];
 const gl={SYNC_GPU_COMMANDS_COMPLETE:3, TIMEOUT_EXPIRED:1, ALREADY_SIGNALED:2,CONDITION_SATISFIED:4,WAIT_FAILED:5,
  fenceSync(condition,flags){assert.equal(condition,3);assert.equal(flags,0);const h={id:++serial};handles.add(h);return h;},
  clientWaitSync(h,flags,timeout){assert(handles.has(h));assert.equal(flags,0);assert.equal(timeout,0);calls.push(h);return answer;},
  deleteSync(h){assert(handles.has(h));handles.delete(h);},
  flush(){},isContextLost:()=>lost
 };
 return {gl,now:()=>t,advance:n=>{t+=n;},answer:n=>{answer=n;},lose(){lost=true;handles.clear();},handles,calls};
}
{
 const f=fake(),p=SchoolRenderPacer.create(f.gl,{webgl2:true,now:f.now}),rendered=[];
 for(let frame=0;frame<100;frame++){
   if(p.before()==='ready'){rendered.push(frame);p.after();}
   f.advance(16);
 }
 assert.deepEqual(rendered,[0]);assert.equal(f.handles.size,1);assert.equal(p.stats().deferred,99);
 assert(p.holdsFrame());
 f.answer(f.gl.CONDITION_SATISFIED);assert.equal(p.before(),'ready');p.after();assert.equal(f.handles.size,1);
 assert.equal(p.stats().completed,1);
 // A diagnostic draw leaves a single newer marker for all earlier commands.
 p.after(true);assert.equal(f.handles.size,1);
 f.lose();assert.equal(p.before(),'unavailable');p.dispose(true);p.dispose(true);assert(!p.holdsFrame());
}
{
 const f=fake(),p=SchoolRenderPacer.create(f.gl,{webgl2:true,now:f.now});
 assert.equal(p.before(),'ready');p.after();f.answer(f.gl.WAIT_FAILED);f.advance(16);
 assert.equal(p.before(),'deferred');assert.equal(p.stats().mode,'cadence');assert.equal(f.handles.size,0);
 f.advance(100);assert.equal(p.before(),'ready');p.after();assert.equal(p.before(),'deferred');
 f.advance(34);assert.equal(p.before(),'ready');p.dispose();assert.equal(p.before(),'unavailable');
}
{
 const f=fake(),p=SchoolRenderPacer.create(f.gl,{webgl2:false,now:f.now});
 assert.equal(p.before(),'ready');p.after();assert.equal(p.stats().mode,'cadence');
 for(let i=0;i<32;i++){f.advance(1);assert.equal(p.before(),'deferred');}
 f.advance(2);assert.equal(p.before(),'ready');p.after();assert.equal(f.calls.length,0);
 assert(f.handles.size===0);p.dispose();
}
{
 const f=fake();f.gl.fenceSync=()=>null;const p=SchoolRenderPacer.create(f.gl,{webgl2:true,now:f.now});
 assert.equal(p.before(),'ready');p.after();assert.equal(p.stats().failures,1);assert.equal(p.before(),'deferred');p.dispose();
}
console.log('Live rendering: one fence in flight, zero wait timeout, newest frame only, context loss/disposal and conservative WebGL1/failure cadence.');
