// Run: npm test. Checks the cards, the rules, thousands of random moves, the lesson, packs and decks.
import assert from 'node:assert/strict';
import * as E from '../app/js/engine.js';
import * as AI from '../app/js/ai.js';
import * as L from '../app/js/lesson.js';
import { ALL, CARD, CARDS, DREAMERS, STARTERS, HOUR, HOURS, MOTH, DECK_SIZE, rules, deckIssues, openPack } from '../app/js/cards.js';
const of = ids => ids.map(i => { assert(CARD[i], 'no card ' + i); return CARD[i]; }), H = n => Array(n).fill(HOUR);

// ---------- cards ----------
assert.equal(new Set(ALL.map(c => c.id)).size, ALL.length, 'ids are unique');
for (const c of ALL) { const r = rules(c), t = a => a.map(x => x.join(' ')).join(' ');
  assert(c.type === 'time' ? c.h === 0 : c.h >= 1 && c.h <= 7, c.name + ' cost'); assert(c.say && c.art, c.name); for (const s of [r.top, r.dream]) { assert(t(s).length <= 95, `${c.name} is too wordy`); assert(!/undefined|NaN|null/.test(t(s)), c.name + ' text'); }
  assert(c.type === 'folk' || r.top.length, c.name + ' does nothing'); const known = Object.keys(c.a).length + Object.keys(c.z || {}).length; assert(c.type === 'folk' ? known === r.top.length + r.dream.length : true, c.name + ' has an ability its text doesn’t show'); }
for (const k in STARTERS) assert.deepEqual(deckIssues(STARTERS[k]), [], k); assert.equal(CARD['quiet-hour'].r, 'b');

// ---------- particular rules ----------
const none = { dreamer: CARD['torch-bear'], cards: [] };
/** A table to test on. p: [{ hand, team: [[id, more]], time, keep, al, L, dr }] */
function table(p, o = {}) { const s = E.newGame(p.map(() => none), E.rng(1), { first: 0, ev: [] }); Object.assign(s, { night: false }, o);
  p.forEach((x, i) => { const q = s.p[i]; q.hand = of(x.hand || []); q.deck = of(x.deck || Array(20).fill('paper-boy')); q.dn = q.deck.length; q.time = H(x.time ?? 5); q.h = q.time.length; q.x = 0; q.L = x.L || 20; q.keep = of(x.keep || []); q.al = of(x.al || []); if (x.dr) q.dr = CARD[x.dr];
    q.team = (x.team || []).map(([id, m]) => ({ c: id === 'moth' ? MOTH : CARD[id], z: s.night, r: true, n: false, b: 0, s: 0, id: s.nid++, ...m })); }); s.ev = []; return s; }
const id = (s, i, k) => s.p[i].team[k].id, L20 = s => s.p.map(q => q.L), names = (s, i) => s.p[i].team.map(f => f.c.id);
const play = (s, c, tg = null) => E.apply(s, { k: 'play', i: s.p[s.cur].hand.findIndex(x => x.id === c), tg });
let s = table([{ team: [['paper-boy'], ['someone-s-grandad']] }, { team: [['pocket-watchdog', { r: false }], ['cuckoo-courier', { r: false }]] }]);
E.apply(s, { k: 'raid', j: 1, ids: [id(s, 0, 0), id(s, 0, 1)] }); assert.equal(s.cur, 1); assert.deepEqual(E.blockers(s).map(f => f.c.id), ['pocket-watchdog'], 'only a Guard blocks when tired');
assert(E.blockIssue(s, {}), 'Guards have to block'); E.apply(s, { k: 'block', b: { [id(s, 1, 0)]: id(s, 0, 0) } }); assert.deepEqual(L20(s), [20, 16], 'unblocked Glow puts out lanterns'); assert.deepEqual(names(s, 0), ['someone-s-grandad']); assert.equal(s.p[0].disc[0].id, 'paper-boy'); assert.equal(s.cur, 0, 'the raider carries on'); assert(!E.open(s, 1), 'one raid a turn');
s = table([{ team: [['midnight-tailor']] }, { team: [['paper-boy'], ['match-seller']] }]); E.apply(s, { k: 'raid', j: 1, ids: [id(s, 0, 0)] }); E.apply(s, { k: 'block', b: { [id(s, 1, 0)]: id(s, 0, 0), [id(s, 1, 1)]: id(s, 0, 0) } }); assert.deepEqual([names(s, 0).length, names(s, 1).length], [0, 1], 'two block together: 6 beats 5, and 5 beats only one of them'); assert.deepEqual(L20(s), [20, 20]);
s = table([{ team: [['dust-moth']] }, { team: [['someone-s-grandad']] }]); E.apply(s, { k: 'raid', j: 1, ids: [id(s, 0, 0)] }); assert.deepEqual(L20(s), [20, 19], 'nobody could block Flutter');
s = table([{ team: [['dust-moth']] }, { team: [['pocket-watchdog']] }]); E.apply(s, { k: 'raid', j: 1, ids: [id(s, 0, 0)] }); assert(E.blockIssue(s, {}), 'Guards can and must block Flutter');
s = table([{ team: [['night-bus']] }, { team: [['paper-boy']] }], { night: true }); E.apply(s, { k: 'raid', j: 1, ids: [id(s, 0, 0)] }); E.apply(s, { k: 'block', b: { [id(s, 1, 0)]: id(s, 0, 0) } }); assert.deepEqual(L20(s), [20, 15], 'Heavy');
s = table([{ team: [['pillow-thief']], L: 10 }, { L: 9 }], { night: true }); E.apply(s, { k: 'raid', j: 1, ids: [id(s, 0, 0)] }); assert.deepEqual(L20(s), [13, 6], 'Thief');
s = table([{ team: [['stairwell-ghost'], ['paper-boy']] }, { team: [['someone-s-grandad']], hand: ['lights-out'] }]); E.apply(s, { k: 'raid', j: 1, ids: [id(s, 0, 0), id(s, 0, 1)] }); E.apply(s, { k: 'block', b: { [id(s, 1, 0)]: id(s, 0, 0) } }); assert.equal(s.cur, 1, 'the defender may play a Surprise'); play(s, 'lights-out'); assert(s.night); assert.deepEqual(L20(s), [20, 18]); assert.deepEqual([names(s, 0).length, names(s, 1).length], [2, 0], 'at night the Ghost is stronger');
s = table([{ team: [['paper-boy']], hand: ['hot-cocoa'] }, { team: [['someone-s-grandad']], hand: ['wrong-time'] }]); E.apply(s, { k: 'raid', j: 1, ids: [id(s, 0, 0)] }); E.apply(s, { k: 'block', b: { [id(s, 1, 0)]: id(s, 0, 0) } }); assert.equal(s.cur, 0, 'raider first'); play(s, 'hot-cocoa', { i: 0, id: id(s, 0, 0) }); assert.equal(s.cur, 1); play(s, 'wrong-time', { i: 0, id: id(s, 0, 0) }); assert(!s.raid); assert.equal(s.p[0].hand[0].id, 'paper-boy'); assert.equal(names(s, 1).length, 1);
s = table([{ team: [['paper-boy']], hand: ['hush-now'] }, { team: [['match-seller']] }]); E.apply(s, { k: 'raid', j: 1, ids: [id(s, 0, 0)] }); E.apply(s, { k: 'block', b: { [id(s, 1, 0)]: id(s, 0, 0) } }); play(s, 'hush-now', { i: 1, id: id(s, 1, 0) }); assert.deepEqual(L20(s), [20, 20], 'once blocked, it stays blocked');
s = table([{ hand: ['quiet-hour', 'quiet-hour', 'paper-boy'], time: 1 }, {}]); play(s, 'quiet-hour'); assert.equal(s.p[0].h, 2); assert(!E.canPlay(s, HOUR), 'one hour a turn'); assert(!E.canSet(s)); play(s, 'paper-boy'); assert.equal(s.p[0].h, 0); assert(!E.canRaid(s, 0, s.p[0].team[0]), 'new Folk wait'); E.apply(s, { k: 'end' }); assert(!s.night); E.apply(s, { k: 'end' }); assert(s.night, 'night after everybody’s turn'); assert(s.p[0].team[0].z); assert.equal(s.p[0].h, 2); assert(E.canRaid(s, 0, s.p[0].team[0]));
s = table([{ hand: ['whale-in-the-attic'], time: 0 }, {}]); E.apply(s, { k: 'set', i: 0 }); assert.equal(s.p[0].h, 1, 'any card can be an hour');
s = table([{ team: [['early-bird', { n: true }]] }, {}]); assert(E.canRaid(s, 0, s.p[0].team[0]), 'Quick');
s = table([{ team: [['yawning-cat'], ['barefoot-baker']], keep: ['music-box'], hand: ['lights-out'] }, { al: ['bedtime'], team: [['pillow-thief']] }]); play(s, 'lights-out'); assert.deepEqual(names(s, 0), ['barefoot-baker'], 'Bedtime rings at Nightfall'); assert.equal(s.p[0].L, 22, 'Music Box'); assert.equal(s.p[0].hand.length, 1, 'the Cat falls asleep: draw'); assert.equal(names(s, 1).length, 0);
s = table([{ hand: ['daylight-saving'], time: 6 }, {}]); play(s, 'daylight-saving'); E.apply(s, { k: 'end' }); assert.equal(s.turn, 0, 'another turn'); assert(!s.night); E.apply(s, { k: 'end' }); assert.equal(s.turn, 1);
s = table([{ hand: ['sticky-fingers'] }, { L: 2 }, { L: 2 }]); play(s, 'sticky-fingers'); assert(s.over); assert.equal(s.winner, 0, 'last one glowing wins');
s = table([{ team: [['night-bus']] }, { L: 5 }, {}]); E.apply(s, { k: 'raid', j: 1, ids: [id(s, 0, 0)] }); assert(s.p[1].out && !s.over); E.apply(s, { k: 'end' }); assert.equal(s.cur, 2, 'skips players who are out'); E.apply(s, { k: 'end' }); assert(s.night);
s = table([{}, { deck: ['paper-boy'] }]); E.apply(s, { k: 'end' }); assert.deepEqual([s.p[1].L, s.p[1].hand.length], [17, 1], 'no cards left costs lanterns');
s = table([{ hand: Array(9).fill('paper-boy') }, {}]); E.apply(s, { k: 'end' }); E.apply(s, { k: 'end' }); assert.deepEqual([s.p[0].hand.length, s.p[0].disc.length], [9, 2], 'a full hand');
s = table([{ hand: ['lantern-festival'], deck: [] }, {}]); play(s, 'lantern-festival'); assert.equal(s.p[0].L, 17, 'no cards left: no more lighting');
s = table([{ team: [['firefly-jar']], keep: ['storm-lantern'] }, {}]); E.apply(s, { k: 'end' }); E.apply(s, { k: 'end' }); assert(s.night); assert.deepEqual(L20(s), [20, 20]); E.apply(s, { k: 'end' }); E.apply(s, { k: 'end' }); assert.deepEqual(L20(s), [21, 19], 'Storm Lantern');
s = table([{ dr: 'grandmother-clock' }, { team: [['paper-boy']] }]); E.apply(s, { k: 'power', tg: { i: 1, id: id(s, 1, 0) } }); E.apply(s, { k: 'end' }); assert(!s.p[1].team[0].r, 'tired through their next turn'); E.apply(s, { k: 'end' }); E.apply(s, { k: 'end' }); assert(s.p[1].team[0].r);

s = table([{ dr: 'sofa-captain', L: 3 }, { al: ['overwound'] }, {}]); E.apply(s, { k: 'power' }); assert(s.p[0].out && !s.over); assert.equal(s.cur, 1, 'knocked out by an Alarm on your own turn: play moves on');
for (const n of [2, 3, 4]) { const t = E.newGame(Array(n).fill({ dreamer: CARD['torch-bear'], cards: of(Array(DECK_SIZE).fill('paper-boy')) }), E.rng(3), { first: 1 }), at = z => t.p[(1 + z) % n]; assert.equal(new Set(L20(t)).size, 1, 'everyone starts with the same lanterns'); assert.deepEqual([...Array(n)].map((_, z) => at(z).hand.length), [6, 7, 7, 7].slice(0, n)); assert.deepEqual([...Array(n)].map((_, z) => at(z).time.length), [0, 0, 1, 1].slice(0, n)); const seen = [t.p[1].h]; for (let z = 1; z < n; z++) { E.apply(t, { k: 'end' }); seen.push(t.p[t.cur].h); } assert.deepEqual(seen, [0, 1, 2, 3].slice(0, n), 'later players get a head start on hours'); }

// ---------- random play never breaks anything ----------
const snap = t => JSON.stringify({ ...t, ev: 0, c: 0 }, (k, v) => v && v.say ? v.id : v); let moves = 0; const G = +process.env.G || 160, kinds = new Set();
for (let g = 0; g < G; g++) {
  const r = E.rng(g + 1), n = 2 + g % 3, decks = [...Array(n)].map(() => ({ dreamer: DREAMERS[(r() * DREAMERS.length) | 0], cards: E.shuffle([...CARDS, ...CARDS], r).slice(0, DECK_SIZE) })), t = E.newGame(decks, r, { first: g % n, ev: [] }), wild = AI.random(r), A = g % 4 ? wild : AI.greedy(r);
  const total = q => q.dn + q.hand.length + q.disc.length + q.time.length + q.keep.length + q.al.length + q.team.filter(f => !f.c.token).length; t.p.forEach(q => { const h = q.hand.filter(c => c.type === 'time').length; assert(h >= 2 && h <= 4, 'a playable first hand'); });
  for (let k = 0; !t.over; k++) {
    assert(k < 6000, 'game ' + g + ' never ends'); const was = snap(t), a = t.raid?.step === 'block' ? { k: 'block', b: E.autoBlock(t) } : A(t); assert.equal(snap(t), was, 'thinking changes nothing');
    if (a.k === 'block') assert.equal(E.blockIssue(t, a.b), null); const twin = E.clone(t); moves++; kinds.add(a.k); t.ev = []; E.apply(t, a); E.apply(twin, a); assert.equal(snap(twin), snap(t), 'a copy plays out the same');
    if (k % 40 === 0) assert.equal(JSON.stringify(E.clone(JSON.parse(JSON.stringify({ ...t, ev: null })))), JSON.stringify(E.clone(t)), 'survives saving');
    t.p.forEach((q, i) => { assert.equal(total(q), DECK_SIZE + HOURS, 'no card is lost or copied'); assert(q.L >= 0 && !!q.out === (q.L === 0)); assert(q.h >= 0 && q.hand.length <= 12 && q.team.length <= 8 && q.keep.length <= 3); q.team.forEach(f => assert(E.glow(t, i, f) >= 0)); if (q.out) assert(!q.team.length); }); assert(t.over || !t.p[t.cur].out, 'nobody who is out gets a turn');
  }
  assert(E.alive(t).length <= 1);
}
for (const k of ['play', 'set', 'raid', 'block', 'pass', 'power', 'end']) assert(kinds.has(k), k + ' never happened');

// ---------- the lesson says what really happens ----------
{ const t = L.setup(), script = L.RIVAL.slice(), see = []; const rival = () => { while (t.cur === 1 && script.length) { const a = L.act(script.shift(), t); assert(!('i' in a) || a.i >= 0); E.apply(t, a); } };
  for (const q of L.STEPS) { rival(); assert.equal(t.cur, 0, q.t); see.push(`${q.t}: L ${L20(t)} h ${t.p[0].h}/${t.p[0].time.length} ${t.night ? 'night' : 'day'}`); if (!q.tap) continue; assert.equal(q.tap.length, q.say.length, q.t); const me = t.p[0], last = q.tap.at(-1), nm = x => x.split(':').at(-1), f = x => me.team.find(f => f.c.id === nm(x)).id;
    if (last === '#g-end') E.apply(t, { k: 'end' }); else if (last === '#b-done') { assert(t.raid); E.apply(t, { k: 'block', b: { [f(q.tap[0])]: t.raid.ids[0] } }); } else if (last === '#s-go') { assert.equal(t.raid.step, 'fight'); play(t, nm(q.tap[0]), { i: 0, id: f(q.tap[1]) }); }
    else if (q.tap[0].startsWith('#folk')) { assert(q.tap.slice(0, -1).every(x => E.canRaid(t, 0, me.team.find(g => g.id === f(x))))); E.apply(t, { k: 'raid', j: 1, ids: q.tap.slice(0, -1).map(f) }); } else { const c = CARD[nm(q.tap[0])]; assert(E.canPlay(t, c), q.t + ' ' + c.name); play(t, c.id); } }
  assert(!script.length); const at = k => see.find(x => x.startsWith(k)); assert.match(at('Two hours'), /h 2\/2 day/); assert.match(at('Night has'), /20,20.*night/); assert.match(at('It’s day'), /20,20 h 3\/3 day/); assert.match(at('That’s how'), /20,18 h 3\/4 day/); assert.match(at('Your Dreamer'), /h 0\/4/); assert.deepEqual(names(t, 1), []); assert.deepEqual(names(t, 0), ['paper-boy', 'stairwell-ghost', 'night-watchman']); }

// ---------- packs ----------
{ const r = E.rng(5), seen = {}; for (let k = 0; k < 600; k++) { const p = openPack(r); assert.equal(new Set(p.map(x => x.id)).size, 12); assert.equal(p.filter(x => x.moonlit).length, 1); p.forEach(x => { assert.notEqual(CARD[x.id].r, 'b'); seen[x.id] = 1; }); } assert.equal(Object.keys(seen).length, CARDS.length, 'every card can be found'); }
console.log(`ok: ${CARDS.length} cards and ${DREAMERS.length} Dreamers, ${G} random games, ${moves} moves`);
