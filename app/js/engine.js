// The rules of Lull for 2 to 4 players. Shared by the phone game, the AI and the simulator, so they can't disagree.
//
// s.turn is whose turn it is. s.cur is who has to decide something right now (they differ during a raid, and when somebody may answer a card).
// s.chain: cards waiting to happen, newest last: [{ i: player, c: card, tg: target, pw: is it a Dreamer, ask: [players who may still answer it] }].
// s.raid: { i: raider, ids: [raiding Folk], to: { Folk id: the player it raids }, js: [players raided], left: [players still to block], b: { blocker id: raider id } }.
import { MOTH, HOUR, HOURS } from './cards.js';
export const LIFE = { 2: 20, 3: 25, 4: 30 }; // more players, more lanterns: there are more raids to live through
// Lanterns and cards are the same for everybody. To even out going first, nobody draws on their first turn (duo), and everyone but the first
// player may start with a Time card from their hand in play (who, by turn order). Older saved games can still carry extra hours (extra, x).
export const DEFAULT = { hand: 6, handMax: 7, draw: 2, open: 0, slow: true, team: 6, keep: 4, empty: 3 };

export function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** decks: [{ dreamer, cards, hours }] of card objects, one per player. hours: how many Quiet Hours that player wants. first: who starts.
    The game opens with s.deal: in turn order, everyone keeps their hand or swaps it for one with a card fewer. deal: false skips that. */
export function newGame(decks, r, { first = 0, ev = null, deal = true, ...cfg } = {}) {
  const c = { ...DEFAULT, life: LIFE[decks.length], duo: true, who: decks.map((_, z) => z).slice(1), ...cfg }, P = decks.length;
  const s = { c, cur: first, turn: first, starter: first, round: 1, night: false, hold: null, raid: null, chain: null, deal: null, ahead: null, fresh: deal ? decks.map((_, i) => i) : [], drop: 0, again: false, over: false, winner: -1, turns: 0, nid: 1, seed: (r() * 2 ** 31) | 0, ev,
    p: decks.map(d => { const deck = shuffle([...d.cards, ...Array(d.hours ?? HOURS).fill(HOUR)], r); return { L: c.life, out: false, dr: d.dreamer, deck, dn: deck.length, hand: [], disc: [], time: [], team: [], keep: [], al: [], h: 0, set: false, raided: 0, pw: true, x: 0, hit: 0 }; }) };
  s.p.forEach((q, i) => { const z = (i - first + P) % P; q.x = c.extra?.[z] || 0; for (let k = 0; k < c.hand && q.dn; k++) q.hand.push(q.deck[--q.dn]); });
  if (deal) s.deal = { left: [...Array(P)].map((_, z) => (first + z) % P) }; else begin(s, first, true);
  return s;
}
/** Can this player still swap their first hand? */
export const canSwap = s => !!s.deal && s.p[s.cur].hand.length > 1;
function swap(s, i) { // the whole hand goes back, the deck is shuffled, and one card fewer comes out
  const q = s.p[i], n = q.hand.length - 1, r = rng(s.seed); s.seed = (r() * 2 ** 31) | 0;
  q.deck = shuffle([...q.deck.slice(0, q.dn), ...q.hand], r); q.dn = q.deck.length; q.hand = []; while (q.hand.length < n) q.hand.push(q.deck[--q.dn]); log(s, { k: 'swap', i, n });
}
/** Where the Time cards are in the hand of whoever is deciding: everyone but the first player may start with one in play. */
export const early = s => s.p[s.cur].hand.map((c, i) => c.type === 'time' ? i : -1).filter(i => i >= 0);
/** Asks the next player who may start with a Time card and has one, or starts the first turn. */
function offer(s) { while (s.ahead.length) { s.cur = s.ahead[0]; if (early(s).length) return; s.ahead.shift(); } s.ahead = null; begin(s, s.starter, true); }
/** The most cards this player can keep in hand when their turn ends. */
export const limit = (s, i) => s.c.handMax + keeps(s.p[i], 'roomy') + s.p[i].team.reduce((t, f) => t + (side(f).roomy || 0), 0);
// A deck array is never changed in place once shuffled (dn = cards left), so clones can share it.
const cf = f => ({ c: f.c, z: f.z, r: f.r, n: f.n, b: f.b, s: f.s, up: f.up || 0, id: f.id }); // up: Glow gained for good
const cp = q => ({ L: q.L, out: q.out, dr: q.dr, deck: q.deck, dn: q.dn, hand: q.hand.slice(), disc: q.disc.slice(), time: q.time.slice(), team: q.team.map(cf), keep: q.keep.slice(), al: q.al.slice(), h: q.h, set: q.set, raided: q.raided, pw: q.pw, x: q.x, hit: q.hit });
export const clone = s => ({ c: s.c, cur: s.cur, turn: s.turn, starter: s.starter, round: s.round, night: s.night, hold: s.hold ?? null, raid: s.raid && { ...s.raid, b: { ...s.raid.b }, js: s.raid.js.slice(), left: s.raid.left.slice() }, chain: s.chain ? s.chain.map(x => ({ ...x, ask: x.ask.slice() })) : null, deal: s.deal && { left: s.deal.left.slice() }, ahead: s.ahead && [].concat(s.ahead), fresh: s.fresh?.slice() || [], drop: s.drop, again: s.again, over: s.over, winner: s.winner, turns: s.turns, nid: s.nid, seed: s.seed, ev: null, p: s.p.map(cp) });

const log = (s, e) => { if (s.ev) s.ev.push(e); };
function draw(s, i, n) {
  const q = s.p[i]; let k = 0; if (q.out) return;
  while (n-- > 0) {
    if (!q.dn) { log(s, { k: 'empty', i }); lose(s, i, s.c.empty, -1); if (q.out) return; continue; } // no cards left: every card you can't draw costs lanterns
    q.hand.push(q.deck[--q.dn]); k++;
  }
  if (k) log(s, { k: 'draw', i, n: k });
}
const side = f => f.z ? f.c.z : f.c.a;
export const has = (f, k) => !!side(f)[k];
const keeps = (q, k) => { let v = 0; for (const c of q.keep) if (c.a[k]) v += c.a[k]; return v; };

/** Is nobody still playing ahead of player i in lanterns? */
export const leads = (s, i) => s.p.every(q => q.out || q.L <= s.p[i].L);
const moths = q => q.team.reduce((n, f) => n + !!f.c.token, 0);
/** Current Glow of Folk f belonging to player i. */
export function glow(s, i, f) {
  const q = s.p[i], x = side(f); let g = (f.z ? f.c.d : f.c.w) + f.b + (f.up || 0);
  for (const o of q.team) if (o !== f) g += side(o).aura || 0;
  if (f.c.token) for (const o of q.team) g += side(o).mothBright || 0;
  if (x.flutter) for (const o of q.team) if (o !== f) g += side(o).wings || 0;
  if (x.crowd) g += x.crowd * (q.team.length - 1); if (x.perMoth) g += x.perMoth * moths(q); if (x.perTime) g += (q.time.length / x.perTime) | 0; if (x.perKeep) g += x.perKeep * q.keep.length;
  if (x.proud || x.brave) { const up = leads(s, i); if (up && x.proud) g += x.proud; if (!up && x.brave) g += x.brave; }
  if (x.guard) for (const o of q.team) if (o !== f) g += side(o).guardBright || 0;
  for (const k of q.keep) { if (k.a.bright) g += k.a.bright; if (k.a.nightBright && f.z) g += k.a.nightBright; if (k.a.smallBright && f.c.h <= 2) g += k.a.smallBright; if (k.a.guardBright && x.guard) g += k.a.guardBright; if (k.a.mothBright && f.c.token) g += k.a.mothBright; if (k.a.timeBright) g += (q.time.length / k.a.timeBright) | 0; }
  return Math.max(0, g);
}
export const isGuard = f => has(f, 'guard');
export const canRaid = (s, i, f) => f.r && (!f.n || has(f, 'quick') || keeps(s.p[i], 'swift') > 0);
export const alive = s => s.p.map((_, i) => i).filter(i => !s.p[i].out);
export const hours = q => q.time.length;
/** Has this player had all their raids this turn? */
export const raidsLeft = q => Math.max(0, (q.team.some(f => has(f, 'twice')) ? 2 : 1) - q.raided);

// ---------- things that happen ----------
/** Everyone in player i's team whose side that's up has an effect called k does it. */
const folks = (s, i, k) => { for (const [f, e] of s.p[i].team.map(f => [f, side(f)[k]])) if (e) free(s, i, e, f.c, f); };
/** The same for Keepsakes and Folk together. */
const all = (s, i, k) => { for (const c of s.p[i].keep.slice()) if (c.a[k]) free(s, i, c.a[k], c); folks(s, i, k); };
function light(s, i, n) { const q = s.p[i]; if (q.out || !q.dn && n) return; /* with no cards left you can't light any more, so every game ends */ q.L += n; log(s, { k: 'light', i, n }); for (const k of q.keep) if (k.a.onLight) free(s, i, k.a.onLight, k); folks(s, i, 'onLight'); }
function lose(s, j, n, by) { const q = s.p[j]; if (q.out || n <= 0) return; n = Math.min(n, q.L); q.L -= n; log(s, { k: 'lose', i: j, n, by });
  if (!q.L && q.dn) { const f = q.team.find(f => has(f, 'save')); if (f) { const n = side(f).save; log(s, { k: 'saved', i: j, c: f.c }); beat(s, j, f); light(s, j, n); } }
  if (!q.L) { q.out = s.turns + 1; q.team = q.team.filter(f => !f.c.token); q.disc.push(...q.team.map(f => f.c), ...q.keep, ...q.al); q.team = []; q.keep = []; q.al = []; log(s, { k: 'out', i: j }); const a = alive(s); if (a.length < 2) { s.over = true; s.winner = a.length ? a[0] : -1; } } }
const asleep = (s, i) => s.night || keeps(s.p[i], 'dreamy') > 0; // how this player's new Folk arrive
const fresh = (s, i, c) => ({ c, z: asleep(s, i), r: true, n: true, b: 0, s: 0, up: 0, id: s.nid++ });
/** Folk that are cards. They take up a space each; Little Moths don't, so there can be any number of them. */
export const folk = q => q.team.reduce((n, f) => n + !f.c.token, 0);
function arrive(s, i, c) { const q = s.p[i]; if (c.token || folk(q) < s.c.team) { q.team.push(fresh(s, i, c)); return true; } return false; }
function beat(s, i, f) { const q = s.p[i], k = q.team.indexOf(f); if (k < 0) return; q.team.splice(k, 1); if (!f.c.token) q.disc.push(f.c); log(s, { k: 'gone', i, id: f.id, c: f.c }); if (side(f).gone) free(s, i, side(f).gone, f.c); if (!f.c.token) all(s, i, 'onGone'); }
/** Turns one Folk over. Returns what happens because of it, so that at Nightfall everybody can turn over first. */
function turnOver(s, i, f) { const e = f.z ? f.c.z.wake : f.c.a.sleep; f.z = !f.z; log(s, { k: 'flip', i, id: f.id, c: f.c, z: f.z }); return () => { if (e) free(s, i, e, f.c, f); for (const k of s.p[i].keep) if (k.a.onFlip) free(s, i, k.a.onFlip, k); folks(s, i, 'onFlip'); }; }
const order = s => { const n = s.p.length; return [...Array(n)].map((_, k) => (s.turn + k) % n).filter(i => !s.p[i].out); };
/** Day becomes night or night becomes day: everyone's Folk turn to match, then Nightfall and Alarms. */
function sky(s, night) {
  if (s.night === night || s.hold !== null) return; s.night = night; log(s, { k: 'sky', night }); const then = [];
  for (const i of order(s)) if (night || !keeps(s.p[i], 'dreamy')) for (const f of s.p[i].team) if (f.z !== night) then.push(turnOver(s, i, f));
  for (const go of then) go();
  for (const i of order(s)) { const q = s.p[i]; const at = night ? 'nightfall' : 'daybreak'; for (const k of q.keep.slice()) if (k.a[at]) free(s, i, k.a[at], k);
    const due = q.al.filter(c => (c.at === 'night') === night); q.al = q.al.filter(c => !due.includes(c)); for (const c of due) { q.disc.push(c); for (let k = 0; k <= Math.min(1, keeps(q, 'echo')) && !q.out && !s.over; k++) { log(s, { k: 'ring', i, c }); free(s, i, c.a, c); folks(s, i, 'onRing'); } } }
}
// Effects that never need a choice, so they can happen at any time.
// c is the card it comes from, and f the Folk, if it is one.
function free(s, i, e, c, f) {
  const q = s.p[i]; if (q.out || s.over) return; const each = go => { for (const j of order(s)) if (j !== i && !s.over) go(s.p[j], j); }, tire = (j, f) => { f.r = false; f.s = 1; log(s, { k: 'tire', i: j, id: f.id, c: f.c }); };
  const top = (p, j) => p.team.reduce((b, f) => { const g = glow(s, j, f); return !b || g >= b[0] ? [g, f] : b; }, null)?.[1]; // a tie: the one that arrived last
  if (e.day) sky(s, false); if (e.night) sky(s, true);
  if (e.draw) draw(s, i, e.draw); if (e.light) light(s, i, e.light); if (e.hour) { q.h += e.hour; log(s, { k: 'hour', i, n: e.hour }); }
  if (e.pay) lose(s, i, e.pay, -1);
  if (e.dim) for (const j of order(s)) if (j !== i) lose(s, j, e.dim, i);
  if (e.moth) { let n = 0; for (let k = 0; k < e.moth; k++) if (arrive(s, i, MOTH)) n++; if (n) log(s, { k: 'moth', i, n }); }
  if (e.boostAll) { q.team.forEach(f => f.b += e.boostAll); log(s, { k: 'boostAll', i, n: e.boostAll }); }
  for (const [n, ok] of [[e.rescue || 0, c => c.folk], [e.recall || 0, c => c.type === 'moment']]) for (let m = n, k = q.disc.length - 1; m && k >= 0; k--) if (ok(q.disc[k])) { const c = q.disc.splice(k, 1)[0]; q.hand.push(c); log(s, { k: 'rescue', i, c }); m--; }
  if (e.ramp) for (let k = e.ramp; k-- && q.dn;) { q.time.push(q.deck[--q.dn]); if (!s.c.slow) q.h++; log(s, { k: 'ramp', i }); }
  if (e.swell && f && q.team.includes(f)) { f.up = (f.up || 0) + e.swell; log(s, { k: 'grow', i, id: f.id, c: f.c, n: e.swell }); }
  if (e.growAll) { q.team.forEach(f => f.up = (f.up || 0) + e.growAll); log(s, { k: 'growAll', i, n: e.growAll }); }
  if (e.lightTime) light(s, i, Math.min(e.lightTime, q.time.length)); if (e.dimMoth) { const n = Math.min(e.dimMoth, moths(q)); each((p, j) => lose(s, j, n, i)); }
  if (e.snatch) each((p, j) => { for (let k = e.snatch; k-- && p.hand.length;) { const r = rng(s.seed), n = (r() * p.hand.length) | 0; s.seed = (r() * 2 ** 31) | 0; const c = p.hand.splice(n, 1)[0]; p.disc.push(c); log(s, { k: 'snatch', i: j, c }); } });
  if (e.shrinkAll) each((p, j) => { p.team.forEach(f => f.b -= e.shrinkAll); if (p.team.length) log(s, { k: 'shrinkAll', i: j, n: e.shrinkAll }); });
  if (e.tireTop) each((p, j) => { const f = top(p, j); if (f) tire(j, f); }); if (e.tireAll) each((p, j) => { p.team.forEach(f => { f.r = false; f.s = 1; }); if (p.team.length) log(s, { k: 'tireAll', i: j }); });
  if (e.strongest) each((p, j) => { const f = top(p, j); if (f) beat(s, j, f); });
  if (e.hushSmall) { const hit = []; s.p.forEach((p, j) => p.team.forEach(f => glow(s, j, f) <= e.hushSmall && hit.push([j, f]))); hit.forEach(([j, f]) => beat(s, j, f)); }
  if (e.sweep) { const hit = []; for (const j of order(s)) if (j !== i) s.p[j].team.forEach(f => glow(s, j, f) <= e.sweep && hit.push([j, f])); hit.forEach(([j, f]) => beat(s, j, f)); }
  if (e.weakest) for (const j of order(s)) if (j !== i && s.p[j].team.length) { const T = s.p[j].team, g = T.map(f => glow(s, j, f)), m = Math.min(...g); beat(s, j, T[g.lastIndexOf(m)]); } // a tie: the one that arrived last
  if (e.rewind) for (const j of order(s)) { const p = s.p[j], T = p.team; if (!T.length) continue; p.team = []; let k = 0; for (const f of T) if (!f.c.token) { p.hand.push(f.c); k++; } log(s, { k: 'rewind', i: j, n: k, moths: T.some(f => f.c.token) }); }
  if (e.turnAll) for (const go of q.team.map(f => turnOver(s, i, f))) go();
  if (e.ready) { q.team.forEach(f => { f.r = true; f.s = 0; }); log(s, { k: 'ready', i }); }
  if (e.more) q.raided -= 1;
  if (e.tidy) for (const j of order(s)) if (j !== i && s.p[j].keep.length) { const c = s.p[j].keep.pop(); s.p[j].disc.push(c); log(s, { k: 'tidy', i: j, c }); }
  if (e.longDay) { sky(s, false); if (!s.over && !q.out) { s.hold = i; log(s, { k: 'hold', i }); } }
  if (e.again) { s.again = true; log(s, { k: 'again', i }); }
  // "If …, …": always the last part of a card
  if (e.lead && leads(s, i)) free(s, i, e.lead, c, f); if (e.behind && !leads(s, i)) free(s, i, e.behind, c, f); if (e.dark && s.night) free(s, i, e.dark, c, f); if (e.sunny && !s.night) free(s, i, e.sunny, c, f);
  if (e.fed) { const T = q.team.filter(f => f.c.token), m = T.find(f => !f.r) || T[T.length - 1]; if (m) { q.team.splice(q.team.indexOf(m), 1); log(s, { k: 'fed', i, id: m.id, c: m.c }); free(s, i, e.fed, c, f); } } // a tired one, if there is one
}

// ---------- choices ----------
const CHOICE = ['beat', 'flip', 'bounce', 'tire', 'boost', 'slip', 'drain', 'grow', 'beatTired', 'nap'];
export const effectOf = c => c.type === 'folk' ? c.a.arrive || c.z.arrive : c.type === 'moment' || c.type === 'dreamer' || c.type === 'time' ? c.a : null;
const live = (s, c) => c.type === 'folk' ? (asleep(s, s.cur) ? c.z : c.a).arrive : effectOf(c); // what will really happen if it's played now
/** What a card lets the deciding player choose: null, or { k, list: [{ i: player, id: Folk or undefined }] }. */
export function targets(s, card, i = s.cur) {
  const e = live(s, card); if (!e) return null; const k = CHOICE.find(k => e[k]); if (!k) return null; const out = [];
  s.p.forEach((q, j) => { if (q.out) return;
    if (k === 'drain') { if (j !== i) out.push({ i: j }); }
    else if (k === 'boost' || k === 'grow' ? j === i : k === 'flip' || k === 'bounce' || k === 'nap' ? true : j !== i) for (const f of q.team) if ((k !== 'beat' || glow(s, j, f) <= e.beat) && (k !== 'beatTired' || !f.r) && (j === i || !has(f, 'slippery'))) out.push({ i: j, id: f.id }); });
  return { k, list: out };
}
const must = c => c.type === 'moment' || c.type === 'dreamer'; // can't be used without somebody to choose
export function canPlay(s, c) {
  const q = s.p[s.cur], t = targets(s, c); if (s.chain ? !c.now : s.raid && !(s.raid.step === 'fight' && c.now)) return false; if (c.type === 'time') return !q.set; if (c.h > q.h) return false;
  return c.type === 'folk' ? folk(q) < s.c.team : c.type === 'keepsake' ? q.keep.length < s.c.keep : !(must(c) && t && !t.list.length) && !(c.type === 'moment' && c.a.night && s.hold !== null) && !((s.raid || s.chain) && Object.keys(c.a).length === 1 && (c.a.day && !s.night || c.a.night && s.night));
}
/** Any card can go face down as an hour, but only one card a turn can become an hour. */
export const canSet = s => !s.raid && !s.chain && !s.p[s.cur].set;
/** Can player i use their Dreamer right now? Once a round, at any time: on anybody's turn, and in a raid or as an answer when it's them being asked. */
export const powerOk = (s, i = s.cur) => { const q = s.p[i]; if (q.out || !q.pw || q.h < q.dr.h || s.over || s.deal || s.ahead || s.drop || (s.raid || s.chain) && i !== s.cur) return false; const t = targets(s, q.dr, i); return !(t && !t.list.length) && !(q.dr.a.night && (s.night || s.hold !== null)); };
/** Could their Dreamer change what's about to happen? Only then is it worth stopping to ask them. */
export function handy(s, i) {
  const c = s.cur; s.cur = i; const ok = !s.c.calm && powerOk(s); s.cur = c; if (!ok) return false; const e = s.p[i].dr.a, R = s.raid, up = e.boost || e.boostAll || e.grow, turn = e.flip || e.night;
  if (s.chain) { const x = s.chain.findLast(x => x.ask.includes(i)), y = x && (x.c.type === 'folk' ? { ...x.c.a.arrive, ...x.c.z.arrive } : x.c.a) || {}; return !!(up || turn) && !!(R || y.beat || y.sweep || y.hushSmall || y.slip || y.shrinkAll) || !!(e.slip && R) || !!(e.flip && y.flip) || !!(e.nap && y.beatTired); }
  if (R?.step === 'block') return !!(e.moth || turn && s.p[i].team.length || e.nap && s.p[i].team.some(f => !f.r && !isGuard(f)));
  return !!R && !!(up ? i === R.i || s.p[i].team.some(f => R.b[f.id]) : turn || e.slip);
}

// ---------- raids ----------
export const raiders = (s, i = s.cur) => s.p[i].team.filter(f => canRaid(s, i, f));
export const open = (s, j) => !s.raid && !s.chain && j !== s.cur && !s.p[j].out && raidsLeft(s.p[s.cur]) > 0;
/** Folk that could block a raid on player j: anyone who isn't tired, and every Guard. */
export const blockers = (s, j = s.cur) => s.p[j].team.filter(f => f.r || isGuard(f));
export const canBlock = (f, r) => !has(r, 'flutter') || has(f, 'flutter') || isGuard(f);
/** The Folk raiding player j. */
export const aimed = (s, j) => s.raid.ids.filter(id => s.raid.to[id] === j).map(id => s.p[s.raid.i].team.find(f => f.id === id)).filter(Boolean);
/** blocks: { blocker id: raider id }, for the player who is choosing. Why they aren't allowed, or null if they are. */
export function blockIssue(s, b) {
  const can = blockers(s), R = aimed(s, s.cur);
  for (const k in b) { const f = can.find(f => f.id === +k), r = R.find(x => x.id === b[k]); if (!f || !r) return 'That Folk can’t block.'; if (!canBlock(f, r)) return 'Only a Guard, or another Folk with Flutter, can block that one.'; }
  return can.some(f => isGuard(f) && !b[f.id] && R.some(r => canBlock(f, r))) ? 'Guards have to block.' : null;
}
/** How one lane turns out: g = raider's Glow, B = blockers' Glow. Returns { down, beaten: [index], over: Glow that gets through }. */
export function clash(g, B, heavy) {
  let left = g; const beaten = []; B.map((v, k) => [v, k]).sort((x, y) => x[0] - y[0]).forEach(([v, k]) => { if (left >= v) { left -= v; beaten.push(k); } else left = Math.min(left, 0); });
  return { down: B.length > 0 && B.reduce((x, y) => x + y, 0) >= g, beaten, over: B.length ? heavy && beaten.length === B.length ? left : 0 : g };
}
const hit = (s, j, n) => Math.max(0, n - keeps(s.p[j], 'shelter'));
/** What the raid looks like right now, lane by lane. j: whose home each raider is going for. */
export function lanes(s) {
  const { i, ids, to, b, was } = s.raid, q = s.p[i];
  return ids.map(id => q.team.find(f => f.id === id)).filter(Boolean).map(f => { const j = to[f.id], B = s.p[j].team.filter(x => b[x.id] === f.id), g = glow(s, i, f), v = B.map(x => glow(s, j, x)), r = clash(g, v, has(f, 'heavy')), held = !B.length && was?.includes(f.id); if (held && !has(f, 'heavy')) r.over = 0; return { f, j, g, B, v, ...r, dmg: r.over ? hit(s, j, r.over) : 0 }; });
}
function settle(s) { // everybody fights at once, wherever they are
  const { i, js } = s.raid, L = lanes(s), q = s.p[i], lost = js.filter(j => s.p[j].L && L.some(x => x.j === j && x.dmg));
  for (const j of js) s.p[j].hit++; log(s, { k: 'battle', i, js, lost, lanes: L.map(x => ({ j: x.j, a: { c: x.f.c, z: x.f.z, g: x.g, id: x.f.id }, b: x.B.map((f, k) => ({ c: f.c, z: f.z, g: x.v[k], id: f.id, down: x.beaten.includes(k) })), down: x.down, dmg: x.dmg, held: !x.B.length && !x.dmg })) });
  s.raid = null; s.cur = s.turn; const savers = j => s.p[j].team.filter(f => has(f, 'save')).length, saved = {}; // all the damage lands at once, so being saved ends it
  for (const x of L) for (const k of x.beaten) beat(s, x.j, x.B[k]); for (const x of L) if (x.down) beat(s, i, x.f);
  for (const x of L) if (x.dmg && !s.over) { const j = x.j, n = saved[j] ? 0 : Math.min(s.p[j].L, x.dmg), k = savers(j); lose(s, j, n, i); saved[j] ||= savers(j) < k; if (has(x.f, 'thief') && n) light(s, i, n); if (side(x.f).through) free(s, i, side(x.f).through, x.f.c, x.f); }
  if (q.out && !s.over) pass(s);
}
/** Could this player play a Surprise, or use their Dreamer to some effect, right now, in the raid that's under way or as an answer to the card that's waiting? */
export const canReact = (s, i) => { const c = s.cur; s.cur = i; const v = s.p[i].hand.some(x => x.now && canPlay(s, x)); s.cur = c; return v || handy(s, i); };
const party = R => [R.i, ...R.js], after = (R, i) => { const P = party(R); return P[(P.indexOf(i) + 1) % P.length]; }; // everyone in the raid, and who comes next
function react(s) { // Surprises: raider first, then everyone being raided, round and round until they all let it be
  for (;;) { const R = s.raid; if (!R || s.over) return; if (R.quiet >= party(R).length || !R.ids.some(id => s.p[R.i].team.some(f => f.id === id))) return settle(s); if (!party(R).includes(R.who)) R.who = R.i; s.cur = R.who; if (canReact(s, R.who)) return; R.quiet++; R.who = after(R, R.who); }
}
/** Asks the next raided player who has somebody to block with. Once they've all chosen, it's time for Surprises. */
function askBlocks(s) {
  const R = s.raid; while (R.left.length) { const j = R.left[0], F = aimed(s, j); if (blockers(s, j).some(f => F.some(r => canBlock(f, r))) || F.length && handy(s, j)) { s.cur = j; return; } R.left.shift(); }
  R.step = 'fight'; R.was = Object.values(R.b); for (const j of R.js.slice()) { const B = s.p[j].team.filter(f => R.b[f.id]); if (B.length) log(s, { k: 'blocks', i: j }); for (const f of B) { const e = side(f).blocks; if (e && s.p[j].team.includes(f)) free(s, j, e, f.c, f); } } if (!broken(s)) react(s);
}

// ---------- answering a card ----------
const FOLK = ['sweep', 'hushSmall', 'weakest', 'strongest', 'tireTop', 'tireAll', 'rewind'], STIR = ['boost', 'boostAll', 'grow', 'growAll', 'shrinkAll', 'slip', 'flip', 'turnAll', 'bounce', 'beat', 'beatTired', 'moth'];
/** Does a card that's waiting to happen touch player j: their Folk, their hand, the sky, or a raid they're in? Only then can they answer it. */
export function touches(s, x, j) {
  const c = s.cur; s.cur = x.i; const e = x.pw ? x.c.a : live(s, x.c); s.cur = c; if (!e || x.c.type === 'keepsake' || x.c.type === 'alarm' || j === x.i) return false;
  return !!((e.night && !s.night || (e.day || e.longDay) && s.night) && s.hold === null || x.tg?.id && x.tg.i === j || e.snatch || s.p[j].team.length && FOLK.some(k => e[k]) || s.raid && party(s.raid).includes(j) && (x.i === s.raid.i || j === s.raid.i) && STIR.some(k => e[k]));
}
/** A card is played, and waits while everyone it touches gets the chance to answer it. hold: nobody is asked. */
function put(s, x, hold) { const P = s.p.length; (s.chain ||= []).push(x); x.ask = hold ? [] : [...Array(P - 1)].map((_, k) => (x.i + 1 + k) % P).filter(j => !s.p[j].out && touches(s, x, j)); if (hold) for (const y of s.chain) y.ask = []; next(s, hold); }
/** Asks whoever can still answer, about the newest card first. When nobody wants to, it all happens, newest first. */
function next(s, hold) {
  const ch = s.chain; for (let k = ch.length - 1; k >= 0; k--) while (ch[k].ask.length) { if (canReact(s, ch[k].ask[0])) { s.cur = ch[k].ask[0]; ch[0].asked = true; return; } ch[k].ask.shift(); }
  const first = ch[0].i, told = ch[0].asked || ch.length > 1; while (ch.length && !s.over) happen(s, ch.pop(), told); for (const x of ch) if (!x.pw) s.p[x.i].disc.push(x.c); s.chain = null; if (s.over) { s.raid = null; s.cur = s.turn; return; }
  if (s.raid) { if (!broken(s)) { const R = s.raid; if (R.step === 'block') { R.ids = R.ids.filter(id => s.p[R.i].team.some(f => f.id === id)); if (R.ids.length) return askBlocks(s); s.raid = null; s.cur = s.turn; return; } R.quiet = 0; R.who = party(R).includes(first) ? after(R, first) : R.i; s.cur = R.who; if (!hold) react(s); } return; }
  s.cur = s.turn; if (s.p[s.turn].out) pass(s);
}
/** A card that was waiting does what it says. told: somebody could have answered, so check that it can still choose what it chose. */
function happen(s, x, told) {
  const { i, c, pw } = x, q = s.p[i]; let tg = x.tg; if (q.out) { if (!pw) q.disc.push(c); return; } s.cur = i; const e = pw ? c.a : live(s, c);
  if (told) { log(s, { k: 'happens', i, c, pw }); if (tg) { const T = targets(s, c); if (!T?.list.some(y => y.i === tg.i && y.id === tg.id)) { tg = null; log(s, { k: 'fizzle', i, c }); } } }
  if (!pw) { if (c.type === 'folk') { if (!arrive(s, i, c)) q.disc.push(c); } else if (c.type === 'keepsake') q.keep.push(c); else if (c.type === 'alarm') q.al.push(c); else q.disc.push(c); }
  resolve(s, i, e, tg); if (!pw && c.type === 'moment') all(s, i, 'onMoment');
}
/** What a card does, starting with whoever it chose. */
function resolve(s, i, e, x) {
  if (!e) return; const k = CHOICE.find(k => e[k]);
  if (k && x) { const o = s.p[x.i], f = o.team.find(f => f.id === x.id);
    if (k === 'drain') { const n = Math.min(e.drain, o.L); lose(s, x.i, n, i); light(s, i, n); } else if (f) {
      if (k === 'beat' || k === 'beatTired') beat(s, x.i, f); else if (k === 'grow') { f.up = (f.up || 0) + e.grow; log(s, { k: 'grow', i: x.i, id: f.id, c: f.c, n: e.grow }); } else if (k === 'flip') turnOver(s, x.i, f)(); else if (k === 'nap') { f.r = !f.r; f.s = 0; log(s, { k: 'nap', i: x.i, id: f.id, c: f.c, r: f.r }); } else if (k === 'tire') { f.r = false; f.s = 1; log(s, { k: 'tire', i: x.i, id: f.id, c: f.c }); } else if (k === 'boost') { f.b += e.boost; log(s, { k: 'boost', i: x.i, id: f.id, c: f.c, n: e.boost }); } else if (k === 'slip') { f.b -= e.slip; log(s, { k: 'boost', i: x.i, id: f.id, c: f.c, n: -e.slip }); }
      else { o.team.splice(o.team.indexOf(f), 1); if (!f.c.token) o.hand.push(f.c); log(s, { k: 'bounce', i: x.i, id: f.id, c: f.c }); } } }
  free(s, i, e);
}

// ---------- turns ----------
function begin(s, i, opening) {
  s.turn = s.cur = i; const q = s.p[i]; if (s.hold !== null && (s.hold === i || s.p[s.hold].out)) s.hold = null; log(s, { k: 'turn', i });
  q.h = q.time.length + q.x; q.x = 0; q.set = false; q.raided = 0; q.hit = 0; q.pw = true;
  for (const f of q.team) { f.n = false; if (f.s) f.s = 0; else f.r = true; }
  const first = s.fresh?.includes(i); if (first) s.fresh = s.fresh.filter(x => x !== i); // their first turn
  draw(s, i, opening || first && s.c.duo ? s.c.open : s.c.draw); if (s.over || q.out) return;
  for (const f of q.team.slice()) if (side(f).turn) free(s, i, side(f).turn, f.c, f); for (const k of q.keep) if (k.a.turn) free(s, i, k.a.turn, k);
}
function pass(s) {
  s.turns++; for (const p of s.p) for (const f of p.team) f.b = 0; if (s.over) return;
  if (s.again && !s.p[s.turn].out) { s.again = false; return begin(s, s.turn); } s.again = false;
  const n = s.p.length, was = s.turn; let round = false, i = was; do { i = (i + 1) % n; if (i === s.starter) round = true; } while (s.p[i].out); // out players are skipped, but the round still turns over
  if (round) { s.round++; s.turn = i; sky(s, !s.night); if (s.over) return; if (s.p[i].out) { s.turn = i; return pass(s); } }
  begin(s, i); if (!s.over && s.p[i].out) pass(s);
}

/** Older saved games knew only raids on one player. */
export const upgrade = s => { const R = s.raid; if (R && !R.to) { R.to = Object.fromEntries(R.ids.map(id => [id, R.j])); R.js = [R.j]; R.left = R.step === 'block' ? [R.j] : []; } s.chain ||= null; return s; };

const powers = s => { if (!powerOk(s)) return []; const t = targets(s, s.p[s.cur].dr); return t ? t.list.map(tg => ({ k: 'power', tg })) : [{ k: 'power' }]; };
/** Every sensible action for whoever is deciding. */
export function actions(s) {
  if (s.deal) return canSwap(s) ? [{ k: 'keep' }, { k: 'swap' }] : [{ k: 'keep' }];
  if (s.ahead) return [{ k: 'skip' }, ...early(s).map(i => ({ k: 'early', i }))];
  if (s.drop) return s.p[s.cur].hand.map((_, i) => ({ k: 'drop', i }));
  if (s.raid?.step === 'block' && !s.chain) return [{ k: 'block', b: autoBlock(s) }, { k: 'block', b: autoBlock(s, 0.3) }, { k: 'block', b: autoBlock(s, 3) }, ...(handy(s, s.cur) ? powers(s) : [])];
  const i = s.cur, q = s.p[i], out = [], seen = new Set();
  q.hand.forEach((c, k) => { if (seen.has(c.id)) return; seen.add(c.id); if (canPlay(s, c)) { const t = targets(s, c); if (t?.list.length) for (const tg of t.list) out.push({ k: 'play', i: k, tg }); else out.push({ k: 'play', i: k, tg: null }); } if (canSet(s) && c.type !== 'time') out.push({ k: 'set', i: k }); });
  if (s.raid || s.chain) return [{ k: 'pass' }, ...out, ...(handy(s, i) ? powers(s) : [])];
  out.push(...powers(s));
  if (raidsLeft(q)) { const go = raiders(s).map(f => [glow(s, i, f) + (has(f, 'flutter') ? 2 : 0), f.id]).filter(x => x[0] > 0).sort((x, y) => y[0] - x[0]).map(x => x[1]), fl = raiders(s).filter(f => has(f, 'flutter')).map(f => f.id);
    s.p.forEach((_, j) => { if (!open(s, j)) return; go.forEach((_, k) => out.push({ k: 'raid', j, ids: go.slice(0, k + 1) })); if (fl.length && fl.length < go.length) out.push({ k: 'raid', j, ids: fl }); });
    const foes = s.p.map((_, j) => j).filter(j => open(s, j)); if (foes.length > 1 && go.length > 1) foes.forEach((_, n) => out.push({ k: 'raid', to: Object.fromEntries(go.map((id, k) => [id, foes[(k + n) % foes.length]])) })); } // somebody for everybody
  out.push({ k: 'end' }); return out;
}
/** If the raider or everybody they're raiding is out, or the game is over, there's no raid any more. Raiders on their way to somebody who's out do nothing. */
function broken(s) {
  const R = s.raid; if (!s.over && !s.p[R.i].out) { R.js = R.js.filter(j => !s.p[j].out); R.left = R.left.filter(j => !s.p[j].out); R.ids = R.ids.filter(id => !s.p[R.to[id]].out); if (R.js.length) return false; }
  s.raid = null; s.cur = s.turn; if (!s.over && s.p[s.turn].out) pass(s); return true;
}
/** Carry out an action. a.tg: { i, id } chosen target, or null for nobody. */
export function apply(s, a) {
  const i = s.cur, q = s.p[i];
  if (a.k === 'play') {
    const c = q.hand[a.i], tg = a.tg || null; q.hand.splice(a.i, 1); q.h -= c.h; log(s, { k: 'play', i, c, tg: tg?.id, to: tg?.i, n: s.chain?.length || 0 });
    if (c.type === 'time') { const e = live(s, c); q.time.push(c); q.set = true; q.h++; resolve(s, i, e, tg); all(s, i, 'onTime'); if (!s.over && s.p[s.turn].out) pass(s); } else put(s, { i, c, tg }, a.hold);
  } else if (a.k === 'set') { const c = q.hand.splice(a.i, 1)[0]; q.time.push(c); q.set = true; if (!s.c.slow) q.h++; log(s, { k: 'set', i }); all(s, i, 'onTime'); } // it only starts to count next turn: that's why Time cards are worth having
  else if (a.k === 'power') { const i = a.i ?? s.cur, q = s.p[i]; q.pw = false; q.h -= q.dr.h; log(s, { k: 'power', i, c: q.dr, tg: a.tg?.id, to: a.tg?.i, n: s.chain?.length || 0 }); put(s, { i, c: q.dr, tg: a.tg || null, pw: true }, a.hold); } // a.i: somebody else, stepping in on this player's turn
  else if (a.k === 'raid') { // to: { Folk id: who it raids }. ids and j: all of them raid the same player
    const to = a.to ? { ...a.to } : Object.fromEntries(a.ids.map(id => [id, a.j])), ids = a.to ? Object.keys(to).map(Number) : a.ids.slice(), F = ids.map(id => q.team.find(f => f.id === id)), js = order(s).filter(j => j !== i && ids.some(id => to[id] === j));
    q.raided++; s.raid = { i, ids, to, js, left: js.slice(), b: {}, step: 'block', who: i, quiet: 0 }; log(s, { k: 'raid', i, js: js.slice() });
    for (const f of F) if (!has(f, 'restless')) f.r = false;
    all(s, i, 'onRaid'); for (const f of F) { const e = side(f).raids; if (e && q.team.includes(f)) free(s, i, e, f.c, f); } for (const j of js) { const t = s.p[j].out ? 0 : keeps(s.p[j], 'thorns'); if (t && !s.over) lose(s, i, t, j); } if (broken(s)) return s;
    s.raid.ids = s.raid.ids.filter(id => q.team.some(f => f.id === id)); if (!s.raid.ids.length) { s.raid = null; return s; } // Cobwebs can put out the last lantern of a raider who then saves you
    askBlocks(s); }
  else if (a.k === 'block') { Object.assign(s.raid.b, a.b); s.raid.left.shift(); askBlocks(s); }
  else if (a.k === 'pass' && s.chain) { if (a.hold) for (const x of s.chain) x.ask = []; else s.chain.findLast(x => x.ask.length).ask.shift(); next(s, a.hold); }
  else if (a.k === 'pass') { const R = s.raid; R.quiet++; R.who = after(R, i); react(s); }
  else if (a.k === 'swap') swap(s, i);
  else if (a.k === 'keep') { log(s, { k: 'keep', i, n: q.hand.length }); const D = s.deal; D.left.shift(); if (D.left.length) s.cur = D.left[0]; else { s.deal = null; s.ahead = s.c.duo ? (s.c.who || [1]).map(z => (s.starter + z) % s.p.length) : []; offer(s); } }
  else if (a.k === 'early' || a.k === 'skip') { s.ahead = Array.isArray(s.ahead) ? s.ahead.slice(1) : []; if (a.k === 'early') { const c = q.hand.splice(a.i, 1)[0]; q.time.push(c); log(s, { k: 'early', i, c }); free(s, i, c.a); } offer(s); }
  else if (a.k === 'drop') { const c = q.hand.splice(a.i, 1)[0]; q.disc.push(c); log(s, { k: 'drop', i, c }); if (!--s.drop) pass(s); }
  else if ((s.drop = Math.max(0, q.hand.length - limit(s, i))) === 0) pass(s); // too many cards: choose which to discard before the turn is over
}

// ---------- judging Folk, for the computer players ----------
const GOOD = { guard: .3, flutter: .7, quick: .1, heavy: .5, restless: .5, thief: .7, crowd: 1.2, aura: 1.6, twice: 1.2, slippery: .5, guardBright: .8 }, per = e => (e.light || 0) * .45 + (e.draw || 0) * 1.6 + (e.hour || 0) * .9 + (e.moth || 0) * 1.4 + (e.dim || 0) * .6 + (e.weakest || 0) * 2.2 + (e.boostAll || 0) * .6 + (e.sweep || 0) * 1.1 + (e.rescue || 0) * 1.2 + (e.recall || 0) * 1.2 + (e.ramp || 0) * 1.6 + (e.swell || 0) * .42 + (e.growAll || 0) * 1.6 + (e.lightTime || 0) * .35 + (e.dimMoth || 0) * .3 + (e.snatch || 0) * 1.1 + (e.shrinkAll || 0) * .4 + (e.tireTop || 0) * .9 + (e.tireAll || 0) * 2 + (e.strongest || 0) * 3.5
  + (e.lead ? per(e.lead) * .55 : 0) + (e.behind ? per(e.behind) * .5 : 0) + (e.dark ? per(e.dark) * .5 : 0) + (e.sunny ? per(e.sunny) * .5 : 0) + (e.fed ? Math.max(0, per(e.fed) - 1.2) * .7 : 0);
export const effectWorth = per;
/** Roughly what a Folk is worth on the table, in cards. Both sides count, the one that's up a little more. */
export function worth(s, i, f) {
  const c = f.c, one = (x, g) => { let v = g * .42; for (const k in GOOD) if (x[k]) v += GOOD[k]; if (x.turn) v += per(x.turn) * 1.6; if (x.through) v += per(x.through) * .8; if (x.gone) v -= per(x.gone) * .5; if (x.sleep || x.wake) v += .3 + per(x.sleep || x.wake) * .4; if (x.save) v += 2; if (x.mothBright) v += 1.2; if (x.wings) v += 1.4; if (x.onLight) v += per(x.onLight); if (x.onRing) v += per(x.onRing) * .4; if (x.onFlip) v += per(x.onFlip) * 2; if (x.raids) v += per(x.raids) * 1.1; if (x.blocks) v += per(x.blocks) * .5; if (x.onMoment) v += per(x.onMoment) * .9; if (x.onTime) v += per(x.onTime) * 1.2; if (x.onGone) v += per(x.onGone) * .8; if (x.perTime) v += .3; return v; };
  return .3 + .6 * one(side(f), glow(s, i, f) - f.b) + .4 * one(f.z ? c.a : c.z, f.z ? c.w : c.d);
}
export const lifeWorth = L => L <= 0 ? -12 : 5.5 * Math.sqrt(L);
/** Sensible blocks for the defender. care: how much lanterns matter compared with Folk. */
export function autoBlock(s, care = 1) {
  const { i, to } = s.raid, j = s.cur, ids = s.raid.ids.filter(id => to[id] === j), q = s.p[i], o = s.p[j], R = ids.map(id => { const f = q.team.find(f => f.id === id); return { f, g: glow(s, i, f), w: worth(s, i, f), heavy: has(f, 'heavy') }; }), B = blockers(s).map(f => ({ f, v: glow(s, j, f), w: worth(s, j, f), at: -1 }));
  const score = () => { let v = 0, dmg = 0; R.forEach((r, k) => { const X = B.filter(b => b.at === k), z = clash(r.g, X.map(b => b.v), r.heavy); if (z.down) v += r.w; for (const n of z.beaten) v -= X[n].w; if (z.over) dmg += hit(s, j, z.over); }); return v + care * lifeWorth(o.L - dmg) * (o.L - dmg <= 4 ? 1 : 1); };
  let cur = score(); const move = only => { let best = null, bv = only ? -1e9 : cur + 1e-6; for (const b of B) { if (only && (b.at >= 0 || !isGuard(b.f))) continue; const was = b.at; for (let k = only ? 0 : isGuard(b.f) ? 0 : -1; k < R.length; k++) { if (k === was || k >= 0 && !canBlock(b.f, R[k].f)) continue; b.at = k; const v = score(); if (v > bv) { bv = v; best = [b, k]; } } b.at = was; } if (best) { best[0].at = best[1]; cur = bv; } return !!best; };
  while (move(true)); for (let k = 0; k < 14 && move(false); k++);
  // two weaker Folk together can stop what neither could alone
  for (let k = 0; k < R.length; k++) { const free = B.filter(b => b.at < 0 && canBlock(b.f, R[k].f)); for (let x = 0; x < free.length; x++) for (let y = x + 1; y < free.length; y++) { if (free[x].at >= 0 || free[y].at >= 0) continue; free[x].at = free[y].at = k; const v = score(); if (v > cur + 1e-6) cur = v; else free[x].at = free[y].at = -1; } }
  return Object.fromEntries(B.filter(b => b.at >= 0).map(b => [b.f.id, R[b.at].f.id]));
}
