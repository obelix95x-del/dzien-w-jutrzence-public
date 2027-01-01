/* Independent fictional, non-destructive tabletop play. No world actors, routes, saves or impacts. */
(function(root){
'use strict';
const point=(x,z,y=0)=>[390+155*x+90*z,256+98*z-164*y];
const label={book:'Książka',ball:'Piankowa piłka',plant:'Roślina dekoracyjna'};
const art={
 book:'<path d="M-39-22 26-38 42-11-23 5Z" fill="#435b78"/><path d="M-35-20 27-34 40-12-22 2Z" fill="#fcf1d7"/><path d="M-39-31 25-46 42-20-23-4Z" fill="#627fa0" stroke="#30455b" stroke-width="2"/><path d="M-34-32 25-46 40-22-20-8Z" fill="#7894b0"/><path d="M-19-28 18-36 25-27-12-19Z" fill="#f3d37e"/><path d="M-39-31-23-4-23 5-39-22Z" fill="#263e59"/>',
 ball:'<circle cy="-24" r="25" fill="url(#ol-ball)"/><path d="M-23-29Q-3-7 22-29M-6-48Q19-30 6-1" fill="none" stroke="#215660" stroke-width="3" opacity=".8"/><ellipse cx="-8" cy="-35" rx="8" ry="5" fill="#e1fff5" opacity=".5"/>',
 plant:'<path d="M-23-41H23L16 0H-16Z" fill="#a8674d" stroke="#684b3e" stroke-width="2"/><ellipse cy="-41" rx="25" ry="9" fill="#e0a37a"/><ellipse cy="-41" rx="20" ry="5.4" fill="#725749"/><path d="M0-42Q1-67 4-89M-3-53Q-20-72-24-77M3-60Q17-73 28-77" stroke="#42694b" stroke-width="3" fill="none"/><path d="M2-67Q-20-64-31-82Q-8-91 2-67Z" fill="#728f57"/><path d="M3-77Q4-98 18-100Q25-83 3-77Z" fill="#8ca96b"/><path d="M3-62Q23-89 38-79Q29-57 3-62Z" fill="#5b825b"/><path d="M-1-51Q-23-45-36-63Q-14-73-1-51Z" fill="#9ab16e"/>'
};
function mount(host,opts={}){
 const model=root.SchoolObjectPhysics.create();
 let selected='book',drag=null,raf=0,last=null,dead=false,wasMoving=false,drawOrder='';
 const reduce=()=>!!opts.reducedMotion?.()||!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 host.innerHTML='<section class="object-lab" aria-labelledby="ol-title"><div class="eyebrow">PRACOWNIA · EKSPERYMENT</div><h2 id="ol-title">Pracownia przedmiotów</h2><p>Podnieś przedmiot rękami, przesuń go nad matą i odłóż. Możesz go też delikatnie podrzucić. Zobacz, jak przedmiot opada i osiada na macie.</p><div class="ol-toolbar" role="group" aria-label="Wybierz przedmiot"></div><div class="ol-stage"><svg data-ol="stage" viewBox="0 0 780 430" tabindex="0" role="img" aria-label="Mata z trzema przedmiotami i zaznaczonym miejscem odkładania. Na macie klawisze E, F, spacja i strzałki."><defs><linearGradient id="ol-background" x2="0" y2="1"><stop stop-color="#d6e5df"/><stop offset="1" stop-color="#f8efd9"/></linearGradient><linearGradient id="ol-surface" x2="0" y2="1"><stop stop-color="#8ba9a3"/><stop offset="1" stop-color="#557f7c"/></linearGradient><radialGradient id="ol-ball" cx=".28" cy=".2"><stop stop-color="#cdf5ef"/><stop offset=".55" stop-color="#75c5c6"/><stop offset="1" stop-color="#357980"/></radialGradient></defs><rect width="780" height="430" rx="18" fill="url(#ol-background)"/><path d="M65 177 562 177 715 343 218 343Z" fill="#314e4c" stroke="#314e4c" stroke-width="31" stroke-linejoin="round" opacity=".18" transform="translate(0 11)"/><path d="M65 173 562 173 715 339 218 339Z" fill="url(#ol-surface)" stroke="#486c66" stroke-width="10" stroke-linejoin="round"/><g stroke="#d3e2d9" opacity=".35" stroke-width="1"><path d="M106 173 259 339M196 173 348 339M285 173 437 339M374 173 527 339M463 173 616 339M552 173 704 339"/><path d="M97 207H594M127 239H624M159 274H655M190 307H686"/></g><ellipse cx="390" cy="256" rx="68" ry="37" fill="#eddb9f" opacity=".9" stroke="#f8f2d8" stroke-width="3" stroke-dasharray="7 6"/><text x="390" y="261" text-anchor="middle" fill="#425955" font-size="12" font-weight="800" aria-hidden="true">MIEJSCE ODKŁADANIA</text><g data-ol="shadows"></g><g data-ol="items"></g><g data-ol="hand" visibility="hidden" pointer-events="none"><path d="M-67-36Q-74-51-59-54L-43-42Q-32-53-27-40L-31-25Q-26-12-38-5L-47-10-47 10-69 7-75-16Z" fill="#f1bc8f" stroke="#996b4f" stroke-width="2"/><path d="M67-36Q74-51 59-54L43-42Q32-53 27-40L31-25Q26-12 38-5L47-10 47 10 69 7 75-16Z" fill="#f1bc8f" stroke="#996b4f" stroke-width="2"/><path d="M-81 17-44 17-44-5-77-5ZM81 17 44 17 44-5 77-5Z" fill="#517281" stroke="#31545e" stroke-width="2"/><path d="M-62-35-49-25M62-35 49-25" stroke="#d59471" stroke-width="3" stroke-linecap="round"/></g><text x="24" y="31" fill="#365b56" font-size="12" font-weight="700" letter-spacing="2">MATA TRENINGOWA</text><text x="756" y="31" text-anchor="end" fill="#365b56" font-size="12" font-weight="700">TYLKO PRZEDMIOTY</text></svg><p class="ol-note">Kliknij przedmiot, aby go podnieść. Przeciągnij po macie lub użyj strzałek. Puszczenie palca nie powoduje rzutu.</p></div><div class="ol-selected"><div><span class="ol-kicker">WYBRANY PRZEDMIOT</span><strong data-ol="selected"></strong></div><span data-ol="held"></span></div><div class="ol-controls"><button type="button" class="primary" data-ol="pick">E • Podnieś</button><button type="button" class="secondary" data-ol="drop">F • Odłóż</button><button type="button" class="secondary" data-ol="toss">Spacja • Lekko podrzuć</button></div><div class="ol-grid" role="group" aria-label="Przesuń przedmiot w dłoniach"><button type="button" data-move="left" class="secondary" aria-label="Przesuń w lewo">←</button><button type="button" data-move="up" class="secondary" aria-label="Przesuń w głąb">↑</button><button type="button" data-move="down" class="secondary" aria-label="Przesuń do siebie">↓</button><button type="button" data-move="right" class="secondary" aria-label="Przesuń w prawo">→</button></div><p data-ol="status" class="ol-status" role="status" aria-live="polite"></p><div class="ol-controls"><button type="button" data-ol="reset" class="secondary">Resetuj matę</button><button type="button" data-ol="exit" class="secondary">Wróć do dziennika</button></div><p class="inline-note">Osobna pracownia z uproszczoną animacją opadania i osiadania. Przedmioty nie psują się i nie oddziałują na szkołę. Bez ocen i bez zmiany zapisu.</p></section>';
 const el=k=>host.querySelector('[data-ol="'+k+'"]'),stage=el('stage'),tray=host.querySelector('.ol-toolbar'),itemEls=new Map(),shadows=new Map();
 for(const p of model.props){
  const btn=document.createElement('button');btn.type='button';btn.className='secondary';btn.textContent=label[p.id]||p.name;btn.dataset.select=p.id;btn.onclick=()=>{if(model.held&&model.held.id!==p.id)return;selected=p.id;status('Wybrano: '+(label[p.id]||p.name)+'.');paint();};tray.append(btn);
  const ns='http://www.w3.org/2000/svg',g=document.createElementNS(ns,'g'),s=document.createElementNS(ns,'ellipse');g.dataset.prop=p.id;g.innerHTML='<ellipse data-ring cx="0" cy="0" rx="46" ry="18" fill="none" stroke="#ffed98" stroke-width="3" opacity="0"/>'+art[p.id];el('items').appendChild(g);s.setAttribute('rx','29');s.setAttribute('ry','9');s.setAttribute('fill','#223b38');s.setAttribute('opacity','.24');el('shadows').appendChild(s);itemEls.set(p.id,g);shadows.set(p.id,s);
 }
 function status(msg){if(!dead&&el('status').textContent!==msg)el('status').textContent=msg;}
 function selectProp(){return model.props.find(p=>p.id===selected);}
 const attr=(node,key,value)=>{const text=String(value);if(node.getAttribute(key)!==text)node.setAttribute(key,text);}; const txt=(node,value)=>{if(node.textContent!==value)node.textContent=value;};const disabled=(node,value)=>{if(node.disabled!==value)node.disabled=value;};
 function paint(){
  if(dead)return;const held=model.held;
  const order=[...model.props].sort((a,b)=>a.z-b.z),key=order.map(p=>p.id).join(',');if(key!==drawOrder){drawOrder=key;for(const p of order)el('items').appendChild(itemEls.get(p.id));}
  for(const p of order){
   const g=itemEls.get(p.id),sh=shadows.get(p.id),[x,y]=point(p.x,p.z,p.y),[sx,sy]=point(p.x,p.z);
   attr(g,'transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+')');attr(g.querySelector('[data-ring]'),'opacity',p.id===selected&&!held?'1':'0');
   attr(sh,'cx',sx);attr(sh,'cy',sy);attr(sh,'opacity',Math.max(.08,.27-.18*p.y));

  }
  if(held){const [x,y]=point(held.x,held.z,held.y);el('hand').setAttribute('transform','translate('+x.toFixed(2)+' '+(y-10).toFixed(2)+')');el('hand').setAttribute('visibility','visible');}
  else el('hand').setAttribute('visibility','hidden');
  txt(el('selected'),label[selected]||selected);txt(el('held'),held?'W dłoniach':'Na macie');
  disabled(el('pick'),!!held||model.moving);disabled(el('drop'),!held);disabled(el('toss'),!held);
  tray.querySelectorAll('button').forEach(b=>{attr(b,'aria-pressed',String(b.dataset.select===selected));disabled(b,!!held&&b.dataset.select!==held.id);});
  host.querySelectorAll('[data-move]').forEach(b=>disabled(b,!held));
 }
 function step(now){raf=0;if(dead||document.hidden){last=null;return;}if(last!==null)model.tick(Math.max(0,(now-last)/1000));last=now;paint();if(model.moving)raf=requestAnimationFrame(step);else{last=null;if(wasMoving)status('Przedmiot jest już na macie. Możesz go ponownie podnieść.');wasMoving=false;}}
 function animate(){
  if(dead)return;paint();
  if(reduce()){for(let i=0;i<420&&model.moving;i++)model.tick(1/120);paint();if(!model.moving)status('Przedmiot jest już na macie.');return;}
  if(model.moving&&!raf&&!document.hidden){wasMoving=true;last=null;raf=requestAnimationFrame(step);}
 }
 function pick(){const p=selectProp();if(p&&model.pick(selected)){status('Podniesiono: '+(label[selected]||selected)+'. Przesuń przedmiot.');paint();}}
 function release(toss){if((toss?model.toss():model.drop())){drag=null;status(toss?'Delikatne podrzucenie na środek maty.':'Odłożono przedmiot. Zobacz, jak osiada na macie.');animate();}}
 function move(dir){const p=model.held;if(!p)return;const [dx,dz]=({left:[-.17,0],right:[.17,0],up:[0,-.17],down:[0,.17]})[dir];model.move(p.x+dx,p.z+dz);paint();}
 el('pick').onclick=()=>{pick();if(model.held)stage.focus({preventScroll:true});};el('drop').onclick=()=>{release(false);stage.focus({preventScroll:true});};el('toss').onclick=()=>{release(true);stage.focus({preventScroll:true});};
 host.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>{move(b.dataset.move);stage.focus({preventScroll:true});});
 el('reset').onclick=()=>{if(raf)cancelAnimationFrame(raf);raf=0;last=null;drag=null;wasMoving=false;model.reset();selected='book';status('Mata zresetowana. Wybierz przedmiot.');paint();};
 el('exit').onclick=()=>opts.onClose?.();
 function svgPoint(e){const rect=stage.getBoundingClientRect(),scale=Math.min(rect.width/780,rect.height/430)||1;return[(e.clientX-rect.left-(rect.width-780*scale)/2)/scale,(e.clientY-rect.top-(rect.height-430*scale)/2)/scale];}
 stage.onpointerdown=e=>{
  if(dead||e.button>0||drag!==null)return;const item=e.target.closest?.('[data-prop]');if(!model.held){if(!item||model.moving)return;selected=item.dataset.prop;pick();}
  if(model.held){drag=e.pointerId;try{stage.setPointerCapture(e.pointerId);}catch{}stage.focus({preventScroll:true});e.preventDefault();}
 };
 stage.onpointermove=e=>{if(drag!==e.pointerId||!model.held)return;const [x,y]=svgPoint(e),z=(y-256+164*model.held.y)/98;model.move((x-390-90*z)/155,z);paint();e.preventDefault();};
 const endDrag=e=>{if(e.pointerId===drag)drag=null;};
 const visibility=()=>{if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;last=null;drag=null;}else if(model.moving)animate();};
 stage.onlostpointercapture=endDrag;
 root.addEventListener('pointerup',endDrag);root.addEventListener('pointercancel',endDrag);document.addEventListener('visibilitychange',visibility);
 stage.onkeydown=e=>{
  const dir=({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'})[e.key];if(dir){e.preventDefault();move(dir);return;}
  if(e.repeat)return;
  if(e.code==='KeyE'){e.preventDefault();model.held?release(false):pick();}
  else if(e.code==='KeyF'){e.preventDefault();release(false);}
  else if(e.code==='Space'){e.preventDefault();release(true);}
 };
 status('Wybierz jeden z trzech przedmiotów.');paint();requestAnimationFrame(()=>{if(!dead&&stage.isConnected)stage.focus({preventScroll:true});});
 return {destroy(){if(dead)return;dead=true;if(raf)cancelAnimationFrame(raf);root.removeEventListener('pointerup',endDrag);root.removeEventListener('pointercancel',endDrag);document.removeEventListener('visibilitychange',visibility);model.reset();host.replaceChildren();}};
}
root.SchoolObjectLab=Object.freeze({mount});
})(typeof window==='undefined'?globalThis:window);
