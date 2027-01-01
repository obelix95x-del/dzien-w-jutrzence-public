let chromium;try{({chromium}=require("playwright"))}catch(e){if(process.argv.includes("--require-browser"))throw e;console.log("SKIP Playwright not installed");process.exit(0)};const {pathToFileURL}=require("node:url"),{resolve}=require("node:path"),assert=require("node:assert/strict");(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--disable-gpu','--disable-webgl','--disable-extensions','--mute-audio','--no-first-run']});try{
for(const supported of [true,false]){
const ctx=await browser.newContext({viewport:{width:980,height:740},reducedMotion:'reduce'}),page=await ctx.newPage(),errs=[],appNetwork=[]; page.on('pageerror',e=>errs.push(e.message));page.setDefaultTimeout(20000);
await page.route(/https?:\/\//,r=>{const url=r.request().url();if(process.env.VOICE_DIALOGUE_URL&&new URL(url).origin===new URL(process.env.VOICE_DIALOGUE_URL).origin&&r.request().method()==="GET")return r.continue();appNetwork.push(url);return r.abort()});
await page.addInitScript(supported=>{
localStorage.setItem("jutrzenkaOptions",JSON.stringify({quality:"eco",muted:false,npcVoices:true,ambientVoices:false,ambientSound:false,soundVolume:0.6,voiceVolume:0.5,reducedMotion:true}));
window.qaVoice={starts:0,aborts:0,stops:0,requests:0,instances:[],speech:[]};let v=window.qaVoice;
const generic={name:'Generic Polish QA',lang:'pl-PL',voiceURI:'qa-pl',localService:true};
window.SpeechSynthesisUtterance=class{constructor(t){this.text=t;}};
Object.defineProperty(window,"speechSynthesis",{configurable:true,value:{getVoices:()=>[generic],addEventListener(){},removeEventListener(){},cancel(){},resume(){},speak(u){v.speech.push({text:u.text,lang:u.lang,volume:u.volume});queueMicrotask(()=>{u.onstart?.();u.onend?.();});}}});
class Recognition {constructor(){v.instances.push(this)} start(){v.starts++;this.onstart?.()}stop(){v.stops++}abort(){v.aborts++;this.onend?.()}}
for(const k of ['SpeechRecognition','webkitSpeechRecognition'])Object.defineProperty(window,k,{configurable:true,value:supported?Recognition:undefined});
try{Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia(){v.requests++;throw Error('Direct mic access unexpectedly attempted')}}})}catch{}
const native=requestAnimationFrame.bind(window);let frame,ts;window.requestAnimationFrame=cb=>cb.name==='loop'?(frame=cb,1):native(cb);window.qaFrame=(count,hz)=>{ts??=performance.now();for(let i=0;i<count;i++){const f=frame;frame=null;if(!f)throw Error('missing loop');ts+=1000/hz;f(ts);}}
},supported);
await page.goto(process.env.VOICE_DIALOGUE_URL||pathToFileURL(resolve(__dirname,"../docs/index.html")).href);await page.locator('#free-btn').click();await page.waitForFunction(()=>window.SchoolGame?.running);
await page.evaluate(()=>{window.qaFrame(1,60);SchoolGame.renderer.render=()=>{};SchoolGame.sim.recordLesson({subject:'physics',lessonId:'qa-conversation-isolation',correct:3,total:4});
window.qaOpenFallback=()=>{const fn=SchoolGame.debug.openDialogue;if(typeof fn!=='function')throw Error('no generic dialogue test entry');fn({id:'qa-fictional-adult',kind:'teacher',label:'Postać testowa',role:'Nauczyciel',dialogue:[{line:'Cześć, to wyłącznie testowa postać.'}]});};qaOpenFallback();});
const save=()=>page.evaluate(()=>JSON.stringify([SchoolGame.sim.exportSave(),localStorage.getItem('szkola-jutrzenka.sim.v2')]));
const before=await save(),el=k=>page.locator('[data-vd="'+k+'"]');await el('input').waitFor();
const stats=()=>page.evaluate(()=>{const q=window.qaVoice;return{starts:q.starts,stops:q.stops,aborts:q.aborts,requests:q.requests,speech:q.speech.length}}),mockResult=(text,isFinal=true)=>page.evaluate(({text,isFinal})=>{const r=window.qaVoice.instances.at(-1),row=Object.assign([{transcript:text}],{isFinal});r.onresult?.({results:[row],resultIndex:0})},{text,isFinal});
assert.equal((await stats()).starts,0);assert.match(await page.locator('.vd-privacy').textContent(),/przegląda[rR]ka|Przeglądarka/);assert.match(await page.locator('.vd-privacy').textContent(),/klikni/i);
assert.equal(await el('mic').isEnabled(),supported);if(!supported)assert.match(await el('status').textContent(),/wpisa/i);
await el('input').fill('Jak masz na imię?');await el('send').click();await el('response').waitFor();const nameReply=await el('caption').textContent();assert.ok(nameReply.length>5);assert.equal((await stats()).starts,0);
await el('input').fill('Czym się zajmujesz?');await el('send').click();const roleReply=await el('caption').textContent();assert.notEqual(roleReply,nameReply);assert.ok(roleReply.length>5);assert.equal(await save(),before);
if(supported){
  await el('mic').click();assert.equal((await stats()).starts,1);assert.equal(await el('mic').getAttribute('aria-pressed'),'true');assert.deepEqual(await page.evaluate(()=>{const x=window.qaVoice.instances.at(-1);return[x.lang,x.continuous,x.interimResults,x.maxAlternatives]}),['pl-PL',false,false,1]);
  await mockResult('co słychać niegotowe',false);assert.equal(await el('caption').textContent(),roleReply);
  await mockResult('Co słychać?');assert.equal(await el('input').inputValue(),'Co słychać?');assert.notEqual(await el('caption').textContent(),roleReply);assert.equal(await el('mic').getAttribute('aria-pressed'),'false');assert.equal((await stats()).aborts,1);
  await el('mic').click();await page.evaluate(()=>window.qaVoice.instances.at(-1).onerror({error:'not-allowed'}));assert.match(await el('status').textContent(),/mikrofonu.+wpisa/i);assert.equal(await el('mic').getAttribute('aria-pressed'),'false');
  await el('input').fill('Dzień dobry');await el('send').click();assert.ok((await el('caption').textContent()).length>5);
  await el('mic').click();await page.evaluate(()=>{window.qaLate=window.qaVoice.instances.at(-1).onresult;});
  let beforeClose=await stats();await page.keyboard.press('Escape');await page.locator('#lesson-modal').waitFor({state:'hidden'});let afterClose=await stats();assert.ok(afterClose.aborts>beforeClose.aborts);await page.evaluate(()=>{const row=Object.assign([{transcript:'spóźniona odpowiedź'}],{isFinal:true});window.qaLate?.({results:[row],resultIndex:0});});
  assert.equal((await stats()).speech,afterClose.speech);
  await page.evaluate(()=>qaOpenFallback());await el('input').waitFor();assert.equal(await el('response').isVisible(),false);assert.equal((await stats()).starts,3);
}
else{assert.ok((await el('caption').textContent()).length>5);assert.equal((await stats()).starts,0);await page.keyboard.press('Escape');await page.locator('#lesson-modal').waitFor({state:'hidden'});}
assert.equal(await save(),before);assert.equal((await stats()).requests,0);assert.equal(appNetwork.length,0);assert.deepEqual(errs,[]);assert.ok((await stats()).speech>0,'expected mock Polish voice request');
console.log(JSON.stringify({supported,counts:await stats(),voiceSamples:await page.evaluate(()=>window.qaVoice.speech.length),save:'byte-identical',appNetwork:appNetwork.length,pageErrors:errs}));
await ctx.close();}
console.log('PASS isolated V60 Chrome: typed intent replies varied, one-shot explicit microphone, interim ignored, final answered, permission denial and unsupported fallback, close abort and no late speech, no actual microphone or user save, mocked local Polish speech, zero page errors.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
