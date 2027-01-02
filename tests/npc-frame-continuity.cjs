/* Frame-loop actor continuity regression. Actual main/player/dialogue logic with the
   existing deterministic DOM/renderer shim; no GPU or audio assets are loaded.
   Every normal rendered frame must retain the full authored actor list, even
   under low FPS, modal transitions, resize, ambient subtitles and visibility. */
'use strict';
const assert=require('node:assert/strict');
const {launch}=require('./voice-integration.cjs');
async function exercise(quality){
 const a=launch({voicesMode:'unsupported',options:{quality,muted:true,npcVoices:false,npcSubtitles:true,ambientVoices:true}}),game=a.app,p=game.player,r=game.renderer;
 const expected=Array.from(game.world.npcs,n=>n.id),runtime=Array.from(p.npcs,n=>n.id);
 assert.deepEqual(runtime,expected); assert.equal(new Set(expected).size,expected.length);
 const oldRender=r.render,records=[];
 r.render=(camera,actors,t)=>{
  assert.deepEqual(Array.from(actors,n=>n.id),expected,'main must not drop or duplicate actors between frames');
  assert.equal(new Set(Array.from(actors,n=>n.id)).size,expected.length);
  for(const n of actors){
   assert(Number.isFinite(n.x)&&Number.isFinite(n.y)&&Number.isFinite(n.z)&&Number.isFinite(n.yaw),'all runtime actors retain finite transform data');
   const original=p.npcs.find(x=>x.id===n.id);
   assert(original); assert.equal(n.name,original.name);
   assert.equal(n.appearance,original.appearance);
  }
  records.push({t,speaking:actors.filter(n=>n.speaking).length});
  oldRender.call(r,camera,actors,t);
 };
 await a.click('free-btn'); await a.step(3);
 assert(records.length>0);
 // A normal corridor interaction (kept in the original in-game fixture).
 assert(p.setRoom(.05,19.5,0));
 await a.seconds(20,30);
 assert(records.some(f=>f.speaking===1),'test must actually include ambient speech decoration');
 let n=records.length;
 // No audio means captions still exercise the list-decorator route.
 await a.seconds(4,10); assert(records.length>n,'10 FPS render continuity');
 n=records.length;
 // Opening the menu must pause or preserve the last nonempty frame; no loss on close.
 game.debug.showMenu(); await a.seconds(2,30);
 assert(records.length-n<=1,'static overlay should not continuously redraw');
 n=records.length; game.debug.closeModal(); await a.step(1,1000/30); assert(records.length>n,'resume paints immediately');
 n=records.length; await a.win.fire('resize'); await a.step(1); assert(records.length>n,'resize repaints');
 a.doc.hidden=true; a.doc.visibilityState='hidden'; await a.doc.fire('visibilitychange'); n=records.length;
 await a.seconds(3,30); assert.equal(records.length,n,'hidden page does not paint');
 a.doc.hidden=false; a.doc.visibilityState='visible'; await a.doc.fire('visibilitychange'); await a.step(1);
 assert(records.length>n,'visibility resume redraws full actor list');
 n=records.length;
 await a.seconds(4,60); assert(records.length>n,'steady redraw after resume');
 assert.deepEqual(Array.from(p.npcs,n=>n.id),expected);
 assert.equal(a.errors.length,0); assert.equal(a.playRecords.length+a.synthRecords.length,0);
 return {quality,frames:records.length,actors:expected.length,speakingFrames:records.filter(f=>f.speaking).length};
}
(async()=>{for(const quality of ['eco','balanced','high'])console.log('PASS NPC frame list',await exercise(quality));})().catch(err=>{console.error(err.stack||err);process.exitCode=1;});
