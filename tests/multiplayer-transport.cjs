// Run node tests/multiplayer-transport.cjs ; append --browser for 2 real sessions.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../dist/multiplayer.js'),'utf8');
const sd='v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\na=sctp-port:5000\r\na=candidate:1 1 udp 1 127.0.0.1 9999 typ host\r\n';
const snap=(x=1)=>({x,y:.1,z:45,yaw:.5,floor:2,moving:true});
async function unit(){
  let t=1000,pcs=[],timerId=0,timers=new Map();
  class PC extends EventTarget{
    constructor(config){super();this.config=config;pcs.push(this);this.iceGatheringState='complete';}
    createDataChannel(label){return this.dc={label,readyState:'connecting',bufferedAmount:0,sent:[],send(s){this.sent.push(s);},close(){this.readyState='closed';}};}
    async createOffer(){return {type:'offer',sdp:sd};} async createAnswer(){return {type:'answer',sdp:sd};}
    async setLocalDescription(d){this.localDescription=d;}async setRemoteDescription(d){this.remoteDescription=d;}close(){this.closed=true;}
  }
  const context={performance:{now:()=>t},setTimeout:(fn,delay)=>{timers.set(++timerId,{fn,delay});return timerId;},clearTimeout:id=>timers.delete(id),RTCPeerConnection:PC,crypto:globalThis.crypto,btoa,atob};vm.runInNewContext(source,context);
  let states=[];const create=(onState)=>context.SchoolMultiplayer.create({onState}),h=create(s=>states.push(s)),g=create();
  assert.equal(pcs.length,0);assert.equal(h.getState(),'idle');assert.equal(h.getRemote(),null);
  await assert.rejects(g.acceptOffer('zły kod'));await assert.rejects(g.acceptOffer('X'.repeat(65546)));assert.equal(pcs.length,0);
  const invitation=await h.createOffer();assert.equal(h.getState(),'waiting-answer');assert.equal(pcs[0].config.iceServers.length,0);assert.equal(pcs.length,1);
  await assert.rejects(h.createOffer());await assert.rejects(h.acceptAnswer(invitation));assert.equal(h.getState(),'waiting-answer');
  const dissect=t=>JSON.parse(Buffer.from(t.slice('KLASA1.'.length),'base64url').toString('ascii')),splice=a=>'KLASA1.'+Buffer.from(JSON.stringify(a),'ascii').toString('base64url');
  const withAudio=dissect(invitation);withAudio[2]+='m=audio 9 UDP/TLS/RTP/SAVPF 0\r\n';await assert.rejects(g.acceptOffer(splice(withAudio)));assert.equal(pcs.length,1);
  const answer=await g.acceptOffer(invitation,{internet:true});assert.equal(pcs[1].config.iceServers[0].urls,'stun:stun.cloudflare.com:3478');assert.equal(g.getState(),'connecting');
  const wrong=dissect(answer);wrong[0]=wrong[0].startsWith('ff')?'0'.repeat(24):'f'.repeat(24);await assert.rejects(h.acceptAnswer(splice(wrong)));assert.equal(h.getState(),'waiting-answer');
  await h.acceptAnswer(answer);const channel=pcs[0].dc;channel.readyState='open';channel.onopen();assert.equal(h.getState(),'connected');
  assert.equal(h.sendSnapshot({...snap(),x:Infinity}),false);assert.equal(h.sendSnapshot({...snap(),floor:5}),false);assert.equal(h.sendSnapshot({...snap(),moving:'yes'}),false);
  assert.equal(h.sendSnapshot({...snap(72),name:'Never sent'}),true);assert.equal(h.sendSnapshot(snap()),false);assert.equal(channel.sent[0],'[1,72,0.1,45,0.5,2,1]');t+=100;channel.bufferedAmount=5000;assert.equal(h.sendSnapshot(snap()),false);channel.bufferedAmount=0;assert.equal(h.sendSnapshot(snap()),true);
  for(const a of ['junk','[1,0,0,0,0,3,1]','[1,0,0,0,7,0,0]','[1,0,0,0,0,"0",0]','[1,0,0,999,0,0,1]'])channel.onmessage({data:a});assert.equal(h.getRemote(),null);
  channel.onmessage({data:channel.sent[0]});const r=h.getRemote();assert.equal(r.x,72);assert.equal(r.floor,2);r.x=0;assert.equal(h.getRemote().x,72);assert.equal(h.getRemote().receivedAt,t);t+=4050;assert.equal(h.getRemote(),null);
  for(let i=0;i<51;i++)channel.onmessage?.({data:channel.sent[0]});assert.equal(h.getState(),'error');assert.equal(pcs[0].closed,true);g.close();assert.equal(g.getState(),'closed');assert.equal(timers.size,0);
  const old=pcs.length;const work=h.createOffer();h.close();await assert.rejects(work);assert.equal(h.getState(),'closed');assert.equal(pcs[old].closed,true);
  await h.createOffer();const expire=[...timers.values()].find(x=>x.delay===300000);assert(expire);expire.fn();assert.equal(h.getState(),'error');assert.equal(timers.size,0);
  assert(states.includes('connected')&&states.includes('waiting-answer'));console.log('PASS transport unit: data-only consent; 2 roles; fresh matching codes; all floors; monotonic rate/backpressure; invalid/stale data; timeouts; cleanup.');
}
async function browser(){
  const {chromium}=require('playwright-core'),http=require('node:http');
  // Origin is loopback-only. No application server or signalling service handles either code.
  const srv=http.createServer((req,res)=>{if(req.url==='/multiplayer.js'){res.writeHead(200,{'content-type':'application/javascript'});res.end(source);}else if(req.url==='/'){res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><meta charset=utf-8><title>Multiplayer transport test</title><script src="/multiplayer.js"></script>');}else{res.writeHead(404);res.end();}});
  await new Promise(resolve=>srv.listen(0,'127.0.0.1',resolve));let application;
  try{
    application=await chromium.launch({executablePath:process.env.CHROME_PATH||process.env.CHROMIUM_PATH||undefined,headless:true,args:['--disable-dev-shm-usage']});
    const a=await application.newContext(),b=await application.newContext(),host=await a.newPage(),guest=await b.newPage();
    const url='http://127.0.0.1:'+srv.address().port+'/';await Promise.all([host.goto(url),guest.goto(url)]);
    for(const p of [host,guest])await p.evaluate(()=>{window.mp=SchoolMultiplayer.create();});
    const invite=await host.evaluate(()=>mp.createOffer());const reply=await guest.evaluate(i=>mp.acceptOffer(i),invite);await host.evaluate(r=>mp.acceptAnswer(r),reply);
    await Promise.all([host,guest].map(p=>p.waitForFunction(()=>mp.getState()==='connected',null,{timeout:24000})));
    assert(await host.evaluate(s=>mp.sendSnapshot(s),snap(72)));await guest.waitForFunction(()=>mp.getRemote()?.x===72);assert.equal((await guest.evaluate(()=>mp.getRemote())).floor,2);
    assert(await guest.evaluate(s=>mp.sendSnapshot(s),{...snap(-8),floor:0,moving:false}));await host.waitForFunction(()=>mp.getRemote()?.x===-8);assert.equal((await host.evaluate(()=>mp.getRemote())).moving,false);
    await host.evaluate(()=>mp.close());await guest.waitForFunction(()=>mp.getState()==='closed'||mp.getState()==='error',null,{timeout:18000});assert.equal(await guest.evaluate(()=>mp.getRemote()),null);
    console.log('PASS native Chromium: two isolated browser contexts, private manual invitation + response, bidirectional presence, ground/stair positions, leave detected; no STUN server or TURN.');
  }finally{if(application)await application.close();await new Promise(r=>srv.close(r));}
}
(async()=>{await unit();if(process.argv.includes('--browser'))await browser();})().catch(err=>{console.error(err.message);process.exitCode=1;});
