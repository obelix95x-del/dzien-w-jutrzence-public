from pathlib import Path
import re, argparse, json, base64, hashlib
parser=argparse.ArgumentParser()
parser.add_argument("--version",default="v19")
parser.add_argument("--thin",action="store_true",help="Use only installed local Polish TTS; omit embedded voice recordings.")
args=parser.parse_args()
if not re.fullmatch(r"v[0-9]+(?:[.-][0-9]+)?",args.version): parser.error("Use a version like v2 or v3.")
root=Path(__file__).parent
d=root/'docs'
html=(d/'index.html').read_text(encoding='utf-8')
html=re.sub(r'<link rel="stylesheet" href="style\.css(?:\?[^"]*)?">',lambda _: '<style>\n'+(d/'style.css').read_text(encoding='utf-8')+'\n</style>',html)
html=html.replace('<link rel="stylesheet" href="break-game.css">','<style>\n'+(d/'break-game.css').read_text(encoding='utf-8')+'\n</style>')
html=html.replace('<link rel="stylesheet" href="football-break.css">','<style>\n'+(d/'football-break.css').read_text(encoding='utf-8')+'\n</style>')
html=re.sub(r'<link rel="stylesheet" href="newyear-party\.css(?:\?[^"]*)?">',lambda _: '<style>\n'+(d/'newyear-party.css').read_text(encoding='utf-8')+'\n</style>',html)
html=re.sub(r'<link rel="stylesheet" href="motion-lab\.css(?:\?[^"]*)?">',lambda _: '<style>\n'+(d/'motion-lab.css').read_text(encoding='utf-8')+'\n</style>',html)
html=re.sub(r'<link rel="stylesheet" href="object-lab\.css(?:\?[^"]*)?">',lambda _: '<style>\n'+(d/'object-lab.css').read_text(encoding='utf-8')+'\n</style>',html)
html=re.sub(r'<link rel="stylesheet" href="voice-dialogue\.css(?:\?[^"]*)?">',lambda _: '<style>\n'+(d/'voice-dialogue.css').read_text(encoding='utf-8')+'\n</style>',html)
scripts_order=re.findall(r'<script defer src="([^"]+)"></script>',html)
html=re.sub(r'<script defer src="([^"]+)"></script>', '', html)
clip_data={}
if not args.thin and (d/'voices/manifest.json').exists():
 manifest=json.loads((d/'voices/manifest.json').read_text(encoding='utf-8'))
 for entry in manifest['files']:
  rel=entry['path']
  if not re.fullmatch(r'voices/(?:gosia|darkman|mc_speech)/[0-9a-f]{20}\.mp3',rel): continue
  clip=(d/rel).read_bytes()
  if len(clip)!=entry['size'] or hashlib.sha256(clip).hexdigest()!=entry['sha256']:raise ValueError("Invalid voice asset: "+rel)
  clip_data[rel[len("voices/"):]]=base64.b64encode(clip).decode('ascii')
voice_embed='<script>window.SchoolNPCClipData='+json.dumps(clip_data,separators=(',',':'))+';</script>\n'
party_data={}
if not args.thin:
 for name in ['disco.mp3','pop.mp3','electro.mp3','funiculi.mp3','auld-lang-syne-2027.mp3','speech.mp3','cheer.mp3']:
  f=d/'party'/name
  if f.exists():party_data[name]='data:audio/mpeg;base64,'+base64.b64encode(f.read_bytes()).decode('ascii')
voice_embed+='<script>window.SchoolNewYearAudioData='+json.dumps(party_data,separators=(',',':'))+';</script>\n'

scripts='\n'.join('<script>\n'+(d/name.split('?',1)[0]).read_text(encoding='utf-8').replace('</script','<\\/script')+'\n</script>' for name in scripts_order)
html=html.replace('</body>',voice_embed+scripts+'\n</body>')
out=root/f'Jutrzenka-Dzien-w-Jutrzence-3D-{args.version}.html';out.write_text(html,encoding='utf-8')
print(out, out.stat().st_size)
