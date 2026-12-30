/* Fictional NPC studio: same mesh renderer as the main game, independent of game saves. */
(function(){
"use strict";
const d=document,$=id=>d.getElementById(id);
const trigger=$("character-gallery-btn"),dialog=$("character-gallery");
if(!trigger||!dialog||!window.SchoolRenderer||!window.SchoolWorld)return;
const select=$("gallery-person"),angle=$("gallery-angle"),zoom=$("gallery-zoom"),stage=$("gallery-stage"),role=$("gallery-role"),error=$("gallery-error"),light=$("gallery-light"),walk=$("gallery-walk");
const actors=window.SchoolWorld.npcs.map(p=>({...p,x:0,z:0,y:0,yaw:Math.PI,waypoints:[],floor:0,galleryPreview:true}));
if(!actors.length)return;
for(let i=0;i<actors.length;i++){const p=actors[i],o=d.createElement("option");o.value=String(i);o.textContent=p.id?.startsWith("apel-uczen-")?"Uczeń w grze "+p.id.slice(-1):(p.name||p.staffName||"Postać "+(i+1));select.appendChild(o);}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v)),wrap=a=>((a+180)%360+360)%360-180;
let motionMedia=null;try{motionMedia=window.matchMedia?.('(prefers-reduced-motion: reduce)')||null;}catch{}
const reduce=()=>motionMedia?.matches===true;
const defaultZoom=zoom.value||"portrait",defaultLight=light?.value||"10:30";
let r=null,canvas=null,raf=0,observer=null,dirty=true,last=null,lastRendered=null,walking=false,walkStart=0,drag=null;
let shownAngle=0,targetAngle=0,shownZoom=100,targetZoom=100,quality="high",precision=null,zoomReadout=null,qualityControl=null;
const selectedActor=()=>actors[Number(select.value)]||actors[0];
function request(){if(r&&dialog.open&&!d.hidden&&!raf)raf=requestAnimationFrame(frame);}
function repaint(){dirty=true;request();}
function changed(){role.textContent=selectedActor()?.role||"Postać fikcyjna";repaint();}
function updateZoomReadout(){if(precision)precision.value=String(targetZoom);if(zoomReadout)zoomReadout.textContent=targetZoom+"%";}
function adjustZoom(next,instant=false){targetZoom=clamp(Math.round(next),80,145);if(instant||reduce())shownZoom=targetZoom;updateZoomReadout();repaint();}
function setAngle(next,instant=false){
 targetAngle=wrap(Number(next)||0);
 angle.value=String(targetAngle);
 if(instant||reduce())shownAngle=targetAngle;
 repaint();
}
function directAngle(){targetAngle=shownAngle=wrap(Number(angle.value)||0);repaint();}
function setWalk(on){
 walking=!!on;if(walking)walkStart=performance.now();
 if(walk){walk.setAttribute("aria-pressed",String(walking));walk.textContent=walking?"Zatrzymaj chód":"Pokaż chód";}
 r?.setReducedMotion?.(!walking);repaint();
}
function setQuality(q){quality=["eco","balanced","high"].includes(q)?q:"high";if(qualityControl)qualityControl.value=quality;r?.setQuality?.(quality);repaint();}
function frame(now){
 raf=0;if(!r||!dialog.open||d.hidden)return;
 const dt=last===null?16:clamp(now-last,0,50);last=now;
 const difference=wrap(targetAngle-shownAngle),zoomDifference=targetZoom-shownZoom;
 const moving=Math.abs(difference)>.05||Math.abs(zoomDifference)>.05;
 if(moving){const gain=reduce()?1:1-Math.exp(-dt/42);shownAngle+=difference*gain;shownZoom+=zoomDifference*gain;}
 if(Math.abs(wrap(targetAngle-shownAngle))<=.05)shownAngle=targetAngle;
 if(Math.abs(targetZoom-shownZoom)<=.05)shownZoom=targetZoom;
 if(dirty||moving||(walking&&(lastRendered===null||now-lastRendered>=32))){
  const p=selectedActor(),portrait=zoom.value==="portrait",profile=window.SchoolCharacterProfiles?.get(p);
  const h=profile?.height||1.72,extra=Math.max(0,(profile?.build||1)-1.18),distance=portrait?.68+extra*1.35:Math.max(1.98,h*1.25)+extra*.8;
  // Wider backgrounds on small/narrow stages without changing portrait scale
  // on standard desktop. The zoom control may intentionally crop the model.
  const aspect=stage.clientWidth/stage.clientHeight,fit=Number.isFinite(aspect)&&aspect>0?Math.max(1,.70/aspect):1;
  const camera={x:0,y:portrait?h*.90:h*.52,z:-distance*fit*(100/shownZoom),yaw:0,pitch:0,floor:0};
  try{
   r.render(camera,[{...p,yaw:Math.PI+shownAngle*Math.PI/180,walkPhase:walking?Math.max(0,now-walkStart)*.006:0,walkBlend:walking?.88:0}],now/1000);
   lastRendered=now;dirty=false;
  }catch(e){error.hidden=false;error.textContent="Nie udało się wyświetlić modelu w galerii.";stop();return;}
 }
 if(walking||Math.abs(wrap(targetAngle-shownAngle))>.05||Math.abs(targetZoom-shownZoom)>.05)request();
}
function releaseDrag(){
 const id=drag?.id;drag=null;
 if(id!==undefined){try{if(stage.hasPointerCapture?.(id))stage.releasePointerCapture(id);}catch{}}
}
function stop(){
 if(raf)cancelAnimationFrame(raf);raf=0;last=lastRendered=null;
 releaseDrag();observer?.disconnect();observer=null;const old=r;r=null;
 try{old?.dispose?.();}catch{}canvas?.remove();canvas=null;walking=false;
 if(walk){walk.setAttribute("aria-pressed","false");walk.textContent="Pokaż chód";}
}
function open(){
 if(dialog.open)return;
 error.hidden=true;dialog.showModal();changed();
 canvas=d.createElement("canvas");canvas.setAttribute("aria-label","Podgląd trójwymiarowej postaci");stage.replaceChildren(canvas);
 const preview={boxes:[{x:0,y:-.09,z:0,w:8,h:.18,d:8,color:"#d7d9d4",kind:"floor"},{x:0,y:2.6,z:2.6,w:8,h:5.2,d:.12,color:"#b9c9c3",kind:"wall"}],npcs:actors,rooms:[],signs:[],floorZones:[]};
 try{
  r=SchoolRenderer.create(canvas,preview);r.setQuality?.(quality);r.setDaylight?.(light?.value||defaultLight);r.setReducedMotion?.(true);r.resize();
  // A restored graphics context needs one redraw even when the studio is idle.
  canvas.addEventListener("webglcontextrestored",repaint);
  directAngle();shownZoom=targetZoom;dirty=true;
  observer=typeof ResizeObserver==="function"?new ResizeObserver(()=>{r?.resize();repaint();}):null;
  observer?.observe(stage);request();
 }catch(e){stop();error.hidden=false;error.textContent="Podgląd 3D jest niedostępny w tej przeglądarce. Możesz nadal korzystać z gry.";}
}
function resetView(){
 setWalk(false);setAngle(0,true);zoom.value=defaultZoom;adjustZoom(100,true);
 if(light){light.value=defaultLight;r?.setDaylight?.(defaultLight);}
 repaint();
}
// Extra controls are created here so the offline build and existing gallery share
// one implementation. The studio never stores or transmits actor information.
const controls=zoom.parentElement?.parentElement;
if(controls){
 const distanceLabel=d.createElement("label");distanceLabel.textContent="Przybliżenie";
 precision=d.createElement("input");precision.type="range";precision.min="80";precision.max="145";precision.step="5";precision.value="100";
 precision.setAttribute("aria-label","Przybliżenie kamery w procentach");
 zoomReadout=d.createElement("output");zoomReadout.textContent="100%";zoomReadout.setAttribute("aria-hidden","true");distanceLabel.appendChild(precision);distanceLabel.appendChild(zoomReadout);controls.appendChild(distanceLabel);
 precision.addEventListener("input",()=>adjustZoom(Number(precision.value)));
 const qualityLabel=d.createElement("label");qualityLabel.textContent="Jakość podglądu";qualityControl=d.createElement("select");
 for(const [value,title] of [["high","Wysoka"],["balanced","Zrównoważona"],["eco","Oszczędna"]]){const opt=d.createElement("option");opt.value=value;opt.textContent=title;qualityControl.appendChild(opt);}
 qualityControl.value=quality;qualityControl.addEventListener("change",()=>setQuality(qualityControl.value));qualityLabel.appendChild(qualityControl);controls.appendChild(qualityLabel);
 const reset=d.createElement("button");reset.type="button";reset.className="secondary";reset.textContent="Przywróć ustawienia kamery";reset.addEventListener("click",resetView);controls.appendChild(reset);
 const help=d.createElement("p");help.className="gallery-note";help.textContent="Przeciągnij postać, aby ją obrócić. Użyj suwaka przybliżenia, albo kółka myszy na podglądzie. Po przejściu klawiszem Tab do podglądu: strzałki w lewo i prawo obracają, +/- zmieniają przybliżenie, a Home przywraca kamerę.";controls.appendChild(help);
}
stage.tabIndex=0;stage.setAttribute("aria-label","Sterowanie widokiem modelu. Strzałki: obrót; plus i minus: przybliżenie; Home: reset.");
trigger.addEventListener("click",open);
$("gallery-close").addEventListener("click",()=>dialog.close());
dialog.addEventListener("close",()=>{stop();trigger.focus({preventScroll:true});});
select.addEventListener("change",changed);angle.addEventListener("input",directAngle);zoom.addEventListener("change",()=>adjustZoom(100,true));
light?.addEventListener("change",()=>{r?.setDaylight?.(light.value);repaint();});
walk?.addEventListener("click",()=>setWalk(!walking));
stage.addEventListener("pointerdown",e=>{if(!dialog.open||drag||e.button!==undefined&&e.button!==0)return;drag={id:e.pointerId,x:e.clientX,angle:targetAngle};try{stage.setPointerCapture?.(e.pointerId);}catch{}});
stage.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;setAngle(Math.round(wrap(drag.angle+(e.clientX-drag.x)*.8)/5)*5);});
const finishDrag=e=>{if(drag?.id===e.pointerId)releaseDrag();};
stage.addEventListener("pointerup",finishDrag);stage.addEventListener("pointercancel",finishDrag);stage.addEventListener("lostpointercapture",finishDrag);
stage.addEventListener("wheel",e=>{if(!r||!dialog.open||e.ctrlKey||!e.deltaY)return;e.preventDefault?.();adjustZoom(targetZoom-Math.sign(e.deltaY)*5);},{passive:false});
stage.addEventListener("keydown",e=>{
 if(!r||!dialog.open)return;
 if(e.key==="ArrowLeft")setAngle(targetAngle-15);
 else if(e.key==="ArrowRight")setAngle(targetAngle+15);
 else if(e.key==="+"||e.key==="="||e.key==="Add")adjustZoom(targetZoom+5);
 else if(e.key==="-"||e.key==="Subtract")adjustZoom(targetZoom-5);
 else if(e.key==="Home")resetView();else return;
 e.preventDefault?.();
});
$("gallery-reset").addEventListener("click",()=>setAngle(0,true));
d.addEventListener?.("visibilitychange",()=>{
 if(d.hidden){if(raf)cancelAnimationFrame(raf);raf=0;last=null;releaseDrag();}
 else if(r&&dialog.open){if(walking)walkStart=performance.now();r.resize();repaint();}
});
window.addEventListener("resize",()=>{if(r&&dialog.open&&!observer){r.resize();repaint();}});
window.addEventListener("pagehide",()=>{stop();if(dialog.open)dialog.close();});
})();
