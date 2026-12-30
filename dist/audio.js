/* Szkoła Jutrzenka — krótkie, proceduralne efekty dźwiękowe. Bez nagrań i muzyki. */
(function(root){
  'use strict';
  function create(options={}){
    const Context=root.AudioContext||root.webkitAudioContext;
    let ctx=null,master=null,noise=null,muted=!!options.muted;
    let volume=typeof options.volume==='number'&&Number.isFinite(options.volume)?Math.max(0,Math.min(1,options.volume)):.75;
    const active=new Set(),last=Object.create(null),supported=typeof Context==='function';
    const VOICE_LIMIT=24;
    const disconnect=node=>{try{node?.disconnect();}catch(_){}};
    function getStatus(){return {available:supported,state:ctx?.state||(supported?'locked':'unsupported'),muted,volume};}
    function updateMaster(){
      if(!master||!ctx)return;
      const p=master.gain,value=muted?0:volume;
      try{p.cancelScheduledValues(ctx.currentTime);if(muted||value===0)p.setValueAtTime(0,ctx.currentTime);else if(typeof p.setTargetAtTime==='function')p.setTargetAtTime(value,ctx.currentTime,.015);else p.setValueAtTime(value,ctx.currentTime);}catch(_){try{p.value=value;}catch(__){}}
    }
    function ensure(){
      if(ctx&&ctx.state!=='closed'&&master)return true;
      if(!supported)return false;
      stopAll();disconnect(master);ctx=null;master=null;noise=null;
      try{
        ctx=new Context();
        master=ctx.createGain();master.gain.value=muted?0:volume;master.connect(ctx.destination);
        noise=null;for(const k of Object.keys(last))delete last[k];
        updateMaster();return true;
      }catch(_){
        try{ctx?.close?.()?.catch?.(()=>{});}catch(__){}
        ctx=null;master=null;return false;
      }
    }
    // Call directly inside a trusted click, pointerdown or keydown; resume() is
    // invoked synchronously, before any Promise boundary.
    function unlock(){
      if(muted||volume===0||!ensure())return Promise.resolve(false);
      const current=ctx;
      if(current.state==='running')return Promise.resolve(true);
      try{return Promise.resolve(current.resume()).then(()=>ctx===current&&!muted&&volume>0&&current.state==='running',()=>false);}
      catch(_){return Promise.resolve(false);}
    }
    function stopAll(){
      for(const h of Array.from(active)){
        try{h.source.stop();}catch(_){}
        h.cleanup();
      }
    }
    function silence(){stopAll();}
    function dispose(){
      silence();disconnect(master);const current=ctx;ctx=null;master=null;noise=null;
      if(current&&current.state!=='closed'){try{return Promise.resolve(current.close()).then(()=>true,()=>false);}catch(_){return Promise.resolve(false);}}
      return Promise.resolve(true);
    }
    function setMuted(value){muted=!!value;updateMaster();if(muted)stopAll();return muted;}
    function setVolume(value){if(typeof value==='number'&&Number.isFinite(value))volume=Math.max(0,Math.min(1,value));updateMaster();if(volume===0)stopAll();return volume;}
    function track(source,nodes,at,duration,offset){
      const h={source,cleanup(){if(!active.delete(h))return;source.onended=null;disconnect(source);for(const n of nodes)disconnect(n);}};
      active.add(h);source.onended=h.cleanup;
      try{
        if(offset===undefined)source.start(at);else source.start(at,offset);
        source.stop(at+duration+.012);
      }catch(error){try{source.stop();}catch(_){}h.cleanup();throw error;}
    }
    function envelope(gain,at,duration,amplitude,attack=.006){
      const p=gain.gain,quiet=.0001;
      p.setValueAtTime(quiet,at);
      p.exponentialRampToValueAtTime(Math.max(.0002,amplitude),at+Math.min(attack,duration*.3));
      p.exponentialRampToValueAtTime(quiet,at+duration);
    }
    function tone(at,duration,frequency,endFrequency,amplitude,type='sine'){
      const source=ctx.createOscillator(),gain=ctx.createGain();
      try{
        source.type=type;
        source.frequency.setValueAtTime(frequency,at);
        if(endFrequency!==frequency)source.frequency.exponentialRampToValueAtTime(endFrequency,at+duration*.85);
        envelope(gain,at,duration,amplitude);source.connect(gain);gain.connect(master);
        track(source,[gain],at,duration);
      }catch(e){try{source.stop();}catch(_){}disconnect(source);disconnect(gain);throw e;}
    }
    function getNoise(){
      if(noise)return noise;
      const rate=ctx.sampleRate||44100;
      noise=ctx.createBuffer(1,Math.ceil(rate*.55),rate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      return noise;
    }
    function rustle(at,duration,frequency,amplitude,type='lowpass'){
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
      try{
        source.buffer=getNoise();filter.type=type;filter.frequency.setValueAtTime(frequency,at);filter.Q.setValueAtTime(.8,at);
        envelope(gain,at,duration,amplitude,.004);source.connect(filter);filter.connect(gain);gain.connect(master);
        const offset=Math.max(0,Math.random()*Math.max(0,(source.buffer.duration||.55)-duration-.02));
        track(source,[filter,gain],at,duration,offset);
      }catch(e){try{source.stop();}catch(_){}disconnect(source);disconnect(filter);disconnect(gain);throw e;}
    }
    const aliases={good:'correct',bad:'wrong',tap:'interaction',click:'interaction',step:'stepIndoor'};
    const intervals={bell:.48,correct:.09,wrong:.09,interaction:.055,page:.11,stepIndoor:.12,stepOutdoor:.12,test:.25,water:.7,flush:1.0,gurgle:1.0,ambienceOutdoor:4,ambienceHall:4,ambienceClass:4};
    function play(kind){
      if(typeof kind!=='string')return false;
      kind=Object.prototype.hasOwnProperty.call(aliases,kind)?aliases[kind]:kind;
      if(!Object.prototype.hasOwnProperty.call(intervals,kind)||muted||volume===0||!ctx||ctx.state!=='running'||!master)return false;
      const now=ctx.currentTime;
      const key=kind.startsWith('step')?'footstep':kind;
      const needed=kind==='bell'?9:kind==='gurgle'?3:['test','stepIndoor','stepOutdoor','water','flush','ambienceOutdoor','ambienceHall','ambienceClass'].includes(kind)?2:1;
      if(active.size+needed>VOICE_LIMIT||(last[key]!==undefined&&now-last[key]<intervals[kind]))return false;
      last[key]=now;
      const at=now+.008;
      try{
        switch(kind){
          case 'bell':
            // A short set of metallic strikes, not a tune.
            for(let i=0;i<3;i++){
              const t=at+i*.24;
              tone(t,.32,790,790,.073);tone(t,.23,1189,1189,.041);tone(t,.14,2160,2160,.017);
            }
            break;
          case 'correct':tone(at,.17,640,880,.067);break;
          case 'wrong':tone(at,.20,310,175,.050,'triangle');break;
          case 'interaction':tone(at,.075,460,310,.034,'triangle');break;
          case 'page':rustle(at,.13,1850,.075,'bandpass');break;
          case 'stepIndoor':rustle(at,.078,850,.039);tone(at,.06,110,66,.024,'sine');break;
          case 'stepOutdoor':rustle(at,.115,1150,.054,'bandpass');tone(at,.07,145,73,.020);break;
          case 'test':tone(at,.30,620,620,.145);tone(at,.16,1240,1240,.04);break;
          case 'water':rustle(at,.38,1650,.075,'bandpass');rustle(at+.12,.30,3200,.038,'highpass');break;
          case 'flush':rustle(at,.42,1150,.085,'lowpass');rustle(at+.20,.28,1900,.055,'bandpass');break;
          case 'gurgle':tone(at,.22,110,70,.09,'triangle');rustle(at,.35,450,.075,'lowpass');tone(at+.19,.18,150,90,.07,'sine');break;
          case 'ambienceOutdoor':rustle(at,.44,350,.022,'lowpass');rustle(at+.18,.30,850,.012,'bandpass');break;
          case 'ambienceHall':rustle(at,.18,550,.017,'lowpass');rustle(at+.31,.16,770,.012,'bandpass');break;
          case 'ambienceClass':rustle(at,.30,650,.012,'lowpass');rustle(at+.04,.12,1800,.009,'bandpass');break;
        }
        return true;
      }catch(_){return false;}
    }
    return {unlock,setMuted,setVolume,getStatus,play,silence,dispose};
  }
  // Acoustic classification follows stable fictional room IDs rather than
  // translated labels or a single coordinate: gardens exist behind the school.
  const outdoorRooms=new Set(['aleja-zachod','aleja-wschod','ogrod-zaciszny','dziedziniec']);
  const hallRooms=new Set(['hol','pietro-hol']);
  function acousticZone(room,floor,z){
    if(floor===0&&(outdoorRooms.has(room?.id)||(!room&&Number.isFinite(z)&&z<0)))return 'outdoor';
    return !room||hallRooms.has(room.id)?'hall':'room';
  }
  // Only the latest effect can await a suspended AudioContext. Clearing the
  // generation on pause/mute prevents a late resume from resurrecting audio.
  // A rate-limited/voice-limited effect on a running context is simply dropped.
  function createEffectGate(sound,allowed){
    let generation=0,pending=null;
    function invalidate(){generation++;pending=null;}
    function play(kind){
      if(!sound||!allowed())return Promise.resolve(false);
      if(pending){
        if(sound.getStatus().state!=='running'){pending.kind=kind;return pending.promise;}
        invalidate();
      }
      if(sound.play(kind))return Promise.resolve(true);
      if(sound.getStatus().state==='running')return Promise.resolve(false);
      const token={generation,kind,promise:null};pending=token;
      try{
        token.promise=Promise.resolve(sound.unlock()).then(ready=>{
          if(pending!==token||generation!==token.generation)return false;
          pending=null;
          return !!(ready&&allowed()&&sound.play(token.kind));
        },()=>{if(pending===token)pending=null;return false;});
      }catch(_){pending=null;return Promise.resolve(false);}
      return token.promise;
    }
    return Object.freeze({play,invalidate});
  }
  root.SchoolAudio=Object.freeze({create,acousticZone,createEffectGate});
})(typeof window!=='undefined'?window:globalThis);
