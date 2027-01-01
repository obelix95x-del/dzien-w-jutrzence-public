'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const s=fs.readFileSync(path.join(__dirname,'../docs/main.js'),'utf8'),chunk=s.slice(s.indexOf('function setHUDText('),s.indexOf('function releasePointer(){'));assert.match(chunk,/function updateHUD/);
const nodes={},counts={text:0,attr:0,hidden:0};
function node(id){
 if(nodes[id])return nodes[id];let str='',vis=false,attr={};
 return nodes[id]={get textContent(){return str},set textContent(v){str=v;counts.text++},get hidden(){return vis},set hidden(v){vis=v;counts.hidden++},classList:{toggle(){}},closest(){return null},getAttribute(k){return attr[k]},setAttribute(k,v){attr[k]=v;counts.attr++}};
}
let target={kind:'npc',label:'Postać A'};
const ctx={$:node,sim:{state:{mode:'free',xp:0,day:1}},current:()=>null,renderer:{},player:{getNear:()=>target},running:true,canInput:()=>true,selectedTarget:null,modal:null,phase:()=>'',floorName:()=>'Parter',locationText:()=>'Strefa'};
vm.createContext(ctx);vm.runInContext(chunk,ctx);ctx.updateHUD();assert.equal(node('interact-btn').getAttribute('aria-label'),'Wejdź w interakcję: Postać A');
const base={...counts};for(let i=0;i<30;i++)ctx.updateHUD();assert.deepEqual(counts,base);
ctx.sim.state.xp=12;ctx.updateHUD();assert.equal(node('xp-label').textContent,'12 XP');assert.equal(counts.text,base.text+1);
target={kind:'npc',label:'Postać B'};ctx.updateHUD();assert.equal(node('interact-btn').textContent,'E · Postać B');assert.equal(counts.attr,base.attr+1);
ctx.modal='menu';ctx.updateHUD();assert.equal(node('interact-hint').hidden,true);ctx.updateHUD();assert.equal(counts.hidden,base.hidden+1);
ctx.modal=null;ctx.updateHUD();assert.equal(node('interact-hint').hidden,false);console.log('PASS stable HUD and visible state transitions');
