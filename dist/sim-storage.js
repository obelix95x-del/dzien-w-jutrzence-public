/* Optimistic raw string port. Browser Web Storage is not transactional CAS. */
(function(root){
  'use strict';
  const common=typeof module==='object'&&!!module.exports;
  /* Exact raw string storage port. No JSON or game rules enter this layer. */
  function localSlot(storage,key,legacyKey){
    if(typeof key!=='string'||!key||typeof legacyKey!=='string'||!legacyKey||key===legacyKey)throw Error('Distinct slot keys required');
    // The local slot is shared by tabs. Never replace a newer-format save, or
    // a snapshot changed since this instance read it. This is optimistic (the
    // synchronous Storage API has no compare-and-swap), not a transaction.
    let observed=null,protectedSave=false,pendingText=null,pendingRecovery=false,attemptedWrite=false,persistence="empty";
    const readSlot=name=>{
      const raw=storage.getItem(name);if(raw===null||raw===undefined)return null;
      if(typeof raw!=='string')throw Error('Storage port must return a raw string');
      return raw;
    };
    function remember(){return {current:readSlot(key),legacy:readSlot(legacyKey)};}
    function discardPending(){pendingText=null;pendingRecovery=false;}
    function unchanged(compareLegacy=false){
      if(!observed||!storage)return false;
      const snapshot=remember();
      // A store may commit before reporting an exception, or a read-back
      // may temporarily fail. Adopt ONLY the exact candidate we last wrote.
      // An uncertain protected replacement still depends on the legacy
      // string the user saw in the recovery preview.
      if(pendingText!==null&&snapshot.current===pendingText){
        if(pendingRecovery&&snapshot.legacy!==observed.legacy){discardPending();return false;}
        observed.current=pendingText;protectedSave=false;
      }
      discardPending();
      return observed.current===snapshot.current&&(!compareLegacy&&observed.current!==null||observed.legacy===snapshot.legacy);
    }
    function mayWrite(replaceProtected=false,compareLegacy=false){
      if(!observed){persistence='unavailable';return false;}
      if(!unchanged(compareLegacy||(protectedSave&&replaceProtected))){persistence='conflict';return false;}
      if(protectedSave&&!replaceProtected){persistence='protected';return false;}
      return true;
    }
    function write(serialize,replaceProtected=false,compareLegacy=false){
      attemptedWrite=false;
      // The recovery permission is scoped to the two observed strings. It
      // must survive both checks even if an earlier uncertain write is
      // adopted during the first check. Healthy imports keep the historical
      // active-slot comparison, regardless of the caller's confirmation flag.
      const recovery=compareLegacy||(protectedSave&&replaceProtected);
      try{
        if(!mayWrite(replaceProtected,recovery))return false;
        const text=serialize();if(typeof text!=='string')throw Error('Serializer must return a raw string');
        if(observed.current!==text){
          // Serializing an unusually large journal can take time. Recheck
          // immediately before a changed write to narrow that race window.
          if(!mayWrite(replaceProtected,recovery))return false;
          pendingText=text;pendingRecovery=recovery;attemptedWrite=true;
          storage.setItem(key,text);
          if(readSlot(key)!==text||(recovery&&readSlot(legacyKey)!==observed.legacy)){
            // The write may already have happened. Do not claim a recovery
            // was verified and never roll back/delete either shared slot.
            discardPending();persistence='conflict';return false;
          }
          observed.current=text;discardPending();
        }
        protectedSave=false;persistence='saved';return true;
      }catch(_){persistence='unavailable';return false;}
    }
    function clear(){
      try{
        if(!mayWrite())return false;
        // Remove the known legacy copy first, so a failed deletion can never
        // resurrect older progress on the next launch.
        if(readSlot(legacyKey)!==observed.legacy){persistence='conflict';return false;}
        if(observed.legacy!==null){
          storage.removeItem(legacyKey);
          if(readSlot(legacyKey)!==null){persistence='conflict';return false;}
          observed.legacy=null;
        }
        if(!unchanged()){persistence='conflict';return false;}
        if(observed.current!==null){
          storage.removeItem(key);
          if(readSlot(key)!==null){persistence='conflict';return false;}
          observed.current=null;
        }
        persistence='empty';return true;
      }catch(_){persistence='unavailable';}
      return false;
    }
    function read(){
      try{
        observed=remember();protectedSave=false;discardPending();attemptedWrite=false;
        const legacy=observed.current===null,text=legacy?observed.legacy:observed.current;
        persistence=text===null?'empty':'saved';
        return {ok:true,legacy,text};
      }catch(_){observed=null;persistence='unavailable';return {ok:false};}
    }
    function protect(){protectedSave=true;persistence='protected';}
    function checkImport(replaceProtected,compareLegacy=false){
      // A healthy file can still be imported for the current session when
      // persistence is unavailable. A known protected recovery, however,
      // cannot widen its permission when the two strings cannot be checked.
      if(!observed)return true;
      const recovery=compareLegacy||(protectedSave&&replaceProtected);
      try{return mayWrite(replaceProtected,recovery);}catch(_){persistence='unavailable';return !protectedSave&&!recovery;}
    }
    // A user-requested raw recovery copy is entirely read-only. Check both
    // observed slots, even though ordinary writes need only guard the active
    // slot. The result is a pair of the same raw strings we saw at load, not
    // a transaction or an unlocked right to overwrite either key.
    function snapshotRaw(){
      if(!observed)return {ok:false,reason:'unavailable'};
      try{
        const latest=remember();
        if(latest.current!==observed.current||latest.legacy!==observed.legacy)return {ok:false,reason:'conflict'};
        if(latest.current===null&&latest.legacy===null)return {ok:false,reason:'empty'};
        return {ok:true,current:latest.current,legacy:latest.legacy};
      }catch(_){return {ok:false,reason:'unavailable'};}
    }
    function captureProtectedGuard(){
      if(!protectedSave)return {ok:false,reason:'stale-selection'};
      const checked=snapshotRaw();if(!checked.ok)return checked;
      const observation=observed;
      return {ok:true,check(){
        // A refresh may have loaded a different protected snapshot without
        // changing the in-memory game. Bind confirmation to that observation
        // identity as well as both exact strings, without exporting them.
        if(!protectedSave||observed!==observation)return {ok:false,reason:'stale-selection'};
        const current=snapshotRaw();return current.ok?{ok:true}:current;
      }};
    }
    return {get status(){return persistence;},get isProtected(){return protectedSave;},get attemptedWrite(){return attemptedWrite;},read,protect,write,clear,checkImport,snapshotRaw,captureProtectedGuard};
  }
  const api=Object.freeze({localSlot});
  if(common)module.exports=api;else root.SchoolSimStorage=api;
})(typeof window!=='undefined'?window:globalThis);
