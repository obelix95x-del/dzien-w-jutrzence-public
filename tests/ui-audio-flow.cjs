'use strict';
// Actual trusted browser interactions; instrumentation observes original audio
// calls without replacing AudioContext or its result for the physical-flow case.
const assert=require('node:assert/strict');
async function observeAudio(page){
 await page.addInitScript(()=>{
  let value;
  window.__audioCalls=[];
  Object.defineProperty(window,'SchoolAudio',{configurable:true,get(){return value;},set(api){
   value=Object.freeze({...api,create(options){const sound=api.create(options),play=sound.play.bind(sound);sound.play=(kind)=>{const played=play(kind);window.__audioCalls.push({kind,played,state:sound.getStatus().state});return played;};return sound;}});
  }});
 });
}
async function runAudioFlow({page}){
 await page.locator('#start-btn').click();
 await page.waitForFunction(()=>SchoolGame.running&&window.__audioCalls.some(x=>x.kind==='ambienceOutdoor'));
 await page.keyboard.down('w');
 try{
  await page.waitForFunction(()=>window.__audioCalls.some(x=>x.kind==='stepOutdoor'&&x.played));
  // Stacked software Canvas may cap simulation advancement at 0.1s per
  // expensive frame. Keep the actual indoor-position AND played-sound
  // predicate; allow bounded wall time rather than requiring game seconds
  // to advance at hardware speed. Real v23 diagnosis reached z=.596 with
  // indoor sound already played at the previous 20s deadline.
  await page.waitForFunction(()=>SchoolGame.player.camera.z>1&&window.__audioCalls.some(x=>x.kind==='stepIndoor'&&x.played),{},{timeout:60000});
 }finally{await page.keyboard.up('w');}
 await page.locator('#menu-btn').click();await page.locator('#tab-settings').click();
 await page.getByRole('button',{name:'Przetestuj dźwięk',exact:true}).click();
 await page.waitForFunction(()=>window.__audioCalls.some(x=>x.kind==='test'&&x.played&&x.state==='running'));
 await page.getByRole('button',{name:'Wycisz dźwięk',exact:true}).click();
 const count=await page.evaluate(()=>window.__audioCalls.filter(x=>x.played).length);
 await page.locator('#close-menu').click();
 await page.keyboard.down('w');
 try{
  const start=await page.evaluate(()=>SchoolGame.player.getPose());
  await page.waitForFunction(p=>Math.hypot(SchoolGame.player.camera.x-p.x,SchoolGame.player.camera.z-p.z)>.15,start,{timeout:10000});
 }finally{await page.keyboard.up('w');}
 assert.equal(await page.evaluate(()=>window.__audioCalls.filter(x=>x.played).length),count,'Muted world effects must not play');
 console.log('Actual audio gesture: outdoor ambience + outdoor/indoor footsteps, Web Audio unlocked and test sound played, mute persisted through real movement. No physical listening claim.');
}
module.exports={observeAudio,runAudioFlow};
