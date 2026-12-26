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
  if (c.folk) { only(c.a, ['arrive', 'sleep', 'midnight', 'raid', 'rob', 'guard', 'early', 'burglar', 'aura', 'crowd', 'alone', 'nap'], c.id); only(c.z, ['midnight', 'gone', 'guard', 'walk', 'rise', 'aura'], c.id); only(c.a.arrive, own, c.id); assert(c.w >= 0 && c.d >= 0); }
  if (c.type === 'moment' || c.type === 'dreamer') only(c.a, [...own, 'ifTeam'], c.id);
  if (c.type === 'keepsake') only(c.a, ['midnight', 'bright', 'onSleep', 'easy', 'swift', 'smallEarly', 'smallBright', 'toll'], c.id);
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
    const deep = g % 5 === 0, i = s.cur, low = Math.min(...s.p.map(q => q.t)), L0 = s.p.reduce((a, q) => a + q.L, 0); assert.equal(s.p[i].t, low, 'whoever is furthest behind acts'); assert(s.p.every((q, j) => q.t > low || j === i || q.wait > s.p[i].wait), 'ties go to whoever waited longest');
    const a = E.actions(s), x = { ...pick(a) }, c = E.clone(s), before = deep && strip(s); const card = x.k === 'play' ? s.p[i].hand[x.i] : x.k === 'power' ? s.p[i].dr : null;
    if (card && r() < .7) { const t = E.targets(s, card); if (t) x.tg = t.list.length ? pick(t.list) : null; }
    if (x.k === 'raid') { const R = E.raidable(s, x.j); assert(x.x ? R.ids.includes(x.x) : R.home); }
    if (deep) { E.apply(c, x); assert.equal(strip(s), before, 'a clone must not leak'); } E.apply(s, x); if (deep) assert.equal(strip(c), strip(s), 'same action, same result'); assert(++steps < 1500, 'game never ends');
    for (const q of s.p) { assert(q.t >= 0 && q.L >= 0 && q.hand.length <= 9 && q.dn >= 0 && q.team.length <= 6 && q.keep.length <= 3); assert.equal(q.hand.length + q.dn + q.disc.length + q.team.length + q.keep.length, 24, 'no card is lost or copied'); }
    if (x.k === 'raid') assert(s.p.reduce((a, q) => a + q.L, 0) >= L0, 'stealing moves lanterns, never loses them');
  }
  assert(s.winner === -1 || s.p[s.winner].L === Math.max(...s.p.map(q => q.L)));
}

// ---- Particular rules.
const F = (h, w, d, a = {}, z = {}) => ({ id: `x${h}${w}${d}`, name: 'x', type: 'folk', folk: true, h, w, d, a, z }), blank = { type: 'dreamer', a: { draw: 1 }, h: 1 };
const table = (...teams) => { const s = E.newGame(teams.map(() => ({ dreamer: blank, cards: Array(24).fill(F(1, 1, 1)) })), E.rng(1)); teams.forEach((t, i) => s.p[i].team = t.map(([c, z, r = true]) => ({ c, z: !!z, r, id: s.nid++ }))); return s; }, raid = (s, f, j, x) => E.apply(s, { k: 'raid', id: s.p[s.cur].team[f].id, j, x: x === undefined ? undefined : s.p[j].team[x].id });
{ const s = table([[F(2, 4, 1)]], [[F(1, 3, 2)], [F(1, 1, 5, { guard: 1 })]]); assert.equal(E.raidable(s, 1).home, false); assert.equal(E.raidable(s, 1).ids.length, 1, 'only the Guard can be fought'); raid(s, 0, 1, 1); assert(s.p[1].team[1].z); assert.equal(s.p[0].t, 1); assert(!s.p[0].team[0].r); assert(E.raidable(s, 1).home, 'its dreaming half is not a Guard'); }
{ const s = table([[F(2, 4, 1)]], [[F(1, 4, 2), 0]]); raid(s, 0, 1, 0); assert(s.p[0].team[0].z && s.p[1].team[0].z, 'a tie beats both'); }
{ const s = table([[F(2, 4, 1)]], [[F(1, 9, 3), 1]]); raid(s, 0, 1, 0); assert.equal(s.p[1].team.length, 0, 'a beaten dreamer is gone'); }
{ const s = table([[F(2, 4, 1)], [F(2, 4, 1)]], [], []); s.p[1].t = 5; raid(s, 0, 1); assert.deepEqual(s.p.map(q => q.L), [6, 4, 5]); assert.equal(s.p[1].t, 4, 'the robbed player gets an hour back'); assert(!E.raidable(s, 1).home && E.raidable(s, 2).home, 'shutters'); }
{ const s = table([[F(1, 1, 1), 0, false]], []); s.p[0].t = 11; s.p[1].t = 11; const h = s.p[0].hand.length; E.apply(s, { k: 'rest' }); assert.equal(s.p[0].day, 1); assert(s.p[0].team[0].r); assert.equal(s.p[0].hand.length, h + 4); }
{ const s = table([[F(1, 1, 1)], [F(1, 1, 1)]], []); s.p[0].hand = [CARD.overwound]; E.apply(s, { k: 'play', i: 0 }); assert.equal(s.al[0].at, 5); s.p[0].t = 5; s.p[1].t = 4; s.cur = 1; E.apply(s, { k: 'rest' }); assert.equal(s.al.length, 0); assert.equal(s.p[1].t, 8, 'an alarm rings once everyone reaches it'); }
{ const s = table([[F(1, 3, 1), 0], [F(1, 1, 1, {}, { aura: 2 }), 1], [F(1, 1, 1, { crowd: 1 }), 0]], []); assert.deepEqual(s.p[0].team.map(f => E.glow(s, 0, f)), [5, 1, 5]); }

// ---- The lesson: replay it and check that what it says is true.
{ const s = E.newGame(L.DECKS.map(d => ({ dreamer: CARD[d.dreamer], cards: d.cards })), E.rng(3)); s.p.forEach((q, i) => { q.hand = L.HANDS[i].slice(); q.deck = L.DECKS[i].cards.slice(); q.dn = q.deck.length; q.t = L.START; }); const script = L.RIVAL.slice(), f = (i, id) => s.p[i].team.find(x => x.c.id === id);
  for (const st of L.STEPS) { if (st.mine || st.tap) while (s.cur === 1) { assert(script.length, st.t + ': the rival has nothing left to do'); E.apply(s, L.act(script.shift(), s)); } const m = st.at?.match(/^#folk:(\d):(.+)$/); if (m) assert(f(+m[1], m[2]), st.t); if (!st.tap) continue;
    assert.equal(st.tap.length, st.say.length); const [k, ...v] = st.tap[0].split(':'); if (k === '#card') { const i = s.p[0].hand.findIndex(c => c.id === v[0]); assert(i >= 0, st.t); E.apply(s, { k: 'play', i }); } else { const me = f(0, v[1]); assert(E.canRaid(me), st.t); const [k2, j, id] = st.tap[1].split(':'); if (k2 === '#home') { assert(E.raidable(s, 1).home); E.apply(s, { k: 'raid', id: me.id, j: +j }); } else { const e = f(+j, id); assert(E.glow(s, 0, me) > E.glow(s, 1, e), st.t); E.apply(s, { k: 'raid', id: me.id, j: +j, x: e.id }); } }
    if (st.t === 'Bring someone home') assert.deepEqual(s.p.map(q => q.t), [10, 8]); if (st.t === 'Your turn again') assert.equal(s.p[0].t, 12); if (st.t === 'Steal it back') assert.deepEqual(s.p.map(q => q.L), [5, 5]); }
  assert.equal(script.length, 0); }

for (let g = 0; g < 2000; g++) { const p = openPack(E.rng(g)), c = p.map(x => CARD[x.id]), k = r => c.slice(0, 11).filter(x => x.r === r).length;
  assert.equal(new Set(p.map(x => x.id)).size, 12); assert.deepEqual([k('c'), k('u'), k('r')], [7, 3, 1]); assert(c.filter(x => x.h <= 2).length >= 4 && c.filter(x => x.folk).length >= 7 && c.every(x => x.type !== 'dreamer')); }
console.log('ok', CARDS.length, 'cards and', DREAMERS.length, 'Dreamers');
