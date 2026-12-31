/* Fictional NPC studio: same mesh renderer as the main game, independent of game saves. */
(function(){
"use strict";
const d=document, $=id=>d.getElementById(id);
const trigger=$("character-gallery-btn"),dialog=$("character-gallery");
if(!trigger||!dialog||!window.SchoolRenderer||!window.SchoolWorld)return;
const select=$("gallery-person"),angle=$("gallery-angle"),zoom=$("gallery-zoom"),stage=$("gallery-stage"),role=$("gallery-role"),error=$("gallery-error"),light=$("gallery-light"),walk=$("gallery-walk");
const actors=window.SchoolWorld.npcs.map(p=>({...p,x:0,z:0,y:0,yaw:Math.PI,waypoints:[],floor:0,galleryPreview:true}));
const photo=$('director-photo');
const director=actors.findIndex(a=>a.id==='teacher-alfa');
if(director>0)actors.unshift(...actors.splice(director,1));
if(photo&&window.directorPortrait){
 photo.src=window.directorPortrait.src;
 window.directorPortrait.addEventListener('load',()=>dirty=true);
}
for(let i=0;i<actors.length;i++){const p=actors[i],o=d.createElement("option");o.value=String(i);o.textContent=p.id?.startsWith("apel-uczen-")?"Uczeń w grze "+p.id.slice(-1):(p.name||p.staffName||"Postać "+(i+1));select.appendChild(o);}
let r=null,canvas=null,raf=0,observer=null,dirty=true,last=0,walking=false,walkStart=0,drag=null,cosmetic=false;
const allowsCosmetic=()=>!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
function selectedSpecial(p){return !!window.SchoolCharacterProfiles?.get(p)?.special && allowsCosmetic();}
function changed(){const p=actors[Number(select.value)]||actors[0];if(photo)photo.hidden=p.id!=='teacher-alfa';role.textContent=p?.role||"Postać fikcyjna";const next=selectedSpecial(p);if(next!==cosmetic){cosmetic=next;r?.setReducedMotion?.(!walking&&!cosmetic);}dirty=true;}
function frame(now){
 if(!r||!dialog.open)return;
 if(dirty||((walking||cosmetic)&&now-last>=50)){
  const p=actors[Number(select.value)]||actors[0];
  const portrait=zoom.value==="portrait", profile=window.SchoolCharacterProfiles?.get(p), h=profile?.height||1.72, extra=Math.max(0,(profile?.build||1)-1.18), camera={x:0,y:portrait&&profile?.director?h*.865:portrait?h*.90:h*.52,z:portrait&&profile?.director?-.565:portrait?-(.68+extra*1.35):-Math.max(1.98,h*1.25)-extra*.8,yaw:0,pitch:0,floor:0};
  try{r.render(camera,[{...p,yaw:Math.PI+Number(angle.value)*Math.PI/180,walkPhase:walking?(now-walkStart)*.006:0,walkBlend:walking?.88:0}],now/1000);last=now;dirty=false;}catch(e){error.hidden=false;error.textContent="Nie udało się wyświetlić modelu w galerii.";stop();return;}
 }
 raf=requestAnimationFrame(frame);
}
function stop(){if(raf)cancelAnimationFrame(raf);raf=0;observer?.disconnect();observer=null;r?.dispose?.();r=null;canvas?.remove();canvas=null;drag=null;walking=false;cosmetic=false;if(walk){walk.setAttribute("aria-pressed","false");walk.textContent="Pokaż chód";}}
function open(){
 if(dialog.open)return;
 error.hidden=true;dialog.showModal();changed();
 canvas=d.createElement("canvas");canvas.setAttribute("aria-label","Podgląd trójwymiarowej postaci");stage.replaceChildren(canvas);
 const preview={boxes:[{x:0,y:-.09,z:0,w:8,h:.18,d:8,color:"#d7d9d4",kind:"floor"},{x:0,y:2.6,z:2.6,w:8,h:5.2,d:.12,color:"#9cafb0",kind:"wall"}],npcs:actors,rooms:[],signs:[],floorZones:[]};
 try{r=SchoolRenderer.create(canvas,preview);r.setQuality?.("high");r.setDaylight?.(light?.value||"10:30");r.setReducedMotion?.(!cosmetic);r.resize();dirty=true;observer=typeof ResizeObserver==="function"?new ResizeObserver(()=>{r?.resize();dirty=true;}):null;observer?.observe(stage);raf=requestAnimationFrame(frame);}
 catch(e){stop();error.hidden=false;error.textContent="Podgląd 3D jest niedostępny w tej przeglądarce. Możesz nadal korzystać z gry.";}
}
trigger.addEventListener("click",open);
$("gallery-close").addEventListener("click",()=>dialog.close());
dialog.addEventListener("close",()=>{stop();trigger.focus({preventScroll:true});});
select.addEventListener("change",changed);angle.addEventListener("input",()=>dirty=true);zoom.addEventListener("change",()=>dirty=true);
light?.addEventListener("change",()=>{r?.setDaylight?.(light.value);dirty=true;});
walk?.addEventListener("click",()=>{walking=!walking;walkStart=performance.now();walk.setAttribute("aria-pressed",String(walking));walk.textContent=walking?"Zatrzymaj chód":"Pokaż chód";r?.setReducedMotion?.(!walking&&!cosmetic);dirty=true;});
stage.addEventListener("pointerdown",e=>{if(e.button!==undefined&&e.button!==0)return;drag={id:e.pointerId,x:e.clientX,angle:Number(angle.value)};stage.setPointerCapture?.(e.pointerId);});
stage.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;let a=drag.angle+(e.clientX-drag.x)*.8;a=((a+180)%360+360)%360-180;angle.value=String(Math.round(a/5)*5);dirty=true;});
const finishDrag=e=>{if(drag?.id===e.pointerId)drag=null;};
stage.addEventListener("pointerup",finishDrag);stage.addEventListener("pointercancel",finishDrag);
$("gallery-reset").addEventListener("click",()=>{angle.value=0;dirty=true;});
window.addEventListener("pagehide",stop);
})();
