/* v19 isolated design prototype: raw copy and preview are read-only.
 * Explicit replacement still uses the existing confirmed canonical import.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=global;require('../dist/lessons.js');require('../dist/sim.js');
const {create,storageKey:K,inspectRawBackup,prepareRawBackup}=SchoolSim,legacy=K.replace(/2$/,'1');
const fixture=fs.readFileSync(path.join(__dirname,'fixtures/simulation-v2-upstream.json'),'utf8');
function store(current,old=null){
 const map=new Map();if(current!==null)map.set(K,current);if(old!==null)map.set(legacy,old);
 return {writes:0,deletes:0,readsAvailable:true,getItem(k){if(!this.readsAvailable)throw Error('denied');return map.get(k)??null;},
   setItem(k,v){this.writes++;map.set(k,String(v));},removeItem(k){this.deletes++;map.delete(k);}};
}
const old=JSON.stringify({version:1,day:1,grades:[{day:1,subject:'math',lessonId:'historical-fictional-topic',correct:1,total:2}]});
for(const damaged of ['', '{bad', '\ud800broken\x00\udc00', JSON.stringify({version:99,opaque:'future-data'})]){
 const storage=store(damaged,old),sim=create(storage);
 assert.equal(sim.persistence,'protected');sim.markActivity('gym');assert.equal(sim.state.xp,2);
 const currentSession=sim.exportSave(),before=sim.state,raw=sim.exportRawBackup();assert(raw.ok);assert(!raw.tooLargeToInspect);
 assert.deepEqual(raw.slots,['v2','v1']);assert.equal(sim.exportRawBackup().text,raw.text);
 const wrapper=JSON.parse(raw.text);assert.equal(wrapper.format,'jutrzenka-raw-backup-v1');
 assert.equal(wrapper.slots[0].raw,damaged);assert.equal(wrapper.slots[1].raw,old);
 assert.strictEqual(sim.state,before);assert.equal(sim.exportSave(),currentSession);
 assert.equal(sim.persistence,'protected');assert.equal(storage.writes,0);assert.equal(storage.deletes,0);
 const preview=inspectRawBackup(raw.text);assert(preview.ok);
 assert.deepEqual(preview.slots[0],{key:'v2',status:'protected'});assert.equal(preview.slots[1].status,'readable');
 assert.equal(preview.slots[1].summary.gradeCount,1);assert.equal(preview.slots[1].summary.xp,15);
 assert.equal(prepareRawBackup(raw.text,'v2').reason,'protected');
 assert.equal(prepareRawBackup(raw.text,'unknown').reason,'unknown-slot');
 const proposed=prepareRawBackup(raw.text,'v1');assert(proposed.ok);assert.equal(JSON.parse(proposed.text).version,2);
 assert.strictEqual(sim.state,before);assert.equal(sim.persistence,'protected');assert.equal(storage.writes,0);assert.equal(storage.deletes,0);
 // A raw wrapper is not a playable save. Even the canonical candidate cannot
 // replace protected bytes until the existing explicit authorization is set.
 assert.equal(sim.importSave(raw.text).ok,false);assert.equal(sim.importSave(proposed.text).reason,'protected');
 assert.equal(storage.getItem(K),damaged);assert.equal(storage.getItem(legacy),old);
 const applied=sim.importSave(proposed.text,{replaceProtected:true});assert(applied.ok&&applied.persisted);
 assert.equal(sim.exportSave(),proposed.text);assert.equal(storage.getItem(legacy),old);assert.equal(storage.writes,1);assert.equal(storage.deletes,0);
 assert.equal(sim.exportRawBackup().reason,'not-protected');
}
{
 const storage=store('{bad',old),sim=create(storage);const copy=sim.exportRawBackup().text,proposed=prepareRawBackup(copy,'v1');
 storage.setItem(K,fixture);const before=storage.writes;
 assert.equal(sim.exportRawBackup().reason,'conflict');assert.equal(storage.writes,before);
 assert.equal(sim.importSave(proposed.text,{replaceProtected:true}).reason,'conflict');
 assert.equal(storage.getItem(K),fixture);assert.equal(storage.getItem(legacy),old);assert.equal(storage.deletes,0);
}
{
 const storage=store('{bad',old),sim=create(storage);
 storage.setItem(legacy,'new-legacy-value');const before=storage.writes;
 assert.equal(sim.exportRawBackup().reason,'conflict');assert.equal(storage.writes,before);
 assert.equal(storage.getItem(K),'{bad');assert.equal(storage.getItem(legacy),'new-legacy-value');
 // A read-only failure is not an implicit authorization to modify data.
 storage.readsAvailable=false;assert.equal(sim.exportRawBackup().reason,'unavailable');assert.equal(storage.writes,before);
}
{
 const storage=store(null,'\ud800legacy-corrupt'),sim=create(storage);const r=sim.exportRawBackup();assert(r.ok);
 assert.deepEqual(JSON.parse(r.text).slots,[{key:'v1',raw:'\ud800legacy-corrupt'}]);assert.equal(storage.writes,0);
 assert.equal(inspectRawBackup(r.text).slots[0].status,'protected');
}
for(const bad of [
 '{}','{bad',JSON.stringify({format:'unknown',slots:[{key:'v2',raw:fixture}]}),
 JSON.stringify({format:'jutrzenka-raw-backup-v1',slots:[]}),
 JSON.stringify({format:'jutrzenka-raw-backup-v1',slots:[{key:'v2',raw:fixture},{key:'v2',raw:old}]}),
 JSON.stringify({format:'jutrzenka-raw-backup-v1',slots:[{key:'v3',raw:fixture}]}),
 JSON.stringify({format:'jutrzenka-raw-backup-v1',slots:[{key:'v2',raw:{invalid:true}}]}),
 JSON.stringify({format:'jutrzenka-raw-backup-v1',slots:[{key:'v2',raw:fixture,extra:true}]}),
 ' '.repeat(SchoolSim.limits.rawBackupCodeUnits+1)
]){
 assert.equal(inspectRawBackup(bad).ok,false);assert.equal(prepareRawBackup(bad,'v2').ok,false);
}
assert.equal(create(store(fixture)).exportRawBackup().reason,'not-protected');
console.log('Raw export: exact empty/bad/future/UTF-16 strings, both keys, zero writes/deletes until explicit confirmed import, conflict guards both keys, pure inspect/canonical prepare, wrapper validation — pass.');
{
 const storage=store('{bad',old),sim=create(storage),session=sim.exportSave();
 const preview=SchoolSim.inspectPortableSave(session);
 assert(preview.ok);assert.deepEqual(preview.summary,{day:1,period:0,phase:'lesson',gradeCount:0,xp:0});
 assert.equal(SchoolSim.inspectPortableSave('{bad').ok,false);
 assert.equal(SchoolSim.inspectPortableSave(sim.exportRawBackup().text).ok,false);
 assert.equal(sim.persistence,'protected');assert.equal(storage.writes,0);assert.equal(storage.deletes,0);
 // A separately approved adoption of the current playable session can
 // replace a protected current slot without deleting its older backup.
 sim.markActivity('gym');const candidate=sim.exportSave();
 assert.equal(sim.importSave(candidate).reason,'protected');
 assert(sim.importSave(candidate,{replaceProtected:true}).persisted);
 assert.equal(sim.exportSave(),candidate);assert.equal(storage.getItem(legacy),old);assert.equal(storage.deletes,0);
}
console.log('Portable preview and separately approved session adoption retain legacy backup; export itself never unlocks writes.');
