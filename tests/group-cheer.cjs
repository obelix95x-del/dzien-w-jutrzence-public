/* Exercise the exact main choreography clock and callbacks, plus real player movement.
   No sound decoding/network or real-world likeness is used. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const DIST=path.resolve(process.argv[2]||path.join(__dirname,'../docs'));
const MAIN=path.resolve(process.argv[3]||path.join(DIST,'main.js')),PLAYER=path.resolve(process.argv[4]||path.join(DIST,'player.js'));
const src=fs.readFileSync(MAIN,'utf8'),chunk=src.slice(src.indexOf('const PARTY_CHEER_MS'),src.indexOf('const npcVoice='));
assert(chunk.includes('updatePartyActors'));
const present={floor:0,x:3,z:70,partyPresent:true};const npcs=[{id:'canteen-worker',kind:'adult',...present},{id:'fictional-kid',kind:'student',...present},{id:'legacy',role:'Uczeń • fikcyjny',...present},{id:'assembly-kid',kind:'student',...present},{id:'concert-host',kind:'adult',stageOnly:true,performerRole:'host'},{id:'teacher',kind:'teacher',role:'Dyrektor'},{id:'walker-outside',kind:'student',floor:0,x:0,z:30}];
let now=1000,starts=[],stops=0;
const ctx={world:{concertHall:{bounds:{minX:-16,maxX:16,minZ:55,maxZ:85.8}}},player:{npcs},performance:{now:()=>now},window:{SchoolNewYearAnnouncements:{create:()=>({start:(kind,options)=>starts.push([kind,options]),status:()=>({playing:false})})}},document:{hidden:false},npcVoices:true,muted:false,soundVolume:1,voiceVolume:1,rendered:true,stopNPCSpeech:()=>stops++};
vm.runInNewContext(chunk+';eventCelebrate({demo:true});updatePartyActors(performance.now(),{celebrating:true,celebrationElapsedSec:0});',ctx);
assert.equal(starts.length,1);assert.equal(starts[0][0],'cheer');assert.equal(stops,1);
assert(npcs[0].celebrating&&npcs[0].celebrateLeader);assert.equal(npcs[0].celebrateDelay,0);assert(npcs.slice(1,5).every(n=>n.celebrating&&!n.celebrateLeader));assert(!npcs[5].celebrating);
for(const age of [2.4,5.4,8.9,10.76,16,27,36,41.9]){now=1000+age*1000;vm.runInNewContext(`updatePartyActors(performance.now(),{celebrating:true,celebrationElapsedSec:${age}});`,ctx);assert(npcs[0].celebrating);assert(!npcs[6].celebrating,'Outside walker must keep moving');assert(Math.abs(npcs[0].celebrateAge-age)<1e-8);assert.equal(vm.runInNewContext('partyEventSpeaking()',ctx),age<10.8,'Audio duck time is independent from visual finale');}
now=43000;vm.runInNewContext('updatePartyActors(performance.now(),{celebrating:false});',ctx);assert(npcs.every(n=>!n.celebrating));assert.equal(starts.length,1);
// Direct main call has a deliberate audio gate: the underlying midnight module is one-shot.
now+=1000;vm.runInNewContext('muted=true;eventCelebrate({demo:true});updatePartyActors(performance.now(),{celebrating:true,celebrationElapsedSec:0});',ctx);assert.equal(starts.at(-1)[1].allowed,false);
// If the director avatar has not arrived, the fictional stage host shows the generic speech animation.
now+=1000;vm.runInNewContext('muted=false;eventSpeech({demo:true});updatePartyActors(performance.now());',ctx);
assert(npcs[4].partySpeech&&npcs[4].speaking);assert(!npcs[5].partySpeech);npcs[5].partyPresent=true;
now+=100;vm.runInNewContext('updatePartyActors(performance.now());',ctx);assert(!npcs[4].partySpeech);assert(npcs[5].partySpeech);
// A real moving actor holds its position for the whole flagged choreography, then continues its walk.
global.window=global;for(const f of ['faculty.js','world.js'])require(path.join(DIST,f));require(PLAYER);
const listeners=new Map(),event={addEventListener(k,f){(listeners.get(k)||listeners.set(k,[]).get(k)).push(f);},removeEventListener(){}};
const doc={...event,hidden:false,getElementById:()=>null,defaultView:{...event,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
const p=SchoolPlayer.create({...event,ownerDocument:doc},SchoolWorld,{canInput:()=>true});
for(let i=0;i<120;i++)p.update(1/30,true);const actor=p.npcs.find(n=>n.moving&&n.kind==='student')||p.npcs.find(n=>n.moving);assert(actor);const before=[actor.x,actor.y,actor.z],pose=p.getPose();actor.celebrating=true;
for(let i=0;i<324;i++)p.update(1/30,true);assert.deepEqual([actor.x,actor.y,actor.z],before);assert.equal(actor.moving,false);assert.deepEqual(p.getPose(),pose);
actor.celebrating=false;for(let i=0;i<360;i++)p.update(1/30,true);assert.notDeepEqual([actor.x,actor.y,actor.z],before);p.dispose();
console.log('PASS 42-second visual finale with 10.8-second audio gate; leader, pupils, cast, no singled-out staff; walkers pause and resume without teleport or save changes.');
