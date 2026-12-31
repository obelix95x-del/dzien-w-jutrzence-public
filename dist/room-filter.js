/* Local-only navigation filters for the fictional school. */
(function(scope){
'use strict';
const categories=Object.freeze({
 lessons:['lesson'],teachers:['teacher'],workshops:['activity','gym'],
 breaks:['gym','rest','playground','snack','library','npc','assembly'],
 places:['director','staffroom','washroom','toilet','stairs']
});
const aliases=Object.freeze({
 lesson:'lekcja sala przedmiot zajęcia',teacher:'awatar kadry nauczyciel nauczycielka',
 gym:'wf sport piłka nożna futbol rzuty karne bramka',playground:'gra klasy kredowe echo pamięć rekreacja przerwa',
 snack:'stołówka posiłek przerwa obiad śniadanie',library:'biblioteka książki czytanie',rest:'przerwa odpoczynek relaks',
 activity:'warsztat ćwiczenie praktyczne',director:'dyrekcja dyrektor',staffroom:'pokój nauczycielski kadra',
 washroom:'łazienka umywalka',toilet:'toaleta wc',stairs:'schody piętro',assembly:'apel',npc:'rozmowa uczeń postać'
});
const norm=s=>String(s??'').toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/[^a-z0-9]+/g,' ').trim();
function match(row,{query='',floor='all',category='all'}={}){
 if(!row)return false;
 const kind=String(row.kind||'');
 if(floor!=='all'&&String(row.floor)!==String(floor))return false;
 if(category!=='all'&&(!categories[category]||!categories[category].includes(kind)))return false;
 const terms=norm(query).split(/\s+/).filter(Boolean);
 const searchable=norm(String(row.search||'')+' '+(aliases[kind]||''));
 return terms.every(t=>searchable.includes(t));
}
const api=Object.freeze({match,norm});scope.SchoolRoomFilter=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
