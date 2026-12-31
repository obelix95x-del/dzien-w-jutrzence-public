/* Fictional NPC studio: same mesh renderer as the main game, independent of game saves. */
(function(){
"use strict";
// One pure camera contract for the live gallery and frame-envelope tests.
// Only the two intentionally fuller body profiles need extra distance; all
// ordinary builds retain exactly the existing portrait/full-body camera.
function cameraForProfile(profile,shot,zoomPercent=100,aspect=1){
 const portrait=shot==="portrait",h=Number.isFinite(profile?.height)&&profile.height>0?profile.height:1.72;
 const build=Number.isFinite(profile?.build)?Math.min(profile.special==="snacks"?1.62:1.38,Math.max(.84,profile.build)):1,extra=Math.max(0,build-1.18);
 const upper=shot==="snack",distance=portrait?.68+extra*.45:upper?Math.max(1.18,h*.76)+extra*.95:Math.max(1.98,h*1.25)+extra*.8;
 const fit=Number.isFinite(aspect)&&aspect>0?Math.max(1,.70/aspect):1;
 const factor=Number.isFinite(zoomPercent)?100/Math.max(80,Math.min(145,zoomPercent)):1;
 // The wider native snack rig needs a slightly higher portrait crop so
 // the wrists and shoulders do not intersect the frame's side edges.
 const shoulderRise=profile?.special==="snacks"?Math.max(0,build-1.38)/.24*.04:0;
 return {x:0,y:portrait?h*.90+shoulderRise:upper?h*.75:h*.52,z:-distance*fit*factor,yaw:0,pitch:0,floor:0};
}
window.SchoolGalleryCamera=Object.freeze({forProfile:cameraForProfile});
if(typeof document==="undefined")return;
const d=document, $=id=>d.getElementById(id);
const trigger=$("character-gallery-btn"),dialog=$("character-gallery");
if(!trigger||!dialog||!window.SchoolRenderer||!window.SchoolWorld)return;
const select=$("gallery-person"),angle=$("gallery-angle"),angleValue=$("gallery-angle-value"),zoom=$("gallery-zoom"),stage=$("gallery-stage"),role=$("gallery-role"),error=$("gallery-error"),light=$("gallery-light"),walk=$("gallery-walk");
const actors=window.SchoolWorld.npcs.map(p=>({...p,x:0,z:0,y:0,yaw:Math.PI,waypoints:[],floor:0,galleryPreview:true}));
if(!actors.length)return;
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
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v)),wrap=a=>((a+180)%360+360)%360-180;
let motionMedia=null;try{motionMedia=window.matchMedia?.('(prefers-reduced-motion: reduce)')||null;}catch{}
const reduce=()=>motionMedia?.matches===true;
const defaultZoom=zoom.value||"portrait",defaultLight=light?.value||"10:30";
const snackOptions=[["chips","Chipsy"],["fries","Frytki"],["burger","Burger"]];
let r=null,canvas=null,raf=0,pending=false,observer=null,dirty=true,unavailable=false;
let lastDraw=null,walking=false,walkStart=0,drag=null,clockOffset=0,clockPausedAt=null;
let snacking=false,snackKind="chips",snackStart=0,snackSelect=null,nativeSnackOption=null,snackButton=null,snackStatus=null;
let cashPreview=false,cashStart=0,cashAction=null,cashMode=null,cashModeLabel=null,cashButton=null,cashStatus=null,cashPreviousView=null;
const animating=()=>!reduce()&&(walking||snacking||cashPreview);
let shownAngle=0,targetAngle=0,shownZoom=100,targetZoom=100,quality="high",precision=null,zoomReadout=null,qualityControl=null;
const selectedActor=()=>actors[Number(select.value)]||actors[0];
// Keep studio animation time monotonic on the visible page only. A hidden
// page or missing context must not jump the explicitly requested walk phase.
function reconcileClock(now=performance.now()){
 if(d.hidden||unavailable){if(clockPausedAt===null)clockPausedAt=now;}
 else if(clockPausedAt!==null){clockOffset+=Math.max(0,now-clockPausedAt);clockPausedAt=null;}
}
function studioTime(now){
 const time=now-clockOffset-(clockPausedAt===null?0:Math.max(0,now-clockPausedAt));
 // RAF shares a frame timestamp, which can precede a restore event's
 // performance.now(). Never rewind an already accepted animation frame.
 return lastDraw===null?time:Math.max(lastDraw,time);
}
function updateAngle(){const value=Number(angle.value);if(!Number.isFinite(value))return;
 if(angleValue)angleValue.textContent=value+"°";angle.setAttribute("aria-valuetext",value+" stopni");}
function abortDrag(){const id=drag?.id;drag=null;if(id!==undefined&&stage.hasPointerCapture?.(id))try{stage.releasePointerCapture(id);}catch{}}

function schedule(){
 if(r&&dialog.open&&!pending&&!d.hidden&&!unavailable){
  pending=true;raf=requestAnimationFrame(frame);
 }
}
function invalidate(){dirty=true;schedule();}
function changed(){
 clearCash();
 // Keep the team character's three-prop animation opt-in in the studio.
 // The three generic snacks remain available to every fictional actor.
 if(snackSelect){
  const hasSet=window.SchoolCharacterProfiles?.get(selectedActor())?.special==="snacks";
  if(hasSet&&!nativeSnackOption){
   nativeSnackOption=d.createElement("option");nativeSnackOption.value="set";nativeSnackOption.textContent="Zestaw przekąsek";snackSelect.appendChild(nativeSnackOption);
  }else if(!hasSet&&nativeSnackOption){
   nativeSnackOption.remove();nativeSnackOption=null;
   if(snackKind==="set"){snackKind="chips";snackSelect.value=snackKind;restartSnack();}
  }
 }
 role.textContent=selectedActor()?.role||"Postać fikcyjna";syncAnimations();invalidate();
}
function updateZoomReadout(){
 if(precision){precision.value=String(targetZoom);precision.setAttribute("aria-valuetext",targetZoom+"%");}
 if(zoomReadout)zoomReadout.textContent=targetZoom+"%";
}
function adjustZoom(next,instant=false){targetZoom=clamp(Math.round(next),80,145);if(instant||reduce())shownZoom=targetZoom;updateZoomReadout();invalidate();}
function setAngle(next,instant=false){
 targetAngle=wrap(Number(next)||0);
 angle.value=String(targetAngle);updateAngle();
 if(instant||reduce())shownAngle=targetAngle;
 invalidate();
}
function directAngle(){targetAngle=shownAngle=wrap(Number(angle.value)||0);updateAngle();invalidate();}
function syncAnimations(){
 if(walk){walk.setAttribute("aria-pressed",String(walking));walk.textContent=walking?"Zatrzymaj chód":"Pokaż chód";}
 if(snackButton){snackButton.setAttribute("aria-pressed",String(snacking));snackButton.textContent=snacking?"Zakończ podgląd przekąski":"Pokaż przekąskę";}
 if(snackStatus)snackStatus.textContent=snacking?(reduce()?"Statyczny podgląd rekwizytu — ograniczony ruch.":"Podgląd animacji przekąski."):"Opcjonalny podgląd dostępny dla każdej fikcyjnej postaci.";
 const cashAvailable=selectedActor()?.fictionalCash===true;
 if(cashAction)cashAction.hidden=!cashAvailable;
 if(cashModeLabel)cashModeLabel.hidden=!cashAvailable;
 if(cashMode)cashMode.disabled=!cashAvailable;
 if(cashButton){cashButton.disabled=!cashAvailable;cashButton.setAttribute("aria-pressed",String(cashPreview));cashButton.textContent=cashPreview?"Zakończ podgląd banknotów":"Pokaż fikcyjne banknoty";}
 if(cashStatus){cashStatus.hidden=!cashAvailable;cashStatus.textContent=cashPreview?(reduce()?"Animacja banknotów wstrzymana — ograniczony ruch.":"Podgląd animacji: stylizowane banknoty z gry."):"Opcjonalne rekwizyty fikcyjnego awatara. Nie są prawdziwymi pieniędzmi.";}
 r?.setReducedMotion?.(!animating());
}
function restartSnack(){snackStart=studioTime(performance.now());}
function restartCash(){cashStart=studioTime(performance.now());}
function clearCash(){
 const view=cashPreviousView;cashPreview=false;cashPreviousView=null;cashStart=0;
 if(view){zoom.value=view.shot;adjustZoom(view.zoom,true);}
}
function setCash(on){
 if(on&&selectedActor()?.fictionalCash===true){
  if(!cashPreview)cashPreviousView={shot:zoom.value,zoom:targetZoom};
  walking=snacking=false;cashPreview=true;restartCash();
  zoom.value="full";adjustZoom(100,true);
 }else clearCash();
 syncAnimations();invalidate();
}
function setWalk(on){
 walking=!!on;if(walking){clearCash();walkStart=studioTime(performance.now());snacking=false;}
 syncAnimations();invalidate();
}
function setSnack(on){
 snacking=!!on;
 if(snacking){
  clearCash();walking=false;restartSnack();
  // Start with an upper-body shot so the held item and motion are visible.
  if(zoom.value==="portrait"){zoom.value="snack";adjustZoom(100,true);}
 }
 syncAnimations();invalidate();
}
function resetAnimations(){
 if(cashMode)cashMode.value="air";
 clearCash();walking=false;snacking=false;snackKind="chips";snackStart=0;
 if(snackSelect)snackSelect.value=snackKind;
 syncAnimations();
}
function motionChanged(){
 if(walking)walkStart=studioTime(performance.now());
 if(snacking)restartSnack();
 if(cashPreview)restartCash();
 syncAnimations();invalidate();
}
motionMedia?.addEventListener?.("change",motionChanged);
function setQuality(q){quality=["eco","balanced","high"].includes(q)?q:"high";if(qualityControl)qualityControl.value=quality;r?.setQuality?.(quality);invalidate();}
// Commit interpolated camera changes only when the renderer accepts a frame.
// A deferred static draw is retried once per RAF; unavailable contexts sleep.
function frame(now){
 pending=false;raf=0;
 if(!r||!dialog.open||d.hidden||unavailable)return;
 // A newly requested pose may start between the RAF timestamp and this
 // callback. Publish the action epoch rather than a pre-action time with
 // phase zero: both clocks then advance together through the next restore.
 const epoch=walking?walkStart:snacking?snackStart:cashPreview?cashStart:-Infinity;
 const time=Math.max(studioTime(now),epoch),dt=lastDraw===null?16:clamp(time-lastDraw,0,50);
 const ad=wrap(targetAngle-shownAngle),zd=targetZoom-shownZoom;
 const moving=ad!==0||zd!==0;
 if(dirty||moving||(animating()&&(lastDraw===null||time-lastDraw>=50))){
  const gain=reduce()?1:1-Math.exp(-dt/42);
  const a=Math.abs(ad*(1-gain))<=.05?targetAngle:wrap(shownAngle+ad*gain);
  const z=Math.abs(zd*(1-gain))<=.05?targetZoom:shownZoom+zd*gain;
  const p=selectedActor(),camera=cameraForProfile(window.SchoolCharacterProfiles?.get(p),zoom.value,z,stage.clientWidth/stage.clientHeight);
  const walkOn=walking&&!reduce(),cashOn=cashPreview&&p.fictionalCash===true;
  const elapsed=(on,start)=>on&&!reduce()?Math.max(0,time-start)/1000:0;
  const pose=[{...p,yaw:Math.PI+a*Math.PI/180,walkPhase:elapsed(walkOn,walkStart)*6,walkBlend:walkOn?.88:0,
   nativeSnackDemo:snacking&&snackKind==="set",snackDemo:snacking&&snackKind!=="set",snackKind:snacking&&snackKind!=="set"?snackKind:null,snackTime:elapsed(snacking,snackStart),
   fictionalCash:cashOn,cashDemo:cashOn,cashTrailDemo:cashOn&&cashMode?.value==="floor",cashTime:elapsed(cashOn,cashStart)}];
  try{
   const outcome=typeof r.renderFrame==="function"?r.renderFrame(camera,pose,time/1000):(r.render(camera,pose,time/1000),"drawn");
   if(outcome==="drawn"){lastDraw=time;shownAngle=a;shownZoom=z;dirty=false;error.hidden=true;}
   else if(outcome==="deferred"){dirty=true;schedule();return;}
   else{blocked(now);return;}
  }catch{stop();error.hidden=false;error.textContent="Nie udało się wyświetlić modelu w galerii.";return;}
 }
 if(animating()||wrap(targetAngle-shownAngle)!==0||targetZoom!==shownZoom)schedule();
}
function cancelFrame(){if(pending)cancelAnimationFrame(raf);raf=0;pending=false;}
function blocked(now=performance.now()){
 unavailable=true;dirty=true;reconcileClock(now);abortDrag();cancelFrame();
 error.hidden=false;error.textContent="Podgląd 3D chwilowo niedostępny. Możesz zmienić ustawienia lub zamknąć galerię.";
}
function stop(){
 cancelFrame();observer?.disconnect();observer=null;abortDrag();const old=r;r=null;
 try{old?.dispose?.();}catch{}finally{canvas?.remove();canvas=null;}
 lastDraw=null;unavailable=false;clockOffset=0;clockPausedAt=null;
 resetAnimations();if(zoom.value==="snack")zoom.value=defaultZoom;
}
function open(){if(!dialog.open){dialog.showModal();mount();}}
function mount(){
 error.hidden=true;clockOffset=0;clockPausedAt=null;lastDraw=null;reconcileClock();
 directAngle();shownZoom=targetZoom;changed();
 const surface=d.createElement("canvas");canvas=surface;surface.setAttribute("aria-label","Podgląd trójwymiarowej postaci");stage.appendChild(surface);
 try{
  r=SchoolRenderer.create(surface,preview);
  surface.addEventListener("webglcontextlost",()=>{if(canvas===surface)blocked();});
  surface.addEventListener("webglcontextrestored",()=>{if(canvas!==surface)return;unavailable=false;reconcileClock();invalidate();});
  r.setQuality?.(quality);r.setDaylight?.(light?.value||defaultLight);syncAnimations();r.resize();
  observer=typeof ResizeObserver==="function"?new ResizeObserver(()=>{r?.resize();invalidate();}):null;
  observer?.observe(stage);invalidate();
 }catch{stop();error.hidden=false;error.textContent="Podgląd 3D jest niedostępny w tej przeglądarce. Możesz nadal korzystać z gry.";}
}
function resetView(){
 resetAnimations();setAngle(0,true);zoom.value=defaultZoom;adjustZoom(100,true);
 if(light){light.value=defaultLight;r?.setDaylight?.(defaultLight);}
 invalidate();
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
 const marker=angle.parentElement?.parentElement===controls?angle.parentElement:null;
 for(const item of [snackLabel,snackActions,snackStatus]){
  if(marker&&controls.insertBefore)controls.insertBefore(item,marker);else controls.appendChild(item);
 }
 snackSelect.addEventListener("change",()=>{
  snackKind=(snackOptions.some(([value])=>value===snackSelect.value)||(nativeSnackOption&&snackSelect.value==="set"))?snackSelect.value:"chips";snackSelect.value=snackKind;
  if(snacking)restartSnack();invalidate();
 });
 snackButton.addEventListener("click",()=>setSnack(!snacking));
 // Extra prop preview is deliberately opt-in and available only for
 // an explicitly tagged, fictional avatar; the ordinary view has no cash.
 cashModeLabel=d.createElement("label");cashModeLabel.textContent="Banknoty";cashModeLabel.hidden=true;
 cashMode=d.createElement("select");cashMode.id="gallery-cash-mode";
 for(const [key,text] of [["air","W powietrzu"],["floor","Opadanie na podłogę"]]){
  const option=d.createElement("option");option.value=key;option.textContent=text;cashMode.appendChild(option);
 }
 cashMode.value="air";cashModeLabel.appendChild(cashMode);
 cashMode.addEventListener("change",()=>{if(cashPreview)restartCash();invalidate();});
 cashAction=d.createElement("div");cashAction.className="gallery-actions";cashAction.hidden=true;
 cashButton=d.createElement("button");cashButton.id="gallery-cash";cashButton.type="button";cashButton.className="secondary";
 cashStatus=d.createElement("p");cashStatus.id="gallery-cash-status";cashStatus.className="gallery-note";cashStatus.setAttribute("role","status");cashStatus.hidden=true;
 cashButton.setAttribute("aria-describedby",cashStatus.id);cashAction.appendChild(cashButton);
 for(const item of [cashModeLabel,cashAction,cashStatus]){
  if(marker&&controls.insertBefore)controls.insertBefore(item,marker);else controls.appendChild(item);
 }
 cashButton.addEventListener("click",()=>setCash(!cashPreview));
 syncAnimations();
 const distanceLabel=d.createElement("label");distanceLabel.textContent="Przybliżenie";
 precision=d.createElement("input");precision.id="gallery-precision";precision.type="range";precision.min="80";precision.max="145";precision.step="5";precision.value="100";
 precision.setAttribute("aria-label","Przybliżenie kamery w procentach");
 zoomReadout=d.createElement("output");zoomReadout.textContent="100%";zoomReadout.setAttribute("aria-hidden","true");distanceLabel.appendChild(precision);distanceLabel.appendChild(zoomReadout);controls.appendChild(distanceLabel);updateZoomReadout();
 precision.addEventListener("input",()=>adjustZoom(Number(precision.value)));
 const qualityLabel=d.createElement("label");qualityLabel.textContent="Jakość podglądu";qualityControl=d.createElement("select");qualityControl.id="gallery-quality";
 for(const [value,title] of [["high","Wysoka"],["balanced","Zrównoważona"],["eco","Oszczędna"]]){const opt=d.createElement("option");opt.value=value;opt.textContent=title;qualityControl.appendChild(opt);}
 qualityControl.value=quality;qualityControl.addEventListener("change",()=>setQuality(qualityControl.value));qualityLabel.appendChild(qualityControl);controls.appendChild(qualityLabel);
 const reset=d.createElement("button");reset.id="gallery-reset-view";reset.type="button";reset.className="secondary";reset.textContent="Przywróć ustawienia kamery";reset.addEventListener("click",resetView);controls.appendChild(reset);
 const help=d.createElement("p");help.className="gallery-note";help.textContent="Przeciągnij postać, aby ją obrócić. Użyj suwaka przybliżenia, albo kółka myszy na podglądzie. Po przejściu klawiszem Tab do podglądu: strzałki w lewo i prawo obracają, +/- zmieniają przybliżenie, a Home przywraca kamerę.";controls.appendChild(help);
}
stage.tabIndex=0;stage.setAttribute("role","group");stage.setAttribute("aria-label","Sterowanie widokiem modelu. Strzałki: obrót; plus i minus: przybliżenie; Home: reset.");
trigger.addEventListener("click",open);
$("gallery-close").addEventListener("click",()=>dialog.close());
dialog.addEventListener("close",()=>{stop();trigger.focus({preventScroll:true});});
select.addEventListener("change",changed);angle.addEventListener("input",directAngle);zoom.addEventListener("change",()=>adjustZoom(100,true));
light?.addEventListener("change",()=>{r?.setDaylight?.(light.value);invalidate();});
walk?.addEventListener("click",()=>setWalk(!walking));
stage.addEventListener("pointerdown",e=>{
 if(!dialog.open||drag||e.isPrimary===false||(e.button!==undefined&&e.button!==0)||error.contains?.(e.target))return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY??0,angle:targetAngle,horizontal:e.pointerType!=="touch"};
 try{stage.setPointerCapture?.(e.pointerId);}catch{drag=null;}
});
stage.addEventListener("pointermove",e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=(e.clientY??0)-drag.y;if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
 // A vertical touch gesture scrolls the dialog; only a deliberate horizontal
 // gesture rotates the model. A second pointer never replaces the first.
 if(!drag.horizontal){if(Math.max(Math.abs(dx),Math.abs(dy))<6)return;
  if(Math.abs(dy)>Math.abs(dx)){abortDrag();return;}drag.horizontal=true;}
 setAngle(Math.round(wrap(drag.angle+dx*.8)/5)*5);
});
const finishDrag=e=>{if(drag?.id===e.pointerId)abortDrag();};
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
 if(!r)return;reconcileClock();
 // Resume at the latest chosen framing, not a half-finished drag from the previous visit.
 if(!d.hidden){shownAngle=targetAngle;shownZoom=targetZoom;r.resize();invalidate();return;}
 abortDrag();cancelFrame();
});
window.addEventListener("resize",()=>{if(r&&dialog.open&&!observer){r.resize();invalidate();}});
window.addEventListener("pagehide",e=>{stop();if(!e?.persisted&&dialog.open)dialog.close();});
window.addEventListener("pageshow",e=>{if(e.persisted&&dialog.open&&!r)mount();});
})();
