/* Shared UI primitives. Classic script so both file:// and offline HTML work. */
(function(global){
"use strict";
const safe=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const normalize=value=>String(value??"").toLocaleLowerCase("pl").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l");
const formatGrade=value=>String(value??"—");
const categoryByKind=Object.freeze({
 lesson:"learn",teacher:"people",npc:"people",director:"people",activity:"practice",gym:"practice",
 rest:"break",snack:"break",playground:"break",library:"learn",stairs:"campus",washroom:"campus",toilet:"campus",assembly:"campus"
});
function atlasCategory(kind){return categoryByKind[kind]||null;}
function matchesRoom(row,{text="",floor="",category=""}={}){
 return normalize(row.search).includes(normalize(text).trim())&&(!floor||String(row.floor)===String(floor))&&(!category||row.category===category);
}
function dom(document){
 const $=id=>document.getElementById(id);
 function button(text,handler,classes="secondary",parent){
  const node=document.createElement("button");
  node.type="button";node.className=classes;node.textContent=text;
  node.addEventListener("click",handler);if(parent)parent.appendChild(node);return node;
 }
 function focusStage(host){
  host.scrollTop=0;
  const heading=host.querySelector("h2,h3");
  if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
 }
 return {$,button,focusStage};
}
global.SchoolUI=Object.freeze({safe,normalize,formatGrade,atlasCategory,matchesRoom,dom});
})(typeof window==="object"?window:globalThis);
