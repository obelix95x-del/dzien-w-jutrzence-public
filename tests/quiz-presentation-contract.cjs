'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(process.env.JUTR_DIST||path.join(__dirname,'../dist'));
const Q=require(path.join(dist,'quiz-session.js'));
const ctx=vm.createContext({});ctx.window=ctx;vm.runInContext(fs.readFileSync(path.join(dist,'lessons.js'),'utf8'),ctx);
const questions=JSON.parse(vm.runInContext(`JSON.stringify(SchoolLessons.subjects.flatMap(s=>s.lessons.flatMap(l=>l.questions)))`,ctx));
assert.equal(questions.length,156);
let instances=0,grades=0;
for(const q of questions){
 Object.freeze(q.choices);Object.freeze(q);const perms=new Set();const before=JSON.stringify(q);
 for(let j3=0;j3<4;j3++)for(let j2=0;j2<3;j2++)for(let j1=0;j1<2;j1++){
  const samples=[(j3+.5)/4,(j2+.5)/3,(j1+.5)/2];const view=Q.prepare([q],()=>samples.shift());const p=view[0];
  assert.equal(samples.length,0); assert.equal(p.id,q.id);assert.equal(p.prompt,q.prompt);assert.equal(p.why,q.why);
  perms.add(p.canonicalOrder.join(''));assert.equal(p.choices[p.answer],q.choices[q.answer]);
  for(let i=0;i<4;i++){const grade=Q.grade(i,p);assert.equal(grade.correct,i===p.answer);assert.equal(grade.canonicalChoice===q.answer,grade.correct);assert.equal(q.choices[grade.canonicalChoice],p.choices[i]);grades++;}
  assert.ok([view,p,p.choices,p.canonicalOrder].every(Object.isFrozen));assert.equal(JSON.stringify(q),before);instances++;
 }
 assert.equal(perms.size,24);
}
const sample=questions[0],p=Q.prepare([sample],()=>0)[0];
for(const n of [-1,4,0.5,NaN,Infinity,'0'])assert.equal(Q.grade(n,p),null);
for(const n of [1,-.01,NaN,Infinity])assert.throws(()=>Q.prepare([sample],()=>n),/Random sample/);
assert.throws(()=>Q.prepare([sample,sample]),/Duplicate/);
assert.throws(()=>Q.shuffleChoices(['A','B'],0,()=>0),/Invalid authored question/);
console.log(`Quiz presentation: ${questions.length} questions ×24 distinct permutations = ${instances}; ${grades} grade mappings; immutable catalog, out-of-range and duplicates guarded.`);
