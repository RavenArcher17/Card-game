// The guided first game. Fixed hands and a scripted rival, so every line below is always true (sim/test.js replays it).
// Steps: talk ({ at, t, say }) or do ({ tap: [what to tap, in order], say: [a line for each tap] }). mine: wait until the player has to decide.
import { CARD } from './cards.js';
import { newGame, rng } from './engine.js';
const Q = 'quiet-hour', of = ids => ids.map(i => CARD[i]);
const HANDS = [[Q, Q, 'paper-boy', 'stairwell-ghost', 'hot-cocoa', 'night-watchman'], [Q, Q, Q, 'match-seller', 'someone-s-grandad', 'quilt-giant']];
// Drawn from the end of the list.
const DECKS = [
  { dreamer: 'parade-marshal', cards: ['quilt-giant', Q, 'candle-twins', 'lullaby', Q, 'whale-in-the-attic', 'porch-sitter', Q, 'match-seller', 'bonfire-aunt', Q, 'counting-sheep', 'moonlit-barber', Q, 'toast-owl', 'yawning-cat', Q, 'hush-now', 'porch-sitter', Q, 'candle-twins', 'quilt-giant', Q, 'lantern-festival', 'night-watchman', Q, 'bonfire-aunt', 'choir-of-bulbs', Q, 'barefoot-baker', Q, 'candle-twins'] },
  { dreamer: 'leap-day-lizard', cards: ['night-bus', Q, 'paper-boy', 'pendulum-twins', Q, 'someone-s-grandad', 'spare-cog', Q, 'early-bird', 'pocket-watchdog', Q, 'cuckoo-courier', 'paper-boy', Q, 'pendulum-twins', 'match-seller', Q, 'overtime-clerk', 'lost-umbrella', Q, 'early-bird', 'pocket-watchdog', Q, 'snooze-button', 'cuckoo-courier', Q, 'pendulum-twins', 'spare-cog', Q, 'paper-boy', 'lost-umbrella', Q] },
];
export function setup() {
  const s = newGame(DECKS.map(d => ({ dreamer: CARD[d.dreamer], cards: [] })), rng(7), { first: 0, ev: [], deal: false, calm: true });
  s.p.forEach((q, i) => { q.hand = of(HANDS[i]); q.deck = of(DECKS[i].cards); q.dn = q.deck.length; q.time = [CARD[Q]]; q.x = 0; q.h = i ? 0 : 1; }); s.ev = []; return s;
}
export const RIVAL = [['time'], ['play', 'match-seller'], ['end'], ['time'], ['play', 'someone-s-grandad'], ['raid', 'match-seller'], ['end'], ['block', 'someone-s-grandad', 'paper-boy']];
export const act = ([k, id, vs], s) => { const f = (i, id) => s.p[i].team.find(f => f.c.id === id).id, h = id => s.p[1].hand.findIndex(c => c.id === id); return k === 'time' ? { k: 'play', i: h(Q), tg: null } : k === 'play' ? { k, i: h(id), tg: null } : k === 'block' ? { k, b: { [f(1, id)]: f(0, vs) } } : k === 'raid' ? { k, ids: [f(1, id)], j: 0 } : { k }; };
export const STEPS = [
  { at: '#seat:1', t: 'Put out their lanterns', say: 'Everyone starts with 20 lanterns. Raid your rivals to put theirs out. When yours are all out, you’re out. The last one still glowing wins.' },
  { tap: ['#card:quiet-hour', '#g-go'], t: 'Time cards are your hours', say: ['Hours pay for everything. You can add one Time card each turn. Tap a Quiet Hour.', 'It stays with you all game. Tap Add hour.'] },
  { at: '#hours:0', t: 'Two hours to spend', say: 'Your hours come back at the start of every turn. The more you add, the bigger your turns get.' },
  { at: '#card:paper-boy', t: 'This is one of your Folk', say: 'The clock is its cost, 2 hours. The sun number is its Glow by day: how strong it is. The moon number is its Glow at night.' },
  { tap: ['#card:paper-boy', '#g-go'], t: 'Bring someone home', say: ['Tap the Paper Boy.', 'You have the 2 hours he costs. Tap Play.'] },
  { tap: ['#g-end'], t: 'That’s your turn', say: ['New Folk can block straight away, but can’t raid until your next turn. Tap End turn.'] },
  { mine: 1, at: '#g-sky', t: 'Night has fallen', say: 'Once everybody has had a turn, day turns to night, and then back again. Everyone turned over to their moon side. Your Paper Boy only has 2 Glow at night.' },
  { tap: ['#card:quiet-hour', '#g-go'], t: 'Another hour', say: ['You drew two cards, and your hours are back. Add another Time card.', 'Now you’ll have 3 hours.'] },
  { tap: ['#card:stairwell-ghost', '#g-go'], t: 'Made for the dark', say: ['The Stairwell Ghost is weak by day, but at night it has 4 Glow. Tap it.', 'It costs all 3 of your hours. Tap Play.'] },
  { tap: ['#g-end'], t: 'Wait for morning', say: ['The Paper Boy is weak tonight, so keep him home to block. End your turn.'] },
  { mine: 1, tap: ['#block:stairwell-ghost', '#b-done'], t: 'You’re being raided!', say: ['You choose who blocks. A raider nobody blocks puts out lanterns equal to its Glow. Tap the Ghost to block with it.', '4 beats 2, so the raider is beaten and goes to the discards. Your Ghost is fine. Tap Block.'] },
  { mine: 1, tap: ['#card:quiet-hour', '#g-go'], t: 'It’s day again', say: ['The Paper Boy is back to 3 Glow. Add an hour first.', 'That makes 4 hours.'] },
  { tap: ['#folk:0:paper-boy', '#folk:0:stairwell-ghost', '#g-go'], t: 'Your turn to raid', say: ['You can raid once a turn, with as many Folk as you like. Tap the Paper Boy.', 'Send the Ghost too. Dozy only has one Folk to block with.', 'Go!'] },
  { mine: 1, tap: ['#sur:hot-cocoa', '#tg:paper-boy', '#s-go'], t: 'Time for a Surprise', say: ['Grandad has 4 Glow, so your Paper Boy is about to lose. But you kept some hours. Surprise cards can be played in the middle of a raid. Tap Hot Cocoa.', 'Give it to the Paper Boy.', 'Now he has 6 Glow, and he wins. Tap Play.'] },
  { mine: 1, at: '#seat:1', t: 'That’s how it’s done', say: 'Grandad is beaten, and the Ghost got through and put out 2 lanterns. Your raiders are tired now, so they can’t block until your next turn.' },
  { tap: ['#card:night-watchman', '#g-go'], t: 'Guard the door', say: ['You can keep playing after a raid. The shield means Guard: a Guard always has to block. Tap the Night Watchman.', 'You have exactly 3 hours left. Tap Play.'] },
  { at: '#g-power', t: 'Your Dreamer', say: 'Every deck has a leader with a power you can use once a round, even on a rival’s turn. The Parade Marshal costs 2 hours and gives one of your Folk +2 Glow.' },
];
