// The guided first night. Fixed hands and a scripted rival, so every line below is always true (sim/test.js replays it).
// Steps: talk ({ at, t, say }) or do ({ tap: [what to tap, in order], say: [a line for each tap] }). mine: wait until it's the player's turn.
import { CARD } from './cards.js';
const two = ids => ids.flatMap(i => [CARD[i], CARD[i]]), of = ids => ids.map(i => CARD[i]);
export const START = 8; // it's already 8 o'clock, so Midnight comes round quickly
export const HANDS = [of(['paper-boy', 'barefoot-baker', 'early-bird', 'hush-now', 'night-watchman']), of(['match-seller', 'porch-sitter', 'silk-cousins', 'dust-moth', 'spare-cog'])];
// Drawn from the end of the list.
export const DECKS = [
  { dreamer: 'parade-marshal', cards: [...two(['quilt-giant', 'cuckoo-courier', 'candle-twins', 'silk-cousins', 'match-seller', 'bonfire-aunt', 'second-hand']), ...of(['storm-lantern', 'porch-sitter', 'yawning-cat', 'someone-s-grandad'])] },
  { dreamer: 'leap-day-lizard', cards: two(['paper-boy', 'silk-cousins', 'candle-twins', 'dust-moth', 'spare-cog', 'someone-s-grandad', 'coat-closet-moth', 'match-seller', 'pendulum-twins']) },
];
export const RIVAL = [['play', 'match-seller'], ['play', 'porch-sitter'], ['block', 'porch-sitter', 'paper-boy'], ['raid', 'match-seller'], ['play', 'silk-cousins'], ['raid', 'silk-cousins'], ['rest']];
export const act = ([k, id, vs], s) => { const of = (i, id) => s.p[i].team.find(f => f.c.id === id).id; return k === 'play' ? { k, i: s.p[1].hand.findIndex(c => c.id === id), tg: null } : k === 'block' ? { k, b: { [of(0, vs)]: of(1, id) } } : k === 'raid' ? { k, ids: [of(1, id)], j: 0 } : { k }; };
export const STEPS = [
  { at: '#home:1', t: 'Steal the lanterns', say: 'Everyone starts with 10 lanterns. You win by raiding your rivals to steal theirs. Get to 16, or have the most when the sun comes up.' },
  { at: '#card:barefoot-baker', t: 'This is one of your Folk', say: 'The yellow 4 is its Glow: how strong it is. The little clock is its cost: 2 hours. The other end is who it becomes when it falls asleep.' },
  { tap: ['#card:paper-boy', '#g-go'], t: 'Bring someone home', say: ['Tap the Paper Boy.', 'It costs 2 hours. The dotted marker shows where you’ll end up. Tap Play.'] },
  { at: '.track', t: 'This is the clock', say: 'Playing that card moved you from 8 to 10. Dozy is still at 8. Whoever is furthest left goes next, so it’s Dozy’s turn.' },
  { mine: 1, tap: ['#card:barefoot-baker', '#g-go'], t: 'Your turn again', say: ['You’re level at 10, and you’ve waited longer, so you go. Nobody can raid before their first Midnight, so build your team. Tap the Baker.', 'This takes you to 12, which is Midnight. Tap Play.'] },
  { mine: 1, at: '#folk:1:porch-sitter', t: 'Midnight! Raids can start', say: 'You drew 3 cards. Now look at Dozy’s home: two Folk who can block. The shield means Guard. A Guard always has to block.' },
  { tap: ['#folk:0:paper-boy', '#folk:0:barefoot-baker', '#g-go'], t: 'Send a raid', say: ['Send more Folk than Dozy can stop. Tap the Paper Boy.', 'Tap the Baker, to send him too.', 'However many you send, a raid costs 1 hour. Dozy will choose who blocks. Go!'] },
  { mine: 1, at: '#home:0', t: 'They got you back', say: 'Your Folk were tired from raiding, and tired Folk can’t block. So Dozy walked right in. When you lose lanterns, you get 2 hours back and a card.' },
  { tap: ['#g-rest'], t: 'Get everyone ready', say: ['Rest for 2 hours. All your Folk will be ready to raid or block again, and you draw a card.'] },
  { mine: 1, tap: ['#card:early-bird', '#g-go'], t: 'Get some help', say: ['New Folk arrive ready to block. The Early Bird has 5 Glow. Tap it.', 'Tap Play.'] },
  { mine: 1, tap: ['#block:early-bird', '#b-done'], t: 'Block!', say: ['Dozy is raiding you with 4 Glow. This time you’re ready. Tap the Early Bird to block with it.', '5 beats 4, so the raider falls asleep and you keep your lantern. Tap Block.'] },
  { mine: 1, at: '#folk:1:silk-cousins', t: 'Asleep, not gone', say: 'A beaten Folk turns over into its dreaming self. It can still block once it’s rested, but if it’s beaten again it’s gone. Waking it costs 2 hours.' },
  { at: '#g-power', t: 'Your Dreamer', say: 'Every deck has a leader with a power you can use once a day. The Parade Marshal gets a tired Folk ready again.' },
];
