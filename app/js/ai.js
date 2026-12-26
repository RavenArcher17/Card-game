import * as E from './engine.js';
const KEEP = { bright: 1.6, midnight: 1.2, onSleep: 0.8, easy: 0.5, swift: 1.3, smallBlock: 0.9, smallBright: 1.1, toll: 0.8 };
// Roughly how well player i is doing, measured in lanterns.
function side(s, i) {
  const q = s.p[i], left = E.END(s) - q.t, late = Math.min(1, left / 18), near = q.L / s.c.goal; let v = q.L * (1 + near * 0.35), g = 0;
  for (const f of q.team) { v += E.worth(s, i, f) * (0.25 + 0.75 * late); if (E.canRaid(f)) v += 0.28 * late; if (E.isGuard(f)) g++; }
  if (g) v += 0.25; for (const k of q.keep) for (const x in k.a) v += (KEEP[x] || 0) * late;
  v += Math.min(q.hand.length, 7) * 0.17 * late + (q.pw ? 0.15 * late : 0) - q.t * 0.2;
  for (const a of s.al) if (a.i === i) v += (a.c.a.light ? 1.5 : 0.7);
  return v;
}
function value(s, i) {
  if (s.over) return s.winner === i ? 100 : s.winner < 0 ? 0 : -100;
  let m = -1e9, t = 0; s.p.forEach((_, j) => { if (j !== i) { const v = side(s, j); m = Math.max(m, v); t += v; } });
  return side(s, i) - 0.6 * m - 0.4 * t / (s.p.length - 1);
}
export const random = r => s => { const a = E.actions(s); return a[(r() * a.length) | 0]; };
const after = (s, a) => { const t = E.clone(s); E.apply(t, a); if (t.raid && !s.raid) E.apply(t, { k: 'block', b: E.autoBlock(t) }); return t; }; // expects a rival to block well
export const greedy = (r, noise = 0.05) => s => { const i = s.cur; let b = null, bv = -1e9;
  for (const a of E.actions(s)) { const v = value(after(s, a), i) + r() * noise; if (v > bv) { bv = v; b = a; } } return b; };
// Thinks ahead: shortlists moves, then plays on a while from each. It never peeks: hidden cards are reshuffled every time.
export const planner = (r, K = 5, N = 10, depth = 5) => { const pol = greedy(r, 0.3); return s => { const i = s.cur;
  const c = E.actions(s).map(a => ({ a, v: value(after(s, a), i), w: 0 })).sort((x, y) => y.v - x.v).slice(0, K);
  if (c.length === 1 || c[0].v > 50) return c[0].a;
  for (let n = 0; n < N; n++) { const base = E.clone(s); base.seed = (r() * 2 ** 31) | 0;
    base.p.forEach((q, j) => { const d = q.deck.slice(0, q.dn); if (j === i) q.deck = E.shuffle(d, r); else { const pool = E.shuffle([...q.hand, ...d], r); q.hand = pool.splice(0, q.hand.length); q.deck = pool; } });
    for (const x of c) { const t = after(base, x.a); let k = depth * s.p.length; while (!t.over && k--) E.apply(t, pol(t)); x.w += Math.max(-12, Math.min(12, value(t, i))); } }
  c.sort((x, y) => y.w - x.w); return c[0].a; }; };
export const LEVELS = {
  easy: { name: 'Dozy', blurb: 'Half asleep. Good for learning.', coins: 40, make: r => greedy(r, 6) },
  normal: { name: 'Restless', blurb: 'Plays a solid game.', coins: 60, make: r => greedy(r, 0.05) },
  hard: { name: 'Wide Awake', blurb: 'Thinks ahead.', coins: 90, make: r => planner(r) },
};
