/* Unit/coverage tests work identically in anonymous and private editions. */
const assert=require("node:assert/strict"),path=require("node:path");
require(path.resolve(process.argv[2]||path.join(__dirname,"../docs/dialogue-content.js")));
const C=global.SchoolDialogueContent;
const kinds=["students","student-teacher","teachers","student-staff","staff"],solos=["student","teacher","staff-alone"];
const contexts=["outside","canteen","library","classroom","corridor","break","general"];
assert.equal(typeof C.greeting,"function");assert.equal(typeof C.choose,"function");assert(Object.isFrozen(C.entries));
const ids=new Set(),texts=new Set();
for(const e of C.entries){
 assert(!ids.has(e.id));ids.add(e.id);
 assert(Object.isFrozen(e)&&Object.isFrozen(e.turns));
 assert.equal(e.lines,e.turns);
 assert(e.id.startsWith(e.kind+"-"+e.context+"-"));
 assert(contexts.includes(e.context));
 assert(kinds.includes(e.kind)||solos.includes(e.kind));
 assert(solos.includes(e.kind)?e.turns.length===1:e.turns.length>=2&&e.turns.length<=4);
 const combined=e.turns.map(t=>t.text).join("|");assert(!texts.has(combined),"identical dialogue "+e.id);texts.add(combined);
 e.turns.forEach((t,i)=>{
  assert(Object.isFrozen(t));assert.equal(t.speaker,i%2);
  assert(typeof t.text==="string"&&t.text.trim()===t.text&&t.text.length>=4&&t.text.length<=110);
  assert(!/[<>@]|https?:|\d{3}|\b(?:Kadra Alfa|Kadra Beta|Szkola Rzeczywista)\b/i.test(t.text),"private/markup content");
  assert(/[.!?…]$/.test(t.text),"must be punctuated for TTS");
 });
}
assert(C.entries.filter(e=>kinds.includes(e.kind)).length>=60);
assert(C.entries.filter(e=>e.turns.length===4).length>=1);
for(const kind of [...kinds,...solos])for(const context of contexts){
 const pool=C.entries.filter(e=>e.kind===kind&&e.context===context);
 assert(pool.length>=(solos.includes(kind)?2:3),kind+"-"+context);
 for(const rng of [()=>0,()=>.5,()=>.99999,()=>1,()=>-1,()=>NaN]){
  const item=C.choose({kind,context},rng);assert(pool.includes(item));
 }
 const chosen=new Set();
 for(let i=0;i<pool.length;i++){const e=C.choose({kind,context,excludeIds:chosen},()=>0);assert(!chosen.has(e.id));assert(pool.includes(e));chosen.add(e.id);}
 if(context!=="general"){const fallback=C.choose({kind,context,excludeIds:[...chosen]},()=>0);assert.equal(fallback.context,"general");}
 const allIds=C.entries.filter(e=>e.kind===kind).map(e=>e.id);assert(pool.includes(C.choose({kind,context,excludeIds:allIds},()=>.5)));
}
assert.equal(C.choose({kind:"stranger",context:"corridor"}),null);
assert.equal(C.choose({kind:"student-teacher",context:"playground"},()=>0).context,"outside");
assert.equal(C.choose({kind:"staff",context:"staffroom"},()=>0).context,"break");
assert.equal(C.choose({kind:"teacher-staff",context:"corridor"},()=>0).kind,"staff");
assert.equal(C.choose({kind:"adult",context:"corridor"},()=>0).kind,"staff-alone");
assert.equal(C.choose({kind:"teacher",context:"missing"},()=>0).context,"general");
for(const role of ["student","teacher","staff","adult","staff-alone"])for(const ctx of contexts){
 assert.equal(C.greeting(role,ctx,"voice-test"),C.greeting(role,ctx,"voice-test"));
 assert(typeof C.greeting(role,ctx)==="string");
}
console.log("Dialogue bank: "+C.entries.length+" entries, "+C.entries.filter(e=>e.turns.length>1).length+" pair conversations, "+C.entries.filter(e=>e.turns.length===1).length+" solo remarks. All identity-free, unique, context-matched and stable with exclusions. PASS.");
