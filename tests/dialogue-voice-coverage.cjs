'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const docs=path.resolve(__dirname,'../docs');global.window=global;
require(path.join(docs,'dialogue-intent.js'));require(path.join(docs,'npc-voice-clips.js'));
const manifest=new Map(JSON.parse(fs.readFileSync(path.join(docs,'voices/manifest.json'),'utf8')).files.map(x=>[x.path,x]));
// Retain the full original clip-coverage contract. New authored dialogue uses
// the game's existing Polish synthesis / on-screen captions rather than
// downloading recordings, substituting a different line or imitating a speaker.
const old=SchoolDialogueIntent.recordedReplies(),all=new Set(SchoolDialogueIntent.allReplies());
assert.equal(old.length,131,'expected every original recorded line, not a reduced fixture');
assert(old.every(t=>all.has(t)));assert(all.size>old.length);
let n=0;
for(const text of old)for(const voice of ['gosia','darkman','mc_speech']){
 const clip=SchoolNPCClips.lookup(text,{clipVoice:voice,clipRate:1});assert(clip&&clip.src.startsWith('voices/'+voice+'/'),text);
 const b=fs.readFileSync(path.join(docs,clip.src)),meta=manifest.get(clip.src);assert(meta&&meta.size===b.length);assert.equal(meta.sha256,crypto.createHash('sha256').update(b).digest('hex'));assert(b.length>1000&&b[0]===255||b.subarray(0,3).toString()==='ID3');n++;
}
console.log('PASS',n,'canonical generic reply/voice pairs with exact local MP3 assets');
