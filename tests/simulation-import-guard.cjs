/* A file-selection token is in-memory/opaque; no storage serialization or
 * destructive action. Optional guard preserves legacy direct import API. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=global;require('../dist/lessons.js');require('../dist/sim.js');
const {create,storageKey:K,prepareRawBackup}=SchoolSim,legacy=K.replace(/2$/,'1');
const fixture=fs.readFileSync(path.join(__dirname,'fixtures/simulation-v2-upstream.json'),'utf8'),broken='{"version":3,"future":true}';
function store(current=fixture,older=fixture){
 const data=new Map([[K,current],[legacy,older]]);
 return {writes:0,readsAvailable:true,getItem(k){if(!this.readsAvailable)throw Error('denied');return data.get(k)??null;},setItem(k,v){this.writes++;data.set(k,String(v));},removeItem(){throw Error('no delete');}};
}
{
 const st=store(broken),sim=create(st),raw=sim.exportRawBackup(),candidate=prepareRawBackup(raw.text,'v1').text;
 const stringify=JSON.stringify;let calls=0,g;
 try{JSON.stringify=function(...args){calls++;return stringify(...args);};g=sim.captureImportGuard();assert(g.ok);assert(sim.checkImportGuard(g.guard).ok);}
 finally{JSON.stringify=stringify;}
 assert.equal(calls,0,'guard must not serialize raw or journal');assert.equal(st.writes,0);
 const before=sim.state;st.setItem(legacy,'newer-other-tab');
 assert.equal(sim.checkImportGuard(g.guard).reason,'conflict');
 assert.equal(sim.importSave(candidate,{replaceProtected:true,guard:g.guard}).reason,'conflict');
 assert.strictEqual(sim.state,before);assert.equal(st.getItem(K),broken);assert.equal(st.getItem(legacy),'newer-other-tab');assert.equal(st.writes,1);
}
{
 const st=store(broken),sim=create(st),g=sim.captureImportGuard(),before=sim.state;assert(g.ok);
 // Explicit reread of the same protected raw keeps the playable state but
 // changes which observation a selection belongs to.
 assert.equal(sim.load(),false);assert.strictEqual(sim.state,before);
 assert.equal(sim.checkImportGuard(g.guard).reason,'stale-selection');
 const fresh=sim.captureImportGuard();assert(fresh.ok);assert(sim.checkImportGuard(fresh.guard).ok);
 st.readsAvailable=false;assert.equal(sim.checkImportGuard(fresh.guard).reason,'unavailable');
 assert.equal(sim.importSave(fixture,{replaceProtected:true,guard:fresh.guard}).reason,'unavailable');
 assert.strictEqual(sim.state,before);assert.equal(st.writes,0);
}
{
 const st=store(broken),sim=create(st),g=sim.captureImportGuard();assert(g.ok);
 sim.markActivity('gym');
 assert.equal(sim.checkImportGuard(g.guard).reason,'stale-selection');
 assert.equal(sim.importSave(fixture,{replaceProtected:true,guard:g.guard}).reason,'stale-selection');
 assert.equal(sim.state.xp,2);assert.equal(st.writes,0);
}
{
 const st=store(),sim=create(st),other=create(null),candidate=other.exportSave(),g=sim.captureImportGuard();
 assert(g.ok);assert.equal(other.checkImportGuard(g.guard).reason,'stale-selection');
 st.setItem(legacy,'unrelated-new-value');assert(sim.checkImportGuard(g.guard).ok);
 assert(sim.importSave(candidate,{replaceProtected:true,guard:g.guard}).persisted);
 assert.equal(st.getItem(legacy),'unrelated-new-value');assert.equal(sim.checkImportGuard(g.guard).reason,'stale-selection');
}
{
 const st=store(),sim=create(st),g=sim.captureImportGuard(),before=sim.state;assert(g.ok);
 // An unobserved current change may arrive before storage event delivery.
 // The final ordinary import check must still fail, not overwrite it.
 st.setItem(K,'changed-current');
 assert(sim.checkImportGuard(g.guard).ok);
 assert.equal(sim.importSave(fixture,{guard:g.guard}).reason,'conflict');
 assert.strictEqual(sim.state,before);assert.equal(st.getItem(K),'changed-current');
}
{
 // Ordinary fallback with unavailable storage remains possible and does not
 // attempt a write. Guard does not widen protected scope.
 const sim=create(null),g=sim.captureImportGuard();assert(g.ok);
 assert(sim.checkImportGuard(g.guard).ok);const r=sim.importSave(fixture,{guard:g.guard});
 assert(r.ok&&!r.persisted);assert.equal(sim.exportSave(),fixture);
 assert.equal(sim.checkImportGuard(g.guard).reason,'stale-selection');
}
console.log('Opaque import guard: no serialization; state/status/instance/observation invalidation; both protected keys, denied reads, ordinary fallback and final active-slot comparison — pass.');
