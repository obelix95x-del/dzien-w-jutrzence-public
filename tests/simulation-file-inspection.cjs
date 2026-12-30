/* One outer file parse, independent bounded raw slots, no gameplay/storage writes. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=global;require('../dist/lessons.js');require('../dist/sim.js');
const S=SchoolSim,C=require('../dist/sim-codec.js'),K=S.storageKey,L=S.limits;
const fixture=fs.readFileSync(path.join(__dirname,'fixtures/simulation-v2-upstream.json'),'utf8');
let reads=0,writes=0,deletes=0;
const storage={getItem:k=>{reads++;return k===K?fixture:null;},setItem(){writes++;},removeItem(){deletes++;}};
const sim=S.create(storage),before=sim.state,captured=sim.captureImportGuard();assert(captured.ok);
const rawParse=JSON.parse;
let parsedLengths=[];
JSON.parse=function(text,...args){parsedLengths.push(text.length);return rawParse(text,...args);};
try{
 const expected=S.inspectPortableSave(fixture);parsedLengths=[];
 assert.deepEqual(S.inspectSaveFile(fixture),{...expected,kind:'portable'});assert.deepEqual(parsedLengths,[fixture.length]);
 const atLimit=fixture.padEnd(L.portableCodeUnits,' '),aboveLimit=atLimit+' ';
 parsedLengths=[];assert(S.inspectSaveFile(atLimit).ok);assert.deepEqual(parsedLengths,[atLimit.length]);
 parsedLengths=[];assert.equal(S.inspectPortableSave(aboveLimit).reason,'invalid-file');assert.deepEqual(parsedLengths,[]);
 // Mixed format detection requires one bounded outer parse before its
 // exact portable limit is known, but must never clean the oversized save.
 parsedLengths=[];assert.equal(S.inspectSaveFile(aboveLimit).reason,'invalid-file');assert.deepEqual(parsedLengths,[aboveLimit.length]);
 const huge=' '.repeat(L.rawBackupCodeUnits+1);
 parsedLengths=[];assert.equal(S.inspectSaveFile(huge).reason,'invalid-file');assert.deepEqual(parsedLengths,[]);
 // One custom-quota slot exceeds the inner parser bound. Still inspect
 // another readable slot and never lose the exact large archived string.
 const archive=C.encodeRawBackup({current:aboveLimit,legacy:fixture});
 assert(archive.ok);assert(!archive.tooLargeToInspect);
 parsedLengths=[];const preview=S.inspectSaveFile(archive.text);assert(preview.ok&&preview.kind==='raw');
 assert.deepEqual(preview.slots,[{key:'v2',status:'slot-too-large'},{key:'v1',status:'readable',summary:expected.summary}]);
 assert.equal(parsedLengths[0],archive.text.length);assert(!parsedLengths.includes(aboveLimit.length));
 parsedLengths=[];assert.equal(S.prepareRawBackup(archive.text,'v2').reason,'slot-too-large');assert.deepEqual(parsedLengths,[archive.text.length]);
 assert.equal(rawParse(archive.text).slots[0].raw,aboveLimit);
 assert(S.prepareRawBackup(archive.text,'v1').ok);
 // Explicit malformed raw marker cannot become a playable journal through
 // the unified inspector; ordinary v2 import API remains unchanged.
 assert.equal(S.inspectSaveFile(JSON.stringify({...rawParse(fixture),format:'jutrzenka-raw-backup-v1',slots:[]})).reason,'invalid-raw-backup');
 for(const bad of ['','{bad','[]','{"version":99,"day":1}'])assert(!S.inspectSaveFile(bad).ok);
 assert.equal(sim.state,before);assert.equal(sim.exportSave(),fixture);assert.equal(writes,0);assert.equal(deletes,0);
 assert(sim.checkImportGuard(captured.guard).ok);
}finally{JSON.parse=rawParse;}
console.log('Portable file one outer parse, exact 10M boundary, >32Mi outer no parse, oversized inner archive preserved/unparsed while valid sibling remains recoverable, no hidden writes/state change — pass.');
