/* Owns screen state and browser focus independently of the simulated player. */
/** @param {{SchoolShell:SchoolShellAPI}} global */
(function(global){
"use strict";
/** @param {string} view @returns {view is UIScreen} */
function isView(view){return view==="home"||view==="play"||view==="menu"||view==="lesson";}
/** @param {string} view @param {string} action @returns {UIScreen} */
function transition(view, action){
 if(!isView(view))throw new Error("Unknown screen: "+view);
 switch(action){
  case "start":return view==="home"?"play":view;
  case "home":return "home";
  case "menu":case "lesson":return view==="home"?view:action;
  case "close":return view==="menu"||view==="lesson"?"play":view;
  default:return view;
 }
}
/** @param {{document:Document,window:UIShellWindow}} context @returns {UIScreenController} */
function createScreen({document,window}){
 /** @param {string} id */
 const $=id=>document.getElementById(id);
 /** @param {string} id */
 const required=id=>{const node=$(id);if(!node)throw new Error("Missing shell element: "+id);return node;};
 /** @type {UIScreen} */
 let view="home",epoch=0;
 /** @type {HTMLElement|null} */
 let opener=null;
 /** @returns {UIModal|null} */
 const modal=()=>view==="menu"||view==="lesson"?view:null;
 /** @param {string} action */
 function change(action){
  if((action==="menu"||action==="lesson")&&view==="play"){
   const active=document.activeElement;
   opener=active&&typeof (/** @type {HTMLElement} */ (active)).focus==="function"?
    /** @type {HTMLElement} */ (active):null;
  }
  view=transition(view,action);epoch++;
  if(view==="home")opener=null;
 }
 function sync(){
  const playing=view!=="home",dialog=modal();
  required("start-screen").hidden=playing;
  required("game").inert=!playing||!!dialog;
  const stage=$("game-stage");if(stage)stage.inert=!playing||!!dialog;
  required("hud").hidden=!playing;required("hud").inert=!!dialog;
  required("menu-modal").hidden=dialog!=="menu";required("lesson-modal").hidden=dialog!=="lesson";
  const touch=window.matchMedia("(pointer:coarse)").matches||window.navigator.maxTouchPoints>0;
  required("touch-pad").hidden=!(playing&&!dialog&&touch);
  if(view!=="play")required("interact-hint").hidden=true;
 }
 function dialogNode(){return required(modal()==="menu"?"menu-modal":"lesson-modal");}
 function focusDialog(){
  if(!modal())return;
  const expected=view,stamp=epoch,root=dialogNode(),body=root.querySelector(".paper-body");
  if(body)body.scrollTop=0;
  window.requestAnimationFrame(()=>{
   if(view===expected&&epoch===stamp&&!root.contains(document.activeElement))
    $(expected==="lesson"?"close-lesson":"close-menu")?.focus({preventScroll:true});
  });
 }
 /** @param {boolean} [restoreOpener] */
 function focusWorld(restoreOpener=false){
  const destination=restoreOpener&&opener?.isConnected&&opener.getClientRects().length?opener:required("game");
  destination.focus({preventScroll:true});opener=null;
 }
 /** @param {KeyboardEvent} event */
 function trapTab(event){
  if(!modal()||event.code!=="Tab")return;
  const root=dialogNode(),nodes=Array.from(/** @type {NodeListOf<HTMLElement>} */(
   root.querySelectorAll("button:not(:disabled),[href],input:not(:disabled),textarea:not(:disabled),select:not(:disabled),summary,[tabindex='0']")
  )).filter(x=>!x.hidden&&x.tabIndex>=0&&x.getClientRects().length);
  if(!nodes.length)return;
  const first=nodes[0],last=nodes[nodes.length-1],active=document.activeElement;
  if(!root.contains(active)||event.shiftKey&&active===first||!event.shiftKey&&active===last){
   event.preventDefault();(event.shiftKey?last:first).focus();
  }
 }
 return Object.freeze({change,sync,focusDialog,focusWorld,trapTab,
  get view(){return view;},get running(){return view!=="home";},get modal(){return modal();}});
}
/** @param {UIFramePort} port @returns {UIFramePump} */
function createFramePump({request,cancel,allowed,onFrame}){
 /** @type {number|null} */
 let id=null;
 let generation=0;
 function schedule(){
  if(id===null&&allowed()){
   const token=++generation;
   id=request(time=>{if(token!==generation)return;id=null;if(allowed())onFrame(time);});
  }
 }
 function stop(){generation++;if(id!==null)cancel(id);id=null;}
 return Object.freeze({schedule,stop,get pending(){return id!==null;}});
}
/** Static scenes retry a busy renderer, but do not spin a lost context. */
function createSceneGate(){
 let dirty=true,blocked=false;
 return Object.freeze({
  /** @param {boolean} [restored] */
  invalidate(restored=false){dirty=true;if(restored)blocked=false;},
  /** @param {UIRenderOutcome} outcome */
  accept(outcome){dirty=outcome!=="drawn";blocked=outcome==="unavailable";},
  /** @param {boolean} active */
  needsFrame(active){return !blocked&&(active||dirty);},
  get dirty(){return dirty;},get blocked(){return blocked;}
 });
}
/** @param {UIKeyLike} event @param {string} view */
function isAtlasShortcut(event,view){
 const target=event.target;
 const editable=target&&typeof target==="object"&&(
  ("isContentEditable" in target&&target.isContentEditable)||
  ("tagName" in target&&/^(INPUT|TEXTAREA|SELECT)$/.test(String(target.tagName)))
 );
 return view==="play"&&event.code==="KeyM"&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&!event.isComposing&&!event.defaultPrevented&&!editable;
}
global.SchoolShell=Object.freeze({transition,createScreen,createFramePump,createSceneGate,isAtlasShortcut});
})(typeof window==="object"?window:globalThis);
