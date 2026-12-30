'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const load=file=>{const c=vm.createContext({});c.window=c;vm.runInContext(fs.readFileSync(file,'utf8'),c);return c.SchoolTeacherHelp;};
const next=load(path.resolve(__dirname,'../dist/teacher-help.js'));
const asJson=x=>JSON.stringify(x),arr=x=>JSON.parse(asJson(x));
const golden=[]; let count=0;
for(const subject of next.subjects){
 const rows=next.get(subject); golden.push([subject,rows]);
 assert.equal(rows.length,7,'five general and two exact-only worked examples');
 for(const row of rows){
  golden.push([row.prompt,next.match(subject,row.prompt)]);
  assert.deepEqual(arr(next.suggest(subject,row.prompt)),[]);
  for(const query of [row.prompt.replace(/\d+/g,'999'),row.prompt+' zmienione',row.prompt.split(' ').reverse().join(' '),'xyzzy niemożliwe 420']){
   golden.push([query,next.match(subject,query)]);
   const suggestions=arr(next.suggest(subject,query));
   assert.ok(suggestions.length<=3);
   for(const suggestion of suggestions){
    assert.deepEqual(Object.keys(suggestion),['prompt']);
    assert.ok(rows.slice(0,5).some(r=>r.prompt===suggestion.prompt),'never suggest a specific example');
   }
   count++;
  }
 }
}
assert.equal(require('node:crypto').createHash('sha256').update(asJson(golden)).digest('hex'),'13d36a76f7fb16bae0be84d4c2ae8fee2ff816b169f85972938935d7db84deb6','v18 golden bank and all observed exact match results');
assert.match(next.suggest('math','funkci liniowej')[0]?.prompt,/funkcji liniowej/);
assert.match(next.suggest('math','pierwastki')[0]?.prompt,/pierwiastki/);
for(const [subject,query] of [['__proto__','procent'],['math','xyzzy'],['math','co to jest'],['math','a'.repeat(513)],['math',null]])assert.deepEqual(arr(next.suggest(subject,query)),[]);
assert.deepEqual(arr(next.suggest('math','funkci liniowej',4)),[]);
console.log(`112 rows unchanged, 448 mutation/unknown cases with exact match parity, all 32 worked-task labels excluded from suggestions (${count} checks).`);
