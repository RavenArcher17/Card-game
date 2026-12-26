// The rules of Lull for 2 to 4 players. Shared by the phone game, the AI and the simulator, so they can't disagree.
export const DEFAULT = { start: 5, goal: 9, days: 4, hand: 5, handMax: 9, midDraw: 3, raid: 2, fight: 1, wake: 2, rest: 1, team: 6, keep: 3, robBack: 1 };
export const DAY = 12;

export function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** decks: [{ dreamer, cards }] of card objects, one per player. first: who starts. */
export function newGame(decks, r, { first = 0, ...cfg } = {}) {
  const c = { ...DEFAULT, ...cfg }, n = decks.length;
  const s = { c, cur: first, over: false, winner: -1, turns: 0, nid: 1, seq: 0, seed: (r() * 2 ** 31) | 0, al: [], ev: null,
    p: decks.map((d, i) => ({ t: 0, day: 0, L: c.start, dr: d.dreamer, pw: true, shut: false, deck: shuffle(d.cards.slice(), r), dn: d.cards.length, hand: [], disc: [], team: [], keep: [], wait: (i - first + n) % n - n })) };
  for (let i = 0; i < n; i++) draw(s, i, c.hand);
  return s;
}
// A deck array never changes once shuffled (dn = cards left), so clones can share it.
const cf = f => ({ c: f.c, z: f.z, r: f.r, id: f.id });
const cp = q => ({ t: q.t, day: q.day, L: q.L, dr: q.dr, pw: q.pw, shut: q.shut, deck: q.deck, dn: q.dn, hand: q.hand.slice(), disc: q.disc.slice(), team: q.team.map(cf), keep: q.keep.slice(), wait: q.wait });
export const clone = s => ({ c: s.c, cur: s.cur, over: s.over, winner: s.winner, turns: s.turns, nid: s.nid, seq: s.seq, seed: s.seed, al: s.al.slice(), ev: null, p: s.p.map(cp) });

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
function light(s, i, n) { s.p[i].L += n; log(s, { k: 'light', i, n }); if (s.p[i].L >= s.c.goal) win(s, i); }
function win(s, i) { if (!s.over) { s.over = true; s.winner = i; } }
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
  else { q.team.splice(q.team.indexOf(f), 1); q.disc.push(f.c); log(s, { k: 'gone', i, id: f.id, c: f.c }); if (f.c.z.gone) free(s, i, f.c.z.gone, f.c); }
}
function steal(s, i, j, n) { n = Math.min(n, s.p[j].L); if (!n) return; s.p[j].L -= n; s.p[i].L += n; log(s, { k: 'steal', i, j, n }); if (s.p[i].L >= s.c.goal) win(s, i); }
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
/** Fighting a Folk is quicker than robbing a home. */
export const raidCost = (s, j, fight) => Math.max(1, (fight ? s.c.fight : s.c.raid) - keeps(s.p[s.cur], 'swift') + keeps(s.p[j], 'toll'));
export const wakeCost = s => Math.max(0, s.c.wake - keeps(s.p[s.cur], 'easy'));
/** Who player j's home lets you raid: { ids: Folk you may fight, home: whether you can steal }. */
export function raidable(s, j) { const q = s.p[j], g = q.team.filter(isGuard); return { ids: (g.length ? g : q.team).map(f => f.id), home: !g.length && q.L > 0 && !q.shut }; }
export const powerOk = s => { const q = s.p[s.cur], a = q.dr.a, t = targets(s, q.dr); return q.pw && !(a.ifTeam && q.team.length < a.ifTeam) && !(t && !t.list.length); };
export const canPlay = (s, c) => { const q = s.p[s.cur]; return c.type === 'folk' ? q.team.length < s.c.team : c.type === 'keepsake' ? q.keep.length < s.c.keep : true; };

/** Every sensible action for the current player. */
export function actions(s) {
  const i = s.cur, q = s.p[i], out = [], seen = new Set();
  q.hand.forEach((c, k) => { if (!seen.has(c.id) && canPlay(s, c)) { seen.add(c.id); out.push({ k: 'play', i: k }); } });
  const R = s.p.map((_, j) => j === i ? null : raidable(s, j)), dup = new Set();
  for (const f of q.team) if (canRaid(f)) { const g = glow(s, i, f), key = g + f.c.id; if (dup.has(key)) continue; dup.add(key);
    s.p.forEach((o, j) => { const t = R[j]; if (!t) return; if (t.home) out.push({ k: 'raid', id: f.id, j }); let b = null, bv = 0;
      for (const x of t.ids) { const e = o.team.find(y => y.id === x), h = glow(s, j, e); if (h <= g) { const v = worth(s, j, e) - (h === g ? 0.8 : 0); if (v > bv) { bv = v; b = x; } } } if (b) out.push({ k: 'raid', id: f.id, j, x: b }); }); }
  for (const f of q.team) if (f.z) out.push({ k: 'wake', id: f.id });
  if (powerOk(s)) out.push({ k: 'power' });
  out.push({ k: 'rest' });
  return out;
}
/** Carry out an action. a.tg: { i, id } chosen target, null for nobody, undefined to choose automatically. */
export function apply(s, a) {
  const i = s.cur, q = s.p[i]; s.turns++; q.wait = s.seq++; q.shut = false;
  const choose = c => { const t = targets(s, c); return t && [t.k, a.tg === undefined ? auto(s, t) : a.tg]; };
  const resolve = (e, ch) => {
    if (ch?.[1]) { const [k, x] = ch, o = s.p[x.i], f = o.team.find(f => f.id === x.id);
      if (k === 'push') time(s, x.i, e.push); else if (k === 'steal') steal(s, i, x.i, e.steal); else if (k === 'wake') wake(s, i, f); else if (k === 'ready') { f.r = true; log(s, { k: 'ready', i, id: f.id, c: f.c }); } else beat(s, x.i, f); }
    free(s, i, e);
  };
  if (a.k === 'play') {
    const c = q.hand[a.i], ch = choose(c); q.hand.splice(a.i, 1); log(s, { k: 'play', i, c });
    if (c.type === 'folk') q.team.push({ c, z: !!c.a.nap, r: !!c.a.early || keeps(q, 'smallEarly') >= c.h, id: s.nid++ });
    else if (c.type === 'keepsake') q.keep.push(c); else q.disc.push(c);
    if (c.type === 'alarm') s.al.push({ c, i, at: q.t + c.h + c.after, id: s.nid++ });
    time(s, i, c.h); const e = effectOf(c); if (e) resolve(e, ch);
  } else if (a.k === 'raid') {
    const f = q.team.find(f => f.id === a.id), o = s.p[a.j], e = a.x && o.team.find(x => x.id === a.x), h = f.z ? f.c.z : f.c.a, cost = raidCost(s, a.j, !!e);
    f.r = false; log(s, { k: 'raid', i, j: a.j, c: f.c, id: f.id, v: e?.c, x: a.x, g: glow(s, i, f), vg: e && glow(s, a.j, e) }); const g = glow(s, i, f), vg = e ? glow(s, a.j, e) : 0;
    if (e) { if (g >= vg) beat(s, a.j, e); if (g <= vg) beat(s, i, f); }
    else { steal(s, i, a.j, h.burglar ? 2 : 1); o.shut = true; // shutters stay closed until the owner takes a turn
      if (h.rob) free(s, i, h.rob, f.c); if (s.c.robBack) time(s, a.j, -s.c.robBack); }
    time(s, i, cost); if (h.raid) free(s, i, h.raid, f.c);
  } else if (a.k === 'wake') { const f = q.team.find(f => f.id === a.id); log(s, { k: 'rouse', i, c: f.c }); wake(s, i, f); time(s, i, wakeCost(s)); }
  else if (a.k === 'power') { const c = q.dr, ch = choose(c); q.pw = false; log(s, { k: 'power', i, c }); time(s, i, c.h); q.pw = q.pw && false; resolve(c.a, ch); }
  else { log(s, { k: 'rest', i }); draw(s, i, 1); time(s, i, s.c.rest); }
  next(s);
}
function next(s) {
  for (let k = 0; k < 99 && !s.over && s.al.length; k++) { // the time is wherever the last marker is; ring what's due
    const t = now(s); let d = null; for (const x of s.al) if (x.at <= t && (!d || x.at < d.at)) d = x; if (!d) break;
    s.al = s.al.filter(x => x !== d); log(s, { k: 'ring', i: d.i, c: d.c }); free(s, d.i, d.c.a, d.c);
  }
  if (s.over) { s.al = []; return; }
  let b = -1; const H = END(s); s.p.forEach((q, i) => { if (q.t < H && (b < 0 || q.t < s.p[b].t || q.t === s.p[b].t && q.wait < s.p[b].wait)) b = i; });
  if (b >= 0) { s.cur = b; return; }
  s.over = true; const sc = s.p.map((q, i) => q.L * 1000 + total(s, i)), m = Math.max(...sc); s.winner = sc.filter(x => x === m).length > 1 ? -1 : sc.indexOf(m); // dawn: most lanterns, then most Glow
}
