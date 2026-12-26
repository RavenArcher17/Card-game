// The guided first round. Fixed hands and a scripted rival, so every line below is always true.
// Steps: talk ({ at, t, say }) or do ({ play, pl } / { lull: [mine, theirs] } / { done }), where say is [first tap, second tap].
import { CARD } from './cards.js';
const two = ids => ids.flatMap(i => [CARD[i], CARD[i]]);
export const HANDS = [['night-watchman', 'early-bird', 'barefoot-baker', 'hush-now', 'yawning-cat'], ['paper-boy', 'someone-s-grandad', 'lost-umbrella', 'wick-apprentice', 'dust-moth']].map(h => h.map(i => CARD[i]));
export const DECKS = [two(['porch-sitter', 'stairwell-ghost', 'quilt-giant', 'silk-cousins', 'match-seller', 'spare-cog', 'pillow-thief', 'bonfire-aunt', 'hush-now']), two(['paper-boy', 'lost-umbrella', 'candle-twins', 'dust-moth', 'spare-cog', 'silk-cousins', 'coat-closet-moth', 'porch-sitter', 'pendulum-twins'])];
export const RIVAL = [['play', 'paper-boy', 1], ['play', 'someone-s-grandad', 1], ['play', 'lost-umbrella', 0], ['rest'], ['done']];
export const STEPS = [
  { at: '.hub', t: 'What you’re trying to do', say: 'There are two contests: the Porch and the Attic. When the round ends, whoever has more Glow at a place wins its lanterns. After three rounds, the most lanterns wins.' },
  { at: '#card:night-watchman', t: 'Glow is strength', say: 'Yellow 6 is this card’s Glow while it’s awake. The upside-down 1 is its Glow once it falls asleep. 3h means it costs 3 hours to play.' },
  { play: 'night-watchman', pl: 0, t: 'Play your first card', say: ['Tap the Night Watchman.', 'Now tap the Porch. That puts 6 Glow there.'] },
  { at: '#dial', t: 'Whose turn is it?', say: 'That cost 3 hours, so your yellow marker moved to 3. Dozy’s pink marker is still at 0. Whoever is further behind always goes next, so it’s Dozy’s turn.' },
  { mine: 1, at: '.score.s1', t: 'You’re losing the Attic', say: 'Dozy played two cards there because they were still behind on the clock. It’s 8 Glow to your 0. Now you’re the one behind, so you get to answer.' },
  { play: 'early-bird', pl: 1, t: 'Fight back', say: ['Tap the Early Bird. It has 5 Glow.', 'Put it in the Attic.'] },
  { lull: ['early-bird', 'someone-s-grandad'], t: 'Put a rival to sleep', say: ['Folk that are awake can lull a rival in the same place with equal or less Glow. Tap your Early Bird.', 'Grandad has 5 Glow, the same as your Early Bird. Tap Grandad.'] },
  { at: '#folk:someone-s-grandad', t: 'Lights out', say: 'Grandad turned over and dropped from 5 Glow to 2. Lull a sleeping Folk again and it’s gone. Lulling costs 2 hours.' },
  { play: 'barefoot-baker', pl: 1, t: 'Take the lead', say: ['The Attic is tied at 5. The Barefoot Baker breaks the tie, and has even more Glow asleep, which helps next round. Tap it.', 'Put it in the Attic.'] },
  { done: 1, t: 'Finish the round', say: 'You’re ahead in both places and Dozy has stopped. You could spend your last 2 hours, but you’ve already won this one. Tap Done.' },
  { at: '.place.p1 .side.us', t: 'Everyone turned over', say: 'After each round, every Folk turns over. The Baker grew from 3 to 4, and the Early Bird shrank from 5 to 3. Any that were already asleep are gone.' },
  { at: '.hub', t: 'Later rounds are worth more', say: 'Each place was worth 1 lantern. Now it’s 2, and in the last round it’s 3, so there’s always a way back. Winners start a little later: you won two places, so you begin at hour 2.' },
];
