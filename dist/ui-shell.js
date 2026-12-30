/* Owns screen state and browser focus independently of the simulated player. */
(function(global){
"use strict";
const views=Object.freeze(["home","play","menu","lesson"]);
function transition(view, action){
 if(!views.includes(view))throw new Error("Unknown screen: "+view);
 switch(action){
  case "start":return view==="home"?"play":view;
  case "home":return "home";
  case "menu":case "lesson":return view==="home"?view:action;
  case "close":return view==="menu"||view==="lesson"?"play":view;
  default:return view;
 }
}
function createScreen({document,window}){
 const $=id=>document.getElementById(id);
 let view="home",opener=null;
 const modal=()=>view==="menu"||view==="lesson"?view:null;
 function change(action){
  if((action==="menu"||action==="lesson")&&view==="play")opener=document.activeElement;
  view=transition(view,action);
  if(view==="home")opener=null;
 }
 function sync(){
  const playing=view!=="home",dialog=modal();
  $("start-screen").hidden=playing;
  $("game").inert=!playing||!!dialog;
  $("hud").hidden=!playing;$("hud").inert=!!dialog;
  $("menu-modal").hidden=dialog!=="menu";$("lesson-modal").hidden=dialog!=="lesson";
  const touch=window.matchMedia("(pointer:coarse)").matches||window.navigator.maxTouchPoints>0;
  $("touch-pad").hidden=!(playing&&!dialog&&touch);
  if(view!=="play")$("interact-hint").hidden=true;
 }
 function dialogNode(){return $(modal()==="menu"?"menu-modal":"lesson-modal");}
 function focusDialog(){
  if(!modal())return;
  const expected=view,root=dialogNode();
  root.querySelector(".paper-body").scrollTop=0;
  window.requestAnimationFrame(()=>{
   if(view===expected&&!root.contains(document.activeElement))
    $(expected==="lesson"?"close-lesson":"close-menu")?.focus({preventScroll:true});
  });
 }
 function focusWorld(restoreOpener=false){
  const valid=restoreOpener===true&&opener?.isConnected&&opener.getClientRects().length;
  (valid?opener:$("game")).focus({preventScroll:true});opener=null;
 }
 function trapTab(event){
  if(!modal()||event.code!=="Tab")return;
  const root=dialogNode(),nodes=[...root.querySelectorAll("button:not(:disabled),[href],input:not(:disabled),textarea:not(:disabled),select:not(:disabled),summary,[tabindex='0']")].filter(x=>!x.hidden&&x.tabIndex>=0&&x.getClientRects().length);
  if(!nodes.length)return;
  const first=nodes[0],last=nodes[nodes.length-1],active=document.activeElement;
  if(!root.contains(active)||event.shiftKey&&active===first||!event.shiftKey&&active===last){
   event.preventDefault();(event.shiftKey?last:first).focus();
  }
 }
 return Object.freeze({change,sync,focusDialog,focusWorld,trapTab,
  get view(){return view;},get running(){return view!=="home";},get modal(){return modal();}});
}
function createFramePump({request,cancel,allowed,onFrame}){
 let id=null;
 function schedule(){
  if(id===null&&allowed())id=request(time=>{id=null;if(allowed())onFrame(time);});
 }
 function stop(){if(id!==null)cancel(id);id=null;}
 return Object.freeze({schedule,stop,get pending(){return id!==null;}});
}
function isAtlasShortcut(event,view){
 return view==="play"&&event.code==="KeyM"&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&!event.isComposing&&!event.defaultPrevented&&
  !event.target?.isContentEditable&&!/^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName||"");
}
global.SchoolShell=Object.freeze({transition,createScreen,createFramePump,isAtlasShortcut});
})(typeof window==="object"?window:globalThis);
