/* Minimal failure-only diagnostics from isolated synthetic browser contexts.
 * No environment dump, URLs, credentials, storage state, traces, video or
 * browser profile. Error details remain in the CI log, not the artifact. */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const MAX_PNG=8*1024*1024,MAX_JSON=64*1024;
const PNG=Buffer.from([137,80,78,71,13,10,26,10]);
const prefixes=new Set(['browser','a11y']);
const label=value=>typeof value==='string'&&/^[a-zA-Z0-9._ -]{1,100}$/.test(value)?value:null;
const integer=value=>Number.isSafeInteger(value)&&value>=0?value:null;
const digest=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)?value:null;
const viewport=value=>value&&Number.isInteger(value.width)&&Number.isInteger(value.height)&&value.width>0&&value.height>0&&value.width<=4096&&value.height<=4096?{width:value.width,height:value.height}:null;
function errorClass(error){
 // Deliberately do not serialize message, stack, actual/expected values or
 // any request URL: even an unexpected test failure stays within the schema.
 if(error?.name==='TimeoutError')return 'timeout';
 if(error?.code==='ERR_ASSERTION'||error?.name==='AssertionError')return 'assertion';
 if(error?.name==='TypeError')return 'type-error';
 return 'other';
}
function readBundleHash(file){return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');}
function createFailureArtifacts(prefix,dir=process.env.QA_FAILURE_ARTIFACTS){
 if(!prefixes.has(prefix))throw Error('Unknown QA diagnostic prefix');
 let savedReport=false,savedScreenshot=false,firstSnapshot=null;
 function location(name){
  if(!dir)return null;
  const base=path.resolve(dir);
  fs.mkdirSync(base,{recursive:true});
  const stat=fs.lstatSync(base);
  if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('Unsafe QA diagnostic directory');
  return path.join(base,`${prefix}-failure.${name}`);
 }
 function writeNew(name,bytes,max){
  const target=location(name);if(!target)return false;
  if(!Buffer.isBuffer(bytes)||bytes.length===0||bytes.length>max)throw Error('Unexpected diagnostic file size');
  // Exclusive file creation refuses pre-existing files/symlinks.
  fs.writeFileSync(target,bytes,{flag:'wx',mode:0o600});return true;
 }
 async function screenshot(page,meta={}){
  if(!dir||savedScreenshot||!page||page.isClosed?.())return;
  try{
   const bytes=await page.screenshot({timeout:12000});
   if(!Buffer.isBuffer(bytes)||!bytes.subarray(0,PNG.length).equals(PNG))throw Error('Unexpected diagnostic image type');
   savedScreenshot=writeNew('png',bytes,MAX_PNG);
   if(savedScreenshot)firstSnapshot={scenario:label(meta.scenario),state:label(meta.state),viewport:viewport(page.viewportSize?.())};
  }catch{console.warn('Optional QA failure screenshot unavailable.');}
 }
 function report(meta={},error){
  if(!dir||savedReport)return;
  try{
   const counts=meta.counts||{},rules=Array.isArray(meta.rules)?meta.rules.slice(0,100).map(row=>({id:label(row?.id),impact:label(row?.impact),nodes:integer(row?.nodes),state:label(row?.state)})).filter(row=>row.id):[];
   const result={schema:1,kind:prefix,scenario:label(meta.scenario),state:label(meta.state),browser:label(meta.browser),backend:label(meta.backend),bundleSha256:digest(meta.bundleSha256),viewport:viewport(meta.viewport),errorClass:errorClass(error),counts:{external:integer(counts.external),errors:integer(counts.errors),states:integer(counts.states)},rules,screenshot:firstSnapshot};
   savedReport=writeNew('json',Buffer.from(JSON.stringify(result,null,2)),MAX_JSON);
  }catch{console.warn('Optional QA failure report unavailable.');}
 }
 async function capture(page,meta,error){
  // Take one bounded screenshot of the failing synthetic page; if that
  // cannot be captured, preserve the structured report and original failure.
  await screenshot(page,meta);report({...meta,viewport:meta.viewport||page?.viewportSize?.()},error);
 }
 return Object.freeze({enabled:!!dir,screenshot,report,capture});
}
module.exports={createFailureArtifacts,readBundleHash};
