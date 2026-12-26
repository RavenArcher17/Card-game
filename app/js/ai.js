import * as E from './engine.js';
// How good a position looks for player i, in rough lanterns.
function value(s, i) {
  if (s.over) return s.winner === i ? 100 : s.winner < 0 ? 0 : -100;
  const me = s.p[i], op = s.p[1 - i], v = s.c.value, nx = s.bell + 1 < s.c.bells ? v[s.bell + 1] : 0, H = s.c.hours;
  let r = me.pts - op.pts;
  const left = Math.max(0, H - me.t) - Math.max(0, H - op.t);
  for (const pl of [0, 1]) {
    r += v[s.bell] * Math.tanh((E.total(s, i, pl) - E.total(s, 1 - i, pl) + left * 0.7) / 5);
    if (nx) { let d = 0; const w = f => f.z ? 0 : f.c.d + 2 * ((f.c.fx.dim || 0) + (f.c.fx.dAura || 0)); for (const f of me.b[pl]) d += w(f); for (const f of op.b[pl]) d -= w(f); r += nx * 0.6 * Math.tanh(d / 8); }
  }
  if (nx) r += 0.12 * (me.hand.length - op.hand.length) - 0.15 * (Math.max(0, me.t - H) - Math.max(0, op.t - H));
  return r;
}
export const random = r => s => { const a = E.actions(s); return a[(r() * a.length) | 0]; };
export const greedy = (r, noise = 0.05) => s => { const i = s.cur; let b = null, bv = -1e9;
  for (const a of E.actions(s)) { const t = E.clone(s); E.apply(t, a); const v = value(t, i) + r() * noise; if (v > bv) { bv = v; b = a; } } return b; };
// Thinks ahead: shortlists moves, then plays the game out many times. It never peeks: hidden cards are reshuffled each time.
export const planner = (r, K = 5, N = 14) => { const pol = greedy(r, 0.5); return s => { const i = s.cur;
  const c = E.actions(s).map(a => { const t = E.clone(s); E.apply(t, a); return { a, v: value(t, i), w: 0 }; }).sort((x, y) => y.v - x.v).slice(0, K);
  if (c.length === 1) return c[0].a;
  for (let n = 0; n < N; n++) { const base = E.clone(s), o = base.p[1 - i], m = base.p[i], pool = E.shuffle([...o.hand, ...o.deck.slice(0, o.dn)], r); o.hand = pool.splice(0, o.hand.length); o.deck = pool; m.deck = E.shuffle(m.deck.slice(0, m.dn), r);
    for (const x of c) { const t = E.clone(base); E.apply(t, x.a); while (!t.over) E.apply(t, pol(t)); x.w += t.winner === i ? 1 : t.winner < 0 ? 0.5 : 0; } }
  c.sort((x, y) => y.w - x.w || y.v - x.v); return c[0].a; }; };
export const LEVELS = {
  easy: { name: 'Dozy', blurb: 'Half asleep. Good for learning.', coins: 40, make: r => greedy(r, 5) },
  normal: { name: 'Restless', blurb: 'Plays a solid game.', coins: 60, make: r => greedy(r, 0.05) },
  hard: { name: 'Wide Awake', blurb: 'Thinks ahead.', coins: 90, make: r => planner(r, 5, 24) },
};
