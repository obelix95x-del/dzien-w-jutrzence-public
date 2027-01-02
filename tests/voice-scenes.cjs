/* Exercise actual game's integration of voice broker, authored scenes, player controls, pause & local persistence.
   New text has no fabricated recordings: without a local Polish voice it remains visible.
   Independently exercise exact bundled speech on the original-dialogue fallback. */
const assert=require('node:assert/strict'),{launch,descendants,toPlain,prefsKey}=require('./voice-integration.cjs');
const voiceCount=a=>a.synthRecords.length+a.playRecords.length;
const waitSpeech=async(a,n=0,secs=4)=>{for(let i=0;i<secs*30;i++){await a.step(1,1000/30);if(voiceCount(a)>n)return true;}return false;};
const lookup=(a,id)=>a.app.world.interactables.find(x=>x.id===id);
const normal=text=>String(text).replace(/\s+/gu,' ').trim();
async function interaction(a,id){const item=lookup(a,id);assert(item,'no item '+id);await a.land(item);const active=a.app.player.interact();assert.equal(active?.id,id);assert.equal(a.app.modal,'lesson');}
async function enterLesson(a){const item=a.app.world.interactables.find(x=>x.kind==='lesson'&&x.subject==='physics');a.app.debug.openLesson(item);await a.button('Hamulec nie odwraca ruchu od razu',a.get('lesson-content'));await a.button('Pełna lekcja • 45 min w grze',a.get('lesson-content'));}
// Observe the actual selected script, without calling the rotating bank twice.
function scriptObserver(a,{legacy=false}={}){
 const original=a.win.SchoolDialogueContent;
 assert.equal(typeof original?.scripted,'function','new authoring integration must exist');
 let last=null;
 a.win.SchoolDialogueContent={...original,scripted(id,otherwise){
  const rows=legacy?otherwise:original.scripted(id,otherwise);
  last={id,rows};return rows;
 }};
 return id=>{assert.equal(last?.id,id,'direct conversation uses the stable actor ID');assert(Array.isArray(last.rows));assert(last.rows.length);return last.rows[0];};
}
async function readOrSpeak(a,mode,n,text,source,legacy=false){
 // Match the exact line in the original manifest (not another recorded phrase).
 const clip=a.win.SchoolNPCClips.lookup(text,{clipVoice:'gosia',clipRate:1});
 if(legacy)assert(clip,'legacy line must still have its exact bundled recording');
 if(mode!=='polish'&&!clip){
  assert.equal(await waitSpeech(a,n,.5),false,source+' must not substitute unrelated audio without local Polish voice');
  assert.equal(a.active(),null);return null;
 }
 assert(await waitSpeech(a,n),source+' should speak');
 const rec=a.active();assert(rec,source+' must start playback');
 if(rec.src){
  const filenames=['gosia','darkman','mc_speech'].map(clipVoice=>a.win.SchoolNPCClips.lookup(text,{clipVoice,clipRate:1})?.src).filter(Boolean);
  assert(filenames.includes(rec.src),source+' exact recording');
 }else{
  assert.equal(normal(rec.text),normal(text),source+' exact local TTS');
  assert.equal(mode,'polish','no remote synthesis');
 }
 return rec;
}
function replyOf(row){const choice=row.choices?.[0];assert(choice,'choice must exist');return typeof choice==='string'?{label:choice,reply:'Miłego dnia!'}:choice;}
async function direct(mode,legacy=false){
 const a=launch({voicesMode:mode,options:{quality:'eco',voiceAnnouncements:true}}),selected=scriptObserver(a,{legacy});await a.click('free-btn');await a.step(3);
 let n=voiceCount(a);await interaction(a,'student-k');const row=selected('student-k'),text=a.get('dialogue-lines').textContent;
 assert.equal(text,row.line);assert(text.length>20);
 if(legacy){assert.match(text,/przekąsk/i);}else{assert.notEqual(text,lookup(a,'student-k').dialogue[0].line);}
 const first=await readOrSpeak(a,mode,n,text,'opening NPC',legacy),choice=legacy?row.choices.find(c=>c.label==='Co masz na przekąskę?'):replyOf(row);
 if(legacy)assert.equal(choice.label,'Co masz na przekąskę?');
 n=voiceCount(a);await a.button(choice.label,a.get('dialogue-choices'));assert(a.get('dialogue-lines').textContent.includes(choice.reply),'selected answer remains visible');
 if(legacy)assert.match(a.get('dialogue-lines').textContent,/Chipsy/);
 const reply=await readOrSpeak(a,mode,n,choice.reply,'choice reply',legacy);
 if(first)assert(first.cancelled,'old greeting must be cancelled');if(reply)assert.equal(a.active(),reply);
 a.app.debug.closeModal();await a.step(2);assert.equal(a.active(),null);assert.equal(a.overlap(),0);
 n=voiceCount(a);await interaction(a,'student-bolek');const row2=selected('student-bolek'),text2=a.get('dialogue-lines').textContent;assert.equal(text2,row2.line);
 assert.notEqual(text,text2,'different NPC, different greeting');if(!legacy)assert.notEqual(text2,lookup(a,'student-bolek').dialogue[0].line);
 const second=await readOrSpeak(a,mode,n,text2,'different NPC',legacy);
 if(first&&second)assert.notDeepEqual([first.voice,first.rate,first.src],[second.voice,second.rate,second.src],'different NPC voice profile');
 await a.doc.fire('visibilitychange');a.doc.hidden=true;a.doc.visibilityState='hidden';await a.doc.fire('visibilitychange');assert.equal(a.active(),null);if(second)assert(second.cancelled,'visibility loss cancels live greeting');
 n=voiceCount(a);await a.seconds(4);assert.equal(voiceCount(a),n,'no new speech while hidden');a.doc.hidden=false;a.doc.visibilityState='visible';await a.doc.fire('visibilitychange');a.app.debug.closeModal();
 // Full original classroom narration: no change in lesson grading or pause/audio semantics.
 await a.step(2);await enterLesson(a);n=voiceCount(a);await a.button('Odczytaj bieżący materiał',a.get('lesson-content'));const got=await waitSpeech(a,n);
 if(mode!=='polish'&&!got){assert.equal(a.app.modal,'lesson');assert(descendants(a.get('lesson-content')).some(el=>el.tagName==='BUTTON'&&el.textContent==='Odczytaj bieżący materiał'));console.log('No recorded full-lesson material for this route; lesson still usable.');}else {assert(got,'local TTS should narrate lesson material');}
 await a.button('Pauza',a.get('lesson-content'));assert.equal(a.active(),null,'pausing a lesson stops voice');
 a.app.debug.closeModal();assert.equal(a.active(),null);assert.equal(a.overlap(),0);assert.deepEqual(a.errors,[]);
 console.log('Direct',mode,legacy?'legacy recordings':'revised text',{synthetic:a.synthRecords.length,clips:a.playRecords.length,noOverlap:true});return a;
}
async function ambient(mode,rand=.25,legacy=false){
 const a=launch({voicesMode:mode,rand,options:{quality:'eco'}});await a.click('free-btn');await a.step(3);const p=a.app.player;
 assert(p.setRoom(.05,19.5,0));const n=voiceCount(a),caption=a.get('npc-caption');
 for(let i=0;i<20*30&&caption.hidden;i++)await a.step(1,1000/30);
 assert.equal(caption.hidden,false,'ambient should start near corridor actors');const txt=a.get('npc-caption-text').textContent;assert(txt.length>10);
 const who=a.get('npc-caption-speaker').textContent;assert(who.trim(),'caption has a speaker');
 await readOrSpeak(a,mode,n,txt,'ambient line',legacy);
 await a.step(4);const marked=a.decorated.filter(f=>f.actors.length);
 assert(marked.length,'speaking/caption actor propagated to actual renderer');assert(marked.every(f=>f.actors.length===1),'only one NPC marked speaking');
 const speaker=p.npcs.find(n=>n.id===marked.at(-1).actors[0]);assert(speaker,'caption actor must be a live existing NPC');
 assert.equal(a.get('npc-caption-speaker').textContent,(speaker.name||speaker.staffName||'Postać w szkole')+(speaker.cohortLabel?' · '+speaker.cohortLabel:''));
 const prev=voiceCount(a);a.app.debug.showMenu();assert.equal(a.active(),null,'menu pauses ambient audio');assert.equal(caption.hidden,true,'menu clears caption');
 for(let i=0;i<8;i++){await a.seconds(1);assert.equal(caption.hidden,true,'no ambient caption from menu');}assert.equal(voiceCount(a),prev,'no ambient chatter from menu');
 const audioPanel=a.all.filter(x=>x.tagName==='BUTTON'&&/Wycisz dźwięk/.test(x.textContent)).at(-1);assert(audioPanel);await audioPanel.fire('click');a.app.debug.closeModal();await a.seconds(14);assert.equal(voiceCount(a),prev,'mute persists outside menu');
 assert.equal(a.overlap(),0);assert.deepEqual(a.errors,[]);console.log('Ambient',mode,legacy?'legacy recordings':'revised rotation',{started:voiceCount(a)-n,stopped:true,decorated:a.decorated.filter(x=>x.actors.length).length,mutedDuringWalk:true});return a;
}
async function persistence(){
 const legacy={quality:'eco',muted:true,soundVolume:0,ambientSound:false,voiceAnnouncements:false,showFPS:true};const a=launch({options:legacy}),selected=scriptObserver(a);await a.click('free-btn');await a.step(4);const game=a.app.sim,lesson=a.app.lessons.subjects.find(x=>x.id==='physics').lessons[0];/* Existing game persistence exercised without changing production data. */
 await interaction(a,'student-k');const row=selected('student-k'),choice=replyOf(row);await a.button(choice.label,a.get('dialogue-choices'));assert(a.get('dialogue-lines').textContent.includes(choice.reply));a.app.debug.closeModal();await a.seconds(3);await a.doc.fire('visibilitychange');await a.win.fire('pagehide');const prior=toPlain(game.state),prefs=JSON.parse(a.store.get(prefsKey));assert.equal(voiceCount(a),0,'legacy mute and zero volume respected');const b=launch({store:a.store});assert.deepEqual(toPlain(b.app.sim.state),prior);assert.equal(prefs.muted,true);assert.equal(prefs.soundVolume,0);assert(!JSON.stringify([...a.store]).includes('speechSynthesis'));console.log('Old options & local game save reload preserved',prior.xp,prefs.quality);
}
(async()=>{await direct('polish');await direct('unsupported');await direct('remote');await direct('polish',true);await direct('unsupported',true);await ambient('polish');await ambient('unsupported');await ambient('remote');await ambient('unsupported',.95,true);await persistence();})().catch(e=>{console.error(e);process.exitCode=1;});
