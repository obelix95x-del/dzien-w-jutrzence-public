"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,".."),dist=path.join(root,"dist");
const html=fs.readFileSync(path.join(dist,"index.html"),"utf8");
// Runtime scripts must be explicitly present, exactly once, in the classic
// defer entry. The offline builder uses this same order. No orphaned modules
// or network-only entry points are silently excluded from the delivered game.
const scripts=[...html.matchAll(/<script\s+defer\s+src="([^"]+)"\s*><\/script>/gi)].map(m=>m[1]);
assert.ok(scripts.length>=17,"explicit runtime entry");
const otherScripts=[...html.matchAll(/<script\b/gi)];
assert.equal(otherScripts.length,scripts.length,"classic deferred entry, no inline runtime");
assert.equal(new Set(scripts).size,scripts.length,"each runtime script loaded once");
const list=fs.readdirSync(dist,{recursive:true,withFileTypes:true})
 .filter(x=>x.isFile()&&x.name.endsWith(".js"))
 .map(x=>path.relative(dist,path.join(x.parentPath,x.name)).split(path.sep).join("/")).sort();
assert.deepEqual([...scripts].sort(),list,"every runtime JavaScript module is in the entry");
const styles=[...html.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"\s*\/?\s*>/gi)].map(m=>m[1]);
const styleFiles=fs.readdirSync(dist,{recursive:true,withFileTypes:true})
 .filter(x=>x.isFile()&&x.name.endsWith(".css"))
 .map(x=>path.relative(dist,path.join(x.parentPath,x.name)).split(path.sep).join("/")).sort();
assert.deepEqual([...styles].sort(),styleFiles,"every runtime stylesheet loaded once");
assert.equal(styles[0],"style.css","shared design tokens before component overrides");

assert.equal(scripts.at(-1),"main.js","composition root last");
const before=(a,b)=>{assert.ok(scripts.includes(a)&&scripts.includes(b),`missing ${a} or ${b}`);assert.ok(scripts.indexOf(a)<scripts.indexOf(b),`${a} must precede ${b}`);};
for(const [a,b] of [
 ["faculty.js","world.js"],["character-profiles.js","face-material.js"],["face-material.js","character-head.js"],["character-profiles.js","character-head.js"],["character-profiles.js","character-body.js"],
 ["character-head.js","character-body.js"],["character-body.js","renderer.js"],["render-visibility.js","render-projection-proof.js"],["render-projection-proof.js","renderer.js"],["renderer.js","character-gallery.js"],
 ["world.js","player.js"],["movement-core.js","navigation-geometry.js"],["navigation-geometry.js","navigation-baked.js"],["navigation-baked.js","navigation-planner.js"],["navigation-planner.js","player.js"],["quiz-session.js","ui-learning.js"],["ui-core.js","ui-save-recovery.js"],["ui-save-recovery.js","ui-journal.js"],["activities.js","ui-activities.js"],["pe-physics.js","ui-activities.js"],["break-game.js","main.js"],["football-break.js","main.js"],["frame-policy.js","main.js"],["room-filter.js","main.js"],["multiplayer.js","main.js"],["multiplayer-relay.js","main.js"],["ui-activities.js","main.js"],["lessons.js","classroom.js"],["lessons.js","sim.js"],["classroom-clock.js","sim.js"],
 ["sim-domain.js","sim-codec.js"],["sim-domain.js","sim-selectors.js"],["sim-domain.js","sim.js"],
 ["sim-codec.js","sim.js"],["sim-storage.js","sim.js"],["sim-selectors.js","sim.js"],["sim.js","main.js"],["audio.js","main.js"],["pe-physics.js","main.js"],["activities.js","main.js"]
]) before(a,b);
for(const script of scripts){
 assert.match(script,/^(?:[\w-]+\/)*[\w.-]+\.js$/);
 const src=fs.readFileSync(path.join(dist,script),"utf8");
 new vm.Script(src,{filename:script});
}
for(const [a,b] of [["movement-core.js","player.js"],["ui-core.js","ui-journal.js"],["ui-core.js","ui-shell.js"],["art-assets.js","renderer.js"],["render-pacer.js","renderer.js"],["render-visibility.js","renderer.js"],["render-lighting.js","renderer.js"],["ui-core.js","ui-learning.js"]]){
 if(scripts.includes(a)&&scripts.includes(b))before(a,b);
}
// Verify content in its own realm with no DOM, storage, network or live time.
// This is an architectural gate: educational catalog data must be independent
// of rendering, input and persistence.
const context=vm.createContext({});context.window=context;
for(const script of ["faculty.js","lessons.js","classroom.js","teacher-help.js"]){
 vm.runInContext(fs.readFileSync(path.join(dist,script),"utf8"),context,{filename:script});
}
const out=vm.runInContext(`JSON.stringify({
  subjects:SchoolLessons.subjects.map(s=>({id:s.id,lessons:s.lessons.map(l=>({id:l.id,questions:l.questions.map(q=>q.id),plan:!!SchoolClassroom.get(s.id,l.id)}))})),
  plans:SchoolClassroom.lessonIds(),help:SchoolTeacherHelp.subjects.slice(),faculty:SchoolFaculty.staff.flatMap(f=>f.subjects)
})`,context);
const {subjects,plans,help,faculty}=JSON.parse(out);
const lessonIds=subjects.flatMap(s=>s.lessons.map(l=>l.id));
const questionIds=subjects.flatMap(s=>s.lessons.flatMap(l=>l.questions));
const subjectIds=subjects.map(s=>s.id);
assert.equal(subjectIds.length,16);assert.equal(new Set(subjectIds).size,16);
assert.equal(lessonIds.length,46);assert.equal(new Set(lessonIds).size,46);
assert.equal(questionIds.length,156);assert.equal(new Set(questionIds).size,156);
assert.deepEqual([...plans].sort(),[...lessonIds].sort());
assert.ok(subjects.every(s=>s.lessons.every(l=>l.plan)));
assert.deepEqual([...help].sort(),[...subjectIds].sort());
assert.ok(faculty.every(x=>subjectIds.includes(x)));
console.log(`Architecture contracts: ${scripts.length} ordered classic runtime modules; 16 subjects, 46 lesson plans, 156 questions in DOM-independent catalog.`);
