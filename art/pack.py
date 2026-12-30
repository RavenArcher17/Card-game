"""Used by pack.sh. Run from the project folder."""
import glob, json, os, subprocess, sys
from PIL import Image

src = {os.path.basename(f)[:-4]: f for w in sys.argv[1:] for f in glob.glob(w + '/png/*.png') if not f.endswith('.tmp.png')}
cards = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import { ALL, MOTH } from './app/js/cards.js'; console.log(JSON.stringify([...ALL, { ...MOTH, folk: true }].map(c => [c.id, !!c.folk])))"], capture_output=True, text=True, check=True).stdout)
rest = [i for i, folk in cards if not folk]
sheets = {i: [i, i + '-night'] for i, folk in cards if folk} | {'--'.join(rest[k:k + 2]): rest[k:k + 2] for k in range(0, len(rest), 2)}
Y = json.load(open('art/focus.json'))  # how far down each picture its face is, out of 672, where it isn't near 290
# Pictures packed before files were shared stay as they are, unless their card is in one of the folders given.
P, size = json.loads(open('app/js/painted.js').read().split('PAINTED = ')[1].rstrip().rstrip(';')), 0
for name, two in sheets.items():
    have, o = [n for n in two if n in src], f'app/pics/{name}.webp'
    if not have: continue
    if not os.path.exists(o) or os.path.getmtime(o) < max(os.path.getmtime(src[n]) for n in have):
        s = Image.new('RGB', (688, 1344))
        for k, n in enumerate(two):
            if n in src: s.paste(Image.open(src[n]).convert('RGB').resize((688, 672)), (0, 672 * k))
        s.save(o, quality=80, method=6)
    size += os.path.getsize(o)
    if name == two[0] and len(two) > 1: P[name] = [name, 0] + [Y.get(n, 290) for n in have]
    else: P |= {n: [name, two.index(n), Y.get(n, 290)] for n in have}
with open('app/js/painted.js', 'w') as f:
    f.write('// Made by art/pack.sh. Cards with a painted picture: the file in app/pics, its place in it (0 top, 1 bottom), and how far down the face is.\n// Folk have their night picture underneath. Older pictures are one to a file in app/art, and only have the place of the face.\nexport const PAINTED = ' + json.dumps(P) + ';\n')
print(len(P), 'of', len(cards), 'cards;', 'packed', size // 1024, 'KB now')
