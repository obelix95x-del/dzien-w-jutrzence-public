/* Independent fictional tabletop. Deliberately cosmetic settling only: no world
   actors, real locations, impacts, damage, trajectories, or external effects. */
(function(root){
'use strict';
const STEP=1/120, MAX_STEPS=8, HELD_HEIGHT=.45;
const bounds=Object.freeze({minX:-1.6,maxX:1.6,minZ:-.85,maxZ:.85});
const setup=Object.freeze([
 Object.freeze({id:'book',name:'Książka',x:-.86,z:.17,radius:.22,color:'#536d93'}),
 Object.freeze({id:'ball',name:'Piłka',x:0,z:-.22,radius:.15,color:'#d89445'}),
 Object.freeze({id:'plant',name:'Roślina w doniczce',x:.86,z:.17,radius:.20,color:'#548268'})
]);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const finite=v=>typeof v==='number'&&Number.isFinite(v);
function create(){
 const props=setup.map(p=>({...p,y:0,vx:0,vz:0,vy:0}));
 const motion=new Map();
 let held=null,acc=0;
 function stop(p){motion.delete(p.id);p.vx=p.vz=p.vy=0;}
 function pick(id){
  if(held||typeof id!=='string')return false;
  const p=props.find(item=>item.id===id);if(!p)return false;
  stop(p);held=p;p.y=HELD_HEIGHT;return true;
 }
 function move(x,z){
  if(!held||!finite(x)||!finite(z))return false;
  held.x=clamp(x,bounds.minX+held.radius,bounds.maxX-held.radius);
  held.z=clamp(z,bounds.minZ+held.radius,bounds.maxZ-held.radius);
  held.y=HELD_HEIGHT;return true;
 }
 function release(slide){
  if(!held)return false;
  const p=held;held=null;stop(p);
  // A short easing of the prop inside this drawing, not ballistic physics.
  // Optional slide settles toward the middle of the tray, with no chosen target.
  motion.set(p.id,{p,step:0,total:slide?60:p.id==='ball'?58:34,x:p.x,z:p.z,y:p.y,slide,
   endX:slide?p.x*.58:p.x,endZ:slide?p.z*.58:p.z});
  return true;
 }
 function reset(){
  motion.clear();held=null;acc=0;
  setup.forEach((s,i)=>Object.assign(props[i],s,{y:0,vx:0,vz:0,vy:0}));
  return true;
 }
 // Stylized ease-in to the padded mat, with two tiny canned bobs for the ball.
 function settleHeight(a,t){
  const round=a.p.id==='ball';
  if(!round&&!a.slide)return a.y*(1-t*t);
  const contact=round ? .59 : .70;
  if(t<=contact){const u=t/contact;return a.y*(1-u*u);}
  if(round){
   const u=(t-contact)/(1-contact);
   return u<=.60 ? .065*Math.sin(Math.PI*u/.60) : .021*Math.sin(Math.PI*(u-.60)/.40);
  }
  return .027*Math.sin(Math.PI*(t-contact)/(1-contact));
 }
 function advance(){
  for(const a of motion.values()){
   const p=a.p,oldX=p.x,oldZ=p.z,oldY=p.y;
   a.step++;
   const t=Math.min(1,a.step/a.total),e=t*t*(3-2*t);
   p.x=a.x+(a.endX-a.x)*e;p.z=a.z+(a.endZ-a.z)*e;
   p.y=Math.max(0,settleHeight(a,t));
   // Derivatives are only cosmetic animation cues for the view.
   p.vx=(p.x-oldX)/STEP;p.vz=(p.z-oldZ)/STEP;p.vy=(p.y-oldY)/STEP;
   if(t===1){p.x=a.endX;p.z=a.endZ;p.y=0;stop(p);}
  }
 }
 function tick(seconds){
  if(!finite(seconds)||seconds<=0||!motion.size){if(!motion.size)acc=0;return 0;}
  // Keep the UI responsive after long stalls, without trying to replay them.
  acc=Math.min(STEP*MAX_STEPS,acc+seconds);
  let count=0;
  while(acc+1e-10>=STEP&&count<MAX_STEPS&&motion.size){
   acc=Math.max(0,acc-STEP);advance();count++;
  }
  if(!motion.size)acc=0;
  return count;
 }
 return Object.freeze({props,get held(){return held;},get moving(){return motion.size>0;},
  bounds,pick,move,drop:()=>release(false),toss:()=>release(true),reset,tick});
}
const api=Object.freeze({create,STEP,MAX_STEPS});
root.SchoolObjectPhysics=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
