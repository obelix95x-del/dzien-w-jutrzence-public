'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
require('../dist/audio.js');
const A=global.SchoolAudio;
const worldDist=process.env.JUTR_WORLD_DIST||path.join(__dirname,'../dist');
let c=vm.createContext({});c.window=c;for(const f of ['faculty.js','world.js'])vm.runInContext(fs.readFileSync(path.join(worldDist,f),'utf8'),c);
const world=c.SchoolWorld, outdoor=new Set(['aleja-zachod','aleja-wschod','ogrod-zaciszny','dziedziniec']),halls=new Set(['hol','pietro-hol']);
for(const r of world.rooms)assert.equal(A.acousticZone(r,r.floor,r.z),outdoor.has(r.id)?'outdoor':halls.has(r.id)?'hall':'room');
assert.equal(A.acousticZone(null,0,-1),'outdoor');assert.equal(A.acousticZone(null,0,45),'hall');assert.equal(A.acousticZone(null,1,-1),'hall');
const mock=()=>{let running=false,unlocks=0,queue=[],plays=[],rateLimited=false;return {
  getStatus:()=>({state:running?'running':'suspended'}),play(k){if(!running||rateLimited)return false;plays.push(k);return true;},unlocks:()=>unlocks,plays:()=>plays.slice(),unlock(){unlocks++;return new Promise(resolve=>queue.push(resolve));},resolve(ready=true){running=ready;queue.shift()(ready)},setRunning(v){running=v},setRateLimit(v){rateLimited=v}
};};
(async()=>{
 let allowed=true;const m=mock(),gate=A.createEffectGate(m,()=>allowed);
 const a=gate.play('bell'),b=gate.play('correct'),d=gate.play('page');assert.equal(a,b);assert.equal(b,d);assert.equal(m.unlocks(),1);m.resolve();assert.equal(await a,true);assert.deepEqual(m.plays(),['page']);
 assert.equal(await gate.play('correct'),true);m.setRateLimit(true);assert.equal(await gate.play('correct'),false);assert.equal(m.unlocks(),1);m.setRateLimit(false);
 m.setRunning(false);let old=gate.play('bell');gate.invalidate();allowed=false;m.resolve();assert.equal(await old,false);
 allowed=true;assert.equal(await gate.play('page'),true);assert.deepEqual(m.plays(),['page','correct','page']);
 m.setRunning(false);old=gate.play('wrong');gate.invalidate();const current=gate.play('interaction');assert.notEqual(old,current);m.resolve();assert.equal(await old,false);m.resolve();assert.equal(await current,true);assert.deepEqual(m.plays(),['page','correct','page','interaction']);
 m.setRunning(false);old=gate.play('water');m.setRunning(true);assert.equal(await gate.play('flush'),true);m.resolve();assert.equal(await old,false);assert.equal(m.plays().at(-1),'flush');assert.ok(!m.plays().includes('water'));
 m.setRunning(false);const denied=gate.play('bell');m.resolve(false);assert.equal(await denied,false);
 allowed=false;const n=m.unlocks();assert.equal(await gate.play('test'),false);assert.equal(m.unlocks(),n);
 console.log(`${world.rooms.length} fictional room acoustic zones; latest-only pending effect, muted/hidden generation discard, stale resume, rate cap and denial.`);
})().catch(err=>{console.error(err);process.exitCode=1;});
