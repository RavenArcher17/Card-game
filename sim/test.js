// node sim/test.js : rule integrity, paper-playability and packs.
import assert from 'node:assert';
import * as E from '../app/js/engine.js';
import { CARDS, CARD, STARTERS, rules, deckIssues, openPack } from '../app/js/cards.js';
const n = Object.keys(STARTERS), deck = k => STARTERS[k].map(x => CARD[x]);
const mk = (h, w, d, fx = {}) => ({ id: 'x' + h + w + d, name: 'x', h, w, d, fx, folk: true });

// Card pool: unique, and only effects that work on paper.
assert.equal(new Set(CARDS.map(c => c.id)).size, CARDS.length);
const only = (o, ok, id) => Object.entries(o || {}).forEach(([k, v]) => assert(ok.includes(k) && (typeof v === 'object' || Number.isInteger(v)), `${id}: ${k}`));
for (const c of CARDS) {
  only(c.fx, c.folk ? ['arrive', 'sleep', 'aura', 'crowd', 'alone', 'dAura', 'dim'] : ['lull', 'doze', 'wake', 'draw', 'push', 'linger'], c.id);
  only(c.fx.arrive, ['draw', 'lull', 'doze', 'wake', 'push'], c.id);
  only(c.fx.sleep, ['draw', 'back', 'push'], c.id); // can happen on the opponent's turn, so must never need a choice
  assert(rules(c).length <= 1, c.id + ' has more than one ability'); assert(rules(c).every(([a, b]) => (a + b).length <= 90 && !/undefined/.test(b)), c.id + ' text too long');
  assert(c.h >= 1 && c.h <= 6);
}
for (const k of n) assert.deepEqual(deckIssues(STARTERS[k]), [], k);
assert(deckIssues(STARTERS.lamp.slice(1)).length);

// Random games with every card.
for (let g = 0; g < 4000; g++) {
  const r = E.rng(g), rd = () => [...openPack(r), ...openPack(r)].map(x => CARD[x.id]), s = E.newGame(g & 1 ? deck(n[g % 4]) : rd(), rd(), r, { first: (g >> 1) & 1 }); let steps = 0;
  assert.equal(s.cur, (g >> 1) & 1); if (g % 3 === 0) s.ev = [];
  while (!s.over) {
    const a = E.actions(s), before = JSON.stringify({ ...s, ev: 0 }), c = E.clone(s), x = { ...a[(r() * a.length) | 0] };
    assert(s.p[s.cur].t < 12 && s.p[s.cur].t <= s.p[1 - s.cur].t, 'player behind on the dial acts');
    if (x.k === 'play' && r() < .7) { const t = E.targets(s, s.p[s.cur].hand[x.i], x.pl); if (t) x.tg = t.list.length ? t.list[(r() * t.list.length) | 0] : null; }
    E.apply(c, x); assert.equal(JSON.stringify({ ...s, ev: 0 }), before, 'clone must not leak'); E.apply(s, x); assert(++steps < 200);
    assert.equal(JSON.stringify({ ...c, ev: 0 }), JSON.stringify({ ...s, ev: 0 }), 'same action, same result');
    for (const q of s.p) assert(q.t >= 0 && q.hand.length <= 9 && q.dn >= 0 && q.b.every(b => b.length <= 4));
  }
  assert.equal(s.hist.length, 3); assert.equal(s.p[0].pts + s.p[1].pts, s.hist.flatMap(h => h.won.map(w => w < 0 ? 0 : h.v)).reduce((a, b) => a + b));
}
{ // turning, carrying hours over, winners stay up late
  const d = Array(24).fill(mk(5, 5, 1)), s = E.newGame(d, d, E.rng(1)), play = pl => E.apply(s, { k: 'play', i: 0, pl });
  play(0); assert.equal(s.cur, 1); play(0); assert.equal(s.cur, 0);
  E.apply(s, { k: 'lull', pl: 0, i: 0 }); assert(s.p[1].b[0][0].z); assert.equal(s.p[0].t, 7); assert.equal(E.lullable(s, 0).length, 0, 'dreamers cannot lull');
  E.apply(s, { k: 'done' }); E.apply(s, { k: 'rest' }); play(1); // 7 + 1 + 5 = 13
  assert.equal(s.bell, 1); assert.deepEqual(s.p.map(q => q.pts), [2, 0]); assert.deepEqual(s.p.map(q => q.t), [3, 0]); assert.equal(s.p[1].b[0].length, 0);
}
{ // Glow modifiers
  const at = (mine, theirs = []) => { const s = E.newGame([], [], E.rng(1)); const f = ([c, z]) => ({ c, z: !!z, id: s.nid++ }); s.p[0].b[0] = mine.map(f); s.p[1].b[0] = theirs.map(f); return s; }, v = mk(1, 3, 2);
  assert.equal(E.total(at([[v], [mk(1, 2, 0, { aura: 1 })]]), 0, 0), 6); assert.equal(E.total(at([[v], [mk(1, 2, 0, { aura: 1 }), 1]]), 0, 0), 3);
  assert.equal(E.total(at([[mk(1, 2, 0, { crowd: 2 })], [v], [v]]), 0, 0), 12); assert.equal(E.total(at([[mk(1, 1, 1, { alone: 2 })]]), 0, 0), 3); assert.equal(E.total(at([[mk(1, 1, 1, { alone: 2 })], [v]]), 0, 0), 4);
  assert.equal(E.total(at([[v], [mk(1, 1, 1)]], [[mk(1, 1, 1, { dim: 2 }), 1]]), 0, 0), 1, 'Glow never drops below 0');
  const s = at([[v]]); s.p[0].l[0].push({ fx: { linger: 1 } }); assert.equal(E.total(s, 0, 0), 4);
}
for (let g = 0; g < 2000; g++) { const p = openPack(E.rng(g)), c = p.map(x => CARD[x.id]), k = r => c.slice(0, 11).filter(x => x.r === r).length;
  assert.equal(new Set(p.map(x => x.id)).size, 12); assert.deepEqual([k('c'), k('u'), k('r')], [7, 3, 1]); assert(c.filter(x => x.h <= 2).length >= 4); }
console.log('ok', CARDS.length, 'cards');
