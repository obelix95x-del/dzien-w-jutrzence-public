/* The protected replacement consent must be scoped to both observed raw
 * strings, including the legacy slot selected in the recovery preview.
 * Deliberately inject changes at each check around serialization/write.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=global;require('../dist/lessons.js');require('../dist/sim.js');
const {create,storageKey:K,prepareRawBackup,inspectRawBackup}=SchoolSim,legacy=K.replace(/2$/,'1');
const fixture=fs.readFileSync(path.join(__dirname,'fixtures/simulation-v2-upstream.json'),'utf8'),broken='{"version":99,"future":true}';
const old=JSON.stringify({version:1,day:1,grades:[{day:1,subject:'math',lessonId:'historical-fictional-topic',correct:1,total:2}]});
function memory(current=broken,older=old){
 const map=new Map([[K,current],[legacy,older]]);
 return {writes:0,deletes:0,readsAvailable:true,getItem(k){if(!this.readsAvailable)throw Error('denied');return map.get(k)??null;},
   setItem(k,v){this.writes++;map.set(k,String(v));},removeItem(k){this.deletes++;map.delete(k);}};
}
function preview(storage){
 const sim=create(storage);sim.markActivity('gym');assert.equal(sim.persistence,'protected');
 const box=sim.exportRawBackup();assert(box.ok);const info=inspectRawBackup(box.text);
 assert.equal(info.slots.find(s=>s.key==='v1').status,'readable');
 const p=prepareRawBackup(box.text,'v1');assert(p.ok);return {sim,text:p.text,previous:sim.state};
}
for(const key of [K,legacy]){
 const st=memory(),{sim,text,previous}=preview(st);
 st.setItem(key,'newer-other-tab');const before=st.writes;
 const r=sim.importSave(text,{replaceProtected:true});assert.deepEqual(r,{ok:false,reason:'conflict'});
 assert.strictEqual(sim.state,previous);assert.equal(st.writes,before);assert.equal(st.deletes,0);
 assert.equal(st.getItem(K),key===K?'newer-other-tab':broken);
 assert.equal(st.getItem(legacy),key===legacy?'newer-other-tab':old);
}
{
 const st=memory(),{sim,text,previous}=preview(st);
 st.readsAvailable=false;const r=sim.importSave(text,{replaceProtected:true});
 assert.deepEqual(r,{ok:false,reason:'unavailable'});assert.strictEqual(sim.state,previous);assert.equal(st.writes,0);assert.equal(st.deletes,0);
 st.readsAvailable=true;assert.equal(st.getItem(K),broken);assert.equal(st.getItem(legacy),old);
 // User may retry the same scoped explicit restoration, but only after both
 // reads are again available and exact.
 assert(sim.importSave(text,{replaceProtected:true}).persisted);assert.equal(st.getItem(legacy),old);
}
for(const race of [K,legacy,'deny-read']){
 const st=memory(),{sim,text,previous}=preview(st);const stringify=JSON.stringify;
 let injected=false;
 try{
   JSON.stringify=function(value,...args){
     const result=stringify(value,...args);
     if(!injected&&value?.version===2&&Array.isArray(value.grades)&&args.length===0){
       injected=true;
       if(race==='deny-read')st.readsAvailable=false;else st.setItem(race,'after-serialize');
     }
     return result;
   };
   const r=sim.importSave(text,{replaceProtected:true});
   assert(injected);assert.deepEqual(r,{ok:false,reason:race==='deny-read'?'unavailable':'conflict'});assert.strictEqual(sim.state,previous);
 }finally{JSON.stringify=stringify;st.readsAvailable=true;}
 assert.equal(st.writes,race==='deny-read'?0:1);assert.equal(st.deletes,0);
 assert.equal(st.getItem(K),race===K?'after-serialize':broken);assert.equal(st.getItem(legacy),race===legacy?'after-serialize':old);
}
{
 // A concurrent legacy write inside the provider's setItem window is
 // detected by read-back, but cannot undo the already committed current.
 // Do not call it a successful recovery and never attempt a rollback/delete.
 const st=memory(),{sim,text}=preview(st),set=st.setItem;
 st.setItem=function(k,v){set.call(st,k,v);if(k===K)set.call(st,legacy,'changed-during-write');};
 const r=sim.importSave(text,{replaceProtected:true});
 assert(r.ok&&!r.persisted);assert.equal(r.reason,'conflict');assert.equal(sim.persistence,'conflict');
 assert.equal(sim.exportSave(),text);assert.equal(JSON.parse(st.getItem(K)).version,2);assert.equal(st.getItem(legacy),'changed-during-write');
 const n=st.writes;assert.equal(sim.save(),false);assert.equal(st.writes,n);assert.equal(st.deletes,0);
}
for(const changed of [false,true]){
 const st=memory(),{sim,text}=preview(st),set=st.setItem;
 st.setItem=function(k,v){set.call(st,k,v);throw Error('provider committed then threw');};
 const r=sim.importSave(text,{replaceProtected:true});assert(r.ok&&!r.persisted);assert.equal(r.reason,'unavailable');
 assert.equal(sim.exportSave(),text);const committed=st.getItem(K);st.setItem=set;
 if(changed)st.setItem(legacy,'newer-after-uncertain-commit');
 const writes=st.writes;
 assert.equal(sim.save(),!changed);assert.equal(sim.persistence,changed?'conflict':'saved');
 assert.equal(st.getItem(K),committed);assert.equal(st.writes,writes);assert.equal(st.deletes,0);
}
{
 // Healthy imports, even if an old UI sends replaceProtected:true for
 // every confirmed import, keep ordinary active-slot semantics.
 const st=memory(fixture,old),sim=create(st),other=create(null);other.setMode('school');
 const text=other.exportSave();st.setItem(legacy,'unrelated-new-legacy');const before=st.writes;
 const r=sim.importSave(text,{replaceProtected:true});assert(r.ok&&r.persisted);
 assert.equal(st.getItem(legacy),'unrelated-new-legacy');assert.equal(st.writes,before+1);assert.equal(st.deletes,0);
}
{
 // The ordinary portable-import fallback to in-memory play remains
 // available when local storage is denied, unlike scoped protected restore.
 const st=memory(fixture,old),sim=create(st),other=create(null);const text=other.exportSave();
 st.readsAvailable=false;const r=sim.importSave(text,{replaceProtected:true});assert(r.ok&&!r.persisted);
 assert.equal(sim.exportSave(),text);assert.equal(st.writes,0);assert.equal(st.deletes,0);
 st.readsAvailable=true;assert.equal(st.getItem(K),fixture);assert.equal(st.getItem(legacy),old);
}
console.log('Protected recovery: both-key precheck/recheck, post-preview and serialization races, denied read fail closed, uncertain commit adoption scope, no deletes; ordinary imports compatible.');
