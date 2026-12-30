/* Composition facade for the fictional local school journal. */
(function(root){
  'use strict';
  const common=typeof module==='object'&&!!module.exports;
  const D=common?require('./sim-domain.js'):root.SchoolSimDomain;
  const C=common?require('./sim-codec.js'):root.SchoolSimCodec;
  const S=common?require('./sim-storage.js'):root.SchoolSimStorage;
  const Q=common?require('./sim-selectors.js'):root.SchoolSimSelectors;
  const {fresh,immutableState,transition,VERSION}=D,{readLocal,decodeImport,compact,pretty}=C,{localSlot}=S,{bind}=Q;
  const KEY='szkola-jutrzenka.sim.v2',PREV='szkola-jutrzenka.sim.v1';
  function create(storage){
    if(storage===undefined){try{storage=root.localStorage;}catch(_){storage=null;}}
    const store=localSlot(storage,KEY,PREV);
    let s=immutableState(fresh()),cachedState=null,cachedText='';
    // State identity is the revision. Polling save() still reads the slot
    // but no longer serializes the whole growing journal when nothing changed.
    function compactSnapshot(){
      if(cachedState!==s){cachedText=compact(s);cachedState=s;}
      return cachedText;
    }
    function dispatch(command,ensurePersist=false){
      const changed=transition(s,command);
      if(changed.changed)s=changed.state;
      if(changed.changed||ensurePersist)save();
      return changed.receipt;
    }
    const selectors=bind(()=>s,()=>Array.isArray(root.SchoolLessons?.subjects)?root.SchoolLessons.subjects:null,()=>store.status);
    const {current}=selectors;
    function save(){return store.write(compactSnapshot);}
    function load(){
      const fetched=store.read();if(!fetched.ok)return false;
      if(fetched.text===null){s=immutableState(fresh());return false;}
      // Preserve the original bytes instead of silently falling through to
      // an older key and replacing unreadable progress on the next pagehide.
      let n=null;try{n=readLocal(fetched.text);}catch(_){}
      if(!n){store.protect();return false;}
      s=immutableState(n);
      // Keep existing v1 backup during migration; never destroy on failure.
      if(fetched.legacy)save();
      return true;
    }
    // A portable backup carries game progress only, never settings, host paths,
    // device data or caller data. The caller must ask before replacing progress.
    function exportSave(){
      return pretty(s);
    }
    function importSave(json,options={}){
      const decoded=decodeImport(json);
      if(!decoded.ok)return decoded;
      const replaceProtected=options?.replaceProtected===true;
      if(!store.checkImport(replaceProtected))return {ok:false,reason:store.status};
      s=decoded.state;
      const persisted=store.write(compactSnapshot,replaceProtected);
      return {ok:true,persisted,day:s.day,period:s.period,phase:s.phase};
    }
    function completeHomework(input){return dispatch({type:"complete-homework",input});}
    function recordReview(input){return dispatch({type:"record-review",input});}
    function recordLesson(input){return dispatch({type:'record-lesson',input});}
    // Scheduled completion is one state transition and one persistence attempt.
    // The legacy recordLesson API deliberately does not advance the timetable.
    function finishLesson(input){return dispatch({type:'finish-lesson',input});}
    function nextPeriod(){dispatch({type:'advance-period'});return current();}
    function startDay(){dispatch({type:'start-day'},true);return current();}
    function setMode(mode){return dispatch({type:'set-mode',mode},mode==='school'||mode==='free');}
    function markActivity(kind,npcId){return dispatch({type:'mark-activity',kind,npcId});}
    function reset(){if(store.clear())s=immutableState(fresh());return current();}
    load();
    return {get state(){return s;},get persistence(){return store.status;},...selectors,
      save,load,exportSave,importSave,reset,startDay,nextPeriod,setMode,recordLesson,finishLesson,completeHomework,recordReview,answer:recordLesson,markActivity};
  }
  const api=Object.freeze({create,version:VERSION,storageKey:KEY});
  if(common)module.exports=api;root.SchoolSim=api;
})(typeof window!=='undefined'?window:globalThis);
