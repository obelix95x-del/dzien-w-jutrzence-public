'use strict';
// Run next to school-relay-client.js or set RELAY_CLIENT to its path.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(process.env.RELAY_CLIENT||path.join(__dirname,'../dist/multiplayer-relay.js'),'utf8');
const URL_BASE='https://test.invalid';
let ms=0,id=0,timers=new Map(),seq=0,rooms=new Map(),traffic=[],gate=null;
const epoch=Date.now();
class Clock extends Date{static now(){return epoch+ms;}}
function schedule(f,delay){timers.set(++id,{t:ms+delay,f});return id;}
async function flush(){for(let i=0;i<4;i++)await new Promise(r=>setImmediate(r));}
async function advance(n){const end=ms+n;while(true){const next=[...timers].filter(([,e])=>e.t<=end).sort((a,b)=>a[1].t-b[1].t)[0];if(!next)break;const [k,e]=next;timers.delete(k);ms=e.t;e.f();await flush();}ms=end;await flush();}
const makeKey=()=> (++seq).toString(16).padStart(32,'0');
const result=(o,status=200,headers={})=>new Response(JSON.stringify(o),{status,headers});
async function fetchStub(url,options){
  const u=new URL(url);assert.equal(u.origin,URL_BASE);assert.equal(u.search,'');assert.equal(options.method,'POST');assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.equal(options.cache,'no-store');assert.equal(options.referrerPolicy,'no-referrer');
  const op=u.pathname.replace('/api/',''),p=JSON.parse(options.body);traffic.push({op,p,t:ms});
  if(gate){const f=gate;gate=null;return f(options);}
  if(op==='create'){const room=makeKey(),token=makeKey(),invite=makeKey(),expires=Clock.now()+20*60000;rooms.set(room,{room,token,invite,expires,guest:null,poses:{}});return result({room,token,expires,invite});}
  if(op==='join'){const m=[...rooms.values()].find(m=>m.invite===p.invite&&!m.guest);if(!m)return result({},404);m.guest=makeKey();return result({room:m.room,expires:m.expires,token:m.guest});}
  const m=rooms.get(p.room);if(!m||![m.token,m.guest].includes(p.token))return result({state:'closed',remote:null});
  if(op==='leave'){m.closed=true;return result({});}
  assert.equal(op,'tick');if(m.closed)return result({state:'closed',remote:null});
  m.poses[p.token]=p.pose;return result({state:m.guest?'connected':'waiting',remote:m.poses[p.token===m.guest?m.token:m.guest]||null});
}
function environment(){
  const ev=new Map(),s={document:{hidden:false},Date:Clock,performance:{now:()=>ms},AbortController,URL,TextDecoder,fetch:fetchStub,setTimeout:schedule,clearTimeout:i=>timers.delete(i),addEventListener:(n,fn)=>ev.set(n,fn),removeEventListener:(n,fn)=>{if(ev.get(n)===fn)ev.delete(n);}};
  vm.runInNewContext(source,s);return {make:(cb)=>s.SchoolRelay.create({endpoint:URL_BASE,onState:cb}),s,ev};
}
const pose=(x,fl=0)=>({x,y:1,z:5,yaw:.5,floor:fl,moving:true});
const suspended=options=>new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}));
(async()=>{
  const aa=environment(),bb=environment();let states=[];
  for(const ep of ['http://test.invalid','https://user:pass@test.invalid','https://test.invalid/?bad','https://test.invalid/api'])assert.throws(()=>aa.s.SchoolRelay.create({endpoint:ep}),/bezpiecznego/);
  const a=aa.make(s=>states.push(s)),b=bb.make();assert.equal(traffic.length,0);
  assert.equal(a.getState(),'idle');await assert.rejects(b.acceptOffer('https://other.invalid'),/RELAY1/);assert.equal(traffic.length,0);
  const iv=await a.createOffer();assert.match(iv,/^RELAY1\.[a-f0-9]{32}$/);assert.equal(a.getState(),'waiting-answer');
  await assert.rejects(a.createOffer(),/zakończ/);
  await advance(1000);assert.equal(a.getState(),'waiting-answer');assert.equal(await b.acceptOffer(' '+iv+' '),null);
  assert.equal(b.getState(),'connected');await advance(1000);assert.equal(a.getState(),'connected');
  assert(!a.sendSnapshot({...pose(1),y:Infinity}));assert(!a.sendSnapshot(pose(9,4)));assert(a.sendSnapshot({...pose(6),secret:'IGNORE'}));assert(b.sendSnapshot(pose(-9,2)));
  await advance(2000);assert.equal(a.getRemote().x,-9);assert.equal(a.getRemote().floor,2);assert.equal(b.getRemote().x,6);a.getRemote().x=100;assert.equal(a.getRemote().x,-9);
  assert(!JSON.stringify(traffic).includes('IGNORE'));const sent=traffic.filter(p=>p.op==='tick');for(const t of sent){assert.deepEqual(Object.keys(t.p).sort(),['pose','room','token']);if(t.p.pose)assert.equal(t.p.pose.length,7);}
  const ticks=sent.filter(e=>e.p.token===sent[0].p.token).map(x=>x.t);for(let i=1;i<ticks.length;i++)assert(ticks[i]-ticks[i-1]>=1000);
  aa.s.document.hidden=true;await advance(2000);assert.equal(b.getRemote(),null);aa.s.document.hidden=false;
  const intruder=environment().make();await assert.rejects(intruder.acceptOffer(iv),/wygasło/);assert.equal(intruder.getState(),'error');
  aa.ev.get('pagehide')();await flush();await advance(1000);assert.equal(b.getState(),'closed');assert.equal(b.getRemote(),null);assert.equal(aa.ev.size,0);assert.equal(bb.ev.size,0);
  assert.deepEqual(states,['gathering','waiting-answer','connected','closed']);
  // User closes while create is awaiting network: no late token or polling task.
  gate=suspended;const early=a.createOffer();await flush();a.close();await assert.rejects(early,/zakończona/);assert.equal(a.getState(),'closed');
  // Explicit timeout distinct from a malformed server response or an offline relay.
  gate=suspended;const timed=assert.rejects(a.createOffer(),/na czas/);await advance(6500);await timed;assert.equal(a.getState(),'error');
  gate=()=>result({foo:true});await assert.rejects(a.createOffer(),/nieprawidłową/);
  gate=()=>result({foo:'x'.repeat(10000)});await assert.rejects(a.createOffer(),/nieprawidłową/);
  // An unsupported, non-streaming response is rejected without unbounded text().
  let textRead=false,abandoned;
  gate=options=>{abandoned=options.signal;return {ok:true,headers:new Headers(),body:null,text(){textRead=true;return Promise.resolve('{}');}};};
  await assert.rejects(a.createOffer(),/nieprawidłową/);assert.equal(textRead,false);assert(abandoned.aborted);
  // A 429 honours Retry-After; no close or extra tick during the backing off.
  await a.createOffer();gate=()=>result({},429,{'Retry-After':'4'});await advance(1000);const n=traffic.length;await advance(3900);assert.equal(traffic.length,n);await advance(100);assert.equal(traffic.length,n+1);
  gate=()=>result({state:'connected',remote:[1,'0',0,0,0,0,0]});await advance(1000);assert.equal(a.getState(),'error');assert.equal(a.getRemote(),null);
  // Reading expired positions must not expose stale ghosts during retry.
  const newer=await a.createOffer();await b.acceptOffer(newer);b.sendSnapshot(pose(5));await advance(2000);assert.equal(a.getRemote().x,5);
  gate=suspended;await advance(1000);await advance(4600);assert.equal(a.getRemote(),null);a.close();b.close();await flush();
  assert.equal(timers.size,0);assert.equal(aa.ev.size,0);assert.equal(bb.ev.size,0);
  console.log('PASS relay client: opt-in + private invite, two peers, poses ≤1 Hz, save isolation, no stale ghost, leave, timeout/cancel races, malformed & oversized responses, 429 backoff.');
})().catch(e=>{console.error(e);process.exitCode=1;});
