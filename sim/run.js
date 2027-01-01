// Balance report. node sim/run.js [games] [rule changes as json]. Games are split across CPU cores; seeds make results repeatable.
// N=2|3|4 players (default 2). AI=greedy|planner. MODE=starters | mix (random one-family decks, rates every card) | pack. SKILL=1 adds the skill check.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import * as E from '../app/js/engine.js';
import * as AI from '../app/js/ai.js';
import { CARD, CARDS, DREAMERS, STARTERS, SECONDS, DECK_SIZE, HOURS, DUEL_HOURS, openPack } from '../app/js/cards.js';
// SIZE=50 HRS=20 tries other deck sizes and Time card counts; HRS=16,24 gives half the seats each, to compare them.
// TWEAK='{"card":{"torch-bear":{"h":2}},"swap":{"clock":{"egg-timer":"hush-now"}}}' tries out changes to cards and starter decks without editing them.
{ const t = JSON.parse(process.env.TWEAK || '{}'); for (const k in t.card) Object.assign(CARD[k], t.card[k]); for (const f in t.swap) { const d = f.endsWith('2') ? SECONDS[f.slice(0, -1)] : STARTERS[f]; d.cards = d.cards.map(x => t.swap[f][x] || x); } for (const f in t.lead) (f.endsWith('2') ? SECONDS[f.slice(0, -1)] : STARTERS[f]).dreamer = t.lead[f]; }
const DECKS = process.env.DECKS || 'both'; // which ready decks to play with: first, second or both
const n = +(process.env.N || 2), MODE = process.env.MODE || 'starters', ai = process.env.AI || 'greedy', P = { ...AI, easy: AI.LEVELS.easy.make, normal: AI.LEVELS.normal.make }, fams = Object.keys(STARTERS), pc = x => (100 * x).toFixed(0) + '%';
const SIZE = +(process.env.SIZE || DECK_SIZE), HRS = (process.env.HRS || HOURS + '').split(',').map(Number);
const fit = (d, r, h) => { const n = SIZE - h, a = [...d.cards, ...E.shuffle(CARDS.filter(c => c.fam === 'any' && c.r === 'c' && !d.cards.includes(c)), r)]; return { dreamer: d.dreamer, cards: n < d.cards.length ? E.shuffle(d.cards.slice(), r).slice(0, n) : a.slice(0, n), hours: h }; }; // more or fewer hours: neutral cards make up the difference
const deck = (f, r, h) => { const pick = a => a[(r() * a.length) | 0];
  if (MODE === 'pack') return { dreamer: pick(DREAMERS), cards: [...openPack(r), ...openPack(r)].map(x => CARD[x.id]), hours: DUEL_HOURS };
  if (MODE === 'mix') { const a = CARDS.filter(c => c.fam === f), b = CARDS.filter(c => c.fam === 'any'); return { dreamer: pick(DREAMERS.filter(d => d.fam === f)), cards: [...E.shuffle([...a, ...a.filter(c => c.r !== 't')], r).slice(0, Math.round((SIZE - h) * .75)), ...E.shuffle([...b, ...b], r).slice(0, SIZE - h - Math.round((SIZE - h) * .75))], hours: h }; }
  const two = DECKS === 'both' ? r() < .5 : DECKS === 'second', d = (two ? SECONDS : STARTERS)[f]; return { ...fit({ dreamer: CARD[d.dreamer], cards: d.cards.map(x => CARD[x]) }, r, h), v: two ? f + '2' : f }; };
// Every way of seating different families round the table, used equally often, so neither a seat nor a neighbour favours anyone.
const SEATS = (function all(a) { return a.length === n ? [a] : [0, 1, 2, 3].filter(x => !a.includes(x)).flatMap(x => all([...a, x])); })([]);
function play({ k, who }, cfg) {
  const H = i => HRS[(i + (k / SEATS.length | 0)) % HRS.length], r = E.rng(k * 7919 + 13), f = SEATS[k % SEATS.length].map(i => fams[i]), D = f.map((x, i) => deck(x, r, H(i))), s = E.newGame(D, r, { ...cfg, first: 0 }), A = f.map((_, i) => P[who ? who[(i + k) % n === 0 ? 0 : 1] : ai](r));
  const acts = {}, used = f.map(() => new Set()), lead = {}, own = f.map(() => 0), out = []; if (MODE === 'mix') s.p.forEach((q, i) => { for (const c of [...q.deck.slice(0, q.dn), ...q.hand, q.dr]) used[i].add(c.id); }); let crowd = 0, packed = 0, g = 0, big = 0, dmg = 0, stuck = 0;
  while (!s.over && g++ < 4000) { const i = s.cur, a = A[i](s), q = s.p[i], c = a.k === 'play' ? q.hand[a.i] : null, t = s.chain ? c ? 'answer' : 'no answer' : c?.type === 'moment' && s.raid ? 'surprise' : a.k; acts[t] = (acts[t] || 0) + 1; if (a.to && new Set(Object.values(a.to)).size > 1) acts.split = (acts.split || 0) + 1; if (a.k === 'end') { own[i]++; crowd = Math.max(crowd, q.team.filter(f => f.c.token).length); packed += E.folk(q) >= s.c.team && q.hand.some(c => c.folk && c.h <= q.h); if (q.h >= 3 && own[i] > 3) stuck++; }
    const L0 = s.p.map(q => q.L), al = s.p.map(q => q.out); E.apply(s, a); if (a.k === 'end' && s.drop) acts.drops = (acts.drops || 0) + 1; s.p.forEach((q, j) => { const d = L0[j] - q.L; if (d > 0) { dmg += d; big = Math.max(big, d); } if (q.out && !al[j]) out.push([j, s.round]); });
    for (const m of [3, 5, 7]) if (s.round > m && !(m in lead)) { const L = s.p.map(q => q.L), x = Math.max(...L); lead[m] = L.filter(y => y === x).length > 1 ? -1 : L.indexOf(x); } }
  return { crowd, packed, hrs: f.map((_, i) => H(i)), dry: s.p.some(q => !q.dn), w: s.winner, f, v: D.map((d, i) => d.v || f[i]), rounds: s.round, turns: own.reduce((a, b) => a + b, 0) / n, acts, used, lead, big, dmg, stuck: stuck / Math.max(1, own.reduce((a, b) => a + b, 0)), first: out[0]?.[1] || 0, hung: !s.over, hero: who ? s.winner >= 0 && (s.winner + k) % n === 0 : 0 };
}
if (!isMainThread) parentPort.on('message', m => m === null ? process.exit(0) : parentPort.postMessage({ n: m.n, r: play(m.j, workerData) }));
else {
  const N = +(process.argv[2] || 200), cfg = JSON.parse(process.argv[3] || '{}'), jobs = [...Array(N)].map((_, k) => ({ k }));
  if (process.env.SKILL) for (let k = 0; k < +(process.env.SKILLN || 60); k++) { jobs.push({ k, who: ['greedy', 'random'], s: 0 }, { k, who: ['planner', 'greedy'], s: 1 }, { k, who: ['greedy', 'easy'], s: 2 }); }
  const res = Array(jobs.length); let nx = 0, done = 0; const t0 = Date.now();
  for (let c = 0; c < Math.min(+process.env.CORES || os.cpus().length, jobs.length); c++) { const w = new Worker(fileURLToPath(import.meta.url), { workerData: cfg }), feed = () => w.postMessage(nx < jobs.length ? { n: nx, j: jobs[nx++] } : null); w.on('error', e => { console.error(e); process.exit(1); }); w.on('message', m => { res[m.n] = m.r; if (++done === jobs.length) report(); feed(); }); feed(); }
  function report() {
    const g = res.slice(0, N), dec = g.filter(x => x.w >= 0), mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), ld = d => { const q = dec.filter(x => x.lead[d] >= 0); return q.length ? `${pc(mean(q.map(x => +(x.lead[d] === x.w))))} of ${q.length}` : '-'; }, q = g.map(x => x.rounds).sort((x, y) => x - y), at = p => q[Math.floor(p * (N - 1))];
    console.log(`${n} players, ${MODE}, ${ai}, ${JSON.stringify(cfg)}: ${N} games in ${((Date.now() - t0) / 1000).toFixed(0)}s${g.some(x => x.hung) ? ' HUNG ' + g.filter(x => x.hung).length : ''}`);
    if (process.env.SKILL) console.log(`skill (fair share ${pc(1 / n)}): normal vs random ${pc(mean(res.filter((_, i) => jobs[i].s === 0).map(x => +x.hero)))}, hard vs normal ${pc(mean(res.filter((_, i) => jobs[i].s === 1).map(x => +x.hero)))}, normal vs easy ${pc(mean(res.filter((_, i) => jobs[i].s === 2).map(x => +x.hero)))}`);
    console.log(`seats ${[...Array(n)].map((_, i) => pc(mean(dec.map(x => +(x.w === i))))).join(' ')} | rounds ${at(.1)} / ${at(.5)} / ${at(.9)} | first player out in round ${mean(g.map(x => x.first)).toFixed(1)} | biggest hit ${mean(g.map(x => x.big)).toFixed(1)} | turns with 3+ hours unused ${pc(mean(g.map(x => x.stuck)))}`);
    console.log(`leader wins: after round 3 ${ld(3)}, 5 ${ld(5)}, 7 ${ld(7)}`); const a = {}; g.forEach(x => { for (const k in x.acts) a[k] = (a[k] || 0) + x.acts[k]; });
    console.log('each player each turn: ' + Object.entries(a).filter(([k]) => !['end', 'keep', 'drops', 'early', 'skip'].includes(k)).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${(v / a.end).toFixed(2)}`).join(', '));
    const cr = g.map(x => x.crowd).sort((x, y) => x - y); console.log(`most Little Moths on one side: half of games ${cr[N >> 1]}, one in ten ${cr[Math.floor(N * .9)]}, ever ${cr[N - 1]} | turns ending with a Folk that didn't fit ${pc(g.reduce((t, x) => t + x.packed, 0) / a.end)}`);
    console.log(`games where a deck ran out ${pc(mean(g.map(x => +x.dry)))}, turns ending with a discard ${pc(g.reduce((t, x) => t + (x.acts.drops || 0), 0) / a.end)}` + (HRS.length > 1 ? ' | wins by Time cards: ' + HRS.map(h => `${h}: ${pc(mean(dec.flatMap(x => x.hrs.map((y, i) => y === h ? +(x.w === i) : -1).filter(v => v >= 0))))}`).join(', ') : ''));
    if (MODE !== 'pack') console.log('families ' + fams.map(f => { const q = dec.flatMap(x => x.f.map((y, i) => y === f ? +(x.w === i) : -1).filter(v => v >= 0)); return `${f} ${pc(mean(q))}`; }).join(', '));
    if (MODE === 'starters' && DECKS === 'both') console.log('decks ' + fams.flatMap(f => [f, f + '2']).map(f => { const q = dec.flatMap(x => x.v.map((y, i) => y === f ? +(x.w === i) : -1).filter(v => v >= 0)); return `${f} ${pc(mean(q))}`; }).join(', '));
    if (MODE === 'mix') { const c = {}; for (const x of dec) x.used.forEach((u, i) => { for (const id of u) { const e = c[id] ||= [0, 0]; e[0] += x.w === i; e[1]++; } }); const base = {}; fams.forEach(f => base[f] = mean(dec.flatMap(x => x.f.map((y, i) => y === f ? +(x.w === i) : -1).filter(v => v >= 0)))); base.any = 1 / n;
      const l = Object.entries(c).filter(([, [, m]]) => m > 25).map(([id, [w, m]]) => [id, w / m - base[CARD[id].fam], m]).sort((x, y) => y[1] - x[1]), t = x => `${x[0]} ${x[1] > 0 ? '+' : ''}${(100 * x[1]).toFixed(0)}`; console.log('best  ' + l.slice(0, 16).map(t).join(', ')); console.log('worst ' + l.slice(-16).map(t).join(', ')); }
  }
}
