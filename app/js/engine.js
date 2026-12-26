// The rules of Lull. Used by the phone game, the AI and the balance simulator, so they can't disagree.
// Players are 0 and 1. Places are 0 (Porch) and 1 (Attic).
export const DEFAULT = { hours: 12, bells: 3, value: [1, 2, 3], hand: 5, handMax: 9, draw: 3, lullCost: 2, restCost: 1, slots: 4, late: 1 };
export const PLACES = ['Porch', 'Attic'];

export function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** d0/d1: arrays of card objects. r: random function. first: who starts. */
export function newGame(d0, d1, r, { first = 0, ...cfg } = {}) {
  const c = { ...DEFAULT, ...cfg };
  const s = { c, bell: 0, cur: first, last: 1 - first, over: false, winner: -1, hist: [], turns: 0, nid: 1, ev: null,
    p: [d0, d1].map(d => ({ t: 0, deck: shuffle(d.slice(), r), dn: d.length, hand: [], pts: 0, b: [[], []], l: [[], []] })) };
  for (const i of [0, 1]) draw(s, i, c.hand);
  return s;
}
// Decks never change after shuffling (dn = cards left), so clones can share them.
const cf = f => ({ c: f.c, z: f.z, id: f.id });
const cp = q => ({ t: q.t, deck: q.deck, dn: q.dn, hand: q.hand.slice(), pts: q.pts, b: [q.b[0].map(cf), q.b[1].map(cf)], l: [q.l[0].slice(), q.l[1].slice()] });
export function clone(s) {
  return { c: s.c, bell: s.bell, cur: s.cur, last: s.last, over: s.over, winner: s.winner, hist: s.hist.slice(), turns: s.turns, nid: s.nid, ev: null, p: [cp(s.p[0]), cp(s.p[1])] };
}
function draw(s, i, n) { const q = s.p[i]; let k = 0; while (n-- > 0 && q.dn && q.hand.length < s.c.handMax) { q.hand.push(q.deck[--q.dn]); k++; } if (k) s.ev?.push({ k: 'draw', i, n: k }); }

/** Current Glow of Folk f, belonging to player i, at place pl. */
export function glow(s, i, pl, f) {
  const mine = s.p[i].b[pl], x = f.c.fx; let g = f.z ? f.c.d : f.c.w;
  for (const o of mine) if (o !== f) { const e = o.c.fx; if (!o.z && e.aura) g += e.aura; if (o.z && e.dAura) g += e.dAura; }
  if (!f.z) { if (x.crowd) g += x.crowd * (mine.length - 1); if (x.alone && mine.length === 1) g += x.alone; }
  for (const m of s.p[i].l[pl]) g += m.fx.linger;
  for (const o of s.p[1 - i].b[pl]) if (o.z && o.c.fx.dim) g -= o.c.fx.dim;
  return g < 0 ? 0 : g;
}
export function total(s, i, pl) { let t = 0; for (const f of s.p[i].b[pl]) t += glow(s, i, pl, f); return t; }

function turnFolk(s, i, pl, f) { // waking -> dreaming -> gone
  if (!f.z) { f.z = true; s.ev?.push({ k: 'sleep', i, pl, id: f.id, c: f.c }); const e = f.c.fx.sleep;
    if (e) { if (e.draw) draw(s, i, e.draw); if (e.back) back(s, i, e.back); if (e.push) push(s, 1 - i, e.push); } }
  else { const b = s.p[i].b[pl]; b.splice(b.indexOf(f), 1); s.ev?.push({ k: 'gone', i, pl, id: f.id, c: f.c }); }
}
function push(s, i, n) { s.p[i].t += n; s.ev?.push({ k: 'time', i, n }); }
function back(s, i, n) { const q = s.p[i]; n = Math.min(n, q.t); q.t -= n; if (n) s.ev?.push({ k: 'time', i, n: -n }); }

/** What a card may choose when played at pl: null, or { k, i: whose Folk, list: [{pl, k}] }. */
export function targets(s, card, pl) {
  const i = s.cur, e = card.folk ? card.fx.arrive : card.fx; if (!e) return null;
  const pick = (k, who, ok) => { const list = []; for (const q of card.folk && k === 'lull' ? [pl] : [0, 1]) s.p[who].b[q].forEach((f, j) => { if (ok(f, q)) list.push({ pl: q, k: j }); }); return { k, i: who, list }; };
  if (e.lull) return pick('lull', 1 - i, (f, q) => glow(s, 1 - i, q, f) <= e.lull);
  if (e.doze) return pick('doze', i, f => !f.z);
  if (e.wake) return pick('wake', i, f => f.z);
  return null;
}
// Sensible automatic choice, used by the AI (tg === undefined). null means "chose nobody".
function auto(s, t) {
  let best = null, bv = 0;
  for (const x of t.list) { const f = s.p[t.i].b[x.pl][x.k], c = f.c; let v;
    if (t.k === 'lull') { const g = glow(s, t.i, x.pl, f); v = f.z ? g : g + (c.w - c.d) * 0.5; if (!f.z && c.fx.sleep) v -= 1; if (c.fx.aura && !f.z || c.fx.dim && f.z) v += 2; }
    else if (t.k === 'doze') v = c.d - c.w + (c.fx.sleep ? 1.5 : 0) + (c.fx.dim || c.fx.dAura ? 2 : 0);
    else v = c.w - c.d + (c.fx.aura || c.fx.crowd ? 2 : 0) + 1;
    if (v > bv) { bv = v; best = x; } }
  return best;
}
/** Every sensible action for the current player (one entry per distinct card; the strongest waking Folk does the lulling). */
export function actions(s) {
  const i = s.cur, q = s.p[i], out = [], seen = new Set();
  q.hand.forEach((c, k) => { if (seen.has(c.id)) return; seen.add(c.id);
    if (c.folk || c.fx.linger) { for (const pl of [0, 1]) if (!c.folk || q.b[pl].length < s.c.slots) out.push({ k: 'play', i: k, pl }); }
    else out.push({ k: 'play', i: k, pl: 0 }); });
  for (const pl of [0, 1]) for (const k of lullable(s, pl)) out.push({ k: 'lull', pl, i: k });
  if (canRest(s)) out.push({ k: 'rest' });
  out.push({ k: 'done' });
  return out;
}
export const canRest = s => { const q = s.p[s.cur]; return q.dn > 0 && q.hand.length < s.c.handMax; };
/** Opposing Folk at pl that `by` (or your strongest waking Folk) can lull. */
export function lullable(s, pl, by) {
  const i = s.cur; let m = -1;
  for (const f of s.p[i].b[pl]) if (!f.z && (!by || f === by)) m = Math.max(m, glow(s, i, pl, f));
  const o = []; if (m >= 0) s.p[1 - i].b[pl].forEach((f, k) => { if (glow(s, 1 - i, pl, f) <= m) o.push(k); });
  return o;
}
/** Carry out an action. a.tg: {pl,k} chosen target, null for none, undefined to choose automatically. */
export function apply(s, a) {
  const i = s.cur, q = s.p[i]; s.turns++;
  if (a.k === 'play') {
    const c = q.hand[a.i], t = targets(s, c, a.pl), tg = t && (a.tg === undefined ? auto(s, t) : a.tg);
    q.hand.splice(a.i, 1); q.t += c.h; let self = null;
    s.ev?.push({ k: 'play', i, pl: a.pl, c });
    if (c.folk) { self = { c, z: false, id: s.nid++ }; q.b[a.pl].push(self); }
    if (c.fx.linger) q.l[a.pl].push(c);
    const e = c.folk ? c.fx.arrive : c.fx;
    if (e) {
      if (tg) { const f = s.p[t.i].b[tg.pl][tg.k]; if (t.k === 'wake') { f.z = false; s.ev?.push({ k: 'wake', i: t.i, pl: tg.pl, id: f.id, c: f.c }); } else turnFolk(s, t.i, tg.pl, f); }
      if (e.draw) draw(s, i, e.draw);
      if (e.push) push(s, 1 - i, e.push);
    }
  } else if (a.k === 'lull') { q.t += s.c.lullCost; const f = s.p[1 - i].b[a.pl][a.i]; s.ev?.push({ k: 'lull', i, pl: a.pl, c: f.c }); turnFolk(s, 1 - i, a.pl, f); }
  else if (a.k === 'rest') { q.t += s.c.restCost; s.ev?.push({ k: 'rest', i }); draw(s, i, 1); }
  else { q.t = Math.max(q.t, s.c.hours); s.ev?.push({ k: 'done', i }); }
  s.last = i; next(s);
}
function next(s) {
  const [a, b] = s.p, H = s.c.hours;
  if (a.t >= H && b.t >= H) return bell(s);
  s.cur = a.t < b.t ? 0 : b.t < a.t ? 1 : 1 - s.last; // level: the player who didn't just act
}
function bell(s) {
  const v = s.c.value[s.bell], won = [], tot = [];
  if (s.ev) s.ev.push({ k: 'bell', snap: clone(s) });
  for (const pl of [0, 1]) { const x = total(s, 0, pl), y = total(s, 1, pl), w = x > y ? 0 : y > x ? 1 : -1; won.push(w); tot.push([x, y]); if (w >= 0) { s.p[w].pts += v; s.p[w].t += s.c.late; } }
  s.hist.push({ won, tot, v, pts: [s.p[0].pts, s.p[1].pts] }); s.bell++;
  if (s.bell >= s.c.bells) {
    s.over = true; const [x, y] = [s.p[0].pts, s.p[1].pts], g = i => tot[0][i] + tot[1][i];
    s.winner = x > y ? 0 : y > x ? 1 : g(0) > g(1) ? 0 : g(1) > g(0) ? 1 : -1; return;
  }
  for (const i of [0, 1]) { s.p[i].t -= s.c.hours; s.p[i].l = [[], []]; }
  for (const i of [0, 1]) for (const pl of [0, 1]) for (const f of s.p[i].b[pl].slice()) turnFolk(s, i, pl, f);
  for (const i of [0, 1]) draw(s, i, s.c.draw);
  next(s);
}
