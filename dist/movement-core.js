/* Pure numerical movement primitives, shared by browser and Node regression tests. */
(function(root){
  'use strict';
  const profile=Object.freeze({
    capsuleRadius:.27, eyeHeight:1.65, seatHeight:1.24, freeSeatHeight:1.19, navigationSkin:.045,
    walkSpeed:3.45, runSpeed:5.55, crouchSpeed:1.65, crouchDrop:.58, crouchRate:6.5, jumpSeconds:.86, jumpPeak:.80, reducedJumpPeak:.12,
    timeHz:120, npcHz:60, maxFrameSeconds:.1
  });
  const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
  const num=(x,d=0)=>Number.isFinite(x)?x:d;
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

  // Accumulate in units of ticks: e.g. one 30Hz frame equals four authoritative
  // 120Hz steps. Bound catch-up even after a stalled device; lifecycle clears
  // discard residual time so gameplay cannot move on a hidden/paused screen.
  function createStepClock(){
    const hz=profile.timeHz, dt=1/hz, maxSteps=Math.round(profile.maxFrameSeconds*hz);
    let credit=0, generation=0;
    function reset(){credit=0;generation++;}
    function advance(seconds,step){
      const epoch=generation;
      credit+=clamp(num(seconds),0,profile.maxFrameSeconds)*hz;
      const n=Math.min(maxSteps,Math.floor(credit+1e-8));
      credit=Math.max(0,credit-n);
      let count=0;
      for(let i=0;i<n;i++){
        count++;
        if(step(dt)===false||epoch!==generation)break;
      }
      return count;
    }
    return Object.freeze({advance,reset});
  }

  function lookStep(yaw,pitch,targetYaw,targetPitch,turnRate,pitchRate,dt){
    targetYaw=wrap(targetYaw+turnRate*dt);
    targetPitch=clamp(targetPitch+pitchRate*dt,-1.03,1.08);
    const blend=-Math.expm1(-30*dt);
    return {
      yaw:wrap(yaw+wrap(targetYaw-yaw)*blend),
      pitch:pitch+(targetPitch-pitch)*blend,
      targetYaw,targetPitch
    };
  }

  function walkStep(vx,vz,yaw,lateral,forward,sprint,dt,crouching=false){
    const mag=Math.max(1,Math.hypot(lateral,forward));
    lateral/=mag;forward/=mag;
    const speed=crouching?profile.crouchSpeed:sprint?profile.runSpeed:profile.walkSpeed,s=Math.sin(yaw),c=Math.cos(yaw);
    const wantX=(lateral*c+forward*s)*speed,wantZ=(forward*c-lateral*s)*speed;
    const moving=Math.abs(lateral)+Math.abs(forward)>1e-6;
    // Analytical integration of acceleration/braking; a reversal accelerates
    // promptly without overshoot. Diagonal output cannot exceed nominal speed.
    const response=!moving?42:(vx*wantX+vz*wantZ<-.03||Math.hypot(vx,vz)>Math.hypot(wantX,wantZ)+.15)?18:11.5;
    const decay=Math.exp(-response*dt),integral=-Math.expm1(-response*dt)/response;
    const dx=wantX*dt+(vx-wantX)*integral,dz=wantZ*dt+(vz-wantZ)*integral;
    vx=wantX+(vx-wantX)*decay;vz=wantZ+(vz-wantZ)*decay;
    if(!moving&&Math.hypot(vx,vz)<.035)vx=vz=0;
    return {vx,vz,dx,dz};
  }

  function crouchStep(amount,target,reduced,dt){
    if(reduced)return target;
    return clamp(amount+Math.sign(target-amount)*Math.min(Math.abs(target-amount),dt*profile.crouchRate),0,1);
  }
  function jumpHeight(seconds,reduced){
    if(seconds<0||seconds>=profile.jumpSeconds)return 0;
    const t=seconds/profile.jumpSeconds;
    return (reduced?profile.reducedJumpPeak:profile.jumpPeak)*4*t*(1-t);
  }

  const api=Object.freeze({profile,clamp,num,wrap,createStepClock,lookStep,walkStep,crouchStep,jumpHeight});
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.SchoolMovementCore=api;
})(typeof window!=='undefined'?window:globalThis);
