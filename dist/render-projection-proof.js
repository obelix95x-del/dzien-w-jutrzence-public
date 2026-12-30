/* Optional conservative stacked-coordinate proof gate. Geometry only; no
 * gameplay/route/pose authority and no additional physical mapper calls. */
(function(global){
'use strict';
const finite=(...v)=>v.every(Number.isFinite),inside=(p,z)=>p.x>=z.minX&&p.x<=z.maxX&&p.z>=z.minZ&&p.z<=z.maxZ;
function create(world){
 const st=world?.stair,zones=world?.floorZones;
 if(typeof world?.physical!=='function'||st?.stacked!==true||!Array.isArray(zones)||zones.length!==3||!finite(st.lowerX,st.upperX,st.stairX,st.entryZ,st.exitZ,st.startZ,st.endZ,st.width,st.rise)||st.lowerX!==0||st.width<=0||st.rise<=0||st.entryZ>st.startZ||st.startZ>=st.endZ||st.endZ>st.exitZ)return null;
 const byId=new Map();for(const z of zones){if(![0,1,2].includes(z?.id)||byId.has(z.id)||!finite(z.minX,z.maxX,z.minZ,z.maxZ,z.y)||z.minX>=z.maxX||z.minZ>=z.maxZ)return null;byId.set(z.id,Object.freeze({id:z.id,minX:z.minX,maxX:z.maxX,minZ:z.minZ,maxZ:z.maxZ,y:z.y}));}
 const lower=byId.get(0),upper=byId.get(1),flight=byId.get(2);
 if(!lower||!upper||!flight||lower.maxX>=upper.minX||upper.maxX>=flight.minX||Math.abs(upper.y-lower.y-st.rise)>1e-8||Math.abs(flight.y-lower.y)>1e-8||!inside({x:st.lowerX,z:st.entryZ},lower)||!inside({x:st.upperX,z:st.exitZ},upper)||!inside({x:st.stairX,z:st.entryZ},flight)||!inside({x:st.stairX,z:st.exitZ},flight))return null;
 const shifts=[0,st.upperX-st.lowerX,st.stairX-st.lowerX],lowerX=st.lowerX,seamMargin=st.width*.5+1,seamMin=st.entryZ-1,seamMax=st.exitZ+1;
 const level=p=>Number.isInteger(p?.floor)&&byId.has(p.floor)?p.floor:null;
 function position(p,q,id){return !!(p&&q&&finite(p.x,p.z,q.x,q.z)&&q.floor===id&&q.x===p.x-shifts[id]&&q.z===p.z);}
 function staticBox(p,q){
  // All immutable scene geometry must agree before the renderer builds any
  // proxies. Unknown transforms/dimensions fail open for the entire scene.
  const id=p?.floor===undefined?0:level(p);
  return id!==null&&position(p,q,id)&&finite(p.y,p.w,p.h,p.d,q.y,q.w,q.h,q.d)&&p.w>0&&p.h>0&&p.d>0&&q.y===p.y&&q.w===p.w&&q.h===p.h&&q.d===p.d&&q.kind===p.kind&&q.shape===p.shape&&q.rotX===p.rotX&&q.rotZ===p.rotZ&&q.color===p.color;
 }
 // Always keep both shaft seams, adjacent landing transition views, and the
 // stair chart itself on the proven fail-open path. Margin is conservative.
 function awayFromShaft(q){return Math.abs(q.x-lowerX)>seamMargin||q.z<seamMin||q.z>seamMax;}
 function uncertain(p){return !!(p.galleryPreview||p.seated||p.sitting||p.crouching||p.crouchAmount>0||p.freeSeat||p.jumping||p.pose&&!['standing','walking'].includes(p.pose));}
 function camera(p,q){const id=level(p);if(id!==0&&id!==1)return false;
  const z=byId.get(id);return !!(p.renderStanding===true&&q?.renderStanding===true&&!uncertain(p)&&!uncertain(q)&&position(p,q,id)&&inside(p,z)&&finite(p.y,p.yaw,p.pitch,q.y,q.yaw,q.pitch)&&q.y===p.y&&q.yaw===p.yaw&&q.pitch===p.pitch&&q.y-z.y>=1.40&&q.y-z.y<=1.90&&awayFromShaft(q));
 }
 function actor(p,q){const id=level(p);if(id!==0&&id!==1)return false;const z=byId.get(id);
  // Missing authored bind Y may have been normalized to its explicit known
  // floor base by drawAccepted, never to the camera's level. Non-finite or
  // dynamically lifted actors do not get a proof.
  const y=p.y===undefined?z.y:p.y;return !!(position(p,q,id)&&inside(p,z)&&Number.isFinite(y)&&q.y===y&&Math.abs(q.y-z.y)<=.015&&q.id===p.id&&q.kind===p.kind&&q.teacherKey===p.teacherKey&&q.yaw===p.yaw&&!uncertain(p)&&!uncertain(q)&&awayFromShaft(q));
 }
 return Object.freeze({staticBox,camera,actor});
}
global.SchoolProjectedVisibility=Object.freeze({create});
})(typeof window==='undefined'?globalThis:window);
