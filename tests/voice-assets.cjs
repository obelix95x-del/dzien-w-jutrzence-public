/* Coverage and exact bytes: every authored ambient line in each of 3 voices. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]||path.resolve(__dirname,'..')),dist=fs.existsSync(path.join(root,'docs','index.html'))?path.join(root,'docs'):path.join(root,'docs');
global.window=global;for(const f of ['faculty','world','lessons','teacher-help','dialogue-content','npc-voice-clips'])require(path.join(dist,f+'.js'));
const manifest=JSON.parse(fs.readFileSync(path.join(dist,'voices','manifest.json'),'utf8')),files=new Map(manifest.files.map(x=>[x.path,x]));
assert.equal(manifest.version,35);assert.equal(manifest.lines,SchoolNPCClips.count);
for(const [file,row] of files){assert.match(file,/^voices\/(?:[a-z_-]+\/(?:[a-f0-9]{20}\.mp3)|[A-Za-z0-9_-]+\.(?:txt))$/);const p=path.join(dist,file),b=fs.readFileSync(p);assert.equal(b.length,row.size);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),row.sha256);if(file.endsWith('.mp3')){assert(b.length>1000);assert(b.subarray(0,3).toString()==='ID3'||b[0]===255);}}
const roles=['gosia','darkman','mc_speech'];
const texts=[...new Set(SchoolDialogueContent.entries.flatMap(e=>e.turns.map(t=>t.text)))];
for(const text of texts)for(const voice of roles){let clip=SchoolNPCClips.lookup(text,{clipVoice:voice,clipRate:1});assert(clip,'Missing: '+text+' '+voice);assert(clip.src.startsWith('voices/'+voice+'/'),text+' '+voice);assert(files.has(clip.src));}
for(const i of SchoolWorld.interactables){for(const x of i.dialogue||[]){for(const text of [x.line,...(x.choices||[]).map(c=>typeof c==='string'?'Miłego dnia!':c.reply)])if(text){const c=SchoolNPCClips.lookup(text,{clipVoice:'gosia',clipRate:1});assert(c,i.id+' '+text);}}}
for(const subject of SchoolLessons.subjects)for(const row of SchoolTeacherHelp.get(subject.id))for(const voice of roles){let clip=SchoolNPCClips.lookup(row.answer,{clipVoice:voice,clipRate:1});assert(clip&&clip.src.startsWith('voices/'+voice+'/'),subject.id+' answer '+voice);assert(files.has(clip.src));}
assert(manifest.lines>=450);
const variants=[...files.keys()].filter(f=>f.endsWith('.mp3')).length;
console.log('PASS:',texts.length,'unique ambient lines each in three base voices;',manifest.lines,'total texts,',variants,'exact MP3 assets;',Math.round(manifest.files.reduce((a,b)=>a+b.size,0)/1024/1024*10)/10,'MiB.');
