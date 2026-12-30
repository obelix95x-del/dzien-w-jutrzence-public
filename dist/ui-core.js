/* Shared UI primitives. Classic script so both file:// and offline HTML work. */
/** @param {{SchoolUI:SchoolUIAPI}} global */
(function(global){
"use strict";
/** @type {Readonly<Record<string,string>>} */
const htmlEntities=Object.freeze({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"});
/** @param {unknown} value */
const safe=value=>String(value??"").replace(/[&<>"']/g,c=>htmlEntities[c]);
/** @param {unknown} value */
const normalize=value=>String(value??"").toLocaleLowerCase("pl").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l");
/** @param {unknown} value */
const formatGrade=value=>String(value??"—");
/** @type {Readonly<Record<string,UIAtlasCategory>>} */
const categoryByKind=Object.freeze({
 lesson:"learn",teacher:"people",npc:"people",director:"people",activity:"practice",gym:"practice",
 rest:"break",snack:"break",playground:"break",library:"learn",stairs:"campus",washroom:"campus",toilet:"campus",assembly:"campus",staffroom:"campus"
});
/** @param {string} kind */
function atlasCategory(kind){return Object.hasOwn(categoryByKind,kind)?categoryByKind[kind]:null;}
/** @param {UIAtlasRow} row @param {UIAtlasFilter} [filter] */
function matchesRoom(row,{text="",floor="",category=""}={}){
 const chosenFloor=String(floor??"");
 return normalize(row.search).includes(normalize(text).trim())&&(!chosenFloor||String(row.floor)===chosenFloor)&&(!category||row.category===category);
}
/** Renderable wayfinding data, derived from the same route as actual movement.
 * Visual arrow is only a redundant cue; all direction remains text.
 * @param {UIRouteContext} context @returns {UIRouteView}
 */
function routeView({mode,phase,explicit=false,target=null,nearId=null,route=null,camera,breakTitle,breakMinutes,physicalStairs=false}){
 const kicker=target?(explicit?"WYBRANE MIEJSCE":"DO NASTĘPNEJ LEKCJI"):"ATLAS MIEJSC";
 if(!target){
  if(mode==="school"&&phase==="break")return {kicker:"PRZERWA",title:breakTitle||"Przerwa",detail:breakMinutes?breakMinutes+" min · wybierz miejsce":"Odpocznij lub otwórz dziennik",angle:null,kind:"idle"};
  if(mode==="school"&&phase==="done")return {kicker:"DZIEŃ ZAKOŃCZONY",title:"Do zobaczenia jutro",detail:"Otwórz dziennik lub odkrywaj szkołę",angle:null,kind:"idle"};
  return {kicker,title:"Atlas miejsc",detail:"Odkrywaj szkołę",angle:null,kind:"idle"};
 }
 const title=target.label;
 if(nearId===target.id){
  if(physicalStairs&&target.kind==="stairs")return {kicker:"SCHODY",title,detail:"Idź pieszo po stopniach",angle:null,kind:"stairs"};
  return {kicker:"JESTEŚ NA MIEJSCU",title,detail:"E · interakcja",angle:null,kind:"near"};
 }
 // Legacy stair portals require E; the physically walked stairs never do.
 // Walking routes expose the local leg, not a fictional full-target distance.
 if(!physicalStairs&&!route?.walkingStairs&&route?.needsStairs&&route.via?.id===nearId)return {kicker,title,detail:"E · "+route.via.label,angle:null,kind:"stairs"};
 // An approach from the stair chart aims at the next occupied floor, not
 // at the staircase itself. Keep the walking label throughout the flight.
 const alreadyOnStairs=physicalStairs&&(route?.nextFloor===0||route?.nextFloor===1);
 const walkingLabel=route?.walkingStairs?(route.stairStage==="landing"?"Opuść klatkę":route.stairStage==="approach"&&!alreadyOnStairs?"Do schodów":"Idź po schodach"):null;
 const leg=route?.next,dist=route?.distance;
 if(leg&&typeof dist==="number"&&dist>=0&&Number.isFinite(dist)&&[leg.x,leg.z,camera.x,camera.z,camera.yaw].every(Number.isFinite)){
  const bearing=Math.atan2(leg.x-camera.x,leg.z-camera.z)-camera.yaw;
  const norm=Math.atan2(Math.sin(bearing),Math.cos(bearing));
  const direction=Math.abs(norm)<.5?"prosto":Math.abs(norm)>2.35?"zawróć":norm>0?"w prawo":"w lewo";
  return {kicker,title,detail:(walkingLabel?walkingLabel+" · ":route?.needsStairs?(route.via?.label||"Schody")+" · ":"")+Math.ceil(dist)+" m · "+direction,angle:norm*180/Math.PI,kind:walkingLabel||route?.needsStairs?"stairs":"route"};
 }
 if(walkingLabel)return {kicker,title,detail:walkingLabel+" · G / Prowadź",angle:null,kind:"stairs"};
 return {kicker,title,detail:route?.needsStairs?(route.via?.label||"Schody"):"Szukaj oznaczeń sali",angle:null,kind:"unknown"};
}
/** @param {Document} document @returns {UIDom} */
function dom(document){
 /** @param {string} id */
 const $=id=>document.getElementById(id);
 /** @param {string} id */
 function required(id){
  const node=$(id);if(!node)throw new Error("Missing UI element: "+id);return node;
 }
 /** @param {string} text @param {(event:MouseEvent)=>void} handler @param {string} [classes] @param {Element|null} [parent] */
 function button(text,handler,classes="secondary",parent=null){
  const node=document.createElement("button");
  node.type="button";node.className=classes;node.textContent=text;
  node.addEventListener("click",handler);if(parent)parent.appendChild(node);return node;
 }
 /** @param {HTMLElement} host */
 function focusStage(host){
  host.scrollTop=0;
  const heading=/** @type {HTMLHeadingElement|null} */ (host.querySelector("h2,h3"));
  if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
 }
 return {$,required,button,focusStage};
}
global.SchoolUI=Object.freeze({safe,normalize,formatGrade,atlasCategory,matchesRoom,routeView,dom});
})(typeof window==="object"?window:globalThis);
