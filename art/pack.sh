#!/bin/sh
# Turns WORK_FOLDER/png into small files for the game, and lists them in app/js/painted.js.  sh pack.sh WORK_FOLDER
cd "$(dirname "$0")/.." && mkdir -p app/art && python3 - "$1" <<'P'
import glob, json, os, sys
from PIL import Image
for f in glob.glob(sys.argv[1] + '/png/*.png'):
    n = os.path.basename(f)[:-4]; o = f'app/art/{n}.webp'
    if n.endswith('.tmp') or os.path.exists(o) and os.path.getmtime(o) > os.path.getmtime(f): continue
    Image.open(f).convert('RGB').save(o, quality=82, method=6)
have = {os.path.basename(f)[:-5] for f in glob.glob('app/art/*.webp')} - {'table'}
Y = json.load(open('art/focus.json')) # how far down each picture its face is, out of 672, where it isn't near 290
P = {n: [Y.get(k, 290) for k in (n, n + '-night') if k in have] for n in sorted(have) if not n.endswith('-night')}
open('app/js/painted.js', 'w').write('// Made by art/pack.sh. Cards with a painted picture in app/art: how far down the face is, for the picture and the night picture.\nexport const PAINTED = ' + json.dumps(P) + ';\n')
print(len(have), 'pictures,', sum(os.path.getsize(f) for f in glob.glob('app/art/*.webp')) // 1024, 'KB')
P
