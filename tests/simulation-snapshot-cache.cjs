/* Instrument the port to test algorithmic work (counts, not flaky wall-clock
 * limits). Repeated save checks must continue comparing raw storage bytes. */
'use strict';
const assert=require('node:assert/strict');
global.window=global;require('../dist/sim.js');
const {create,storageKey:K}=SchoolSim;
let raw=null,reads=0,writes=0,serializations=0;
const st={getItem:k=>{if(k!==K)return null;reads++;return raw;},setItem:(k,v)=>{assert.equal(k,K);raw=v;writes++;},removeItem(){}};
const stringify=JSON.stringify;
try{
  JSON.stringify=function(value,...args){if(value?.version===2&&Array.isArray(value.grades)&&!args.length)serializations++;return stringify(value,...args);};
  const sim=create(st);sim.setMode('school');
  assert.equal(serializations,1);assert.equal(writes,1);
  const old=reads;
  for(let i=0;i<1000;i++)assert(sim.save());
  assert.equal(serializations,1);assert.equal(writes,1);assert.equal(reads-old,1000);
  sim.markActivity('gym');assert.equal(serializations,2);assert.equal(writes,2);
  sim.markActivity('gym');assert.equal(serializations,2);assert.equal(writes,2);
  const newer=JSON.parse(raw);newer.mode='free';raw=stringify(newer);
  assert(!sim.save());assert.equal(sim.persistence,'conflict');assert.equal(serializations,2);assert.equal(writes,2);
}finally{JSON.stringify=stringify;}
console.log('1,000 unchanged saves = 1,000 exact current-slot read checks, zero extra serializations/rewrites; newer bytes protected.');
