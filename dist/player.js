/* Jutrzenka — first-person walker. Positive z is forward; velocities are in m/s. */
(function (global) {
  'use strict';
  const core=global.SchoolMovementCore||(typeof module==='object'&&module.exports?require('./movement-core.js'):null);
  if(!core)throw new Error('Movement core must load before player.js');
  const {profile,clamp,num,wrap}=core;
  const TAU=2*Math.PI,R=profile.capsuleRadius,EYE=profile.eyeHeight,
    SEAT_EYE=profile.seatHeight,NAV_R=R+profile.navigationSkin,walkingSpeed=profile.walkSpeed;
  const dynamicInteraction=p=>p?.kind==='teacher'||!!p?.npcId;
  const movement = new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
  function create(canvas,world,options={}) {
    const doc = canvas.ownerDocument || document, win = doc.defaultView || global;
    const listeners = [], keys = new Set(), contacts = new Map(), added = [];
    const clock=core.createStepClock(),npcTicks=profile.timeHz/profile.npcHz;
    let npcDivider=0;
    function resetClock(){clock.reset();npcDivider=0;}
    let vx=0,vz=0,targetYaw=0,targetPitch=0,live=false,dead=false,stickX=0,stickY=0;
    let drag=null, stickId=null, sprintId=null, sprintTouch=false,stickKnob=null, locked=false,ignoreUnlock=false, pauseAt=-Infinity,sprintLatched=false;
    let focusActive=true,padIdentity=null,padConnected=false,padReady=false,padMask=0,padSprintLatched=false,inputSource='keyboard',localLookAt=-Infinity;
    let navTarget=null,assistSource=null,assistSpeed=0,assistStall=0,assistMissing=0,assistPadBlocked=false;
    let guideWrap=null,guideButton=null,touchGuidePointer=null,touchGuideKey=null,guideVisualState='';
    function syncGuideControl(){if(!guideButton||!guideWrap)return;const moving=assistSource==='touch',state=(!navTarget?'hidden':stanceBlocksGuide()?'standing-required':moving?'active':'ready');if(guideVisualState===state)return;guideVisualState=state;guideWrap.hidden=!navTarget;guideButton.disabled=!navTarget||stanceBlocksGuide();guideButton.textContent=moving?'Prowadzę…':'Prowadź';guideButton.setAttribute('aria-pressed',moving?'true':'false');guideButton.setAttribute('aria-label',state==='standing-required'?'Prowadź — najpierw wstań.':moving?'Prowadzę… — puść, aby się zatrzymać.':'Prowadź — przytrzymaj, aby iść do wybranego celu. Puść, aby się zatrzymać.');guideButton.style.background=moving?'#376b54':'#234b40e8';}

    function syncSeatControls(){
      const seated=!!freeSeat;
      if(crouchButton&&crouchButton.disabled!==seated)crouchButton.disabled=seated;
      if(jumpButton&&jumpButton.disabled!==seated)jumpButton.disabled=seated;
      syncGuideControl();
    }
    function stopAssist(){if(assistSource){vx=vz=0;targetYaw=camera.yaw;targetPitch=camera.pitch;resetViewMotion();syncHeight();}assistSource=null;assistSpeed=assistStall=assistMissing=0;touchGuidePointer=null;touchGuideKey=null;syncGuideControl();}
    function setNavigationTarget(target){const p=target&&(world.interactables||[]).find(q=>q===target||(typeof target==='string'?q.id===target:q.id===target.id));if(p!==navTarget){stopAssist();navTarget=p||null;}syncGuideControl();return !!navTarget;}
    function getNavigationStatus(){return {active:!!assistSource,available:!!navTarget&&!stanceBlocksGuide(),targetId:navTarget?.id||null,source:assistSource};}
    function startAssist(source){if(!allow())return false;if(stanceBlocksGuide()){options.onToast?.('Wstań, aby skorzystać z prowadzenia.');return false;}if(!navTarget){options.onToast?.('Wybierz cel w dzienniku, aby skorzystać z prowadzenia.');return false;}if(getNear()===navTarget){options.onToast?.('Jesteś na miejscu. Naciśnij E lub użyj przycisku interakcji.');return false;}const via=getFloorTransition(navTarget);if(via&&getNear()===via){options.onToast?.('Schody. Naciśnij E lub użyj przycisku interakcji, aby zmienić piętro.');return false;}stopAssist();assistSource=source;assistSpeed=assistStall=assistMissing=0;vx=vz=0;targetPitch=0;syncGuideControl();return true;}
    function disarmPad(){padReady=false;padMask=0;padSprintLatched=false;padCrouch=false;}
    function getInputStatus(){return {source:inputSource,gamepadConnected:padConnected,gamepadReady:padReady};}
    function markLocal(source){stopAssist();if(inputSource==='gamepad'){vx=vz=0;}inputSource=source;disarmPad();}
    const settings={sensitivity:1,invertY:false,sprintToggle:false};
    function getSettings(){return {...settings};}
    function setSettings(p={}){if(!p||typeof p!=='object')return getSettings();if(Number.isFinite(p.sensitivity))settings.sensitivity=clamp(p.sensitivity,.25,3);if(typeof p.invertY==='boolean')settings.invertY=p.invertY;if(typeof p.sprintToggle==='boolean'&&p.sprintToggle!==settings.sprintToggle){settings.sprintToggle=p.sprintToggle;sprintLatched=padSprintLatched=false;}return getSettings();}
    setSettings(options.settings||{});
    const camera = {x:0,y:EYE,z:0,pitch:0,yaw:0};let lessonSeat=null,freeSeat=null;
    // A very small render-only vertical gait cue. Horizontal capsule coordinates,
    // yaw/pitch, interaction distances and saved pose remain completely independent.
    let motionQuery=null;try{motionQuery=win.matchMedia?.('(prefers-reduced-motion: reduce)')||null;}catch(e){}
    let motionPreference=typeof options.reducedMotion==='boolean'?options.reducedMotion:null,systemReduced=!!motionQuery?.matches,viewPhase=0,viewAmplitude=0,viewOffset=0,jumpTime=-1,crouchAmount=0,touchCrouch=false,padCrouch=false,crouchButton=null,jumpButton=null;
    function reducedMotion(){return motionPreference===null?systemReduced:motionPreference;}
    function resetViewMotion(){viewPhase=viewAmplitude=viewOffset=0;}
    function getReducedMotion(){return {preference:motionPreference,effective:reducedMotion()};}
    function setReducedMotion(value=null){motionPreference=typeof value==='boolean'?value:null;if(reducedMotion()){resetViewMotion();stepCrouch(0);}syncHeight();return getReducedMotion();}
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
    function baseY(x,z){return num(zoneAt(x,z)?.y,0);}
    function sameZone(x,z,tx,tz){if(!floorZones.length)return true;const a=zoneAt(x,z);return !!a&&a===zoneAt(tx,tz);}
    function crouchRequested(){return keys.has('KeyC')||keys.has('ControlLeft')||keys.has('ControlRight')||touchCrouch||padCrouch;}
    function isCrouched(){return crouchAmount>.05||(!freeSeat&&crouchRequested()&&jumpTime<0);}
    function stanceBlocksGuide(){return !!freeSeat||crouchRequested()||crouchAmount>.05;}
    function clearCrouch(){crouchAmount=0;touchCrouch=padCrouch=false;crouchButton?.setAttribute('aria-pressed','false');}
    function stepCrouch(dt){
      const target=!freeSeat&&crouchRequested()&&jumpTime<0?1:0;
      crouchAmount=core.crouchStep(crouchAmount,target,reducedMotion(),dt);syncSeatControls();
    }
    function syncHeight(){
      const reduced=reducedMotion(),lift=core.jumpHeight(jumpTime,reduced);
      camera.y=baseY(camera.x,camera.z)+(lessonSeat?SEAT_EYE:freeSeat?profile.freeSeatHeight:EYE-profile.crouchDrop*crouchAmount+(reduced?0:viewOffset)+lift);
    }
    // Crouching and jumping alter viewpoint height, never the horizontal capsule.
    function startJump(){if(!allow()||freeSeat||jumpTime>=0||crouchRequested()||crouchAmount>.05)return false;jumpTime=0;return true;}
    function clearJump(){jumpTime=-1;}
    function stepJump(dt){if(jumpTime<0)return;jumpTime+=dt;if(jumpTime>=profile.jumpSeconds)clearJump();}
    function stairLink(item){
      if(!floorZones.length||!item?.id)return null;
      const p=(world.interactables||[]).find(q=>q.id===item.id&&q.kind==='stairs');if(!p||!p.targetId||![p.targetX,p.targetZ,p.targetYaw].every(Number.isFinite))return null;
      const a=zoneAt(p.x,p.z),b=zoneAt(p.targetX,p.targetZ);if(!a||!b||a===b||p.floor!==a.id||p.targetFloor!==b.id)return null;
      const other=(world.interactables||[]).find(q=>q.id===p.targetId&&q.kind==='stairs');if(!other||other.floor!==b.id||other.targetFloor!==a.id||other.targetId!==p.id||zoneAt(other.x,other.z)!==b)return null;
      if(Math.hypot(other.x-p.targetX,other.z-p.targetZ)>3||blocked(p.targetX,p.targetZ))return null;
      return {p,a,b,other};
    }
    function getFloorTransition(target){
      if(!target||!floorZones.length)return null;if(typeof target==='string')target=(world.interactables||[]).find(q=>q.id===target);if(!target)return null;
      const pos=getInteractionPosition(target);if(!pos)return null;const here=zoneAt(camera.x,camera.z),there=zoneAt(pos.x,pos.z);if(!here||!there||here===there)return null;
      for(const q of world.interactables||[]){if(q.floor!==here.id||q.targetFloor!==there.id)continue;const link=stairLink(q);if(link&&link.a===here&&link.b===there)return link.p;}return null;
    }
    function useStairs(item){const link=stairLink(item);if(!allow()||!link||getFloor()!==link.a.id||getNear()!==link.p)return false;clearInput();return setRoom(link.p.targetX,link.p.targetZ,link.p.targetYaw);}

    const colliders=(world.colliders||[]).filter(b=>Number.isFinite(b.x+b.z+b.w+b.d)&&b.w>0&&b.d>0)
      .map(b=>({l:b.x-b.w*.5,r:b.x+b.w*.5,n:b.z-b.d*.5,f:b.z+b.d*.5}));
    // Pad broad-phase buckets enough to certify an entire short navigation edge.
    const spatial=new Map(),cell=4,indexRadius=NAV_R+.8;
    for (const b of colliders) for(let i=Math.floor((b.l-indexRadius)/cell);i<=Math.floor((b.r+indexRadius)/cell);i++) for(let j=Math.floor((b.n-indexRadius)/cell);j<=Math.floor((b.f+indexRadius)/cell);j++){
      const k=i+';'+j;let list=spatial.get(k);if(!list)spatial.set(k,list=[]);list.push(b);
    }
    function blocked(x,z,r=R,ignored=null) {
      const bs=spatial.get(Math.floor(x/cell)+';'+Math.floor(z/cell));if(!bs)return false;
      for(const b of bs){if(b===ignored)continue;const dx=x-clamp(x,b.l,b.r), dz=z-clamp(z,b.n,b.f);if(dx*dx+dz*dz<r*r-1e-10)return true;} return false;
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
    const motionChanged=e=>{systemReduced=!!e.matches;if(reducedMotion()){resetViewMotion();stepCrouch(0);}syncHeight();};
    if(motionQuery?.addEventListener)listen(motionQuery,'change',motionChanged);else if(motionQuery?.addListener){motionQuery.addListener(motionChanged);listeners.push(()=>motionQuery.removeListener(motionChanged));}
    function stickCenter(){stickX=stickY=0;if(stickKnob)stickKnob.style.transform='translate(0px,0px)';}
    function clear(){resetClock();stopAssist();clearJump();clearCrouch();resetViewMotion();syncHeight();disarmPad();keys.clear();contacts.clear();stickCenter();stickId=null;sprintId=null;drag=null;sprintTouch=sprintLatched=false;vx=vz=0;targetYaw=camera.yaw;targetPitch=camera.pitch;syncSeatControls();}
    const allow=()=>!dead&&live&&!lessonSeat&&!doc.hidden&&focusActive&&(!options.canInput||options.canInput());
    const now=()=>win.performance?win.performance.now():Date.now();
    function pause(){if(!allow())return;const t=now();if(t-pauseAt<250)return;pauseAt=t;clear();if(options.onPause)options.onPause();}
    function unlock(){if(doc.pointerLockElement===canvas&&doc.exitPointerLock){ignoreUnlock=true;try{doc.exitPointerLock();}catch(e){ignoreUnlock=false;}}}
    function lineClear(x,z,tx,tz,r=R,ignored=null){
      // Exact swept-circle test (segment distance to a rectangle). Sampling alone can
      // miss a grazed convex corner between samples, particularly while sprinting.
      const dx=tx-x,dz=tz-z,len2=dx*dx+dz*dz,rr=r*r-1e-10;
      if(len2<1e-15)return !blocked(x,z,r,ignored);
      const minx=Math.min(x,tx)-r,maxx=Math.max(x,tx)+r,minz=Math.min(z,tz)-r,maxz=Math.max(z,tz)+r;
      const pointDist=(px,pz,b)=>{const a=px-clamp(px,b.l,b.r),c=pz-clamp(pz,b.n,b.f);return a*a+c*c;};
      const cornerDist=(px,pz)=>{const t=clamp(((px-x)*dx+(pz-z)*dz)/len2,0,1),a=x+t*dx-px,c=z+t*dz-pz;return a*a+c*c;};
      const test=b=>{
        if(b===ignored)return false;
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
      else for(let ix=ix0;ix<=ix1;ix++)for(let iz=iz0;iz<=iz1;iz++){const bs=spatial.get(ix+';'+iz);if(bs)for(const b of bs)if(test(b))return false;}
      return true;
    }
    // Teachers are symbolic mobile avatars: only their position in this fictional game
    // changes. The canonical interaction object supplies identity/subject information.
    function getInteractionPosition(target){
      if(!target)return null;const p=typeof target==='string'?(world.interactables||[]).find(q=>q.id===target):target;if(!p)return null;
      if(dynamicInteraction(p)){const n=npcById.get(p.npcId||p.id);if(!n||!Number.isFinite(n.x)||!Number.isFinite(n.z))return null;
        return {x:n.x,z:n.z,y:num(n.y,baseY(n.x,n.z)),floor:zoneAt(n.x,n.z)?.id??num(n.floor,0),radius:num(p.radius,1.45)};}
      if(!Number.isFinite(p.x)||!Number.isFinite(p.z))return null;return {x:p.x,z:p.z,y:baseY(p.x,p.z),floor:zoneAt(p.x,p.z)?.id??num(p.floor,0),radius:num(p.radius,1.9)};
    }
    function goToInteraction(item){
      if(dead||!item)return false;const p=(world.interactables||[]).find(q=>q===item||q.id===(typeof item==='string'?item:item.id));if(!p)return false;
      if(!dynamicInteraction(p))return setRoom(p.x,p.z,camera.yaw);
      const pos=getInteractionPosition(p),n=npcById.get(p.npcId||p.id);if(!pos||!n)return false;
      // A deliberate optional journal shortcut. Never place the camera in the symbolic
      // avatar or automatically open its dialogue. Prefer a comfortable face-to-face offset.
      const facing=num(n.yaw),count=24,distances=[Math.min(1.25,pos.radius*.9),Math.min(1.1,pos.radius*.78),Math.min(.9,pos.radius*.7),Math.min(.72,pos.radius*.55),Math.min(.55,pos.radius*.42)];
      for(const d of distances)for(let k=0;k<count;k++){const a=facing+(k%2?1:-1)*Math.ceil(k/2)*TAU/count,px=pos.x+Math.sin(a)*d,pz=pos.z+Math.cos(a)*d;
        if(!sameZone(px,pz,pos.x,pos.z)||blocked(px,pz)||!pathClear(px,pz,pos.x,pos.z,R)||getNearAt(px,pz)!==p)continue;
        if(!setRoom(px,pz,Math.atan2(pos.x-px,pos.z-pz)))return false;setNavigationTarget(p);return getNear()===p;
      }return false;
    }
    function canInteractAt(p,x,z){const pos=getInteractionPosition(p);return !!pos&&sameZone(x,z,pos.x,pos.z)&&Math.hypot(pos.x-x,pos.z-z)<=pos.radius&&lineClear(x,z,pos.x,pos.z,.028);}
    function getNearAt(x,z){
      let item=null,bestSquared=Infinity;
      for(const q of world.interactables||[]){
        // Use the live pose for dynamic avatar interactions. Most stations are nowhere
        // near the capsule: avoid allocating a position or querying two floors.
        const moving=dynamicInteraction(q),p=moving?npcById.get(q.npcId||q.id):q;
        if(!p)continue;
        const radius=num(q.radius,moving?1.45:1.9),dx=p.x-x,dz=p.z-z,d2=dx*dx+dz*dz;
        if(radius>=0&&d2<=radius*radius&&d2<bestSquared&&sameZone(x,z,p.x,p.z)&&lineClear(x,z,p.x,p.z,.028)){
          bestSquared=d2;item=q;
        }
      }return item;
    }

    // Authored furniture seats are separate from walkable navigation. The collision
    // envelope stays solid; seating is a local, reversible camera pose.
    const seats=(world.seats||[]).filter(s=>s&&typeof s.id==='string'&&['chair','bench'].includes(s.kind)&&
      Number.isFinite(s.x+s.z+s.yaw+s.w+s.d)&&s.w>0&&s.d>0);
    function ownSeatCollider(s){
      const center=s.kind==='bench'?num(s.benchX,s.x):s.x;
      return colliders.find(b=>Math.abs((b.l+b.r)/2-center)<1e-6&&Math.abs((b.n+b.f)/2-s.z)<1e-6&&
        Math.abs(b.r-b.l-s.w)<1e-6&&Math.abs(b.f-b.n-s.d)<1e-6)||null;
    }
    function seatApproaches(s,own){
      const samples=[];
      for(let j=0;j<16;j++){const a=j*Math.PI/8,dx=Math.sin(a),dz=Math.cos(a);
        for(const d of [.57,.72,.90,1.08]){
          const x=s.x+dx*d,z=s.z+dz*d;
          if(!sameZone(s.x,s.z,x,z)||blocked(x,z))continue;
          if(s.kind==='bench'&&z>s.z+.05)continue;
          // The seated camera is allowed inside its own furniture, not through
          // an unrelated wall or collider. The approach remains a full capsule.
          if(!lineClear(x,z,s.x,s.z,.06,own))continue;
          samples.push({x,z});break;
        }
      }
      return samples;
    }
    const accessibleSeats=seats.flatMap(s=>{const own=ownSeatCollider(s);if(!own)return [];
      const approaches=seatApproaches(s,own);return approaches.length?[{...s,own,approaches}]:[];});
    function nearestSeat(x=camera.x,z=camera.z){
      let result=null,best=.56;
      for(const s of accessibleSeats){
        if(!sameZone(x,z,s.x,s.z)||Math.hypot(x-s.x,z-s.z)>1.45||!lineClear(x,z,s.x,s.z,.06,s.own))continue;
        for(const a of s.approaches){
          const d=Math.hypot(x-a.x,z-a.z);if(d>=best||!lineClear(x,z,a.x,a.z,R))continue;
          best=d;result={id:s.id,x:s.x,z:s.z,yaw:s.yaw,kind:'seat',seatKind:s.kind,label:s.kind==='bench'?'Usiądź na ławce':'Usiądź na krześle',distance:d};
        }
      }
      return result;
    }
    function sitOnSeat(target){
      if(!allow()||freeSeat||lessonSeat||jumpTime>=0)return false;const nearby=nearestSeat();
      if(!nearby||nearby.id!==target?.id||blocked(camera.x,camera.z))return false;
      const previous=getStandingPose();clear();routeMemo=null;freeSeat={id:nearby.id,previous};
      camera.x=nearby.x;camera.z=nearby.z;camera.yaw=targetYaw=wrap(nearby.yaw);camera.pitch=targetPitch=0;syncHeight();syncSeatControls();
      options.onToast?.('Siedzisz. Naciśnij E lub F, aby wstać.');return true;
    }
    function leaveFreeSeat(){
      if(!freeSeat)return false;const previous=freeSeat.previous;freeSeat=null;clear();
      if(!setRoom(previous.x,previous.z,previous.yaw)){restorePose(previous);return true;}
      camera.pitch=targetPitch=previous.pitch;options.onToast?.('Wstajesz.');return true;
    }
    function getFreeSeat(){return freeSeat?{active:true,id:freeSeat.id,eyeHeight:profile.freeSeatHeight}:null;}
    function getNear(){if(freeSeat)return {id:'stand-up',kind:'stand',label:'Wstań'};const {x,z}=camera;if(navTarget){const preferred=getFloorTransition(navTarget)||navTarget;if(canInteractAt(preferred,x,z))return preferred;}const item=getNearAt(x,z),seat=nearestSeat(x,z);const pos=item?getInteractionPosition(item):null;return seat&&(!pos||seat.distance+.18<Math.hypot(pos.x-x,pos.z-z))?seat:item;}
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
    function pathClear(x,z,tx,tz,r=R){
      if(!sameZone(x,z,tx,tz)||!lineClear(x,z,tx,tz,r))return false;
      if(restrictToRooms){const n=Math.max(1,Math.ceil(Math.hypot(tx-x,tz-z)/.16));for(let i=1;i<=n;i++)if(!insideCampus(x+(tx-x)*i/n,z+(tz-z)*i/n))return false;}return true;
    }
    function buildGrid(zone){
      if(floorZones.length&&!zone)return null;const gridKey=zone?.id??'all';if(navGrids.has(gridKey))return navGrids.get(gridKey);
      let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
      function include(l,n,r,f){if(![l,n,r,f].every(Number.isFinite))return;left=Math.min(left,l);right=Math.max(right,r);top=Math.min(top,n);bottom=Math.max(bottom,f);}
      if(zone)include(zone.minX,zone.minZ,zone.maxX,zone.maxZ);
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
      // In an open cell, a disk of radius (capsule + longest edge) bounds every
      // swept edge beginning there. Only narrow cells need an exact rectangle sweep.
      // Cells sharing one convex room also cannot leave it along a straight edge.
      const clearEdge=new Uint8Array(count),roomIndex=restrictToRooms?new Int32Array(count):null;
      const edgeRadius=NAV_R+Math.SQRT2*step;
      for(let i=0;i<count;i++){
        const {x,z}=pos(i);
        if(zone&&zoneAt(x,z)!==zone)continue;
        if(roomIndex){
          const room=regions.findIndex(b=>x>=b[0]&&z>=b[1]&&x<=b[2]&&z<=b[3]);
          if(room<0)continue;
          roomIndex[i]=room+1;
        }
        if(blocked(x,z,NAV_R))continue;
        free[i]=1;
        if(edgeRadius<=indexRadius&&!blocked(x,z,edgeRadius))clearEdge[i]=1;
      }
      // Every edge is validated once. Diagonals cannot squeeze through a blocked corner.
      for(let i=0;i<count;i++)if(free[i]){
        const x=i%width,z=Math.floor(i/width),a=pos(i);
        for(const k of [0,2,4,5]){const [ox,oz]=navDirs[k],nx=x+ox,nz=z+oz;if(nx<0||nx>=width||nz<0||nz>=height)continue;
          const j=nz*width+nx;if(!free[j])continue;
          if(ox&&oz&&(!free[i+ox]||!free[i+oz*width]))continue;
          if((!clearEdge[i]&&!clearEdge[j])||(roomIndex&&roomIndex[i]!==roomIndex[j])){
            const b=pos(j);if(!pathClear(a.x,a.z,b.x,b.z,NAV_R))continue;
          }
          links[i]|=1<<k;links[j]|=1<<([1,0,3,2,7,6,5,4][k]);
        }
      }
      const grid={left,top,width,height,count,step,free,links,pos,index,zone};navGrids.set(gridKey,grid);return grid;
    }
    function matcher(target){const actual=(world.interactables||[]).find(p=>p===target||target.id!=null&&p.id===target.id);const moving=dynamicInteraction(actual);
      const point=moving?getInteractionPosition(actual):actual||target;if(!point)return null;const r=Math.max(.28,num(point.radius,1.2));
      const isGoal=(x,z,margin=0)=>{const pp=moving?getInteractionPosition(actual):point;return !!pp&&Math.hypot(x-pp.x,z-pp.z)<=r-Math.min(margin,r*.65)&&(!actual||canInteractAt(actual,x,z));};
      // A dynamic avatar may walk continuously. Share one obstacle field per small spatial bucket,
      // rather than rebuilding the entire walkable lattice on each animation frame.
      const bucket=.44,key=moving?[actual.id,'mobile',Math.floor(point.x/bucket),Math.floor(point.z/bucket),r,point.floor].join(':'):[actual?.id||'',point.x,point.z,r].join(':');
      return {point,r,isGoal,key,moving};
    }
    function directApproach(m,x,z){
      const p=m.point,dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz);if(d<1e-8)return null;
      // Prefer a point just inside the interaction boundary, not the object's centre.
      // Never skip the swept capsule check, even when the centre is visible.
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
      if(dead||stanceBlocksGuide()||!target)return null;if(typeof target==='string')target=(world.interactables||[]).find(p=>p.id===target);if(!target)return null;const pos=getInteractionPosition(target);if(!pos)return null;
      const x=camera.x,z=camera.z,across=!sameZone(x,z,pos.x,pos.z),via=across?getFloorTransition(target):null;
      if(across&&!via)return null;const m=matcher(via||target),result=r=>via?{...r,needsStairs:true,via}:r;if(!m)return null;
      if(m.isGoal(x,z)){routeMemo=null;return result({distance:0,next:{x,z},length:0,approximate:true});}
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
          return result({distance:remaining+memo.tail[i],next:{...to},length:points.length-i,approximate:true});
        }
      }
      routeMemo=null;
      const direct=directApproach(m,x,z);
      if(direct)return result(direct);
      const points=routePoints(m);
      if(!points?.length)return null;
      const tail=new Float64Array(points.length);
      for(let i=points.length-2;i>=0;i--)
        tail[i]=tail[i+1]+Math.hypot(points[i+1].x-points[i].x,points[i+1].z-points[i].z);
      routeMemo={key:m.key,start:{x,z},points,index:0,tail};
      return result({distance:Math.hypot(points[0].x-x,points[0].z-z)+tail[0],next:{...points[0]},length:points.length,approximate:true});
    }

    function interact(){if(!allow())return null;const item=getNear();if(item?.kind==='stand')return leaveFreeSeat()?item:null;if(item?.kind==='seat')return sitOnSeat(item)?item:null;if(item&&options.onInteract){clear();unlock();options.onInteract(item);}return item;}
    function reset(){const p=world.spawn||{};if(!setRoom(num(p.x),num(p.z),num(p.yaw)))setRoom(0,0,0);}
    function setRoom(x,z,yaw){if(!place(x,z))return false;lessonSeat=freeSeat=null;routeMemo=null;clear();syncHeight();camera.pitch=targetPitch=0;targetYaw=camera.yaw=wrap(num(yaw,camera.yaw));return true;}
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
      if(dead)return {restored:false,kind:'unavailable',pose:getPose()};lessonSeat=freeSeat=null;
      const spawn=world.spawn||{};let sx=num(spawn.x),sz=num(spawn.z),sy=wrap(num(spawn.yaw));
      const fallback=()=>{clearInput();reset();return {restored:false,kind:'spawn',pose:getPose()};};
      if(!pose||!Number.isFinite(pose.x)||!Number.isFinite(pose.z))return fallback();
      const x=pose.x,z=pose.z;let zone=zoneAt(x,z);
      if(floorZones.length){if(!zone){let nearest=Infinity;for(const q of floorZones){const d=Math.hypot(x-clamp(x,q.minX,q.maxX),z-clamp(z,q.minZ,q.maxZ));if(d<nearest&&d<=2.4){nearest=d;zone=q;}}}if(!zone)return fallback();
        if(zoneAt(sx,sz)!==zone){const inbound=(world.interactables||[]).map(stairLink).find(link=>link&&link.b===zone);if(!inbound)return fallback();sx=inbound.p.targetX;sz=inbound.p.targetZ;sy=wrap(inbound.p.targetYaw);}}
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
      if((e.code==='KeyC'&&!e.ctrlKey)||e.code==='ControlLeft'||e.code==='ControlRight'){e.preventDefault();if(!e.repeat){markLocal('keyboard');keys.add(e.code);}return;}
      if(e.ctrlKey&&!e.code.startsWith('Arrow'))return;
      if(movement.has(e.code)){e.preventDefault();if(!e.repeat||keys.has(e.code))markLocal('keyboard');if(settings.sprintToggle&&e.code.startsWith('Shift')&&!e.repeat&&!keys.has(e.code))sprintLatched=!sprintLatched;if(!e.repeat||keys.has(e.code))keys.add(e.code);return;}
      if(e.code==='KeyF'&&!e.repeat){e.preventDefault();if(freeSeat)leaveFreeSeat();else{const s=nearestSeat();if(s)sitOnSeat(s);}return;}
      if(e.code==='Space'){if(e.target?.closest?.('button, a[href], summary, [role="button"]'))return;e.preventDefault();if(!e.repeat){markLocal('keyboard');startJump();}return;}
      if(e.code==='KeyG'){
        e.preventDefault();if(e.repeat)return;
        if(stanceBlocksGuide()){options.onToast?.('Wstań, aby skorzystać z prowadzenia.');return;}
        if(!keys.size&&!contacts.size&&stickId===null&&!drag){markLocal('keyboard');startAssist('keyboard');}
        return;
      }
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
    listen(doc,'mousemove',e=>{if(doc.pointerLockElement===canvas)look(e.movementX,e.movementY);});
    listen(canvas,'dblclick',e=>{if(!allow()||!canvas.requestPointerLock||(e.pointerType&&e.pointerType!=='mouse'))return;
      try{const p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch(err){} });
    listen(doc,'pointerlockchange',()=>{const l=doc.pointerLockElement===canvas;if(locked&&!l&&!ignoreUnlock)pause();locked=l;ignoreUnlock=false;drag=null;if(l&&!allow())unlock();});
    // Pad works without pointer lock. Created controls live only inside the designated touch UI.
    // Capture is best-effort (for example after a DOM/layout change on mobile).
    // idempotent window-level release also covers a finger or mouse ending off-control.
    function releasePointer(e){
      endDrag(e);contacts.delete(e.pointerId);
      if(stickId===e.pointerId){stickCenter();stickId=null;}
      if(sprintId===e.pointerId){sprintId=null;sprintTouch=false;}
    }
    for(const t of ['pointerup','pointercancel'])listen(win,t,releasePointer);
    const pad=doc.getElementById&&doc.getElementById('touch-pad');
    if(pad){const dirs=Array.from(pad.querySelectorAll('[data-dir]'));
      function capture(el,e){if(el.setPointerCapture)try{el.setPointerCapture(e.pointerId);}catch(err){} if(e.cancelable)e.preventDefault();}
      if(dirs.length){for(const b of dirs){listen(b,'pointerdown',e=>{if(!allow())return;markLocal('touch');contacts.set(e.pointerId,b.dataset.dir);if(b.dataset.dir==='sprint'&&settings.sprintToggle)sprintLatched=!sprintLatched;capture(b,e);});for(const t of ['pointerup','pointercancel','lostpointercapture'])listen(b,t,e=>contacts.delete(e.pointerId));}}
      else{
        const ring=doc.createElement('div'), knob=doc.createElement('span'), sprint=doc.createElement('button');stickKnob=knob;
        ring.className='school-thumbstick';ring.setAttribute('role','group');ring.setAttribute('aria-label','Drążek ruchu');ring.title='Przeciągnij kciuk, aby iść';
        ring.style.cssText='position:relative;width:96px;height:96px;box-sizing:border-box;touch-action:none;border-radius:50%;border:1.5px solid #ffffffbf;background:#1736456b;box-shadow:0 3px 14px #102e3540;display:grid;place-items:center;user-select:none;';
        knob.style.cssText='width:40px;height:40px;border-radius:50%;background:#fbf6e8cd;border:2px solid #fff;box-shadow:0 2px 6px #152d3866;pointer-events:none;';
        ring.appendChild(knob);pad.appendChild(ring);added.push(ring);
        sprint.type='button';sprint.className='school-sprint-btn';sprint.textContent='Bieg';sprint.setAttribute('aria-label','Bieg — przytrzymaj, aby biec');sprint.style.cssText='position:absolute;left:103px;bottom:2px;min-width:50px;min-height:44px;touch-action:none;user-select:none;border:1px solid #fff;border-radius:20px;background:#1a3e48d9;color:white;font:600 14px system-ui;';
        pad.appendChild(sprint);added.push(sprint);
        function placeStick(e){const rect=ring.getBoundingClientRect(),rx=(e.clientX-rect.left-rect.width*.5)/(rect.width*.40||1),rz=(rect.top+rect.height*.5-e.clientY)/(rect.height*.40||1),len=Math.hypot(rx,rz),a=Math.max(1,len);stickX=rx/a;stickY=rz/a;if(len<.08)stickX=stickY=0;knob.style.transform='translate('+Math.round(stickX*24)+'px,'+Math.round(-stickY*24)+'px)';}
        listen(ring,'pointerdown',e=>{if(!allow()||stickId!==null)return;markLocal('touch');stickId=e.pointerId;capture(ring,e);placeStick(e);});listen(ring,'pointermove',e=>{if(stickId===e.pointerId)placeStick(e);});
        listen(sprint,'pointerdown',e=>{if(!allow()||sprintId!==null)return;markLocal('touch');sprintId=e.pointerId;if(settings.sprintToggle)sprintLatched=!sprintLatched;else sprintTouch=true;capture(sprint,e);});
        for(const t of ['pointerup','pointercancel','lostpointercapture']){listen(ring,t,e=>{if(stickId===e.pointerId){stickCenter();stickId=null;}});listen(sprint,t,e=>{if(sprintId===e.pointerId){sprintId=null;sprintTouch=false;}});}
      }
      // Nested wrapper is deliberately separate from the direct sprint-button styling.
      // It occupies its own row above the entire touch pad (including compact layouts).
      jumpButton=doc.createElement('button');jumpButton.type='button';jumpButton.textContent='Skok';jumpButton.setAttribute('aria-label','Skok');jumpButton.className='school-jump-btn';jumpButton.style.cssText='position:absolute;left:103px;bottom:52px;min-width:50px;min-height:44px;touch-action:none;border:1px solid white;border-radius:20px;background:#315c6b;color:white;font:650 14px system-ui;';pad.appendChild(jumpButton);added.push(jumpButton);
      listen(jumpButton,'click',e=>{e.preventDefault?.();e.stopPropagation?.();if(allow()){markLocal('touch');startJump();}});
      const crouchWrap=doc.createElement('div');crouchWrap.className='school-crouch-wrap';crouchWrap.style.cssText='position:absolute;left:106px;bottom:102px;pointer-events:auto;';
      crouchButton=doc.createElement('button');crouchButton.type='button';crouchButton.className='school-crouch-btn';crouchButton.textContent='Kucnij';crouchButton.setAttribute('aria-label','Kucnij — przełącz pozycję');crouchButton.setAttribute('aria-pressed','false');crouchButton.style.cssText='min-height:44px;padding:0 10px;touch-action:none;border:1px solid white;border-radius:20px;background:#315c6b;color:white;font:650 13px system-ui;';
      crouchWrap.appendChild(crouchButton);pad.appendChild(crouchWrap);added.push(crouchWrap);
      listen(crouchButton,'click',e=>{e.preventDefault?.();e.stopPropagation?.();if(allow()&&!freeSeat){markLocal('touch');touchCrouch=!touchCrouch;crouchButton.setAttribute('aria-pressed',String(touchCrouch));syncSeatControls();}});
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
    const npcs=(world.npcs||[]).map((p,i)=>({id:p.id,name:p.name,role:p.role,color:p.color,kind:p.kind,staffName:p.staffName,teacherKey:p.teacherKey,subjects:Array.isArray(p.subjects)?p.subjects.slice():undefined,appearance:p.appearance,x:num(p.x),z:num(p.z),y:floorZones.length?baseY(num(p.x),num(p.z)):num(p.y),floor:zoneAt(num(p.x),num(p.z))?.id??num(p.floor,0),yaw:num(p.yaw),stride:i*.87,moving:false,walkPhase:(i*.87)%TAU,walkBlend:0,moveSpeed:0,turning:0}));
    const npcById=new Map(npcs.map(p=>[p.id,p]));
    const walkers=(world.npcs||[]).map((p,i)=>{const route=[{x:num(p.x),z:num(p.z)},...(p.waypoints||[]).filter(q=>Number.isFinite(q.x)&&Number.isFinite(q.z))];return {route,defaultRoute:route,routeKey:'default',index:route.length>1?1:0,dir:1,speed:clamp(num(p.speed,.58+(i%4)*.105),.35,1.2),wait:.35+(i%5)*.49,speedNow:0,legDistance:0};});
    let teachingSubject=null;
    function setTeachingSubject(subject){
      subject=typeof subject==='string'&&subject.length>0&&subject.length<80?subject:null;if(dead||subject===teachingSubject)return 0;teachingSubject=subject;
      let changed=0;
      // Virtual school lesson transitions only. Alternate symbolic routes are authored
      // for this fictional game; no real-world time, tracking or location is consulted.
      for(let i=0;i<npcs.length;i++){const source=world.npcs[i],n=npcs[i],w=walkers[i];if(n.kind!=='teacher'||!source.subjectRoutes)continue;
        const alternate=subject&&Object.prototype.hasOwnProperty.call(source.subjectRoutes,subject)&&Array.isArray(source.subjectRoutes[subject])?source.subjectRoutes[subject]:null;
        const key=alternate?'subject:'+subject:'default';if(w.routeKey===key)continue;
        const route=alternate?alternate.map(q=>({x:q?.x,z:q?.z})):w.defaultRoute;
        if(!route.length||route.some((q,j)=>!Number.isFinite(q.x)||!Number.isFinite(q.z)||!sameZone(source.x,source.z,q.x,q.z)||blocked(q.x,q.z,.20)||(j>0&&!lineClear(route[j-1].x,route[j-1].z,q.x,q.z,.20))))continue;
        const start=route[0];w.route=route;w.routeKey=key;w.index=route.length>1?1:0;w.dir=1;w.wait=.3+(i%5)*.11;w.speedNow=0;w.legDistance=0;
        n.x=start.x;n.z=start.z;n.y=baseY(n.x,n.z);n.floor=zoneAt(n.x,n.z)?.id??num(source.floor,0);n.moving=false;n.moveSpeed=n.walkBlend=n.turning=0;n.stride=i*.87;n.walkPhase=n.stride%TAU;n.teachingSubject=alternate?subject:null;
        if(route.length>1)n.yaw=Math.atan2(route[1].x-n.x,route[1].z-n.z);
        if(navTarget?.id===n.id)stopAssist();for(const k of fields.keys())if(k.startsWith(n.id+':mobile:'))fields.delete(k);routeMemo=null;changed++;
      }return changed;
    }
    // Fictional pedestrian animation: accelerate/brake, turn before walking, and
    // advance the gait from actual distance. No use of any real person's gait.
    function stepNPCs(dt){if(dt<=0)return;for(let i=0;i<npcs.length;i++){
      const p=npcs[i],w=walkers[i];p.moving=false;p.moveSpeed=0;p.turning=0;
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
      if(w.route.length<2){w.speedNow=0;gait(0);continue;}
      // A selected dynamic actor must remain available when guidance declares arrival.
      // Teachers retain their existing close-range social pause when unselected;
      // other actors pause here only if explicitly selected and visible.
      const isTarget=dynamicInteraction(navTarget)&&(navTarget.npcId||navTarget.id)===p.id;
      const pauseRadius=isTarget?Math.max(.95,num(navTarget.radius,1.45)+.03):.95;
      if((isTarget||p.kind==='teacher')&&sameZone(p.x,p.z,camera.x,camera.z)&&Math.hypot(p.x-camera.x,p.z-camera.z)<pauseRadius&&lineClear(p.x,p.z,camera.x,camera.z,.028)){
        w.speedNow=0;if(Math.hypot(p.x-camera.x,p.z-camera.z)>.14)turn(Math.atan2(camera.x-p.x,camera.z-p.z),2.6);gait(0);continue;
      }
      if(w.wait>0){w.wait=Math.max(0,w.wait-dt);w.speedNow=0;gait(0);continue;}
      const t=w.route[w.index],dx=t.x-p.x,dz=t.z-p.z,dist=Math.hypot(dx,dz);
      if(dist<.012){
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
      const xx=p.x+dx/dist*step,zz=p.z+dz/dist*step;
      if(!sameZone(p.x,p.z,xx,zz)||!lineClear(p.x,p.z,xx,zz,.17)){
        w.dir*=-1;w.index=clamp(w.index+w.dir,0,w.route.length-1);w.wait=.65;w.speedNow=0;w.legDistance=0;gait(0);continue;
      }
      p.x=xx;p.z=zz;w.legDistance+=step;
      if(floorZones.length){p.y=baseY(xx,zz);p.floor=zoneAt(xx,zz)?.id??p.floor;}gait(step);
    }}
    function slide(dx,dz){const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.065));let sx=dx/steps,sz=dz/steps;
      for(let i=0;i<steps;i++){let x=camera.x,z=camera.z;if(sameZone(x,z,x+sx,z+sz)&&lineClear(x,z,x+sx,z+sz)){camera.x=x+sx;camera.z=z+sz;continue;}
        if(sameZone(x,z,x+sx,z)&&lineClear(x,z,x+sx,z))camera.x+=sx;else{sx=0;vx=0;}if(sameZone(camera.x,z,camera.x,z+sz)&&lineClear(camera.x,z,camera.x,z+sz))camera.z+=sz;else{sz=0;vz=0;}
      }syncHeight();}
    const PAD_MOVE_DEAD=.18,PAD_LOOK_DEAD=.20;
    function padAxes(ax,ay,deadzone){ax=clamp(num(ax),-1,1);ay=clamp(num(ay),-1,1);const mag=Math.hypot(ax,ay);if(mag<=deadzone)return [0,0];const scaled=(Math.min(1,mag)-deadzone)/(1-deadzone);return [ax/mag*scaled,ay/mag*scaled];}
    function pollGamepad(localActive){
      let pad=null;
      try{const nav=win.navigator;if(nav&&typeof nav.getGamepads==='function'){const pads=Array.from(nav.getGamepads()||[]).filter(p=>p&&p.connected!==false&&p.axes?.length>=4&&p.buttons?.length>=10&&(p.mapping==='standard'||!p.mapping));pad=pads.find(p=>(p.index+'|'+p.id)===padIdentity)||pads[0]||null;}}catch(e){}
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
      if(getNear()===navTarget){stopAssist();options.onToast?.('Jesteś na miejscu. Naciśnij E lub użyj przycisku interakcji.');return true;}
      let route=getRoute(navTarget);
      if(!route){if(dynamicInteraction(navTarget)&&(assistMissing+=t)<1.6){assistSpeed=0;vx=vz=0;updateViewMotion(t,0);return true;}stopAssist();options.onToast?.('Nie znaleziono przejścia. Podejdź do korytarza i spróbuj ponownie.');return true;}assistMissing=0;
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
      const actual=Math.hypot(camera.x-x,camera.z-z);updateViewMotion(t,actual);
      if(len>.006&&actual<len*.15)assistStall+=t;else assistStall=0;
      if(assistStall>1.1){routeMemo=null;stopAssist();options.onToast?.('Zatrzymano prowadzenie przy przeszkodzie. Zrób krok samodzielnie.');}
      return true;
    }
    function update(dt,active=true){
      if(dead)return;
      const prev=live;live=!!active;
      if(lessonSeat){
        const resumed=live&&!doc.hidden&&focusActive&&(!options.canInput||options.canInput());
        if(!resumed)lessonSeat.sawPause=true;
        if(resumed&&(lessonSeat.sawPause||now()-lessonSeat.started>500))leaveLessonSeat();
        if(lessonSeat){resetClock();syncHeight();return;}
      }
      syncHeight();
      if(!allow()){
        if(prev){clear();unlock();}
        else{resetClock();disarmPad();clearJump();clearCrouch();resetViewMotion();syncSeatControls();syncHeight();}
        return;
      }

      // Poll the controller and consume one-shot button edges exactly once per
      // outer frame. Substeps reuse this action state, not the browser API.
      const g=pollGamepad((assistSource!==null&&assistSource!=='gamepad')||
        keys.size>0||contacts.size>0||stickId!==null||sprintTouch||touchCrouch||!!drag||now()-localLookAt<130);
      padCrouch=!!g?.crouch;
      if(g?.pause){unlock();pause();return;}
      if(g?.jump){stopAssist();startJump();}
      if(g?.interact){stopAssist();const selected=interact();if(selected||!allow())return;}
      const padManual=!!(g&&(g.lateral||g.forward||g.lx||g.ly||g.sprint||g.crouch));
      if(!g?.assist){assistPadBlocked=false;if(assistSource==='gamepad')stopAssist();}
      if(g?.assistPressed&&stanceBlocksGuide()){
        assistPadBlocked=true;stopAssist();options.onToast?.('Wstań, aby skorzystać z prowadzenia.');
      }else if(padManual){if(g?.assist)assistPadBlocked=true;stopAssist();}
      else if(g?.assistPressed&&!assistPadBlocked){startAssist('gamepad');}
      if(!allow())return;

      // Sample held keyboard/touch controls once. All authoritative walking,
      // turning, jumping and guided motion use a bounded, fixed 120Hz clock.
      // NPCs have their own 60Hz cadence, independent of render refresh.
      const down=k=>keys.has(k)?1:0,press=new Set(contacts.values()),has=k=>press.has(k)?1:0;
      const turnRate=(down('ArrowRight')-down('ArrowLeft'))*1.98+(g?.lx||0)*2.65*settings.sensitivity;
      const pitchRate=-(g?.ly||0)*1.95*settings.sensitivity*(settings.invertY?-1:1);
      const lateral=down('KeyD')-down('KeyA')+has('right')-has('left')+stickX+(g?.lateral||0);
      const forward=(down('KeyW')||down('ArrowUp'))-(down('KeyS')||down('ArrowDown'))+has('forward')-has('back')+stickY+(g?.forward||0);
      const sprint=!!(g?.sprint||(settings.sprintToggle?sprintLatched:down('ShiftLeft')||down('ShiftRight')||sprintTouch||has('sprint')));
      clock.advance(dt,t=>{
        if(!allow())return false;
        stepJump(t);stepCrouch(t);
        if(++npcDivider>=npcTicks){npcDivider=0;stepNPCs(npcTicks*t);}
        if(!freeSeat&&assistSource&&walkAssisted(t)){syncHeight();return true;}
        if(!allow())return false;
        const aim=core.lookStep(camera.yaw,camera.pitch,targetYaw,targetPitch,turnRate,pitchRate,t);
        camera.yaw=aim.yaw;camera.pitch=aim.pitch;targetYaw=aim.targetYaw;targetPitch=aim.targetPitch;
        if(freeSeat){syncHeight();return true;}
        const move=core.walkStep(vx,vz,camera.yaw,lateral,forward,sprint,t,crouchRequested()&&jumpTime<0);
        vx=move.vx;vz=move.vz;
        const x=camera.x,z=camera.z;
        if(move.dx||move.dz)slide(move.dx,move.dz);
        updateViewMotion(t,Math.hypot(camera.x-x,camera.z-z));syncHeight();
        return true;
      });
    }
    // Shell readiness must be synchronous: the very first key after showing
    // the canvas can precede requestAnimationFrame. Activation never polls an
    // already held pad or advances the simulation.
    function setActive(active=true){if(!active){update(0,false);return false;}if(dead)return false;live=true;return allow();}
    function dispose(){if(dead)return;dead=true;clear();unlock();while(listeners.length)listeners.pop()();for(const el of added)if(el.parentNode)el.parentNode.removeChild(el);}
    reset();const controls={walk:'WASD / ↑↓',turn:'← → lub przeciągnij widok',sprint:'Shift',jump:'Spacja / B / ○',crouch:'Przytrzymaj C (WASD) / Ctrl (strzałki) lub X / □',seat:'E / F: usiądź lub wstań',interact:'E',pause:'Esc',touch:'Lewy drążek: ruch. Przeciągnij widok: rozejrzyj się.',assist:'Przytrzymaj G, Y / △ na padzie lub „Prowadź” na ekranie dotykowym. Puść, aby stanąć.',gamepad:'Lewy drążek / krzyżak: ruch · prawy drążek: widok · A / ×: interakcja · B / ○: skok · X / □: kucanie · LB / L1 / L3: bieg · przytrzymaj Y / △: prowadzenie · Start / Options: menu'};
    return {camera,npcs,controls,startJump,update,setActive,isCrouched,getNear,interact,setRoom,reset,dispose,getRoute,getSettings,setSettings,clearInput,getPose,restorePose,getInputStatus,setNavigationTarget,getNavigationStatus,getFloor,getFloorTransition,useStairs,getInteractionPosition,goToInteraction,setTeachingSubject,seatAtLesson,leaveLessonSeat,getLessonSeat,getFreeSeat,sitOnSeat,leaveFreeSeat,getReducedMotion,setReducedMotion};
  }
  global.SchoolPlayer={create};
})(window);
