/* Everyday fictional conversation: published entrypoint, neutral dialogue and original bundled voice recordings. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const D=path.resolve(__dirname,'../docs');global.window=global;
for(const f of ['faculty','world','dialogue-content','npc-voice-clips'])require(path.join(D,f+'.js'));
const disallowed=/(?:^|[^\p{L}])(?:wirtualn\p{L}*|sztuczn\p{L}*|symulator\p{L}*|fikcyjn\p{L}*|awatar\p{L}*|syntetycz\p{L}*|w grze|z gry)(?!\p{L})/iu;
const voices=['gosia','darkman','mc_speech'];
const lines=[...SchoolDialogueContent.entries.flatMap(e=>e.turns.map(t=>t.text))];
for(const item of SchoolWorld.interactables.filter(q=>q.kind==='npc')){
 for(const row of item.dialogue||[{line:'Dzień dobry!'}])lines.push(row.line,...(row.choices||[]).map(c=>typeof c==='string'?'Miłego dnia!':c.reply));
}
for(const text of new Set(lines.filter(Boolean))){assert(!disallowed.test(text),'Meta phrase in everyday spoken text: '+text);for(const v of voices){const clip=SchoolNPCClips.lookup(text,{clipVoice:v,clipRate:1});assert(clip&&fs.existsSync(path.join(D,clip.src)),`Missing bundled ${v} recording`);}}
const entry=fs.readFileSync(path.join(D,'index.html'),'utf8'),main=fs.readFileSync(path.join(D,'main.js'),'utf8');
for(const notice of ['FIKCYJNA SZKOŁA','Głosy postaci po polsku (syntetyczne)','Głosy, dialogi i plan dnia stworzono na potrzeby gry.','mają modele opracowane na podstawie zdjęć'])assert(entry.includes(notice),'Missing existing notice');
for(const notice of ['Głosy są fikcyjne, syntetyczne. Nie nagrywamy rozmów i nie imitujemy rzeczywistych osób.','Wypowiedzi i plan zajęć stworzono na potrzeby gry.','To nie są wypowiedzi prawdziwego nauczyciela.'])assert(main.includes(notice),'Missing existing notice');
const checks=[['rozmowa-nela','Cześć! Co dziś wybierasz?','Koła zainteresowań'],['cleaner-one','Dzień dobry, miłego dnia!','W czym mogę pomóc?'],['cleaner-two','Dzień dobry, miłego dnia!','Miłego dnia!'],['student-bolek','Cześć, jak mija dzień?','Uważaj na kieszeń!']];
for(const [id,greet,choice] of checks){const i=SchoolWorld.interactables.find(q=>q.id===id);assert.equal(i.dialogue[0].line,greet);assert(i.dialogue[0].choices.some(c=>c.label===choice));}
const bol=SchoolWorld.interactables.find(q=>q.id==='student-bolek');assert(bol.dialogueNote.includes('ozdobami w grze'));assert.equal(bol.dialogue[0].choices[0].reply,'Dzięki za pomoc.');
console.log(`PASS ${new Set(lines).size} distinct ordinary NPC utterances, all meta-free and with 3 exact local voice recordings; existing disclosures retained.`);
if(process.argv.includes('--browser'))(async()=>{
 const {chromium}=require('playwright');const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await b.newPage({viewport:{width:960,height:700}});p.setDefaultTimeout(7500);const errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.route(/https?:\/\//,r=>r.abort());
 await p.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window);let frame,ts;window.requestAnimationFrame=cb=>cb.name==='loop'?(frame=cb,0):raf(cb);window.testFrames=(n=1)=>{ts??=performance.now();for(let i=0;i<n;i++){const f=frame;frame=null;if(!f)throw Error('Missing loop frame');ts+=1000/30;f(ts);}};
  const play=HTMLMediaElement.prototype.play;window.testVoicePlayback=[];HTMLMediaElement.prototype.play=function(){if(this.src.includes('/voices/'))window.testVoicePlayback.push(this.src);return play.call(this);};
  localStorage.setItem('jutrzenkaOptions',JSON.stringify({quality:'eco',adaptiveResolution:false,muted:false,npcVoices:true,ambientVoices:false,ambientSound:false}));
 });
 await p.goto(pathToFileURL(path.join(D,'index.html')).href);assert(Number(await p.locator('html').getAttribute('data-release'))>=50);await p.locator('#free-btn').click();await p.evaluate(()=>testFrames());
 async function verifyAudio(expected){await p.waitForFunction(t=>{const key=SchoolNPCClips.entries[t][0];return window.testVoicePlayback.some(s=>s.includes('/'+key+'.mp3'));},expected);}
 for(const [id,greet,choice] of checks){
  // Place the independent browser fixture at a reachable interaction, then use the real E button.
  const located=await p.evaluate(id=>{const a=SchoolGame.player,i=SchoolGame.world.interactables.find(q=>q.id===id);a.setNavigationTarget(i);if(a.goToInteraction(i)&&a.getNear()?.id===id)return true;for(const r of [.4,.7,1.05,1.4,1.65,2.1])for(let n=0;n<16;n++){const q=a.getInteractionPosition(i)||i,an=n*Math.PI/8,xx=q.x+r*Math.sin(an),zz=q.z+r*Math.cos(an);if(a.setRoom(xx,zz,0)&&a.getNear()?.id===id)return true;}return false;},id);
  assert(located,'Fixture not near '+id);await p.evaluate(()=>{testFrames();window.testVoicePlayback.length=0;});await p.locator('#game').focus();await p.keyboard.press('e');await p.locator('#dialogue-lines').waitFor({state:'visible'});assert.equal(await p.locator('#dialogue-lines').innerText(),greet);await verifyAudio(greet);
  if(id==='student-bolek'){assert.equal(await p.locator('#dialogue-note').innerText(),bol.dialogueNote);assert(await p.locator('#dialogue-note').isVisible());}
  const reply=SchoolWorld.interactables.find(q=>q.id===id).dialogue[0].choices.find(c=>c.label===choice).reply;
  await p.evaluate(()=>{window.testVoicePlayback.length=0;});await p.getByRole('button',{name:choice,exact:true}).click();assert.equal(await p.locator('#dialogue-lines p').innerText(),reply);await verifyAudio(reply);await p.getByRole('button',{name:'Zakończ rozmowę',exact:true}).click();
 }
 assert.deepEqual(errors,[]);console.log('PASS actual Chrome, 4 NPC greetings and 4 choices with exact bundled audio; note visible, no page errors.');
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack||e);process.exit(1);});
