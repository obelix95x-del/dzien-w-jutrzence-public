/* Static fictional scene geometry; no clock, DOM or player state. */
(function(root){
  'use strict';
  const core=root.SchoolMovementCore||(typeof module==='object'&&module.exports?require('./movement-core.js'):null);
  if(!core)throw new Error('Movement core must load before navigation geometry');
  const {profile,clamp,num}=core,R=profile.capsuleRadius,NAV_R=R+profile.navigationSkin;
  // Exact segment-to-rectangle distance test. Keep helpers outside the hot
  // sweep loop; a query allocates no per-collider closures or string keys.
  function pointDistance(px,pz,b){
    const a=px-clamp(px,b.l,b.r),c=pz-clamp(pz,b.n,b.f);return a*a+c*c;
  }
  function cornerDistance(px,pz,x,z,dx,dz,len2){
    const t=clamp(((px-x)*dx+(pz-z)*dz)/len2,0,1),a=x+t*dx-px,c=z+t*dz-pz;
    return a*a+c*c;
  }
  function touches(b,x,z,tx,tz,dx,dz,len2,rr,minx,maxx,minz,maxz){
    if(b.r<minx||b.l>maxx||b.f<minz||b.n>maxz)return false;
    if(pointDistance(x,z,b)<rr||pointDistance(tx,tz,b)<rr)return true;
    if(cornerDistance(b.l,b.n,x,z,dx,dz,len2)<rr||cornerDistance(b.l,b.f,x,z,dx,dz,len2)<rr||
       cornerDistance(b.r,b.n,x,z,dx,dz,len2)<rr||cornerDistance(b.r,b.f,x,z,dx,dz,len2)<rr)return true;
    let enter=0,exit=1;
    if(Math.abs(dx)>1e-12){const t1=(b.l-x)/dx,t2=(b.r-x)/dx;enter=Math.max(enter,Math.min(t1,t2));exit=Math.min(exit,Math.max(t1,t2));}else if(x<b.l||x>b.r)return false;
    if(Math.abs(dz)>1e-12){const t1=(b.n-z)/dz,t2=(b.f-z)/dz;enter=Math.max(enter,Math.min(t1,t2));exit=Math.min(exit,Math.max(t1,t2));}else if(z<b.n||z>b.f)return false;
    return enter<=exit;
  }
  function create(world){
    const floorZones=Object.freeze((world.floorZones||[]).filter(q=>q&&Number.isInteger(q.id)&&[q.minX,q.maxX,q.minZ,q.maxZ].every(Number.isFinite)&&q.maxX>q.minX&&q.maxZ>q.minZ).map(q=>Object.freeze({...q})));
    function zoneAt(x,z){for(const q of floorZones)if(x>=q.minX-1e-8&&x<=q.maxX+1e-8&&z>=q.minZ-1e-8&&z<=q.maxZ+1e-8)return q;return null;}
    // Stacked levels occupy disjoint logical collision charts. Their two
    // authored seam planes align in the visible projection, never in the raw
    // x coordinates. Snapshot and validate topology before enabling crossing.
    function validStair(raw){
      if(raw?.stacked!==true)return null;
      const names=['lowerX','upperX','stairX','entryZ','exitZ','startZ','endZ','width','rise'];
      if(!names.every(k=>Number.isFinite(raw[k]))||!(raw.entryZ<raw.startZ&&raw.startZ<raw.endZ&&raw.endZ<raw.exitZ)||raw.width<=2*R+.2||raw.rise<=0)return null;
      const lower=floorZones.find(q=>q.id===0),upper=floorZones.find(q=>q.id===1),flight=floorZones.find(q=>q.id===2);
      if(!lower||!upper||!flight||!Number.isFinite(lower.y)||!Number.isFinite(upper.y)||Math.abs(upper.y-lower.y-raw.rise)>1e-6)return null;
      if(zoneAt(raw.lowerX,raw.entryZ)!==lower||zoneAt(raw.upperX,raw.exitZ)!==upper||zoneAt(raw.stairX,raw.entryZ)!==flight||zoneAt(raw.stairX,raw.exitZ)!==flight)return null;
      if(raw.stairX-raw.width*.5<flight.minX-1e-7||raw.stairX+raw.width*.5>flight.maxX+1e-7)return null;
      return Object.freeze({...Object.fromEntries(names.map(k=>[k,raw[k]])),stacked:true,lowerY:lower.y,upperY:upper.y});
    }
    const stair=validStair(world.stair);
    function baseY(x,z){const q=zoneAt(x,z);return stair&&q?.id===2?stair.lowerY+stair.rise*clamp((z-stair.startZ)/(stair.endZ-stair.startZ),0,1):num(q?.y,0);}
    function projectedX(x,z){if(!stair)return x;const floor=zoneAt(x,z)?.id;return x-(floor===1?stair.upperX-stair.lowerX:floor===2?stair.stairX-stair.lowerX:0);}
    function physicalDistance(x,z,tx,tz){return Math.hypot(projectedX(tx,tz)-projectedX(x,z),tz-z);}
    function stairLeg(from,to){
      if(!stair||from===to||![0,1,2].includes(from)||![0,1,2].includes(to))return null;
      const up=from===0||(from===2&&to===1),center=from===0?stair.lowerX:from===1?stair.upperX:stair.stairX;
      const next=from===2?(up?1:0):2,other=next===0?stair.lowerX:next===1?stair.upperX:stair.stairX;
      return {from,next,center,shift:other-center,seam:from===0||(from===2&&!up)?stair.entryZ:stair.exitZ,dir:up?1:-1};
    }
    function sameZone(x,z,tx,tz){if(!floorZones.length)return true;const a=zoneAt(x,z);return !!a&&a===zoneAt(tx,tz);}
    const colliders=Object.freeze((world.colliders||[]).filter(b=>Number.isFinite(b.x+b.z+b.w+b.d)&&b.w>0&&b.d>0)
      .map(b=>Object.freeze({l:b.x-b.w*.5,r:b.x+b.w*.5,n:b.z-b.d*.5,f:b.z+b.d*.5})));
    // Pad broad-phase buckets enough to certify an entire short navigation edge.
    const spatial=new Map(),cell=4,indexRadius=NAV_R+.8;
    for(const b of colliders)for(let i=Math.floor((b.l-indexRadius)/cell);i<=Math.floor((b.r+indexRadius)/cell);i++){
      let row=spatial.get(i);if(!row)spatial.set(i,row=new Map());
      for(let j=Math.floor((b.n-indexRadius)/cell);j<=Math.floor((b.f+indexRadius)/cell);j++){
        let list=row.get(j);if(!list)row.set(j,list=[]);list.push(b);
      }
    }
    function blocked(x,z,r=R,ignored=null) {
      if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(r)||r<0)return true;
      const bs=r>indexRadius?colliders:spatial.get(Math.floor(x/cell))?.get(Math.floor(z/cell));if(!bs)return false;
      for(const b of bs){if(b===ignored)continue;const dx=x-clamp(x,b.l,b.r), dz=z-clamp(z,b.n,b.f);if(dx*dx+dz*dz<r*r-1e-10)return true;} return false;
    }
    function lineClear(x,z,tx,tz,r=R,ignored=null){
      if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(tx)||!Number.isFinite(tz)||!Number.isFinite(r)||r<0)return false;
      // Exact swept-circle test (segment distance to a rectangle). Sampling alone can
      // miss a grazed convex corner between samples, particularly while sprinting.
      const dx=tx-x,dz=tz-z,len2=dx*dx+dz*dz,rr=r*r-1e-10;
      if(len2<1e-15)return !blocked(x,z,r,ignored);
      const minx=Math.min(x,tx)-r,maxx=Math.max(x,tx)+r,minz=Math.min(z,tz)-r,maxz=Math.max(z,tz)+r;
      const ix0=Math.floor(Math.min(x,tx)/cell),ix1=Math.floor(Math.max(x,tx)/cell),iz0=Math.floor(Math.min(z,tz)/cell),iz1=Math.floor(Math.max(z,tz)/cell);
      if(r>indexRadius||(ix1-ix0+1)*(iz1-iz0+1)>20){for(const b of colliders)if(b!==ignored&&touches(b,x,z,tx,tz,dx,dz,len2,rr,minx,maxx,minz,maxz))return false;}
      else for(let ix=ix0;ix<=ix1;ix++)for(let iz=iz0;iz<=iz1;iz++){const bs=spatial.get(ix)?.get(iz);if(bs)for(const b of bs)if(b!==ignored&&touches(b,x,z,tx,tz,dx,dz,len2,rr,minx,maxx,minz,maxz))return false;}
      return true;
    }
    const rooms=Object.freeze((world.rooms||[]).filter(r=>Number.isFinite(r.x+r.z+r.w+r.d)&&r.w>0&&r.d>0).map(r=>Object.freeze({...r})));
    const regions=Object.freeze(rooms.map(r=>Object.freeze([r.x-r.w*.5-1e-8,r.z-r.d*.5-1e-8,r.x+r.w*.5+1e-8,r.z+r.d*.5+1e-8])));
    function insideCampus(x,z){if(!regions.length)return true;for(const b of regions)if(x>=b[0]&&z>=b[1]&&x<=b[2]&&z<=b[3])return true;return false;}
    const restrictToRooms=rooms.length&&insideCampus(num(world.spawn?.x),num(world.spawn?.z))&&(world.interactables||[]).every(p=>insideCampus(p.x,p.z));
    function pathClear(x,z,tx,tz,r=R){
      if(!sameZone(x,z,tx,tz)||!lineClear(x,z,tx,tz,r))return false;
      if(restrictToRooms){const n=Math.max(1,Math.ceil(Math.hypot(tx-x,tz-z)/.16));for(let i=1;i<=n;i++)if(!insideCampus(x+(tx-x)*i/n,z+(tz-z)*i/n))return false;}return true;
    }
    // A seam crossing is two exactly swept capsule segments, one on each
    // logical chart. No line test spans the discontinuous chart coordinates.
    // The projected position and eye-height base remain continuous.
    function crossStair(x,z,tx,tz,r=R){
      if(!stair||![x,z,tx,tz,r].every(Number.isFinite)||r<0)return null;
      const from=zoneAt(x,z)?.id,dz=tz-z;
      if(Math.abs(dz)<1e-10)return null;
      const toward=dz>0?1:0,leg=stairLeg(from,from===2?toward:2);
      if(!leg||leg.dir*dz<=0||leg.dir*(z-leg.seam)>1e-9||leg.dir*(tz-leg.seam)<=0)return null;
      const t=(leg.seam-z)/dz;if(t<0||t>1)return null;
      // Radius is the authored aperture clearance. The exact sweeps below
      // already enforce the real rails and adjacent-floor blockers; an extra
      // arbitrary skin here can strand a legally walking capsule beside a rail.
      const sx=x+(tx-x)*t,limit=stair.width*.5-r,otherX=tx+leg.shift;
      if(limit<0||Math.abs(sx-leg.center)>limit||Math.abs(tx-leg.center)>limit||zoneAt(sx,leg.seam)?.id!==from||zoneAt(sx+leg.shift,leg.seam)?.id!==leg.next||zoneAt(otherX,tz)?.id!==leg.next)return null;
      if(!lineClear(x,z,sx,leg.seam,r)||!lineClear(sx+leg.shift,leg.seam,otherX,tz,r))return null;
      return {x:otherX,z:tz,from,next:leg.next,shift:leg.shift,seam:leg.seam};
    }
    function stepOnCharts(x,z,tx,tz){return crossStair(x,z,tx,tz)||((sameZone(x,z,tx,tz)&&lineClear(x,z,tx,tz))?{x:tx,z:tz}:null);}
    // A conservative capsule slide, keeping the previous per-axis fallback and
    // exact swept-rectangle checks. Inputs and geometry are never mutated.
    function slide(x,z,dx,dz){
      if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(dx)||!Number.isFinite(dz)||Math.hypot(dx,dz)>256)return {x,z,blockedX:true,blockedZ:true};
      const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.065));
      let sx=dx/steps,sz=dz/steps,blockedX=false,blockedZ=false;
      for(let i=0;i<steps;i++){
        if(stair){let p=stepOnCharts(x,z,x+sx,z+sz);if(p){x=p.x;z=p.z;continue;}
          p=stepOnCharts(x,z,x+sx,z);if(p){x=p.x;z=p.z;}else{sx=0;blockedX=true;}
          p=stepOnCharts(x,z,x,z+sz);if(p){x=p.x;z=p.z;}else{sz=0;blockedZ=true;}continue;
        }
        if(sameZone(x,z,x+sx,z+sz)&&lineClear(x,z,x+sx,z+sz)){x+=sx;z+=sz;continue;}
        if(sameZone(x,z,x+sx,z)&&lineClear(x,z,x+sx,z))x+=sx;
        else{sx=0;blockedX=true;}
        if(sameZone(x,z,x,z+sz)&&lineClear(x,z,x,z+sz))z+=sz;
        else{sz=0;blockedZ=true;}
      }
      return {x,z,blockedX,blockedZ};
    }
    return Object.freeze({floorZones,rooms,regions,colliders,restrictToRooms,indexRadius,stair,
      zoneAt,baseY,physicalDistance,stairLeg,crossStair,sameZone,blocked,lineClear,insideCampus,pathClear,slide});
  }
  const api=Object.freeze({create});
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.SchoolNavigationGeometry=api;
})(typeof window!=='undefined'?window:globalThis);
