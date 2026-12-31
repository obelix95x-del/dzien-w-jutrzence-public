'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const DIST=path.resolve(process.argv[2]||path.join(__dirname,'../docs'));
global.window=global;for(const f of ['faculty.js','world.js','player.js'])require(path.join(DIST,f));
const api=require('../docs/dialogue-scene.js'),W=SchoolWorld;
const events=new Map(),event={addEventListener(k,f){(events.get(k)||events.set(k,[]).get(k)).push(f);},removeEventListener(){}};
const doc={...event,hidden:false,getElementById:()=>null,defaultView:{...event,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
const p=SchoolPlayer.create({...event,ownerDocument:doc},W,{canInput:()=>true});
p.update(0,true);
let probes=0,pairs=0,monos=0,walkingPairs=0;const kinds=new Set(),contexts=new Set();
for(const actor of W.npcs){
 for(const off of [[.85,0],[-.85,0],[0,.85],[0,-.85]]){
  if(!p.setRoom(actor.x+off[0],actor.z+off[1],0))continue;
  const camera=p.camera;probes++;
  let pair=false,mono=false,walk=false;
  const S=api.create({rng:()=>.1,content:{choose({kind,context}){kinds.add(kind);contexts.add(context);
   mono=['student','teacher','staff-alone'].includes(kind);pair=!mono;
   return{id:'scene',turns:mono?[{speaker:0,text:'Zwykły monolog.'}]:[{speaker:0,text:'Miłego dnia.'},{speaker:1,text:'Wzajemnie.'}]};
  }},onTurn(t){walk||=!!t.actor.moving;}});
  S.update({now:0,active:true,player:camera,actors:p.npcs,phase:'break',world:W});
  for(let i=1;i<=180;i++){
   p.update(1/60,true);const now=i*1000/60;S.update({now,active:true,player:camera,actors:p.npcs,phase:'break',world:W});
   if(S.getTurn())break;
  }
  if(pair){pairs++;if(walk)walkingPairs++;}else if(mono)monos++;S.stop();
 }
}
p.dispose();assert(pairs>=10);assert(walkingPairs>0);
console.log({worldActors:W.npcs.length,probes,pairs,monos,walkingPairs,kinds:[...kinds],contexts:[...contexts]});
