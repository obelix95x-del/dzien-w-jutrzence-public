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
const snackOptions=[["chips","Chipsy"],["fries","Frytki"],["burger","Burger"]];
let r=null,canvas=null,raf=0,observer=null,dirty=true,last=null,lastRendered=null,walking=false,walkStart=0,drag=null;
let snacking=false,snackKind="chips",snackStart=0,snackElapsed=0,snackSelect=null,snackButton=null,snackStatus=null;
let cashPreview=false,cashStart=0,cashElapsed=0,cashAction=null,cashButton=null,cashStatus=null,cashPreviousView=null;
const animating=()=>!reduce()&&(walking||snacking||cashPreview);
let shownAngle=0,targetAngle=0,shownZoom=100,targetZoom=100,quality="high",precision=null,zoomReadout=null,qualityControl=null;
const selectedActor=()=>actors[Number(select.value)]||actors[0];
function request(){if(r&&dialog.open&&!d.hidden&&!raf)raf=requestAnimationFrame(frame);}
function repaint(){dirty=true;request();}
function changed(){
 clearCash();role.textContent=selectedActor()?.role||"Postać fikcyjna";syncAnimations();repaint();
}
function updateZoomReadout(){if(precision)precision.value=String(targetZoom);if(zoomReadout)zoomReadout.textContent=targetZoom+"%";}
function adjustZoom(next,instant=false){targetZoom=clamp(Math.round(next),80,145);if(instant||reduce())shownZoom=targetZoom;updateZoomReadout();repaint();}
function setAngle(next,instant=false){
 targetAngle=wrap(Number(next)||0);
 angle.value=String(targetAngle);
 if(instant||reduce())shownAngle=targetAngle;
 repaint();
}
function directAngle(){targetAngle=shownAngle=wrap(Number(angle.value)||0);repaint();}
function syncAnimations(){
 if(walk){walk.setAttribute("aria-pressed",String(walking));walk.textContent=walking?"Zatrzymaj chód":"Pokaż chód";}
 if(snackButton){snackButton.setAttribute("aria-pressed",String(snacking));snackButton.textContent=snacking?"Zakończ podgląd przekąski":"Pokaż przekąskę";}
 if(snackStatus)snackStatus.textContent=snacking?(reduce()?"Statyczny podgląd rekwizytu — ograniczony ruch.":"Podgląd animacji przekąski."):"Opcjonalny podgląd dostępny dla każdej fikcyjnej postaci.";
 const cashAvailable=selectedActor()?.fictionalCash===true;
 if(cashAction)cashAction.hidden=!cashAvailable;
 if(cashButton){cashButton.disabled=!cashAvailable;cashButton.setAttribute("aria-pressed",String(cashPreview));cashButton.textContent=cashPreview?"Zakończ podgląd banknotów":"Pokaż fikcyjne banknoty";}
 if(cashStatus){cashStatus.hidden=!cashAvailable;cashStatus.textContent=cashPreview?(reduce()?"Animacja banknotów wstrzymana — ograniczony ruch.":"Podgląd animacji: stylizowane banknoty z gry."):"Opcjonalne rekwizyty fikcyjnego awatara. Nie są prawdziwymi pieniędzmi.";}
 r?.setReducedMotion?.(!animating());
}
function restartSnack(){snackStart=performance.now();snackElapsed=0;}
function restartCash(){cashStart=performance.now();cashElapsed=0;}
function clearCash(){
 const view=cashPreviousView;cashPreview=false;cashPreviousView=null;cashStart=cashElapsed=0;
 if(view){zoom.value=view.shot;adjustZoom(view.zoom,true);}
}
function setCash(on){
 if(on&&selectedActor()?.fictionalCash===true){
  if(!cashPreview)cashPreviousView={shot:zoom.value,zoom:targetZoom};
  walking=snacking=false;cashPreview=true;restartCash();
  zoom.value="full";adjustZoom(100,true);
 }else clearCash();
 syncAnimations();repaint();
}
function setWalk(on){
 walking=!!on;if(walking){clearCash();walkStart=performance.now();snacking=false;}
 syncAnimations();repaint();
}
function setSnack(on){
 snacking=!!on;
 if(snacking){
  clearCash();walking=false;restartSnack();
  // Start with an upper-body shot so the held item and motion are visible.
  if(zoom.value==="portrait"){zoom.value="snack";adjustZoom(100,true);}
 }
 syncAnimations();repaint();
}
function resetAnimations(){
 clearCash();walking=false;snacking=false;snackKind="chips";snackElapsed=snackStart=0;
 if(snackSelect)snackSelect.value=snackKind;
 syncAnimations();
}
function motionChanged(){
 if(walking)walkStart=performance.now();
 if(snacking)restartSnack();
 if(cashPreview)restartCash();
 syncAnimations();repaint();
}
motionMedia?.addEventListener?.("change",motionChanged);
function setQuality(q){quality=["eco","balanced","high"].includes(q)?q:"high";if(qualityControl)qualityControl.value=quality;r?.setQuality?.(quality);repaint();}
function frame(now){
 raf=0;if(!r||!dialog.open||d.hidden)return;
 const dt=last===null?16:clamp(now-last,0,50);last=now;
 const difference=wrap(targetAngle-shownAngle),zoomDifference=targetZoom-shownZoom;
 const moving=Math.abs(difference)>.05||Math.abs(zoomDifference)>.05;
 if(moving){const gain=reduce()?1:1-Math.exp(-dt/42);shownAngle+=difference*gain;shownZoom+=zoomDifference*gain;}
 if(Math.abs(wrap(targetAngle-shownAngle))<=.05)shownAngle=targetAngle;
 if(Math.abs(targetZoom-shownZoom)<=.05)shownZoom=targetZoom;
 if(dirty||moving||(animating()&&(lastRendered===null||now-lastRendered>=32))){
  const p=selectedActor(),portrait=zoom.value==="portrait",upperBody=zoom.value==="snack",profile=window.SchoolCharacterProfiles?.get(p);
  const h=profile?.height||1.72,extra=Math.max(0,(profile?.build||1)-1.18),distance=portrait?.68+extra*1.35:upperBody?Math.max(1.18,h*.76)+extra*.95:Math.max(1.98,h*1.25)+extra*.8;
  // Wider backgrounds on small/narrow stages without changing portrait scale
  // on standard desktop. The zoom control may intentionally crop the model.
  const aspect=stage.clientWidth/stage.clientHeight,fit=Number.isFinite(aspect)&&aspect>0?Math.max(1,.70/aspect):1;
  const camera={x:0,y:portrait?h*.90:upperBody?h*.75:h*.52,z:-distance*fit*(100/shownZoom),yaw:0,pitch:0,floor:0};
  try{
   const walkMotion=walking&&!reduce(),snackTime=snacking&&!reduce()?Math.max(0,now-snackStart)/1000:0;
   const cashOn=cashPreview&&p.fictionalCash===true,cashTime=cashOn&&!reduce()?Math.max(0,now-cashStart)/1000:0;
   r.render(camera,[{...p,yaw:Math.PI+shownAngle*Math.PI/180,walkPhase:walkMotion?Math.max(0,now-walkStart)*.006:0,walkBlend:walkMotion?.88:0,snackDemo:snacking,snackKind:snacking?snackKind:null,snackTime,fictionalCash:cashOn,cashDemo:cashOn,cashTime}],now/1000);
   lastRendered=now;dirty=false;
  }catch(e){error.hidden=false;error.textContent="Nie udało się wyświetlić modelu w galerii.";stop();return;}
 }
 if(animating()||Math.abs(wrap(targetAngle-shownAngle))>.05||Math.abs(targetZoom-shownZoom)>.05)request();
}
function releaseDrag(){
 const id=drag?.id;drag=null;
 if(id!==undefined){try{if(stage.hasPointerCapture?.(id))stage.releasePointerCapture(id);}catch{}}
}
function stop(){
 if(raf)cancelAnimationFrame(raf);raf=0;last=lastRendered=null;
 releaseDrag();observer?.disconnect();observer=null;const old=r;r=null;
 try{old?.dispose?.();}catch{}canvas?.remove();canvas=null;
 resetAnimations();if(zoom.value==="snack")zoom.value=defaultZoom;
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
 resetAnimations();setAngle(0,true);zoom.value=defaultZoom;adjustZoom(100,true);
 if(light){light.value=defaultLight;r?.setDaylight?.(defaultLight);}
 repaint();
}
// Extra controls are created here so the offline build and existing gallery share
// one implementation. The studio never stores or transmits actor information.
const controls=zoom.parentElement?.parentElement;
if(controls){
 const shot=d.createElement("option");shot.value="snack";shot.textContent="Twarz i dłonie";zoom.appendChild(shot);
 const snackLabel=d.createElement("label");snackLabel.textContent="Przekąska";
 snackSelect=d.createElement("select");snackSelect.id="gallery-snack-kind";
 for(const [value,title] of snackOptions){const opt=d.createElement("option");opt.value=value;opt.textContent=title;snackSelect.appendChild(opt);}
 snackSelect.value=snackKind;snackLabel.appendChild(snackSelect);
 const snackActions=d.createElement("div");snackActions.className="gallery-actions";
 snackButton=d.createElement("button");snackButton.id="gallery-snack";snackButton.type="button";snackButton.className="secondary";
 snackStatus=d.createElement("p");snackStatus.id="gallery-snack-status";snackStatus.className="gallery-note";snackStatus.setAttribute("role","status");
 snackButton.setAttribute("aria-describedby",snackStatus.id);snackActions.appendChild(snackButton);
 // Keep the new controls next to the avatar choice and above the other camera
 // settings, including on narrow screens.
 const marker=angle.parentElement;
 for(const item of [snackLabel,snackActions,snackStatus]){
  if(marker&&controls.insertBefore)controls.insertBefore(item,marker);else controls.appendChild(item);
 }
 snackSelect.addEventListener("change",()=>{
  snackKind=snackOptions.some(([value])=>value===snackSelect.value)?snackSelect.value:"chips";snackSelect.value=snackKind;
  if(snacking)restartSnack();repaint();
 });
 snackButton.addEventListener("click",()=>setSnack(!snacking));
 // Extra prop preview is deliberately opt-in and available only for
 // an explicitly tagged, fictional avatar; the ordinary view has no cash.
 cashAction=d.createElement("div");cashAction.className="gallery-actions";cashAction.hidden=true;
 cashButton=d.createElement("button");cashButton.id="gallery-cash";cashButton.type="button";cashButton.className="secondary";
 cashStatus=d.createElement("p");cashStatus.id="gallery-cash-status";cashStatus.className="gallery-note";cashStatus.setAttribute("role","status");cashStatus.hidden=true;
 cashButton.setAttribute("aria-describedby",cashStatus.id);cashAction.appendChild(cashButton);
 for(const item of [cashAction,cashStatus]){
  if(marker&&controls.insertBefore)controls.insertBefore(item,marker);else controls.appendChild(item);
 }
 cashButton.addEventListener("click",()=>setCash(!cashPreview));
 syncAnimations();
 const distanceLabel=d.createElement("label");distanceLabel.textContent="Przybliżenie";
 precision=d.createElement("input");precision.id="gallery-precision";precision.type="range";precision.min="80";precision.max="145";precision.step="5";precision.value="100";
 precision.setAttribute("aria-label","Przybliżenie kamery w procentach");
 zoomReadout=d.createElement("output");zoomReadout.textContent="100%";zoomReadout.setAttribute("aria-hidden","true");distanceLabel.appendChild(precision);distanceLabel.appendChild(zoomReadout);controls.appendChild(distanceLabel);
 precision.addEventListener("input",()=>adjustZoom(Number(precision.value)));
 const qualityLabel=d.createElement("label");qualityLabel.textContent="Jakość podglądu";qualityControl=d.createElement("select");qualityControl.id="gallery-quality";
 for(const [value,title] of [["high","Wysoka"],["balanced","Zrównoważona"],["eco","Oszczędna"]]){const opt=d.createElement("option");opt.value=value;opt.textContent=title;qualityControl.appendChild(opt);}
 qualityControl.value=quality;qualityControl.addEventListener("change",()=>setQuality(qualityControl.value));qualityLabel.appendChild(qualityControl);controls.appendChild(qualityLabel);
 const reset=d.createElement("button");reset.id="gallery-reset-view";reset.type="button";reset.className="secondary";reset.textContent="Przywróć ustawienia kamery";reset.addEventListener("click",resetView);controls.appendChild(reset);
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
 if(d.hidden){if(raf)cancelAnimationFrame(raf);raf=0;last=null;releaseDrag();if(snacking&&!reduce())snackElapsed=Math.max(0,performance.now()-snackStart);if(cashPreview&&!reduce())cashElapsed=Math.max(0,performance.now()-cashStart);}
 else if(r&&dialog.open){if(walking)walkStart=performance.now();if(snacking)snackStart=performance.now()-snackElapsed;if(cashPreview)cashStart=performance.now()-cashElapsed;r.resize();repaint();}
});
window.addEventListener("resize",()=>{if(r&&dialog.open&&!observer){r.resize();repaint();}});
window.addEventListener("pagehide",()=>{stop();if(dialog.open)dialog.close();});
})();
