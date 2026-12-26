// The rules of Lull for 2 to 4 players. Shared by the phone game, the AI and the simulator, so they can't disagree.
export const DEFAULT = { start: 10, goal: 16, days: 3, hand: 5, handMax: 9, midDraw: 3, raid: 1, wake: 2, rest: 2, team: 6, keep: 3, robBack: 2, robDraw: 1, most: 3, truce: 1 };
export const DAY = 12;

export function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** decks: [{ dreamer, cards }] of card objects, one per player. first: who starts. */
export function newGame(decks, r, { first = 0, ...cfg } = {}) {
  const c = { ...DEFAULT, ...cfg }, n = decks.length;
  const s = { c, cur: first, raid: null, cost: 0, over: false, winner: -1, turns: 0, nid: 1, seq: 0, seed: (r() * 2 ** 31) | 0, al: [], ev: null,
    p: decks.map((d, i) => ({ t: 0, day: 0, L: c.start, dr: d.dreamer, pw: true, shut: false, deck: shuffle(d.cards.slice(), r), dn: d.cards.length, hand: [], disc: [], team: [], keep: [], wait: (i - first + n) % n - n })) };
  for (let i = 0; i < n; i++) draw(s, i, c.hand);
  return s;
}
// A deck array never changes once shuffled (dn = cards left), so clones can share it.
const cf = f => ({ c: f.c, z: f.z, r: f.r, id: f.id });
const cp = q => ({ t: q.t, day: q.day, L: q.L, dr: q.dr, pw: q.pw, shut: q.shut, deck: q.deck, dn: q.dn, hand: q.hand.slice(), disc: q.disc.slice(), team: q.team.map(cf), keep: q.keep.slice(), wait: q.wait });
export const clone = s => ({ c: s.c, cur: s.cur, raid: s.raid, cost: s.cost, over: s.over, winner: s.winner, turns: s.turns, nid: s.nid, seq: s.seq, seed: s.seed, al: s.al.slice(), ev: null, p: s.p.map(cp) });

const log = (s, e) => { if (s.ev) s.ev.push(e); };
function draw(s, i, n) {
  const q = s.p[i]; let k = 0;
  while (n-- > 0 && q.hand.length < s.c.handMax) {
    if (!q.dn) { if (!q.disc.length) break; const r = rng(s.seed++); q.deck = shuffle(q.disc, r); q.dn = q.deck.length; q.disc = []; log(s, { k: 'shuffle', i }); } // out of cards: shuffle the discards
    q.hand.push(q.deck[--q.dn]); k++;
  }
  if (k) log(s, { k: 'draw', i, n: k });
}
const keeps = (q, k) => { let v = 0; for (const c of q.keep) if (c.a[k]) v += c.a[k]; return v; };

/** Current Glow of Folk f belonging to player i. */
export function glow(s, i, f) {
  const q = s.p[i], x = f.c.a; if (f.z) return f.c.d; let g = f.c.w, awake = 0;
  for (const o of q.team) { if (!o.z) awake++; if (o !== f) g += (o.z ? o.c.z.aura : o.c.a.aura) || 0; }
  if (x.crowd) g += x.crowd * (q.team.length - 1); if (x.alone && awake === 1) g += x.alone;
  for (const k of q.keep) { if (k.a.bright) g += k.a.bright; if (k.a.smallBright && f.c.h <= k.a.smallBright) g++; }
  return g;
}
export const total = (s, i) => s.p[i].team.reduce((t, f) => t + (f.z ? 0 : glow(s, i, f)), 0);
export const isGuard = f => !!(f.z ? f.c.z.guard : f.c.a.guard);
export const canRaid = f => f.r && (!f.z || !!f.c.z.walk);
export const now = s => Math.min(...s.p.map(q => q.t));
export const END = s => s.c.days * DAY;

// ---------- things that happen ----------
// Reaching the goal isn't enough: you win if you still have it when your next turn starts, so rivals get a chance to stop you.
const gain = (s, i, n) => { const q = s.p[i], b = q.L < s.c.goal; q.L += n; if (b && q.L >= s.c.goal) log(s, { k: 'brink', i }); };
function light(s, i, n) { log(s, { k: 'light', i, n }); gain(s, i, n); }
function time(s, i, n) { // hours can go up or down, but each Midnight only happens once
  const q = s.p[i]; if (n < 0) n = -Math.min(-n, q.t); if (!n) return; q.t += n; log(s, { k: 'time', i, n });
  while (Math.floor(q.t / DAY) > q.day) { q.day++; if (q.day < s.c.days) midnight(s, i); }
}
function midnight(s, i) {
  const q = s.p[i]; log(s, { k: 'midnight', i, day: q.day }); q.pw = true;
  for (const f of q.team) f.r = true;
  draw(s, i, s.c.midDraw);
  for (const f of q.team.slice()) { const h = f.z ? f.c.z : f.c.a; if (h.midnight) free(s, i, h.midnight, f.c); if (f.z && h.rise) wake(s, i, f); }
  for (const k of q.keep) if (k.a.midnight) free(s, i, k.a.midnight, k);
}
function wake(s, i, f) { if (f.z) { f.z = false; log(s, { k: 'wake', i, id: f.id, c: f.c }); } }
function beat(s, i, f) { // waking -> dreaming -> gone
  const q = s.p[i];
  if (!f.z) { f.z = true; log(s, { k: 'sleep', i, id: f.id, c: f.c }); if (f.c.a.sleep) free(s, i, f.c.a.sleep, f.c); for (const k of q.keep) if (k.a.onSleep) free(s, i, k.a.onSleep, k); }
  else if (f.c.z.walk) wake(s, i, f); // sleepwalkers just wake up with a bump
  else { q.team.splice(q.team.indexOf(f), 1); q.disc.push(f.c); log(s, { k: 'gone', i, id: f.id, c: f.c }); if (f.c.z.gone) free(s, i, f.c.z.gone, f.c); }
}
function steal(s, i, j, n) { n = Math.min(n, s.p[j].L); if (!n) return; s.p[j].L -= n; log(s, { k: 'steal', i, j, n }); gain(s, i, n); }
// Effects that never need a choice, so they can happen at any time.
function free(s, i, e, src) {
  const q = s.p[i];
  if (e.draw) draw(s, i, e.draw); if (e.light) light(s, i, e.light);
  if (e.pushAll) s.p.forEach((_, j) => j !== i && time(s, j, e.pushAll));
  if (e.wakeAll) q.team.forEach(f => wake(s, i, f)); if (e.readyAll) { q.team.forEach(f => f.r = true); log(s, { k: 'readyAll', i }); }
  if (e.everyoneWakes) s.p.forEach((p, j) => p.team.forEach(f => wake(s, j, f)));
  if (e.hushSmall) { const hit = []; s.p.forEach((p, j) => p.team.forEach(f => !f.z && glow(s, j, f) <= e.hushSmall && hit.push([j, f]))); hit.forEach(([j, f]) => beat(s, j, f)); }
  if (e.hushBest) { const hit = []; s.p.forEach((p, j) => { let m = -1; p.team.forEach(f => { if (!f.z) m = Math.max(m, glow(s, j, f)); }); p.team.forEach(f => !f.z && glow(s, j, f) === m && hit.push([j, f])); }); hit.forEach(([j, f]) => beat(s, j, f)); }
  if (e.back) time(s, i, -e.back);
}

// ---------- choices ----------
const CHOICE = ['lull', 'wake', 'doze', 'ready', 'push', 'steal'];
export const effectOf = c => c.type === 'folk' ? c.a.arrive : c.type === 'moment' || c.type === 'dreamer' ? c.a : null;
/** What a card lets you choose: null, or { k, list: [{ i: player, id: Folk or undefined }] }. */
export function targets(s, card) {
  const e = effectOf(card), i = s.cur; if (!e) return null; const k = CHOICE.find(k => e[k]); if (!k) return null; const out = [];
  s.p.forEach((q, j) => {
    if (k === 'push') { if (j !== i) out.push({ i: j }); } else if (k === 'steal') { if (j !== i && q.L > s.p[i].L) out.push({ i: j }); }
    else if (k === 'lull' ? j !== i : j === i) for (const f of q.team) if (k === 'lull' ? glow(s, j, f) <= e.lull : k === 'wake' ? f.z : k === 'doze' ? !f.z : !f.r) out.push({ i: j, id: f.id });
  });
  return { k, list: out };
}
export const worth = (s, i, f) => { const c = f.c, a = c.a, z = c.z; return f.z ? 0.35 + c.d * 0.05 + (z.walk ? 0.4 + c.d * 0.08 : 0) + (z.aura || 0) * 0.5 + (z.midnight ? 0.5 : 0) + (z.guard ? 0.35 : 0) + (z.rise ? 0.35 : 0)
  : 0.7 + glow(s, i, f) * 0.13 + (a.aura || 0) * 0.35 + (a.midnight ? (a.midnight.light ? 1.2 : 0.6) : 0) + (a.guard ? 0.35 : 0) + (a.burglar ? 0.5 : 0) + (a.rob || a.raid ? 0.2 : 0); };
function auto(s, t) { // the AI's own target choice
  let best = null, bv = 0; const lead = Math.max(...s.p.map(q => q.L));
  for (const x of t.list) { const q = s.p[x.i], f = x.id && q.team.find(f => f.id === x.id); let v;
    if (t.k === 'push') v = 1 + q.L * 0.3 + q.team.length * 0.1 - (q.t - s.p[s.cur].t) * 0.02; else if (t.k === 'steal') v = q.L;
    else if (t.k === 'ready') v = canRaid({ ...f, r: true }) ? 1 + glow(s, x.i, f) * 0.1 : 0;
    else { const g = { ...f, z: !f.z }, a = worth(s, x.i, f); v = t.k === 'lull' ? (f.z ? a : a - worth(s, x.i, g) - (f.c.a.sleep ? 0.3 : 0)) * (q.L === lead ? 1.2 : 1) : worth(s, x.i, g) - a + (t.k === 'doze' && f.c.a.sleep ? 0.5 : 0) + (t.k === 'doze' && !f.r ? 0.2 : 0); }
    if (v > bv) { bv = v; best = x; } }
  return best;
}
// ---------- raids ----------
/** What it costs to raid player j with these Folk. However many go, it's one hour. */
export const raidCost = (s, j, F) => Math.max(0, (F.some(f => !f.z && f.c.a.early) ? 0 : s.c.raid) - keeps(s.p[s.cur], 'swift') + keeps(s.p[j], 'toll'));
/** Can the current player raid player j at all? Nobody raids before their own first Midnight. */
export const open = (s, j) => j !== s.cur && s.p[j].L > 0 && !s.p[j].shut && s.p[s.cur].day >= s.c.truce;
/** Folk in player j's home that could block a raid: anyone ready, awake or asleep, and every Guard. */
export const blockers = (s, j = s.raid.j) => s.p[j].team.filter(f => isGuard(f) || f.r || f.c.h <= keeps(s.p[j], 'smallBlock'));
export const holds = f => isGuard(f) ? 2 : 1; // how many raiders one Folk can block
/** Why a set of blocks { raider id: blocker id } isn't allowed, or null if it is. */
export function blockIssue(s, b) {
  const n = {}, can = blockers(s); for (const r in b) { if (!s.raid.ids.includes(+r) || !can.some(f => f.id === b[r])) return 'That Folk can’t block.'; n[b[r]] = (n[b[r]] || 0) + 1; }
  for (const f of can) if (n[f.id] > holds(f)) return isGuard(f) ? 'A Guard can block two raiders at most.' : 'Each Folk can block one raider.';
  const g = can.filter(isGuard); return g.filter(f => n[f.id]).length < Math.min(g.length, s.raid.ids.length) ? 'Guards have to block.' : null;
}
/** Sensible blocks for the defender. care: how much a lantern matters compared with Folk. */
export function autoBlock(s, care = 0.8) {
  const { i, j, ids } = s.raid, A = ids.map(id => s.p[i].team.find(f => f.id === id)), B = blockers(s), b = {}, n = {}, hurt = {}, drop = (o, f) => f.z ? worth(s, o, f) : Math.max(0.15, worth(s, o, f) - worth(s, o, { ...f, z: true }) - (f.c.a.sleep ? 0.3 : 0));
  const need = () => { const g = B.filter(isGuard); return Math.min(g.length, ids.length) - g.filter(f => n[f.id]).length; };
  const pairs = A.map(x => { const g = glow(s, i, x), h = x.z ? x.c.z : x.c.a; return B.map(f => { const v = glow(s, j, f); return { x, f, save: (h.burglar ? 2 : 1) * care + (h.rob ? 0.2 : 0) + (v >= g ? drop(i, x) : 0), lose: g >= v ? drop(j, f) : 0 }; }); }).flat();
  for (;;) { let best = null, bv = 0; const must = need(), left = ids.length - Object.keys(b).length;
    for (const p of pairs) { if (b[p.x.id] || (n[p.f.id] || 0) >= holds(p.f)) continue; const fresh = isGuard(p.f) && !n[p.f.id]; if (must > 0 && left <= must && !fresh) continue;
      const v = p.save - (hurt[p.f.id] ? 0 : p.lose) + (fresh && must > 0 ? 50 : 0) - p.f.c.h * 1e-4; if (v > bv) { bv = v; best = p; } }
    if (!best) return b; b[best.x.id] = best.f.id; n[best.f.id] = (n[best.f.id] || 0) + 1; if (best.lose) hurt[best.f.id] = 1; }
}
/** How many lanterns these Folk would take from player j if nobody blocked them. */
export const haul = (s, j, F) => Math.min(s.c.most, s.p[j].L, F.reduce((t, f) => t + ((f.z ? f.c.z : f.c.a).burglar ? 2 : 1), 0));
function settle(s, b) { // blocked raiders fight, all at once; the rest take lanterns
  const { i, j, ids } = s.raid, q = s.p[i], o = s.p[j], A = ids.map(id => q.team.find(f => f.id === id)), down = new Set(), free1 = []; s.raid = null;
  const g = A.map(f => glow(s, i, f)), ab = A.map(f => f.z ? f.c.z : f.c.a), vg = new Map(o.team.map(f => [f.id, glow(s, j, f)]));
  A.forEach((f, k) => { const e = b[f.id] && o.team.find(x => x.id === b[f.id]); if (!e) { free1.push(k); return; } const v = vg.get(e.id);
    if (g[k] >= v) down.add(e); if (g[k] <= v) down.add(f); });
  log(s, { k: 'battle', i, j, h: s.cost, n: haul(s, j, free1.map(k => A[k])), lanes: A.map((f, k) => { const e = o.team.find(x => x.id === b[f.id]); return { a: { c: f.c, z: f.z, g: g[k], id: f.id }, b: e ? { c: e.c, z: e.z, g: vg.get(e.id), id: e.id } : null }; }) });
  for (const f of down) if (o.team.includes(f)) beat(s, j, f); else if (q.team.includes(f)) beat(s, i, f);
  const n = haul(s, j, free1.map(k => A[k])); if (n) steal(s, i, j, n);
  for (const k of free1) if (ab[k].rob) free(s, i, ab[k].rob, A[k].c);
  o.shut = true; if (n) { time(s, j, -s.c.robBack); draw(s, j, s.c.robDraw); } // shutters stay closed until the owner takes a turn
  time(s, i, s.cost); for (const [k, x] of ab.entries()) if (x.raid) free(s, i, x.raid, A[k].c);
  next(s);
}
export const wakeCost = s => Math.max(0, s.c.wake - keeps(s.p[s.cur], 'easy'));
export const powerOk = s => { const q = s.p[s.cur], a = q.dr.a, t = targets(s, q.dr); return q.pw && !(a.ifTeam && q.team.length < a.ifTeam) && !(t && !t.list.length); };
export const canPlay = (s, c) => { const q = s.p[s.cur]; return c.type === 'folk' ? q.team.length < s.c.team : c.type === 'keepsake' ? q.keep.length < s.c.keep : true; };

/** Every sensible action for the current player. */
export function actions(s) {
  if (s.raid) { const seen = new Set(); return [0.8, 0.3, 1.6, 3].map(care => ({ k: 'block', b: autoBlock(s, care) })).filter(a => { const k = JSON.stringify(a.b); return !seen.has(k) && seen.add(k); }); }
  const i = s.cur, q = s.p[i], out = [], seen = new Set();
  q.hand.forEach((c, k) => { if (!seen.has(c.id) && canPlay(s, c)) { seen.add(c.id); out.push({ k: 'play', i: k }); } });
  const go = q.team.filter(canRaid).map(f => [glow(s, i, f), f.id]).sort((x, y) => y[0] - x[0]).map(x => x[1]);
  if (go.length) s.p.forEach((_, j) => { if (open(s, j)) go.forEach((id, k) => { out.push({ k: 'raid', j, ids: go.slice(0, k + 1) }); if (k === go.length - 1 && k) out.push({ k: 'raid', j, ids: [id] }); }); });
  for (const f of q.team) if (f.z) out.push({ k: 'wake', id: f.id });
  if (powerOk(s)) out.push({ k: 'power' });
  out.push({ k: 'rest' });
  return out;
}
/** Carry out an action. a.tg: { i, id } chosen target, null for nobody, undefined to choose automatically. */
export function apply(s, a) {
  if (a.k === 'block') return settle(s, a.b);
  const i = s.cur, q = s.p[i]; s.turns++; q.wait = s.seq++; q.shut = false;
  const choose = c => { const t = targets(s, c); return t && [t.k, a.tg === undefined ? auto(s, t) : a.tg]; };
  const resolve = (e, ch) => {
    if (ch?.[1]) { const [k, x] = ch, o = s.p[x.i], f = o.team.find(f => f.id === x.id);
      if (k === 'push') time(s, x.i, e.push); else if (k === 'steal') steal(s, i, x.i, e.steal); else if (k === 'wake') wake(s, i, f); else if (k === 'ready') { f.r = true; log(s, { k: 'ready', i, id: f.id, c: f.c }); } else beat(s, x.i, f); }
    free(s, i, e);
  };
  if (a.k === 'play') {
    const c = q.hand[a.i], ch = choose(c); q.hand.splice(a.i, 1); log(s, { k: 'play', i, c });
    if (c.type === 'folk') q.team.push({ c, z: !!c.a.nap, r: true, id: s.nid++ });
    else if (c.type === 'keepsake') q.keep.push(c); else q.disc.push(c);
    if (c.type === 'alarm') s.al.push({ c, i, at: q.t + c.h + c.after, id: s.nid++ });
    time(s, i, c.h); const e = effectOf(c); if (e) resolve(e, ch);
  } else if (a.k === 'raid') {
    const F = a.ids.map(id => q.team.find(f => f.id === id)); s.cost = raidCost(s, a.j, F); s.raid = { i, j: a.j, ids: a.ids.slice() };
    log(s, { k: 'raid', i, j: a.j }); for (const f of F) f.r = false;
    if (!blockers(s).length) return settle(s, {}); s.cur = a.j; return; // now it's up to the defender
  } else if (a.k === 'wake') { const f = q.team.find(f => f.id === a.id); log(s, { k: 'rouse', i, c: f.c }); wake(s, i, f); time(s, i, wakeCost(s)); }
  else if (a.k === 'power') { const c = q.dr, ch = choose(c); q.pw = false; log(s, { k: 'power', i, c }); time(s, i, c.h); q.pw = q.pw && false; resolve(c.a, ch); }
  else { log(s, { k: 'rest', i }); draw(s, i, 1); for (const f of q.team) f.r = true; time(s, i, s.c.rest); }
  next(s);
}
function next(s) {
  for (let k = 0; k < 99 && !s.over && s.al.length; k++) { // the time is wherever the last marker is; ring what's due
    const t = now(s); let d = null; for (const x of s.al) if (x.at <= t && (!d || x.at < d.at)) d = x; if (!d) break;
    s.al = s.al.filter(x => x !== d); log(s, { k: 'ring', i: d.i, c: d.c }); free(s, d.i, d.c.a, d.c);
  }
  if (s.over) { s.al = []; return; }
  let b = -1; const H = END(s); s.p.forEach((q, i) => { if (q.t < H && (b < 0 || q.t < s.p[b].t || q.t === s.p[b].t && q.wait < s.p[b].wait)) b = i; });
  if (b >= 0) { s.cur = b; if (s.p[b].L >= s.c.goal) { s.over = true; s.winner = b; } return; }
  s.over = true; const sc = s.p.map((q, i) => q.L * 1000 + total(s, i)), m = Math.max(...sc); s.winner = sc.filter(x => x === m).length > 1 ? -1 : sc.indexOf(m); // dawn: most lanterns, then most Glow
}
