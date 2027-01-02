import * as E from './engine.js';
const KEEP = { bright: 3, nightBright: 1.6, smallBright: 2, swift: 1.5, shelter: 2, onLight: 2, onFlip: 2, dreamy: 2, onGone: 0, echo: .5, guardBright: 1.4, mothBright: 1, timeBright: 4, thorns: 1.6 }, OFTEN = { onGone: 1.4, onMoment: 1.2, onTime: 1.6, onRaid: 1.3 };
// Roughly how well player i is doing, measured in cards.
function side(s, i) {
  const q = s.p[i]; if (q.out) return -40; let v = E.lifeWorth(q.L), hold = 0;
  for (const f of q.team) { v += E.worth(s, i, f); if (s.hold !== null) v += (f.c.w - f.c.d) * .15; }
  for (const k of q.keep) { for (const x in k.a) v += OFTEN[x] ? E.effectWorth(k.a[x]) * OFTEN[x] : KEEP[x] || 0; if (k.a.turn) v += E.effectWorth(k.a.turn) * 2; const e = k.a.nightfall || k.a.daybreak; if (e) v += E.effectWorth(e); }
  for (const c of q.al) v += E.effectWorth(c.a) * (q.keep.some(k => k.a.echo) ? 1.7 : .85) + (c.a.hushSmall ? 1 : 0);
  let tm = 0; v -= Math.max(0, q.hand.length - E.limit(s, i)) * .9; for (const c of q.hand) if (c.type === 'time') tm++; else { v += 1.25; if (c.now && c.h <= q.h) hold += .6; }
  const T = q.time.length; v += Math.min(tm, 2) * .6 + Math.min(tm, 5) * .1 + hold; for (let k = 1; k <= T; k++) v += k <= 4 ? 1.9 : k <= 7 ? 1.2 : .3;
  return v;
}
// What the others could do to player i before their next turn, counting who is left to block.
function danger(s, i) {
  const q = s.p[i], B = E.blockers(s, i).map(f => [E.glow(s, i, f), f]).sort((a, b) => b[0] - a[0]); let t = 0;
  s.p.forEach((o, j) => { if (j === i || o.out) return; const R = o.team.map(f => [E.glow(s, j, f) , f]).sort((a, b) => b[0] - a[0]), used = new Set(); let d = 0; for (const [g, f] of R) { const b = B.find(x => !used.has(x) && E.canBlock(x[1], f) && x[0] * 2 >= g); if (b) used.add(b); else d += g; } t = Math.max(t, d); });
  return t;
}
function value(s, i) {
  if (s.over) return s.winner === i ? 200 : -200; if (s.p[i].out) return -200;
  let m = -1e9, t = 0, n = 0; s.p.forEach((q, j) => { if (j !== i) { const v = side(s, j); if (!q.out) m = Math.max(m, v); t += v; n++; } });
  const d = danger(s, i), L = s.p[i].L;
  return side(s, i) - .5 * m - .5 * t / n - (E.lifeWorth(L) - E.lifeWorth(L - d)) * .4;
}
const COUNTS = c => c.type === 'time';
/** Keep this first hand? A good one has a few hours in it and something cheap to do with them. */
export function opening(s) {
  const h = s.p[s.cur].hand, n = h.length, t = h.filter(COUNTS).length, soon = h.filter(c => !COUNTS(c) && c.h <= 3).length;
  return { k: n > 4 && (t < 1 || t > n - 2 || !soon) ? 'swap' : 'keep' };
}
/** An hour ahead for the whole game is always worth a card. A plain one first: the others do more later. */
const ahead = s => { const o = E.early(s), h = s.p[s.cur].hand; return { k: 'early', i: o.find(i => !Object.keys(h[i].a).length) ?? o[0] }; };
/** What to let go of: hours it no longer needs, then whatever is hardest to use. */
function discard(s, r, noise) {
  const q = s.p[s.cur], T = q.time.length, tm = q.hand.filter(COUNTS).length, v = q.hand.map((c, i) => ({ i, v: (COUNTS(c) ? (tm > 2 || T > 7 ? 0 : 3) : 2 - Math.max(0, c.h - T - 1) * .5 + (c.folk ? .3 : 0) + c.h * .1 - q.hand.filter(x => x.id === c.id).length * .1) + r() * Math.min(noise, 2) }));
  return { k: 'drop', i: v.sort((a, b) => a.v - b.v)[0].i };
}
export const random = r => s => { const a = E.actions(s); if (r() < .5) { const b = a.filter(x => x.k !== 'end'); if (b.length) return b[(r() * b.length) | 0]; } return a[(r() * a.length) | 0]; };
const quiet = t => { while ((t.raid || t.chain) && !t.over) E.apply(t, !t.chain && t.raid.step === 'block' ? { k: 'block', b: E.autoBlock(t) } : { k: 'pass' }); return t; }; // expects sensible blocks and no Surprises
const after = (s, a) => { const t = E.clone(s); E.apply(t, a); return quiet(t); };
/** Sending some raiders somewhere else, or keeping them home, for as long as it makes things better. best: { a, v }, the best raid on one player. */
function spread(s, best, score) {
  const i = s.cur, q = s.p[i], foes = s.p.map((_, j) => j).filter(j => E.open(s, j)); if (foes.length < 2) return best;
  let to = { ...best.a.to || Object.fromEntries(best.a.ids.map(id => [id, best.a.j])) }, v = best.v, moved = false; const F = E.raiders(s).map(f => [E.glow(s, i, f), f.id]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 8).map(x => x[1]);
  for (let pass = 0, better = true; better && pass < 2; pass++) { better = false; for (const id of F) for (const j of [...foes, null]) { if (to[id] === (j ?? undefined)) continue; const x = { ...to }; if (j === null) delete x[id]; else x[id] = j; if (!Object.keys(x).length) continue; const w = score({ k: 'raid', to: x }); if (w > v + .01) { to = x; v = w; better = moved = true; } } }
  return moved ? { a: { k: 'raid', to }, v } : best;
}
/** kind: how much this player minds piling on to somebody who has already been raided since their last turn.
    Best next step by looking at the table after each one. Ending the turn is judged by the table as it is now. */
function rank(s, r, noise, few, kind = 0) {
  if (s.ahead) return [{ a: ahead(s), v: 0 }];
  if (s.deal || s.drop) return [{ a: s.deal ? opening(s) : discard(s, r, noise), v: 0 }];
  const i = s.cur, now = s.raid ? null : value(s, i); let A = E.actions(s);
  if (few) { const n = {}; A = A.filter(a => !a.tg || (n[a.i ?? 'p'] = (n[a.i ?? 'p'] || 0) + 1) <= 3); }
  const q = s.p[i], again = q.raided && !E.raidsLeft(q) ? q.team.reduce((t, f) => t + (f.r ? 0 : E.glow(s, i, f)), 0) * .3 : 0; // what a second raid could be worth
  const mean = a => { const J = a.to ? [...new Set(Object.values(a.to))] : [a.j]; return Math.max(...J.map(j => s.p[j].hit)); };
  const score = a => { if (a.k === 'end') return now; const t = after(s, a); if (a.k === 'power' && q.dr.a.nap && !s.raid && !s.chain && a.tg.i !== i && E.raidsLeft(q) && !t.over) return Math.max(value(t, i), ...E.actions(t).filter(x => x.k === 'raid').map(x => value(after(t, x), i))) - .3; /* worth it for the raid that comes next */ return value(t, i) - (a.k === 'set' ? .5 : 0) - (a.k === 'raid' && !t.over ? kind * mean(a) : 0) + (a.k === 'play' && q.hand[a.i].a.more ? again : 0); };
  const L = A.map(a => ({ a, v: score(a) + r() * noise })).sort((x, y) => y.v - x.v), raid = L.find(x => x.a.k === 'raid');
  if (raid && !few && noise < 1 && (L[0] === raid || L[0].a.k === 'end')) { const b = spread(s, raid, score); if (b !== raid) { L.push(b); L.sort((x, y) => y.v - x.v); } }
  return L;
}
export const greedy = (r, noise = .05, few = false, kind = 0) => s => rank(s, r, noise, few, kind)[0].a;
// Thinks ahead: shortlists steps, then plays on from each. It never peeks: hidden cards are reshuffled every time.
export const planner = (r, K = 4, N = 5) => { const pol = greedy(r, .3, true); return s => {
  const i = s.cur, c = rank(s, r, 0).slice(0, K).map(x => ({ ...x, w: 0 })); if (c.length === 1 || c[0].v > 100) return c[0].a; if (c[0].v - c[1].v > 6) return c[0].a;
  for (let n = 0; n < N; n++) { const base = E.clone(s); base.seed = (r() * 2 ** 31) | 0;
    base.p.forEach((q, j) => { const d = q.deck.slice(0, q.dn); if (j === i) q.deck = E.shuffle(d, r); else { const pool = E.shuffle([...q.hand, ...d], r); q.hand = pool.splice(0, q.hand.length); q.deck = pool; } });
    for (const x of c) { const t = E.clone(base), stop = t.turns + s.p.length; E.apply(t, x.a); let k = 40; while (!t.over && t.turns < stop && k--) E.apply(t, pol(t)); x.w += Math.max(-60, Math.min(60, value(t, i))); } }
  c.sort((x, y) => y.w - x.w || y.v - x.v); return c[0].a; }; };
export const LEVELS = {
  easy: { name: 'Dozy', blurb: 'Half asleep. Good for learning.', coins: 40, make: r => greedy(r, 7, false, 12) },
  normal: { name: 'Restless', blurb: 'Plays a solid game.', coins: 60, make: r => greedy(r, .05, false, 5) },
  hard: { name: 'Wide Awake', blurb: 'Thinks ahead.', coins: 90, make: r => planner(r) },
};
