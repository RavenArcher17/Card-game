// Play mats: 24 x 14 inches, with see-through slots and headers over the art.
//   node print/mat.mjs OUT ART_FOLDER name:family[,name:family...] [dots per inch] [plain]
// ART_FOLDER/name.png is the art. Writes OUT/name-slots.png. "plain" makes white paper to test the layout on.
import { createRequire } from 'node:module'; import { readFileSync, mkdirSync } from 'node:fs'; import { resolve } from 'node:path';
import { EMBLEM } from '../app/js/ui.js';
const [out, art, list, dpi = 48, plain] = process.argv.slice(2), { chromium } = createRequire('/opt/')('playwright');
const INK = { lamp: '#ffc46b', sleep: '#c3d2ff', clock: '#ffb59f', moth: '#c5e6b8', any: '#ffe08a' }, W = 24, H = 14, M = 1;
// rows, from the far edge to the player: cards that turn sideways get 3.5 inch squares, the rest are 2.5 x 3.5
const rows = [.95, 5.2, 9.45], slots = [], heads = [];
const head = (t, x, y) => heads.push([t, x, y - .2]), slot = (x, y, w, turn) => slots.push([x, y, w, turn]);
for (let i = 0; i < 6; i++) slot(M + i * 3.7, rows[0], 3.5, true); head('Folk', W / 2, rows[0]);
slot(M, rows[1], 3.5, true); head('Dreamer', M + 1.75, rows[1]);
for (let i = 0; i < 4; i++) slot(5.35 + i * 2.75, rows[1], 2.5); head('Keepsakes', 5.35 + 5.375, rows[1]);
slot(17.35, rows[1], 2.5); head('Deck', 18.6, rows[1]); slot(20.5, rows[1], 2.5); head('Discards', 21.75, rows[1]);
slot(M, rows[2], 22); head('Time', W / 2, rows[2]);
const overlay = f => { const c = plain ? '#333' : INK[f]; return slots.map(([x, y, w, turn]) => `<rect x="${x}" y="${y}" width="${w}" height="3.5" rx=".18" fill="${plain ? 'none' : '#0b0812'}" fill-opacity=".3"/><rect x="${x}" y="${y}" width="${w}" height="3.5" rx=".18" fill="none" stroke="#0b0812" stroke-opacity=".55" stroke-width=".085"/><rect x="${x}" y="${y}" width="${w}" height="3.5" rx=".18" fill="none" stroke="${c}" stroke-width=".035"/>${turn ? `<rect x="${x + .5}" y="${y}" width="2.5" height="3.5" rx=".14" fill="none" stroke="${c}" stroke-opacity=".55" stroke-width=".02" stroke-dasharray=".1 .1"/>` : ''}${w < 4 ? `<g transform="translate(${x + w / 2 - .45} ${y + 1.3}) scale(.0375)" fill="${c}" opacity=".3">${EMBLEM[f]}</g>` : ''}`).join('')
  + heads.map(([t, x, y]) => { const w = .5 + t.length * .165; return `<path d="M${x - w / 2} ${y - .24}h${w}l.16 .24-.16 .24h${-w}l-.16-.24z" fill="${plain ? '#fff' : '#17102a'}" fill-opacity=".92" stroke="${c}" stroke-width=".03"/><text x="${x}" y="${y + .105}" text-anchor="middle" font-size=".31" fill="${c}">${t}</text>`; }).join(''); };
mkdirSync(out, { recursive: true }); const b = await chromium.launch(), p = await b.newPage({ viewport: { width: Math.round(W * dpi), height: Math.round(H * dpi) } });
for (const it of list.split(',')) { const [n, f] = it.split(':');
  await p.setContent(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caprasimo&display=swap"><style>body{margin:0;background:#fff}svg{display:block;width:100vw;height:100vh}text{font-family:Caprasimo,Georgia,serif}</style><svg viewBox="0 0 ${W} ${H}">${plain ? '' : `<image href="data:image/png;base64,${readFileSync(resolve(art, n + '.png')).toString('base64')}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`}${overlay(f)}</svg>`, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: resolve(out, n + (plain ? '-plain.png' : '-slots.png')) }); console.log(n); }
await b.close();
