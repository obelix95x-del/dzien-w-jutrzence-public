/* A small, entirely fictional public audience for the invented concert venue.
   No real pupils, staff, photographs, names, private data or extra interactions.
   Load after concert-hall.js, before the existing player and renderer. */
(function(root){
'use strict';
const COUNT=12,PREFIX='concert-audience-';
const colors=['#487da0','#c27f6c','#6a8e77','#8e7ba2','#d5a35b','#547b8a','#465d81','#ac7192','#75895b','#b98b7d','#667789','#c4a26c'];
function positionFree(world,x,z,chosen){
 const radius=.45,d=world.concertHall?.dance;if(!d||x<d.minX||x>d.maxX||z<d.minZ||z>d.maxZ)return false;
 for(const b of world.colliders||[]){if(![b.x,b.z,b.w,b.d].every(Number.isFinite))continue;const dx=Math.max(0,Math.abs(x-b.x)-b.w/2),dz=Math.max(0,Math.abs(z-b.z)-b.d/2);if(dx*dx+dz*dz<radius*radius)return false;}
 return !chosen.some(q=>Math.hypot(q.x-x,q.z-z)<1.17);
}
function install(world=root.SchoolWorld){
 if(!world?.concertHall||!Array.isArray(world.npcs))return [];
 const existing=world.npcs.filter(a=>a.concertAudience===true&&String(a.id).startsWith(PREFIX));
 if(existing.length>=COUNT)return existing;
 // A natural audience spread leaves a wide center aisle and separate space for
 // arriving school characters. Small offsets and headings avoid rigid rows.
 const coords=[[-7.6,66.4],[-5.0,66.8],[5.3,66.3],[7.8,66.9],[-8.3,69.8],[-5.5,70.2],[5.0,69.7],[8.0,70.1],[-6.7,73.9],[-3.0,74.55],[2.5,74.7],[6.9,74.0]];
 const d=world.concertHall.dance,chosen=existing.slice();
 for(let i=existing.length;i<COUNT;i++){
  const [x0,z0]=coords[i],candidates=[[x0,z0]];
  for(let z=d.minZ+.5;z<=d.maxZ-.15;z+=1.3)for(let x=d.minX+.8;x<=d.maxX-.8;x+=1.3)if(Math.abs(x)>1.3)candidates.push([x,z]);
  const slot=candidates.find(([x,z])=>positionFree(world,x,z,chosen)&&!world.npcs.some(n=>!n.concertAudience&&n.floor===0&&Math.hypot(n.x-x,n.z-z)<.8));
  if(!slot)break;
  const n=String(i+1).padStart(2,'0'),actor={id:PREFIX+n,name:'Fikcyjny widz '+n,role:'Fikcyjna publiczność koncertu',kind:'student',fictional:true,concertAudience:true,ambientDisabled:true,floor:0,x:slot[0],z:slot[1],y:0,yaw:((i%5)-2)*.07,color:colors[i],waypoints:[],speed:0,dancing:false};
  world.npcs.push(actor);chosen.push(actor);
 }
 return chosen;
}
function create(actors){
 const audience=(actors||[]).filter(n=>n.concertAudience===true);let dancing=false,bpm=124;
 function update({playing=false,tempo=124,speech=false,hidden=false}={}){
  const next=!!playing&&!speech&&!hidden,beat=Number.isFinite(tempo)?Math.max(70,Math.min(170,tempo)):124;
  if(next===dancing&&beat===bpm)return;
  dancing=next;bpm=beat;for(const a of audience){a.dancing=dancing;a.danceBpm=bpm;}
 }
 return Object.freeze({update,count:audience.length});
}
const api=Object.freeze({install,create,COUNT});root.SchoolConcertAudience=api;
install();if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
