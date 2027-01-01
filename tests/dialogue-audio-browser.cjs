'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 let chromium;try{({chromium}=require('playwright'));}catch(e){if(process.argv.includes('--require-browser'))throw e;console.log('SKIP Playwright not installed');return;}
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--disable-gpu','--disable-webgl','--mute-audio']});
 try{
 const page=await browser.newPage({viewport:{width:980,height:700}}),errors=[];page.setDefaultTimeout(18000);page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{localStorage.setItem('jutrzenkaOptions',JSON.stringify({quality:'eco',muted:false,npcVoices:true,ambientVoices:false,ambientSound:false,soundVolume:0.6,voiceVolume:0.5}));const Native=window.Audio;window.voicePlays=[];function TrackAudio(...args){const el=new Native(...args);el.addEventListener('playing',()=>window.voicePlays.push({src:String(el.currentSrc||el.src),duration:el.duration}));return el;}TrackAudio.prototype=Native.prototype;window.Audio=TrackAudio;});
 const url=process.env.VOICE_DIALOGUE_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href;
 await page.goto(url);await page.locator('#free-btn').click();await page.evaluate(()=>SchoolGame.debug.openDialogue({id:'qa-fictional-voice',kind:'teacher',label:'Postać testowa',dialogue:[{line:'Cześć!'}]}));
 const input=page.locator('[data-vd=input]'),send=page.locator('[data-vd=send]'),caption=page.locator('[data-vd=caption]');await input.fill('Kim jesteś?');await send.click();const text=await caption.textContent();assert.match(text,/Jestem nauczycielem/i);
 const hash=await page.evaluate(t=>SchoolNPCClips.entries[t][0],text);
 await page.waitForFunction(h=>window.voicePlays.some(x=>x.src.endsWith(h+'.mp3')&&Number.isFinite(x.duration)&&x.duration>0.3),hash);
 assert.deepEqual(errors,[]);await page.close();
 console.log('PASS real Chromium: newly rendered generic reply selected correct bundled MP3 and played with finite duration (isolated muted audio; no hardware mic/voice)');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
