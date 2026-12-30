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
  // Bump whenever the deterministic static grid builder/packing changes.
  const bakeVersion='jutr-grid-rle-3';
  let defaultBaked=root.SchoolNavigationBaked||null;
  if(!defaultBaked&&typeof module==='object'&&module.exports){try{defaultBaked=require('./navigation-baked.js');}catch{}}
  function geometrySignature(g){
    // Exact equality, not a potentially colliding geometry hash. Only explicit
    // authored floors can be baked; origin-dependent fallback grids stay live.
    if(!g.floorZones.length)return null;
    // Collision booleans are independent of collider iteration order. Use
    // numeric tuple order (no locale/machine-dependent sort), but retain floor
    // and region order because overlapping authored regions have precedence.
    const boxes=g.colliders.map(b=>[b.l,b.r,b.n,b.f]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3]);
    const navProfile={capsuleRadius:profile.capsuleRadius,navigationSkin:profile.navigationSkin};
    return JSON.stringify([bakeVersion,navProfile,g.indexRadius,!!g.restrictToRooms,
      g.floorZones.map(q=>[q.id,q.minX,q.maxX,q.minZ,q.maxZ]),boxes,g.restrictToRooms?g.regions:[],g.stair]);
  }
  // Deterministic bounded PackBits-like byte packets: low seven bits are
  // count-1, high bit distinguishes a repeated byte from a literal span.
  function pack(bytes){
    let encoded='',i=0;
    function run(start){let n=1;while(n<128&&start+n<bytes.length&&bytes[start+n]===bytes[start])n++;return n;}
    while(i<bytes.length){const n=run(i);if(n>=3){encoded+=String.fromCharCode(128+n-1,bytes[i]);i+=n;continue;}
      const start=i;i+=n;
      while(i<bytes.length&&i-start<128){const more=run(i);if(more>=3||i-start+more>128)break;i+=more;}
      encoded+=String.fromCharCode(i-start-1);for(let j=start;j<i;j++)encoded+=String.fromCharCode(bytes[j]);
    }
    return root.btoa(encoded);
  }
  function packedReader(text,count){
    // In the worst encodable form each byte has its own literal header.
    if(typeof text!=='string'||count<1||count>40000||text.length>4*Math.ceil(2*count/3))return null;
    let encoded;try{encoded=root.atob(text);}catch{return null;}
    let at=0,left=0,repeated=false,value=0;
    function read(){
      if(!left){if(at>=encoded.length)return -1;const control=encoded.charCodeAt(at++);left=(control&127)+1;repeated=!!(control&128);
        if(repeated){if(at>=encoded.length)return -1;value=encoded.charCodeAt(at++);}
        else if(at+left>encoded.length)return -1;
      }
      left--;return repeated?value:encoded.charCodeAt(at++);
    }
    return {read,done:()=>at===encoded.length&&left===0};
  }
  // Accident/corruption check for the exact packed record, not authentication.
  // Reproducible build check also compares the entire generated file byte-for-byte.
  function checksum(record){
    const text=JSON.stringify([record.id,record.left,record.top,record.width,record.height,record.step,record.free,record.links]);
    let h=0x811c9dc5;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),0x01000193);return (h>>>0).toString(16).padStart(8,'0');
  }
  function create(world,geometry,baked=defaultBaked){
    const {floorZones,rooms,regions,colliders,restrictToRooms,indexRadius,zoneAt,sameZone,blocked,pathClear}=geometry;
    let routeMemo=null,workItems=0,searches=0;
    const fields=new Map(),navGrids=new Map(),pending=new Map(),unavailable=new Set();

    function gridSpec(zone,origin){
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
      return {left,top,width,height,count,step,zone};
    }
    function makeGrid(spec,free=new Uint8Array(spec.count),links=new Uint8Array(spec.count)){
      const {left,top,width,step}=spec;
      function pos(i){return {x:left+i%width*step,z:top+Math.floor(i/width)*step};}
      return {...spec,free,links,pos};
    }
    function createGridWork(zone,origin){
      const spec=gridSpec(zone,origin);if(!spec)return null;
      const grid=makeGrid(spec),{width,height,count,step,free,links,pos}=grid;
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
    let bakedGrids=0;
    const bakedRecords=new Map();
    function loadBaked(data){
      // Exact geometry identity first, before allocating any graph bytes.
      // Keep only small encoded records until the floor is requested or idle-prepared.
      if(!data||data.version!==bakeVersion||!Array.isArray(data.grids)||data.grids.length!==floorZones.length||!floorZones.length||data.signature!==geometrySignature(geometry))return;
      for(const zone of floorZones){const records=data.grids.filter(r=>r?.id===zone.id);if(records.length===1)bakedRecords.set(keyOf(zone),records[0]);}
    }
    loadBaked(baked);
    function createBakedWork(zone,origin,rec){
      const spec=gridSpec(zone,origin);if(!spec||rec.left!==spec.left||rec.top!==spec.top||rec.width!==spec.width||rec.height!==spec.height||rec.step!==spec.step||typeof rec.free!=='string'||typeof rec.links!=='string')return null;
      const cap=4*Math.ceil(2*spec.count/3);if(rec.free.length>cap||rec.links.length>cap||rec.checksum!==checksum(rec))return null;
      const freeReader=packedReader(rec.free,spec.count),linkReader=packedReader(rec.links,spec.count);if(!freeReader||!linkReader)return null;
      const grid=makeGrid(spec),{width,height,count,free,links}=grid;let progress=0,failed=false;
      // Validate reciprocal backward edges against already-decoded neighbors,
      // forward edges against occupancy and boundary/diagonal constraints.
      function validMask(i,mask){
        if(!free[i]&&mask)return false;const x=i%width,z=Math.floor(i/width);
        let expected=0;
        if(x>0&&(links[i-1]&1))expected|=2;
        if(z>0){if(links[i-width]&4)expected|=8;if(x+1<width&&(links[i-width+1]&64))expected|=32;if(x>0&&(links[i-width-1]&16))expected|=128;}
        if((mask&170)!==expected)return false;
        if((mask&1)&&(x+1>=width||!free[i+1]))return false;
        if((mask&4)&&(z+1>=height||!free[i+width]))return false;
        if((mask&16)&&(x+1>=width||z+1>=height||!free[i+1]||!free[i+width]||!free[i+width+1]))return false;
        if((mask&64)&&(x===0||z+1>=height||!free[i-1]||!free[i+width]||!free[i+width-1]))return false;
        return true;
      }
      function advance(budget){
        const beginning=progress,end=Math.min(2*count,progress+budget);
        while(progress<end&&!failed){
          const i=progress++,value=(i<count?freeReader:linkReader).read();
          if(i<count){if(value<0||value>1){failed=true;break;}free[i]=value;if(progress===count&&!freeReader.done())failed=true;}
          else{const j=i-count;if(value<0||!validMask(j,value)){failed=true;break;}links[j]=value;if(progress===2*count&&!linkReader.done())failed=true;}
        }
        return progress-beginning;
      }
      return {grid,baked:true,advance,get failed(){return failed;},get done(){return !failed&&progress===2*count;},get remaining(){return 2*count-progress;}};
    }
    function obtain(zone,origin){
      const key=keyOf(zone);
      if(pending.has(key))return pending.get(key);
      const record=bakedRecords.get(key);let work=null;
      if(record){bakedRecords.delete(key);work=createBakedWork(zone,origin,record);}
      if(!work)work=createGridWork(zone,origin);
      if(work)pending.set(key,work);
      return work;
    }
    function finish(zone,work,budget){
      const key=keyOf(zone),worked=work.advance(budget);
      workItems+=worked;
      if(work.failed)pending.delete(key);
      else if(work.done){navGrids.set(key,work.grid);pending.delete(key);if(work.baked)bakedGrids++;}
      return worked;
    }
    function buildGrid(zone,origin){
      const key=keyOf(zone);
      if(navGrids.has(key))return navGrids.get(key);
      // A structurally corrupt baked record is discarded once; the identical
      // exact builder can finish synchronously, with no partly decoded graph.
      for(let attempt=0;attempt<2;attempt++){
        const work=obtain(zone,origin);if(!work)return null;
        finish(zone,work,work.remaining);if(work.done)return work.grid;if(!work.failed)return null;
      }
      return null;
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
        while(left>0&&!navGrids.has(key)){
          const work=obtain(zone,origin);
          if(!work){unavailable.add(key);break;}
          const n=Math.min(work.remaining,left),worked=finish(zone,work,n);left-=worked;
          if(!work.failed)break;
        }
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
    function dispose(){resetRoute();fields.clear();navGrids.clear();pending.clear();unavailable.clear();bakedRecords.clear();bakedGrids=0;}
    function stats(){return {workItems,searches,readyGrids:navGrids.size,pendingGrids:pending.size,fields:fields.size,bakedGrids};}
    // Used by the reproducible build-time generator only. Refuse to export
    // partial or origin-dependent grids.
    function exportBaked(){
      const signature=geometrySignature(geometry);if(!signature||navGrids.size!==floorZones.length)return null;
      const grids=[];for(const zone of floorZones){const g=navGrids.get(keyOf(zone));if(!g)return null;
        const rec={id:zone.id,left:g.left,top:g.top,width:g.width,height:g.height,step:g.step,free:pack(g.free),links:pack(g.links)};
        grids.push({...rec,checksum:checksum(rec)});
      }
      return {version:bakeVersion,signature,grids};
    }
    return Object.freeze({prepare,findRoute,canReach,resetRoute,invalidateMoving,dispose,stats,exportBaked});
  }
  const api=Object.freeze({create});
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.SchoolNavigationPlanner=api;
})(typeof window!=='undefined'?window:globalThis);
