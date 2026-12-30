/* Dobrowolny zegar lekcji w grze. Nie wpływa na oceny, XP ani frekwencję. */
(function(root){
  'use strict';
  const phases=Object.freeze([
    Object.freeze({id:'intro',label:'Wprowadzenie',durationMs:5*60000}),
    Object.freeze({id:'theory',label:'Teoria',durationMs:10*60000}),
    Object.freeze({id:'examples',label:'Przykłady',durationMs:10*60000}),
    Object.freeze({id:'practice',label:'Samodzielna praktyka',durationMs:15*60000}),
    Object.freeze({id:'summary',label:'Podsumowanie',durationMs:5*60000})
  ]);
  let sum=0;const boundaries=phases.map(p=>sum+=p.durationMs),totalMs=sum;
  function create(options={}){
    const now=typeof options?.now==='function'?options.now:
      typeof root.performance?.now==='function'?()=>root.performance.now():Date.now;
    const rate=[1,3,9].includes(options?.rate)?options.rate:1;
    let elapsedMs=0,skippedMs=0,positionMs=0,started=false,running=false,anchor=null;
    const done=()=>started&&positionMs>=totalMs;
    function readTime(){try{const t=now();return typeof t==='number'&&Number.isFinite(t)?t:null;}catch(_){return null;}}
    function sync(){
      if(!running||done())return;
      const t=readTime();if(t===null)return;
      if(anchor===null){anchor=t;return;}
      if(t<=anchor)return; // A rollback must not credit the same interval twice.
      const delta=Math.min((totalMs-positionMs)/rate,t-anchor);
      anchor=t;elapsedMs+=delta;positionMs=Math.min(totalMs,positionMs+delta*rate);
      if(done()){running=false;anchor=null;}
    }
    function indexAt(){if(done())return phases.length;const i=boundaries.findIndex(end=>positionMs<end);return i<0?phases.length:i;}
    function state(){
      const index=indexAt(),p=phases[index]||null,begin=index>0?boundaries[index-1]:0;
      return {
        elapsedMs,remainingMs:Math.max(0,totalMs-positionMs),phase:p?.id||'done',index,running,done:done(),started,
        phaseLabel:p?.label||'Lekcja zakończona',phaseElapsedMs:p?positionMs-begin:0,
        phaseRemainingMs:p?boundaries[index]-positionMs:0,phaseDurationMs:p?.durationMs||0,
        totalMs,rate,actualRemainingMs:Math.max(0,totalMs-positionMs)/rate,skippedMs,positionMs,finishedEarly:done()&&skippedMs>0
      };
    }
    function getState(){sync();return state();}
    function reset(){
      elapsedMs=0;skippedMs=0;positionMs=0;started=false;running=false;anchor=null;return state();
    }
    function resume(){
      sync();
      if(started&&!done()&&!running){const t=readTime();if(t!==null){anchor=t;running=true;}}
      return state();
    }
    function start(){
      sync();
      if(!started||done()){reset();started=true;}
      return resume();
    }
    function pause(){sync();running=false;anchor=null;return state();}
    function skipTo(target){
      // A chosen phase advance is distinct from time actually spent studying.
      const skip=Math.max(0,Math.min(totalMs,target)-positionMs);
      skippedMs+=skip;positionMs+=skip;
      if(done()){running=false;anchor=null;}
      return state();
    }
    function nextPhase(){sync();if(!started||done())return state();return skipTo(boundaries[indexAt()]);}
    function finishEarly(){sync();if(!started||done())return state();return skipTo(totalMs);}
    return {start,pause,resume,getState,nextPhase,finishEarly,reset};
  }
  root.SchoolClassroomClock=Object.freeze({create,phases,totalMs});
})(typeof window!=='undefined'?window:globalThis);
