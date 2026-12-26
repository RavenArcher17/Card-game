// The card pool. Data only: the rules text is generated from `fx`, so text and behaviour can't disagree.
//
// fx vocabulary (every one must be playable on paper: no counters, no choices on the opponent's turn)
//   arrive: { draw, lull, doze, wake, push }  when played, owner chooses targets
//   sleep:  { draw, back, push }              when it falls asleep: never needs a choice
//   aura / crowd / alone                      while awake
//   dAura / dim                               while dreaming
//   Moments: lull, doze, wake, draw, push, linger (stays at a place until the Bell)
export const FAMILIES = {
  lamp: { name: 'Lamplighters', blurb: 'Shine bright now, and make your neighbours shine too.', how: 'Big Waking Glow' },
  sleep: { name: 'Sleepwalkers', blurb: 'Dozy by day, mighty by night. They want to be put to bed.', how: 'Big Dreaming Glow' },
  clock: { name: 'Clockmenders', blurb: 'Steal minutes, borrow hours, and take more turns.', how: 'Bend the dial' },
  moth: { name: 'Mothkin', blurb: 'Small, many, and never short of cards.', how: 'Fill the board' },
  any: { name: 'Neutral', blurb: 'Friends of everybody.', how: 'Fits any deck' },
};
export const RARITY = { c: { name: 'Common', cost: 40, back: 8 }, u: { name: 'Uncommon', cost: 90, back: 18 }, r: { name: 'Rare', cost: 200, back: 40 } };
// Each set can bring its own art theme; a card's rules never depend on its art.
export const SETS = { first: { name: 'First Sleep', theme: 'town' } };

const slug = n => n.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
const F = (r, name, h, w, d, fx, art, say) => ({ id: slug(name), name, h, w, d, fx: fx || {}, folk: true, r, art, say, set: 'first' });
const M = (r, name, h, fx, art, say) => ({ id: slug(name), name, h, w: 0, d: 0, fx, folk: false, r, art, say, set: 'first' });

const byFamily = {
  lamp: [
    F('c', 'Wick Apprentice', 1, 2, 0, 0, 'candle #fff3d6 #e4572e', 'Burns the candle at the usual end.'),
    F('u', 'Firefly Jar', 1, 1, 1, { alone: 2 }, 'jar #bfe8dc #f6c945', 'Shy in company. Dazzling alone.'),
    F('c', 'Match Seller', 2, 2, 1, { arrive: { draw: 1 } }, 'person #f2c6a0 #c8553d flat', 'Three for a penny, one for luck.'),
    F('c', 'Porch Sitter', 2, 4, 2, 0, 'person #8d5a3b #f5f0e6 bun', 'Knows every footstep on the street.'),
    F('c', 'Candle Twins', 2, 3, 2, 0, 'candles #ffd9c7 #3d8a8a', 'They finish each other’s wax.'),
    F('u', 'Choir of Bulbs', 3, 3, 1, { aura: 1 }, 'bulb #ffe79a #a8763e', 'They only know the one bright note.'),
    F('c', 'Night Watchman', 3, 6, 1, 0, 'person #e8b48c #31586b helmet', 'Nothing gets past him. Except sleep.'),
    F('r', 'Toast Owl', 4, 4, 2, { arrive: { wake: 1 } }, 'owl #b5794a #ffe0a8', 'Breakfast is a state of mind.'),
    F('u', 'Bonfire Aunt', 4, 6, 2, { arrive: { lull: 3 } }, 'person #c98560 #e4572e flame', 'Her stories knock children out cold.'),
    F('c', 'Lighthouse Keeper', 5, 9, 3, 0, 'lighthouse #fdf6ec #d8423a', 'The nearest sea is forty miles away.'),
    F('r', 'Torch Bear', 5, 7, 2, { arrive: { lull: 5 } }, 'bear #a86b43 #f6a531', 'Hibernation is for other people.'),
    F('r', 'Parade Marshal', 6, 9, 3, { aura: 1 }, 'person #6f452f #c2305a top', 'Every night deserves a brass band.'),
    M('c', 'Rise and Shine', 2, { wake: 1 }, 'sunrise #ffd25a #f28c5b', 'Five more minutes? No.'),
  ],
  sleep: [
    F('c', 'Pillow Thief', 1, 2, 3, 0, 'pillow #f7f3ff #7d8fd6', 'Always sleeps on the evidence.'),
    F('c', 'Snail in Slippers', 1, 1, 4, 0, 'snail #e6c9a8 #c96f8a', 'Late for tomorrow. Early for Thursday.'),
    F('u', 'Yawning Cat', 2, 2, 3, { sleep: { draw: 1 } }, 'cat #f3a65a #fff2df', 'It’s catching.'),
    F('c', 'Barefoot Baker', 2, 3, 4, 0, 'person #f1c9a5 #fdfdfd chef', 'Best loaves are made with eyes shut.'),
    F('u', 'Dream Postmouse', 2, 2, 2, { sleep: { push: 2 } }, 'mouse #b9b4c9 #e58fa3', 'Delivers yesterday’s letters tomorrow.'),
    F('u', 'Bedtime Reader', 3, 3, 4, { arrive: { doze: 1 } }, 'person #d9a27a #4a6fa5 glasses', 'No one has ever heard the ending.'),
    F('c', 'Stairwell Ghost', 3, 4, 7, 0, 'ghost #eef4ff #9db4e8', 'Only haunts the third step. Mind it.'),
    F('c', 'Quilt Giant', 4, 4, 8, 0, 'giant #8fb2d9 #e79bb0', 'Tuck in one side, the other pops out.'),
    F('u', 'Moonlit Barber', 4, 4, 5, { dim: 1 }, 'person #7a4a35 #e9edf7 beard', 'You wake with excellent hair and questions.'),
    F('r', 'Snoring Moon', 5, 4, 6, { dim: 2 }, 'moon #f6eec2 #c9b26b', 'That’s not thunder.'),
    F('r', 'Sofa Captain', 5, 4, 8, { dAura: 1 }, 'person #edb893 #2f5d62 captain', 'Goes down with the cushions.'),
    F('r', 'Whale in the Attic', 6, 5, 12, 0, 'whale #5d8fc7 #dcecf7', 'We stopped asking how it got up there.'),
    M('c', 'Lullaby', 1, { doze: 1, draw: 1 }, 'note #cdd9ff #6f7fcb', 'Second verse, same as the zzz.'),
  ],
  clock: [
    F('c', 'Spare Cog', 1, 2, 1, 0, 'cog #d79a5b #8a5a34', 'Left over. Nobody knows from what.'),
    F('c', 'Egg Timer', 1, 1, 1, { sleep: { back: 1 } }, 'timer #ffe9d1 #e05d4b', 'Soft-boiled. Hard-hearted.'),
    F('c', 'Second Hand', 2, 3, 1, { sleep: { back: 1 } }, 'hand #f0b895 #3f7d84', 'Previously owned by a first hand.'),
    F('c', 'Cuckoo Courier', 2, 2, 2, { arrive: { push: 1 } }, 'bird #5aa7a0 #f3c14b', 'Express delivery, on the hour.'),
    F('c', 'Early Bird', 3, 5, 3, 0, 'bird #e8604c #f6cf5e', 'The worm would like a word.'),
    F('u', 'Snooze Button', 3, 3, 2, { arrive: { push: 2 } }, 'button #ef6a5a #ffd9c9', 'The most powerful being in town.'),
    F('c', 'Pocket Watchdog', 3, 4, 2, { arrive: { lull: 2 } }, 'dog #c79a6b #8a5a34', 'All tick, some bite.'),
    F('c', 'Pendulum Twins', 4, 5, 5, 0, 'clock #fff1dc #b9563f', 'One’s always coming as the other goes.'),
    F('u', 'Overtime Clerk', 4, 5, 2, { sleep: { back: 2 } }, 'person #e9bd97 #5b6b7a visor', 'Asleep at the desk still counts.'),
    F('r', 'Midnight Tailor', 4, 4, 3, { alone: 3 }, 'person #5e3a2a #b03a5b curl', 'Takes in the evenings by an inch.'),
    F('u', 'Grandmother Clock', 5, 7, 5, 0, 'tallclock #9b5f3c #ffe9c4', 'Strikes thirteen when she’s cross.'),
    F('r', 'Leap Day Lizard', 5, 4, 3, { arrive: { push: 3 } }, 'lizard #6fb56a #f3d35c', 'Six years old. Has been for ages.'),
    M('u', 'Borrowed Hour', 1, { push: 2 }, 'hourglass #ffd8c2 #e0705c', 'You’ll never notice it’s gone.'),
  ],
  moth: [
    F('c', 'Dust Moth', 1, 2, 2, 0, 'moth #cdbfa6 #8f7f66', 'Mostly dust.'),
    F('c', 'Coat-Closet Moth', 1, 1, 3, 0, 'moth #a87c8e #6b4358 button', 'Has opinions about wool.'),
    F('u', 'Lamp Dancer', 1, 2, 1, { arrive: { draw: 1 } }, 'moth #f2d06b #d98a3d bow', 'Knows it’s a bad idea. Does it anyway.'),
    F('u', 'Sock Nibbler', 1, 1, 1, { arrive: { lull: 1 } }, 'sock #e9716f #fff0e0', 'So that’s where they go.'),
    F('c', 'Silk Cousins', 2, 4, 3, 0, 'moth #f3e9f2 #c98fb2', 'Second cousins, twice unravelled.'),
    F('c', 'Flutter Scout', 2, 3, 2, { sleep: { draw: 1 } }, 'moth #7fb58a #40704f scout', 'Badge in navigation. Lost it.'),
    F('r', 'Moth Mother', 3, 3, 3, { aura: 2 }, 'moth #e8dcc0 #b5533c shawl', 'Four hundred children, all favourites.'),
    F('u', 'Sweater Critic', 3, 4, 3, { arrive: { lull: 3 } }, 'moth #6f8fae #2f4a63 specs', 'Three stars. Bit chewy.'),
    F('u', 'Curtain Crowd', 3, 2, 3, { crowd: 1 }, 'curtain #c4506a #f1b9a5', 'You’re the show.'),
    F('r', 'Nap Committee', 3, 3, 5, { dAura: 1 }, 'cocoon #d7e2c4 #8aa36f', 'All in favour, say zzz.'),
    F('c', 'Cloud of Wings', 4, 6, 5, 0, 'swarm #f4efe2 #a9bfa0', 'Don’t wear your good hat.'),
    F('r', 'Chandelier Queen', 5, 5, 4, { crowd: 2 }, 'moth #ffe6a3 #b8862f crown', 'Hold court? She holds the ceiling.'),
    M('u', 'Swarm the Bulb', 2, { linger: 1 }, 'swarmbulb #ffe08a #6d9a78', 'Everyone. Now. The light.'),
  ],
  any: [
    F('c', 'Paper Boy', 2, 3, 2, 0, 'person #b87a55 #d9b25f flat', 'Tomorrow’s news, slightly damp.'),
    F('c', 'Lost Umbrella', 3, 4, 4, 0, 'umbrella #3f8f8a #f2c14e', 'It isn’t lost. It left.'),
    F('c', 'Someone’s Grandad', 3, 5, 2, 0, 'person #f0cbb0 #8b9a6b beard', 'Not yours. But he’ll do.'),
    F('u', 'Teapot Philosopher', 4, 5, 3, { arrive: { draw: 1 } }, 'teapot #f6f1ea #4f86a8', 'I steep, therefore I am.'),
    F('u', 'Night Bus', 5, 7, 5, 0, 'bus #d8453b #ffe9b8', 'Stops everywhere except your stop.'),
    M('c', 'Hush Now', 2, { lull: 5 }, 'hush #d9e2ea #5d7f95', 'Shhh. Shhhhh. There.'),
    M('c', 'Midnight Snack', 1, { draw: 3 }, 'snack #ffd9a0 #c8744a', 'It doesn’t count if it’s dark.'),
    M('r', 'Weighted Blanket', 4, { lull: 9 }, 'blanket #8aa9b8 #dcb8c4', 'Resistance is snuggly.'),
  ],
};
export const CARDS = Object.entries(byFamily).flatMap(([fam, list]) => list.map(c => ({ ...c, fam })));
export const CARD = Object.fromEntries(CARDS.map(c => [c.id, c]));

const n = (k, one) => k === 1 ? 'a ' + one : k + ' ' + one + 's', hrs = k => k + (k === 1 ? ' hour' : ' hours');
const say = {
  draw: k => `draw ${n(k, 'card')}`,
  push: k => `your opponent loses ${hrs(k)}`,
  back: k => `move your marker back ${hrs(k)}`,
  doze: () => 'turn one of your waking Folk',
  wake: () => 'wake one of your dreaming Folk',
};
const cap = s => s[0].toUpperCase() + s.slice(1);
/** Rules text as [label, sentence] pairs. */
export function rules(c) {
  const x = c.fx, o = [];
  if (x.arrive) o.push(['Arrive', list(x.arrive, k => `lull a Folk here with ${k} Glow or less`)]);
  if (x.sleep) o.push(['Falls asleep', list(x.sleep)]);
  if (x.aura) o.push(['While awake', `your other Folk here have +${x.aura} Glow.`]);
  if (x.crowd) o.push(['While awake', `+${x.crowd} Glow for each other Folk you have here.`]);
  if (x.alone) o.push(['While awake', `+${x.alone} Glow if it’s your only Folk here.`]);
  if (x.dAura) o.push(['While dreaming', `your other Folk here have +${x.dAura} Glow.`]);
  if (x.dim) o.push(['While dreaming', `opposing Folk here have −${x.dim} Glow.`]);
  if (!c.folk) o.push(['', x.linger ? `Leave this at a place until the Bell. Your Folk there have +${x.linger} Glow.` : cap(list(x, k => `lull any opposing Folk with ${k} Glow or less`))]);
  return o;
}
const list = (e, lull) => Object.entries(e).map(([k, v]) => k === 'lull' ? lull(v) : say[k](v)).join(', then ') + '.';

// Ready-made 24-card decks: two of each.
const pair = names => names.flatMap(x => [x, x]).map(x => { if (!CARD[x]) throw Error('no card ' + x); return x; });
const basics = ['hush-now', 'paper-boy', 'lost-umbrella'];
export const STARTERS = {
  lamp: pair(['wick-apprentice', 'match-seller', 'porch-sitter', 'choir-of-bulbs', 'night-watchman', 'bonfire-aunt', 'lighthouse-keeper', 'parade-marshal', 'rise-and-shine', ...basics]),
  sleep: pair(['pillow-thief', 'yawning-cat', 'barefoot-baker', 'bedtime-reader', 'stairwell-ghost', 'quilt-giant', 'moonlit-barber', 'whale-in-the-attic', 'lullaby', ...basics]),
  clock: pair(['spare-cog', 'second-hand', 'cuckoo-courier', 'early-bird', 'snooze-button', 'pendulum-twins', 'overtime-clerk', 'grandmother-clock', 'borrowed-hour', ...basics]),
  moth: pair(['dust-moth', 'coat-closet-moth', 'lamp-dancer', 'silk-cousins', 'flutter-scout', 'moth-mother', 'sweater-critic', 'cloud-of-wings', 'swarm-the-bulb', ...basics]),
};
export const DECK_SIZE = 24, MAX_COPIES = 2, MAX_FAMILIES = 2;
/** Problems with a deck, as sentences. Empty means it's legal. */
export function deckIssues(ids) {
  const out = [], cnt = {}, fam = new Set();
  for (const id of ids) { cnt[id] = (cnt[id] || 0) + 1; if (CARD[id].fam !== 'any') fam.add(CARD[id].fam); }
  if (ids.length !== DECK_SIZE) out.push(ids.length < DECK_SIZE ? `Add ${DECK_SIZE - ids.length} more.` : `Remove ${ids.length - DECK_SIZE}.`);
  if (fam.size > MAX_FAMILIES) out.push('Use at most two families.');
  if (Object.values(cnt).some(v => v > MAX_COPIES)) out.push('At most two of each card.');
  return out;
}
export const PACK_SIZE = 12;
/** A 12-card pack: 7 common, 3 uncommon, 1 rare, 1 Moonlit special. No repeats; at least four cheap cards. */
export function openPack(r) {
  const of = k => CARDS.filter(c => c.r === k), take = (a, k) => { a = a.slice(); const o = []; while (k--) o.push(a.splice((r() * a.length) | 0, 1)[0]); return o; };
  for (;;) {
    const p = [...take(of('c'), 7), ...take(of('u'), 3), ...take(of('r'), 1)], x = r(), left = of(x < .6 ? 'c' : x < .9 ? 'u' : 'r').filter(c => !p.includes(c));
    const all = [...p, take(left, 1)[0]];
    if (all.filter(c => c.h <= 2).length >= 4) return all.map((c, i) => ({ id: c.id, moonlit: i === 11 }));
  }
}
