/* Fictional NPC studio: same mesh renderer as the main game, independent of game saves. */
(function(){
"use strict";
// One pure camera contract for the live gallery and frame-envelope tests.
// Only the two intentionally fuller body profiles need extra distance; all
// ordinary builds retain exactly the existing portrait/full-body camera.
function cameraForProfile(profile,shot){
 const portrait=shot==="portrait",h=Number.isFinite(profile?.height)&&profile.height>0?profile.height:1.72;
 const build=Number.isFinite(profile?.build)?Math.min(1.38,Math.max(.84,profile.build)):1,extra=Math.max(0,build-1.18);
 return {x:0,y:portrait?h*.90:h*.52,z:portrait?-(.68+extra*.45):-Math.max(1.98,h*1.25)-extra*.8,yaw:0,pitch:0,floor:0};
}
window.SchoolGalleryCamera=Object.freeze({forProfile:cameraForProfile});
if(typeof document==="undefined")return;
const d=document, $=id=>d.getElementById(id);
const trigger=$("character-gallery-btn"),dialog=$("character-gallery");
if(!trigger||!dialog||!window.SchoolRenderer||!window.SchoolWorld)return;
const select=$("gallery-person"),angle=$("gallery-angle"),angleValue=$("gallery-angle-value"),zoom=$("gallery-zoom"),stage=$("gallery-stage"),role=$("gallery-role"),error=$("gallery-error"),light=$("gallery-light"),walk=$("gallery-walk");
const actors=window.SchoolWorld.npcs.map(p=>({...p,x:0,z:0,y:0,yaw:Math.PI,waypoints:[],floor:0,galleryPreview:true}));
for(let i=0;i<actors.length;i++){const p=actors[i],o=d.createElement("option");o.value=String(i);o.textContent=p.id?.startsWith("apel-uczen-")?"Uczeń w grze "+p.id.slice(-1):(p.name||p.staffName||"Postać "+(i+1));select.appendChild(o);}
// A quiet museum set, shared across every pose and built once per page load.
function studio(){
 const boxes=[],put=(x,y,z,w,h,d,color,kind='wall')=>boxes.push({x,y,z,w,h,d,color,kind});
 put(0,-.17,0,9,.16,9,'#94a59b','floor');
 put(0,2.4,2.85,9,5.1,.18,'#c7d2c4');
 // Pale central field keeps skin, hair and silhouette readable. Peripheral
 // ribs and a copper rail give the wider full-body view depth and scale.
 put(0,1.81,2.68,2.98,3.8,.12,'#d7dfd1');
 for(const side of [-1,1]){
  put(side*2.50,1.80,2.63,1.88,3.80,.14,'#adc0b3');
  for(let i=0;i<6;i++)put(side*(1.71+i*.29),1.81,2.49,.055,3.8,.13,'#c0cdbb');
  put(side*1.52,1.81,2.56,.037,3.8,.048,'#b7945e');
 }
 put(0,.29,2.48,8.48,.055,.12,'#9b987d');
 put(0,-.057,.07,1.58,.066,1.21,'#c8b994','floor');
 put(0,-.013,.07,1.55,.026,1.18,'#dfd9c6','floor');
 return {boxes,npcs:actors,rooms:[],signs:[],floorZones:[]};
}
const preview=studio();
let r=null,canvas=null,raf=0,pending=false,observer=null,dirty=true,unavailable=false,last=0,walking=false,walkStart=0,drag=null,clockOffset=0,clockPausedAt=null;
// Keep studio animation time monotonic on the visible page only. A hidden
// page or missing context must not jump the explicitly requested walk phase.
function reconcileClock(now=performance.now()){
 if(d.hidden||unavailable){if(clockPausedAt===null)clockPausedAt=now;}
 else if(clockPausedAt!==null){clockOffset+=Math.max(0,now-clockPausedAt);clockPausedAt=null;}
}
function studioTime(now){return now-clockOffset-(clockPausedAt===null?0:Math.max(0,now-clockPausedAt));}
function updateAngle(){const value=Number(angle.value);if(!Number.isFinite(value))return;
 if(angleValue)angleValue.textContent=value+"°";angle.setAttribute("aria-valuetext",value+" stopni");}
function angleChanged(){updateAngle();invalidate();}
function abortDrag(){const id=drag?.id;drag=null;if(id!==undefined&&stage.hasPointerCapture?.(id))try{stage.releasePointerCapture(id);}catch{}}

function schedule(){
 if(r&&dialog.open&&!pending&&!d.hidden&&!unavailable){
  pending=true;raf=requestAnimationFrame(frame);
 }
}
function invalidate(){dirty=true;schedule();}
function changed(){const p=actors[Number(select.value)]||actors[0];role.textContent=p?.role||"Postać fikcyjna";invalidate();}
function frame(now){
 pending=false;
 if(!r||!dialog.open||d.hidden)return;
 if(dirty||(walking&&now-last>=50)){
  const p=actors[Number(select.value)]||actors[0];
  const camera=cameraForProfile(window.SchoolCharacterProfiles?.get(p),zoom.value);
  try{
   const time=studioTime(now),pose=[{...p,yaw:Math.PI+Number(angle.value)*Math.PI/180,walkPhase:walking?Math.max(0,time-walkStart)*.006:0,walkBlend:walking?.88:0}];
   const outcome=typeof r.renderFrame==="function"?r.renderFrame(camera,pose,time/1000):(r.render(camera,pose,time/1000),"drawn");
   if(outcome==="drawn"){last=now;dirty=false;error.hidden=true;}
   else if(outcome==="deferred"){dirty=true;schedule();return;}
   else{
    dirty=true;unavailable=true;reconcileClock(now);error.hidden=false;
    error.textContent="Podgląd 3D chwilowo niedostępny. Możesz zmienić ustawienia lub zamknąć galerię.";
    return;
   }
  }catch(e){error.hidden=false;error.textContent="Nie udało się wyświetlić modelu w galerii.";stop();return;}
 }
 if(walking)schedule();
}
function stop(){if(raf)cancelAnimationFrame(raf);raf=0;pending=false;observer?.disconnect();observer=null;abortDrag();r?.dispose?.();r=null;canvas?.remove();canvas=null;walking=false;unavailable=false;clockOffset=0;clockPausedAt=null;if(walk){walk.setAttribute("aria-pressed","false");walk.textContent="Pokaż chód";}}
function open(){
 if(dialog.open)return;
 dialog.showModal();mount();
}
function mount(){
 error.hidden=true;clockOffset=0;clockPausedAt=null;reconcileClock();updateAngle();changed();
 canvas=d.createElement("canvas");canvas.setAttribute("aria-label","Podgląd trójwymiarowej postaci");stage.appendChild(canvas);
 try{r=SchoolRenderer.create(canvas,preview);canvas.addEventListener("webglcontextlost",()=>{
  dirty=true;unavailable=true;reconcileClock();abortDrag();if(pending)cancelAnimationFrame(raf);pending=false;raf=0;
  error.hidden=false;error.textContent="Podgląd 3D chwilowo niedostępny.";
 });
 canvas.addEventListener("webglcontextrestored",()=>{
  unavailable=false;reconcileClock();invalidate();
 });r.setQuality?.("high");r.setDaylight?.(light?.value||"10:30");r.setReducedMotion?.(true);r.resize();dirty=true;observer=typeof ResizeObserver==="function"?new ResizeObserver(()=>{r?.resize();invalidate();}):null;observer?.observe(stage);invalidate();}
 catch(e){stop();error.hidden=false;error.textContent="Podgląd 3D jest niedostępny w tej przeglądarce. Możesz nadal korzystać z gry.";}
}
trigger.addEventListener("click",open);
$("gallery-close").addEventListener("click",()=>dialog.close());
dialog.addEventListener("close",()=>{stop();trigger.focus({preventScroll:true});});
select.addEventListener("change",changed);angle.addEventListener("input",angleChanged);zoom.addEventListener("change",invalidate);
light?.addEventListener("change",()=>{r?.setDaylight?.(light.value);invalidate();});
walk?.addEventListener("click",()=>{walking=!walking;walkStart=studioTime(performance.now());walk.setAttribute("aria-pressed",String(walking));walk.textContent=walking?"Zatrzymaj chód":"Pokaż chód";r?.setReducedMotion?.(!walking);invalidate();});
stage.addEventListener("pointerdown",e=>{
 if(drag||e.isPrimary===false||(e.button!==undefined&&e.button!==0)||error.contains?.(e.target))return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY??0,angle:Number(angle.value),horizontal:e.pointerType!=="touch"};
 try{stage.setPointerCapture?.(e.pointerId);}catch{drag=null;}
});
stage.addEventListener("pointermove",e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=(e.clientY??0)-drag.y;if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
 // A vertical touch gesture scrolls the dialog; only a deliberate horizontal
 // gesture rotates the model. A second pointer never replaces the first.
 if(!drag.horizontal){if(Math.max(Math.abs(dx),Math.abs(dy))<6)return;
  if(Math.abs(dy)>Math.abs(dx)){abortDrag();return;}drag.horizontal=true;}
 let a=drag.angle+dx*.8;a=((a+180)%360+360)%360-180;angle.value=String(Math.round(a/5)*5);angleChanged();
});
const finishDrag=e=>{if(drag?.id===e.pointerId)drag=null;};
stage.addEventListener("pointerup",finishDrag);stage.addEventListener("pointercancel",finishDrag);
$("gallery-reset").addEventListener("click",()=>{angle.value=0;angleChanged();});
stage.addEventListener("lostpointercapture",finishDrag);
d.addEventListener?.("visibilitychange",()=>{
 if(!r)return;reconcileClock();
 if(!d.hidden){invalidate();return;}
 abortDrag();if(pending)cancelAnimationFrame(raf);
 pending=false;raf=0;
});
window.addEventListener("pagehide",stop);
window.addEventListener("pageshow",e=>{if(e.persisted&&dialog.open&&!r)mount();});
})();
