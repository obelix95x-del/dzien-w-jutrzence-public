/* Optimistic raw string port. Browser Web Storage is not transactional CAS. */
(function(root){
  'use strict';
  const common=typeof module==='object'&&!!module.exports;
  /* Exact byte storage port. No JSON or game rules enter this layer. */
  function localSlot(storage,key,legacyKey){
    if(typeof key!=='string'||!key||typeof legacyKey!=='string'||!legacyKey||key===legacyKey)throw Error('Distinct slot keys required');
    // The local slot is shared by tabs. Never replace a newer-format save, or
    // a snapshot changed since this instance read it. This is optimistic (the
    // synchronous Storage API has no compare-and-swap), not a transaction.
    let observed=null,protectedSave=false,pendingText=null,persistence="empty";
    const readSlot=name=>{
      const raw=storage.getItem(name);if(raw===null||raw===undefined)return null;
      if(typeof raw!=='string')throw Error('Storage port must return a raw string');
      return raw;
    };
    function remember(){return {current:readSlot(key),legacy:readSlot(legacyKey)};}
    function unchanged(){
      if(!observed||!storage)return false;
      const snapshot=remember();
      // A store may commit before reporting an exception, or a read-back
      // may temporarily fail. Adopt ONLY the exact candidate we last wrote.
      if(pendingText!==null&&snapshot.current===pendingText){
        observed.current=pendingText;protectedSave=false;
      }
      pendingText=null;
      return observed.current===snapshot.current&&(observed.current!==null||observed.legacy===snapshot.legacy);
    }
    function mayWrite(replaceProtected=false){
      if(!observed){persistence='unavailable';return false;}
      if(!unchanged()){persistence='conflict';return false;}
      if(protectedSave&&!replaceProtected){persistence='protected';return false;}
      return true;
    }
    function write(serialize,replaceProtected=false){
      try{
        if(!mayWrite(replaceProtected))return false;
        const text=serialize();if(typeof text!=='string')throw Error('Serializer must return a raw string');
        if(observed.current!==text){
          // Serializing an unusually large journal can take time. Recheck
          // immediately before a changed write to narrow that race window.
          if(!mayWrite(replaceProtected))return false;
          pendingText=text;
          storage.setItem(key,text);
          if(readSlot(key)!==text){pendingText=null;persistence='conflict';return false;}
          observed.current=text;pendingText=null;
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
        observed=remember();protectedSave=false;pendingText=null;
        const legacy=observed.current===null,text=legacy?observed.legacy:observed.current;
        persistence=text===null?'empty':'saved';
        return {ok:true,legacy,text};
      }catch(_){observed=null;persistence='unavailable';return {ok:false};}
    }
    function protect(){protectedSave=true;persistence='protected';}
    function checkImport(replaceProtected){
      // A file can be imported for the current session when persistence is
      // unavailable. A verified conflicting/protected slot requires consent
      // or reloading, not a silently widened permission to overwrite it.
      if(!observed)return true;
      try{return mayWrite(replaceProtected);}catch(_){persistence='unavailable';return true;}
    }
    return {get status(){return persistence;},read,protect,write,clear,checkImport};
  }
  const api=Object.freeze({localSlot});
  if(common)module.exports=api;else root.SchoolSimStorage=api;
})(typeof window!=='undefined'?window:globalThis);
