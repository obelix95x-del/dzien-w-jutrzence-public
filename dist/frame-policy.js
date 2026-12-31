/* Separate render cadence from input and physics; no device telemetry or storage. */
(function(scope){
'use strict';
const CAP=Object.freeze({eco:30,balanced:60,high:90});
function create(){
 let painted=-Infinity,next=-Infinity,previous=null,wasActive=false;
 function reset(){painted=-Infinity;next=-Infinity;previous=null;wasActive=false;}
 function shouldRender(t,{running=true,hidden=false,paused=false,quality='balanced',dirty=false}={}){
  if(!Number.isFinite(t)||!running||hidden){reset();return false;}
  const rate=CAP[quality]||CAP.balanced,period=1000/rate,active=!paused,changed=quality!==previous;
  // A static overlay retains one rendered frame. Explicit resize or quality changes
  // redraw immediately. Resume draws immediately and does not replay missed frames.
  const due=dirty||changed||(!wasActive&&active)||!Number.isFinite(painted)||(active&&t+0.6>=next);
  previous=quality;wasActive=active;
  if(!due)return false;
  next=changed||dirty||!Number.isFinite(next)||t>next+period? t+period: Math.max(t+period*.2,next+period);
  painted=t;return true;
 }
 return Object.freeze({shouldRender,reset});
}
const api=Object.freeze({create,CAP});scope.SchoolFramePolicy=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
