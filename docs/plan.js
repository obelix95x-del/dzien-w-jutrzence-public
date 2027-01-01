(()=>{
'use strict';
const $=id=>document.getElementById(id),M=PlanModel,svg=$('map'),key='jutrzenka-plan-v1';
const icons={
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.1',
 up:'M12 16V3m-6 6 6-6 6 6M3 15v6h18v-6',down:'M12 3v13m-6-6 6 6 6-6M3 15v6h18v-6',
 cube:'M12 2 2 7v10l10 5 10-5V7ZM2 7l10 5 10-5M12 12v10',
 undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6M21 11H10q-7 0-7 8',
 plus:'M12 4v16M4 12h16',select:'M4 3l16 9-7 1 4 7-3 2-4-7-5 5Z',
 room:'M3 3h18v18h-6M9 21H3ZM12 8v8M8 12h8',corridor:'M3 5h18M3 19h18M3 12h17m-4-4 4 4-4 4',
 door:'M2 21h20M5 21V3h14v18M5 3l10 3v15M11 13h1',stairs:'M2 19h5v-5h5V9h5V4h5',
 note:'M4 3h16v12l-6 6H4ZM14 21v-6h6M8 8h8M8 12h4',
 pan:'M8 11V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-13 4l-4-6q-1-4 2-3l3 3Z'
};
const tools={
 select:['Wybierz','Kliknij salę, aby ją nazwać. Przeciągaj sale i narożniki, aby zmienić układ.'],
 room:['Sala','Przeciągnij po pustym miejscu od jednego rogu sali do drugiego.'],
 corridor:['Korytarz','Narysuj prostokąt. Stykające się korytarze połączą się w spacerze.'],
 door:['Drzwi','Kliknij ścianę wewnętrzną. Otwór połączy pomieszczenia po obu stronach.'],
 stairs:['Schody','Kliknij we wspólnej części obu pięter. Schody pojawią się na obu planach.'],
 note:['Notatka','Wskaż miejsce, a potem wpisz uwagę w panelu.'],
 pan:['Przesuń','Przeciągnij plan. Kliknij procent w prawym dolnym rogu, aby dopasować widok.']
};
$('tools').innerHTML=Object.entries(tools).map(([id,[label]])=>`<button data-icon="${id}" data-tool="${id}" aria-label="${label}" title="${label}"><span>${label}</span></button>`).join('');
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[b.dataset.icon]}"/></svg>`));
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const metres=n=>String(n).replace('.',','),snap=n=>Math.round(n*2)/2,clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const floors=['Parter','Piętro'],past=[],future=[];
let p=M.example(),f=0,tool='select',sel=null,door=null,drag=null,zoom=1,cx=29,cy=18.5,timer;
function notice(message){
 clearTimeout(timer);$('notice').hidden=false;$('notice').textContent=message;
 timer=setTimeout(()=>$('notice').hidden=true,3200);
}
try{
 const raw=localStorage.getItem(key);
 if(raw){const saved=M.parse(raw);if(!saved.example)p=saved;}
 $('save').textContent=raw?'Zapisano w przeglądarce':'Zapis lokalny po pierwszej zmianie';
}catch{$('save').textContent='Nie odczytano zapisu • pobierz kopię';}
const snapshot=()=>JSON.stringify(p);
function save(){
 try{localStorage.setItem(key,snapshot());$('save').textContent='✓ Zapisano w przeglądarce';}
 catch{$('save').textContent='Brak zapisu • pobierz plan';}
}
function record(before){
 if(snapshot()===before)return;
 past.push({data:before,floor:f});if(past.length>70)past.shift();
 future.length=0;save();
}
function edit(fn){
 const before=snapshot();fn();p.example=false;record(before);refresh();
}
function historyMove(from,to){
 if(!from.length)return;
 const item=from.pop();to.push({data:snapshot(),floor:f});p=JSON.parse(item.data);f=item.floor;save();choose();
}
function choose(next=null,mode='select',opening=null){
 drag=null;sel=next;door=opening;tool=mode;refresh();
}
const visible=r=>r.floor===f||r.type==='stairs';
function view(){
 const w=svg.clientWidth,h=svg.clientHeight;
 if(!w||!h)return;
 const scale=Math.min(w/69,h/47)*zoom;
 svg.setAttribute('viewBox',`${cx-w/scale/2} ${cy-h/scale/2} ${w/scale} ${h/scale}`);
 $('fit').textContent=Math.round(zoom*100)+'%';
}
function point(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());}
function magnify(k,at={x:cx,y:cy}){
 const z=clamp(zoom*k,1,7);
 cx=at.x+(cx-at.x)*zoom/z;cy=at.y+(cy-at.y)*zoom/z;zoom=z;
 if(zoom===1){cx=29;cy=18.5;}
 view();
}
$('fit').onclick=()=>magnify(0);$('less').onclick=()=>magnify(1/1.35);$('more').onclick=()=>magnify(1.35);
svg.onwheel=e=>{e.preventDefault();magnify(e.deltaY<0?1.18:1/1.18,point(e));};
new ResizeObserver(view).observe(svg);
const text=(x,y,s,size=.8,color='#20483f',extra='')=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="central" fill="${color}" ${extra}>${esc(s)}</text>`;
const outline=['M0 0H10.5V20.5H42V24H46.5V8H59.5V35H46.5V32H42V37H0Z','M0 20.5H42V37H0Z'];
const clipText=(name,n)=>name.length>n?name.slice(0,n-1)+'…':name;
function draw(){
 const temp=drag?.preview,bad=temp&&M.issue(p,temp,sel);
 let html=`<defs><pattern id="gridLines" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M.5 0V1M0 .5H1" stroke="#71938c" opacity=".14" stroke-width=".023"/><path d="M0 1V0H1" fill="none" stroke="#517b72" opacity=".28" stroke-width=".045"/></pattern></defs>
 <rect x="-3.8" y="-1.5" width="2.4" height="40" fill="#dae3df" rx=".45"/>
 <path d="M-2.6 0v6m0 22v8" stroke="white" stroke-width=".15" stroke-dasharray="1 .6"/>
 <g transform="translate(-2.6 14) rotate(-90)">${text(0,0,'UL. KONOPNICKIEJ',.8,'#607e76','letter-spacing=".18" font-weight="600"')}</g>
 ${text(28,11,'DZIEDZINIEC',.92,'#809e94','letter-spacing=".28" font-weight="600"')}
 <path d="M24 13h8m-8-.25v.5m8-.5v.5" stroke="#96afa7" stroke-width=".07"/>
 ${f?`<path d="${outline[0]}" fill="#e1ebe6" stroke="#92aca3" stroke-dasharray=".4 .4" stroke-width=".11"/>${text(53,21,'Hala · parter',.85,'#718f85')}`:''}
 <path d="${outline[f]}" transform="translate(.25 .36)" fill="#1e473b" opacity=".12"/>
 <path d="${outline[f]}" fill="#fffefb"/>`;
 let labels='',openings='',handles='';
 p.rooms.forEach((room,i)=>{
  if(!visible(room))return;
  const r=room===sel&&temp?temp:room,{x,y,w,h}=r,active=room===sel;
  const color=active&&bad?'#f8a698':M.types[r.type][1];
  html+=`<rect data-r="${i}" x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" stroke="#47665f" stroke-width=".115"/>`;
  if(active)handles+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${bad?'#b93220':'#087b5b'}" stroke-width=".25" pointer-events="none"/>`;
  const vertical=h>w*1.6&&w<5,wide=vertical?h:w,short=vertical?w:h;
  if(wide>2){
   const labelX=w>29&&r.type==="corridor"?x+7:x+w/2;
   const area=short>=4&&wide>=5&&w/h<5;
   const lines=[''];
   for(const word of r.name.split(/\s+/)){
    if(area&&lines.length<3&&lines.at(-1)&&lines.at(-1).length+word.length+1>wide*1.85)lines.push('');
    lines[lines.length-1]=(lines.at(-1)+' '+word).trim();
   }
   const size=Math.max(.56,Math.min(.99,wide/Math.max(3,Math.max(...lines.map(s=>s.length))*.57+1),short*.55));
   labels+=`<g transform="translate(${labelX} ${y+h/2}) rotate(${vertical?-90:0})">${lines.map((s,k)=>text(0,(k-(lines.length-1)/2)*1.04-(area?.49:0),clipText(s,Math.floor(wide*2.7)),size,'#173e37','font-weight="650"')).join('')}${area?text(0,.68+(lines.length-1)*.52,metres(w*h)+' m²',.76,'#44605a'):''}</g>`;
  }
  r.doors.forEach((d,j)=>{
   const a=M.edge(r,d);
   openings+=`<g data-r="${i}" data-d="${j}" transform="translate(${a.x} ${a.y}) rotate(${a.h?0:90}) scale(1 ${['S','W'].includes(d.side)?-1:1})" stroke="${active&&d===door?'#d44513':'#47665f'}" stroke-width=".085" fill="none"><path d="M-.5 0h1" stroke="white" stroke-width=".21"/><path d="M-.5 0v1A1 1 0 0 0 .5 0"/><rect x="-.54" y="-.34" width="1.08" height="1.35" fill="transparent" stroke="none"/></g>`;
  });
  if(active&&!door&&tool==='select')for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
   handles+=`<rect data-grip="${a}${b}" x="${x+a*w-.33}" y="${y+b*h-.33}" width=".66" height=".66" rx=".1" fill="white" stroke="#087b5b" stroke-width=".15" style="cursor:${a===b?'nwse':'nesw'}-resize"/>`;
  }
 });
 if(temp&&!sel)handles+=`<rect x="${temp.x}" y="${temp.y}" width="${temp.w}" height="${temp.h}" fill="${bad?'#e79b84':'#7dcab1'}" fill-opacity=".72" stroke="${bad?'#aa3b1a':'#14775a'}" stroke-width=".15"/>${text(temp.x+temp.w/2,temp.y+temp.h/2,metres(temp.w)+' × '+metres(temp.h)+' m')}`;
 html+=`<path d="${outline[f]}" fill="url(#gridLines)" pointer-events="none"/>${labels}${openings}<path d="${outline[f]}" fill="none" stroke="#24493f" stroke-width=".27" pointer-events="none"/>`;
 if(!f)html+=`<path d="M-3.5 23H0m-1-1 1 1-1 1" stroke="#bd5426" fill="none" stroke-width=".25"/>${text(-2.4,25,'WEJŚCIE',.66,'#aa4a1c','font-weight="700"')}`;
 p.markers.forEach((item,i)=>{
  if(!visible(item))return;
  const m=sel===item&&temp?temp:item,stairs=m.type==='stairs';
  html+=`<g data-m="${i}" transform="translate(${m.x} ${m.y})"><rect x="-1" y="-.68" width="2" height="1.36" rx="${stairs?.18:.65}" fill="${stairs?'#b06122':'#be4937'}" stroke="${sel===item?'#153b31':'white'}" stroke-width=".14"/>${stairs?'<path d="M-.73.35h.46V0h.46v-.35h.46" stroke="white" stroke-width=".13" fill="none"/>':text(0,0,String(i+1),.85,'white')}<title>${esc(m.name)}</title></g>`;
 });
 const end=f?42:59.5;
 svg.innerHTML=html+`<path d="M0 38.5H${end}M0 38v1m${end} 0v-1" stroke="#668980" stroke-width=".07"/>${text(end/2,39.4,metres(end)+' m',.83,'#53786d')}`+handles;
}
function panel(){
 const el=$('inspector');
 $('title').textContent=sel?(door?'Drzwi':sel.w?'Pomieszczenie':sel.type==='stairs'?'Schody':'Notatka'):'Mój plan';
 if(!sel){
  const list=[...p.markers,...p.rooms].filter(visible);
  el.innerHTML=(p.example?'<div class="tip"><b>Przykładowy układ</b><p>To szkic do nauki. Wybierz salę, aby ją zmienić, lub kliknij „Nowy”, aby zacząć od zera.</p></div>':'')+`<h3>${floors[f]} · ${list.length} elem.</h3><div id="rooms">`+list.map((r,i)=>`<button class="room" data-index="${i}"><i style="background:${M.types[r.type]?.[1]||'#cb7036'}"></i><span>${esc(r.name||'Bez nazwy')}</span><small>${r.w?metres(r.w*r.h)+' m²':r.type==='note'?'#'+(p.markers.indexOf(r)+1):'↕'}</small></button>`).join('')+'</div>'+(list.length?'':'<p>Wybierz narzędzie „Sala” i przeciągnij po planie. Możesz też zacząć od korytarza lub notatki.</p>');
  el.querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>{const r=list[b.dataset.index];cx=r.x+(r.w||0)/2;cy=r.y+(r.h||0)/2;if(zoom===1)magnify(0);else view();choose(r);});return;
 }
 const r=sel;
 el.innerHTML=(door?`<b>${esc(r.name)}</b><p>Otwór o szerokości 1 m. Aby go przenieść, usuń drzwi i zaznacz nowe miejsce na ścianie.</p>`:
 `<label>Nazwa<input id="name" maxlength="80"></label>`+
 (r.w?`<label>Rodzaj<select id="type">${Object.entries(M.types).map(([v,[s]])=>`<option value="${v}">${s}</option>`).join('')}</select></label>`:'')+
 `<div class="dim">${Object.entries({x:'Od lewej',y:'Od góry',w:'Szerokość',h:'Głębokość'}).filter(([k])=>k in r).map(([k,s])=>`<label>${s} (m)<input data-num="${k}" type="number" step=".5" min="${'wh'.includes(k)?1:0}" value="${r[k]}"></label>`).join('')}</div>`+
 (r.w?`<div class="tag">${metres(r.w*r.h)} m² · ${r.doors.length} drzwi w tym elemencie</div>`:r.type==='stairs'?'<div class="tag">Wspólne dla obu pięter</div>':'')+
 '<label>Opis<textarea id="note" rows="2" maxlength="1500" placeholder="Co mam tu uwzględnić?"></textarea></label>')+
 '<div class="row"><button id="remove" class="danger">Usuń'+(door?' drzwi':'')+'</button><button id="done">Gotowe</button></div>';
 $('done').onclick=()=>choose();$('remove').onclick=remove;
 if(door)return;
 bindText($('name'),r,'name');bindText($('note'),r,'note');
 if(r.w){
  $('type').value=r.type;$('type').onchange=e=>edit(()=>r.type=e.target.value);
 }
 for(const input of el.querySelectorAll('[data-num]'))input.onchange=()=>{
  const k=input.dataset.num,v=input.valueAsNumber,warning=M.issue(p,{...r,[k]:v},r);
  if(warning){input.value=r[k];notice(warning);}else edit(()=>r[k]=v);
 };
}
function bindText(input,obj,k){
 input.value=obj[k];let before;
 input.onfocus=()=>before=snapshot();
 input.oninput=()=>{
  if(before){past.push({data:before,floor:f});if(past.length>70)past.shift();before=null;}
  obj[k]=input.value;p.example=false;$('level').textContent=floors[f];future.length=0;save();draw();buttons();
 };
 input.onblur=()=>{if(k==='notes'&&!sel)panel();};
}
function buttons(){
 $('undo').disabled=!past.length;$('redo').disabled=!future.length;
 document.querySelectorAll('[data-floor]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.floor===f));
 document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===tool));
}
function refresh(){
 $('upper').hidden=f!==1;
 buttons();$('hint').textContent=tools[tool][1];$('level').textContent=floors[f]+(p.example?' · przykład':'');
 $('spec').textContent=p.rooms.filter(r=>visible(r)&&r.type!=='corridor').length+' pom.  /  '+(f?'42 × 16,5':'59,5 × 37')+' m';
 svg.style.cursor=tool==='select'?'default':tool==='pan'?'grab':'crosshair';
 bindText($('notes'),p,'notes');draw();panel();
}
function remove(){
 if(!sel)return;
 edit(()=>{
  if(door)sel.doors.splice(sel.doors.indexOf(door),1);
  else{const arr=sel.w?p.rooms:p.markers;arr.splice(arr.indexOf(sel),1);sel=null;}
  door=null;
 });
}
function putDoor(pt){
 let best,dist=.85;
 for(const r of p.rooms.filter(visible))for(const side of ['N','S','E','W']){
  const h=M.horizontal(side),at=clamp(snap(h?pt.x-r.x:pt.y-r.y),.5,(h?r.w:r.h)-.5);
  const d={side,at},a=M.edge(r,d),delta=Math.hypot(a.x-pt.x,a.y-pt.y);
  if(delta<dist&&M.validDoor(r,d)){dist=delta;best={r,d,a};}
 }
 if(!best)return notice('Kliknij bliżej ściany wewnętrznej.');
 for(const room of p.rooms.filter(visible))for(const d of room.doors){
  const a=M.edge(room,d);
  if(a.h===best.a.h&&Math.hypot(a.x-best.a.x,a.y-best.a.y)<1)return notice('Tu już są drzwi.');
 }
 if(best.r.doors.length>=100)return notice('Osiągnięto limit drzwi w sali.');
 edit(()=>best.r.doors.push(best.d));notice('Dodano drzwi. Możesz wskazać kolejne miejsce.');
}
svg.onpointerdown=e=>{
 if(drag||e.button!==0&&e.button!==1)return;
 svg.focus();const pt=point(e),x=snap(pt.x),y=snap(pt.y);
 const target=e.target.closest('[data-r],[data-m],[data-grip]')?.dataset||{};
 const r=p.rooms[target.r]||p.markers[target.m];
 const action=e.button===1?'pan':tool;
 if(action==='door')return putDoor(pt);
 if(action==='stairs'||action==='note'){
  const item={x,y,floor:f,type:action,name:tools[action][0],note:''},warning=M.issue(p,item);
  if(warning)return notice(warning);
  if(p.markers.length>=500)return notice('Osiągnięto limit znaczników.');
  edit(()=>p.markers.push(item));choose(item);$('name').select();return;
 }
 if(action==='select'&&!target.grip){
  choose(r||null,'select',r?.doors?.[target.d]);
  if(!sel||door)return;
 }
 if(['room','corridor'].includes(action)&&p.rooms.length>=500)return notice('Osiągnięto limit pomieszczeń.');
 drag={id:e.pointerId,x,y,pt,action,grip:target.grip};
 svg.setPointerCapture(e.pointerId);
};
svg.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const pt=point(e),x=snap(pt.x),y=snap(pt.y),{action,grip}=drag;
 if(action==='pan'){cx+=drag.pt.x-pt.x;cy+=drag.pt.y-pt.y;view();return;}
 if(action==='select'){
  if(!grip)drag.preview={...sel,x:sel.x+snap(pt.x-drag.pt.x),y:sel.y+snap(pt.y-drag.pt.y)};
  else{
   const a=sel.x+(grip[0]==='0'?sel.w:0),b=sel.y+(grip[1]==='0'?sel.h:0);
   drag.preview={...sel,x:Math.min(x,a),y:Math.min(y,b),w:Math.abs(x-a),h:Math.abs(y-b)};
  }
 }else drag.preview={floor:f,type:action,x:Math.min(x,drag.x),y:Math.min(y,drag.y),w:Math.abs(x-drag.x),h:Math.abs(y-drag.y),name:tools[action][0],doors:[],note:''};
 draw();
};
svg.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const r=drag.preview;drag=null;
 if(!r)return;
 const warning=M.issue(p,r,sel);
 if(warning){draw();return notice(warning);}
 if(sel){if(JSON.stringify(sel)!==JSON.stringify(r))edit(()=>Object.assign(sel,r));else draw();}
 else{edit(()=>p.rooms.push(r));choose(r);$('name').select();}
};
svg.onpointercancel=()=>{drag=null;draw();};
document.querySelectorAll('[data-floor]').forEach(b=>b.onclick=()=>{f=+b.dataset.floor;choose();magnify(0);});
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>choose(null,b.dataset.tool));
$('undo').onclick=()=>historyMove(past,future);$('redo').onclick=()=>historyMove(future,past);
$('help').onclick=()=>$('guide').showModal();
function replace(next){
 if(!p.example&&!confirm('Zastąpić bieżący szkic? Możesz cofnąć tę zmianę przyciskiem „Cofnij”.'))return;
 const prev=snapshot();p=next;record(prev);f=0;choose();magnify(0);
}
$('new').onclick=()=>{replace(M.blank());};
$('upper').onclick=()=>{
 if(!confirm('Zastąpić pomieszczenia na piętrze układem z gry? Parter, schody i notatki na mapie zostaną zachowane.'))return;
 const rooms=p.rooms.filter(r=>!r.floor).concat(M.example().rooms.filter(r=>r.floor));
 if(rooms.length>500)return notice('Za dużo pomieszczeń w projekcie.');
 choose();edit(()=>p.rooms=rooms);magnify(0);
};
$('example').onclick=()=>replace(M.example());
$('download').onclick=()=>{
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));
 link.download='plan-jutrzenka.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 notice('Dołącz pobrany plik JSON do rozmowy.');
};
$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 if(file.size>10000000)return notice('Plik jest za duży.');
 try{replace(M.parse(await file.text()));}catch{notice('Nie można odczytać tego planu. Wybierz plik JSON z edytora.');}
};
document.addEventListener('keydown',e=>{
 if($('tour').open||$('guide').open)return;
 if(e.key==='Escape'){choose();svg.focus();return;}
 if(e.target.matches('input,textarea,select'))return;
 if(e.key==='Delete')remove();
 if(e.ctrlKey||e.metaKey){
  const k=e.key.toLowerCase();
  if(k==='z'||k==='y'){e.preventDefault();$(k==='y'||e.shiftKey?'redo':'undo').click();}
  if(k==='s'){e.preventDefault();$('download').click();}
 }
});
refresh();view();
const tour=$('tour'),canvas=$('view'),keys=new Set();
let scene,renderer,level,x,y,yaw,pitch,look,frame,last;
function closeScene(){
 cancelAnimationFrame(frame);keys.clear();look=null;renderer?.dispose();renderer=null;
}
function startScene(floor,px,py){
 closeScene();level=floor;scene=M.build(p,level);x=px;y=py;
 if(!scene.free(x,y)){
  let best=Infinity;
  for(let i=.5;i<59.5;i+=.5)for(let j=.5;j<37;j+=.5){
   const d=(i-px)**2+(j-py)**2;
   if(d<best&&scene.free(i,j)){x=i;y=j;best=d;}
  }
 }
 try{
  renderer=SchoolRenderer.create(canvas,scene.world);canvas.focus();
  last=performance.now();tick(last);
 }catch(e){console.error(e);tour.close();notice('Nie udało się uruchomić spaceru na tym urządzeniu.');}
}
function tick(t){
 if(!tour.open)return;
 const dt=clamp((t-last)/1000,0,.05);last=t;
 const held=(...codes)=>Number(codes.some(c=>keys.has(c)));
 yaw+=(held('ArrowRight')-held('ArrowLeft'))*2*dt;
 const forward=held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),right=held('KeyD')-held('KeyA');
 const speed=dt*3.4/Math.max(1,Math.hypot(forward,right));
 const nx=x+speed*(forward*Math.cos(yaw)-right*Math.sin(yaw)),ny=y+speed*(forward*Math.sin(yaw)+right*Math.cos(yaw));
 if(scene.free(nx,y))x=nx;
 if(scene.free(x,ny))y=ny;
 const room=scene.rooms.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);
 $('stairs').disabled=!p.markers.some(m=>m.type==='stairs'&&Math.hypot(m.x-x,m.y-y)<1.4);
 const label=floors[level]+' · '+(room?.name||'Wolna przestrzeń');
 if($('where').textContent!==label)$('where').textContent=label;
 renderer.render({x:y-23,z:x,y:1.62,yaw,pitch},[],t/1000);
 frame=requestAnimationFrame(tick);
}
$('walk').onclick=()=>{
 yaw=pitch=0;tour.showModal();
 startScene(f,sel?sel.x+(sel.w||0)/2:1.5,sel?sel.y+(sel.h||0)/2:f?28:23);
};
$('stairs').onclick=()=>startScene(1-level,x,y);
$('end').onclick=()=>tour.close();tour.onclose=closeScene;
tour.onkeydown=e=>{
 if(/^Arrow|^Key[WASD]$/.test(e.code)){keys.add(e.code);e.preventDefault();}
};
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>keys.clear());
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);look=[e.clientX,e.clientY];};
canvas.onpointermove=e=>{
 if(!look||!canvas.hasPointerCapture(e.pointerId))return;
 yaw+=(e.clientX-look[0])*.005;pitch=clamp(pitch-(e.clientY-look[1])*.004,-.9,.9);look=[e.clientX,e.clientY];
};
canvas.onlostpointercapture=()=>look=null;
document.querySelectorAll('[data-key]').forEach(b=>{
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);};
 b.onlostpointercapture=()=>keys.delete(b.dataset.key);
});
})();
