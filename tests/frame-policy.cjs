'use strict';
const assert=require('node:assert/strict'),P=require('../dist/frame-policy.js');
function count(hz,quality){const p=P.create();let n=0;for(let i=0;i<hz*10;i++)n+=+p.shouldRender(i*1000/hz,{quality});return n;}
for(const hz of [60,90,120,144,240]){
 const eco=count(hz,'eco'),bal=count(hz,'balanced'),high=count(hz,'high');
 assert(Math.abs(eco-300)<=2,[hz,eco]);
 assert(Math.abs(bal-Math.min(hz,60)*10)<=2,[hz,bal]);
 assert(Math.abs(high-Math.min(hz,90)*10)<=2,[hz,high]);
}
const p=P.create();
assert.equal(p.shouldRender(0,{running:false}),false);
assert(p.shouldRender(10,{paused:true}));
assert(!p.shouldRender(900,{paused:true}));
assert(p.shouldRender(901,{paused:true,dirty:true}));
assert(!p.shouldRender(902,{paused:true}));
assert(p.shouldRender(903,{paused:false}));
assert(!p.shouldRender(904,{hidden:true}));
assert(p.shouldRender(18000,{quality:'eco'}));
assert(!p.shouldRender(18001,{quality:'eco'}));
assert(p.shouldRender(18002,{quality:'high'}));
assert(!p.shouldRender(NaN));
console.log('PASS frame cadence: Eco/30, balanced/60, high/90 caps at 60–240 Hz; overlay, dirty resize, hidden/resume.');
