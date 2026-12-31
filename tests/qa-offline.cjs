// Build reproducibility, entry-order fidelity, portability, and fail-closed fixtures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jutr-build-'));
const py = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const run = (script, ...args) => spawnSync(py, [script, ...args], {encoding:'utf8'});
try {
  const frozen = path.join(tmp, 'frozen'); fs.mkdirSync(frozen);
  const out = path.join(tmp, 'bundle.html'), script = path.join(frozen, 'build_offline.py');
  fs.copyFileSync(path.join(root, 'build_offline.py'), script);
  fs.cpSync(path.join(root, 'dist'), path.join(frozen, 'dist'), {recursive:true});
  const build = s => run(s, '--output', out);
  const a=build(script); assert.equal(a.status,0,a.stderr); const first=fs.readFileSync(out);
  const b=build(script); assert.equal(b.status,0,b.stderr); assert.equal(b.stdout,a.stdout); assert.deepEqual(fs.readFileSync(out),first);
  assert.match(a.stdout,/sha256 [0-9a-f]{64}/);
  const entry=fs.readFileSync(path.join(root,'dist','index.html'),'utf8');
  assert.match(entry,/<a\b[^>]*id="designer-link"[^>]*href="projektant\.html"/);
  assert.doesNotMatch(first.toString('utf8'), /<a\b[^>]*href="projektant\.html"/);
  assert.match(first.toString('utf8'), /Projektant fikcyjnej sali jest dostępny jako osobny plik HTML\./);
  assert(fs.existsSync(path.join(root,'dist','projektant.html')));
  assert.match(entry, /<html\b[^>]*data-multiplayer="public"/);
  assert.match(entry, /<a\b[^>]*id="mp-public-url"[^>]*href="https:\/\/obelix95x-del\.github\.io\/dzien-w-jutrzence-public\/"/);
  assert.match(first.toString('utf8'), /<html\b[^>]*data-multiplayer="private"/);
  assert.doesNotMatch(first.toString('utf8'), /<a\b[^>]*id="mp-public-url"/);
  assert.match(first.toString('utf8'), /Wspólny spacer jest dostępny wyłącznie w publicznej wersji gry\./);
  const dist=path.join(tmp,'dist');fs.mkdirSync(dist);const fixture=path.join(tmp,'build_offline.py');fs.copyFileSync(script,fixture);
  fs.writeFileSync(path.join(dist,'a.js'), 'window.one = true;');fs.writeFileSync(path.join(dist,'b.js'), 'window.two = "</ScRiPt>";');
  fs.writeFileSync(path.join(dist,'ui.css'), ':root { color: green }');
  const page=tags=>fs.writeFileSync(path.join(dist,'index.html'), `<!doctype html>\n<head>\n${tags}\n</head>\n<body><p>Zażółć</p></body>`);
  const tag=name=>`<script src='${name}' defer></script>`;
  page(`<link href='ui.css' rel='stylesheet'>${tag('b.js')}${tag('a.js')}`);const ok=build(fixture);assert.equal(ok.status,0,ok.stderr);
  const expected=fs.readFileSync(out,'utf8');assert(expected.includes(':root { color: green }'));assert(expected.indexOf('window.two')<expected.indexOf('window.one'));assert(expected.indexOf('window.two')>expected.indexOf('<p>Zażółć</p>'));assert(expected.includes('<\\/ScRiPt>'));
  for(const invalid of [tag('missing.js'),tag('https://example.invalid/a.js'),tag('../a.js'),tag('a.js')+tag('a.js'),"<script async src='a.js'></script>",tag('a.js')+"<img src='lost.png'>",tag('a.js')+"<a href='projektant.html'>not authorized designer link</a>",tag('a.js')+"<a id='designer-link' href='https://example.invalid'>bad link</a>"]){
    page(invalid);assert.notEqual(build(fixture).status,0);assert.equal(fs.readFileSync(out,'utf8'),expected,'Failed build replaced previous artifact');
  }
  const publicLink='<a id="mp-public-url" class="secondary" href="https://obelix95x-del.github.io/dzien-w-jutrzence-public/" target="_blank" rel="noopener noreferrer">Open</a>';
  const mpPage=(mode,link)=>fs.writeFileSync(path.join(dist,'index.html'), `<!doctype html><html lang="pl" ${mode}><head>${tag('a.js')}</head><body>${link}</body></html>`);
  mpPage('data-multiplayer="public" data-release="33"',publicLink);
  const mpBuilt=build(fixture);assert.equal(mpBuilt.status,0,mpBuilt.stderr);
  const mpBytes=fs.readFileSync(out,'utf8');assert.match(mpBytes,/data-multiplayer="private"/);assert.doesNotMatch(mpBytes,/<a\b[^>]*mp-public-url/);
  for(const [mode,link] of [['',publicLink],['data-multiplayer="public"',''],['data-multiplayer="private"',publicLink],['data-multiplayer="public"',publicLink.replace('github.io','example.invalid')],['data-multiplayer="public"',publicLink.replace('noopener noreferrer','noreferrer')],['data-multiplayer="public" src="https://example.invalid/a"',publicLink],['data-multiplayer="public"',publicLink+publicLink]]){
    mpPage(mode,link);assert.notEqual(build(fixture).status,0);assert.equal(fs.readFileSync(out,'utf8'),mpBytes);
  }
  assert.notEqual(run(fixture,'--output',path.join(dist,'index.html')).status,0);
  assert.notEqual(run(fixture,'--version','../bad','--output',out).status,0);
  console.log('Offline: reproducible build, entry order, UTF-8, atomic output, standalone portability and invalid-asset cases passed.');
} finally {fs.rmSync(tmp,{recursive:true,force:true});}
