// Rules engine for the prototype. Deliberately tiny: the rules must stay simple on paper.
const DEFAULT = { hours: 12, bells: 3, value: [1, 2, 3], hand: 5, draw: 3, lullCost: 2, restCost: 1, tieOther: true, secondBonus: 0, slots: 4, late: 1 };

function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function newGame(d0, d1, r, cfg = {}) {
  const c = { ...DEFAULT, ...cfg };
  const s = { c, bell: 0, last: 1, over: false, winner: -1, hist: [], turns: 0,
    p: [d0, d1].map(d => ({ t: 0, deck: shuffle(d.slice(), r), dn: d.length, hand: [], pts: 0, b: [[], []] })) };
  for (const i of [0, 1]) draw(s, i, c.hand);
  s.p[0].t = c.secondBonus; // first player starts this many hours in
  s.last = 1; s.first = 0; if (c.secondBonus) s.last = 1;
  s.cur = 0;
  return s;
}
// Decks are never changed after shuffling (dn = cards left), so clones can share them.
const cf = f => ({ c: f.c, z: f.z, x: f.x });
const cp = q => ({ t: q.t, deck: q.deck, dn: q.dn, hand: q.hand.slice(), pts: q.pts, b: [q.b[0].map(cf), q.b[1].map(cf)] });
function clone(s) {
  return { c: s.c, bell: s.bell, last: s.last, over: s.over, winner: s.winner, hist: s.hist.slice(), turns: s.turns, p: [cp(s.p[0]), cp(s.p[1])], first: s.first, cur: s.cur };
}
function draw(s, i, n) { const q = s.p[i]; while (n-- > 0 && q.dn && q.hand.length < 9) q.hand.push(q.deck[--q.dn]); }
function glow(q, pl, f) { let g = (f.z ? f.c.d : f.c.w) + f.x; for (const o of q.b[pl]) if (o !== f && !o.z && o.c.fx.aura) g += o.c.fx.aura; return g; }
function total(q, pl) { let t = 0; for (const f of q.b[pl]) t += glow(q, pl, f); return t; }

function turnFolk(s, i, pl, f) { // Waking -> Dreaming -> gone
  if (!f.z) { f.z = true; f.x = 0; if (f.c.fx.turn) effect(s, i, pl, f.c.fx.turn, f); }
  else { const b = s.p[i].b[pl]; b.splice(b.indexOf(f), 1); }
}
function effect(s, i, pl, e, self) { // targets are auto-chosen: best legal target
  const me = s.p[i], op = s.p[1 - i];
  if (e.draw) draw(s, i, e.draw);
  if (e.back) me.t = Math.max(0, me.t - e.back);
  if (e.push) op.t += e.push;
  if (e.lull) { let best = null, bv = 0; const pls = self ? [pl] : [0, 1];
    for (const k of pls) for (const f of op.b[k]) { const g = glow(op, k, f); if (g <= e.lull) { const v = f.z ? g : g + (f.c.w - f.c.d) * 0.5; if (v > bv) { bv = v; best = [k, f]; } } }
    if (best) turnFolk(s, 1 - i, best[0], best[1]); }
  if (e.doze) { let best = null, bv = 0; for (const k of [0, 1]) for (const f of me.b[k]) if (!f.z && f !== self) { const v = f.c.d - f.c.w + (f.c.fx.turn ? 1 : 0); if (v > bv) { bv = v; best = [k, f]; } } if (best) turnFolk(s, i, best[0], best[1]); }
  if (e.wake) { let best = null, bv = 0; for (const k of [0, 1]) for (const f of me.b[k]) if (f.z) { const v = f.c.w - f.c.d; if (v > bv) { bv = v; best = f; } } if (best) best.z = false; }
  if (e.boost) for (const f of me.b[pl]) f.x += e.boost;
}

function actions(s) {
  const i = s.cur, q = s.p[i], o = s.p[1 - i], out = [], seen = new Set();
  q.hand.forEach((c, k) => { if (seen.has(c.name)) return; seen.add(c.name);
    if (c.folk || c.fx.boost) { for (const pl of [0, 1]) if (!c.folk || q.b[pl].length < s.c.slots) out.push({ k: 'play', i: k, pl }); }
    else out.push({ k: 'play', i: k, pl: 0 }); });
  for (const pl of [0, 1]) { // only the strongest waking Folk matters as the one doing the lulling
    let m = -1; for (const f of q.b[pl]) if (!f.z) m = Math.max(m, glow(q, pl, f));
    if (m >= 0) o.b[pl].forEach((f, k) => { if (glow(o, pl, f) <= m) out.push({ k: 'lull', pl, i: k }); });
  }
  if (q.dn && q.hand.length < 9) out.push({ k: 'rest' });
  out.push({ k: 'done' });
  return out;
}
function apply(s, a) {
  const i = s.cur, q = s.p[i]; s.turns++;
  if (a.k === 'play') { const c = q.hand.splice(a.i, 1)[0]; q.t += c.h;
    if (c.folk) { const f = { c, z: false, x: 0 }; q.b[a.pl].push(f); if (c.fx.arrive) effect(s, i, a.pl, c.fx.arrive, f); }
    else effect(s, i, a.pl, c.fx, null); }
  else if (a.k === 'lull') { q.t += s.c.lullCost; turnFolk(s, 1 - i, a.pl, s.p[1 - i].b[a.pl][a.i]); }
  else if (a.k === 'rest') { q.t += s.c.restCost; draw(s, i, 1); }
  else q.t = Math.max(q.t, s.c.hours);
  s.last = i; next(s);
}
function next(s) {
  const [a, b] = s.p, H = s.c.hours;
  if (a.t >= H && b.t >= H) return bell(s);
  s.cur = a.t < b.t ? 0 : b.t < a.t ? 1 : (s.c.tieOther ? 1 - s.last : s.last);
}
function bell(s) {
  const v = s.c.value[s.bell], won = [];
  for (const pl of [0, 1]) { const x = total(s.p[0], pl), y = total(s.p[1], pl); const w = x > y ? 0 : y > x ? 1 : -1; won.push(w); if (w >= 0) { s.p[w].pts += v; s.p[w].t += s.c.late; } }
  s.hist.push({ won, pts: [s.p[0].pts, s.p[1].pts] });
  s.bell++;
  if (s.bell >= s.c.bells) { s.over = true;
    const [x, y] = [s.p[0].pts, s.p[1].pts]; s.winner = x > y ? 0 : y > x ? 1 : -1;
    if (s.winner < 0) { const g = i => total(s.p[i], 0) + total(s.p[i], 1); s.winner = g(0) > g(1) ? 0 : g(1) > g(0) ? 1 : -1; }
    return; }
  for (const i of [0, 1]) s.p[i].t -= s.c.hours;
  for (const i of [0, 1]) for (const pl of [0, 1]) for (const f of s.p[i].b[pl].slice()) turnFolk(s, i, pl, f);
  for (const i of [0, 1]) draw(s, i, s.c.draw);
  next(s);
}
module.exports = { newGame, clone, actions, apply, total, glow, shuffle, rng, DEFAULT };
