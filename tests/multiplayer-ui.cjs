/* node tests/multiplayer-ui.cjs checks the entire main game entry using a simulated DOM and
   transport. Add --browser for real Chromium + WebRTC. No STUN/external traffic in either test. */
const assert=require("node:assert/strict"),fs=require("node:fs"),http=require("node:http"),path=require("node:path"),vm=require("node:vm");
const dist=path.resolve(__dirname,"../docs"),entry=fs.readFileSync(path.join(dist,"index.html"),"utf8");
async function simulation(){
 class Element{
  constructor(tag="div"){Object.assign(this,{tagName:tag.toUpperCase(),listeners:{},dataset:{},style:{},value:"",textContent:"",hidden:false,open:false,classList:{add(){},remove(){},toggle(){}}});}
  addEventListener(ev,fn){(this.listeners[ev]||=[]).push(fn);}removeEventListener(){}focus(){}select(){}
  fire(type,extra={}){return Promise.all((this.listeners[type]||[]).map(fn=>fn({type,target:this,preventDefault(){},...extra})));}
  setAttribute(){}appendChild(){}append(){}closest(){return null;}querySelectorAll(){return [];}
  showModal(){this.open=true;}close(){this.open=false;this.fire("close");}
 }
 const bus={peers:[],host:null,guest:null};
 function boot(flag,relay=false){
  const ids=new Map();
  for(const tag of entry.matchAll(/<([a-z]+)\b[^<>]*\bid="([^"]+)"[^<>]*>/gi)){let e=new Element(tag[1]);e.hidden=/\bhidden\b/.test(tag[0]);ids.set(tag[2],e);}
  const get=id=>{assert(ids.has(id),"missing HTML element "+id);return ids.get(id);},doc=new Element(),win=new Element(),store=new Map();
  const app={frames:[],calls:[],t:0,stamp:null,peer:null};
  Object.assign(doc,{hidden:false,documentElement:{dataset:{multiplayer:flag}},defaultView:win,createElement:n=>new Element(n),getElementById:id=>ids.get(id)||null});
  Object.assign(win,{window:win,document:doc,navigator:{},performance:{now:()=>app.t},console,Date,Math,crypto:{getRandomValues(){}},RTCPeerConnection:function(){},setTimeout:()=>1,clearTimeout(){},matchMedia:()=>({matches:false}),requestAnimationFrame:cb=>app.frames.push(cb),localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}});
  win.SchoolMultiplayer={create({onState}){
   const peer=app.peer={n:0,state:"idle",remote:null,set(status){this.state=status;onState(status);},
    createOffer:async(config)=>{peer.net=config.internet;bus.host=peer;peer.set("gathering");peer.set("waiting-answer");return "KLASA1.test-invite";},
    acceptOffer:async(code,config)=>{if(code!=="KLASA1.test-invite")throw Error("Błędny kod");peer.net=config.internet;bus.guest=peer;peer.set("gathering");peer.set("connecting");return "KLASA1.test-answer";},
    acceptAnswer:async(code)=>{if(code!=="KLASA1.test-answer")throw Error("Błędny kod");peer.set("connected");bus.guest.set("connected");},
    getRemote:()=>peer.remote,getState:()=>peer.state,sendSnapshot:s=>{const target=peer===bus.host?bus.guest:bus.host;peer.sent=s;target.remote={...s,receivedAt:app.t};return true;},close(){peer.set("closed");const other=peer===bus.host?bus.guest:bus.host;if(other?.state==="connected")other.set("closed");}};
   bus.peers.push(peer);return peer;}};
  if(relay){win.fetch=()=>{throw Error("actual client network not used in simulated UI");};win.SchoolRelay={create({endpoint,onState}){
   assert.match(endpoint,/^https:\/\//);const peer=app.peer={remote:null,set(status){this.state=status;onState(status);},
    createOffer:async()=>{bus.host=peer;peer.set("gathering");peer.set("waiting-answer");return "RELAY1.00112233445566778899aabbccddeeff";},
    acceptOffer:async code=>{if(code!=="RELAY1.00112233445566778899aabbccddeeff")throw Error("Błędny kod");bus.guest=peer;peer.set("gathering");peer.set("connected");bus.host.set("connected");return null;},
    getRemote:()=>peer.remote,getState:()=>peer.state,sendSnapshot:s=>{const target=peer===bus.host?bus.guest:bus.host;peer.sent=s;if(target)target.remote={...s,receivedAt:app.t};return true;},close(){peer.set("closed");const other=peer===bus.host?bus.guest:bus.host;if(other?.state==="connected")other.set("closed");}};
   bus.peers.push(peer);return peer;}};}
  get("game").ownerDocument=doc;
  win.SchoolRenderer={create:()=>({render(c,np){app.calls.push(np);},resize(){}})};
  const ctx=vm.createContext(win);
  for(const file of ["faculty.js","world.js","player.js","lessons.js","classroom.js","classroom-clock.js","teacher-help.js","sim.js","frame-policy.js","room-filter.js","main.js"])vm.runInContext(fs.readFileSync(path.join(dist,file),"utf8"),ctx,{filename:file});
  return Object.assign(app,{get,win,store,step(count=15,ms=16.67){for(let i=0;i<count;i++){app.t+=ms;const callbacks=app.frames.splice(0);assert(callbacks.length);callbacks.forEach(f=>f(app.t));}},click:id=>get(id).fire("click"),fill:async(id,s)=>{get(id).value=s;await get(id).fire("input");}});
 }
 // Regression: exercise the shipped RAF loop and real keyboard handler, not player.update() alone.
 const onFoot=boot("private");await onFoot.click("free-btn");onFoot.step(1);const walkDistances=[];
 for(const fps of [15,30,60]){
  const p=onFoot.win.SchoolGame.player;assert(p.setRoom(-16.8,11,0));const from=p.camera.z;
  await onFoot.win.fire("keydown",{code:"KeyW",target:onFoot.get("game")});onFoot.step(fps,1000/fps);
  await onFoot.win.fire("keyup",{code:"KeyW",target:onFoot.get("game")});walkDistances.push(+(p.camera.z-from).toFixed(4));
 }
 console.log("Normal walk in one second at 15/30/60 frame callbacks",walkDistances);
 assert(Math.min(...walkDistances)>3&&Math.max(...walkDistances)-Math.min(...walkDistances)<.005);
 // A modal portrait/studio must neither move the underlying walker nor render the school.
 const studio=onFoot.get("character-gallery"),heldPose=onFoot.win.SchoolGame.player.getPose(),drawCount=onFoot.calls.length;
 studio.showModal();await onFoot.win.fire("keydown",{code:"KeyW",target:onFoot.get("game")});onFoot.step(120);
 assert.equal(onFoot.calls.length,drawCount);assert.equal(onFoot.win.SchoolGame.player.getPose().z,heldPose.z);
 await onFoot.win.fire("keyup",{code:"KeyW",target:onFoot.get("game")});studio.close();onFoot.step(1);assert(onFoot.calls.length>drawCount);
 const pr=boot("private");await pr.click("mp-open");assert(!pr.get("mp-public-link").hidden);assert(pr.get("mp-setup").hidden);await pr.click("mp-host");assert.equal(bus.peers.length,0);await pr.click("mp-close");await pr.click("free-btn");pr.step();assert(pr.win.SchoolGame.running);assert(pr.calls.length);
 const a=boot("public"),b=boot("public");for(const p of [a,b])await p.click("mp-open");
 // The actual scene is not repeatedly rasterized under a static dialog.
 const renderPr=pr.calls.length;await pr.click("mp-open");pr.step(30);assert.equal(pr.calls.length,renderPr);
 await pr.win.fire("resize");pr.step(8);assert.equal(pr.calls.length,renderPr+1);
 await pr.click("mp-close");pr.step(8);assert(pr.calls.length>renderPr+1);
 const hiddenPr=pr.calls.length;pr.win.document.hidden=true;await pr.win.document.fire("visibilitychange");pr.step(20);assert.equal(pr.calls.length,hiddenPr);
 pr.win.document.hidden=false;await pr.win.document.fire("visibilitychange");pr.step(8);assert(pr.calls.length>hiddenPr);
 assert.equal(bus.peers.length,0);assert(a.get("mp-public-link").hidden);
 await a.click("mp-host");assert.equal(!!a.peer.net,false);assert.equal(a.get("mp-output").value,"KLASA1.test-invite");
 await b.click("mp-join");await b.fill("mp-input","bad");await b.click("mp-apply");assert(!b.get("mp-message").hidden&&!b.get("mp-input-box").hidden);
 await b.fill("mp-input",a.get("mp-output").value);await b.click("mp-apply");
 await a.fill("mp-input","incorrect");await a.click("mp-apply");assert.equal(a.get("mp-output").value,"KLASA1.test-invite");
 await a.fill("mp-input",b.get("mp-output").value);await a.click("mp-apply");
 for(const p of [a,b]){assert.equal(p.get("mp-dialog").dataset.state,"connected");assert.equal(p.get("mp-output").value,"");assert(!p.get("mp-play").hidden);await p.click("mp-play");p.step();assert(p.win.SchoolGame.running);}
 const g=a.win.SchoolGame;assert(g.player.setRoom(-16.8,20,0));const pos0=g.player.camera.z;
 await a.win.fire("keydown",{code:"KeyW",target:a.get("game")});a.step(45);await a.win.fire("keyup",{code:"KeyW"});assert(g.player.camera.z>pos0+1);b.step(40);
 const rendered=b.calls.at(-1),guest=rendered.find(x=>x.id==="guest-on-campus");assert(guest&&Math.abs(guest.z-a.peer.sent.z)<.1);assert.equal(guest.floor,a.peer.sent.floor);assert.deepEqual(Object.keys(a.peer.sent).sort(),["x","y","z","yaw","floor","moving"].sort());assert(!b.win.SchoolGame.player.npcs.includes(guest));assert(!b.win.SchoolGame.world.npcs.includes(guest));assert.match(b.get("mp-hud").textContent,/Znajomy/);
 await b.click("mp-hud");await b.click("mp-reset");assert.equal(a.get("mp-dialog").dataset.state,"closed");a.step();assert(!a.calls.at(-1).some(x=>x.id==="guest-on-campus"));assert.equal(a.get("mp-hud").hidden,true);
 a.win.fire("pagehide");assert(!JSON.stringify([...a.store]).match(/KLASA1\.|guest-on-campus|receivedAt/));
 const rPrivate=boot("private",true);await rPrivate.click("mp-open");assert(rPrivate.get("mp-setup").hidden);await rPrivate.click("mp-host");assert(!rPrivate.peer);
 const ra=boot("public",true),rb=boot("public",true);await ra.click("mp-open");await rb.click("mp-open");
 assert.equal(ra.get("mp-transport").value,"relay");assert(ra.get("mp-direct-settings").hidden);
 await ra.click("mp-host");assert.equal(ra.get("mp-output").value,"RELAY1.00112233445566778899aabbccddeeff");
 assert(ra.get("mp-input-box").hidden);assert.match(ra.get("mp-state").textContent,/Pokój gotowy/);
 await rb.click("mp-join");await rb.fill("mp-input","bad");await rb.click("mp-apply");assert(!rb.get("mp-message").hidden);
 await rb.fill("mp-input",ra.get("mp-output").value);await rb.click("mp-apply");
 for(const r of [ra,rb]){assert.equal(r.get("mp-dialog").dataset.state,"connected");assert.equal(r.get("mp-output").value,"");assert(!r.get("mp-play").hidden);await r.click("mp-play");r.step();}
 const rg=ra.win.SchoolGame;assert(rg.player.setRoom(-16.8,20,0));ra.step(10);rb.step(10);
 assert(rb.calls.at(-1).some(x=>x.id==="guest-on-campus"));
 const initial=rb.calls.at(-1).find(x=>x.id==="guest-on-campus").z;
 rb.peer.remote={...rb.peer.remote,z:initial+4,moving:true};rb.step(2);
 const mid=rb.calls.at(-1).find(x=>x.id==="guest-on-campus").z;
 assert(mid>initial&&mid<initial+2,"ordinary relay run should ease, not teleport");
 rb.step(60);const arrived=rb.calls.at(-1).find(x=>x.id==="guest-on-campus").z;assert(arrived>initial+3.9&&arrived<=initial+4);
 rb.peer.remote={...rb.peer.remote,z:initial+4,floor:1,y:3.9,x:43};rb.step(2);
 const upstairs=rb.calls.at(-1).find(x=>x.id==="guest-on-campus");assert(upstairs&&upstairs.floor===1&&upstairs.y===3.9,"a level change must snap and not slide between floors");
 await rb.click("mp-hud");await rb.click("mp-reset");assert.equal(ra.get("mp-dialog").dataset.state,"closed");ra.step();assert(!ra.calls.at(-1).some(x=>x.id==="guest-on-campus"));
 assert(!JSON.stringify([...ra.store]).includes("RELAY1."));
 const directChoice=boot("public",true);await directChoice.click("mp-open");directChoice.get("mp-transport").value="direct";await directChoice.get("mp-transport").fire("change");
 assert(!directChoice.get("mp-direct-settings").hidden);await directChoice.click("mp-host");assert.equal(directChoice.get("mp-output").value,"KLASA1.test-invite");
 await directChoice.click("mp-reset");
 console.log("PASS actual main.js + SchoolPlayer/Sim with simulated DOM & transport: private lockout, solo entry, explicit host/join, invalid-code retry, gameplay buttons, walking, pose-only/cull/disconnect, local save isolation");
}

(async()=>{
 await simulation();if(!process.argv.includes("--browser"))return;const {chromium}=require("playwright");
 const server=http.createServer((req,res)=>{
  const m=/^\/(private|public)\/([a-z0-9._-]*)$/i.exec((req.url||"").split("?")[0]);if(!m){res.writeHead(404).end();return;}
  const name=m[2]||"index.html",file=path.join(dist,name);
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  let body=fs.readFileSync(file);
  if(name==="index.html")body=body.toString().replace(/data-multiplayer="(?:public|private)"/,'data-multiplayer="'+m[1]+'"');
  res.writeHead(200,{"content-type":({"js":"text/javascript","html":"text/html; charset=UTF-8","css":"text/css"})[name.split(".").at(-1)]||"application/octet-stream"});
  res.end(body);
 });
 await new Promise((ok,no)=>{server.once("error",no);server.listen(0,"127.0.0.1",ok);});
 const base="http://127.0.0.1:"+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--disable-gpu","--autoplay-policy=no-user-gesture-required"],headless:true});
  const contexts=[],errors=[];
  async function tab(version,w=900){
   const ctx=await browser.newContext({viewport:{width:w,height:760},reducedMotion:"reduce"});contexts.push(ctx);
   const p=await ctx.newPage();p.on("pageerror",e=>errors.push(String(e)));
   await p.route(url=>!url.href.startsWith(base)&&/^https?:/.test(url.protocol),route=>route.abort());
   await p.goto(base+"/"+version+"/");await p.waitForFunction(()=>window.SchoolGame);
   await p.evaluate(()=>{window.__calls={n:0,expected:false};const r=SchoolGame.renderer.render;SchoolGame.renderer.render=function(c,np,t){window.__calls.n++;const guest=np.find(x=>x.id==="guest-on-campus");window.__calls.expected=!!guest;if(guest)window.__calls.last=[guest.x,guest.y,guest.z,guest.floor];return r.call(this,c,np,t);};});
   return p;
  }
  let p=await tab("private",390);
  await p.click("#mp-open");assert(await p.locator("#mp-public-link a").isVisible());assert(!(await p.locator("#mp-host").isVisible()));await p.keyboard.press("Escape");assert(!(await p.locator("#mp-dialog").isVisible()));await p.close();
  const a=await tab("public"),b=await tab("public",390);
  for(const pg of [a,b])await pg.click("#mp-open");
  assert(!(await a.locator("#mp-net").isChecked()));assert(!(await a.locator("#mp-output-box").isVisible()));assert(!(await a.locator("#mp-reset").isVisible()));
  await b.click("#mp-join");await b.fill("#mp-input","bad-code");await b.click("#mp-apply");await b.waitForFunction(()=>!document.getElementById("mp-message").hidden);
  assert(await b.locator("#mp-input").isVisible());assert(!(await b.locator("#mp-apply").isDisabled()));
  await a.click("#mp-host");
  await a.waitForFunction(()=>document.getElementById("mp-output").value.startsWith("KLASA1."),null,{timeout:16000});
  const offer=await a.locator("#mp-output").inputValue(), wrong="not-a-reply";
  await a.fill("#mp-input",wrong);await a.click("#mp-apply");
  assert(await a.locator("#mp-input").isVisible());assert.equal(await a.locator("#mp-output").inputValue(),offer);
  await b.fill("#mp-input",offer);await b.click("#mp-apply");
  await b.waitForFunction(()=>document.getElementById("mp-output").value.startsWith("KLASA1."),null,{timeout:16000});
  await a.fill("#mp-input",await b.locator("#mp-output").inputValue());await a.click("#mp-apply");
  for(const pg of [a,b]){await pg.waitForFunction(()=>document.getElementById("mp-dialog").dataset.state==="connected",null,{timeout:18000});
   assert.equal(await pg.locator("#mp-output").inputValue(),"");await pg.click("#mp-play");await pg.waitForFunction(()=>SchoolGame.running&&!document.getElementById("mp-hud").hidden);}
  await a.locator("#game").focus();await a.keyboard.down("KeyD");await a.waitForTimeout(900);await a.keyboard.up("KeyD");
  await b.waitForFunction(()=>window.__calls.expected,null,{timeout:9000});
  const local=await a.evaluate(()=>[SchoolGame.player.camera.x,SchoolGame.player.camera.z,SchoolGame.player.getFloor()]);
  await b.waitForFunction(([x,z,f])=>{const p=window.__calls.last;return p&&Math.hypot(p[0]-x,p[2]-z)<.85&&p[3]===f;},local,{timeout:8000});
  assert(!(await b.evaluate(()=>SchoolGame.player.npcs.some(n=>n.id==="guest-on-campus"))));
  await b.click("#mp-hud");await b.click("#mp-reset");await b.waitForFunction(()=>document.getElementById("mp-dialog").dataset.state==="idle");
  await a.waitForFunction(()=>document.getElementById("mp-hud").hidden,null,{timeout:15000});
  await a.waitForFunction(()=>!window.__calls.expected);
  const stores=await a.evaluate(()=>JSON.stringify(Object.entries(localStorage)));
  for(const datum of ["KLASA1.","guest-on-campus","receivedAt"])assert(!stores.includes(datum));
  assert.deepEqual(errors,[]);console.log("PASS private route, opt-in, invalid-code retry, real two-context DataChannel handshake, game entry, movement-to-render, disconnect, save isolation, narrow viewport, no page errors");
 }finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
})().catch(err=>{console.error(err);process.exitCode=1;});
