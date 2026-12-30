'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const src=path.resolve(__dirname,'..'),root=fs.mkdtempSync(path.join(os.tmpdir(),'jutr-release-'));
const python=process.env.PYTHON||(process.platform==='win32'?'python':'python3');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function execute(command,args,ok=true){const x=spawnSync(command,args,{cwd:root,encoding:'utf8',timeout:60000});assert.equal(x.error,undefined);if(ok)assert.equal(x.status,0,x.stderr);else assert.notEqual(x.status,0);return x;}
const R=(name,ok)=>execute(python,['scripts/release-package.py','--output',name],ok);
try{
 const inputs=['dist','build_offline.py','package.json','package-lock.json','scripts/release-package.py'];if(fs.existsSync(path.join(src,'dist','navigation-baked.js')))inputs.push('scripts/bake-navigation.cjs');
 for(const name of inputs){const to=path.join(root,name);fs.mkdirSync(path.dirname(to),{recursive:true});fs.cpSync(path.join(src,name),to,{recursive:true});}
 execute('git',['init','-q']);execute('git',['config','core.autocrlf','false']);execute('git',['add','.']);execute('git',['-c','user.name=Synthetic fixture','-c','user.email=fixture@example.invalid','commit','-qm','release fixture']);
 const rev=execute('git',['rev-parse','HEAD']).stdout.trim();R('preview');R('repeat');
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'preview','manifest.json'),'utf8'));
 assert.equal(manifest.sourceCommit,rev);assert.equal(manifest.packageVersion,require(path.join(root,'package.json')).version);
 assert.equal(hash(path.join(root,'preview',manifest.preview.file)),manifest.preview.sha256);
 assert.equal(fs.statSync(path.join(root,'preview',manifest.preview.file)).size,manifest.preview.bytes);
 for(const [name,digest] of Object.entries(manifest.sources))assert.equal(hash(path.join(root,name)),digest);
 const expected=['manifest.json','SHA256SUMS',manifest.preview.file];
 if(fs.existsSync(path.join(root,'dist','projektant.html'))){assert.ok(manifest.designer);const local=path.join(root,'preview',manifest.designer.file);assert.deepEqual(fs.readFileSync(local),fs.readFileSync(path.join(root,'dist','projektant.html')));assert.equal(hash(local),manifest.designer.sha256);assert.equal(fs.statSync(local).size,manifest.designer.bytes);expected.push(manifest.designer.file);}else assert.equal(manifest.designer,undefined);
 // The checksum text is part of the public handoff; ensure every artifact
 // is listed exactly once, in deterministic order, with its actual bytes.
 const checksumFiles=[manifest.preview.file,...(manifest.designer?[manifest.designer.file]:[]),'manifest.json'];
 const checksumText=checksumFiles.map(name=>`${hash(path.join(root,'preview',name))}  ${name}\n`).join('');
 assert.equal(fs.readFileSync(path.join(root,'preview','SHA256SUMS'),'ascii'),checksumText);
 for(const name of expected)assert.deepEqual(fs.readFileSync(path.join(root,'preview',name)),fs.readFileSync(path.join(root,'repeat',name)));
 assert.deepEqual(fs.readdirSync(path.join(root,'preview')).sort(),expected.sort()); assert.ok(R('preview',false).stderr.includes('new output directory'));
 fs.appendFileSync(path.join(root,'dist','lessons.js'),'\n// dirty synthetic test');assert.ok(R('dirty',false).stderr.includes('must be clean'));assert.ok(!fs.existsSync(path.join(root,'dirty')));execute('git',['restore','dist/lessons.js']);
 fs.appendFileSync(path.join(root,'.git','info','exclude'),'\ndist/.synthetic\n');fs.writeFileSync(path.join(root,'dist','.synthetic'),'fixture');assert.ok(R('ignored',false).stderr.includes('untracked inputs'));assert.ok(!fs.existsSync(path.join(root,'ignored')));
 console.log('Release package: repeated byte-exact preview + manifest, source commit/hash validation, rejects dirty or ignored inputs and occupied destination.');
} finally {fs.rmSync(root,{recursive:true,force:true});}
