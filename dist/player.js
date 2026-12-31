/* Jutrzenka — first-person walker. Positive z is forward; velocities are in m/s. */
(function (global) {
  'use strict';
  const core=global.SchoolMovementCore||(typeof module==='object'&&module.exports?require('./movement-core.js'):null);
  if(!core)throw new Error('Movement core must load before player.js');
  const Geometry=global.SchoolNavigationGeometry||(typeof module==='object'&&module.exports?require('./navigation-geometry.js'):null);
  const Planner=global.SchoolNavigationPlanner||(typeof module==='object'&&module.exports?require('./navigation-planner.js'):null);
  if(!Geometry||!Planner)throw new Error('Navigation modules must load before player.js');
  const {profile,clamp,num,wrap}=core;
  const TAU=2*Math.PI,R=profile.capsuleRadius,EYE=profile.eyeHeight,
    SEAT_EYE=profile.seatHeight,walkingSpeed=profile.walkSpeed;
  // Already canonical saved orientations must survive reload bit-for-bit.
  const canonicalYaw=a=>a>=-Math.PI&&a<=Math.PI?a:wrap(a);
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

    // Geometry and planner hold only the immutable fictional world; this
    // controller supplies the explicit live pose and dynamic interaction goal.
    const geometry=Geometry.create(world),planner=Planner.create(world,geometry);
    const {floorZones,rooms,regions,colliders,restrictToRooms,zoneAt,baseY,stair,physicalDistance,stairLeg,crossStair,
      sameZone,blocked,lineClear,insideCampus,pathClear}=geometry;
    function getFloor(){return zoneAt(camera.x,camera.z)?.id??0;}
    function crouchRequested(){return keys.has('KeyC')||keys.has('ControlLeft')||keys.has('ControlRight')||touchCrouch||padCrouch;}
    function isCrouched(){return crouchAmount>.05||(!freeSeat&&crouchRequested()&&jumpTime<0);}
    function stanceBlocksGuide(){return !!freeSeat||crouchRequested()||crouchAmount>.05;}
    // Strict presentation hint for conservative renderer optimizations. Never
    // persist a posture flag or infer standing from eye height inside a jump.
    function getRenderStanding(){return !dead&&!lessonSeat&&!freeSeat&&jumpTime<0&&crouchAmount===0&&!crouchRequested();}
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
      if(world.stair||!target||!floorZones.length)return null;if(typeof target==='string')target=(world.interactables||[]).find(q=>q.id===target);if(!target)return null;
      const pos=getInteractionPosition(target);if(!pos)return null;const here=zoneAt(camera.x,camera.z),there=zoneAt(pos.x,pos.z);if(!here||!there||here===there)return null;
      for(const q of world.interactables||[]){if(q.floor!==here.id||q.targetFloor!==there.id)continue;const link=stairLink(q);if(link&&link.a===here&&link.b===there)return link.p;}return null;
    }
    function useStairs(item){if(world.stair)return false;const link=stairLink(item);if(!allow()||!link||getFloor()!==link.a.id||getNear()!==link.p)return false;clearInput();return setRoom(link.p.targetX,link.p.targetZ,link.p.targetYaw);}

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
      const destination=getInteractionPosition(p);if(world.stair&&(!destination||destination.floor!==getFloor()||p.kind==='stairs'))return false;
      if(!dynamicInteraction(p))return setRoom(p.x,p.z,camera.yaw);
      const pos=destination,n=npcById.get(p.npcId||p.id);if(!pos||!n)return false;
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
      const previous=getStandingPose();clear();planner.resetRoute();freeSeat={id:nearby.id,previous};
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

    function matcher(target){const actual=(world.interactables||[]).find(p=>p===target||target.id!=null&&p.id===target.id);const moving=dynamicInteraction(actual);
      const point=moving?getInteractionPosition(actual):actual||target;if(!point)return null;const r=Math.max(.28,num(point.radius,1.2));
      const isGoal=(x,z,margin=0)=>{const pp=moving?getInteractionPosition(actual):point;return !!pp&&Math.hypot(x-pp.x,z-pp.z)<=r-Math.min(margin,r*.65)&&(!actual||canInteractAt(actual,x,z));};
      // A dynamic avatar may walk continuously. Share one obstacle field per small spatial bucket,
      // rather than rebuilding the entire walkable lattice on each animation frame.
      const bucket=.44,key=moving?[actual.id,'mobile',Math.floor(point.x/bucket),Math.floor(point.z/bucket),r,point.floor].join(':'):[actual?.id||'',point.x,point.z,r].join(':');
      return {point,r,isGoal,key,moving};
    }
    function getRoute(target){
      if(dead||stanceBlocksGuide()||!target)return null;
      if(typeof target==='string')target=(world.interactables||[]).find(p=>p.id===target);
      if(!target)return null;
      const pos=getInteractionPosition(target);if(!pos)return null;
      const x=camera.x,z=camera.z,across=!sameZone(x,z,pos.x,pos.z);
      if(stair){
        const here=getFloor(),there=zoneAt(pos.x,pos.z)?.id;
        // Clear an aligned landing before turning sideways; a diagonal toward
        // the next local corridor must not immediately re-enter the stair seam.
        if(here===there&&target.kind!=='stairs'&&here!==2){
          const seam=here===1?stair.exitZ:stair.entryZ,center=here===1?stair.upperX:stair.lowerX,dir=here===1?1:-1;
          const ahead=dir*(z-seam),end=seam+dir*.38;
          if(ahead>=0&&ahead<.30&&Math.abs(x-center)<1.12&&pathClear(x,z,x,end,R))return {distance:Math.abs(end-z),next:{x,z:end},length:1,approximate:true,walkingStairs:true,stairStage:'landing',targetFloor:there};
        }
        if(across){const leg=stairLeg(here,there);if(!leg)return null;
          const approach={x:leg.center,z:leg.seam-leg.dir*.35},through={x:leg.center,z:leg.seam+leg.dir*.32};
          const canCross=(px,pz)=>!!crossStair(px,pz,through.x,through.z,R);
          const tag={walkingStairs:true,stairStage:'approach',targetFloor:there,nextFloor:leg.next};
          if(Math.hypot(x-approach.x,z-approach.z)<.56&&canCross(x,z))return {distance:Math.max(.4,Math.hypot(through.x-x,through.z-z)),next:through,length:1,approximate:true,...tag,stairStage:'crossing'};
          const m=matcher({id:'stair-route-'+here+'-'+leg.next,x:approach.x,z:approach.z,radius:.35});
          // Every planner approach goal must actually be able to cross the
          // seam. Do not report a zero-length arrival at a blocked edge.
          const original=m.isGoal;m.isGoal=(px,pz,margin=0)=>original(px,pz,margin)&&canCross(px,pz);
          const route=planner.findRoute(camera,m);return route?{...route,...tag}:null;
        }
        return planner.findRoute(camera,matcher(target));
      }
      const via=across?getFloorTransition(target):null;if(across&&!via)return null;
      const route=planner.findRoute(camera,matcher(via||target));return route&&via?{...route,needsStairs:true,via}:route;
    }

    // Only the static lattice is prewarmed; exact routes and dynamic goal fields
    // are still calculated on demand. A browser without idle callbacks retains
    // the identical synchronous path. Disposal always cancels pending work.
    let idleTask=null,idleGeneration=0,navigationPrepared=false;
    function prepareNavigation(budget=256){
      if(dead)return {complete:true,ready:0,unavailable:0,total:0,worked:0};
      const state=planner.prepare(camera,budget);
      navigationPrepared=state.complete;
      return state;
    }
    function scheduleNavigation(){
      if(dead||doc.hidden||navigationPrepared||idleTask!==null||options.prewarmNavigation===false||typeof win.requestIdleCallback!=='function')return;
      const generation=idleGeneration;
      idleTask=win.requestIdleCallback(deadline=>{
        if(generation!==idleGeneration)return; // canceled callback, not the current handle
        idleTask=null;
        if(dead||doc.hidden)return;
        // Tight chunks cap work per idle slice; deadline checks are between
        // chunks, and a pending grid can be completed synchronously by getRoute.
        for(let i=0;i<8&&deadline.timeRemaining()>1;i++){
          if(prepareNavigation(128).complete)return;
        }
        scheduleNavigation();
      });
    }
    function pauseNavigation(){
      idleGeneration++;
      if(idleTask!==null&&typeof win.cancelIdleCallback==='function')win.cancelIdleCallback(idleTask);
      idleTask=null;
    }
    function cancelNavigation(){pauseNavigation();planner.dispose();}

    function interact(){if(!allow())return null;const item=getNear();if(item?.kind==='stand')return leaveFreeSeat()?item:null;if(item?.kind==='seat')return sitOnSeat(item)?item:null;if(item&&options.onInteract){clear();unlock();options.onInteract(item);}return item;}
    function reset(){const p=world.spawn||{};if(!setRoom(num(p.x),num(p.z),num(p.yaw)))setRoom(0,0,0);}
    function setRoom(x,z,yaw){if(!place(x,z))return false;lessonSeat=freeSeat=null;planner.resetRoute();clear();syncHeight();camera.pitch=targetPitch=0;targetYaw=camera.yaw=canonicalYaw(num(yaw,camera.yaw));return true;}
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
      clearInput();planner.resetRoute();lessonSeat={itemId:p.id,roomId:room.id,previous,started:now(),sawPause:!live||!!doc.hidden||!focusActive||!!(options.canInput&&!options.canInput())};
      camera.x=chosen.x;camera.z=chosen.z;camera.yaw=targetYaw=yaw;camera.pitch=targetPitch=.10;syncHeight();return true;
    }
    function leaveLessonSeat(){
      if(!lessonSeat)return false;const p=lessonSeat.previous;lessonSeat=null;clearInput();planner.resetRoute();
      if(!setRoom(p.x,p.z,p.yaw)){restorePose(p);return true;}camera.pitch=targetPitch=clamp(num(p.pitch),-1.03,1.08);return true;
    }
    function restorePose(pose){
      if(dead)return {restored:false,kind:'unavailable',pose:getPose()};lessonSeat=freeSeat=null;
      const spawn=world.spawn||{};let sx=num(spawn.x),sz=num(spawn.z),sy=wrap(num(spawn.yaw));
      const fallback=()=>{clearInput();reset();return {restored:false,kind:'spawn',pose:getPose()};};
      if(!pose||!Number.isFinite(pose.x)||!Number.isFinite(pose.z))return fallback();
      const x=pose.x,z=pose.z;let zone=zoneAt(x,z);
      if(floorZones.length){if(!zone){let nearest=Infinity;for(const q of floorZones){const d=Math.hypot(x-clamp(x,q.minX,q.maxX),z-clamp(z,q.minZ,q.maxZ));if(d<nearest&&d<=2.4){nearest=d;zone=q;}}}if(!zone)return fallback();
        if(zoneAt(sx,sz)!==zone){
          if(stair){
            // Legacy saved poses retain their logical chart coordinates. Use
            // a real walkable seam anchor instead of an obsolete lift/portal.
            const lower={x:stair.lowerX,z:stair.entryZ-.45},flight={x:stair.stairX,z:stair.entryZ+.20},upper={x:stair.upperX,z:stair.exitZ+.50};
            if(!crossStair(lower.x,lower.z,lower.x,stair.entryZ+.20,R)||!pathClear(flight.x,flight.z,stair.stairX,stair.exitZ-.30,R)||!crossStair(stair.stairX,stair.exitZ-.30,stair.stairX,stair.exitZ+.20,R)||!pathClear(upper.x,stair.exitZ+.20,upper.x,upper.z,R))return fallback();
            const spawnGoal=matcher({x:sx,z:sz,radius:.65});if(!planner.canReach(lower,spawnGoal,spawn))return fallback();
            if(zone.id===1){sx=upper.x;sz=upper.z;sy=0;}else if(zone.id===2){sx=stair.stairX;sz=(stair.entryZ+stair.exitZ)/2;sy=0;}else return fallback();
          }else if(world.stair)return fallback();
          else{const inbound=(world.interactables||[]).map(stairLink).find(link=>link&&link.b===zone);if(!inbound)return fallback();sx=inbound.p.targetX;sz=inbound.p.targetZ;sy=wrap(inbound.p.targetYaw);}
        }}
      // Explicit bounds prevent corrupt storage from placing the player outside the fictional campus.
      let l=sx-4,r=sx+4,n=sz-4,f=sz+4;
      if(zone){l=zone.minX;r=zone.maxX;n=zone.minZ;f=zone.maxZ;}
      else if(restrictToRooms){l=Infinity;r=-Infinity;n=Infinity;f=-Infinity;for(const b of regions){l=Math.min(l,b[0]);n=Math.min(n,b[1]);r=Math.max(r,b[2]);f=Math.max(f,b[3]);}}
      else {for(const b of colliders){l=Math.min(l,b.l-2);n=Math.min(n,b.n-2);r=Math.max(r,b.r+2);f=Math.max(f,b.f+2);}for(const p of world.interactables||[]){if(Number.isFinite(p.x+p.z)){l=Math.min(l,p.x-2);n=Math.min(n,p.z-2);r=Math.max(r,p.x+2);f=Math.max(f,p.z+2);}}}
      if(x<l-2.4||x>r+2.4||z<n-2.4||z>f+2.4)return fallback();
      const reachGoal=matcher({x:sx,z:sz,radius:.65});
      function safe(px,pz){
        if(px<l||px>r||pz<n||pz>f||(floorZones.length&&zoneAt(px,pz)!==zone)||(restrictToRooms&&!insideCampus(px,pz))||blocked(px,pz))return false;
        if(Math.hypot(px-sx,pz-sz)<15&&pathClear(px,pz,sx,sz,R))return true;
        return planner.canReach({x:px,z:pz},reachGoal,camera);
      }
      let px=x,pz=z,kind='exact';
      if(!safe(px,pz)){let found=false;for(let ring=1;ring<=20&&!found;ring++){const d=ring*.12,steps=Math.max(8,Math.ceil(TAU*d/.16));for(let j=0;j<steps;j++){const a=j*TAU/steps,xx=x+Math.sin(a)*d,zz=z+Math.cos(a)*d;if(safe(xx,zz)){px=xx;pz=zz;found=true;break;}}}if(!found)return fallback();kind='nearby';}
      clearInput();planner.resetRoute();camera.x=px;camera.z=pz;syncHeight();camera.yaw=targetYaw=canonicalYaw(num(pose.yaw,sy));camera.pitch=targetPitch=clamp(num(pose.pitch,0),-1.03,1.08);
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
    listen(doc,'visibilitychange',()=>{if(doc.hidden){clear();unlock();pauseNavigation();}else scheduleNavigation();});
    listen(win,'pagehide',pauseNavigation);listen(win,'pageshow',scheduleNavigation);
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
    const npcs=(world.npcs||[]).map((p,i)=>({id:p.id,name:p.name,role:p.role,color:p.color,kind:p.kind,staffName:p.staffName,teacherKey:p.teacherKey,subjects:Array.isArray(p.subjects)?p.subjects.slice():undefined,appearance:p.appearance,fictionalCash:p.fictionalCash===true,snackKind:p.snackBreaks===true?'chips':null,snackTime:0,x:num(p.x),z:num(p.z),y:floorZones.length?baseY(num(p.x),num(p.z)):num(p.y),floor:zoneAt(num(p.x),num(p.z))?.id??num(p.floor,0),yaw:num(p.yaw),stride:i*.87,moving:false,walkPhase:(i*.87)%TAU,walkBlend:0,moveSpeed:0,turning:0}));
    const npcById=new Map(npcs.map(p=>[p.id,p]));
    const walkers=(world.npcs||[]).map((p,i)=>{const route=[{x:num(p.x),z:num(p.z)},...(p.waypoints||[]).filter(q=>Number.isFinite(q.x)&&Number.isFinite(q.z))];return {route,defaultRoute:route,routeKey:'default',index:route.length>1?1:0,dir:1,speed:clamp(num(p.speed,.58+(i%4)*.105),.35,1.2),wait:p.snackBreaks===true?5:.35+(i%5)*.49,snackBreaks:p.snackBreaks===true,snackIndex:0,speedNow:0,legDistance:0};});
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
        if(!route.length||route.some((q,j)=>!Number.isFinite(q.x)||!Number.isFinite(q.z)||!sameZone(stair?route[0].x:source.x,stair?route[0].z:source.z,q.x,q.z)||blocked(q.x,q.z,.20)||(j>0&&!lineClear(route[j-1].x,route[j-1].z,q.x,q.z,.20))))continue;
        const start=route[0];w.route=route;w.routeKey=key;w.index=route.length>1?1:0;w.dir=1;w.wait=.3+(i%5)*.11;w.speedNow=0;w.legDistance=0;
        n.x=start.x;n.z=start.z;n.y=baseY(n.x,n.z);n.floor=zoneAt(n.x,n.z)?.id??num(source.floor,0);n.moving=false;n.moveSpeed=n.walkBlend=n.turning=0;n.stride=i*.87;n.walkPhase=n.stride%TAU;n.teachingSubject=alternate?subject:null;
        if(route.length>1)n.yaw=Math.atan2(route[1].x-n.x,route[1].z-n.z);
        if(navTarget?.id===n.id)stopAssist();planner.invalidateMoving(n.id);changed++;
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
      if(w.wait>0){w.wait=Math.max(0,w.wait-dt);w.speedNow=0;gait(0);if(w.snackBreaks&&p.snackKind){p.snackTime+=dt;if(w.wait===0){p.snackKind=null;p.snackTime=0;}}continue;}
      p.snackKind=null;p.snackTime=0;
      const t=w.route[w.index],dx=t.x-p.x,dz=t.z-p.z,dist=Math.hypot(dx,dz);
      if(dist<.012){
        // Both ends pause briefly, but a straight intermediate segment can be
        // traversed continuously. Duplicate start waypoints are harmless.
        if(w.index===w.route.length-1||w.index===0){w.dir=w.index===0?1:-1;w.wait=.8+((i+w.index)%3)*.51;w.speedNow=0;if(w.snackBreaks){w.snackIndex=(w.snackIndex+1)%3;p.snackKind=['chips','fries','burger'][w.snackIndex];p.snackTime=0;w.wait=5;}}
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
      // A non-solid pedestrian yields instead of walking through a stationary
      // viewpoint. Test only nearby, visible same-floor actors; the route remains
      // authored and the player never acquires an additional collision obstacle.
      let available=dist;
      if(p.kind!=='teacher'){
        const px=camera.x-p.x,pz=camera.z-p.z,near2=px*px+pz*pz;
        const radius=.68;
        if(near2<2.1*2.1&&sameZone(p.x,p.z,camera.x,camera.z)){
          const along=(px*dx+pz*dz)/dist,perp2=Math.max(0,near2-along*along);
          if(along>0&&perp2<radius*radius&&lineClear(p.x,p.z,camera.x,camera.z,.028)){
            available=Math.min(dist,Math.max(0,along-Math.sqrt(radius*radius-perp2)));
            if(available<dist)exitSpeed=0;
          }
        }
      }
      const alignment=clamp((Math.cos(wrap(heading-p.yaw))-.45)/.55,0,1);
      const goal=Math.min(w.speed*alignment,Math.sqrt(exitSpeed*exitSpeed+2*2.7*available));
      const before=w.speedNow;w.speedNow=clamp(before+clamp(goal-before,-2.7*dt,2.1*dt),0,w.speed);
      // Do not slide sideways/backwards while turning in place. A hard cap on
      // travel guarantees the pedestrian never takes an overshooting step.
      const requested=(before+w.speedNow)*.5*dt*alignment,step=Math.min(available,requested);
      if(available<dist&&requested>=available-1e-8)w.speedNow=0;
      if(step<1e-7){gait(0);continue;}
      const xx=p.x+dx/dist*step,zz=p.z+dz/dist*step;
      if(!sameZone(p.x,p.z,xx,zz)||!lineClear(p.x,p.z,xx,zz,.17)){
        w.dir*=-1;w.index=clamp(w.index+w.dir,0,w.route.length-1);w.wait=.65;w.speedNow=0;w.legDistance=0;gait(0);continue;
      }
      p.x=xx;p.z=zz;w.legDistance+=step;
      if(floorZones.length){p.y=baseY(xx,zz);p.floor=zoneAt(xx,zz)?.id??p.floor;}gait(step);
    }}
    function slide(dx,dz){
      const moved=geometry.slide(camera.x,camera.z,dx,dz),before=getFloor();
      camera.x=moved.x;camera.z=moved.z;if(getFloor()!==before)planner.resetRoute();if(moved.blockedX)vx=0;if(moved.blockedZ)vz=0;syncHeight();
    }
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
      if(d<.045){planner.resetRoute();route=getRoute(navTarget);if(route){dx=route.next.x-x;dz=route.next.z-z;d=Math.hypot(dx,dz);}}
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
      if(assistStall>1.1){planner.resetRoute();stopAssist();options.onToast?.('Zatrzymano prowadzenie przy przeszkodzie. Zrób krok samodzielnie.');}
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
        updateViewMotion(t,physicalDistance(x,z,camera.x,camera.z));syncHeight();
        return true;
      });
    }
    // Shell readiness must be synchronous: the very first key after showing
    // the canvas can precede requestAnimationFrame. Activation never polls an
    // already held pad or advances the simulation.
    function setActive(active=true){if(!active){update(0,false);return false;}if(dead)return false;live=true;return allow();}
    function dispose(){if(dead)return;dead=true;clear();unlock();cancelNavigation();while(listeners.length)listeners.pop()();for(const el of added)if(el.parentNode)el.parentNode.removeChild(el);}
    reset();scheduleNavigation();const controls={walk:'WASD / ↑↓',turn:'← → lub przeciągnij widok',sprint:'Shift',jump:'Spacja / B / ○',crouch:'Przytrzymaj C (WASD) / Ctrl (strzałki) lub X / □',seat:'E / F: usiądź lub wstań',interact:'E',pause:'Esc',touch:'Lewy drążek: ruch. Przeciągnij widok: rozejrzyj się.',assist:'Przytrzymaj G, Y / △ na padzie lub „Prowadź” na ekranie dotykowym. Puść, aby stanąć.',gamepad:'Lewy drążek / krzyżak: ruch · prawy drążek: widok · A / ×: interakcja · B / ○: skok · X / □: kucanie · LB / L1 / L3: bieg · przytrzymaj Y / △: prowadzenie · Start / Options: menu'};
    return {camera,npcs,controls,startJump,update,setActive,prepareNavigation,isCrouched,getRenderStanding,getNear,interact,setRoom,reset,dispose,getRoute,getSettings,setSettings,clearInput,getPose,restorePose,getInputStatus,setNavigationTarget,getNavigationStatus,getFloor,getFloorTransition,useStairs,getInteractionPosition,goToInteraction,setTeachingSubject,seatAtLesson,leaveLessonSeat,getLessonSeat,getFreeSeat,sitOnSeat,leaveFreeSeat,getReducedMotion,setReducedMotion};
  }
  global.SchoolPlayer={create};
})(window);
