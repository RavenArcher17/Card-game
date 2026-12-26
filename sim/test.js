// node sim/test.js : rule integrity, paper-playability, the lesson and packs.
import assert from 'node:assert';
import * as E from '../app/js/engine.js';
import * as L from '../app/js/lesson.js';
import { ALL, CARDS, DREAMERS, CARD, STARTERS, rules, deckIssues, openPack } from '../app/js/cards.js';
import { art } from '../app/js/art.js';
const fams = Object.keys(STARTERS), deck = k => ({ dreamer: CARD[STARTERS[k].dreamer], cards: STARTERS[k].cards.map(x => CARD[x]) });

// ---- Card pool: unique, drawn, short, and only effects that work on paper.
assert.equal(new Set(ALL.map(c => c.id)).size, ALL.length);
const NOCHOICE = ['draw', 'light', 'back', 'pushAll', 'wakeAll', 'readyAll', 'hushSmall', 'hushBest', 'everyoneWakes'], CHOICE = ['lull', 'wake', 'doze', 'ready', 'push', 'steal'];
const only = (o, ok, id) => Object.entries(o || {}).forEach(([k, v]) => assert(ok.includes(k) && (typeof v === 'object' || Number.isInteger(v)), `${id}: ${k}`));
for (const c of ALL) {
  const own = [...NOCHOICE, ...CHOICE], when = ['sleep', 'midnight', 'raid', 'rob', 'gone', 'onSleep']; // these can happen on someone else's turn, so must never need a choice
  if (c.folk) { only(c.a, ['arrive', 'sleep', 'midnight', 'raid', 'rob', 'guard', 'early', 'burglar', 'aura', 'crowd', 'alone', 'nap'], c.id); only(c.z, ['midnight', 'gone', 'guard', 'walk', 'rise', 'aura', 'burglar'], c.id); only(c.a.arrive, own, c.id); assert(c.w >= 0 && c.d >= 0); }
  if (c.type === 'moment' || c.type === 'dreamer') only(c.a, [...own, 'ifTeam'], c.id);
  if (c.type === 'keepsake') only(c.a, ['midnight', 'bright', 'onSleep', 'easy', 'swift', 'smallBlock', 'smallBright', 'toll'], c.id);
  if (c.type === 'alarm') { only(c.a, NOCHOICE, c.id); assert(c.after >= 1 && c.after <= 11, 'fits on a clock face'); }
  for (const h of [c.a, c.z || {}]) { for (const k of when) only(h[k], NOCHOICE, c.id); const e = [h, ...Object.values(h).filter(v => typeof v === 'object')]; e.forEach(x => assert(CHOICE.filter(k => x[k] && !(x === h && c.folk)).length <= 1, c.id + ' asks for two choices')); }
  const t = rules(c); for (const half of [t.top, t.dream]) assert(half.map(x => x.join(' ')).join(' ').length <= 95 && !half.some(x => /undefined/.test(x)), c.id + ' text too long');
  if (c.type !== 'folk') assert(t.top.length); if (c.folk) assert.equal(Object.keys(c.a).length + Object.keys(c.z).length, t.top.length + t.dream.length, c.id + ' has an ability with no text');
  assert(c.h >= 1 && c.h <= 6); assert(art(c, false).length > 300 && !/undefined|NaN/.test(art(c, true)), c.id + ' art');
}
for (const k of fams) assert.deepEqual(deckIssues(STARTERS[k]), [], k);
assert(deckIssues({ ...STARTERS.lamp, dreamer: null }).length && deckIssues({ ...STARTERS.lamp, cards: STARTERS.lamp.cards.slice(1) }).length);

// ---- Random games with every card and 2 to 4 players.
const strip = s => JSON.stringify({ ...s, ev: 0 });
for (let g = 0; g < 1500; g++) {
  const r = E.rng(g), n = 2 + g % 3, pick = a => a[(r() * a.length) | 0], D = [...Array(n)].map(() => r() < .3 ? deck(pick(fams)) : { dreamer: pick(DREAMERS), cards: [...openPack(r), ...openPack(r)].map(x => CARD[x.id]) }), first = g % n, s = E.newGame(D, r, { first }); let steps = 0;
  assert.equal(s.cur, first); if (g % 3 === 0) s.ev = [];
  while (!s.over) {
    const deep = g % 5 === 0, i = s.cur, low = Math.min(...s.p.map(q => q.t)), L0 = s.p.reduce((a, q) => a + q.L, 0); if (!s.raid) assert.equal(s.p[i].t, low, 'whoever is furthest behind acts'); else assert.equal(i, s.raid.j, 'the defender chooses'); assert(s.raid || s.p.every((q, j) => q.t > low || j === i || q.wait > s.p[i].wait), 'ties go to whoever waited longest');
    const a = E.actions(s), x = { ...pick(a) }, c = E.clone(s), before = deep && strip(s); const card = x.k === 'play' ? s.p[i].hand[x.i] : x.k === 'power' ? s.p[i].dr : null;
    if (card && r() < .7) { const t = E.targets(s, card); if (t) x.tg = t.list.length ? pick(t.list) : null; }
    if (x.k === 'raid') { assert(E.open(s, x.j) && s.p[i].day >= 1 && x.ids.length && x.ids.every(id => E.canRaid(s.p[i].team.find(f => f.id === id)))); if (r() < .5) x.ids = x.ids.filter((_, k) => !k || r() < .5); }
    if (x.k === 'block') { assert.equal(E.blockIssue(s, x.b), null, 'the computer only makes legal blocks'); if (r() < .6) { const b = {}; for (const id of s.raid.ids) if (r() < .7) b[id] = pick(E.blockers(s)).id; if (!E.blockIssue(s, b)) x.b = b; } } // now and then, any legal block at all
    if (deep) { E.apply(c, x); assert.equal(strip(s), before, 'a clone must not leak'); } E.apply(s, x); if (deep) assert.equal(strip(c), strip(s), 'same action, same result'); assert(++steps < 1500, 'game never ends');
    for (const q of s.p) { assert(q.t >= 0 && q.L >= 0 && q.hand.length <= 9 && q.dn >= 0 && q.team.length <= 6 && q.keep.length <= 3); assert.equal(q.hand.length + q.dn + q.disc.length + q.team.length + q.keep.length, 24, 'no card is lost or copied'); }
    if (x.k === 'raid' || x.k === 'block') assert(s.p.reduce((a, q) => a + q.L, 0) >= L0, 'stealing moves lanterns, never loses them');
  }
  assert(s.winner === -1 || s.p[s.winner].L === Math.max(...s.p.map(q => q.L)) || s.p[s.winner].L >= s.c.goal);
}

// ---- Particular rules.
const F = (h, w, d, a = {}, z = {}) => ({ id: `x${h}${w}${d}`, name: 'x', type: 'folk', folk: true, h, w, d, a, z }), blank = { type: 'dreamer', a: { draw: 1 }, h: 1 };
const table = (...teams) => { const s = E.newGame(teams.map(() => ({ dreamer: blank, cards: Array(24).fill(F(1, 1, 1)) })), E.rng(1)); teams.forEach((t, i) => s.p[i].team = t.map(([c, z, r = true]) => ({ c, z: !!z, r, id: s.nid++ }))); return s; };
const day1 = s => { s.p.forEach(q => { q.day = 1; q.t = 12; }); return s; }, id = (s, i, k) => s.p[i].team[k].id, raid = (s, j, ...k) => E.apply(s, { k: 'raid', j, ids: k.map(k => id(s, 0, k)) }), block = (s, ...p) => { const b = Object.fromEntries(p.map(([x, y]) => [id(s, 0, x), id(s, 1, y)])), w = E.blockIssue(s, b); if (!w) E.apply(s, { k: 'block', b }); return w; };
{ const s = table([[F(2, 4, 1)]], []); assert(!E.open(s, 1), 'nobody raids before their first Midnight'); day1(s); assert(E.open(s, 1)); raid(s, 1, 0); assert.deepEqual(s.p.map(q => [q.L, q.t]), [[11, 13], [9, 10]], 'no blockers: a lantern is stolen, and 2 hours come back'); assert(!s.raid && !s.p[0].team[0].r); assert.equal(s.p[1].hand.length, 6); }
{ const s = day1(table([[F(2, 4, 1)], [F(2, 2, 1)], [F(1, 1, 1)]], [[F(1, 3, 2)], [F(1, 9, 9), 0, false]])); raid(s, 1, 0, 1, 2); assert.equal(s.cur, 1); assert.equal(E.blockers(s).length, 1, 'tired Folk can’t block'); assert(block(s, [0, 0], [1, 0]), 'one raider each'); assert.equal(block(s, [1, 0]), null); assert.equal(s.p[0].L, 12); assert(s.p[0].team[1].z && !s.p[1].team[0].z, '3 beats 2'); assert(s.p[1].shut); }
{ const s = day1(table([[F(2, 4, 1)], [F(2, 2, 1)]], [[F(1, 4, 2, { guard: 1 }), 0, false], [F(1, 1, 1)]])); raid(s, 1, 0, 1); assert(block(s, [0, 1]), 'a Guard has to block'); assert.equal(block(s, [0, 0], [1, 0]), null, 'even tired, and two at once'); assert(s.p[0].team.every(f => f.z) && s.p[1].team[0].z, 'a tie beats both'); assert.deepEqual(s.p.map(q => q.L), [10, 10]); }
{ const s = day1(table([[F(2, 4, 1)]], [[F(1, 9, 3), 1]])); raid(s, 1, 0); block(s, [0, 0]); assert.equal(s.p[1].team.length, 0, 'a beaten dreamer is gone'); }
{ const s = day1(table([[F(2, 4, 3, {}, { walk: 1 }), 1]], [[F(1, 9, 3)]])); raid(s, 1, 0); block(s, [0, 0]); assert(!s.p[0].team[0].z, 'a beaten sleepwalker wakes up'); }
{ const s = day1(table([[F(2, 4, 1)], [F(2, 4, 1)]], [], [])); s.p[0].L = 15; s.p[1].t = 20; raid(s, 1, 0, 1); assert(s.p[0].L === 17 && !s.over && s.cur === 2, 'rivals get a chance first'); E.apply(s, { k: 'rest' }); assert(s.over && s.winner === 0, 'still there when the next turn starts'); }
{ const s = day1(table(Array(5).fill([F(1, 1, 1)]), [])); raid(s, 1, 0, 1, 2, 3, 4); assert.equal(s.p[0].L, 13, 'three lanterns at most'); }
{ const s = table([[F(1, 1, 1), 0, false]], []); E.apply(s, { k: 'rest' }); assert(s.p[0].t === 2 && s.p[0].team[0].r); }
{ const s = table([[F(1, 1, 1), 0, false]], []); s.p[0].t = 11; s.p[1].t = 11; const h = s.p[0].hand.length; E.apply(s, { k: 'rest' }); assert.equal(s.p[0].day, 1); assert(s.p[0].team[0].r); assert.equal(s.p[0].hand.length, h + 4); }
{ const s = table([[F(1, 1, 1)], [F(1, 1, 1)]], []); s.p[0].hand = [CARD.overwound]; E.apply(s, { k: 'play', i: 0 }); assert.equal(s.al[0].at, 5); s.p[0].t = 5; s.p[1].t = 4; s.cur = 1; E.apply(s, { k: 'rest' }); assert.equal(s.al.length, 0); assert.equal(s.p[1].t, 9, 'an alarm rings once everyone reaches it'); }
{ const s = table([[F(1, 3, 1), 0], [F(1, 1, 1, {}, { aura: 2 }), 1], [F(1, 1, 1, { crowd: 1 }), 0]], []); assert.deepEqual(s.p[0].team.map(f => E.glow(s, 0, f)), [5, 1, 5]); }

// ---- The lesson: replay it and check that what it says is true.
{ const s = E.newGame(L.DECKS.map(d => ({ dreamer: CARD[d.dreamer], cards: d.cards })), E.rng(3)); s.p.forEach((q, i) => { q.hand = L.HANDS[i].slice(); q.deck = L.DECKS[i].cards.slice(); q.dn = q.deck.length; q.t = L.START; }); const script = L.RIVAL.slice(), f = (i, id) => s.p[i].team.find(x => x.c.id === id);
  for (const st of L.STEPS) { if (st.mine || st.tap) while (s.cur === 1) { assert(script.length, st.t + ': the rival has nothing left to do'); E.apply(s, L.act(script.shift(), s)); } const m = st.at?.match(/^#folk:(\d):(.+)$/); if (m) assert(f(+m[1], m[2]), st.t); if (!st.tap) continue;
    assert.equal(st.tap.length, st.say.length); const [k, ...v] = st.tap[0].split(':'); if (k === '#card') { const i = s.p[0].hand.findIndex(c => c.id === v[0]); assert(i >= 0, st.t); E.apply(s, { k: 'play', i }); } else if (k === '#g-rest') E.apply(s, { k: 'rest' }); else if (k === '#block') { const b = { [s.raid.ids[0]]: f(0, v[0]).id }; assert.equal(E.blockIssue(s, b), null); assert.equal(E.glow(s, 0, f(0, v[0])), 5); assert.equal(E.glow(s, 1, s.p[1].team.find(x => x.id === s.raid.ids[0])), 4); E.apply(s, { k: 'block', b }); assert(f(1, 'silk-cousins').z); }
    else { const ids = st.tap.slice(0, -1).map(t => f(0, t.split(':')[2]).id); assert(E.open(s, 1) && s.p[0].team.every(E.canRaid)); E.apply(s, { k: 'raid', ids, j: 1 }); assert.equal(s.cur, 1); const a = L.act(script.shift(), s); assert.equal(E.blockIssue(s, a.b), null); E.apply(s, a); assert(f(1, 'porch-sitter').z); assert.deepEqual(s.p.map(q => q.L), [11, 9]); }
    if (st.t === 'Bring someone home') assert.deepEqual(s.p.map(q => q.t), [10, 8]); if (st.t === 'Your turn again') assert.equal(s.p[0].t, 12); if (st.t === 'Get everyone ready') { assert.deepEqual(s.p.map(q => q.L), [10, 10]); assert.equal(s.p[0].t, 13); } }
  assert.equal(script.length, 0); }

for (let g = 0; g < 2000; g++) { const p = openPack(E.rng(g)), c = p.map(x => CARD[x.id]), k = r => c.slice(0, 11).filter(x => x.r === r).length;
  assert.equal(new Set(p.map(x => x.id)).size, 12); assert.deepEqual([k('c'), k('u'), k('r')], [7, 3, 1]); assert(c.filter(x => x.h <= 2).length >= 4 && c.filter(x => x.folk).length >= 7 && c.every(x => x.type !== 'dreamer')); }
console.log('ok', CARDS.length, 'cards and', DREAMERS.length, 'Dreamers');
