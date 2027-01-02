/* Fictional NPC studio: same mesh renderer as the main game, independent of game saves. */
(function(){
"use strict";
const d=document, $=id=>d.getElementById(id);
const trigger=$("character-gallery-btn"),dialog=$("character-gallery");
if(!trigger||!dialog||!window.SchoolRenderer||!window.SchoolWorld)return;
const select=$("gallery-person"),angle=$("gallery-angle"),zoom=$("gallery-zoom"),stage=$("gallery-stage"),role=$("gallery-role"),error=$("gallery-error"),light=$("gallery-light"),walk=$("gallery-walk");
// Staff who do not teach one of the playable subjects are study-only actors.
// They never enter the world tick, collision, saves or multiplayer packets.
const worldPreviews=window.SchoolWorld.npcs.map(p=>({...p,x:0,z:0,y:0,yaw:Math.PI,waypoints:[],floor:0,galleryPreview:true}));
const director=worldPreviews.findIndex(a=>a.kind==='teacher'&&String(a.role||'').startsWith('Dyrektor'));
if(director>0)worldPreviews.unshift(...worldPreviews.splice(director,1));
const featured=['teacher-alfa','chess-coach','student-k'];
const rank=p=>featured.includes(p.id)?featured.indexOf(p.id):featured.length;
worldPreviews.sort((a,b)=>rank(a)-rank(b));
const actors=worldPreviews.slice(), staffActors=new Map();
const directorIndex=actors.findIndex(actor=>actor.kind==="teacher"&&actor.role?.startsWith("Dyrektor"));
if(directorIndex>0)actors.unshift(...actors.splice(directorIndex,1));
for(const [i,p] of (window.SchoolFaculty?.staff||[]).entries()){
 const index=actors.findIndex(actor=>actor.kind==="teacher"&&actor.staffName===p.name);
 if(index>=0){staffActors.set(p.name,index);continue;}
 const id='staff-support-'+String(i+1).padStart(2,'0');
 staffActors.set(p.name,actors.length);
 actors.push({id,kind:'adult',name:p.name,staffName:p.name,role:p.role,subjects:p.subjects,fictional:true,x:0,y:0,z:0,yaw:Math.PI,waypoints:[],floor:0,galleryPreview:true});
}
const studentCatalogue=new Map();for(const group of window.SchoolWorld.studentGroups||[])for(const sample of group.samples)studentCatalogue.set(sample.id,{group,sample});
function optionLabel(p,i){const name=p.name||p.staffName||"Postać "+(i+1);return name+(p.cohortLabel?" · "+p.cohortLabel:"");}
for(let i=0;i<actors.length;i++){const p=actors[i],o=d.createElement("option");o.value=String(i);o.textContent=optionLabel(p,i);select.appendChild(o);}
let catalogueSlot=-1,catalogueOption=null,tailoringSlot=-1,previousZoom=null;
let r=null,canvas=null,raf=0,observer=null,dirty=true,last=0,walking=false,walkStart=0,drag=null,cosmetic=false, talking=false;
for(const img of new Set(window.SchoolPortraits||[]))img?.addEventListener('load',()=>dirty=true);
const allowsCosmetic=()=>!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
function selectedSpecial(p){return p.id!=="student-k" && !!window.SchoolCharacterProfiles?.get(p)?.special && allowsCosmetic();}
function changed(){const p=actors[Number(select.value)]||actors[0];if(tailoringSlot>=0&&Number(select.value)===tailoringSlot){if(previousZoom===null){previousZoom=zoom.value;zoom.value='full';}}
 else if(previousZoom!==null){zoom.value=previousZoom;previousZoom=null;}
 role.textContent=(p?.role||"Postać fikcyjna")+(p?.cohortLabel?" · "+p.cohortLabel+" (fikcyjna grupa)":"");const next=selectedSpecial(p);if(next!==cosmetic){cosmetic=next;r?.setReducedMotion?.(!walking&&!cosmetic&&!talking);}dirty=true;}
function frame(now){
 if(!r||!dialog.open)return;
 const p=actors[Number(select.value)]||actors[0], speaking=!!window.SchoolNPCSpeak?.isSpeaking?.(p?.id)&&allowsCosmetic();
 if(speaking!==talking){talking=speaking;dirty=true;r?.setReducedMotion?.(!walking&&!cosmetic&&!talking);}
 if(dirty||((walking||cosmetic||talking)&&now-last>=50)){
  const portrait=zoom.value==="portrait", profile=window.SchoolCharacterProfiles?.get(p), h=profile?.height||1.72, extra=Math.max(0,(profile?.build||1)-1.18), camera={x:0,y:portrait?h*(profile?.portrait?.865:.90):h*.52,z:portrait?-(profile?.portrait?.56:.68+extra*1.35):-Math.max(1.98,h*1.25)-extra*.8,yaw:0,pitch:0,floor:0};
  try{r.render(camera,[{...p,galleryFinePortrait:portrait&&!walking&&!cosmetic&&!drag,speaking:talking,talkAmount:talking?1:0,yaw:Math.PI+Number(angle.value)*Math.PI/180,walkPhase:walking?(now-walkStart)*.006:0,walkBlend:walking?.88:0}],now/1000);last=now;dirty=false;}catch(e){error.hidden=false;error.textContent="Nie udało się wyświetlić modelu w galerii.";stop();return;}
 }
 raf=requestAnimationFrame(frame);
}
function stop(){if(raf)cancelAnimationFrame(raf);raf=0;observer?.disconnect();observer=null;r?.dispose?.();r=null;canvas?.remove();canvas=null;drag=null;walking=false;cosmetic=false;talking=false;window.SchoolNPCSpeak?.stopPreview?.();if(walk){walk.setAttribute("aria-pressed","false");walk.textContent="Pokaż chód";}}
function open(){
 if(dialog.open)return;
 error.hidden=true;dialog.showModal();changed();
 canvas=d.createElement("canvas");canvas.setAttribute("aria-label","Podgląd trójwymiarowej postaci");stage.replaceChildren(canvas);
 const preview={boxes:[{x:0,y:-.09,z:0,w:8,h:.18,d:8,color:"#d7d9d4",kind:"floor"},{x:0,y:2.6,z:2.6,w:8,h:5.2,d:.12,color:"#9cafb0",kind:"wall"}],npcs:worldPreviews,rooms:[],signs:[],floorZones:[]};
 try{r=SchoolRenderer.create(canvas,preview);const choice=d.documentElement?.dataset?.quality;r.setQuality?.(["eco","balanced","high"].includes(choice)?choice:"balanced");r.setDaylight?.(light?.value||"10:30");r.setReducedMotion?.(!cosmetic);r.resize();dirty=true;observer=typeof ResizeObserver==="function"?new ResizeObserver(()=>{r?.resize();dirty=true;}):null;observer?.observe(stage);raf=requestAnimationFrame(frame);}
 catch(e){stop();error.hidden=false;error.textContent="Podgląd 3D jest niedostępny w tej przeglądarce. Możesz nadal korzystać z gry.";}
}
let returnFocus=trigger;
window.SchoolStaffStudio=Object.freeze({
 show(name,opener){const i=staffActors.get(name);if(i===undefined)return false;
  returnFocus=opener||trigger;select.value=String(i);angle.value="0";changed();open();return true;}
});
// Only the selected catalogue-only sample exists as a preview. It never joins the
// school's world, movement, attendance, save state or multiplayer packets.
window.SchoolStudentStudio=Object.freeze({
 show(id,opener){const row=studentCatalogue.get(id);if(!row)return false;let i=actors.findIndex(a=>a.id===id);
  if(i<0){const {group,sample}=row,p={id:sample.id,name:sample.alias,kind:'student',role:'Przykładowy model ucznia',fictional:true,cohortId:group.id,cohortLabel:group.label,color:sample.color||'#829eaa',x:0,z:0,y:0,yaw:Math.PI,floor:0,waypoints:[],galleryPreview:true};
   if(catalogueSlot<0){catalogueSlot=actors.length;catalogueOption=d.createElement('option');catalogueOption.value=String(catalogueSlot);actors.push(p);select.appendChild(catalogueOption);}else actors[catalogueSlot]=p;
   i=catalogueSlot;catalogueOption.textContent=optionLabel(p,i);
  }
  returnFocus=opener||trigger;select.value=String(i);angle.value='0';changed();open();return true;
 }
});
// This original tailoring sample lives only in the studio; no roster or game
// character is repurposed. It costs no mesh work until the user selects it.
const tailoringButton=$("gallery-round-preset");
tailoringButton?.addEventListener('click',()=>{
 const sample=window.SchoolCharacterProfiles?.studioModel;if(!sample)return;
 if(tailoringSlot<0){tailoringSlot=actors.length;
  actors.push({...sample,x:0,y:0,z:0,yaw:Math.PI,floor:0,waypoints:[],galleryPreview:true});
  const o=d.createElement('option');o.value=String(tailoringSlot);o.textContent=sample.name;select.appendChild(o);
 }
 window.SchoolNPCSpeak?.stopPreview?.();select.value=String(tailoringSlot);angle.value='0';changed();zoom.value='full';
});
trigger.addEventListener("click",()=>{returnFocus=trigger;open();});
$("gallery-close").addEventListener("click",()=>dialog.close());
dialog.addEventListener("close",()=>{stop();(returnFocus||trigger).focus({preventScroll:true});returnFocus=trigger;});
select.addEventListener("change",()=>{window.SchoolNPCSpeak?.stopPreview?.();changed();});$("gallery-voice")?.addEventListener("click",()=>{window.SchoolNPCSpeak?.preview?.(actors[Number(select.value)]||actors[0]);dirty=true;});angle.addEventListener("input",()=>dirty=true);zoom.addEventListener("change",()=>dirty=true);
light?.addEventListener("change",()=>{r?.setDaylight?.(light.value);dirty=true;});
walk?.addEventListener("click",()=>{walking=!walking;walkStart=performance.now();walk.setAttribute("aria-pressed",String(walking));walk.textContent=walking?"Zatrzymaj chód":"Pokaż chód";r?.setReducedMotion?.(!walking&&!cosmetic&&!talking);dirty=true;});
stage.addEventListener("pointerdown",e=>{if(e.button!==undefined&&e.button!==0)return;drag={id:e.pointerId,x:e.clientX,angle:Number(angle.value)};stage.setPointerCapture?.(e.pointerId);});
stage.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;let a=drag.angle+(e.clientX-drag.x)*.8;a=((a+180)%360+360)%360-180;angle.value=String(Math.round(a/5)*5);dirty=true;});
const finishDrag=e=>{if(drag?.id===e.pointerId){drag=null;dirty=true;}};
stage.addEventListener("pointerup",finishDrag);stage.addEventListener("pointercancel",finishDrag);
$("gallery-reset").addEventListener("click",()=>{angle.value=0;dirty=true;});
window.addEventListener("pagehide",stop);
})();
