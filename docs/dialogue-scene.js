/* Fictional school ambience. Sources of text are explicit, local authored scenes.
   No voice, network, player tracking, path mutations or real-school behavior is inferred. */
(function(root){
'use strict';
const CELL=4,HEAR=7,PAIR=3.0,ACTIVE_CHECK=220,IDLE_SCAN=850,MAX_SCENE=4,MAX_CANDIDATES=12;
const ZONES=new Set(['outside','canteen','library','classroom','corridor','break']);
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const sq=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const valid=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
function kindOf(a){
 if(a.kind==='teacher')return 'teacher';
 if(a.kind==='student')return 'student';
 if(a.kind==='adult'||a.kind==='staff')return 'staff';
 const role=String(a.role||'').toLowerCase();
 if(role.startsWith('nauczyciel')||role.startsWith('dyrektor'))return 'teacher';
 if(/opiekun|pracowni[kc]|sprząt/.test(role))return 'staff';
 return 'student'; // Legacy authored club avatars have no explicit kind.
}
function ordered(a,b){
 if(!b){const r=a.kind;return {kind:r==='staff'?'staff-alone':r,people:[a]};}
 if(b.kind==='student'&&a.kind!=='student')[a,b]=[b,a];
 const kind=a.kind==='student'?(b.kind==='student'?'students':b.kind==='teacher'?'student-teacher':'student-staff'):(a.kind==='teacher'&&b.kind==='teacher'?'teachers':'staff');
 return {kind,people:[a,b]};
}
function makeSpatial(colliders){
 const cells=new Map(),big=[];
 for(const a of colliders||[]){
  if(!a||![a.x,a.z,a.w,a.d].every(Number.isFinite)||a.w<=0||a.d<=0)continue;
  const c={l:a.x-a.w/2,r:a.x+a.w/2,n:a.z-a.d/2,f:a.z+a.d/2};
  const i0=Math.floor(c.l/CELL),i1=Math.floor(c.r/CELL),j0=Math.floor(c.n/CELL),j1=Math.floor(c.f/CELL);
  if((i1-i0+1)*(j1-j0+1)>256){big.push(c);continue;}
  for(let i=i0;i<=i1;i++){let row=cells.get(i);if(!row)cells.set(i,row=new Map());for(let j=j0;j<=j1;j++){let v=row.get(j);if(!v)row.set(j,v=[]);v.push(c);}}
 }
 function hits(a,b,c){
  // Segment vs. rectangle slabs. Skip a purely tangential endpoint contact;
  // never infer speech through walls or across physically overlaid floor charts.
  let lo=1e-5,hi=1-1e-5;const dx=b.x-a.x,dz=b.z-a.z;
  if(Math.abs(dx)>1e-9){let l=(c.l-a.x)/dx,r=(c.r-a.x)/dx;lo=Math.max(lo,Math.min(l,r));hi=Math.min(hi,Math.max(l,r));}
  else if(a.x<c.l||a.x>c.r)return false;
  if(Math.abs(dz)>1e-9){let l=(c.n-a.z)/dz,r=(c.f-a.z)/dz;lo=Math.max(lo,Math.min(l,r));hi=Math.min(hi,Math.max(l,r));}
  else if(a.z<c.n||a.z>c.f)return false;
  return lo<=hi;
 }
 return function clear(a,b){
  if(sq(a,b)<1e-12)return true;
  const i0=Math.floor(Math.min(a.x,b.x)/CELL),i1=Math.floor(Math.max(a.x,b.x)/CELL),j0=Math.floor(Math.min(a.z,b.z)/CELL),j1=Math.floor(Math.max(a.z,b.z)/CELL);
  for(const c of big)if(hits(a,b,c))return false;
  for(let i=i0;i<=i1;i++){const row=cells.get(i);if(row)for(let j=j0;j<=j1;j++){const v=row.get(j);if(v)for(const c of v)if(hits(a,b,c))return false;}}
  return true;
 };
}
function create({content,rng=Math.random,onTurn,onStop}={}){
 let scene=null,turn=null,serial=0,last=0,active=false,lastWorld=null,clear=()=>true,authoredIds=null,roomList=[],zones=[],nextScan=0,nextScene=0,nextValidate=0,phaseKey=null,contextKey=null;
 const recent=new Map(),actorCooldown=new Map(),pairCooldown=new Map();
 let frame=null;
 const random=()=>{const v=Number(rng());return Number.isFinite(v)?clamp(v,0,.999999999):.5;};
 const between=(a,b)=>a+(b-a)*random();
 function setWorld(w){
  if(w===lastWorld)return;
  lastWorld=w;clear=makeSpatial(w?.colliders);roomList=w?.rooms||[];zones=w?.floorZones||[];
  authoredIds=w?.npcs?.length?new Set(w.npcs.map(p=>p.id)):null;
 }
 function floorAt(p){
  if(Number.isInteger(p.floor))return p.floor;
  for(const f of zones)if(p.x>=f.minX&&p.x<=f.maxX&&p.z>=f.minZ&&p.z<=f.maxZ)return f.id;
  return zones.length?null:0;
 }
 function contextAt(p,phase,context){
  if(context==='playground')return 'outside';
  if(context==='staffroom')return 'corridor';
  if(ZONES.has(context))return context;
  const floor=floorAt(p);
  let room=null,area=Infinity;
  for(const r of roomList){if((r.floor??0)!==floor||!valid(r)||!Number.isFinite(r.w+r.d))continue;if(Math.abs(p.x-r.x)<=r.w/2&&Math.abs(p.z-r.z)<=r.d/2){const size=r.w*r.d;if(size<area){room=r;area=size;}}}
  const id=String(room?.id||'');
  if(floor===0&&(p.z<0||/aleja|ogrod|dziedziniec|plac/.test(id)))return 'outside';
  if(/stolowka/.test(id))return 'canteen';
  if(/czytelni|bibliotek/.test(id))return 'library';
  if(room?.subject||/sztuka|atlas|studium|mechanika|natura/.test(id))return 'classroom';
  return phase==='break'?'break':'corridor';
 }
 function permitted(p){return valid(p)&&typeof p.id==='string'&&p.id.length<160&&!p.galleryPreview&&!p.id.startsWith('guest-')&&(!authoredIds||authoredIds.has(p.id));}
 function near(player,actor){return permitted(actor)&&valid(player)&&floorAt(actor)===floorAt(player)&&floorAt(actor)!==null&&sq(player,actor)<=HEAR*HEAR&&clear(player,actor);}
 function pairKey(ids){return ids.slice().sort().join('|');}
 function clean(now){
  for(const map of [recent,actorCooldown,pairCooldown])for(const [id,till] of map)if(till<=now)map.delete(id);
 }
 function endTurn(reason){
  if(!turn)return;const previous=turn;turn=null;
  onStop?.(previous,reason);
 }
 function closeScene(now,reason){
  const was=scene;scene=null;const old=turn;turn=null;
  if(was){const delay=reason==='completed'?between(6800,11000):between(4200,7800);nextScene=Math.max(nextScene,now+delay);if(was.ids.length>1)pairCooldown.set(pairKey(was.ids),now+34000);for(const id of was.ids)actorCooldown.set(id,now+13000);if(was.id)recent.set(was.id,now+54000);}
  if(old)onStop?.(old,reason);
 }
 function chooseScene(player,actors,phase,context,now){
  if(!content||typeof content.choose!=='function'||!valid(player)||!Array.isArray(actors))return null;
  const fl=floorAt(player);if(fl===null||fl===2)return null; // No ambient chatter on stairs (avoid cross-chart audio).
  const nearList=[];
  for(const a of actors){if(!permitted(a)||floorAt(a)!==fl||(actorCooldown.get(a.id)||0)>now)continue;const d=sq(player,a);if(d<=HEAR*HEAR)nearList.push({actor:a,kind:kindOf(a),d});}
  nearList.sort((a,b)=>a.d-b.d); // Tiny bounded candidate list; collisions are tested only after simple distance.
  const list=nearList.slice(0,MAX_CANDIDATES).filter(p=>clear(player,p.actor));
  if(!list.length)return null;
  const candidates=[];
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
    const a=list[i],b=list[j],d=sq(a.actor,b.actor);
    if(d>PAIR*PAIR||(pairCooldown.get(pairKey([a.actor.id,b.actor.id]))||0)>now||!clear(a.actor,b.actor))continue;
    const weight=(a.actor.moving||b.actor.moving?1.7:1.0)/(1+Math.sqrt(Math.min(a.d,b.d))*.45+Math.sqrt(d)*.18);
    candidates.push({a,b,weight});
  }
  // Prefer a two-person exchange. If no pair is audible, let a nearby character
  // naturally speak a short standalone line, with a chance of remaining quiet.
  if(!candidates.length&&random()>.52)return null;
  const pool=candidates.length?candidates:list.map(a=>({a,b:null,weight:1/(1+Math.sqrt(a.d)*.5)}));
  const order=[];let available=pool.slice();
  while(available.length&&order.length<3){
    let target=random()*available.reduce((sum,c)=>sum+c.weight,0),i=0;
    for(;i<available.length-1;i++){target-=available[i].weight;if(target<0)break;}
    order.push(available.splice(i,1)[0]);
  }
  for(const c of order){
    const type=ordered(c.a,c.b),ids=type.people.map(p=>p.actor.id),ctx=contextAt(c.a.actor,phase,context);
    const raw=content.choose({kind:type.kind,context:ctx,actorIds:ids,excludeIds:[...recent.keys()]},random);
    const rows=raw?.turns||raw?.lines,id=raw?.id;
    if(typeof id!=='string'||!id||recent.has(id)||!Array.isArray(rows)||!rows.length)continue;
    const lines=rows.slice(0,c.b?MAX_SCENE:1).map(l=>({speaker:l?.speaker,text:typeof l?.text==='string'?l.text.trim().slice(0,240):''}));
    if(lines.some(l=>!Number.isInteger(l.speaker)||l.speaker<0||l.speaker>=ids.length||!l.text))continue;
    if(c.b&&(!lines.some(l=>l.speaker===0)||!lines.some(l=>l.speaker===1)))continue;
    return {id,ids,kind:type.kind,context:ctx,phase,lines,index:0,nextAt:now};
  }
  return null;
 }
 function locate(){
  if(!scene||!frame||!valid(frame.player)||!Array.isArray(frame.actors))return null;
  const actors=scene.ids.map(id=>frame.actors.find(a=>a.id===id));if(!actors.every(a=>near(frame.player,a)))return null;
  if(actors.length>1&&(floorAt(actors[0])!==floorAt(actors[1])||sq(actors[0],actors[1])>(PAIR+.6)**2||!clear(actors[0],actors[1])))return null;
  return actors;
 }
 function nextTurn(now){
  const actors=locate();
  if(!actors){closeScene(now,'out-of-range');return;}
  if(scene.index>=scene.lines.length){closeScene(now,'completed');return;}
  const line=scene.lines[scene.index],actor=actors[line.speaker],d=Math.sqrt(sq(frame.player,actor)),volume=clamp(0.78*(1-d/(HEAR+.8)),.10,.75);
  // A conservative fallback deadline. Finishing an actual audio clip via token advances sooner.
  const dur=clamp(3000+line.text.length*100,3500,18000),token=++serial;
  turn=Object.freeze({token,id:'ambient-'+token,sceneId:scene.id,actor,actorId:actor.id,text:line.text,startedAt:now,expectedEnd:now+dur,volume});
  nextValidate=now+ACTIVE_CHECK;
  onTurn?.(turn);
 }
 function finishTurn(id,now=last){
  if(!turn||(turn.id!==id&&turn.token!==id)||!scene)return false;
  const stamp=Number.isFinite(now)?Math.max(last,now):last;
  scene.index++;
  if(scene.index>=scene.lines.length){closeScene(stamp,'completed');return true;}
  scene.nextAt=stamp+between(320,680);endTurn('turn-ended');return true;
 }
 function stop(now=last){const stamp=Number.isFinite(now)?Math.max(last,now):last;active=false;closeScene(stamp,'paused');frame=null;nextScan=Math.max(nextScan,stamp+900);nextScene=Math.max(nextScene,stamp+900);}
 function update({now,active:enabled,player,actors,phase,context,world}={}){
  if(!Number.isFinite(now))return;
  // Ignore out-of-order clock values. On real stalls, don't replay missed phrases.
  if(now<last)return;
  const gap=now-last;last=now;
  if(!enabled){if(active||scene||turn)stop(now);return;}
  if(gap>2200&&active){closeScene(now,'clock-gap');nextScan=Math.max(nextScan,now+1100);}
  if(world!==lastWorld){if(scene)closeScene(now,'world-changed');setWorld(world);}
  if(active&&(phase!==phaseKey||context!==contextKey)&&scene)closeScene(now,'context-changed');
  if(!active){active=true;nextScan=Math.max(nextScan,now+200);}phaseKey=phase;contextKey=context;
  if(!frame)frame={player:null,actors:null};frame.player=player;frame.actors=actors;
  if(scene){
   if(turn){
    if(now>=nextValidate||now>=turn.expectedEnd){
     nextValidate=now+ACTIVE_CHECK;if(!locate()){closeScene(now,'out-of-range');return;}
    }
    if(now>=turn.expectedEnd)finishTurn(turn.token,now);
   }else if(now>=scene.nextAt)nextTurn(now);
   return;
  }
  if(now<nextScan||now<nextScene)return;
  nextScan=now+IDLE_SCAN+between(0,550);clean(now);
  scene=chooseScene(player,actors,phase,context,now);
  if(scene)nextTurn(now);
 }
 function decorate(actors,now=last){
  // Identity fast-path: no allocations at all unless an actual turn is speaking.
  if(!turn||!Array.isArray(actors)||!Number.isFinite(now)||now<turn.startedAt||now>=turn.expectedEnd)return actors;
  const index=actors.findIndex(a=>a.id===turn.actorId);if(index<0)return actors;
  const p=actors[index],amount=clamp(Math.min((now-turn.startedAt+50)/170,(turn.expectedEnd-now)/160),0,1);
  const out=actors.slice();out[index]={...p,speaking:true,talkAmount:amount};return out;
 }
 return Object.freeze({update,getTurn:()=>turn,finishTurn,stop,decorate});
}
const api=Object.freeze({create});root.SchoolDialogueScene=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
