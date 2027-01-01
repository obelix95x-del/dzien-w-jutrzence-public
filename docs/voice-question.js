/* Optional one-shot browser recognition. This module never opens an audio
   stream itself, records files, sends app network requests, or persists speech.
   Browser speech services may process audio separately; disclose before start. */
(function(root){
'use strict';
const MAX_TEXT=240,TIMEOUT_MS=10000;
const unsupported='Ta przeglądarka nie obsługuje rozpoznawania mowy. Możesz wpisać pytanie.';
const ready='Kliknij mikrofon, aby powiedzieć jedno krótkie pytanie, lub wpisz je.';
const fallback=' Możesz wpisać pytanie.';
function explanation(code){
 if(code==='not-allowed'||code==='service-not-allowed')return 'Nie udzielono dostępu do mikrofonu.'+fallback;
 if(code==='audio-capture')return 'Nie udało się użyć mikrofonu.'+fallback;
 if(code==='no-speech')return 'Nie rozpoznano głosu.'+fallback;
 if(code==='network')return 'Usługa rozpoznawania mowy jest niedostępna (połączenie z siecią).'+fallback;
 if(code==='language-not-supported')return 'Ta usługa nie obsługuje teraz języka polskiego.'+fallback;
 if(code==='aborted')return 'Rozpoznawanie przerwano.'+fallback;
 return 'Nie udało się rozpoznać pytania.'+fallback;
}
function bounded(value){
 return typeof value==='string'?value.slice(0,MAX_TEXT*4).replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,MAX_TEXT).trim():'';
}
function create({onTranscript,onState,Recognition=root.SpeechRecognition||root.webkitSpeechRecognition,
 document:doc=root.document,events=root,setTimer=root.setTimeout.bind(root),clearTimer=root.clearTimeout.bind(root)}={}){
 const supported=typeof Recognition==='function';
 let current=null,dead=false;
 const emit=(message)=>{if(!dead)onState?.({listening:!!current,message,supported});};
 const active=s=>!dead&&current===s;
 function clear(s){
  if(s.timer!==null){clearTimer(s.timer);s.timer=null;}
  const rec=s.rec;
  rec.onstart=rec.onresult=rec.onerror=rec.onend=null;
 }
 function finish(s,message,abort=false,notify=true){
  if(current!==s)return false;
  current=null;clear(s);
  // Disarm all callbacks before asking the provider to release its resource.
  if(abort)try{s.rec.abort();}catch{}
  if(notify)emit(message);return true;
 }
 function cancel(message='Nasłuchiwanie anulowane.'+fallback){return current?finish(current,message,true):false;}
 function start(){
  if(dead)return false;
  if(!supported){emit(unsupported);return false;}
  if(current)return false;
  if(doc?.hidden){emit('Otwórz widoczną kartę, by użyć mikrofonu.'+fallback);return false;}
  let rec;
  try{
   rec=new Recognition();
   rec.lang='pl-PL';rec.continuous=false;rec.interimResults=false;rec.maxAlternatives=1;
  }catch{emit('Nie udało się uruchomić rozpoznawania mowy.'+fallback);return false;}
  const s={rec,timer:null,stopping:false};current=s;
  rec.onstart=()=>{if(active(s)&&!s.stopping)emit('Słucham jednego pytania…');};
  rec.onresult=e=>{
   if(!active(s))return;if(doc?.hidden){cancel();return;}let text='';
   const results=e?.results,n=Number.isInteger(results?.length)?results.length:0;
   const first=Number.isInteger(e?.resultIndex)?Math.max(0,e.resultIndex):0;
   for(let i=first;i<Math.min(n,first+4);i++){
    const row=results[i];
    if(row?.isFinal===true){text=bounded(row[0]?.transcript);if(text)break;}
   }
   if(!text)return;
   if(finish(s,'Rozpoznano pytanie.',true)&&!dead)onTranscript?.(text);
  };
  rec.onerror=e=>{if(active(s))finish(s,explanation(e?.error),true);};
  rec.onend=()=>{if(active(s))finish(s,'Nie rozpoznano pytania.'+fallback);};
  s.timer=setTimer(()=>{if(active(s))finish(s,'Upłynął czas na krótkie pytanie.'+fallback,true);},TIMEOUT_MS);
  emit('Uruchamianie mikrofonu…');
  // start is exclusively called in direct response to the user pressing Mic.
  if(!active(s))return false;
  try{rec.start();return true;}catch(e){
   if(active(s))finish(s,e?.name==='NotAllowedError'?explanation('not-allowed'):'Nie udało się uruchomić mikrofonu.'+fallback,true);
   return false;
  }
 }
 function stop(){
  const s=current;if(dead||!s||s.stopping)return false;
  s.stopping=true;emit('Kończę nasłuchiwanie…');
  if(!active(s))return false;
  try{s.rec.stop();return true;}catch{finish(s,'Rozpoznawanie zostało przerwane.'+fallback,true);return false;}
 }
 const onHide=()=>{if(doc?.hidden)cancel();},onPageHide=()=>cancel();
 if(supported){doc?.addEventListener?.('visibilitychange',onHide);events?.addEventListener?.('pagehide',onPageHide);}
 function destroy(){
  if(dead)return;dead=true;
  if(current)finish(current,'',true,false);
  if(supported){doc?.removeEventListener?.('visibilitychange',onHide);events?.removeEventListener?.('pagehide',onPageHide);}
 }
 emit(supported?ready:unsupported);
 return Object.freeze({supported,start,stop,cancel,destroy,get listening(){return !!current;}});
}
const api=Object.freeze({create,MAX_TEXT,TIMEOUT_MS});root.SchoolVoiceQuestion=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
