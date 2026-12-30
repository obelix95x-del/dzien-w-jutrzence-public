/* A protected archive explicitly marked as raw cannot become playable by
 * including legitimate-looking progress fields next to its wrapper.
 * Preserve the exact string on startup and require ordinary canonical v2
 * for a playable import. No real user data, no browser/format migration. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=global;require('../dist/lessons.js');require('../dist/sim.js');
const S=SchoolSim,C=require('../dist/sim-codec.js'),K=S.storageKey,L=K.replace(/2$/,'1');
const fixture=fs.readFileSync(path.join(__dirname,'fixtures/simulation-v2-upstream.json'),'utf8'),state=JSON.parse(fixture);
const format='jutrzenka-raw-backup-v1',slots=[{key:'v2',raw:'{unreadable protected \ud800'}];
function store(raw,old=fixture){return {raw,old,writes:0,deletes:0,
 getItem(k){return k===K?this.raw:k===L?this.old:null;},
 setItem(k,v){assert.equal(k,K);this.raw=v;this.writes++;},removeItem(){this.deletes++;}};}
for(const ambiguous of [
 JSON.stringify({...state,format,slots}),
 JSON.stringify({format,slots,version:2,state}),
 JSON.stringify({version:2,state:{...state,format,slots}})
]){
 assert.equal(S.inspectSaveFile(ambiguous).ok,false);
 assert.equal(S.inspectPortableSave(ambiguous).reason,'invalid-raw-backup');
 assert.equal(C.readLocal(ambiguous),null);
 const active=store(fixture,null),g=S.create(active),previous=g.state,guard=g.captureImportGuard();assert(guard.ok);
 assert.equal(g.importSave(ambiguous,{guard:guard.guard}).reason,'invalid-raw-backup');
 assert.equal(g.state,previous);assert.equal(g.exportSave(),fixture);assert.equal(active.writes,0);assert.equal(active.deletes,0);
 const protectedStore=store(ambiguous),protectedSim=S.create(protectedStore);
 assert.equal(protectedSim.persistence,'protected');assert.equal(protectedSim.save(),false);
 assert.equal(protectedSim.importSave(ambiguous,{replaceProtected:true}).reason,'invalid-raw-backup');
 assert.equal(protectedStore.raw,ambiguous);assert.equal(protectedStore.old,fixture);assert.equal(protectedStore.writes,0);assert.equal(protectedStore.deletes,0);
 const copy=protectedSim.exportRawBackup();assert(copy.ok);
 assert.deepEqual(JSON.parse(copy.text).slots,[{key:'v2',raw:ambiguous},{key:'v1',raw:fixture}]);
 const inspected=S.inspectRawBackup(copy.text);assert(inspected.ok);
 assert.equal(inspected.slots[0].status,'protected');assert.equal(inspected.slots[1].status,'readable');
}
// Actual canonical v2 still valid. Historical unrelated optional metadata
// is not newly restricted; only the exact existing archive marker changes.
assert(S.inspectSaveFile(fixture).ok);assert(S.inspectPortableSave(fixture).ok);
const ordinary=JSON.stringify({...state,format:'historical-optional-metadata'});
assert(S.inspectPortableSave(ordinary).ok);assert(C.readLocal(ordinary));
console.log('Explicit raw archive marker cannot bypass playable envelope; local ambiguous bytes protected, legacy recovery still selectable, zero writes/deletes, canonical v2/other legacy metadata compatible.');
