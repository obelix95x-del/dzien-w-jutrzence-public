/* Optional two-player presence. No accounts, server, media, storage or discovery.
   Share BOTH codes privately with the intended peer only. WebRTC signals may contain
   network addresses. Optional STUN: https://developers.cloudflare.com/realtime/turn/faq/ */
(function (scope) {
  'use strict';
  const LABEL='szkola.polozenie.v1', PREFIX='KLASA1.', MAX_CODE=64*1024;
  const LIMITS={signalMs:300000,setupMs:15000,connectMs:45000,iceMs:7500,staleMs:4000,sendMs:90};
  const BAD='Kod jest nieprawidłowy lub pochodzi z innej wersji gry.';
  const BUSY='Najpierw zakończ obecną sesję.', CANCEL='Sesja została zakończona.';
  const CONNECT='Nie udało się połączyć. Sprawdź kody, sieć lub użyj tej samej sieci Wi-Fi.';
  const now=()=>scope.performance?.now?.()??Date.now();
  const round=(n,p)=>Math.round(n*p)/p;
  function code(id,type,sdp){
    const encoded=PREFIX+scope.btoa(JSON.stringify([id,type,sdp])).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    if(encoded.length>MAX_CODE)throw Error(BAD);return encoded;
  }
  function readCode(text,kind){
    if(typeof text!=='string'||text.length>MAX_CODE+8)throw Error(BAD);
    const input=text.trim();if(input.length>MAX_CODE||!input.startsWith(PREFIX))throw Error(BAD);
    try{
      const payload=input.slice(PREFIX.length);if(!/^[A-Za-z0-9_-]+$/.test(payload))throw 0;
      const a=JSON.parse(scope.atob(payload.replace(/-/g,'+').replace(/_/g,'/')));
      if(!Array.isArray(a)||a.length!==3||typeof a[0]!=='string'||!/^([a-f0-9]{2}){12}$/.test(a[0])||a[1]!==kind||typeof a[2]!=='string')throw 0;
      const s=a[2];if(s.length>46000||!/^v=0\r?\n/.test(s)||/[\x00-\x09\x0b\x0c\x0e-\x1f\x7f]/.test(s))throw 0;
      const media=s.split(/\r?\n/).filter(l=>l.startsWith('m='));
      if(media.length!==1||!/^m=application \d{1,5} UDP\/DTLS\/SCTP webrtc-datachannel$/.test(media[0])||!/^a=sctp-port:\d+\r?$/m.test(s))throw 0;
      return {id:a[0],desc:{type:kind,sdp:s}};
    }catch{throw Error(BAD);}
  }
  function wireSnap(s){
    if(!s||![s.x,s.y,s.z,s.yaw].every(Number.isFinite)||Math.abs(s.x)>128||Math.abs(s.z)>128||s.y< -8||s.y>32||Math.abs(s.yaw)>1e6||!Number.isInteger(s.floor)||s.floor<0||s.floor>2||typeof s.moving!=='boolean')return null;
    return [1,round(s.x,100),round(s.y,100),round(s.z,100),round(Math.atan2(Math.sin(s.yaw),Math.cos(s.yaw)),1000),s.floor,s.moving?1:0];
  }
  function create(options={}){
    let state='idle',live=null,remote=null;
    const onState=typeof options.onState==='function'?options.onState:()=>{};
    function emit(s,detail=''){if(s===state)return;state=s;try{onState(s,detail);}catch{} }
    function check(ctx){if(live!==ctx)throw Error(CANCEL);}
    function stop(status,detail=''){
      const c=live;live=null;remote=null;
      if(c){clearTimeout(c.timer);c.cancelGather?.();const ch=c.ch,p=c.pc;
        if(ch){ch.onopen=ch.onmessage=ch.onclose=ch.onerror=null;try{ch.close();}catch{} }
        p.ondatachannel=p.onconnectionstatechange=p.oniceconnectionstatechange=p.ontrack=null;
        try{p.close();}catch{} }
      emit(status,detail);
    }
    function deadline(c,delay,msg){clearTimeout(c.timer);c.timer=setTimeout(()=>{if(live===c)stop('error',msg);},delay);c.timer?.unref?.();}
    function attach(c,ch){
      if(ch.label!==LABEL||c.ch){ch.close();return;}
      c.ch=ch;
      ch.onopen=()=>{if(live!==c)return;clearTimeout(c.timer);emit('connected');};
      ch.onclose=()=>{if(live===c)stop('closed','Drugi gracz opuścił sesję.');};
      ch.onerror=()=>{if(live===c)stop('error',CONNECT);};
      ch.onmessage=e=>{
        if(live!==c||state!=='connected')return;
        const t=now();if(t-c.inWindow>=1000){c.inWindow=t;c.count=0;}
        if(++c.count>50||typeof e.data!=='string'||e.data.length>192){stop('error','Sesja przesłała nieprawidłowe dane.');return;}
        try{const a=JSON.parse(e.data);
          if(!Array.isArray(a)||a.length!==7||a[0]!==1||!(a[6]===0||a[6]===1))return;
          const s={x:a[1],y:a[2],z:a[3],yaw:a[4],floor:a[5],moving:a[6]===1};
          if(typeof s.yaw!=='number'||Math.abs(s.yaw)>3.143||!wireSnap(s))return;remote={...s,receivedAt:t};
        }catch{/* No text or other negotiated messages. */}
      };
      if(ch.readyState==='open')ch.onopen();
    }
    function begin(config,id){
      if(live)throw Error(BUSY);
      if(typeof scope.RTCPeerConnection!=='function')throw Error('Ta przeglądarka nie obsługuje WebRTC.');
      const p=new scope.RTCPeerConnection({iceServers:config?.internet===true?[{urls:'stun:stun.cloudflare.com:3478'}]:[]});
      const c=live={pc:p,id,ch:null,timer:null,cancelGather:null,lastSent:-Infinity,count:0,inWindow:now()};
      p.ondatachannel=e=>{if(c===live)attach(c,e.channel);else e.channel.close();};
      p.onconnectionstatechange=p.oniceconnectionstatechange=()=>{
        if(c!==live)return;const st=p.connectionState,ice=p.iceConnectionState;
        if(st==='failed'||ice==='failed'||st==='closed'){stop('error',CONNECT);return;}
        // A temporary network loss need not end play immediately. Keep no ghost forever.
        if(st==='disconnected'||ice==='disconnected')deadline(c,12000,CONNECT);
        else if(state==='connected'&&(ice==='connected'||ice==='completed'||st==='connected'))clearTimeout(c.timer);
      };
      p.ontrack=e=>{e.track?.stop();if(c===live)stop('error','Ten tryb nie obsługuje mediów.');};
      deadline(c,LIMITS.setupMs,CONNECT);emit('gathering');return c;
    }
    function gather(c){
      check(c);const p=c.pc;if(p.iceGatheringState==='complete')return Promise.resolve();
      return new Promise((resolve,reject)=>{
        let timer;function done(err){clearTimeout(timer);p.removeEventListener('icegatheringstatechange',changed);c.cancelGather=null;err?reject(err):resolve();}
        function changed(){if(p.iceGatheringState==='complete')done();}
        c.cancelGather=()=>done(Error(CANCEL));p.addEventListener('icegatheringstatechange',changed);
        timer=setTimeout(()=>done(),LIMITS.iceMs);changed();
      });
    }
    async function description(c,type){
      const p=c.pc,d=type==='offer'?await p.createOffer():await p.createAnswer();check(c);
      await p.setLocalDescription(d);check(c);await gather(c);check(c);
      const s=p.localDescription?.sdp;if(typeof s!=='string'||!/^a=candidate:/m.test(s))throw Error(CONNECT);
      return code(c.id,type,s);
    }
    function failed(c,e){if(live===c)stop('error',CONNECT);throw Error(e?.message===CANCEL?CANCEL:CONNECT);}
    const api={
      async createOffer(config={}){
        if(live)throw Error(BUSY);const random=new Uint8Array(12);scope.crypto.getRandomValues(random);
        const id=Array.from(random,n=>n.toString(16).padStart(2,'0')).join('');const c=begin(config,id);
        try{attach(c,c.pc.createDataChannel(LABEL,{ordered:true,maxRetransmits:0}));const out=await description(c,'offer');check(c);
          deadline(c,LIMITS.signalMs,'Zaproszenie wygasło. Utwórz nowe.');emit('waiting-answer');return out;
        }catch(e){return failed(c,e);}
      },
      async acceptOffer(text,config={}){
        if(live)throw Error(BUSY);const msg=readCode(text,'offer'),c=begin(config,msg.id);
        try{await c.pc.setRemoteDescription(msg.desc);check(c);const out=await description(c,'answer');check(c);
          if(state!=='connected'){deadline(c,LIMITS.signalMs,'Odpowiedź wygasła. Zacznij od nowego zaproszenia.');emit('connecting');}return out;
        }catch(e){return failed(c,e);}
      },
      async acceptAnswer(text){
        if(state!=='waiting-answer'||!live)throw Error('Najpierw utwórz zaproszenie.');
        const msg=readCode(text,'answer'),c=live;if(msg.id!==c.id)throw Error('Ta odpowiedź dotyczy innego zaproszenia.');
        deadline(c,LIMITS.connectMs,CONNECT);emit('connecting');
        try{await c.pc.setRemoteDescription(msg.desc);check(c);}catch(e){return failed(c,e);}
      },
      sendSnapshot(s){const c=live,t=now();if(!c||state!=='connected'||t-c.lastSent<LIMITS.sendMs||c.ch?.readyState!=='open'||c.ch.bufferedAmount>4096)return false;
        const a=wireSnap(s);if(!a)return false;try{c.ch.send(JSON.stringify(a));c.lastSent=t;return true;}catch{return false;}
      },
      getRemote(){return state==='connected'&&remote&&now()-remote.receivedAt<LIMITS.staleMs?{...remote}:null;},
      getState(){return state;},close(){stop('closed');}
    };return Object.freeze(api);
  }
  const api=Object.freeze({create});scope.SchoolMultiplayer=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
