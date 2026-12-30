/* Deterministic path planner over immutable fictional geometry. */
(function(root){
  'use strict';
  const core=root.SchoolMovementCore||(typeof module==='object'&&module.exports?require('./movement-core.js'):null);
  if(!core)throw new Error('Movement core must load before navigation planner');
  const {profile,clamp,num}=core,R=profile.capsuleRadius,NAV_R=R+profile.navigationSkin;
  const navDirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  const forwardDirs=[0,2,4,5],reverseDirs=[1,0,3,2,7,6,5,4];
  const validPoint=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
  const validGoal=m=>!!m&&validPoint(m.point)&&Number.isFinite(m.r)&&m.r>=0&&typeof m.key==='string'&&typeof m.isGoal==='function';
  function create(world,geometry){
    const {floorZones,rooms,regions,colliders,restrictToRooms,indexRadius,zoneAt,sameZone,blocked,pathClear}=geometry;
    let routeMemo=null,workItems=0,searches=0;
    const fields=new Map(),navGrids=new Map(),pending=new Map(),unavailable=new Set();

    function createGridWork(zone,origin){
      if(floorZones.length&&!zone)return null;
      let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
      function include(l,n,r,f){if(![l,n,r,f].every(Number.isFinite))return;left=Math.min(left,l);right=Math.max(right,r);top=Math.min(top,n);bottom=Math.max(bottom,f);}
      if(zone)include(zone.minX,zone.minZ,zone.maxX,zone.maxZ);
      else if(restrictToRooms){for(const r of rooms)include(r.x-r.w/2,r.z-r.d/2,r.x+r.w/2,r.z+r.d/2);}
      else {for(const b of colliders)include(b.l,b.n,b.r,b.f);for(const p of world.interactables||[])include(p.x-2,p.z-2,p.x+2,p.z+2);include(origin.x-4,origin.z-4,origin.x+4,origin.z+4);}
      if(!Number.isFinite(left))return null;
      const dx=right-left+2,dz=bottom-top+2,step=Math.max(.31,Math.sqrt(dx*dz/35000),dx/350,dz/350);
      left=Math.floor((left-.7)/step)*step;top=Math.floor((top-.7)/step)*step;
      const width=Math.ceil((right+.7-left)/step)+1,height=Math.ceil((bottom+.7-top)/step)+1,count=width*height;
      if(count>40000||count<1)return null;
      const free=new Uint8Array(count),links=new Uint8Array(count);
      function pos(i){return {x:left+i%width*step,z:top+Math.floor(i/width)*step};}
      // In an open cell, a disk of radius (capsule + longest edge) bounds every
      // swept edge beginning there. Only narrow cells need an exact rectangle sweep.
      // Cells sharing one convex room also cannot leave it along a straight edge.
      const clearEdge=new Uint8Array(count),roomIndex=restrictToRooms?new Int32Array(count):null;
      const edgeRadius=NAV_R+Math.SQRT2*step;
      function fillCell(i){
        const {x,z}=pos(i);
        if(zone&&zoneAt(x,z)!==zone)return;
        if(roomIndex){
          const room=regions.findIndex(b=>x>=b[0]&&z>=b[1]&&x<=b[2]&&z<=b[3]);
          if(room<0)return;
          roomIndex[i]=room+1;
        }
        if(blocked(x,z,NAV_R))return;
        free[i]=1;
        if(edgeRadius<=indexRadius&&!blocked(x,z,edgeRadius))clearEdge[i]=1;
      }
      // Every edge is validated once. Diagonals cannot squeeze through a blocked corner.
      function connectCell(i){
        if(!free[i])return;
        const x=i%width,z=Math.floor(i/width),a=pos(i);
        for(const k of forwardDirs){const [ox,oz]=navDirs[k],nx=x+ox,nz=z+oz;if(nx<0||nx>=width||nz<0||nz>=height)continue;
          const j=nz*width+nx;if(!free[j])continue;
          if(ox&&oz&&(!free[i+ox]||!free[i+oz*width]))continue;
          if((!clearEdge[i]&&!clearEdge[j])||(roomIndex&&roomIndex[i]!==roomIndex[j])){
            const b=pos(j);if(!pathClear(a.x,a.z,b.x,b.z,NAV_R))continue;
          }
          links[i]|=1<<k;links[j]|=1<<reverseDirs[k];
        }
      }
      const grid={left,top,width,height,count,step,free,links,pos,zone};
      let progress=0;
      function advance(budget){
        const beginning=progress,end=Math.min(2*count,progress+budget);
        for(;progress<end;progress++){
          if(progress<count)fillCell(progress);else connectCell(progress-count);
        }
        return progress-beginning;
      }
      return {grid,advance,get done(){return progress===2*count;},get remaining(){return 2*count-progress;}};

    }
    function keyOf(zone){return zone?.id??'all';}
    function obtain(zone,origin){
      const key=keyOf(zone);
      if(pending.has(key))return pending.get(key);
      const work=createGridWork(zone,origin);
      if(work)pending.set(key,work);
      return work;
    }
    function finish(zone,work,budget){
      const key=keyOf(zone);
      workItems+=work.advance(budget);
      if(work.done){navGrids.set(key,work.grid);pending.delete(key);}
      return work.done;
    }
    function buildGrid(zone,origin){
      const key=keyOf(zone);
      if(navGrids.has(key))return navGrids.get(key);
      const work=obtain(zone,origin);
      if(!work)return null;
      finish(zone,work,work.remaining);
      return work.grid;
    }

    // Incremental preparation has an item budget, not an elapsed-time guess.
    // Cells are filled in identical order to the synchronous fallback before
    // any links are evaluated; no partial grid is ever used for a route.
    function prepare(origin,budget=256){
      const zones=floorZones.length?floorZones:restrictToRooms?[null]:[];
      const start=workItems;
      let left=clamp(Math.floor(num(budget,256)),0,4096);
      if(!origin||!Number.isFinite(origin.x)||!Number.isFinite(origin.z))return {complete:false,ready:navGrids.size,unavailable:unavailable.size,total:zones.length,worked:0};
      for(const zone of zones){
        const key=keyOf(zone);
        if(navGrids.has(key)||unavailable.has(key))continue;
        if(left===0)break;
        const work=obtain(zone,origin);
        if(!work){unavailable.add(key);continue;}
        const n=Math.min(work.remaining,left);
        finish(zone,work,n);left-=n;
      }
      return {complete:zones.every(zone=>navGrids.has(keyOf(zone))||unavailable.has(keyOf(zone))),ready:navGrids.size,
        unavailable:unavailable.size,total:zones.length,worked:workItems-start};
    }

    function directApproach(m,x,z){
      const p=m.point,dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz);if(d<1e-8)return null;
      // Prefer a point just inside the interaction boundary, not the object's centre.
      // Never skip the swept capsule check, even when the centre is visible.
      for(const gap of [Math.max(0,m.r-.22),m.r*.45,0]){const k=Math.max(0,d-gap)/d,px=x+dx*k,pz=z+dz*k;if(k<=1&&m.isGoal(px,pz)&&pathClear(x,z,px,pz,R))return {distance:Math.hypot(px-x,pz-z),next:{x:px,z:pz},length:1,approximate:true};}
      return null;
    }

    function distanceField(m,origin){
      if(!m)return null;let existing=fields.get(m.key);if(existing){fields.delete(m.key);fields.set(m.key,existing);return existing;}
      const g=buildGrid(zoneAt(m.point.x,m.point.z),origin);if(!g)return null;const {count,width,height,step,free,links,pos,left,top}=g;
      const dist=new Float64Array(count),next=new Int32Array(count);dist.fill(Infinity);next.fill(-1);
      // Priority heap ordered by distance. Stale entries are skipped; each field is compact.
      let hi=new Int32Array(128),hv=new Float64Array(128),size=0,poppedId=0,poppedValue=0;
      function push(id,v){
        let a=size++;
        if(a===hi.length){
          const ni=new Int32Array(a*2),nv=new Float64Array(a*2);ni.set(hi);nv.set(hv);hi=ni;hv=nv;
        }
        while(a){const p=(a-1)>>1;if(hv[p]<=v)break;hi[a]=hi[p];hv[a]=hv[p];a=p;}
        hi[a]=id;hv[a]=v;
      }
      function pop(){
        poppedId=hi[0];poppedValue=hv[0];const lastId=hi[--size],lastVal=hv[size];
        if(size){
          let a=0;
          while(a*2+1<size){
            let b=a*2+1;if(b+1<size&&hv[b+1]<hv[b])b++;
            if(hv[b]>=lastVal)break;
            hi[a]=hi[b];hv[a]=hv[b];a=b;
          }
          hi[a]=lastId;hv[a]=lastVal;
        }
      }
      const x0=clamp(Math.floor((m.point.x-m.r-left)/step),0,width-1),x1=clamp(Math.ceil((m.point.x+m.r-left)/step),0,width-1),z0=clamp(Math.floor((m.point.z-m.r-top)/step),0,height-1),z1=clamp(Math.ceil((m.point.z+m.r-top)/step),0,height-1);
      let seeds=0;for(const margin of (m.moving?[.43,.2,0]:[.12,0])){for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;ix++){const i=iz*width+ix;if(!free[i])continue;const p=pos(i);if(m.isGoal(p.x,p.z,margin)){dist[i]=0;next[i]=i;push(i,0);seeds++;}}if(seeds)break;}
      if(seeds){while(size){pop();const i=poppedId,v=poppedValue;if(v!==dist[i])continue;const mask=links[i];for(let k=0;k<8;k++)if(mask&(1<<k)){const [ox,oz]=navDirs[k],j=i+ox+oz*width,nv=v+(k<4?step:Math.SQRT2*step);if(nv+1e-8<dist[j]){dist[j]=nv;next[j]=i;push(j,nv);}}}}
      const f={dist,next,grid:g};searches++;fields.set(m.key,f);if(fields.size>5)fields.delete(fields.keys().next().value);return f;
    }
    function routePoints(m,from,retry=true){
      const f=distanceField(m,from),g=f?.grid;if(!f||!g)return null;const {step,width,height,left,top,pos}=g;
      const x=from.x,z=from.z,cx=Math.round((x-left)/step),cz=Math.round((z-top)/step),{dist,next}=f;
      let best=-1,bestCost=Infinity;
      // Connect the exact character position to a visible lattice point. This also handles
      // hugging a wall, where rounding to the nearest grid coordinate can land inside it.
      for(const size of [2,5]){for(let iz=Math.max(0,cz-size);iz<=Math.min(height-1,cz+size);iz++)for(let ix=Math.max(0,cx-size);ix<=Math.min(width-1,cx+size);ix++){
        const i=iz*width+ix;if(!Number.isFinite(dist[i]))continue;const p=pos(i),cost=Math.hypot(p.x-x,p.z-z)+dist[i];if(cost>bestCost+1e-8)continue;if(pathClear(x,z,p.x,p.z,R)){bestCost=cost;best=i;}
      }if(best>=0)break;}
      if(best<0)return null;
      const raw=[];let i=best;for(let n=0;n<g.count;n++){raw.push(pos(i));const j=next[i];if(j===i)break;if(j<0)return null;i=j;}
      if(!raw.length)return null;if(m.moving&&!m.isGoal(raw[raw.length-1].x,raw[raw.length-1].z)){if(retry){fields.delete(m.key);return routePoints(m,from,false);}return null;}
      // Pull taut line segments while preserving the door clearance. First segment may
      // start right beside a wall; subsequent segments use the full extra clearance.
      const points=[];let origin={x,z},k=0;
      while(k<raw.length){let end=k;const lim=Math.min(raw.length-1,k+55),r=k===0?R:NAV_R;
        for(let j=k+1;j<=lim;j++){if(pathClear(origin.x,origin.z,raw[j].x,raw[j].z,r))end=j;else if(j-end>4)break;}
        if(!pathClear(origin.x,origin.z,raw[end].x,raw[end].z,r))return null;
        points.push(raw[end]);origin=raw[end];k=end+1;
      }return points;
    }
    // A caller provides an exact origin and a goal predicate. No camera or NPC
    // object is retained: one route cursor may follow an actor per planner.
    function findRoute(origin,m){
      if(!validPoint(origin)||!validGoal(m)||!sameZone(origin.x,origin.z,m.point.x,m.point.z))return null;
      const {x,z}=origin;
      if(m.isGoal(x,z)){routeMemo=null;return {distance:0,next:{x,z},length:0,approximate:true};}
      // Keep following the verified polyline instead of repeating string-pulling every
      // 32 cm. A manual detour or a moved destination invalidates this local corridor.
      let memo=routeMemo;
      if(memo&&memo.key===m.key){
        const {points}=memo;
        let i=memo.index,from=i?points[i-1]:memo.start;
        // Only cut a bend when the next segment is physically clear from our exact pose.
        while(i+1<points.length&&Math.hypot(points[i].x-x,points[i].z-z)<.15
          &&pathClear(x,z,points[i+1].x,points[i+1].z,R)){from=points[i++];}
        const to=points[i],dx=to.x-from.x,dz=to.z-from.z;
        const u=clamp(((x-from.x)*dx+(z-from.z)*dz)/(dx*dx+dz*dz||1),0,1);
        const drift=Math.hypot(x-from.x-u*dx,z-from.z-u*dz);
        const remaining=Math.hypot(to.x-x,to.z-z);
        if(drift<.65&&remaining>.008&&(!m.moving||m.isGoal(points[points.length-1].x,points[points.length-1].z))
          &&pathClear(x,z,to.x,to.z,R)){
          memo.index=i;
          return {distance:remaining+memo.tail[i],next:{...to},length:points.length-i,approximate:true};
        }
      }
      routeMemo=null;
      const direct=directApproach(m,x,z);
      if(direct)return direct;
      const points=routePoints(m,origin);
      if(!points?.length)return null;
      const tail=new Float64Array(points.length);
      for(let i=points.length-2;i>=0;i--)
        tail[i]=tail[i+1]+Math.hypot(points[i+1].x-points[i].x,points[i+1].z-points[i].z);
      routeMemo={key:m.key,start:{x,z},points,index:0,tail};
      return {distance:Math.hypot(points[0].x-x,points[0].z-z)+tail[0],next:{...points[0]},length:points.length,approximate:true};
    }
    // Saved pose restoration checks connectivity via the same goal field and
    // swept capsule predicate, not a separately approximated navmesh.
    function canReach(origin,m,gridOrigin=origin){
      if(!validPoint(origin)||!validPoint(gridOrigin)||!validGoal(m)||!sameZone(origin.x,origin.z,m.point.x,m.point.z))return false;
      const field=distanceField(m,gridOrigin),grid=field?.grid;if(!field||!grid)return false;
      const {left,top,step,width,height,pos}=grid,cx=Math.round((origin.x-left)/step),cz=Math.round((origin.z-top)/step);
      for(const size of [2,5])for(let iz=Math.max(0,cz-size);iz<=Math.min(height-1,cz+size);iz++)for(let ix=Math.max(0,cx-size);ix<=Math.min(width-1,cx+size);ix++){
        const i=iz*width+ix;if(!Number.isFinite(field.dist[i]))continue;
        const q=pos(i);if(pathClear(origin.x,origin.z,q.x,q.z,R))return true;
      }
      return false;
    }
    function resetRoute(){routeMemo=null;}
    function invalidateMoving(id){
      for(const k of fields.keys())if(k.startsWith(id+':mobile:'))fields.delete(k);
      resetRoute();
    }
    function dispose(){resetRoute();fields.clear();navGrids.clear();pending.clear();unavailable.clear();}
    function stats(){return {workItems,searches,readyGrids:navGrids.size,pendingGrids:pending.size,fields:fields.size};}
    return Object.freeze({prepare,findRoute,canReach,resetRoute,invalidateMoving,dispose,stats});
  }
  const api=Object.freeze({create});
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.SchoolNavigationPlanner=api;
})(typeof window!=='undefined'?window:globalThis);
