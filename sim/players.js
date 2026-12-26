const E = require('./engine');
// Heuristic value of a position for player i.
function value(s, i) {
  if (s.over) return s.winner === i ? 100 : s.winner < 0 ? 0 : -100;
  const me = s.p[i], op = s.p[1 - i], v = s.c.value, nx = s.bell + 1 < s.c.bells ? v[s.bell + 1] : 0;
  let r = me.pts - op.pts;
  const left = Math.max(0, s.c.hours - me.t) - Math.max(0, s.c.hours - op.t);
  for (const pl of [0, 1]) {
    r += v[s.bell] * Math.tanh((E.total(me, pl) - E.total(op, pl) + left * 0.7) / 5);
    if (nx) { let d = 0; for (const f of me.b[pl]) if (!f.z) d += f.c.d; for (const f of op.b[pl]) if (!f.z) d -= f.c.d; r += nx * 0.6 * Math.tanh(d / 8); }
  }
  if (nx) r += 0.12 * (me.hand.length - op.hand.length) - 0.15 * (Math.max(0, me.t - s.c.hours) - Math.max(0, op.t - s.c.hours));
  return r;
}
const random = r => s => { const a = E.actions(s); return a[(r() * a.length) | 0]; };
const greedy = (r, noise = 0.05) => s => { const i = s.cur; let b = null, bv = -1e9;
  for (const a of E.actions(s)) { const t = E.clone(s); E.apply(t, a); const v = value(t, i) + r() * noise; if (v > bv) { bv = v; b = a; } } return b; };
// Thinks ahead: shortlist by heuristic, then plays out the game many times with hidden cards reshuffled.
const planner = (r, K = 5, N = 14) => { const pol = greedy(r, 0.5); return s => { const i = s.cur;
  const c = E.actions(s).map(a => { const t = E.clone(s); E.apply(t, a); return { a, v: value(t, i), w: 0 }; }).sort((x, y) => y.v - x.v).slice(0, K);
  if (c.length === 1) return c[0].a;
  for (let n = 0; n < N; n++) { const base = E.clone(s), o = base.p[1 - i], pool = E.shuffle([...o.hand, ...o.deck.slice(0, o.dn)], r), m = base.p[i]; o.hand = pool.splice(0, o.hand.length); o.deck = pool; m.deck = E.shuffle(m.deck.slice(0, m.dn), r);
    for (const x of c) { const t = E.clone(base); E.apply(t, x.a); while (!t.over) E.apply(t, pol(t)); x.w += t.winner === i ? 1 : t.winner < 0 ? 0.5 : 0; } }
  c.sort((x, y) => y.w - x.w || y.v - x.v); return c[0].a; }; };
module.exports = { random, greedy, planner, value };
