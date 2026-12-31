/* Deterministic gameplay probes, using a local authored-text fixture (no voice engine). */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const DIST=path.resolve(process.argv.slice(2).find(a=>!a.startsWith('--'))||path.join(__dirname,'../docs'));
const API=require(path.join(DIST,'dialogue-scene.js'));
const act=(id,kind,x,z=0,floor=0,moving=true)=>({id,kind,x,z,floor,moving});
const student=act('u','student',1),teacher=act('n','teacher',2),staff=act('s','adult',3),guest=act('guest-on-campus','student',.2);
const phase='lesson';
function fixture({actors=[teacher,student],colliders=[],rooms=[],content=null,rng=()=>.2,player={x:0,z:0,floor:0}}={}){
 let time=0,ongoing=null,requested=[],events=[],i=0;
 const world={colliders,rooms,npcs:actors};
 const c=content||{choose({kind,context,excludeIds}){
  requested.push({kind,context,excludeIds});
  const mono=['student','teacher','staff-alone'].includes(kind);
  return {id:'authored-'+(++i),turns:mono?[{speaker:0,text:'Zwykła fikcyjna kwestia.'}]:[{speaker:0,text:'Hej! Dobrej lekcji.'},{speaker:1,text:'Dziękuję. Do zobaczenia!'}]};
 }};
 const S=API.create({content:c,rng,onTurn(t){assert.equal(ongoing,null,'Speech must not overlap.');ongoing=t;events.push(['turn',t.id,t.actorId,t.sceneId]);assert(Number.isFinite(t.volume)&&t.volume>=.1&&t.volume<=.75);},onStop(t,reason){assert.equal(ongoing,t);events.push(['stop',reason,t.id]);ongoing=null;}});
 const frame={active:true,player,actors,phase,context:undefined,world};
 function at(t,extra={}){time=t;Object.assign(frame,extra);S.update({now:t,...frame});}
 function advance(ms,step=50){const end=time+ms;while(time<end){at(Math.min(end,time+step));}}
 function start(){at(0);advance(300);return S.getTurn();}
 return {S,frame,at,advance,start,requested,events,get time(){return time;}};
}
// Student always gets the first line of the mixed-pair exchange, even when authored order is adult-first.
{
 const {S,frame,start,requested,events,advance,at}=fixture();
 const t=start();assert(t);assert.equal(requested[0].kind,'student-teacher');assert.equal(t.actor.id,'u');
 const source=frame.actors,movingBefore=JSON.stringify(source);const painted=S.decorate(source,t.startedAt+200);
 assert.equal(painted.length,source.length);assert.equal(painted[0],source[0]);assert.notEqual(painted[1],source[1]);assert.equal(painted[1].speaking,true);assert(painted[1].talkAmount>0&&painted[1].talkAmount<=1);assert.equal(JSON.stringify(source),movingBefore);
 assert(!S.finishTurn('incorrect'));assert(S.finishTurn(t.id,400));assert(!S.finishTurn(t.token));assert.equal(S.getTurn(),null);assert.equal(S.decorate(source),source);
 at(500);assert(!S.getTurn());advance(600);const next=S.getTurn();assert(next&&next.actorId==='n');assert(!S.finishTurn(t.token));
 S.finishTurn(next.token,1200);assert.equal(S.getTurn(),null);assert.equal(events.filter(x=>x[0]==='turn').length,2);
 advance(10_000);assert.equal(events.filter(x=>x[0]==='turn').length,2,'Actor cooldown should prevent rapid replay');
 advance(40_000);assert(events.filter(x=>x[0]==='turn').length>2);
}
// Both partners stay within earshot and visible; walking away during the line or a pause cancels immediately.
for(const which of ['speaker','partner','listener','floor','phase','pause','world']){
 const f=fixture(),t=f.start();assert(t);
 if(which==='speaker')f.frame.actors=f.frame.actors.map(a=>a.id==='u'?{...a,x:30}:a);
 if(which==='partner')f.frame.actors=f.frame.actors.map(a=>a.id==='n'?{...a,x:30}:a);
 if(which==='listener')f.frame.player={x:35,z:0,floor:0};
 if(which==='floor')f.frame.player={x:0,z:0,floor:1};
 if(which==='phase')f.frame.phase='break';
 if(which==='pause')f.frame.active=false;
 if(which==='world')f.frame.world={...f.frame.world};
 f.advance(300);
 assert.equal(f.S.getTurn(),null,which);assert.equal(f.S.decorate(f.frame.actors),f.frame.actors,which);assert.equal(f.events.filter(e=>e[0]==='stop').length,1,which);
 assert(!f.S.finishTurn(t.id));
}
{
 const f=fixture(),t=f.start();f.at(10_000);assert(!f.S.getTurn());assert.equal(f.events.at(-1)[1],'clock-gap');assert(!f.S.finishTurn(t.token));
}
// No conversations through floors, walls, or fictional chart seams; guests never speak ambient authored dialogue.
{
 const test=fixture({actors:[act('u','student',2),act('v','student',3)],colliders:[{x:1,z:0,w:.2,d:40}]});
 assert(!test.start());test.advance(15_000);assert.equal(test.requested.length,0);
 const cross=fixture({actors:[act('u','student',1,0,1),act('v','student',2,0,1)]});assert(!cross.start());
 const multiplayer=fixture({actors:[guest]});assert(!multiplayer.start());assert.equal(multiplayer.requested.length,0);
}
// A solid obstruction between two people blocks a pair even while the player sees each.
{
 const a=act('u','student',1,2),b=act('v','student',-1,2);
 const f=fixture({actors:[a,b],colliders:[{x:0,z:2,w:.1,d:.5}]});
 const t=f.start();assert(t&&t.actorId);assert.equal(f.requested[0].kind,'student'); // fallback singleton, not through-wall chatter
}
for(const [k,actors] of [['students',[student,act('v','student',2)]],['teachers',[teacher,act('n2','teacher',3)]],['student-staff',[staff,student]],['staff',[teacher,staff]],['teacher',[teacher]],['staff-alone',[staff]]]){
 const f=fixture({actors});assert(f.start(),k);assert.equal(f.requested[0].kind,k);
 if(k==='student-staff')assert.equal(f.S.getTurn().actorId,'u');
}
{
 const f=fixture({rooms:[{id:'stolowka',floor:0,x:0,z:0,w:8,d:6}]});assert(f.start());assert.equal(f.requested[0].context,'canteen');
}
{
 const f=fixture({content:{choose(){return{id:'same',lines:[{speaker:0,text:'Nieprawidłowa samotna kwestia.'}]}}}});assert(!f.start());f.advance(10_000);assert(!f.S.getTurn());
}
{
 const singleton=fixture({actors:[student],content:{choose(){return {id:'same',turns:[{speaker:0,text:'Krótki monolog.'}]};}}});
 const t=singleton.start();assert(t);singleton.S.finishTurn(t.id);singleton.advance(50_000);assert.equal(singleton.events.filter(x=>x[0]==='turn').length,1,'Duplicate text must respect cooldown even if bank returns fallback');
}
{
 const f=fixture({actors:[student,teacher]},);
 const t=f.start();const end=t.expectedEnd;
 f.advance(end-f.time+50);assert(!f.S.getTurn());assert.equal(f.events.at(-1)[1],'turn-ended');f.advance(900);assert.equal(f.S.getTurn()?.actorId,'n');f.S.stop();assert(!f.S.getTurn());
}
// CPU complexity on a 34-NPC synthetic school-size workload. 2 min game time at 60 Hz
// with stationary and moving walkers; no asynchronous scheduling or full-scene clone.
const actors=[];for(let i=0;i<34;i++)actors.push(act('f'+i,i%4===0?'teacher':'student',2+i%8*1.1,Math.floor(i/8)*1.3));
const obs=[];for(let i=0;i<300;i++)obs.push({x:15+i%10,z:15+Math.floor(i/10),w:.6,d:.6});
let choices=0,turns=0,updates=7200;
const perf=API.create({rng:()=>.22,content:{choose({kind}){choices++;return {id:'p-'+choices,turns:['student','teacher','staff-alone'].includes(kind)?[{speaker:0,text:'Fikcyjna sytuacja.'}]:[{speaker:0,text:'Cześć.'},{speaker:1,text:'Do zobaczenia.'}]};}},onTurn(){turns++;}});
const world={npcs:actors,colliders:obs},f={now:0,active:true,player:{x:0,z:0,floor:0},actors,phase:'break',world};
const t0=performance.now();
for(let i=0;i<updates;i++){f.now=i*1000/60;for(const a of actors)a.z+=i%2?.001:-.001;perf.update(f);perf.decorate(actors,f.now);}
const elapsed=performance.now()-t0;assert(choices<updates/100);assert(turns>0&&turns<40);
console.log(JSON.stringify({deterministic:true,checks:'speaker order, cooldown, pause/phase, obstructed pairs, guest/floor exclusion, proximity cancellation, immutable actors, automatic deadline',updates,actors:actors.length,colliders:obs.length,chooseCalls:choices,speechTurns:turns,elapsedMs:+elapsed.toFixed(2),avgMsPerUpdate:+(elapsed/updates).toFixed(4)}));
