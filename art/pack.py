"""Used by pack.sh. Run from the project folder."""
import glob, json, os, subprocess, sys
from PIL import Image, ImageStat

src = {os.path.basename(f)[:-4]: f for w in sys.argv[1:] for f in glob.glob(w + '/png/*.png') if not f.endswith('.tmp.png')}
cards = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import { ALL, MOTH } from './app/js/cards.js'; console.log(JSON.stringify([...ALL, { ...MOTH, folk: true }].map(c => [c.id, !!c.folk])))"], capture_output=True, text=True, check=True).stdout)
rest = [i for i, folk in cards if not folk]
sheets = {i: [i, i + '-night'] for i, folk in cards if folk} | {'--'.join(rest[k:k + 2]): rest[k:k + 2] for k in range(0, len(rest), 2)}
Y = json.load(open('art/focus.json'))  # how far down each picture its face is, out of 672, where it isn't near 290
def trimmed(f): # some pictures come with a nearly black strip along the bottom: cut it off, and the same share of the sides
    im = Image.open(f).convert('RGB'); g, (w, h) = im.convert('L'), im.size
    row = lambda y: list(g.crop((0, y, w, y + 1)).tobytes())
    drop = {y: sorted(a - b for a, b in zip(row(y - 1), row(y)))[w // 2] for y in range(h * 5 // 6, h - 6)}
    y = max(drop, key=drop.get)
    if drop[y] < 10 or ImageStat.Stat(g.crop((0, y, w, h))).mean[0] > 15: return im
    y -= 2; x = (w - w * y // h) // 2
    print('trimmed', os.path.basename(f)); return im.crop((x, 0, w - x, y))
# Cards packed before stay as they are, unless they are in one of the folders given.
P, size = json.loads(open('app/js/painted.js').read().split('PAINTED = ')[1].rstrip().rstrip(';')), 0
for name, two in sheets.items():
    have, o = [n for n in two if n in src], f'app/pics/{name}.webp'
    if not have or name == two[0] and name not in have: continue # a Folk waits for its day picture
    if not os.path.exists(o) or os.path.getmtime(o) < max(os.path.getmtime(src[n]) for n in have):
        s = Image.new('RGB', (688, 1344))
        for k, n in enumerate(two):
            if n in src: s.paste(trimmed(src[n]).resize((688, 672)), (0, 672 * k))
        s.save(o, quality=80, method=6)
    size += os.path.getsize(o)
    if name == two[0] and len(two) > 1: P[name] = [name, 0] + [Y.get(n, 290) for n in have]
    else: P |= {n: [name, two.index(n), Y.get(n, 290)] for n in have}
with open('app/js/painted.js', 'w') as f:
    f.write('// Made by art/pack.sh. Cards with a painted picture: the file in app/pics, its place in it (0 top, 1 bottom), and how far down the face is.\n// Folk have their night picture underneath.\nexport const PAINTED = ' + json.dumps(P) + ';\n')
print(len(P), 'of', len(cards), 'cards;', 'packed', size // 1024, 'KB now')
