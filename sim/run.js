// Usage: node run.js [games] [json-config]   e.g. node run.js 400 '{"lullCost":3}'
// Games are split across CPU cores; every game has its own seed, so results don't depend on core count.
const { Worker, isMainThread, workerData, parentPort } = require('worker_threads');
const E = require('./engine'), P = require('./players'), { decks, families, neutral } = require('./cards');
const names = Object.keys(decks), pc = x => (100 * x).toFixed(1) + '%';

// PACK=1: each player instead plays two random 12-card packs, straight out of the wrapper.
const pool = Object.values(families).flat().filter((c, i, a) => a.findIndex(x => x.name === c.name) === i).concat(neutral);
const packs = r => [0, 1].flatMap(() => E.shuffle(pool.slice(), r).slice(0, 12));
const pairs = names.flatMap(a => names.filter(b => b !== a).map(b => [a, b]));
function play(cfg, d0, d1, a, b, seed) {
  const r = E.rng(seed), pk = process.env.PACK === '1', q = E.rng(seed ^ 0x5bd1e995), s = E.newGame(pk ? packs(q) : decks[d0], pk ? packs(q) : decks[d1], r, cfg), A = [a(r), b(r)];
  const st = { acts: {}, maxRun: 0, opts: 0 }; let g = 0, run = 0, prev = -1;
  while (!s.over && g++ < 400) { const i = s.cur, x = A[i](s); st.opts += E.actions(s).length; st.acts[x.k] = (st.acts[x.k] || 0) + 1;
    run = i === prev ? run + 1 : 1; prev = i; st.maxRun = Math.max(st.maxRun, run); E.apply(s, x); }
  return { w: s.winner, turns: s.turns, hist: s.hist, ...st, d0, d1 };
}
function job(j, cfg) {
  if (j.kind === 'mirror') return play(cfg, ...pairs[j.k % 12], P.planner, P.planner, 9000 + j.k);
  const sw = j.k & 1, a = P[j.a], b = P[j.b], g = play(cfg, names[(j.k >> 1) % 4], names[(j.k >> 3) % 4], sw ? b : a, sw ? a : b, 1000 + (j.k >> 1));
  return { score: g.w < 0 ? .5 : g.w === (sw ? 1 : 0) ? 1 : 0 };
}
if (!isMainThread) {
  parentPort.on('message', m => m === null ? process.exit(0) : parentPort.postMessage({ n: m.n, r: job(m.j, workerData) }));
} else {
  const N = +(process.argv[2] || 400), cfg = JSON.parse(process.argv[3] || '{}'), S = process.env.SKILL === '0' ? 0 : Math.min(N, 200), jobs = [];
  for (let k = 0; k < N; k++) jobs.push({ kind: 'mirror', k });
  for (let k = 0; k < S; k++) { jobs.push({ kind: 's1', a: 'greedy', b: 'random', k }); jobs.push({ kind: 's2', a: 'planner', b: 'greedy', k }); }
  const res = Array(jobs.length); let nx = 0, done = 0; const t0 = Date.now();
  for (let c = 0; c < Math.min(+process.env.CORES || require('os').cpus().length, jobs.length); c++) {
    const w = new Worker(__filename, { workerData: cfg }); const feed = () => w.postMessage(nx < jobs.length ? { n: nx, j: jobs[nx++] } : null);
    w.on('message', m => { res[m.n] = m.r; if (++done === jobs.length) report(); feed(); }); feed();
  }
  function report() {
    const pick = k => res.filter((_, i) => jobs[i].kind === k), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
    const g = pick('mirror'), dec = g.filter(x => x.w >= 0), L = h => Math.sign(h.pts[1] - h.pts[0]);
    const lead = b => { const q = dec.filter(x => L(x.hist[b])); return pc(mean(q.map(x => +(x.w === (L(x.hist[b]) > 0 ? 1 : 0))))); };
    const acts = {}; g.forEach(x => { for (const k in x.acts) acts[k] = (acts[k] || 0) + x.acts[k]; }); const ta = Object.values(acts).reduce((a, b) => a + b);
    const ci = p => ' ±' + (196 * Math.sqrt(p * (1 - p) / dec.length)).toFixed(1), fp = mean(dec.map(x => +(x.w === 0)));
    console.log('config', JSON.stringify(cfg), `${N} games`, ((Date.now() - t0) / 1000).toFixed(0) + 's');
    if (S) console.log('greedy beats random', pc(mean(pick('s1').map(x => x.score))), '| planner beats greedy', pc(mean(pick('s2').map(x => x.score))));
    console.log('first player wins', pc(fp) + ci(fp), '| draws', pc(1 - dec.length / N), '| turns/game', mean(g.map(x => x.turns)).toFixed(1), '| choices/turn', mean(g.map(x => x.opts / x.turns)).toFixed(1), '| longest run', mean(g.map(x => x.maxRun)).toFixed(1));
    console.log('leader after bell 1 wins', lead(0), '| after bell 2', lead(1), '| places split', pc(mean(g.flatMap(x => x.hist.map(h => +(h.won[0] !== h.won[1]))))));
    console.log('actions', Object.entries(acts).map(([k, v]) => k + ' ' + pc(v / ta)).join(', '));
    if (process.env.PACK !== '1') for (const a of names) { const vs = b => { const q = dec.filter(x => (x.d0 === a && x.d1 === b) || (x.d1 === a && x.d0 === b)); return [q.filter(x => (x.w ? x.d1 : x.d0) === a).length, q.length]; };
      const o = names.filter(b => b !== a).map(b => [b, vs(b)]), w = o.reduce((s, x) => s + x[1][0], 0), m = o.reduce((s, x) => s + x[1][1], 0);
      console.log(' ', a.padEnd(13), pc(w / m).padStart(6), '|', o.map(([b, v]) => b.slice(0, 6) + ' ' + pc(v[0] / v[1])).join('  ')); }
  }
}
