/* State-machine regression for the actual four practical stations. Tiny DOM
 * fixture checks scoring/lifecycle only. Rendering and game input need a browser. */
'use strict';
const assert=require('node:assert/strict');
class Node {
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.handlers=new Map();this.classList={add() {}};}
  append(n){n.parent=this;this.children.push(n);}
  replaceChildren(...nodes){for(const child of this.children)child.parent=null;this.children=[];for(const node of nodes)this.append(node);}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}
  focus(){document.activeElement=this;}
  descendants(){return this.children.flatMap(n=>[n,...n.descendants()]);}
  querySelectorAll(tag){return this.descendants().filter(n=>n.tag===tag);}
  setAttribute(name,value){this[name]=value;}
  addEventListener(name,fn){this.handlers.set(name,fn);}
  removeEventListener(name,fn){if(this.handlers.get(name)===fn)this.handlers.delete(name);}
  click(){if(!this.disabled)this.handlers.get('click')?.();}
}
global.window=global;global.document={createElement:t=>new Node(t),createElementNS:(_,t)=>new Node(t)};
require('../dist/activities.js');
const prefixes=[
  ['Na stole','Gracz otwiera','Dzięki mapce','Z odnalezionego'],
  ['W poniedziałek','Dzień po','Po zebraniu','Następnego dnia'],
  ['Zespół czyta','Na podstawie','Po wyszukaniu','Zgodnie z gotowym']
];
for(const slug of SchoolActivities.slugs){
  const host=new Node('main'),receipts=[];let closed=0;
  SchoolActivities.mount(host,slug,{onClose(){closed++;},onComplete:r=>receipts.push(r)});
  const btn=t=>{const b=host.querySelectorAll('button').find(n=>n.textContent===t);assert(b,'missing '+t);return b;};
  const choice=idx=>host.querySelectorAll('button').filter(n=>n.className?.includes('choice'))[idx].click();
  const plus=(name,n)=>{const b=host.querySelectorAll('button').find(b=>b['aria-label']==='Dodaj: '+name);assert(b);for(let i=0;i<n;i++)b.click();};
  function solve(stage,correct){
    if(slug==='english'||slug==='circuit'){
      const right=(slug==='english'?[0,1,2]:[1,2,0])[stage];choice(correct?right:right===0?1:0);
    }else if(slug==='library'){
      const cards=prefixes[stage].slice();if(!correct)cards.reverse();
      for(const str of cards)host.querySelectorAll('button').find(b=>b.textContent.startsWith(str)).click();
      btn('Sprawdź kolejność').click();
    }else if(slug==='canteen'){
      if(stage===0){plus('Kanapka z serem',1);if(correct)plus('Herbata',1);}
      if(stage===1){plus('Zupa',3);if(correct)plus('Herbata',2);}
      if(stage===2){plus('Kanapka',2);if(correct){plus('Woda',1);plus('Sok',1);}}
      btn('Zatwierdź zamówienie').click();
    }
  }
  for(let stage=0;stage<3;stage++){
    solve(stage,stage===1);btn(stage===2?'Zobacz wynik':'Następny etap').click();
  }
  assert.deepEqual(receipts,[{activity:slug,correct:1,total:3}]);
  assert.equal(host.querySelectorAll('details').length,3);assert.equal(document.activeElement.tag,'h2');
  const stale=btn('Przećwicz tylko błędy (2)');stale.click();solve(0,true);
  btn('Następny etap').click();solve(2,true);btn('Zobacz wynik').click();
  assert.equal(host.querySelectorAll('details').length,2);
  assert.equal(host.querySelectorAll('h3')[0].textContent,'Poprawne odpowiedzi: 2 / 2');
  assert.equal(receipts.length,1);assert(!host.querySelectorAll('button').some(b=>b.textContent.startsWith('Przećwicz tylko')));
  stale.click();assert.equal(host.querySelectorAll('details').length,2);
  btn('Powtórz ćwiczenie').click();
  for(let stage=0;stage<3;stage++){solve(stage,true);btn(stage===2?'Zobacz wynik':'Następny etap').click();}
  assert.deepEqual(receipts,[{activity:slug,correct:1,total:3}]);btn('Wróć do szkoły').click();
  assert.equal(closed,1);assert.equal(host.children.length,0);
  console.log(slug+': first pass 1/3, targeted retry 2/2, full replay 3/3, only one completion.');
}
