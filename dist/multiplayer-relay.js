/* Private invitation-only shared presence. No account, storage, media, chat or analytics.
 * No contact with the relay until a player explicitly creates or joins a room. */
(function (scope) {
  'use strict';
  const PREFIX='RELAY1.', PERIOD=1000, REQUEST_MS=6500, STALE_MS=4500, MAX_BODY=4096;
  const texts={
    endpoint:'Nie skonfigurowano bezpiecznego serwera spotkań.',
    badInvite:'Wklej cały kod zaproszenia zaczynający się od RELAY1.',
    unavailable:'Serwer spotkań nie odpowiada. Możesz spróbować ponownie albo grać solo.',
    timeout:'Serwer spotkań nie odpowiedział na czas. Spróbuj ponownie.',
    bad:'Serwer zwrócił nieprawidłową odpowiedź.',
    expired:'Spotkanie wygasło, zostało zakończone albo kod nie jest już dostępny.',
    used:'Zaproszenie zostało już wykorzystane lub spotkanie nie jest dostępne.',
    busy:'Serwer ma teraz zbyt wiele zgłoszeń. Spróbuj ponownie za chwilę.',
    stopped:'Sesja została zakończona.', active:'Najpierw zakończ obecne spotkanie.',
    failed:'Utracono połączenie z serwerem. Możesz nadal grać solo.'
  };
  function fault(k){const e=new Error(texts[k]);e.relayCode=k;return e;}
  function originOf(value){
    try{if(typeof value!=='string')throw 0;const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||u.pathname!=='/')throw 0;return u.origin;}catch{throw fault('endpoint');}
  }
  const elapsed=()=>scope.performance?.now?.()??Date.now();
  function encode(s){
    if(!s||![s.x,s.y,s.z,s.yaw].every(Number.isFinite)||Math.abs(s.x)>128||Math.abs(s.z)>128||s.y< -8||s.y>32||Math.abs(s.yaw)>1e6||!Number.isInteger(s.floor)||s.floor<0||s.floor>2||typeof s.moving!=='boolean')return null;
    return [1,Math.round(s.x*100)/100,Math.round(s.y*100)/100,Math.round(s.z*100)/100,Math.round(Math.atan2(Math.sin(s.yaw),Math.cos(s.yaw))*1000)/1000,s.floor,+s.moving];
  }
  function decode(a){
    if(!Array.isArray(a)||a.length!==7||a[0]!==1||!(a[6]===1||a[6]===0)||!Number.isFinite(a[4])||Math.abs(a[4])>3.143)return null;
    const s={x:a[1],y:a[2],z:a[3],yaw:a[4],floor:a[5],moving:a[6]===1};return encode(s)?s:null;
  }
  const isKey=v=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
  const isInvite=isKey;
  function parseInvite(raw){
    if(typeof raw!=='string'||raw.length>148)throw fault('badInvite');
    const t=raw.trim(),v=t.slice(PREFIX.length);if(!t.startsWith(PREFIX)||!isInvite(v))throw fault('badInvite');return v;
  }
  async function jsonSmall(r){
    const len=Number(r.headers?.get?.('content-length'));if(Number.isFinite(len)&&len>MAX_BODY)throw fault('bad');
    // Reading text() first and checking its length afterward would not bound the
    // body in memory. A relay needs a streaming response; solo/direct do not.
    if(!r.body?.getReader)throw fault('bad');
    const rd=r.body.getReader(),dec=new TextDecoder();let n=0,body='';
    try{
      while(true){const {done,value}=await rd.read();if(done)break;n+=value.byteLength;
        if(n>MAX_BODY){rd.cancel().catch(()=>{});throw fault('bad');}body+=dec.decode(value,{stream:true});}
      body+=dec.decode();
    }finally{rd.releaseLock();}
    try{const o=JSON.parse(body);if(!o||Array.isArray(o)||typeof o!=='object')throw 0;return o;}catch{throw fault('bad');}
  }
  function create(options={}){
    const endpoint=originOf(options.endpoint);let state='idle',live=null;
    const onState=typeof options.onState==='function'?options.onState:()=>{};
    function emit(s,note=''){if(s===state)return;state=s;try{onState(s,note);}catch{}}
    function leave(c){
      if(!c.room||!c.token)return;
      const body=JSON.stringify({room:c.room,token:c.token}),ctrl=new AbortController();
      const id=setTimeout(()=>ctrl.abort(),REQUEST_MS);id?.unref?.();
      try{Promise.resolve(scope.fetch(endpoint+'/api/leave',{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},keepalive:true,body,signal:ctrl.signal})).catch(()=>{}).finally(()=>clearTimeout(id));}catch{clearTimeout(id);}
    }
    function finish(s,detail='',tell=true){
      const c=live;live=null;
      if(c){clearTimeout(c.timer);c.ctrl?.abort();scope.removeEventListener?.('pagehide',c.hide);
        if(tell)leave(c);c.pose=c.peer=c.room=c.token=null;}
      emit(s,detail);
    }
    function requireLive(c){if(live!==c)throw fault('stopped');}
    async function request(c,path,data){
      requireLive(c);let expired=false;
      const ctrl=new AbortController();c.ctrl=ctrl;
      const id=setTimeout(()=>{expired=true;ctrl.abort();},REQUEST_MS);id?.unref?.();
      try{
        const r=await scope.fetch(endpoint+'/api/'+path,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},signal:ctrl.signal,body:JSON.stringify(data)});
        requireLive(c);
        if(!r.ok){const status=r.status;const e=fault(status===429||status===503?'busy':status===409?'used':[401,403,404,410].includes(status)?'expired':status>=500?'unavailable':'bad');const sec=Number(r.headers?.get?.('retry-after'));if(Number.isFinite(sec)&&sec>0)e.delay=Math.min(30000,Math.max(1000,Math.ceil(sec*1000)));throw e;}
        const msg=await jsonSmall(r);requireLive(c);return msg;
      }catch(e){ctrl.abort();if(live!==c)throw fault('stopped');if(expired)throw fault('timeout');throw e?.relayCode?e:fault('unavailable');}
      finally{clearTimeout(id);if(c.ctrl===ctrl)c.ctrl=null;}
    }
    function timer(c,ms){
      if(live!==c)return;
      clearTimeout(c.timer);c.timer=setTimeout(()=>poll(c),ms);c.timer?.unref?.();
    }
    async function poll(c){
      if(c!==live)return;
      if(Date.now()>=c.expires){finish('closed',texts.expired);return;}
      try{
        // A suspended game no longer supplies frames; keep the room but drop the stale avatar.
        const outgoing=elapsed()-c.poseAt<STALE_MS&&scope.document?.hidden!==true?c.pose:null;
        const r=await request(c,'tick',{room:c.room,token:c.token,pose:outgoing});
        if(!['waiting','connected','closed'].includes(r.state)||!Object.hasOwn(r,'remote'))throw fault('bad');
        if(r.state==='closed'){finish('closed',texts.stopped,false);return;}
        const peer=r.remote===null?null:decode(r.remote);if(r.remote!==null&&!peer)throw fault('bad');
        c.peer=peer?{...peer,receivedAt:elapsed()}:null;c.fails=0;
        if(r.state==='connected')emit('connected');else if(state==='connected'){finish('closed',texts.stopped);return;}
        timer(c,PERIOD);
      }catch(e){
        if(live!==c)return;
        if(e.relayCode==='expired'||e.relayCode==='used'){finish('closed',e.message,false);return;}
        if(!['timeout','unavailable','busy'].includes(e.relayCode)||++c.fails>=5){finish('error',e.relayCode==='bad'?texts.bad:e.relayCode==='busy'?texts.busy:texts.failed);return;}
        timer(c,e.delay||Math.min(8000,PERIOD*(2**c.fails)));
      }
    }
    async function start(kind,invite){
      if(live)throw fault('active');if(typeof scope.fetch!=='function')throw fault('unavailable');
      const c=live={room:null,token:null,expires:0,timer:null,ctrl:null,pose:null,poseAt:-Infinity,peer:null,fails:0,hide:()=>{if(live===c)finish('closed');}};
      scope.addEventListener?.('pagehide',c.hide);emit('gathering');
      try{
        const r=await request(c,kind,kind==='join'?{invite}:{});
        if(!isKey(r.room)||!isKey(r.token)||!Number.isSafeInteger(r.expires)||r.expires<=Date.now()||r.expires>Date.now()+31*60000||(kind==='create'&&!isInvite(r.invite)))throw fault('bad');
        c.room=r.room;c.token=r.token;c.expires=r.expires;emit(kind==='create'?'waiting-answer':'connected');
        timer(c,PERIOD);return kind==='create'?PREFIX+r.invite:null;
      }catch(e){if(live===c)finish('error',e?.relayCode?e.message:texts.bad);throw e;}
    }
    return Object.freeze({createOffer:()=>start('create'),acceptOffer:async text=>start('join',parseInvite(text)),
      getState:()=>state,sendSnapshot(s){if(!live||state!=='connected')return false;const pose=encode(s);if(!pose)return false;live.pose=pose;live.poseAt=elapsed();return true;},
      getRemote(){const p=live?.peer;return state==='connected'&&p&&elapsed()-p.receivedAt<STALE_MS?{...p}:null;},close(){finish('closed');}});
  }
  const api=Object.freeze({create});scope.SchoolRelay=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
