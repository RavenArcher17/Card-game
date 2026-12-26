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
export const RIVAL = [['play', 'match-seller'], ['play', 'porch-sitter'], ['steal', 'match-seller'], ['play', 'silk-cousins']];
export const act = ([k, id], s) => k === 'play' ? { k, i: s.p[1].hand.findIndex(c => c.id === id), tg: null } : { k: 'raid', id: s.p[1].team.find(f => f.c.id === id).id, j: 0 };
export const STEPS = [
  { at: '#home:1', t: 'Steal the lanterns', say: 'Everyone starts with 5 lanterns. You win by stealing them from your rivals. First to 9 wins the game.' },
  { at: '#card:barefoot-baker', t: 'This is one of your Folk', say: 'The yellow 4 is its Glow: how strong it is. The little clock is its cost: 2 hours. The other end is who it becomes when it falls asleep.' },
  { tap: ['#card:paper-boy', '#g-go'], t: 'Bring someone home', say: ['Tap the Paper Boy.', 'It costs 2 hours. The dotted marker shows where you’ll end up. Tap Play.'] },
  { at: '.track', t: 'This is the clock', say: 'Playing that card moved you from 8 to 10. Dozy is still at 8. Whoever is furthest left goes next, so it’s Dozy’s turn.' },
  { mine: 1, tap: ['#card:barefoot-baker', '#g-go'], t: 'Your turn again', say: ['You’re level at 10, and you’ve waited longer, so you go. New Folk are tired when they arrive. Tap the Baker.', 'This takes you to 12, which is Midnight. Tap Play and see what happens.'] },
  { at: '#folk:0:barefoot-baker', t: 'That was your Midnight', say: 'Each time you pass 12, you draw 3 cards and all your tired Folk are ready. They can raid now.' },
  { mine: 1, at: '#folk:1:porch-sitter', t: 'Look, a Guard', say: 'The shield means Guard. While Dozy has a Guard, you have to beat it before you can steal.' },
  { tap: ['#folk:0:paper-boy', '#folk:1:porch-sitter', '#g-go'], t: 'Fight the Guard', say: ['Tap your Paper Boy. He has 3 Glow.', 'Tap the Porch Sitter. She has 2.', '3 beats 2, so she falls asleep. A fight costs 1 hour.'] },
  { mine: 1, at: '#home:0', t: 'Hey! You were robbed', say: 'You have no Guard, so Dozy stole a lantern. Now your shutters are down: nobody can rob you again until you’ve had a turn. You got 1 hour back, too.' },
  { at: '#folk:1:porch-sitter', t: 'Asleep, not gone', say: 'The Porch Sitter turned over. Her dreaming self has 3 Glow, and it’s still a Guard. Beat a sleeping Folk and it’s gone for good.' },
  { tap: ['#folk:0:barefoot-baker', '#folk:1:porch-sitter', '#g-go'], t: 'Clear the way', say: ['Tap the Baker. He has 4 Glow.', 'Tap the Porch Sitter.', '4 beats 3. Off she goes.'] },
  { mine: 1, tap: ['#card:early-bird', '#g-go'], t: 'Bring in a Quick one', say: ['Your other Folk are tired. The Early Bird is Quick, so it can raid right away. Tap it.', 'Tap Play.'] },
  { mine: 1, tap: ['#folk:0:early-bird', '#home:1', '#g-go'], t: 'Steal it back', say: ['No more Guard. Tap the Early Bird.', 'Tap Dozy’s name to raid the house.', 'Stealing costs 2 hours. Go!'] },
  { at: '#g-power', t: 'Your Dreamer', say: 'Every deck has a leader with a power you can use once a day. The Parade Marshal gets a tired Folk ready to raid again.' },
];
