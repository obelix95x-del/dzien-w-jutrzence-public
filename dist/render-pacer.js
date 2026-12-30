/* Coalesced live rendering: the simulation never waits for the GPU. */
(function(global){
'use strict';
const clock=()=>typeof performance!=='undefined'?performance.now():Date.now();
function create(gl,{webgl2=false,now=clock,fallbackMs=34}={}){
 const syncCapable=webgl2&&['fenceSync','clientWaitSync','deleteSync','flush'].every(name=>typeof gl[name]==='function');
 let mode=syncCapable?'fence':'cadence',pending=null,next=0,submitted=0,completed=0,deferred=0,failures=0,
     closed=false,live=false;
 function contextLost(){return typeof gl.isContextLost==='function'&&gl.isContextLost();}
 function forget(lost=false){
  if(pending&&!lost&&!contextLost())try{gl.deleteSync(pending);}catch(e){}
  pending=null;
 }
 function degrade(t){
  forget();failures++;mode='cadence';
  // A failed sync does not establish completion. Give the first cadence
  // fallback a conservative delay, never poll a broken handle indefinitely.
  next=t+Math.max(100,fallbackMs);
 }
 function before(){
  if(closed||contextLost())return 'unavailable';
  live=true;const t=now();
  if(pending){
   let result;
   try{result=gl.clientWaitSync(pending,0,0);}catch(e){if(contextLost())return 'unavailable';degrade(t);}
   if(result===gl.TIMEOUT_EXPIRED){deferred++;return 'deferred';}
   if(result===gl.ALREADY_SIGNALED||result===gl.CONDITION_SATISFIED){forget();completed++;}
   else if(pending){if(contextLost())return 'unavailable';degrade(t);}
  }
  if(mode==='cadence'&&t<next){deferred++;return 'deferred';}
  return 'ready';
 }
 function after(forced=false){
  if(closed||contextLost())return;
  const t=now();submitted++;
  if(mode==='fence'){
   // An explicit diagnostic draw can occur outside the live gate. Replace
   // the previous completion marker by one after the newer submitted draw.
   if(forced)forget();
   if(pending)throw Error('GPU frame already pending');
   try{
    pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if(!pending)throw Error('fence unavailable');
    gl.flush();
   }catch(e){if(contextLost()){forget(true);return;}degrade(t);}
  }else next=t+fallbackMs;
 }
 function holdsFrame(){return !closed&&(!!pending||(live&&mode==='cadence'&&now()<next));}
 function dispose(lost=false){if(closed)return;closed=true;forget(lost);}
 const stats=()=>Object.freeze({mode,inFlight:mode==='fence'?!!pending:null,submitted,completed,deferred,failures});
 return Object.freeze({before,after,holdsFrame,dispose,stats,get live(){return live;}});
}
global.SchoolRenderPacer=Object.freeze({create});
})(typeof window==='undefined'?globalThis:window);
