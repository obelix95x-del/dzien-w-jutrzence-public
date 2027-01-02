/* Scoped fictional conversation UI. A deliberate single-question voice action;
 * no recording in this app, storage, history, analytics or remote chatbot. */
(function(root){
'use strict';
function mount(host,opts={}){
 const actor=opts.actor||{},id=String(actor.id||'fictional-actor'),kind=actor.kind||'adult',
 engine=root.SchoolDialogueIntent.create({id,kind,subjects:Array.isArray(actor.subjects)?actor.subjects.slice(0,8):[]});
 let disposed=false,answer='',playEpoch=0;
 const synthActor={id,kind:kind==='teacher'||kind==='director'?'teacher':kind==='student'?'student':'adult'};
 host.innerHTML='<section class="voice-dialogue" aria-labelledby="vd-title"><h3 id="vd-title">Porozmawiaj własnymi słowami</h3><p class="vd-intro">Zacznij od „Co słychać?”. Potem możesz dopytać o szczegóły. To rozmowa napisana na potrzeby gry, nie wypowiedź prawdziwej osoby. Postacie znają tylko wybrane tematy.</p><p class="vd-privacy">Mikrofon działa tylko po Twoim kliknięciu, dla jednego krótkiego pytania. Przeglądarka może przekazać dźwięk do swojego dostawcy rozpoznawania mowy. Gra nie wysyła ani nie zapisuje nagrań bądź treści rozmów. Możesz zawsze wpisać pytanie bez mikrofonu. Odpowiedzi i głosy są fikcyjne i syntetyczne.</p><form data-vd="form"><label for="vd-input">Twoja wypowiedź</label><input id="vd-input" data-vd="input" type="text" maxlength="240" autocomplete="off" spellcheck="false" placeholder="Np. Kim jesteś? Co słychać?" aria-label="Twoja wypowiedź"><div class="vd-controls"><button type="submit" class="primary" data-vd="send">Zapytaj</button><button type="button" class="secondary" data-vd="mic" aria-describedby="vd-mic-status" aria-pressed="false">🎙 Zadaj pytanie głosowo</button></div></form><p data-vd="status" id="vd-mic-status" class="vd-status" role="status" aria-live="polite"></p><div data-vd="response" class="vd-response" hidden><span class="vd-kicker">ODPOWIEDŹ POSTACI</span><p data-vd="caption" aria-live="polite" class="vd-transcript"></p><div class="vd-controls"><button type="button" class="secondary" data-vd="replay">Powtórz odpowiedź głosem</button></div><p data-vd="audio-status" class="vd-status" role="status" aria-live="polite"></p></div></section>';
 const el=k=>host.querySelector('[data-vd="'+k+'"]');
 const status=msg=>{if(!disposed&&el('status').textContent!==msg)el('status').textContent=msg;};
 function speak(force=false){
  if(disposed||!answer)return;
  const epoch=++playEpoch;
  el('audio-status').textContent='';
  const accepted=opts.speak?.(answer,synthActor,reason=>{
   if(disposed||epoch!==playEpoch)return;
   if(['unavailable','unsupported','error','timeout','failed'].includes(reason))el('audio-status').textContent='Brak dostępnego polskiego głosu dla tej odpowiedzi. Tekst pozostaje na ekranie.';
  },force);
  if(!accepted)el('audio-status').textContent='Głos niedostępny lub wyciszony. Możesz przeczytać odpowiedź i powtórzyć ją po włączeniu głosu.';
 }
 function answerQuestion(query){
  if(disposed)return false;
  const trimmed=String(query??'').trim().slice(0,240);
  if(!trimmed){status('Wpisz lub wypowiedz pytanie.');return false;}
  const result=engine.reply(trimmed);
  answer=typeof result?.text==='string'?result.text:'Nie wiem, o co chodzi. Zapytaj mnie trochę inaczej.';
  el('caption').textContent=answer;el('response').hidden=false;speak();return true;
 }
 const controller=root.SchoolVoiceQuestion.create({
  onState(s){
   if(disposed)return;
   const mic=el('mic');mic.disabled=!s.supported;mic.textContent=s.listening?'● Zakończ mówienie':'🎙 Zadaj pytanie głosowo';
   mic.dataset.listening=String(!!s.listening);mic.setAttribute('aria-pressed',String(!!s.listening));status(s.message||'');
  },
  onTranscript(text){
   if(disposed)return;el('input').value=text;
   // The deliberate microphone question is answered locally; text remains editable.
   answerQuestion(text);
  }
 });
 el('form').onsubmit=e=>{e.preventDefault();controller.cancel();answerQuestion(el('input').value);};
 el('mic').onclick=()=>{
  if(disposed||!controller.supported)return;
  if(controller.listening){controller.stop();return;}
  ++playEpoch;opts.prepare?.();controller.start();
 };
 el('replay').onclick=()=>{controller.cancel();speak(true);};
 return {cancel(){if(!disposed)controller.cancel();},get listening(){return !disposed&&controller.listening;},
  destroy(){if(disposed)return;disposed=true;++playEpoch;controller.destroy();answer='';host.replaceChildren();}};
}
root.SchoolFreeDialogue=Object.freeze({mount});
})(typeof window==='undefined'?globalThis:window);
