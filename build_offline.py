from pathlib import Path
import re, argparse
parser=argparse.ArgumentParser()
parser.add_argument("--version",default="v19")
args=parser.parse_args()
if not re.fullmatch(r"v[0-9]+(?:[.-][0-9]+)?",args.version): parser.error("Use a version like v2 or v3.")
root=Path(__file__).parent
d=root/'docs'
html=(d/'index.html').read_text(encoding='utf-8')
html=html.replace('<link rel="stylesheet" href="style.css">','<style>\n'+(d/'style.css').read_text(encoding='utf-8')+'\n</style>')
html=html.replace('<link rel="stylesheet" href="break-game.css">','<style>\n'+(d/'break-game.css').read_text(encoding='utf-8')+'\n</style>')
html=html.replace('<link rel="stylesheet" href="football-break.css">','<style>\n'+(d/'football-break.css').read_text(encoding='utf-8')+'\n</style>')
html=re.sub(r'<script defer src="([^"]+)"></script>', '', html)
scripts='\n'.join('<script>\n'+(d/name).read_text(encoding='utf-8').replace('</script','<\\/script')+'\n</script>' for name in ['director.js','faculty.js','world.js','character-profiles.js','face-material.js','character-head.js','character-body.js','renderer.js','character-gallery.js','player.js','lessons.js','classroom.js','classroom-clock.js','teacher-help.js','sim.js','audio.js','pe-physics.js','activities.js','multiplayer.js','multiplayer-relay.js','frame-policy.js','break-game.js','room-filter.js','football-break.js','main.js'])
html=html.replace('</body>',scripts+'\n</body>')
out=root/f'Jutrzenka-Dzien-w-Jutrzence-3D-{args.version}.html';out.write_text(html,encoding='utf-8')
print(out, out.stat().st_size)
