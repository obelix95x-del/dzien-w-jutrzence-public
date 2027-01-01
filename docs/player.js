/* Jutrzenka — first-person walker. Positive z is forward; velocities are in m/s. */
(function (global) {
  'use strict';
  const PI = Math.PI, TAU = 2*PI, R = .27, EYE = 1.65, SEAT_EYE=1.24, NAV_R=R+.045;
  const walkingSpeed = 3.45, runningSpeed = 5.55, crouchingSpeed=1.65;
  const clamp = (x,l,h) => Math.min(h,Math.max(l,x));
  const num = (x,d=0) => Number.isFinite(x) ? x : d;
  const wrap = a => a>=-PI&&a<=PI?a:Math.atan2(Math.sin(a),Math.cos(a));
  const movement = new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
  function create(canvas,world,options={}) {
    const doc = canvas.ownerDocument || document, win = doc.defaultView || global;
    const listeners = [], keys = new Set(), contacts = new Map(), added = [];
    let vx=0,vz=0,targetYaw=0,targetPitch=0,live=false,dead=false,stickX=0,stickY=0;
    let drag=null, stickId=null, sprintTouch=false,stickKnob=null, locked=false,ignoreUnlock=false, pauseAt=-Infinity,sprintLatched=false;
    let focusActive=true,padIdentity=null,padConnected=false,padReady=false,padMask=0,padSprintLatched=false,inputSource='keyboard',localLookAt=-Infinity;
    let navTarget=null,assistSource=null,assistSpeed=0,assistStall=0,assistMissing=0,assistPadBlocked=false;
    let guideWrap=null,guideButton=null,touchGuidePointer=null,touchGuideKey=null,guideVisualState='';
    function syncGuideControl(){if(!guideButton||!guideWrap)return;const moving=assistSource==='touch',state=(!navTarget?'hidden':moving?'active':'ready');if(guideVisualState===state)return;guideVisualState=state;guideWrap.hidden=!navTarget;guideButton.disabled=!navTarget;guideButton.textContent=moving?'Prowadzę…':'Prowadź';guideButton.setAttribute('aria-pressed',moving?'true':'false');guideButton.setAttribute('aria-label',moving?'Prowadzenie aktywne. Puść, aby się zatrzymać.':'Przytrzymaj, aby iść do wybranego celu. Puść, aby się zatrzymać.');guideButton.style.background=moving?'#376b54':'#234b40e8';}

    function stopAssist(){if(assistSource){vx=vz=0;targetYaw=camera.yaw;targetPitch=camera.pitch;resetViewMotion();syncHeight();}assistSource=null;assistSpeed=assistStall=assistMissing=0;touchGuidePointer=null;touchGuideKey=null;syncGuideControl();}
    function setNavigationTarget(target){const p=target&&(world.interactables||[]).find(q=>q===target||(typeof target==='string'?q.id===target:q.id===target.id));if(p!==navTarget){stopAssist();navTarget=p||null;}syncGuideControl();return !!navTarget;}
    function getNavigationStatus(){return {active:!!assistSource,available:!!navTarget,targetId:navTarget?.id||null,source:assistSource};}
    function startAssist(source){if(!allow())return false;if(!navTarget){options.onToast?.('Wybierz cel w dzienniku, aby skorzystać z prowadzenia.');return false;}if(nearMatches(navTarget)){options.onToast?.('Jesteś na miejscu. Naciśnij E lub użyj przycisku interakcji.');return false;}const via=getFloorTransition(navTarget);if(via&&getNear()===via){options.onToast?.('Schody. Naciśnij E lub użyj przycisku interakcji, aby zmienić piętro.');return false;}stopAssist();assistSource=source;assistSpeed=assistStall=assistMissing=0;vx=vz=0;targetPitch=0;syncGuideControl();return true;}
    function disarmPad(){padReady=false;padMask=0;padSprintLatched=false;}
    function getInputStatus(){return {source:inputSource,gamepadConnected:padConnected,gamepadReady:padReady};}
    function markLocal(source){stopAssist();if(inputSource==='gamepad'){vx=vz=0;}inputSource=source;disarmPad();}
    const settings={sensitivity:1,invertY:false,sprintToggle:false};
    function getSettings(){return {...settings};}
    function setSettings(p={}){if(!p||typeof p!=='object')return getSettings();if(Number.isFinite(p.sensitivity))settings.sensitivity=clamp(p.sensitivity,.25,3);if(typeof p.invertY==='boolean')settings.invertY=p.invertY;if(typeof p.sprintToggle==='boolean'&&p.sprintToggle!==settings.sprintToggle){settings.sprintToggle=p.sprintToggle;sprintLatched=padSprintLatched=false;}return getSettings();}
    setSettings(options.settings||{});
    const camera = {x:0,y:EYE,z:0,pitch:0,yaw:0};let lessonSeat=null,freeSeat=null,toiletPending=null,toiletSeatBlend=0;
    // A very small render-only vertical gait cue. Horizontal capsule coordinates,
    // yaw/pitch, interaction distances and saved pose remain completely independent.
    let motionQuery=null;try{motionQuery=win.matchMedia?.('(prefers-reduced-motion: reduce)')||null;}catch(e){}
    let motionPreference=typeof options.reducedMotion==='boolean'?options.reducedMotion:null,systemReduced=!!motionQuery?.matches,viewPhase=0,viewAmplitude=0,viewOffset=0,jumpTime=-1,jumpLift=0,crouchAmount=0,touchCrouch=false,padCrouch=false,crouchButton=null;
    function reducedMotion(){return motionPreference===null?systemReduced:motionPreference;}
    function resetViewMotion(){viewPhase=viewAmplitude=viewOffset=0;}
    function getReducedMotion(){return {preference:motionPreference,effective:reducedMotion()};}
    function setReducedMotion(value=null){motionPreference=typeof value==='boolean'?value:null;if(reducedMotion()){resetViewMotion();syncHeight();}return getReducedMotion();}
    function updateViewMotion(dt,distance){
      if(reducedMotion()||lessonSeat||freeSeat||!allow()){resetViewMotion();syncHeight();return;}
      if(dt<=0)return;const d=Math.max(0,num(distance)),speed=d/dt,ratio=clamp(speed/walkingSpeed,0,1.55),wanted=Math.min(.028,.018*ratio);
      viewAmplitude+=(wanted-viewAmplitude)*(1-Math.exp(-(d>.0001?12:19)*dt));
      if(d>.0001)viewPhase=(viewPhase+d*TAU/(1.85+.22*ratio))%TAU;
      if(viewAmplitude<.00015){viewAmplitude=0;if(!d)viewPhase=0;}
      viewOffset=Math.sin(viewPhase)*viewAmplitude;syncHeight();
    }

    // The floors are separate fictional walkable meshes, linked exclusively through stairs.
    const floorZones=(world.floorZones||[]).filter(q=>q&&Number.isInteger(q.id)&&[q.minX,q.maxX,q.minZ,q.maxZ].every(Number.isFinite)&&q.maxX>q.minX&&q.maxZ>q.minZ);
    function zoneAt(x,z){return floorZones.find(q=>x>=q.minX-1e-8&&x<=q.maxX+1e-8&&z>=q.minZ-1e-8&&z<=q.maxZ+1e-8)||null;}
    function getFloor(){return zoneAt(camera.x,camera.z)?.id??0;}
    function baseY(x,z){const st=world.stair,q=zoneAt(x,z);if(st&&q?.id===2)return st.rise*clamp(st.stacked?(z-st.startZ)/(st.endZ-st.startZ):(x-st.startX)/(st.endX-st.startX),0,1);return num(q?.y,0);}
    function walkConnected(x,z,tx,tz){if(!floorZones.length)return true;if(!world.stair||world.stair.stacked)return sameZone(x,z,tx,tz);if(!zoneAt(x,z)||!zoneAt(tx,tz))return false;const n=Math.max(1,Math.ceil(Math.hypot(tx-x,tz-z)/.15));for(let i=1;i<n;i++)if(!zoneAt(x+(tx-x)*i/n,z+(tz-z)*i/n))return false;return true;}
    function sameZone(x,z,tx,tz){if(!floorZones.length)return true;const a=zoneAt(x,z);return !!a&&a===zoneAt(tx,tz);}
    function crouchRequested(){return keys.has('KeyC')||keys.has('ControlLeft')||keys.has('ControlRight')||touchCrouch||padCrouch;}
    function clearCrouch(){crouchAmount=0;touchCrouch=padCrouch=false;crouchButton?.setAttribute('aria-pressed','false');}
    function stepCrouch(dt){const target=!freeSeat&&crouchRequested()&&jumpTime<0?1:0;crouchAmount=reducedMotion()?target:clamp(crouchAmount+Math.sign(target-crouchAmount)*Math.min(Math.abs(target-crouchAmount),dt*6.5),0,1);
      const t=freeSeat?.kind==='toilet'?1:0;toiletSeatBlend=reducedMotion()?t:clamp(toiletSeatBlend+Math.sign(t-toiletSeatBlend)*Math.min(Math.abs(t-toiletSeatBlend),dt*4.5),0,1);syncHeight();}
    function syncHeight(){const eye=EYE-.58*crouchAmount+(reducedMotion()?0:viewOffset)+jumpLift;camera.y=baseY(camera.x,camera.z)+(lessonSeat?SEAT_EYE:freeSeat&&freeSeat.kind!=='toilet'?1.19:eye+(1.19-eye)*toiletSeatBlend);}
    // A higher virtual camera hop. Horizontal capsule/obstacles stay unchanged; no jumping over walls.
    function startJump(){if(!allow()||freeSeat||jumpTime>=0||crouchRequested()||crouchAmount>.05)return false;jumpTime=0;jumpLift=0;return true;}
    function clearJump(){jumpTime=-1;jumpLift=0;}
    function stepJump(dt){if(jumpTime<0)return;jumpTime+=dt;const fraction=jumpTime/.86;if(fraction>=1){clearJump();return;}jumpLift=(reducedMotion()?.12:.80)*4*fraction*(1-fraction);}
    function stairLink(item){
      if(!floorZones.length||!item?.id)return null;
      const p=(world.interactables||[]).find(q=>q.id===item.id&&q.kind==='stairs');if(!p||!p.targetId||![p.targetX,p.targetZ,p.targetYaw].every(Number.isFinite))return null;
      const a=zoneAt(p.x,p.z),b=zoneAt(p.targetX,p.targetZ);if(!a||!b||a===b||p.floor!==a.id||p.targetFloor!==b.id)return null;
      const other=(world.interactables||[]).find(q=>q.id===p.targetId&&q.kind==='stairs');if(!other||other.floor!==b.id||other.targetFloor!==a.id||other.targetId!==p.id||zoneAt(other.x,other.z)!==b)return null;
      if(Math.hypot(other.x-p.targetX,other.z-p.targetZ)>3||blocked(p.targetX,p.targetZ))return null;
      return {p,a,b,other};
    }
    function getFloorTransition(target){
      if(world.stair||!target||!floorZones.length)return null;if(typeof target==='string')target=(world.interactables||[]).find(q=>q.id===target);if(!target)return null;
      const pos=getInteractionPosition(target);if(!pos)return null;const here=zoneAt(camera.x,camera.z),there=zoneAt(pos.x,pos.z);if(!here||!there||here===there)return null;
      for(const q of world.interactables||[]){if(q.floor!==here.id||q.targetFloor!==there.id)continue;const link=stairLink(q);if(link&&link.a===here&&link.b===there)return link.p;}return null;
    }
    function useStairs(item){if(world.stair)return false;const link=stairLink(item);if(!allow()||!link||getFloor()!==link.a.id||getNear()!==link.p)return false;clearInput();return setRoom(link.p.targetX,link.p.targetZ,link.p.targetYaw);}

    const colliders=(world.colliders||[]).filter(b=>Number.isFinite(b.x+b.z+b.w+b.d)&&b.w>0&&b.d>0)
      .map(b=>({l:b.x-b.w*.5,r:b.x+b.w*.5,n:b.z-b.d*.5,f:b.z+b.d*.5}));
    const spatial=new Map(),cell=4;
    // Signed integer cells: no string construction per movement sample or route-grid edge.
    function addToCells(map,i,j,value){let row=map.get(i);if(!row)map.set(i,row=new Map());let bucket=row.get(j);if(!bucket)row.set(j,bucket=[]);bucket.push(value);}
    function nearby(map,x,z){return map.get(Math.floor(x/cell))?.get(Math.floor(z/cell));}
    for (const b of colliders) for(let i=Math.floor((b.l-NAV_R)/cell);i<=Math.floor((b.r+NAV_R)/cell);i++) for(let j=Math.floor((b.n-NAV_R)/cell);j<=Math.floor((b.f+NAV_R)/cell);j++){
      addToCells(spatial,i,j,b);
    }
    function blocked(x,z,r=R) {
      const bs=nearby(spatial,x,z);if(!bs)return false;
      for(const b of bs){const dx=x-clamp(x,b.l,b.r), dz=z-clamp(z,b.n,b.f);if(dx*dx+dz*dz<r*r-1e-10)return true;} return false;
    }
    function place(x,z){
      if(!Number.isFinite(x)||!Number.isFinite(z))return false;const zone=zoneAt(x,z);if(floorZones.length&&!zone)return false;
      if(!blocked(x,z)){camera.x=x;camera.z=z;return true;}
      // Closest valid position around inaccessible furniture; do not jump far across campus.
      for(let ring=1;ring<=20;ring++){const d=ring*.16,steps=Math.max(8,Math.ceil(TAU*d/.22));for(let n=0;n<steps;n++){
        const a=n*TAU/steps, px=x+Math.sin(a)*d,pz=z+Math.cos(a)*d;if((!floorZones.length||zoneAt(px,pz)===zone)&&!blocked(px,pz)){camera.x=px;camera.z=pz;return true;}
      }}return false;
    }
    const listen=(el,t,cb,opts)=>{if(!el||!el.addEventListener)return;el.addEventListener(t,cb,opts);listeners.push(()=>el.removeEventListener(t,cb,opts));};
    const motionChanged=e=>{systemReduced=!!e.matches;if(reducedMotion()){resetViewMotion();syncHeight();}};
    if(motionQuery?.addEventListener)listen(motionQuery,'change',motionChanged);else if(motionQuery?.addListener){motionQuery.addListener(motionChanged);listeners.push(()=>motionQuery.removeListener(motionChanged));}
    function stickCenter(){stickX=stickY=0;if(stickKnob)stickKnob.style.transform='translate(0px,0px)';}
    function clear(){stopAssist();clearJump();clearCrouch();resetViewMotion();syncHeight();disarmPad();keys.clear();contacts.clear();stickCenter();stickId=null;drag=null;sprintTouch=sprintLatched=false;vx=vz=0;targetYaw=camera.yaw;targetPitch=camera.pitch;}
    const allow=()=>!dead&&live&&!lessonSeat&&!doc.hidden&&focusActive&&(!options.canInput||options.canInput());
    const now=()=>win.performance?win.performance.now():Date.now();
    function pause(){if(!allow())return;const t=now();if(t-pauseAt<250)return;pauseAt=t;clear();if(options.onPause)options.onPause();}
    function unlock(){if(doc.pointerLockElement===canvas&&doc.exitPointerLock){ignoreUnlock=true;try{doc.exitPointerLock();}catch(e){ignoreUnlock=false;}}}
    function lineClear(x,z,tx,tz,r=R){
      // Exact swept-circle test (segment distance to a rectangle). Sampling alone can
      // miss a grazed convex corner between samples, particularly while sprinting.
      const dx=tx-x,dz=tz-z,len2=dx*dx+dz*dz,rr=r*r-1e-10;
      if(len2<1e-15)return !blocked(x,z,r);
      const minx=Math.min(x,tx)-r,maxx=Math.max(x,tx)+r,minz=Math.min(z,tz)-r,maxz=Math.max(z,tz)+r;
      const pointDist=(px,pz,b)=>{const a=px-clamp(px,b.l,b.r),c=pz-clamp(pz,b.n,b.f);return a*a+c*c;};
      const cornerDist=(px,pz)=>{const t=clamp(((px-x)*dx+(pz-z)*dz)/len2,0,1),a=x+t*dx-px,c=z+t*dz-pz;return a*a+c*c;};
      const test=b=>{
        if(b.r<minx||b.l>maxx||b.f<minz||b.n>maxz)return false;
        if(pointDist(x,z,b)<rr||pointDist(tx,tz,b)<rr)return true;
        if(cornerDist(b.l,b.n)<rr||cornerDist(b.l,b.f)<rr||cornerDist(b.r,b.n)<rr||cornerDist(b.r,b.f)<rr)return true;
        let enter=0,exit=1;
        if(Math.abs(dx)>1e-12){const t1=(b.l-x)/dx,t2=(b.r-x)/dx;enter=Math.max(enter,Math.min(t1,t2));exit=Math.min(exit,Math.max(t1,t2));}else if(x<b.l||x>b.r)return false;
        if(Math.abs(dz)>1e-12){const t1=(b.n-z)/dz,t2=(b.f-z)/dz;enter=Math.max(enter,Math.min(t1,t2));exit=Math.min(exit,Math.max(t1,t2));}else if(z<b.n||z>b.f)return false;
        return enter<=exit;
      };
      const ix0=Math.floor(Math.min(x,tx)/cell),ix1=Math.floor(Math.max(x,tx)/cell),iz0=Math.floor(Math.min(z,tz)/cell),iz1=Math.floor(Math.max(z,tz)/cell);
      if((ix1-ix0+1)*(iz1-iz0+1)>20){for(const b of colliders)if(test(b))return false;}
      else for(let ix=ix0;ix<=ix1;ix++){const row=spatial.get(ix);if(row)for(let iz=iz0;iz<=iz1;iz++){const bs=row.get(iz);if(bs)for(const b of bs)if(test(b))return false;}}
      return true;
    }
    // Teachers are symbolic mobile avatars: only their position in this fictional game
    // changes. The canonical interaction object supplies identity/subject information.
    const actorStationIds=new Set((world.npcs||[]).map(n=>n.id));
    const mobileStation=p=>!!p&&(p.kind==='teacher'||!!p.npcId||actorStationIds.has(p.id));
    function getInteractionPosition(target){
      if(!target)return null;const p=typeof target==='string'?(world.interactables||[]).find(q=>q.id===target):target;if(!p)return null;
      if(mobileStation(p)){const n=npcById.get(p.npcId||p.id);if(!n||!Number.isFinite(n.x)||!Number.isFinite(n.z))return null;
        return {x:n.x,z:n.z,y:num(n.y,baseY(n.x,n.z)),floor:zoneAt(n.x,n.z)?.id??num(n.floor,0),radius:num(p.radius,1.45)};}
      if(!Number.isFinite(p.x)||!Number.isFinite(p.z))return null;return {x:p.x,z:p.z,y:baseY(p.x,p.z),floor:zoneAt(p.x,p.z)?.id??num(p.floor,0),radius:num(p.radius,1.9)};
    }
    function goToInteraction(item){
      if(dead||!item)return false;const p=(world.interactables||[]).find(q=>q===item||q.id===(typeof item==='string'?item:item.id));if(!p)return false;
      if(!mobileStation(p))return setRoom(p.x,p.z,camera.yaw);
      const pos=getInteractionPosition(p),n=npcById.get(p.npcId||p.id);if(!pos||!n)return false;
      // A deliberate optional journal shortcut. Never place the camera in the symbolic
      // avatar or automatically open its dialogue. Prefer a comfortable face-to-face offset.
      const facing=num(n.yaw),count=24,distances=[Math.min(1.25,pos.radius*.9),Math.min(1.1,pos.radius*.78),Math.min(.9,pos.radius*.7),Math.min(.72,pos.radius*.55),Math.min(.55,pos.radius*.42)];
      for(const d of distances)for(let k=0;k<count;k++){const a=facing+(k%2?1:-1)*Math.ceil(k/2)*TAU/count,px=pos.x+Math.sin(a)*d,pz=pos.z+Math.cos(a)*d;
        if(!sameZone(px,pz,pos.x,pos.z)||blocked(px,pz)||!pathClear(px,pz,pos.x,pos.z,R)||getNearAt(px,pz)!==p)continue;
        if(!setRoom(px,pz,Math.atan2(pos.x-px,pos.z-pz)))return false;setNavigationTarget(p);return nearMatches(p);
      }return false;
    }
    function canInteractAt(p,x,z){const pos=getInteractionPosition(p);return !!pos&&sameZone(x,z,pos.x,pos.z)&&Math.hypot(pos.x-x,pos.z-z)<=pos.radius&&lineClear(x,z,pos.x,pos.z,.028);}
    const allStations=world.interactables||[],fixedStations=new Map(),mobileStations=[],empty=[];
    function bucketRadius(map,rec,x,z,r){for(let i=Math.floor((x-r)/cell);i<=Math.floor((x+r)/cell);i++)for(let j=Math.floor((z-r)/cell);j<=Math.floor((z+r)/cell);j++)addToCells(map,i,j,rec);}
    for(let i=0;i<allStations.length;i++){
      const p=allStations[i],mobile=mobileStation(p),r=num(p.radius,mobile?1.45:1.9);
      if(r<0)continue;const rec={p,i,r2:r*r,mobile};
      if(mobile||r>32){mobileStations.push(rec);continue;}
      if(Number.isFinite(p.x)&&Number.isFinite(p.z))bucketRadius(fixedStations,rec,p.x,p.z,r);
    }
    function getNearAt(x,z){
      let item=null,best=Infinity,winner=Infinity;
      function consider(rec){
        const p=rec.p,n=rec.mobile?npcById.get(p.npcId||p.id):p;if(!n)return;
        const dx=n.x-x,dz=n.z-z,d=dx*dx+dz*dz;
        if(d>rec.r2||d>best||(d===best&&rec.i>=winner)||!sameZone(x,z,n.x,n.z)||!lineClear(x,z,n.x,n.z,.028))return;
        item=p;best=d;winner=rec.i; // Ties keep authored order, including moving teachers.
      }
      for(const rec of nearby(fixedStations,x,z)||empty)consider(rec);
      for(const rec of mobileStations)consider(rec);
      return item;
    }

    // Authored furniture seats are separate from walkable navigation. The collision
    // envelope stays solid; seating is a local, reversible camera pose.
    const seats=(world.seats||[]).filter(s=>s&&Number.isFinite(s.x+s.z+s.yaw+s.w+s.d));
    function seatApproaches(s){
      const samples=[];
      for(let j=0;j<16;j++){const a=j*Math.PI/8,dx=Math.sin(a),dz=Math.cos(a);
        for(const d of [.57,.72,.90,1.08]){
          const x=s.x+dx*d,z=s.z+dz*d;
          if(!sameZone(s.x,s.z,x,z)||blocked(x,z))continue;
          if(s.kind==='bench'&&z>s.z+.05)continue;
          samples.push({x,z});break;
        }
      }
      return samples;
    }
    const accessibleSeats=seats.map(s=>({...s,approaches:seatApproaches(s)})).filter(s=>s.approaches.length);
    const seatCells=new Map();
    for(const s of accessibleSeats)bucketRadius(seatCells,s,s.x,s.z,1.45);
    function nearestSeat(x=camera.x,z=camera.z){
      let result=null,best=.56;
      for(const s of nearby(seatCells,x,z)||empty){
        const dx=x-s.x,dz=z-s.z;
        if(dx*dx+dz*dz>1.45*1.45||!sameZone(x,z,s.x,s.z))continue;
        for(const a of s.approaches){const d=Math.hypot(x-a.x,z-a.z);if(d>=best||!lineClear(x,z,a.x,a.z,R))continue;best=d;result={...s,kind:'seat',seatKind:s.kind,label:s.kind==='bench'?'Usiądź na ławce':'Usiądź na krześle',distance:d};}
      }
      return result;
    }
    function sitOnSeat(target){
      if(!allow()||freeSeat||lessonSeat||jumpTime>=0)return false;const nearby=nearestSeat();
      if(!nearby||nearby.id!==target?.id||blocked(camera.x,camera.z))return false;
      const previous=getStandingPose();clear();routeMemo=null;freeSeat={id:nearby.id,previous};
      camera.x=nearby.x;camera.z=nearby.z;camera.yaw=targetYaw=wrap(nearby.yaw);camera.pitch=targetPitch=0;syncHeight();
      options.onToast?.('Siedzisz. Naciśnij E lub F, aby wstać.');return true;
    }
    function leaveFreeSeat(){
      if(!freeSeat)return false;const previous=freeSeat.previous;
      if(freeSeat.kind==='toilet'){
        const seat=freeSeat;freeSeat=null;clear();toiletPending=seat.used?seat.id:null;if(reducedMotion()){toiletSeatBlend=0;syncHeight();}options.onToiletAction?.('stand',seat.id);return true;
      }
      freeSeat=null;clear();
      if(!setRoom(previous.x,previous.z,previous.yaw)){restorePose(previous);return true;}
      camera.pitch=targetPitch=previous.pitch;options.onToast?.('Wstajesz.');return true;
    }
    function getFreeSeat(){return freeSeat?{active:true,id:freeSeat.id,eyeHeight:1.19,...(freeSeat.kind==='toilet'?{kind:'toilet',used:freeSeat.used}:{})}:null;}
    // Generic fixture interaction only; no new station, layout or player relocation.
    function contextToilet(item){
      if(item?.kind!=='toilet')return item;
      const flush=toiletPending===item.id;
      return {...item,kind:flush?'toilet-flush':'toilet-sit',label:flush?'Spłucz wodę':'Usiądź'};
    }
    function sitAtToilet(item){
      const fixture=allStations.find(p=>p.kind==='toilet'&&p.id===item?.id);
      if(!allow()||freeSeat||lessonSeat||jumpTime>=0||!fixture||!canInteractAt(fixture,camera.x,camera.z)||blocked(camera.x,camera.z))return false;
      const previous=getStandingPose();clear();routeMemo=null;toiletPending=null;freeSeat={kind:'toilet',id:fixture.id,used:false,previous};if(reducedMotion()){toiletSeatBlend=1;syncHeight();}
      options.onToiletAction?.('sit',fixture.id);return true;
    }
    function useToilet(){
      if(!allow()||freeSeat?.kind!=='toilet'||freeSeat.used)return false;
      freeSeat.used=true;options.onToiletAction?.('use',freeSeat.id);return true;
    }
    function flushToilet(item){
      const fixture=allStations.find(p=>p.kind==='toilet'&&p.id===item?.id);
      if(!allow()||freeSeat||!fixture||toiletPending!==fixture.id||!canInteractAt(fixture,camera.x,camera.z))return false;
      toiletPending=null;options.onToiletAction?.('flush',fixture.id);return true;
    }
    const teacherTargets=(world.interactables||[]).filter(t=>t.kind==='teacher');
    // A seat's approach point can be closer than the person directly in view.
    function facingTeacher(x,z){
      if(Math.abs(camera.pitch)>.5)return null;
      const sx=Math.sin(camera.yaw),sz=Math.cos(camera.yaw);
      let nearest=null,best=Infinity;
      for(const target of teacherTargets){
        const pos=getInteractionPosition(target);
        if(!pos)continue;
        const dx=pos.x-x,dz=pos.z-z,d=Math.hypot(dx,dz);
        if(d>=best||d>pos.radius||dx*sx+dz*sz<.95*d)continue;
        if(canInteractAt(target,x,z)){nearest=target;best=d;}
      }
      return nearest;
    }
    function getNear(){if(freeSeat)return {id:'stand-up',kind:'stand',label:'Wstań'};const {x,z}=camera;
      if(toiletPending){const pending=allStations.find(p=>p.id===toiletPending&&p.kind==='toilet');if(!pending||!canInteractAt(pending,x,z))toiletPending=null;}
      if(navTarget){const preferred=getFloorTransition(navTarget)||navTarget;if(canInteractAt(preferred,x,z))return contextToilet(preferred);}const teacher=facingTeacher(x,z);
      if(teacher)return teacher;
      const item=getNearAt(x,z),seat=nearestSeat(x,z);const pos=item?getInteractionPosition(item):null;return seat&&(!pos||seat.distance+.18<Math.hypot(pos.x-x,pos.z-z))?seat:contextToilet(item);}
    function nearMatches(target){const near=getNear();return near===target||(target?.kind==='toilet'&&near?.id===target.id&&(near.kind==='toilet-sit'||near.kind==='toilet-flush'));}
    function clearInput(){clear();unlock();}

    // Route planning operates only on the fictional world generated by the game.
    // Build an occupancy lattice lazily; each destination has a reverse distance field.
    // Grid edges and pruned waypoints are checked against the same physical colliders
    // used for walking, with a small additional safety clearance at door corners.
    const navDirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    let routeMemo=null;const fields=new Map(),navGrids=new Map();
    const rooms=(world.rooms||[]).filter(r=>Number.isFinite(r.x+r.z+r.w+r.d)&&r.w>0&&r.d>0);
    const regions=rooms.map(r=>[r.x-r.w*.5-1e-8,r.z-r.d*.5-1e-8,r.x+r.w*.5+1e-8,r.z+r.d*.5+1e-8]);
    function insideCampus(x,z){if(!regions.length)return true;for(const b of regions)if(x>=b[0]&&z>=b[1]&&x<=b[2]&&z<=b[3])return true;return false;}
    const restrictToRooms=rooms.length&&insideCampus(num(world.spawn?.x),num(world.spawn?.z))&&(world.interactables||[]).every(p=>insideCampus(p.x,p.z));
    function freeNav(x,z,zone){return (!floorZones.length||(world.stair&&!world.stair.stacked?!!zoneAt(x,z):zoneAt(x,z)===zone))&&(!restrictToRooms||insideCampus(x,z))&&!blocked(x,z,NAV_R);}
    function pathClear(x,z,tx,tz,r=R){
      if(!walkConnected(x,z,tx,tz)||!lineClear(x,z,tx,tz,r))return false;
      if(restrictToRooms){const n=Math.max(1,Math.ceil(Math.hypot(tx-x,tz-z)/.16));for(let i=1;i<=n;i++)if(!insideCampus(x+(tx-x)*i/n,z+(tz-z)*i/n))return false;}return true;
    }
    function buildGrid(zone){
      if(floorZones.length&&!zone)return null;const gridKey=world.stair&&!world.stair.stacked?'campus':zone?.id??'all';if(navGrids.has(gridKey))return navGrids.get(gridKey);
      let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
      function include(l,n,r,f){if(![l,n,r,f].every(Number.isFinite))return;left=Math.min(left,l);right=Math.max(right,r);top=Math.min(top,n);bottom=Math.max(bottom,f);}
      if(world.stair&&!world.stair.stacked){for(const f of floorZones)include(f.minX,f.minZ,f.maxX,f.maxZ);}else if(zone)include(zone.minX,zone.minZ,zone.maxX,zone.maxZ);
      else if(restrictToRooms){for(const r of rooms)include(r.x-r.w/2,r.z-r.d/2,r.x+r.w/2,r.z+r.d/2);}
      else {for(const b of colliders)include(b.l,b.n,b.r,b.f);for(const p of world.interactables||[])include(p.x-2,p.z-2,p.x+2,p.z+2);include(camera.x-4,camera.z-4,camera.x+4,camera.z+4);}
      if(!Number.isFinite(left))return null;
      const dx=right-left+2,dz=bottom-top+2,step=Math.max(.31,Math.sqrt(dx*dz/35000),dx/350,dz/350);
      left=Math.floor((left-.7)/step)*step;top=Math.floor((top-.7)/step)*step;
      const width=Math.ceil((right+.7-left)/step)+1,height=Math.ceil((bottom+.7-top)/step)+1,count=width*height;
      if(count>40000||count<1)return null;
      const free=new Uint8Array(count),links=new Uint8Array(count);
      function pos(i){return {x:left+i%width*step,z:top+Math.floor(i/width)*step};}
      function index(x,z){const ix=Math.round((x-left)/step),iz=Math.round((z-top)/step);return ix>=0&&ix<width&&iz>=0&&iz<height?iz*width+ix:-1;}
      for(let i=0;i<count;i++){const p=pos(i);free[i]=freeNav(p.x,p.z,zone)?1:0;}
      // Every edge is validated once. Diagonals cannot squeeze through a blocked corner.
      for(let i=0;i<count;i++)if(free[i]){
        const x=i%width,z=Math.floor(i/width),a=pos(i);
        for(const k of [0,2,4,5]){const [ox,oz]=navDirs[k],nx=x+ox,nz=z+oz;if(nx<0||nx>=width||nz<0||nz>=height)continue;
          const j=nz*width+nx;if(!free[j])continue;
          if(ox&&oz&&(!free[i+ox]||!free[i+oz*width]))continue;
          const b=pos(j);if(!pathClear(a.x,a.z,b.x,b.z,NAV_R))continue;
          links[i]|=1<<k;links[j]|=1<<([1,0,3,2,7,6,5,4][k]);
        }
      }
      const grid={left,top,width,height,count,step,free,links,pos,index,zone};navGrids.set(gridKey,grid);return grid;
    }
    function matcher(target){const actual=(world.interactables||[]).find(p=>p===target||target.id!=null&&p.id===target.id);const moving=mobileStation(actual);
      const point=moving?getInteractionPosition(actual):actual||target;if(!point)return null;const r=Math.max(.28,num(point.radius,1.2));
      const isGoal=(x,z,margin=0)=>{const pp=moving?getInteractionPosition(actual):point;return !!pp&&Math.hypot(x-pp.x,z-pp.z)<=r-Math.min(margin,r*.65)&&(!actual||canInteractAt(actual,x,z));};
      // A teacher walks continuously. Share one obstacle field per small spatial bucket,
      // rather than rebuilding the entire walkable lattice on each animation frame.
      const bucket=.44,key=moving?[actual.id,'mobile',Math.floor(point.x/bucket),Math.floor(point.z/bucket),r,point.floor].join(':'):[actual?.id||'',point.x,point.z,r].join(':');
      return {point,r,isGoal,key,moving};
    }
    function directTeacherGoal(m,x,z){
      if(!m.moving)return null;const p=m.point,dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz);if(d<1e-8)return null;
      // Find a genuine interaction point on the visible approach to the teacher, not the
      // avatar's centre. This keeps the player from colliding with room furniture while following.
      for(const gap of [Math.max(0,m.r-.22),m.r*.45,0]){const k=Math.max(0,d-gap)/d,px=x+dx*k,pz=z+dz*k;if(k<=1&&m.isGoal(px,pz)&&pathClear(x,z,px,pz,R))return {distance:Math.hypot(px-x,pz-z),next:{x:px,z:pz},length:1,approximate:true};}
      return null;
    }

    function distanceField(m){
      if(!m)return null;let existing=fields.get(m.key);if(existing){fields.delete(m.key);fields.set(m.key,existing);return existing;}
      const g=buildGrid(zoneAt(m.point.x,m.point.z));if(!g)return null;const {count,width,height,step,free,links,pos,left,top}=g;
      const dist=new Float64Array(count),next=new Int32Array(count);dist.fill(Infinity);next.fill(-1);
      // Priority heap ordered by distance. Stale entries are skipped; each field is compact.
      const hi=[],hv=[];
      function push(id,v){let a=hi.length;hi.push(id);hv.push(v);while(a){const p=(a-1)>>1;if(hv[p]<=v)break;hi[a]=hi[p];hv[a]=hv[p];a=p;}hi[a]=id;hv[a]=v;}
      function pop(){const id=hi[0],v=hv[0],lastId=hi.pop(),lastVal=hv.pop();if(hi.length){let a=0;while(a*2+1<hi.length){let b=a*2+1;if(b+1<hi.length&&hv[b+1]<hv[b])b++;if(hv[b]>=lastVal)break;hi[a]=hi[b];hv[a]=hv[b];a=b;}hi[a]=lastId;hv[a]=lastVal;}return [id,v];}
      const x0=clamp(Math.floor((m.point.x-m.r-left)/step),0,width-1),x1=clamp(Math.ceil((m.point.x+m.r-left)/step),0,width-1),z0=clamp(Math.floor((m.point.z-m.r-top)/step),0,height-1),z1=clamp(Math.ceil((m.point.z+m.r-top)/step),0,height-1);
      let seeds=0;for(const margin of (m.moving?[.43,.2,0]:[.12,0])){for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;ix++){const i=iz*width+ix;if(!free[i])continue;const p=pos(i);if(m.isGoal(p.x,p.z,margin)){dist[i]=0;next[i]=i;push(i,0);seeds++;}}if(seeds)break;}
      if(seeds){while(hi.length){const [i,v]=pop();if(v!==dist[i])continue;const mask=links[i];for(let k=0;k<8;k++)if(mask&(1<<k)){const [ox,oz]=navDirs[k],j=i+ox+oz*width,nv=v+(k<4?step:Math.SQRT2*step);if(nv+1e-8<dist[j]){dist[j]=nv;next[j]=i;push(j,nv);}}}}
      const f={dist,next,grid:g};fields.set(m.key,f);if(fields.size>5)fields.delete(fields.keys().next().value);return f;
    }
    function routePoints(m,retry=true){
      const f=distanceField(m),g=f?.grid;if(!f||!g)return null;const {step,width,height,left,top,pos}=g;
      const x=camera.x,z=camera.z,cx=Math.round((x-left)/step),cz=Math.round((z-top)/step),{dist,next}=f;
      let best=-1,bestCost=Infinity;
      // Connect the exact character position to a visible lattice point. This also handles
      // hugging a wall, where rounding to the nearest grid coordinate can land inside it.
      for(const size of [2,5]){for(let iz=Math.max(0,cz-size);iz<=Math.min(height-1,cz+size);iz++)for(let ix=Math.max(0,cx-size);ix<=Math.min(width-1,cx+size);ix++){
        const i=iz*width+ix;if(!Number.isFinite(dist[i]))continue;const p=pos(i),cost=Math.hypot(p.x-x,p.z-z)+dist[i];if(cost>bestCost+1e-8)continue;if(pathClear(x,z,p.x,p.z,R)){bestCost=cost;best=i;}
      }if(best>=0)break;}
      if(best<0)return null;
      const raw=[];let i=best;for(let n=0;n<g.count;n++){raw.push(pos(i));const j=next[i];if(j===i)break;if(j<0)return null;i=j;}
      if(!raw.length)return null;if(m.moving&&!m.isGoal(raw[raw.length-1].x,raw[raw.length-1].z)){if(retry){fields.delete(m.key);return routePoints(m,false);}return null;}
      // Pull taut line segments while preserving the door clearance. First segment may
      // start right beside a wall; subsequent segments use the full extra clearance.
      const points=[];let origin={x,z},k=0;
      while(k<raw.length){let end=k;const lim=Math.min(raw.length-1,k+55),r=k===0?R:NAV_R;
        for(let j=k+1;j<=lim;j++){if(pathClear(origin.x,origin.z,raw[j].x,raw[j].z,r))end=j;else if(j-end>4)break;}
        if(!pathClear(origin.x,origin.z,raw[end].x,raw[end].z,r))return null;
        points.push(raw[end]);origin=raw[end];k=end+1;
      }return points;
    }
    function getRoute(target){
      if(dead||!target)return null;if(typeof target==='string')target=(world.interactables||[]).find(p=>p.id===target);if(!target)return null;const pos=getInteractionPosition(target);if(!pos)return null;
      const x=camera.x,z=camera.z,across=!world.stair&&!sameZone(x,z,pos.x,pos.z),via=across?getFloorTransition(target):null;
      if(across&&!via)return null;
      let walkTarget=via||target;const st=world.stair,here=getFloor(),there=zoneAt(pos.x,pos.z)?.id??0;
      // Clear the rear landing before turning sideways; otherwise a diagonal route can immediately re-enter the stair seam.
      if(st?.stacked&&here===1&&there===1&&target.kind!=='stairs'&&z>=st.exitZ&&z<st.exitZ+.30&&Math.abs(x-st.upperX)<1.12)return {distance:st.exitZ+.38-z,next:{x,z:st.exitZ+.38},length:1,approximate:true};
      if(st?.stacked&&here!==there){
        const up=here===0||(here===2&&there===1),center=here===2?st.stairX:here===1?st.upperX:st.lowerX;
        const seam=here===0?st.entryZ:here===1?st.exitZ:up?st.exitZ:st.entryZ,dir=up?1:-1;
        const approach={x:center,z:seam-dir*.35};const stepThrough={x:center,z:seam+dir*.32};
        if(Math.hypot(x-approach.x,z-approach.z)<.56&&Math.abs(x-center)<.52&&lineClear(x,z,approach.x,approach.z,R))return {distance:Math.max(.4,Math.hypot(stepThrough.x-x,stepThrough.z-z)),next:stepThrough,length:1,approximate:true,walkingStairs:true};
        walkTarget={id:'stair-route-'+here+'-'+there,x:approach.x,z:approach.z,radius:.35};
      }
      const m=matcher(walkTarget),result=r=>via?{...r,needsStairs:true,via}:r;if(!m)return null;
      if(m.isGoal(x,z)){routeMemo=null;return result({distance:0,next:{x,z},length:0,approximate:true});}
      const direct=directTeacherGoal(m,x,z);if(direct){routeMemo=null;return result(direct);}
      let memo=routeMemo;
      // A walker progressing along an already checked leg needn't rebuild and smooth the
      // complete route every 32 cm. Consume waypoints; moving/off-course targets still replan.
      if(memo&&memo.key===m.key){
        const pts=memo.points;
        while(pts.length>1&&Math.hypot(pts[0].x-x,pts[0].z-z)<.15){memo.x=pts[0].x;memo.z=pts[0].z;pts.shift();}
        if(pts.length){const dx=pts[0].x-memo.x,dz=pts[0].z-memo.z,len=dx*dx+dz*dz;
          const along=len?clamp(((x-memo.x)*dx+(z-memo.z)*dz)/len,0,1):0;
          const ax=x-(memo.x+along*dx),az=z-(memo.z+along*dz);
          if(ax*ax+az*az>.32*.32)memo=null;
        }
      }
      if(!memo||memo.key!==m.key||!memo.points.length||(m.moving&&!m.isGoal(memo.points[memo.points.length-1].x,memo.points[memo.points.length-1].z))||!pathClear(x,z,memo.points[0].x,memo.points[0].z,R)||Math.hypot(memo.points[0].x-x,memo.points[0].z-z)<.15){
        const points=routePoints(m);routeMemo=memo=points?{key:m.key,x,z,points}:null;
      }
      if(!memo)return null;const pts=memo.points;let distance=Math.hypot(pts[0].x-x,pts[0].z-z);for(let n=1;n<pts.length;n++)distance+=Math.hypot(pts[n].x-pts[n-1].x,pts[n].z-pts[n-1].z);
      return result({distance,next:{...pts[0]},length:pts.length,approximate:true});
    }

    function interact(){if(!allow())return null;const item=getNear();if(item?.kind==='stand'){leaveFreeSeat();return item;}if(item?.kind==='seat'){sitOnSeat(item);return item;}if(item?.kind==='toilet-sit'){return sitAtToilet(item)?item:null;}if(item?.kind==='toilet-flush'){return flushToilet(item)?item:null;}if(item&&options.onInteract){clear();unlock();options.onInteract(item);}return item;}
    function reset(){const p=world.spawn||{};if(!setRoom(num(p.x),num(p.z),num(p.yaw)))setRoom(0,0,0);}
    function setRoom(x,z,yaw){if(!place(x,z))return false;lessonSeat=freeSeat=null;toiletPending=null;toiletSeatBlend=0;routeMemo=null;clear();syncHeight();camera.pitch=targetPitch=0;targetYaw=camera.yaw=wrap(num(yaw,camera.yaw));return true;}
    // Explicit user camera shortcut. Change the view only, never the player's
    // position, floor, equipment, saved progression or collision capsule.
    function aimAt(x,y,z){
      if(dead||!focusActive||doc.hidden||options.canInput&&!options.canInput()||![x,y,z].every(Number.isFinite))return false;
      const dx=x-camera.x,dy=y-camera.y,dz=z-camera.z,d=Math.hypot(dx,dz);
      if(d<.05&&Math.abs(dy)<.05)return false;
      stopAssist();
      if(d>=.05)targetYaw=wrap(Math.atan2(dx,dz));
      targetPitch=clamp(Math.atan2(dy,Math.max(d,.001)),-1.03,1.08);
      // Immediate orientation only under the reduced-motion preference.
      if(reducedMotion()){camera.yaw=targetYaw;camera.pitch=targetPitch;}
      return true;
    }
    function getStandingPose(){return {x:camera.x,z:camera.z,yaw:camera.yaw,pitch:camera.pitch};}
    // Save the upright position, never a temporary seated lesson camera.
    function getPose(){return lessonSeat?{...lessonSeat.previous}:freeSeat?{...freeSeat.previous}:getStandingPose();}
    function getLessonSeat(){return lessonSeat?{active:true,itemId:lessonSeat.itemId,roomId:lessonSeat.roomId,eyeHeight:SEAT_EYE}:null;}
    function seatAtLesson(item){
      if(dead||!item||freeSeat)return false;const p=(world.interactables||[]).find(q=>q.kind==='lesson'&&(q===item||q.id===(typeof item==='string'?item:item.id)));if(!p)return false;
      if(lessonSeat){if(lessonSeat.itemId===p.id)return true;leaveLessonSeat();}
      // A seated view is a short camera staging inside the current fictional classroom,
      // not a remote shortcut. It must start from a genuine nearby, visible station.
      const previous=getStandingPose();if(!canInteractAt(p,previous.x,previous.z)||blocked(previous.x,previous.z))return false;
      const room=rooms.filter(q=>Math.abs(p.x-q.x)<=q.w*.5&&Math.abs(p.z-q.z)<=q.d*.5&&(!floorZones.length||q.floor===undefined||q.floor===getFloor())).sort((a,b)=>a.w*a.d-b.w*b.d)[0];
      if(!room||!Number.isFinite(room.yaw))return false;
      const yaw=wrap(room.yaw),fx=Math.sin(yaw),fz=Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
      function suitable(x,z){return Math.abs(x-room.x)<=room.w*.5-.34&&Math.abs(z-room.z)<=room.d*.5-.34&&Math.hypot(x-previous.x,z-previous.z)<=2.65&&canInteractAt(p,x,z)&&!blocked(x,z)&&pathClear(previous.x,previous.z,x,z,R)&&!npcs.some(n=>sameZone(x,z,n.x,n.z)&&Math.hypot(n.x-x,n.z-z)<.58);}
      const candidates=[];for(const back of [1.05,.72,1.4,.35])for(const side of [0,.38,-.38,.76,-.76])candidates.push({x:p.x-fx*back+rx*side,z:p.z-fz*back+rz*side});
      candidates.push({x:previous.x,z:previous.z});let chosen=null;for(const q of candidates)if(suitable(q.x,q.z)){chosen=q;break;}
      if(!chosen)return false;
      clearInput();routeMemo=null;lessonSeat={itemId:p.id,roomId:room.id,previous,started:now(),sawPause:!live||!!doc.hidden||!focusActive||!!(options.canInput&&!options.canInput())};
      camera.x=chosen.x;camera.z=chosen.z;camera.yaw=targetYaw=yaw;camera.pitch=targetPitch=.10;syncHeight();return true;
    }
    function leaveLessonSeat(){
      if(!lessonSeat)return false;const p=lessonSeat.previous;lessonSeat=null;clearInput();routeMemo=null;
      if(!setRoom(p.x,p.z,p.yaw)){restorePose(p);return true;}camera.pitch=targetPitch=clamp(num(p.pitch),-1.03,1.08);return true;
    }
    function restorePose(pose){
      if(dead)return {restored:false,kind:'unavailable',pose:getPose()};lessonSeat=freeSeat=null;toiletPending=null;toiletSeatBlend=0;
      const spawn=world.spawn||{};let sx=num(spawn.x),sz=num(spawn.z),sy=wrap(num(spawn.yaw));
      const fallback=()=>{clearInput();reset();return {restored:false,kind:'spawn',pose:getPose()};};
      if(!pose||!Number.isFinite(pose.x)||!Number.isFinite(pose.z))return fallback();
      const x=pose.x,z=pose.z;let zone=zoneAt(x,z);
      if(floorZones.length){if(!zone){let nearest=Infinity;for(const q of floorZones){const d=Math.hypot(x-clamp(x,q.minX,q.maxX),z-clamp(z,q.minZ,q.maxZ));if(d<nearest&&d<=2.4){nearest=d;zone=q;}}}if(!zone)return fallback();
        if(world.stair?.stacked&&zoneAt(sx,sz)!==zone){const st=world.stair;if(zone.id===1){sx=st.upperX;sz=st.exitZ+.50;sy=0;}else if(zone.id===2){sx=st.stairX;sz=(st.entryZ+st.exitZ)/2;sy=0;}}
        else if(!world.stair&&zoneAt(sx,sz)!==zone){const inbound=(world.interactables||[]).map(stairLink).find(link=>link&&link.b===zone);if(!inbound)return fallback();sx=inbound.p.targetX;sz=inbound.p.targetZ;sy=wrap(inbound.p.targetYaw);}}
      // Explicit bounds prevent corrupt storage from placing the player outside the fictional campus.
      let l=sx-4,r=sx+4,n=sz-4,f=sz+4;
      if(zone){l=zone.minX;r=zone.maxX;n=zone.minZ;f=zone.maxZ;}
      else if(restrictToRooms){l=Infinity;r=-Infinity;n=Infinity;f=-Infinity;for(const b of regions){l=Math.min(l,b[0]);n=Math.min(n,b[1]);r=Math.max(r,b[2]);f=Math.max(f,b[3]);}}
      else {for(const b of colliders){l=Math.min(l,b.l-2);n=Math.min(n,b.n-2);r=Math.max(r,b.r+2);f=Math.max(f,b.f+2);}for(const p of world.interactables||[]){if(Number.isFinite(p.x+p.z)){l=Math.min(l,p.x-2);n=Math.min(n,p.z-2);r=Math.max(r,p.x+2);f=Math.max(f,p.z+2);}}}
      if(x<l-2.4||x>r+2.4||z<n-2.4||z>f+2.4)return fallback();
      let field=null;
      function safe(px,pz){
        if(px<l||px>r||pz<n||pz>f||(floorZones.length&&zoneAt(px,pz)!==zone)||(restrictToRooms&&!insideCampus(px,pz))||blocked(px,pz))return false;
        if(Math.hypot(px-sx,pz-sz)<15&&pathClear(px,pz,sx,sz,R))return true;
        if(!field)field=distanceField(matcher({x:sx,z:sz,radius:.65}));
        const grid=field?.grid;if(!field||!grid)return false;const {left,top,step,width,height,pos}=grid,cx=Math.round((px-left)/step),cz=Math.round((pz-top)/step);
        for(const size of [2,5])for(let iz=Math.max(0,cz-size);iz<=Math.min(height-1,cz+size);iz++)for(let ix=Math.max(0,cx-size);ix<=Math.min(width-1,cx+size);ix++){
          const i=iz*width+ix;if(!Number.isFinite(field.dist[i]))continue;const q=pos(i);if(pathClear(px,pz,q.x,q.z,R))return true;
        }return false;
      }
      let px=x,pz=z,kind='exact';
      if(!safe(px,pz)){let found=false;for(let ring=1;ring<=20&&!found;ring++){const d=ring*.12,steps=Math.max(8,Math.ceil(TAU*d/.16));for(let j=0;j<steps;j++){const a=j*TAU/steps,xx=x+Math.sin(a)*d,zz=z+Math.cos(a)*d;if(safe(xx,zz)){px=xx;pz=zz;found=true;break;}}}if(!found)return fallback();kind='nearby';}
      clearInput();routeMemo=null;camera.x=px;camera.z=pz;syncHeight();camera.yaw=targetYaw=wrap(num(pose.yaw,sy));camera.pitch=targetPitch=clamp(num(pose.pitch,0),-1.03,1.08);
      return {restored:true,kind,pose:getPose()};
    }
    const writable=t=>t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    listen(win,'keydown',e=>{if(e.defaultPrevented||!allow()||writable(e.target)||e.metaKey||e.altKey||e.isComposing)return;
      if(e.code==='KeyC'&&!e.ctrlKey||e.code==='ControlLeft'||e.code==='ControlRight'){e.preventDefault();if(!e.repeat){markLocal('keyboard');keys.add(e.code);}return;}
      if(e.ctrlKey&&!e.code.startsWith('Arrow'))return;
      if(movement.has(e.code)){e.preventDefault();if(!e.repeat||keys.has(e.code))markLocal('keyboard');if(settings.sprintToggle&&e.code.startsWith('Shift')&&!e.repeat&&!keys.has(e.code))sprintLatched=!sprintLatched;if(!e.repeat||keys.has(e.code))keys.add(e.code);return;}
      if(e.code==='KeyF'&&!e.repeat){e.preventDefault();if(freeSeat?.kind==='toilet')useToilet();else if(freeSeat)leaveFreeSeat();else{const s=nearestSeat();if(s)sitOnSeat(s);}return;}
      if(e.code==='Space'){e.preventDefault();if(!e.repeat){markLocal('keyboard');startJump();}return;}
      if(e.code==='KeyG'){e.preventDefault();if(!e.repeat&&!keys.size&&!contacts.size&&stickId===null&&!drag){markLocal('keyboard');startAssist('keyboard');}return;}
      if(e.code==='KeyM'&&!e.repeat&&typeof options.onMap==='function'){e.preventDefault();markLocal('keyboard');clearInput();options.onMap();return;}
      if(e.code==='Escape'){e.preventDefault();if(!e.repeat){markLocal('keyboard');unlock();pause();}return;}
      if(e.code==='KeyE'&&!e.repeat){e.preventDefault();markLocal('keyboard');interact();}
    });
    listen(win,'keyup',e=>{keys.delete(e.code);if(e.code==='KeyG'&&assistSource==='keyboard')stopAssist();});listen(win,'blur',()=>{focusActive=false;clearInput();});listen(win,'focus',()=>{focusActive=true;disarmPad();});
    listen(doc,'visibilitychange',()=>{if(doc.hidden){clear();unlock();}});
    function look(dx,dy,touch=false){if(!allow()||!Number.isFinite(dx+dy))return;if(Math.abs(dx)+Math.abs(dy)>.001){markLocal(touch?'touch':'mouse');localLookAt=now();}const scale=(touch?.0043:.0029)*settings.sensitivity;
      targetYaw=wrap(targetYaw+clamp(dx,-200,200)*scale);targetPitch=clamp(targetPitch-clamp(dy,-180,180)*scale*(settings.invertY?-1:1),-1.03,1.08);}
    listen(canvas,'pointerdown',e=>{if(!allow()||e.button!==0||drag||doc.pointerLockElement===canvas)return;
      if(e.pointerType==='touch'&&stickId===e.pointerId)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse'};markLocal(drag.touch?'touch':'mouse');
      if(canvas.focus)canvas.focus({preventScroll:true});if(canvas.setPointerCapture)try{canvas.setPointerCapture(e.pointerId);}catch(err){}
      if(e.cancelable)e.preventDefault();});
    listen(canvas,'pointermove',e=>{if(!drag||drag.id!==e.pointerId||doc.pointerLockElement===canvas)return;
      look(e.clientX-drag.x,e.clientY-drag.y,drag.touch);drag.x=e.clientX;drag.y=e.clientY;});
    const endDrag=e=>{if(drag&&drag.id===e.pointerId)drag=null;};
    for(const t of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,t,endDrag);
    for(const t of ['pointerup','pointercancel'])listen(win,t,endDrag);
    listen(doc,'mousemove',e=>{if(doc.pointerLockElement===canvas)look(e.movementX,e.movementY);});
    listen(canvas,'dblclick',e=>{if(!allow()||!canvas.requestPointerLock||(e.pointerType&&e.pointerType!=='mouse'))return;
      try{const p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch(err){} });
    listen(doc,'pointerlockchange',()=>{const l=doc.pointerLockElement===canvas;if(locked&&!l&&!ignoreUnlock)pause();locked=l;ignoreUnlock=false;drag=null;if(l&&!allow())unlock();});
    // Pad works without pointer lock. Created controls live only inside the designated touch UI.
    const pad=doc.getElementById&&doc.getElementById('touch-pad');
    if(pad){const dirs=Array.from(pad.querySelectorAll('[data-dir]'));
      function capture(el,e){if(el.setPointerCapture)try{el.setPointerCapture(e.pointerId);}catch(err){} if(e.cancelable)e.preventDefault();}
      if(dirs.length){for(const b of dirs){listen(b,'pointerdown',e=>{if(!allow())return;markLocal('touch');contacts.set(e.pointerId,b.dataset.dir);if(b.dataset.dir==='sprint'&&settings.sprintToggle)sprintLatched=!sprintLatched;capture(b,e);});for(const t of ['pointerup','pointercancel','lostpointercapture'])listen(b,t,e=>contacts.delete(e.pointerId));}for(const t of ['pointerup','pointercancel'])listen(win,t,e=>contacts.delete(e.pointerId));}
      else{
        const ring=doc.createElement('div'), knob=doc.createElement('span'), sprint=doc.createElement('button');stickKnob=knob;
        ring.className='school-thumbstick';ring.setAttribute('role','group');ring.setAttribute('aria-label','Drążek ruchu');ring.title='Przeciągnij kciuk, aby iść';
        ring.style.cssText='position:relative;width:96px;height:96px;box-sizing:border-box;touch-action:none;border-radius:50%;border:1.5px solid #ffffffbf;background:#1736456b;box-shadow:0 3px 14px #102e3540;display:grid;place-items:center;user-select:none;';
        knob.style.cssText='width:40px;height:40px;border-radius:50%;background:#fbf6e8cd;border:2px solid #fff;box-shadow:0 2px 6px #152d3866;pointer-events:none;';
        ring.appendChild(knob);pad.appendChild(ring);added.push(ring);
        sprint.type='button';sprint.textContent='Bieg';sprint.setAttribute('aria-label','Przytrzymaj, aby biec');sprint.style.cssText='position:absolute;left:103px;bottom:2px;min-width:50px;min-height:44px;touch-action:none;user-select:none;border:1px solid #fff;border-radius:20px;background:#1a3e48d9;color:white;font:600 14px system-ui;';
        pad.appendChild(sprint);added.push(sprint);
        function placeStick(e){const rect=ring.getBoundingClientRect(),rx=(e.clientX-rect.left-rect.width*.5)/(rect.width*.40||1),rz=(rect.top+rect.height*.5-e.clientY)/(rect.height*.40||1),len=Math.hypot(rx,rz),a=Math.max(1,len);stickX=rx/a;stickY=rz/a;if(len<.08)stickX=stickY=0;knob.style.transform='translate('+Math.round(stickX*24)+'px,'+Math.round(-stickY*24)+'px)';}
        listen(ring,'pointerdown',e=>{if(!allow()||stickId!==null)return;markLocal('touch');stickId=e.pointerId;capture(ring,e);placeStick(e);});listen(ring,'pointermove',e=>{if(stickId===e.pointerId)placeStick(e);});
        let sprintId=null;listen(sprint,'pointerdown',e=>{if(!allow())return;markLocal('touch');sprintId=e.pointerId;if(settings.sprintToggle)sprintLatched=!sprintLatched;else sprintTouch=true;capture(sprint,e);});
        const releaseStick=e=>{if(stickId===e.pointerId){stickCenter();stickId=null;}};const releaseSprint=e=>{if(sprintId===e.pointerId){sprintId=null;sprintTouch=false;}};
        for(const t of ['pointerup','pointercancel','lostpointercapture']){listen(ring,t,releaseStick);listen(sprint,t,releaseSprint);}
        for(const t of ['pointerup','pointercancel']){listen(win,t,releaseStick);listen(win,t,releaseSprint);}
      }
      // Nested wrapper is deliberately separate from the direct sprint-button styling.
      // It occupies its own row above the entire touch pad (including compact layouts).
      const jumpButton=doc.createElement('button');jumpButton.type='button';jumpButton.textContent='Skok';jumpButton.setAttribute('aria-label','Skok');jumpButton.className='school-jump-btn';jumpButton.style.cssText='position:absolute;left:103px;bottom:52px;min-width:50px;min-height:44px;touch-action:none;border:1px solid white;border-radius:20px;background:#315c6b;color:white;font:650 14px system-ui;';pad.appendChild(jumpButton);added.push(jumpButton);
      listen(jumpButton,'click',e=>{e.preventDefault?.();e.stopPropagation?.();if(allow()){markLocal('touch');startJump();}});
      const crouchWrap=doc.createElement('div');crouchWrap.style.cssText='position:absolute;left:106px;bottom:102px;pointer-events:auto;';
      crouchButton=doc.createElement('button');crouchButton.type='button';crouchButton.textContent='Kucnij';crouchButton.setAttribute('aria-label','Kucnij lub wstań');crouchButton.setAttribute('aria-pressed','false');crouchButton.style.cssText='min-height:44px;padding:0 10px;touch-action:none;border:1px solid white;border-radius:20px;background:#315c6b;color:white;font:650 13px system-ui;';
      crouchWrap.appendChild(crouchButton);pad.appendChild(crouchWrap);added.push(crouchWrap);
      listen(crouchButton,'click',e=>{e.preventDefault();e.stopPropagation();if(allow()){markLocal('touch');touchCrouch=!touchCrouch;crouchButton.setAttribute('aria-pressed',String(touchCrouch));}});
      guideWrap=doc.createElement('div');guideWrap.className='school-guide-wrap';guideWrap.style.cssText='position:absolute;left:0;bottom:calc(100% + 8px);pointer-events:auto;touch-action:none;';
      guideButton=doc.createElement('button');guideButton.className='school-guide-btn';guideButton.type='button';guideButton.style.cssText='box-sizing:border-box;width:104px;min-height:44px;padding:8px 10px;border:1px solid #fffdf5d9;border-radius:20px;box-shadow:0 3px 12px #163c3540;background:#234b40e8;color:#fffdf0;font:650 14px system-ui;touch-action:none;user-select:none;-webkit-touch-callout:none;';
      guideButton.title='Przytrzymaj, aby iść do celu';guideWrap.appendChild(guideButton);pad.appendChild(guideWrap);added.push(guideWrap);
      function layoutGuide(){const short=Number.isFinite(win.innerHeight)&&win.innerHeight<=320&&win.innerWidth>=620;guideWrap.style.left=short?'167px':'0';guideWrap.style.bottom=short?'0':'calc(100% + 8px)';}
      layoutGuide();listen(win,'resize',layoutGuide);syncGuideControl();
      function beginTouchGuide(){if(!allow()||!navTarget||keys.size||contacts.size||stickId!==null||sprintTouch||drag)return false;markLocal('touch');return startAssist('touch');}
      function swallow(e){if(e.cancelable!==false)e.preventDefault?.();e.stopPropagation?.();}
      listen(guideButton,'pointerdown',e=>{swallow(e);if(e.button!==undefined&&e.button!==0||touchGuidePointer!==null||touchGuideKey!==null)return;if(beginTouchGuide()){touchGuidePointer=e.pointerId;capture(guideButton,e);}});
      const finishPointer=e=>{if(touchGuidePointer===null||touchGuidePointer!==e.pointerId)return;swallow(e);stopAssist();};
      for(const t of ['pointerup','pointercancel','lostpointercapture'])listen(guideButton,t,finishPointer);
      // Fallback when pointer capture is unavailable or the pointer is released outside.
      for(const t of ['pointerup','pointercancel'])listen(win,t,finishPointer);
      listen(guideButton,'keydown',e=>{if(e.code!=='Space'&&e.code!=='Enter'&&e.code!=='NumpadEnter')return;swallow(e);if(!e.repeat&&touchGuidePointer===null&&touchGuideKey===null&&beginTouchGuide())touchGuideKey=e.code;});
      const finishKey=e=>{if(touchGuideKey!==null&&touchGuideKey===e.code){swallow(e);stopAssist();}};listen(guideButton,'keyup',finishKey);listen(win,'keyup',finishKey);
      listen(guideButton,'blur',()=>{if(touchGuideKey!==null)stopAssist();});
      listen(guideButton,'click',swallow);listen(guideButton,'contextmenu',e=>{swallow(e);if(assistSource==='touch')stopAssist();});
    }
    const npcs=(world.npcs||[]).map((p,i)=>({id:p.id,name:p.name,role:p.role,color:p.color,kind:p.kind,cohortId:p.cohortId,cohortLabel:p.cohortLabel,staffName:p.staffName,teacherKey:p.teacherKey,subjects:Array.isArray(p.subjects)?p.subjects.slice():undefined,appearance:p.appearance,stageOnly:!!p.stageOnly,concertAudience:!!p.concertAudience,performerRole:p.performerRole,ambientDisabled:!!p.ambientDisabled,x:num(p.x),z:num(p.z),y:p.stageOnly&&Number.isFinite(p.y)?p.y:floorZones.length?baseY(num(p.x),num(p.z)):num(p.y),floor:zoneAt(num(p.x),num(p.z))?.id??num(p.floor,0),yaw:num(p.yaw),stride:i*.87,moving:false,walkPhase:(i*.87)%TAU,walkBlend:0,moveSpeed:0,turning:0}));
    const npcById=new Map(npcs.map(p=>[p.id,p]));
    // NPC trips are local to the invented campus. Unlike the navigation hint's
    // dense distance fields, this planner explores a small sparse lattice on
    // demand in bounded batches. Neither the player pose nor NPC sources change.
    const NPC_R=.19,NPC_STEP=.56;
    const navCaches=new Map();
    function navCache(zone){
      if(!zone)return null;
      let g=navCaches.get(zone.id);if(g)return g;
      const left=zone.minX+.03,top=zone.minZ+.03,width=Math.floor((zone.maxX-left)/NPC_STEP)+1,height=Math.floor((zone.maxZ-top)/NPC_STEP)+1;
      g={zone,left,top,width,height,count:width*height,free:new Map(),edges:new Map()};
      g.pos=k=>({x:left+k%width*NPC_STEP,z:top+Math.floor(k/width)*NPC_STEP});
      g.ok=k=>{if(!g.free.has(k)){const p=g.pos(k);g.free.set(k,zoneAt(p.x,p.z)===zone&&!blocked(p.x,p.z,NPC_R));}return g.free.get(k);};
      navCaches.set(zone.id,g);return g;
    }
    function navSnap(g,p){
      const ix=Math.round((p.x-g.left)/NPC_STEP),iz=Math.round((p.z-g.top)/NPC_STEP);
      let winner=-1,best=Infinity;
      for(let j=Math.max(0,iz-2);j<=Math.min(g.height-1,iz+2);j++)for(let i=Math.max(0,ix-2);i<=Math.min(g.width-1,ix+2);i++){
        const k=j*g.width+i;if(!g.ok(k))continue;const q=g.pos(k),d=Math.hypot(p.x-q.x,p.z-q.z);
        if(d<best&&pathClear(p.x,p.z,q.x,q.z,NPC_R)){winner=k;best=d;}
      }return winner;
    }
    function navLinks(g,k){
      if(g.edges.has(k))return g.edges.get(k);
      const x=k%g.width,z=Math.floor(k/g.width),a=g.pos(k),rows=[];
      for(let i=0;i<8;i++){const [dx,dz]=navDirs[i],ix=x+dx,iz=z+dz;if(ix<0||iz<0||ix>=g.width||iz>=g.height)continue;
        const id=iz*g.width+ix;if(!g.ok(id))continue;
        if(dx&&dz&&(!g.ok(k+dx)||!g.ok(k+dz*g.width)))continue;
        const b=g.pos(id);if(pathClear(a.x,a.z,b.x,b.z,NPC_R))rows.push([id,i<4?NPC_STEP:NPC_STEP*Math.SQRT2]);
      }g.edges.set(k,rows);return rows;
    }
    function navSearch(start,target){
      if(pathClear(start.x,start.z,target.x,target.z,NPC_R))return {step:()=>[target]};
      const zone=zoneAt(start.x,start.z),g=navCache(zone);if(!g||zoneAt(target.x,target.z)!==zone)return null;
      const from=navSnap(g,start),to=navSnap(g,target);if(from<0||to<0)return null;
      const end=g.pos(to),cost=new Map([[from,0]]),prior=new Map(),heap=[];let expanded=0;const limit=world.concertHall&&g.zone.id===0?Math.min(g.count,16000):3600;
      const heuristic=k=>{const p=g.pos(k);return Math.hypot(p.x-end.x,p.z-end.z)*1.09;};
      function push(id,c){const row={id,c,rank:c+heuristic(id)};heap.push(row);let a=heap.length-1;while(a){const b=(a-1)>>1;if(heap[b].rank<=row.rank)break;heap[a]=heap[b];a=b;}heap[a]=row;}
      function pop(){const a=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1].rank<heap[j].rank)j++;if(heap[j].rank>=last.rank)break;heap[i]=heap[j];i=j;}heap[i]=last;}return a;}
      push(from,0);
      function route(){
        const raw=[target];let k=to;
        for(let i=0;i<g.count;i++){raw.push(g.pos(k));if(k===from)break;k=prior.get(k);if(k===undefined)return null;}raw.reverse();
        // Keep only segments with exact swept disk visibility. Bound the lookahead.
        const out=[];let p=start,i=0;
        while(i<raw.length){let j=i;
          if(!pathClear(p.x,p.z,raw[j].x,raw[j].z,NPC_R))return null;
          for(let n=i+1;n<Math.min(raw.length,i+16);n++){if(pathClear(p.x,p.z,raw[n].x,raw[n].z,NPC_R))j=n;else if(n-j>3)break;}
          out.push(raw[j]);p=raw[j];i=j+1;
        }return out;
      }
      return {step(budget){
        while(budget-->0&&heap.length&&expanded<limit){const {id,c}=pop();if(c!==cost.get(id))continue;expanded++;if(id===to)return route();
          for(const [j,d] of navLinks(g,id)){const next=c+d;if(next+1e-8<(cost.get(j)??Infinity)){cost.set(j,next);prior.set(j,id);push(j,next);}}
        }return heap.length&&expanded<limit?undefined:null;
      }};
    }
    function unitSeed(id){let n=2166136261;for(const c of String(id))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0||1;}
    function rnd(w){let n=w.seed;n^=n<<13;n^=n>>>17;n^=n<<5;w.seed=n>>>0||1;return w.seed/4294967296;}
    let planning=null,plannerTick=0,plannerCursor=0;
    function mobileKind(p){return p.kind==='teacher'||/^nauczyciel/.test(String(p.role||'').toLowerCase())?'teacher':p.kind==='adult'||/opiekun/.test(String(p.role||'').toLowerCase())?'staff':'student';}
    const walkers=(world.npcs||[]).map((p,i)=>{
      const route=[{x:num(p.x),z:num(p.z)},...(p.waypoints||[]).filter(q=>Number.isFinite(q.x)&&Number.isFinite(q.z))],dynamic=route.length>1&&!!zoneAt(p.x,p.z);
      const w={route:dynamic?[]:route,defaultRoute:route,routeKey:'default',index:route.length>1?1:0,dir:1,speed:clamp(num(p.speed,.58+(i%4)*.105),.35,1.2),wait:.35+(i%5)*.49,speedNow:0,legDistance:0,
        dynamic,baseDynamic:dynamic,kind:mobileKind(p),seed:unitSeed(p.id||i),goal:null,portal:null,crossing:false,request:0,recent:[],settled:0,stuck:0,home:route[0],lessonRoute:null};
      if(dynamic){w.wait=.4+2.2*rnd(w);w.speed=clamp(w.speed*(.9+.20*rnd(w)),.38,1.2);}return w;
    });
    let teachingSubject=null;
    function invalidateNPC(w){w.request++;w.route=[];w.index=1;w.goal=null;w.venueLeg=false;w.portal=null;w.crossing=false;w.speedNow=0;w.stuck=0;w.legDistance=0;}
    // Optional fictional celebration. Pedestrians walk to separate reserved landing
    // spots using the same obstacle-checked planner; only the animation flag changes
    // on arrival. No player coordinates, lesson logic or save records are changed.
    let partyActive=false,partyDanceEnabled=true,partySlots=null,partyBpm=124;
    const hall=world.concertHall;
    const gym=rooms.find(r=>r.id===hall?.roomId)||rooms.find(r=>r.id==='ruch')||rooms.find(r=>r.subject==='pe'&&(!r.floor||r.floor===0));
    const danceBounds=hall?.dance;
    const assemblyGuest=(n,i)=>n.kind==='student'&&!walkers[i].baseDynamic&&String(n.id||'').startsWith('apel-uczen-');
    function eventRole(n,w,i){
      if(n.stageOnly||n.concertAudience||n.ambientDisabled)return null;
      if(hall&&n.id==='canteen-worker')return 'canteenHost';
      if(hall&&n.kind==='teacher'&&/dyrektor/i.test(n.role||''))return 'director';
      if(hall)return w.kind==='student'?'dance':'watch';
      return assemblyGuest(n,i)||(w.baseDynamic&&w.kind==='student')?'dance':null;
    }
    function onDanceFloor(p){
      if(!gym||(gym.floor??0)!==p.floor)return false;
      if(danceBounds)return p.x>=danceBounds.minX-.1&&p.x<=danceBounds.maxX+.1&&p.z>=danceBounds.minZ-.1&&p.z<=danceBounds.maxZ+.1;
      return Math.abs(p.x-gym.x)<gym.w/2-.20&&Math.abs(p.z-gym.z)<gym.d/2-.20;
    }
    function getPartySlots(){
      if(partySlots)return partySlots;partySlots=[];if(!gym)return partySlots;
      const zone=zoneAt(gym.x,gym.z);if(!zone)return partySlots;
      const unit=hall?1.32:1.12,xMax=gym.w/2-.86,zMax=gym.d/2-.86;
      const centerX=danceBounds?(danceBounds.minX+danceBounds.maxX)*.5:gym.x,centerZ=danceBounds?(danceBounds.minZ+danceBounds.maxZ)*.5:gym.z;
      const halfX=danceBounds?(danceBounds.maxX-danceBounds.minX)*.5-.62:xMax,halfZ=danceBounds?(danceBounds.maxZ-danceBounds.minZ)*.5-.62:zMax;
      for(let dx=-Math.floor(halfX/unit)*unit;dx<=halfX;dx+=unit)for(let dz=-Math.floor(halfZ/unit)*unit;dz<=halfZ;dz+=unit){
        const q={x:centerX+dx,z:centerZ+dz};
        if(zoneAt(q.x,q.z)!==zone||blocked(q.x,q.z,.48))continue;
        if(npcs.some((n,i)=>!walkers[i].dynamic&&n.floor===zone.id&&Math.hypot(n.x-q.x,n.z-q.z)<1.02))continue;
        partySlots.push(q);
      }
      return partySlots;
    }
    function partySlot(p,w,i){
      const old=w.partyGoal,choices=getPartySlots().filter(q=>{
        if(old===q)return false;
        return !walkers.some((other,j)=>j!==i&&other.partyGoal===q)
          && !npcs.some((other,j)=>j!==i&&other.floor===(gym?.floor??0)&&Math.hypot(other.x-q.x,other.z-q.z)<.62);
      });
      if(!choices.length)return old||null;
      // Gather into distinct columns in front of the fictional stage, not near
      // the walls of the large venue. The slot stays reserved across floors.
      const here=zoneAt(p.x,p.z),there=zoneAt(gym.x,gym.z),cx=danceBounds?(danceBounds.minX+danceBounds.maxX)*.5:gym.x,cz=danceBounds?(danceBounds.minZ+danceBounds.maxZ)*.5:gym.z;
      choices.sort((a,b)=>{const dist=q=>hall?(w.partyMode==='watch'?Math.hypot(Math.abs(q.x-cx)-7.2,q.z-cz):Math.hypot((q.x-cx)*1.1,q.z-cz)):here===there?Math.hypot(p.x-q.x,p.z-q.z):Math.hypot(gym.x-q.x,gym.z-q.z);return dist(a)-dist(b);});
      return choices[Math.min(choices.length-1,Math.floor(rnd(w)*Math.min(3,choices.length)))];
    }
    function eventGoal(p,w,i){
      if(w.partyMode==='dance'||w.partyMode==='watch')return partySlot(p,w,i);
      const q=hall?.performers?.[w.partyMode];return q&&zoneAt(q.x,q.z)&&!blocked(q.x,q.z,NPC_R)?q:null;
    }
    function setPartyActive(active,bpm=124){
      const tempo=Number.isFinite(bpm)?clamp(bpm,70,170):124;
      active=!!active&&!!gym&&!dead;
      if(tempo!==partyBpm){
        partyBpm=tempo;if(partyActive)for(let i=0;i<npcs.length;i++)if(eventRole(npcs[i],walkers[i],i))npcs[i].danceBpm=tempo;
      }
      if(active===partyActive)return 0;partyActive=active;if(!active&&digitalShowCue)clearDigitalShowCue('idle');
      let changed=0;
      for(let i=0;i<npcs.length;i++){const p=npcs[i],w=walkers[i],role=eventRole(p,w,i);
        if(!role)continue;
        if(!hall&&assemblyGuest(p,i)){p.dancing=partyActive&&partyDanceEnabled&&onDanceFloor(p);p.danceBpm=partyBpm;changed++;continue;}
        if(active){
          if(!Number.isFinite(w.normalSpeed))w.normalSpeed=w.speed;
          w.dynamic=true;w.returnHome=false;w.partyMode=role;
          w.speed=Math.min(1.2,Math.max(w.speed,1.10+(i%3)*.035));w.partyGoal=eventGoal(p,w,i);w.partyAttempts=0;
        }else{
          w.partyGoal=null;w.partyAttempts=0;w.partyMode=null;w.returnHome=!w.baseDynamic;
          if(w.baseDynamic){if(Number.isFinite(w.normalSpeed))w.speed=w.normalSpeed;w.normalSpeed=null;}
        }
        p.partyPresent=false;p.partyRole=active?role:null;p.dancing=false;p.danceBpm=partyBpm;invalidateNPC(w);w.wait=.1+rnd(w)*(active?1.05:2.2);changed++;
      }
      return changed;
    }
    function setPartyDancing(playing){
      const on=!!playing;if(on===partyDanceEnabled)return false;partyDanceEnabled=on;
      for(let i=0;i<npcs.length;i++){const p=npcs[i],w=walkers[i];if(p.partyPresent&&w.partyMode==='dance')p.dancing=on;else if(!hall&&assemblyGuest(p,i))p.dancing=on&&partyActive&&onDanceFloor(p);}
      return true;
    }
    function setTeachingSubject(subject){
      subject=typeof subject==='string'&&subject.length>0&&subject.length<80?subject:null;if(dead||subject===teachingSubject)return 0;teachingSubject=subject;
      let changed=0;
      for(let i=0;i<npcs.length;i++){const source=world.npcs[i],n=npcs[i],w=walkers[i];if(n.kind!=='teacher'||!w.dynamic)continue;
        const teaches=!!subject&&Array.isArray(source.subjects)&&source.subjects.includes(subject);
        const alternate=teaches&&Array.isArray(source.subjectRoutes?.[subject])?source.subjectRoutes[subject]:null,key=teaches?'subject:'+subject:'default';
        if(w.routeKey===key)continue;
        const route=alternate?alternate.map(q=>({x:q?.x,z:q?.z})):w.defaultRoute;
        if(!route.length||route.some(q=>!Number.isFinite(q.x)||!Number.isFinite(q.z)||!zoneAt(q.x,q.z)||blocked(q.x,q.z,NPC_R)))continue;
        w.routeKey=key;w.lessonRoute=teaches?route:null;n.teachingSubject=teaches?subject:null;
        // Switching lessons changes a destination, never the character's position,
        // heading, gait phase, or an active player navigation target.
        if(!partyActive||!w.partyMode){invalidateNPC(w);w.wait=.2+rnd(w)*1.5;}changed++;
      }return changed;
    }
    function goalKey(p){return Math.round(p.x/1.35)+':'+Math.round(p.z/1.35);}
    function chooseNPCGoal(p,w,i){
      if(w.returnHome)return w.home;
      if(partyActive&&w.partyMode){
        if(!w.partyGoal||(w.partyAttempts||0)>=3){w.partyGoal=eventGoal(p,w,i);w.partyAttempts=0;}
        w.partyAttempts=(w.partyAttempts||0)+1;
        if(w.partyGoal)return w.partyGoal;
      }
      const lesson=w.lessonRoute,anchor=lesson?lesson[Math.floor(rnd(w)*lesson.length)]:w.home,zone=zoneAt(anchor.x,anchor.z);
      if(!zone)return null;
      const r=lesson?2.45:w.kind==='teacher'?8.1:w.kind==='staff'?13.5:15.5;
      const options=[];
      function add(q,bias=1){
        if(!q||zoneAt(q.x,q.z)!==zone||blocked(q.x,q.z,NPC_R)||(!lesson&&Math.hypot(q.x-anchor.x,q.z-anchor.z)>r+1))return;
        if(Math.hypot(q.x-p.x,q.z-p.z)<(lesson?1.05:2.05))return;
        const key=goalKey(q);if(w.recent.includes(key)||options.some(g=>g.key===key))return;
        // Don't choose an occupied endpoint or one already reserved by another trip.
        for(let j=0;j<npcs.length;j++){if(j===i)continue;const n=npcs[j],goal=walkers[j].goal;
          if(n.floor===zone.id&&Math.hypot(n.x-q.x,n.z-q.z)<.60||goal&&Math.hypot(goal.x-q.x,goal.z-q.z)<.82)return;
        }
        options.push({x:q.x,z:q.z,key,bias});
      }
      const authored=lesson||w.defaultRoute;for(const q of authored)add(q,lesson?3:1.6);
      // Sample actual collision-free points, not imaginary doors. Home areas keep
      // teachers discoverable, while students and cleaners can take longer routes.
      for(let j=0;j<20;j++){
        const angle=rnd(w)*TAU,range=(lesson?.35:2.2)+rnd(w)*(r-(lesson?.35:2.2));
        const q={x:anchor.x+Math.sin(angle)*range,z:anchor.z+Math.cos(angle)*range};add(q,lesson?1.4:1);
      }
      if(!options.length){if(w.recent.length>1){w.recent.shift();}return null;}
      let cursor=rnd(w)*options.reduce((sum,g)=>sum+g.bias,0);
      for(const q of options){cursor-=q.bias;if(cursor<=0)return q;}return options[options.length-1];
    }
    function localNPCGoal(p,w){
      const goal=w.goal,here=zoneAt(p.x,p.z),there=zoneAt(goal?.x,goal?.z),st=world.stair;
      if(!goal||!here||!there)return null;
      if(here===there){
        const gate=hall?.gate;
        if(gate&&here.id===0){
          const lane=gate.x+((w.seed%3)-1)*.52;
          if(p.z<gate.z+.25&&goal.z>gate.z+1.1)return {target:{x:lane,z:gate.z+1.05},portal:null,venueLeg:true};
          if(p.z>gate.z+.80&&goal.z<gate.z-.25)return {target:{x:lane,z:gate.z-.65},portal:null,venueLeg:true};
          if(partyActive&&(w.partyMode==='director'||w.partyMode==='canteenHost')&&p.z>=gate.z&&p.z<76.0&&goal.z>76){
            // Walk around the parkiet rather than through the standing/dancing crowd.
            // The broad side aisle then leads directly to the existing front-stage spot.
            const side=w.partyMode==='director'?-11.6:11.6;
            const q=p.z<56.25?{x:hall.entry.x,z:56.7}:p.z<63.1&&Math.abs(p.x-side)>.45?{x:side,z:61.5}:{x:side,z:76.15};
            if(!blocked(q.x,q.z,NPC_R))return {target:q,portal:null,venueLeg:true};
          }
        }
        return {target:goal,portal:null};
      }
      if(!st?.stacked)return null;
      const up=here.id===0||(here.id===2&&there.id===1);
      const center=here.id===0?st.lowerX:here.id===1?st.upperX:st.stairX;
      const seam=here.id===0?st.entryZ:here.id===1?st.exitZ:up?st.exitZ:st.entryZ,dir=up?1:-1;
      // Keep opposite flows on separate halves of each landing. A crossing
      // starts only once the pedestrian has lined up on the correct side.
      let lane=center+dir*.54;
      if(Math.abs(p.z-seam)<.6&&Math.abs(p.x-center)<1.02){
        // Two actors can arrive abreast. Continue in the open part of the
        // landing instead of converging on one point before the first step.
        const other=npcs.find(n=>n!==p&&n.floor===p.floor&&Math.abs(n.z-seam)<.6&&Math.abs(n.x-p.x)<.55);
        if(other)lane=center+clamp(p.x-center+Math.sign(p.x-other.x)*.18,-.99,.99);
      }
      const closeToSeam=dir*(p.z-seam)>=-.47&&Math.abs(p.x-lane)<.27;
      const target={x:lane,z:seam-dir*.30};
      const portal={dir,seam,center,lane,to:here.id===2?(up?1:0):2,shift:here.id===0?st.stairX-st.lowerX:here.id===1?st.stairX-st.upperX:up?st.upperX-st.stairX:st.lowerX-st.stairX};
      const immediateCross=closeToSeam&&lineClear(p.x,p.z,lane,seam,NPC_R);
      return {target,portal,immediateCross};
    }
    function planner(dt){
      plannerTick+=dt;if(plannerTick<.025)return;plannerTick=0;
      if(planning){
        const {w,p,request,search,portal,venueLeg}=planning;if(w.request!==request||!w.goal){planning=null;return;}
        const result=search.step(96);if(result===undefined)return;
        planning=null;
        if(!result?.length){w.recent.push(goalKey(w.goal));if(w.recent.length>4)w.recent.shift();invalidateNPC(w);w.wait=.5+1.6*rnd(w);return;}
        w.route=[{x:p.x,z:p.z},...result];w.index=1;w.dir=1;w.portal=portal;w.venueLeg=!!venueLeg;w.legDistance=0;w.stuck=0;return;
      }
      for(let count=0;count<walkers.length;count++){
        const i=plannerCursor++%walkers.length,p=npcs[i],w=walkers[i];
        if(!w.dynamic||w.wait>0||w.route.length>1||w.crossing||p.dancing||p.celebrating||partyActive&&p.partyPresent)continue;
        if(p.kind==='teacher'&&Math.hypot(p.x-camera.x,p.z-camera.z)<.95&&sameZone(p.x,p.z,camera.x,camera.z))continue;
        w.goal??=chooseNPCGoal(p,w,i);if(!w.goal){w.wait=1.2+3*rnd(w);return;}
        const local=localNPCGoal(p,w);if(!local){invalidateNPC(w);w.wait=6+3*rnd(w);return;}
        if(local.immediateCross){w.portal=local.portal;w.crossing=true;w.route=[{x:p.x,z:p.z},{x:local.portal.lane,z:local.portal.seam+local.portal.dir*.31}];w.index=1;w.dir=1;w.legDistance=0;w.stuck=0;return;}
        const search=navSearch(p,local.target);if(!search){w.recent.push(goalKey(w.goal));if(w.recent.length>4)w.recent.shift();invalidateNPC(w);w.wait=.7+1.4*rnd(w);return;}
        planning={w,p,request:w.request,search,...local};return;
      }
    }
    function finishNPCTrip(p,w){
      if(w.venueLeg){w.route=[];w.index=1;w.venueLeg=false;w.speedNow=0;w.wait=.07;return;}
      if(w.portal&&!w.crossing){
        w.crossing=true;w.route=[{x:p.x,z:p.z},{x:w.portal.lane??w.portal.center,z:w.portal.seam+w.portal.dir*.31}];w.index=1;return;
      }
      if(partyActive&&w.partyMode&&w.partyGoal===w.goal&&(w.partyMode!=='dance'||onDanceFloor(p))){
        p.partyPresent=true;p.dancing=partyDanceEnabled&&w.partyMode==='dance';w.partyAttempts=0;invalidateNPC(w);w.wait=0;w.settled++;return;
      }
      if(w.returnHome&&w.goal===w.home){w.returnHome=false;w.dynamic=w.baseDynamic;if(Number.isFinite(w.normalSpeed))w.speed=w.normalSpeed;w.normalSpeed=null;invalidateNPC(w);return;}
      if(w.goal){w.recent.push(goalKey(w.goal));if(w.recent.length>4)w.recent.shift();}
      invalidateNPC(w);w.settled++;w.wait=(w.lessonRoute?7:2.4)+rnd(w)*(w.lessonRoute?14:7.6);
    }
    function portalMove(p,w,i,xx,zz){
      const q=w.portal;if(!w.crossing||!q)return false;
      const cross=q.dir*(zz-q.seam)>0&&q.dir*(p.z-q.seam)<=0;if(!cross)return false;
      const t=(q.seam-p.z)/(zz-p.z),x=p.x+t*(xx-p.x),dest=xx+q.shift;
      if(Math.abs(x-q.center)>world.stair.width*.5-NPC_R-.12||zoneAt(dest,zz)?.id!==q.to||!lineClear(p.x,p.z,x,q.seam,NPC_R)||!lineClear(x+q.shift,q.seam,dest,zz,NPC_R))return false;
      for(let j=0;j<npcs.length;j++){const n=npcs[j];if(j!==i&&n.floor===q.to&&Math.hypot(n.x-dest,n.z-zz)<.48)return 'wait';}
      p.x=dest;p.z=zz;p.floor=q.to;p.y=baseY(dest,zz);w.route=[];w.index=1;w.portal=null;w.crossing=false;w.speedNow=0;w.stuck=0;w.wait=.13;return true;
    }
    function roomToMove(p,i,x,z){
      const close=.47*.47;
      // The player remains free to move (no NPC collision added to player physics),
      // but pedestrians don't intentionally approach through the player's camera.
      const cd=(x-camera.x)**2+(z-camera.z)**2;
      if(cd<close&&cd<(p.x-camera.x)**2+(p.z-camera.z)**2-1e-8&&sameZone(p.x,p.z,camera.x,camera.z))return false;
      for(let j=0;j<npcs.length;j++){if(i===j)continue;const q=npcs[j];if(q.floor!==p.floor)continue;const dx=x-q.x,dz=z-q.z,d=dx*dx+dz*dz;
        if(d<close&&d<(p.x-q.x)**2+(p.z-q.z)**2-1e-8)return false;
      }
      return true;
    }
    // A short, purely fictional stage-art cue. The actual character walks from
    // his existing apron position to the decorative unit; no player pose,
    // school geometry, destructive effect, physical control or machinery changes.
    let digitalShowCue=null,digitalShowResult='idle';
    function getDigitalShowCueStatus(){
      const cue=digitalShowCue;return {active:!!cue,ready:!!cue?.ready&&cue.phase==='ready',phase:cue?.phase||digitalShowResult,actorId:cue?.p.id||null};
    }
    function clearDigitalShowCue(result='idle'){
      const cue=digitalShowCue;if(!cue){digitalShowResult=result;return;}
      const p=cue.p;p.digitalShowCue=false;p.digitalShowCueAge=0;p.moving=false;p.moveSpeed=0;p.walkBlend=0;p.turning=0;cue.w.speedNow=0;
      digitalShowCue=null;digitalShowResult=result;
    }
    function beginDigitalShowCue(){
      if(dead||!partyActive||!hall||digitalShowCue)return false;
      const i=npcs.findIndex(n=>n.id==='canteen-worker'),p=npcs[i],w=walkers[i],home=hall.performers?.canteenHost||hall.performers?.marek,goal=hall.showConsole?.approach||{x:5.5,z:77.15,floor:0,yaw:0};
      if(!p||!w||!home||!p.partyPresent||p.floor!==goal.floor||p.celebrating||Math.hypot(p.x-home.x,p.z-home.z)>.65){digitalShowResult='waiting';return false;}
      const d=Math.hypot(goal.x-p.x,goal.z-p.z);
      if(d<1.6||d>3.25||blocked(goal.x,goal.z,NPC_R)||!pathClear(p.x,p.z,goal.x,goal.z,NPC_R)||!roomToMove(p,i,goal.x,goal.z)){digitalShowResult='blocked';return false;}
      digitalShowCue={i,p,w,goal,home:{x:p.x,z:p.z,yaw:num(home.yaw,Math.PI)},phase:'walk',age:0,speed:0,stall:0,ready:false,sawShow:false};digitalShowResult='walk';
      return true;
    }
    function updateDigitalShowCue(dt,{showActive=false,demoActive=false}={}){
      const cue=digitalShowCue;if(!cue||dead)return false;const {p,w,i}=cue,t=clamp(num(dt),0,.1);if(t<=0)return !!cue;
      if(!partyActive||!p.partyPresent){clearDigitalShowCue('idle');return false;}
      cue.age+=t;
      function turn(want){const e=wrap(want-p.yaw),d=clamp(e,-3.15*t,3.15*t);p.yaw=wrap(p.yaw+d);p.turning=d/t;return Math.abs(e)<.09;}
      function gait(d){p.moveSpeed=d/t;p.moving=d>1e-5;const cycle=.78+.23*clamp(p.moveSpeed/1.1,0,1.3);p.stride+=d*TAU/cycle;p.walkPhase=p.stride%TAU;const blend=clamp(p.moveSpeed/.84,0,1);p.walkBlend+=(blend-p.walkBlend)*(1-Math.exp(-(blend>p.walkBlend?12:15)*t));if(!blend&&p.walkBlend<.002)p.walkBlend=0;}
      function moveTo(goal){
        const dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz);if(d<.012){gait(0);cue.speed=0;return true;}
        turn(Math.atan2(dx,dz));const align=clamp((Math.cos(wrap(Math.atan2(dx,dz)-p.yaw))-.40)/.60,0,1),v=Math.min(1.13*align,Math.sqrt(Math.max(0,5.4*d))),before=cue.speed;
        cue.speed=clamp(before+clamp(v-before,-2.7*t,2.1*t),0,1.13);
        const step=Math.min(d,(before+cue.speed)*.5*t*align),x=p.x+dx/d*step,z=p.z+dz/d*step;
        if(!pathClear(p.x,p.z,x,z,NPC_R)||!roomToMove(p,i,x,z)){cue.stall+=t;cue.speed=0;gait(0);return false;}
        cue.stall=0;p.x=x;p.z=z;p.y=baseY(x,z);gait(step);return false;
      }
      // A missed real/demonstration deadline never fabricates a console visit.
      // Let the already-scheduled abstract lights run, then walk back naturally.
      if(showActive){cue.sawShow=true;if(cue.phase!=='show'){cue.phase='show';p.digitalShowCue=false;p.digitalShowCueAge=0;}gait(0);turn(cue.home.yaw);return true;}
      if(cue.sawShow||!demoActive&&cue.phase!=='return'){cue.phase='return';p.digitalShowCue=false;p.digitalShowCueAge=0;}
      if(cue.phase==='walk'){
        if(moveTo(cue.goal)){cue.phase='face';cue.age=0;}
        else if(cue.stall>1.3){cue.phase='return';digitalShowResult='blocked';}
      }else if(cue.phase==='face'){
        gait(0);if(turn(num(cue.goal.yaw,0))){cue.phase='gesture';cue.age=0;}
      }else if(cue.phase==='gesture'){
        gait(0);p.digitalShowCue=true;p.digitalShowCueAge=Math.min(.82,.48+cue.age*.63);
        if(cue.age>=.48){p.digitalShowCue=false;p.digitalShowCueAge=0;cue.ready=true;cue.phase='ready';cue.age=0;}
      }else if(cue.phase==='ready'){gait(0);turn(cue.home.yaw);}
      else if(cue.phase==='return'){
        if(moveTo(cue.home)){if(turn(cue.home.yaw)){clearDigitalShowCue('idle');return false;}}
        else if(cue.stall>3.0){ // blocked by the player/crowd: resume the usual reserved route
          const home=hall.performers?.canteenHost||hall.performers?.marek;clearDigitalShowCue('blocked');
          p.partyPresent=false;invalidateNPC(w);w.partyGoal=home;w.wait=.4;return false;
        }
      }
      return true;
    }
    // Fictional pedestrian animation: accelerate/brake, turn before walking, and
    // advance the gait from actual distance. No use of any real person's gait.
    function stepNPCs(dt){if(dt<=0)return;planner(dt);for(let i=0;i<npcs.length;i++){
      const p=npcs[i],w=walkers[i];if(digitalShowCue?.p===p)continue;p.moving=false;p.moveSpeed=0;p.turning=0;
      function turn(want,limit){const old=p.yaw,err=wrap(want-old),delta=clamp(err*(1-Math.exp(-9*dt)),-limit*dt,limit*dt);p.yaw=wrap(old+delta);p.turning=delta/dt;}
      function gait(distance){
        p.moveSpeed=distance/dt;p.moving=distance>1e-5;
        // Shorter stride as the avatar slows. This lets feet settle rather than
        // mechanically oscillate while the body waits at a waypoint.
        const cycle=.78+.23*clamp(p.moveSpeed/1.1,0,1.3);
        p.stride+=distance*TAU/cycle;p.walkPhase=p.stride%TAU;
        const blend=clamp(p.moveSpeed/.84,0,1);
        p.walkBlend+=(blend-p.walkBlend)*(1-Math.exp(-(blend>p.walkBlend?12:15)*dt));
        if(blend===0&&p.walkBlend<.002)p.walkBlend=0;
      }
      // A celebration is a short animation at the current location. Keep any
      // route/reservation intact and settle the gait; never jump over obstacles.
      if(p.celebrating){w.speedNow=0;gait(0);continue;}
      if(p.partyPresent&&partyActive){const yaw=w.partyMode==='dance'||w.partyMode==='watch'?0:num(hall?.performers?.[w.partyMode]?.yaw,Math.PI);turn(yaw,3);gait(0);continue;}
      const cx=p.x-camera.x,cz=p.z-camera.z,cd2=cx*cx+cz*cz;
      if(p.kind==='teacher'&&cd2<.95*.95&&sameZone(p.x,p.z,camera.x,camera.z)&&lineClear(p.x,p.z,camera.x,camera.z,.028)){
        w.speedNow=0;if(cd2>.14*.14)turn(Math.atan2(camera.x-p.x,camera.z-p.z),2.6);gait(0);continue;
      }
      if(w.wait>0){w.wait=Math.max(0,w.wait-dt);w.speedNow=0;gait(0);continue;}
      if(w.route.length<2){w.speedNow=0;gait(0);continue;}
      const t=w.route[w.index],dx=t.x-p.x,dz=t.z-p.z,dist=Math.hypot(dx,dz);
      if(dist<.012){
        if(w.dynamic){if(w.index===w.route.length-1){finishNPCTrip(p,w);}else{w.index++;w.legDistance=0;}gait(0);continue;}
        // Both ends pause briefly, but a straight intermediate segment can be
        // traversed continuously. Duplicate start waypoints are harmless.
        if(w.index===w.route.length-1||w.index===0){w.dir=w.index===0?1:-1;w.wait=.8+((i+w.index)%3)*.51;w.speedNow=0;}
        else if(w.legDistance>.02&&((i+w.index)%5===0)){w.wait=.28+(i%3)*.10;w.speedNow=0;}
        w.index+=w.dir;w.legDistance=0;gait(0);continue;
      }
      const heading=Math.atan2(dx,dz);turn(heading,w.speedNow>.25?2.75:3.3);
      // Near a corner, use the next segment's heading to decide how much speed
      // may be retained. At an endpoint, brake all the way to a standing pose.
      let exitSpeed=0;const next=w.route[w.index+w.dir];
      if(next&&((i+w.index)%5!==0)){
        const nx=next.x-t.x,nz=next.z-t.z,len=Math.hypot(nx,nz);
        if(len>.012)exitSpeed=w.speed*clamp((dx*nx+dz*nz)/(dist*len),0,1);
      }
      const alignment=clamp((Math.cos(wrap(heading-p.yaw))-.45)/.55,0,1);
      const goal=Math.min(w.speed*alignment,Math.sqrt(exitSpeed*exitSpeed+2*2.7*dist));
      const before=w.speedNow;w.speedNow=clamp(before+clamp(goal-before,-2.7*dt,2.1*dt),0,w.speed);
      // Do not slide sideways/backwards while turning in place.
      const step=Math.min(dist,(before+w.speedNow)*.5*dt*alignment);
      if(step<1e-7){gait(0);continue;}
      let xx=p.x+dx/dist*step,zz=p.z+dz/dist*step;
      if(w.dynamic){
        const transition=w.crossing&&portalMove(p,w,i,xx,zz);
        if(transition==='wait'){w.stuck+=dt;w.speedNow=0;if(w.stuck>4){invalidateNPC(w);w.wait=.5+rnd(w)*2;}gait(0);continue;}
        if(transition===true){w.legDistance+=step;gait(step);continue;}
        const validMove=(x,z)=>sameZone(p.x,p.z,x,z)&&pathClear(p.x,p.z,x,z,NPC_R);
        if(!roomToMove(p,i,xx,zz)){
          // Pass to the right if another walker occupies the lane, with a short
          // alternative sidestep on narrow passages. No pushing through anyone.
          let passed=false;
          if(!w.crossing)for(const angle of [1.05,-1.05,1.40,-1.40]){const x=p.x+Math.sin(heading+angle)*step*.74,z=p.z+Math.cos(heading+angle)*step*.74;
            if(validMove(x,z)&&roomToMove(p,i,x,z)){xx=x;zz=z;passed=true;break;}
          }
          if(!passed){w.stuck+=dt;w.speedNow=0;if(w.stuck>2.6){invalidateNPC(w);w.wait=.5+rnd(w)*2.5;}gait(0);continue;}
          w.stuck+=dt*.35;
        }else w.stuck=Math.max(0,w.stuck-dt*2);
        if(!validMove(xx,zz)){invalidateNPC(w);w.wait=.3+rnd(w)*1.2;gait(0);continue;}
        if(w.stuck>3.7){invalidateNPC(w);w.wait=.8+rnd(w)*2;gait(0);continue;}
        const actual=Math.hypot(xx-p.x,zz-p.z);p.x=xx;p.z=zz;p.y=baseY(xx,zz);p.floor=zoneAt(xx,zz)?.id??p.floor;w.legDistance+=actual;gait(actual);continue;
      }
      if(!sameZone(p.x,p.z,xx,zz)||!lineClear(p.x,p.z,xx,zz,.17)){
        w.dir*=-1;w.index=clamp(w.index+w.dir,0,w.route.length-1);w.wait=.65;w.speedNow=0;w.legDistance=0;gait(0);continue;
      }
      p.x=xx;p.z=zz;w.legDistance+=step;
      if(floorZones.length){const zone=zoneAt(xx,zz);p.floor=zone?.id??p.floor;p.y=world.stair&&zone?.id===2?baseY(xx,zz):num(zone?.y,0);}gait(step);
    }}
    function physicalDistance(x,z,tx,tz){if(!world.physical)return Math.hypot(tx-x,tz-z);const a=world.physical({x,z}),b=world.physical({x:tx,z:tz});return Math.hypot(b.x-a.x,b.z-a.z);}
    function tryStackedMove(dx,dz){
      const st=world.stair,x=camera.x,z=camera.z,tx=x+dx,tz=z+dz,id=getFloor();let seam=null,next=null,shift=0,center=0;
      if(id===0&&z<=st.entryZ&&tz>st.entryZ){seam=st.entryZ;next=2;shift=st.stairX-st.lowerX;center=st.lowerX;}
      if(id===1&&z>=st.exitZ&&tz<st.exitZ){seam=st.exitZ;next=2;shift=st.stairX-st.upperX;center=st.upperX;}
      if(id===2&&z>=st.entryZ&&tz<st.entryZ){seam=st.entryZ;next=0;shift=st.lowerX-st.stairX;center=st.stairX;}
      if(id===2&&z<=st.exitZ&&tz>st.exitZ){seam=st.exitZ;next=1;shift=st.upperX-st.stairX;center=st.stairX;}
      if(seam!==null&&Math.abs(dz)>1e-8){const k=(seam-z)/dz,sx=x+k*dx;
        if(Math.abs(sx-center)<=st.width/2-R-.10&&Math.abs(tx-center)<=st.width/2-R-.10&&lineClear(x,z,sx,seam)&&zoneAt(tx+shift,tz)?.id===next&&lineClear(sx+shift,seam,tx+shift,tz)){
          camera.x=tx+shift;camera.z=tz;routeMemo=null;return true;
        }
      }
      if(zoneAt(tx,tz)?.id===id&&lineClear(x,z,tx,tz)){camera.x=tx;camera.z=tz;return true;}return false;
    }
    function slide(dx,dz){if(dx===0&&dz===0)return;const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.065));let sx=dx/steps,sz=dz/steps;
      for(let i=0;i<steps;i++){
        if(world.stair?.stacked){if(tryStackedMove(sx,sz))continue;if(!tryStackedMove(sx,0)){sx=0;vx=0;}if(!tryStackedMove(0,sz)){sz=0;vz=0;}continue;}
        let x=camera.x,z=camera.z;if(walkConnected(x,z,x+sx,z+sz)&&lineClear(x,z,x+sx,z+sz)){camera.x=x+sx;camera.z=z+sz;continue;}
        if(walkConnected(x,z,x+sx,z)&&lineClear(x,z,x+sx,z))camera.x+=sx;else{sx=0;vx=0;}if(walkConnected(camera.x,z,camera.x,z+sz)&&lineClear(camera.x,z,camera.x,z+sz))camera.z+=sz;else{sz=0;vz=0;}
      }syncHeight();}
    const PAD_MOVE_DEAD=.18,PAD_LOOK_DEAD=.20;
    function padAxes(ax,ay,deadzone){ax=clamp(num(ax),-1,1);ay=clamp(num(ay),-1,1);const mag=Math.hypot(ax,ay);if(mag<=deadzone)return [0,0];const scaled=(Math.min(1,mag)-deadzone)/(1-deadzone);return [ax/mag*scaled,ay/mag*scaled];}
    function pollGamepad(localActive){
      let pad=null;
      try{const nav=win.navigator;if(nav&&typeof nav.getGamepads==='function'){const pads=nav.getGamepads();for(let i=0;i<(pads?.length||0);i++){const p=pads[i];if(!p||p.connected===false||!(p.axes?.length>=4&&p.buttons?.length>=10)||(p.mapping&&p.mapping!=='standard'))continue;if(!pad)pad=p;if((p.index+'|'+p.id)===padIdentity){pad=p;break;}}}}catch(e){}
      if(!pad){if(padConnected&&inputSource==='gamepad'){vx=vz=0;inputSource='keyboard';}padIdentity=null;padConnected=false;disarmPad();return null;}
      const identity=pad.index+'|'+pad.id;if(identity!==padIdentity){if(inputSource==='gamepad')vx=vz=0;padIdentity=identity;disarmPad();}padConnected=true;
      const button=i=>{const b=pad.buttons[i];return typeof b==='number'?b>=.5:!!(b&&(b.pressed||b.value>=.5));};
      const [mx,my]=padAxes(pad.axes[0],pad.axes[1],PAD_MOVE_DEAD),[lx,ly]=padAxes(pad.axes[2],pad.axes[3],PAD_LOOK_DEAD);
      const use=button(0),jump=button(1),crouch=button(2),pausePressed=button(9),sprint=button(4)||button(10),assist=button(3),up=button(12),down=button(13),left=button(14),right=button(15),mask=(use?1:0)|(pausePressed?2:0)|(sprint?4:0)|(assist?8:0)|(jump?16:0)|(crouch?32:0);
      const neutral=!mx&&!my&&!lx&&!ly&&!mask&&!up&&!down&&!left&&!right;
      if(localActive){disarmPad();return null;}
      if(!padReady){if(neutral){padReady=true;padMask=0;}return null;}
      const edges=mask&~padMask;padMask=mask;
      if(settings.sprintToggle&&(edges&4))padSprintLatched=!padSprintLatched;
      let lateral=mx+Number(right)-Number(left),forward=-my+Number(up)-Number(down);const mag=Math.max(1,Math.hypot(lateral,forward));lateral/=mag;forward/=mag;
      if(!neutral){inputSource='gamepad';}
      return {lateral,forward,lx,ly,interact:!!(edges&1),jump:!!(edges&16),crouch,pause:!!(edges&2),assist,assistPressed:!!(edges&8),sprint:settings.sprintToggle?padSprintLatched:sprint};
    }
    function forgetPad(){if(assistSource==='gamepad')stopAssist();if(inputSource==='gamepad'){vx=vz=0;inputSource='keyboard';}padConnected=false;padIdentity=null;disarmPad();}
    listen(win,'gamepadconnected',forgetPad);listen(win,'gamepaddisconnected',forgetPad);
    function walkAssisted(t){
      if(!assistSource||!navTarget)return false;
      if(!allow()){stopAssist();return true;}
      if(nearMatches(navTarget)){stopAssist();options.onToast?.('Jesteś na miejscu. Naciśnij E lub użyj przycisku interakcji.');return true;}
      let route=getRoute(navTarget);
      if(!route){if(mobileStation(navTarget)&&(assistMissing+=t)<1.6){assistSpeed=0;vx=vz=0;updateViewMotion(t,0);return true;}stopAssist();options.onToast?.('Nie znaleziono przejścia. Podejdź do korytarza i spróbuj ponownie.');return true;}assistMissing=0;
      let x=camera.x,z=camera.z,dx=route.next.x-x,dz=route.next.z-z,d=Math.hypot(dx,dz);
      if(d<.045){routeMemo=null;route=getRoute(navTarget);if(route){dx=route.next.x-x;dz=route.next.z-z;d=Math.hypot(dx,dz);}}
      if(!route||route.distance<=0||d<1e-6){stopAssist();if(route?.needsStairs&&route.distance===0)options.onToast?.('Schody. Naciśnij E lub użyj przycisku interakcji, aby zmienić piętro.');return true;}
      // Actual first-person walk: limited turn rate, acceleration and braking; no teleport.
      // Movement uses the checked local waypoint, not the straight line to the destination.
      const want=Math.atan2(dx,dz),err=wrap(want-camera.yaw);camera.yaw=wrap(camera.yaw+clamp(err,-2.8*t,2.8*t));targetYaw=camera.yaw;
      camera.pitch+=(targetPitch-camera.pitch)*(1-Math.exp(-22*t));
      const align=clamp((Math.cos(wrap(want-camera.yaw))-.36)/.64,0,1),v=Math.min(2.65*align,Math.sqrt(Math.max(0,14*d)));
      assistSpeed+=clamp(v-assistSpeed,-12*t,8*t);assistSpeed=clamp(assistSpeed,0,2.65);
      vx=vz=0;const len=Math.min(d,assistSpeed*t);if(len>0)slide(dx/d*len,dz/d*len);
      const actual=physicalDistance(x,z,camera.x,camera.z);updateViewMotion(t,actual);
      if(len>.006&&actual<len*.15)assistStall+=t;else assistStall=0;
      if(assistStall>1.1){routeMemo=null;stopAssist();options.onToast?.('Zatrzymano prowadzenie przy przeszkodzie. Zrób krok samodzielnie.');}
      return true;
    }
    function update(dt,active=true){if(dead)return;const t=clamp(num(dt),0,.1);const prev=live;live=!!active;
      if(lessonSeat){const resumed=live&&!doc.hidden&&focusActive&&(!options.canInput||options.canInput());if(!resumed)lessonSeat.sawPause=true;
        if(resumed&&(lessonSeat.sawPause||now()-lessonSeat.started>500))leaveLessonSeat();
        if(lessonSeat){syncHeight();return;}}
      syncHeight();
      if(!allow()){if(prev){clear();unlock();}else{disarmPad();clearJump();clearCrouch();resetViewMotion();syncHeight();}return;}stepJump(t);syncHeight();stepNPCs(t);
      const g= pollGamepad(keys.size>0||contacts.size>0||stickId!==null||sprintTouch||touchCrouch||!!drag||now()-localLookAt<130);
      padCrouch=!!g?.crouch;stepCrouch(t);
      if(g?.pause){unlock();pause();return;}if(g?.jump){stopAssist();startJump();}
      if(g?.interact){stopAssist();const selected=interact();if(selected||!allow())return;}
      const padManual=!!(g&&(g.lateral||g.forward||g.lx||g.ly||g.sprint||g.crouch));
      if(!g?.assist){assistPadBlocked=false;if(assistSource==='gamepad')stopAssist();}
      if(padManual){if(g?.assist)assistPadBlocked=true;stopAssist();}
      else if(g?.assistPressed&&!assistPadBlocked){startAssist('gamepad');}
      if(!freeSeat&&assistSource&&walkAssisted(t))return;
      if(!allow())return;
      const down=k=>keys.has(k)?1:0,press=contacts.size?new Set(contacts.values()):null,has=k=>press?.has(k)?1:0;
      const yawKey=down('ArrowRight')-down('ArrowLeft');targetYaw=wrap(targetYaw+(yawKey*1.98+(g?.lx||0)*2.65*settings.sensitivity)*t);targetPitch=clamp(targetPitch-(g?.ly||0)*1.95*settings.sensitivity*(settings.invertY?-1:1)*t,-1.03,1.08);
      camera.yaw=wrap(camera.yaw+wrap(targetYaw-camera.yaw)*(1-Math.exp(-30*t)));camera.pitch+=(targetPitch-camera.pitch)*(1-Math.exp(-30*t));
      if(freeSeat){syncHeight();return;}
      let lateral=down('KeyD')-down('KeyA')+has('right')-has('left')+stickX+(g?.lateral||0),forward=(down('KeyW')||down('ArrowUp'))-(down('KeyS')||down('ArrowDown'))+has('forward')-has('back')+stickY+(g?.forward||0);
      const mag=Math.max(1,Math.hypot(lateral,forward));lateral/=mag;forward/=mag;
      const speed=crouchRequested()&&jumpTime<0?crouchingSpeed:(g?.sprint||(settings.sprintToggle?sprintLatched:down('ShiftLeft')||down('ShiftRight')||sprintTouch||has('sprint')))?runningSpeed:walkingSpeed, s=Math.sin(camera.yaw),c=Math.cos(camera.yaw);
      // Integrate an exponential response analytically, so low-FPS walking does not
      // accelerate or drift farther than high-FPS walking. Gentler starts, snappy braking
      // when the controls are released, and faster response on deliberate reversals.
      const wantX=(lateral*c+forward*s)*speed,wantZ=(forward*c-lateral*s)*speed,moving=Math.abs(lateral)+Math.abs(forward)>1e-6;
      const response=!moving?42:(vx*wantX+vz*wantZ<-.03||Math.hypot(vx,vz)>Math.hypot(wantX,wantZ)+.15)?18:11.5;
      const decay=Math.exp(-response*t),integral=-Math.expm1(-response*t)/response,dx=wantX*t+(vx-wantX)*integral,dz=wantZ*t+(vz-wantZ)*integral;
      vx=wantX+(vx-wantX)*decay;vz=wantZ+(vz-wantZ)*decay;if(!moving&&Math.hypot(vx,vz)<.035)vx=vz=0;
      const px=camera.x,pz=camera.z;slide(dx,dz);updateViewMotion(t,physicalDistance(px,pz,camera.x,camera.z));
    }
    function dispose(){if(dead)return;dead=true;clear();unlock();while(listeners.length)listeners.pop()();for(const el of added)if(el.parentNode)el.parentNode.removeChild(el);}
    reset();const controls={walk:'WASD / ↑↓',turn:'← → lub przeciągnij widok',sprint:'Shift',jump:'Spacja / B / ○',crouch:'Przytrzymaj C / Ctrl lub X / □',seat:'E / F: usiądź lub wstań',interact:'E',pause:'Esc',touch:'Lewy drążek: ruch. Przeciągnij widok: rozejrzyj się.',assist:'Przytrzymaj G, Y / △ na padzie lub „Prowadź” na ekranie dotykowym. Puść, aby stanąć.',gamepad:'Lewy drążek / krzyżak: ruch · prawy drążek: widok · A / ×: interakcja · B / ○: skok · X / □: kucanie · LB / L1 / L3: bieg · przytrzymaj Y / △: prowadzenie · Start / Options: menu'};
    return {camera,npcs,controls,startJump,update,getNear,interact,useToilet,setRoom,aimAt,reset,dispose,getRoute,getSettings,setSettings,clearInput,getPose,restorePose,getInputStatus,setNavigationTarget,getNavigationStatus,getFloor,getFloorTransition,useStairs,getInteractionPosition,goToInteraction,setTeachingSubject,setPartyActive,setPartyDancing,beginDigitalShowCue,updateDigitalShowCue,getDigitalShowCueStatus,seatAtLesson,leaveLessonSeat,getLessonSeat,getFreeSeat,sitOnSeat,leaveFreeSeat,getReducedMotion,setReducedMotion};
  }
  global.SchoolPlayer={create};
})(window);
