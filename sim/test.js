// node test.js — rule integrity over many random games.
const assert = require('assert'), E = require('./engine'), { decks } = require('./cards'), n = Object.keys(decks);
const mk = (name, h, w, d, fx = {}) => ({ name, h, w, d, fx, folk: true });
for (const k of n) { assert.equal(decks[k].length, 24, k); const c = {}; decks[k].forEach(x => c[x.name] = (c[x.name] || 0) + 1); assert(Object.values(c).every(v => v <= 2)); }
for (let g = 0; g < 3000; g++) {
  const r = E.rng(g), s = E.newGame(decks[n[g % 4]], decks[n[(g >> 2) % 4]], r, { late: 1 }); let steps = 0;
  while (!s.over) {
    const a = E.actions(s), copy = JSON.stringify(s), c = E.clone(s), x = a[(r() * a.length) | 0], [t0, t1] = [s.p[0].t, s.p[1].t];
    assert(s.p[s.cur].t < s.c.hours, 'acting player still has hours'); assert(s.p[s.cur].t <= s.p[1 - s.cur].t, 'player behind on the dial acts');
    E.apply(c, x); assert.equal(JSON.stringify(s), copy, 'clone must not leak'); E.apply(s, x); assert(++steps < 200, 'game must end');
    for (const q of s.p) { assert(q.hand.length <= 9 && q.dn >= 0 && q.b.every(b => b.length <= s.c.slots)); assert(q.hand.length + q.dn + q.b[0].length + q.b[1].length <= 24); }
  }
  assert.equal(s.hist.length, 3);
}
{ // waking -> dreaming -> gone; dreaming Folk cannot lull; overspent hours carry over
  const big = mk('Big', 5, 5, 1), d = Array(24).fill(big), s = E.newGame(d, d, E.rng(1), { late: 1 });
  E.apply(s, { k: 'play', i: 0, pl: 0 }); assert.equal(s.cur, 1); E.apply(s, { k: 'play', i: 0, pl: 0 }); assert.equal(s.cur, 0);
  E.apply(s, { k: 'lull', pl: 0, i: 0 }); assert(s.p[1].b[0][0].z); assert.equal(s.p[0].t, 7); assert(!E.actions(s).some(a => a.k === 'lull'));
  E.apply(s, { k: 'done' }); E.apply(s, { k: 'rest' }); E.apply(s, { k: 'play', i: 0, pl: 1 }); // 7 + 1 + 5 = 13
  assert.equal(s.bell, 1); assert.deepEqual(s.p.map(q => q.pts), [2, 0]);
  assert.deepEqual(s.p.map(q => q.t), [3, 0]); // 1 overspent + 1 per place won (stay up late) assert.equal(s.p[1].b[0].length, 0, 'second turn removes');
}
console.log('ok');
