'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {createFailureArtifacts,readBundleHash}=require('../scripts/qa-failure-artifacts.cjs');
// Synthetic screenshot mock only; real browser failure capture is separately
// verified on a controlled negative UI fixture, never a user's profile.
(async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'jutr-qa-diagnostic-test-'));
 try{
  let shots=0;const png=Buffer.from([137,80,78,71,13,10,26,10,0]);
  const page={isClosed:()=>false,viewportSize:()=>({width:320,height:568}),screenshot:async()=>{shots++;return png;}};
  const e=Object.assign(new Error('SECRET_TOKEN raw save https://name:password@example.com/?token=secret'),{name:'TimeoutError'});
  const disabled=createFailureArtifacts('browser','');await disabled.capture(page,{scenario:'would-fail'},e);assert.equal(shots,0);
  const dir=path.join(root,'safe'),a=createFailureArtifacts('browser',dir);
  assert.equal(fs.existsSync(dir),false,'No directory/files on success');
  await a.capture(page,{scenario:'direct-touch',browser:'158.0.8127.0',backend:'Canvas 3D',bundleSha256:'a'.repeat(64),counts:{external:0,errors:1}},e);
  await a.capture(page,{scenario:'second-failure'},e);assert.equal(shots,1);
  assert.deepEqual(fs.readdirSync(dir).sort(),['browser-failure.json','browser-failure.png']);
  const raw=fs.readFileSync(path.join(dir,'browser-failure.json'),'utf8'),r=JSON.parse(raw);
  assert(!/SECRET|password|token|example\.com/.test(raw));assert.equal(r.errorClass,'timeout');assert.equal(r.scenario,'direct-touch');assert.equal(r.counts.errors,1);assert.deepEqual(r.viewport,{width:320,height:568});assert.equal(r.screenshot.scenario,'direct-touch');
  assert.equal(readBundleHash(path.join(dir,'browser-failure.png')).length,64);
  const b=createFailureArtifacts('a11y',dir);b.report({scenario:'a11y',state:'review-quiz',rules:[{id:'color-contrast',impact:'serious',nodes:1,state:'review-quiz',html:'SECRET'}],counts:{states:12,errors:0,external:0}},new assert.AssertionError({message:'SECRET'}));
  const bRaw=fs.readFileSync(path.join(dir,'a11y-failure.json'),'utf8');assert(!bRaw.includes('SECRET'));assert.equal(JSON.parse(bRaw).rules[0].nodes,1);
  const blocked=path.join(root,'blocked');fs.mkdirSync(blocked);const outside=path.join(root,'outside');fs.writeFileSync(outside,'original');
  // Windows may require Developer Mode for symlinks; exclusive overwrite
  // still verified with a plain preexisting output when symlink unavailable.
  try{fs.symlinkSync(outside,path.join(blocked,'browser-failure.json'),'file');}catch{fs.writeFileSync(path.join(blocked,'browser-failure.json'),'keep');}
  createFailureArtifacts('browser',blocked).report({scenario:'unsafe'},e);assert.equal(fs.readFileSync(outside,'utf8'),'original');assert(['original','keep'].includes(fs.readFileSync(path.join(blocked,'browser-failure.json'),'utf8')));
  console.log('Failure-only diagnostics: no success artifacts, one synthetic screenshot, strict redacted schema, bounded/exclusive files and no overwrite of outside target.');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
})().catch(err=>{console.error(err);process.exitCode=1;});
