/* Engineering cap, not a promise about every browser's storage accounting.
 * Exercise worst-case JSON escaping of a conservative aggregate 5 Mi code
 * units and a byte-heavy custom-quota archive without losing raw strings.
 */
'use strict';
const assert=require('node:assert/strict'),C=require('../dist/sim-codec.js');
const Mi=1024*1024,L=C.limits;
assert(Object.isFrozen(L));assert.equal(L.portableCodeUnits,10000000);assert.equal(L.portableBytes,30000003);assert.equal(L.rawBackupCodeUnits,32*Mi);assert.equal(L.rawBackupBytes,32*Mi);
{
 const current='\u0000'.repeat(3*Mi),legacy='\ud800'.repeat(2*Mi-256);
 const backup=C.encodeRawBackup({current,legacy});assert(backup.ok);
 assert(!backup.tooLargeToInspect);assert(backup.text.length<=L.rawBackupCodeUnits);
 assert(Buffer.byteLength(backup.text,'utf8')<=L.rawBackupBytes);
 const parsed=JSON.parse(backup.text);assert.equal(parsed.slots[0].raw,current);assert.equal(parsed.slots[1].raw,legacy);
 const inspect=C.inspectRawBackup(backup.text);assert(inspect.ok);assert(inspect.slots.every(s=>s.status==='protected'));
}
{
 // A custom-quota archive can exceed the read cap in UTF-8 bytes even if
 // its JS code-unit length remains smaller. Export still preserves it and
 // labels it archive-only; preview refuses bounded parsing.
 const current='中'.repeat(11*Mi),backup=C.encodeRawBackup({current,legacy:null});assert(backup.ok);
 assert(backup.text.length<L.rawBackupCodeUnits);assert(Buffer.byteLength(backup.text,'utf8')>L.rawBackupBytes);
 assert(backup.tooLargeToInspect);assert.equal(C.inspectRawBackup(backup.text).reason,'invalid-file');
 assert.equal(JSON.parse(backup.text).slots[0].raw,current);
}
console.log('32 MiB/code-unit raw inspection cap covers worst-case conservative 5 Mi-unit aggregate; over-cap export remains exact archive, not silently truncated.');
