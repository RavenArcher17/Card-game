// Balance report. node sim/run.js [games] [rule changes as json]. Games are split across CPU cores; seeds make results repeatable.
// N=2|3|4 players (default 2). AI=greedy|planner. MODE=starters | mix (random one-family decks, rates every card) | pack. SKILL=1 adds the skill check.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import * as E from '../app/js/engine.js';
import * as AI from '../app/js/ai.js';
import { CARD, CARDS, DREAMERS, STARTERS, openPack } from '../app/js/cards.js';
const n = +(process.env.N || 2), MODE = process.env.MODE || 'starters', ai = process.env.AI || 'planner', P = { ...AI, easy: AI.LEVELS.easy.make }, fams = Object.keys(STARTERS), pc = x => (100 * x).toFixed(0) + '%';
const deck = (f, r) => { const pick = a => a[(r() * a.length) | 0];
  if (MODE === 'pack') return { dreamer: pick(DREAMERS), cards: [...openPack(r), ...openPack(r)].map(x => CARD[x.id]) };
  if (MODE === 'mix') { const a = CARDS.filter(c => c.fam === f), b = CARDS.filter(c => c.fam === 'any'); return { dreamer: pick(DREAMERS.filter(d => d.fam === f)), cards: [...E.shuffle([...a, ...a], r).slice(0, 18), ...E.shuffle([...b, ...b], r).slice(0, 6)] }; }
  return { dreamer: CARD[STARTERS[f].dreamer], cards: STARTERS[f].cards.map(x => CARD[x]) }; };
function play({ k, who }, cfg) {
  const r = E.rng(k * 7919 + 13), f = [...Array(n)].map((_, i) => fams[(k + (n === 2 ? i * (1 + ((k >> 2) % 3)) : i)) % 4]), s = E.newGame(f.map(x => deck(x, r)), r, { ...cfg, first: 0 }), A = f.map((_, i) => P[who ? who[(i + k) % n === 0 ? 0 : 1] : ai](r));
  const sizes = [], blocked = []; const acts = {}, used = f.map(() => new Set()), lead = []; let mark = 0, gap = 0, lastTurn = f.map(() => 0), g = 0;
  while (!s.over && g++ < 900) { const i = s.cur, a = A[i](s); acts[a.k] = (acts[a.k] || 0) + 1; if (a.k === 'raid') sizes.push(a.ids.length); if (a.k === 'block') blocked.push(Object.keys(a.b).length / s.raid.ids.length); if (a.k === 'play') used[i].add(s.p[i].hand[a.i].id); used[i].add(s.p[i].dr.id);
    gap = Math.max(gap, g - lastTurn[i]); lastTurn[i] = g; E.apply(s, a); const d = Math.floor(E.now(s) / 12); if (d > mark) { mark = d; const L = s.p.map(q => q.L), m = Math.max(...L); lead.push(L.filter(x => x === m).length > 1 ? -1 : L.indexOf(m)); } }
  return { sizes, blocked, w: s.winner, f, turns: s.turns, day: E.now(s) / 12, dawn: s.p.every(q => q.t >= E.END(s)), acts, used, lead, gap, hero: who ? s.winner >= 0 && (s.winner + k) % n === 0 : 0 };
}
if (!isMainThread) parentPort.on('message', m => m === null ? process.exit(0) : parentPort.postMessage({ n: m.n, r: play(m.j, workerData) }));
else {
  const N = +(process.argv[2] || 200), cfg = JSON.parse(process.argv[3] || '{}'), jobs = [...Array(N)].map((_, k) => ({ k }));
  if (process.env.SKILL) for (let k = 0; k < 120; k++) { jobs.push({ k, who: ['greedy', 'random'], s: 0 }, { k, who: ['planner', 'greedy'], s: 1 }, { k, who: ['greedy', 'easy'], s: 2 }); }
  const res = Array(jobs.length); let nx = 0, done = 0; const t0 = Date.now();
  for (let c = 0; c < Math.min(+process.env.CORES || os.cpus().length, jobs.length); c++) { const w = new Worker(fileURLToPath(import.meta.url), { workerData: cfg }), feed = () => w.postMessage(nx < jobs.length ? { n: nx, j: jobs[nx++] } : null); w.on('error', e => { console.error(e); process.exit(1); }); w.on('message', m => { res[m.n] = m.r; if (++done === jobs.length) report(); feed(); }); feed(); }
  function report() {
    const g = res.slice(0, N), dec = g.filter(x => x.w >= 0), mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), ld = d => { const q = dec.filter(x => x.lead[d] >= 0 && x.lead.length > d); return q.length ? `${pc(mean(q.map(x => +(x.lead[d] === x.w))))} of ${q.length}` : '-'; };
    console.log(`${n} players, ${MODE}, ${ai}, ${JSON.stringify(cfg)}: ${N} games in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    if (process.env.SKILL) console.log(`skill (fair share ${pc(1 / n)}): normal vs random ${pc(mean(res.filter((_, i) => jobs[i].s === 0).map(x => +x.hero)))}, hard vs normal ${pc(mean(res.filter((_, i) => jobs[i].s === 1).map(x => +x.hero)))}, normal vs easy ${pc(mean(res.filter((_, i) => jobs[i].s === 2).map(x => +x.hero)))}`);
    console.log(`seats ${[...Array(n)].map((_, i) => pc(mean(dec.map(x => +(x.w === i))))).join(' ')} | ties ${pc(1 - dec.length / N)} | turns each ${(mean(g.map(x => x.turns)) / n).toFixed(1)} | days ${mean(g.map(x => x.day)).toFixed(1)} | reached dawn ${pc(mean(g.map(x => +x.dawn)))} | longest wait ${mean(g.map(x => x.gap)).toFixed(1)} turns`);
    console.log(`leader wins: after day 1 ${ld(0)}, day 2 ${ld(1)}, day 3 ${ld(2)}`); const a = {}; g.forEach(x => { for (const k in x.acts) a[k] = (a[k] || 0) + x.acts[k]; }); const ta = Object.values(a).reduce((x, y) => x + y);
    console.log('actions ' + Object.entries(a).sort((x, y) => y[1] - x[1]).map(([k, v]) => k + ' ' + pc(v / ta)).join(', '));
    const q = g.map(x => x.day).sort((x, y) => x - y), at = p => q[Math.floor(p * (N - 1))].toFixed(1); console.log(`ends on night: earliest tenth ${at(.1)}, middle ${at(.5)} | raids each ${(mean(g.map(x => x.sizes.length)) / n).toFixed(1)}, raiders ${mean(g.flatMap(x => x.sizes)).toFixed(1)}, blocked ${pc(mean(g.flatMap(x => x.blocked)))}`);
    if (MODE !== 'pack') console.log('families ' + fams.map(f => { const q = dec.flatMap(x => x.f.map((y, i) => y === f ? +(x.w === i) : -1).filter(v => v >= 0)); return `${f} ${pc(mean(q))}`; }).join(', '));
    if (MODE === 'mix') { const c = {}; for (const x of dec) x.used.forEach((u, i) => { for (const id of u) { const e = c[id] ||= [0, 0]; e[0] += x.w === i; e[1]++; } }); const base = {}; fams.forEach(f => base[f] = mean(dec.flatMap(x => x.f.map((y, i) => y === f ? +(x.w === i) : -1).filter(v => v >= 0)))); base.any = 1 / n;
      const l = Object.entries(c).filter(([, [, m]]) => m > 25).map(([id, [w, m]]) => [id, w / m - base[CARD[id].fam], m]).sort((x, y) => y[1] - x[1]), t = x => `${x[0]} ${x[1] > 0 ? '+' : ''}${(100 * x[1]).toFixed(0)}`; console.log('best  ' + l.slice(0, 14).map(t).join(', ')); console.log('worst ' + l.slice(-14).map(t).join(', ')); }
  }
}
