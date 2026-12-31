'use strict';
const assert=require('node:assert/strict'),{match,norm}=require('../dist/room-filter.js');
const examples=[
 {kind:'teacher',floor:1,search:'Fikcyjna Pani Anna · Matematyka Piętro 1'},
 {kind:'lesson',floor:1,search:'Pracownia matematyki · piętro'},
 {kind:'gym',floor:0,search:'Sala gimnastyczna'},
 {kind:'playground',floor:0,search:'Plac zabaw'},
 {kind:'toilet',floor:1,search:'Toaleta'},
 {kind:'stairs',floor:2,search:'Schody'}
];
const search=f=>examples.filter(r=>match(r,f)).map(r=>r.kind);
assert.deepEqual(search({query:'matematyka anna',category:'teachers',floor:'1'}),['teacher']);
assert.deepEqual(search({query:'PIETRO matematy',floor:'1'}),['teacher','lesson']);
assert.deepEqual(search({query:'karne piłka',category:'breaks'}),['gym']);
assert.deepEqual(search({query:'kredowe echo',category:'breaks'}),['playground']);
assert.deepEqual(search({query:'wc',floor:'1'}),['toilet']);
assert.deepEqual(search({query:'schody',floor:'2'}),['stairs']);
assert.deepEqual(search({query:'anna',floor:'0'}),[]);
assert.deepEqual(search({category:'unknown'}),[]);
assert.deepEqual(search({query:'   '}),examples.map(x=>x.kind));
assert.equal(norm('ŁĄKA + ŻÓŁĆ'),'laka zolc');
console.log('PASS room filter: combined terms, Polish spelling, floor, category, aliases, empty state.');
