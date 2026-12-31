/* Composition facade for the fictional local school journal. */
(function(root){
  'use strict';
  const common=typeof module==='object'&&!!module.exports;
  const D=common?require('./sim-domain.js'):root.SchoolSimDomain;
  const C=common?require('./sim-codec.js'):root.SchoolSimCodec;
  const S=common?require('./sim-storage.js'):root.SchoolSimStorage;
  const Q=common?require('./sim-selectors.js'):root.SchoolSimSelectors;
  const {fresh,immutableState,transition,VERSION}=D,{readLocal,decodeImport,encodeRawBackup,inspectRawBackup,prepareRawBackup,inspectPortableSave,inspectSaveFile,limits,compact,pretty}=C,{localSlot}=S,{bind}=Q;
  const KEY='szkola-jutrzenka.sim.v2',PREV='szkola-jutrzenka.sim.v1';
  function create(storage,options={}){
    // By default a browser owns three named Web Storage keys. Explicitly
    // injected minimal two-slot ports keep their existing storage contract.
    const rolling=options?.rollingBackup??(storage===undefined);
    if(storage===undefined){try{storage=root.localStorage;}catch(_){storage=null;}}
    const store=localSlot(storage,KEY,PREV,rolling?KEY+'.previous':null);
    let s=immutableState(fresh()),cachedState=null,cachedText='',recovered=false;
    const importGuards=new WeakMap();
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
    const selectors=bind(()=>s,()=>Array.isArray(root.SchoolLessons?.subjects)?root.SchoolLessons.subjects:null,()=>store.status,()=>recovered);
    const {current}=selectors;
    function save(){return store.write(compactSnapshot);}
    function load(){
      const fetched=store.read();if(!fetched.ok)return false;
      // Sidecars were introduced with complete versioned journals, never
      // sparse historical v1 records. Use the stricter portable validator.
      const previous=store.observePrevious(text=>{const candidate=decodeImport(text);return candidate.ok?candidate.state:null;});
      recovered=false;
      if(fetched.text===null){
        // A v28 installation can have just a rolling backup left. Unlike a
        // damaged primary, an empty primary has no protected bytes to erase.
        if(previous){s=immutableState(previous);recovered=true;save();return true;}
        s=immutableState(fresh());return false;
      }
      // Preserve the original raw string instead of silently falling through to
      // an older key and replacing unreadable progress on the next pagehide.
      let n=null;try{n=readLocal(fetched.text);}catch(_){}
      if(!n){
        // Use the team's last readable local checkpoint in memory only. Do
        // not overwrite corrupt/future progress upon opening or pagehide:
        // the v24 protected/raw export and confirmation continue to apply.
        if(previous){s=immutableState(previous);recovered=true;}
        store.protect();return false;
      }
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
    function exportRawBackup(){
      if(store.status!=='protected')return {ok:false,reason:store.status==='conflict'||store.status==='unavailable'?store.status:'not-protected'};
      const snapshot=store.snapshotRaw();return snapshot.ok?encodeRawBackup(snapshot):snapshot;
    }
    // A selected file and confirmation must belong to the same playable
    // session. UI holds an opaque token, not old raw text or a new journal
    // serialization. Healthy imports keep their existing storage fallback;
    // a protected preview additionally binds both observed raw strings.
    function captureImportGuard(){
      const state=s,status=store.status,protectedScope=store.isProtected;
      const scoped=protectedScope?store.captureProtectedGuard():null;
      if(scoped&&!scoped.ok)return scoped;
      if(s!==state||store.status!==status||store.isProtected!==protectedScope)return {ok:false,reason:'stale-selection'};
      const guard=Object.freeze({});
      importGuards.set(guard,{state,status,protectedScope,verify:scoped?.check||null});
      return {ok:true,guard};
    }
    function checkImportGuard(guard){
      const g=importGuards.get(guard);
      if(!g||g.state!==s||g.status!==store.status||g.protectedScope!==store.isProtected)return {ok:false,reason:'stale-selection'};
      return g.verify?g.verify():{ok:true};
    }
    function importSave(json,options={}){
      if(options?.guard!==undefined){
        const verified=checkImportGuard(options.guard);if(!verified.ok)return verified;
      }
      const decoded=decodeImport(json);
      if(!decoded.ok)return decoded;
      const replaceProtected=options?.replaceProtected===true,recovery=replaceProtected&&store.isProtected;
      if(!store.checkImport(replaceProtected,recovery))return {ok:false,reason:store.status};
      const previous=s;s=decoded.state;
      const persisted=store.write(compactSnapshot,replaceProtected,recovery);
      if(recovery&&!persisted&&!store.attemptedWrite){
        // A late pre-write conflict/denied read is not an implicit request
        // to discard the current playable session. Nothing was attempted.
        s=previous;return {ok:false,reason:store.status};
      }
      // If the provider may already have written the recovery candidate,
      // keep that exact candidate in memory for safe export/read-back.
      // Never pretend that an unverified write was durable.
      if(!recovery||persisted)recovered=false;
      return {ok:true,persisted,day:s.day,period:s.period,phase:s.phase,...(recovery&&!persisted?{reason:store.status}:{})};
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
    function reset(){if(store.clear()){s=immutableState(fresh());recovered=false;}return current();}
    load();
    return {get state(){return s;},get persistence(){return store.status;},...selectors,
      save,load,exportSave,exportRawBackup,captureImportGuard,checkImportGuard,importSave,reset,startDay,nextPeriod,setMode,recordLesson,finishLesson,completeHomework,recordReview,answer:recordLesson,markActivity};
  }
  const api=Object.freeze({create,version:VERSION,storageKey:KEY,inspectRawBackup,prepareRawBackup,inspectPortableSave,inspectSaveFile,limits});
  if(common)module.exports=api;root.SchoolSim=api;
})(typeof window!=='undefined'?window:globalThis);
