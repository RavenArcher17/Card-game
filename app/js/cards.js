// The card pool. Data only: rules text is generated from it, so text and behaviour can't disagree.
//
// Types: folk, moment (once), keepsake (stays), alarm (goes off later), dreamer (your leader).
// Folk have a waking half (w, a) and a dreaming half (d, z). Only the half that's the right way up counts.
// Everything must be playable on paper: no hidden counters, and nothing that needs a choice on someone else's turn.
export const FAMILIES = {
  lamp: { name: 'Lamplighters', blurb: 'Light lanterns of your own, and stand guard over them.', how: 'Make lanterns' },
  sleep: { name: 'Sleepwalkers', blurb: 'More dangerous asleep than awake. Beating them only helps.', how: 'Raid while dreaming' },
  clock: { name: 'Clockmenders', blurb: 'Steal hours from rivals and take more turns than anyone.', how: 'Steal time' },
  moth: { name: 'Mothkin', blurb: 'A cloud of tiny thieves. Too many to stop.', how: 'Swarm' },
  any: { name: 'Neutral', blurb: 'Friends of everybody.', how: 'Fits any deck' },
};
export const RARITY = { c: { name: 'Common', cost: 40, back: 8 }, u: { name: 'Uncommon', cost: 90, back: 18 }, r: { name: 'Rare', cost: 200, back: 40 }, d: { name: 'Dreamer', cost: 250, back: 0 } };
export const SETS = { first: { name: 'First Sleep', theme: 'town' } };
export const TYPES = { folk: 'Folk', moment: 'Moment', keepsake: 'Keepsake', alarm: 'Alarm', dreamer: 'Dreamer' };

const slug = n => n.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
const base = (type, r, name, h, art, say) => ({ id: slug(name), name, type, r, h, art, say, set: 'first' });
const F = (r, name, h, w, d, a, z, art, say) => ({ ...base('folk', r, name, h, art, say), w, d, a: a || {}, z: z || {} });
const M = (r, name, h, a, art, say) => ({ ...base('moment', r, name, h, art, say), a });
const K = (r, name, h, a, art, say) => ({ ...base('keepsake', r, name, h, art, say), a });
const A = (r, name, h, after, a, art, say) => ({ ...base('alarm', r, name, h, art, say), after, a });
const D = (name, h, a, art, say) => ({ ...base('dreamer', 'd', name, h, art, say), a });

const byFamily = {
  lamp: [
    D('Parade Marshal', 2, { ready: 1 }, 'person #6f452f #c2305a top', 'Every night deserves a brass band.'),
    D('Torch Bear', 3, { lull: 3 }, 'bear #a86b43 #f6a531', 'Hibernation is for other people.'),
    F('c', 'Wick Apprentice', 1, 2, 2, 0, { gone: { draw: 1 } }, 'candle #fff3d6 #e4572e', 'Burns the candle at the usual end.'),
    F('u', 'Firefly Jar', 1, 2, 3, { alone: 3 }, 0, 'jar #bfe8dc #f6c945', 'Shy in company. Dazzling alone.'),
    F('c', 'Match Seller', 2, 3, 1, { arrive: { draw: 1 } }, 0, 'person #f2c6a0 #c8553d flat', 'Three for a penny, one for luck.'),
    F('c', 'Porch Sitter', 2, 2, 3, { guard: 1 }, { guard: 1 }, 'person #8d5a3b #f5f0e6 bun', 'Knows every footstep on the street.'),
    F('c', 'Candle Twins', 2, 4, 3, 0, { aura: 1 }, 'candles #ffd9c7 #3d8a8a', 'They finish each other’s wax.'),
    F('u', 'Choir of Bulbs', 3, 4, 3, { aura: 1 }, 0, 'bulb #ffe79a #a8763e', 'They only know the one bright note.'),
    F('c', 'Night Watchman', 3, 3, 2, { guard: 1 }, 0, 'person #e8b48c #31586b helmet', 'Nothing gets past him. Except sleep.'),
    F('r', 'Toast Owl', 4, 5, 2, { arrive: { wake: 1 } }, 0, 'owl #b5794a #ffe0a8', 'Breakfast is a state of mind.'),
    F('u', 'Bonfire Aunt', 4, 6, 3, { arrive: { lull: 3 } }, 0, 'person #c98560 #e4572e flame', 'Her stories knock children out cold.'),
    F('r', 'Lighthouse Keeper', 6, 4, 3, { midnight: { light: 1 } }, 0, 'lighthouse #fdf6ec #d8423a', 'The nearest sea is forty miles away.'),
    M('c', 'Rise and Shine', 3, { wakeAll: 1 }, 'sunrise #ffd25a #f28c5b', 'Five more minutes? No.'),
    M('u', 'Lantern Festival', 4, { light: 1, draw: 1 }, 'lanterns #ffd95a #e4572e', 'Bring a match. Bring a friend.'),
    K('u', 'Storm Lantern', 1, { bright: 1 }, 'lantern #ffd95a #35606b', 'Weatherproof. Mostly.'),
    K('r', 'Lamp Oil', 5, { midnight: { light: 1 } }, 'oil #f3b04a #7a4a2b', 'Do not drink. Again.'),
    A('u', 'Grand Opening', 3, 9, { light: 1, draw: 1 }, 'curtains #c4506a #ffd95a', 'Doors at eight. Bring your own chair.'),
  ],
  sleep: [
    D('Snoring Moon', 1, { doze: 1, draw: 2 }, 'moon #f6eec2 #c9b26b', 'That’s not thunder.'),
    D('Sofa Captain', 1, { wake: 1 }, 'person #edb893 #2f5d62 captain', 'Goes down with the cushions.'),
    F('c', 'Pillow Thief', 1, 2, 4, 0, { walk: 1, burglar: 1 }, 'pillow #f7f3ff #7d8fd6', 'Always sleeps on the evidence.'),
    F('c', 'Snail in Slippers', 1, 1, 3, { guard: 1 }, { guard: 1 }, 'snail #e6c9a8 #c96f8a', 'Late for tomorrow. Early for Thursday.'),
    F('u', 'Yawning Cat', 2, 5, 3, { sleep: { draw: 2 } }, 0, 'cat #f3a65a #fff2df', 'It’s catching.'),
    F('c', 'Barefoot Baker', 2, 4, 5, 0, { midnight: { draw: 1 } }, 'person #f1c9a5 #fdfdfd chef', 'Best loaves are made with eyes shut.'),
    F('u', 'Dream Postmouse', 2, 4, 3, 0, { midnight: { pushAll: 2 } }, 'mouse #b9b4c9 #e58fa3', 'Delivers yesterday’s letters tomorrow.'),
    F('u', 'Bedtime Reader', 3, 5, 5, { arrive: { lull: 3 } }, 0, 'person #d9a27a #4a6fa5 glasses', 'No one has ever heard the ending.'),
    F('c', 'Stairwell Ghost', 3, 5, 7, { nap: 1 }, { walk: 1 }, 'ghost #eef4ff #9db4e8', 'Only haunts the third step. Mind it.'),
    F('c', 'Quilt Giant', 4, 6, 9, { nap: 1 }, { guard: 1 }, 'giant #8fb2d9 #e79bb0', 'Tuck in one side, the other pops out.'),
    F('r', 'Moonlit Barber', 3, 5, 5, { nap: 1 }, { aura: 2 }, 'person #7a4a35 #e9edf7 beard', 'You wake with excellent hair and questions.'),
    F('r', 'Whale in the Attic', 4, 9, 12, { nap: 1 }, { walk: 1 }, 'whale #5d8fc7 #dcecf7', 'We stopped asking how it got up there.'),
    M('c', 'Lullaby', 1, { doze: 1, draw: 3 }, 'note #cdd9ff #6f7fcb', 'Second verse, same as the zzz.'),
    M('c', 'Counting Sheep', 2, { lull: 4, draw: 1 }, 'sheep #ffffff #5b6b8a', 'Nobody has ever got past forty.'),
    K('u', 'Music Box', 1, { onSleep: { draw: 1 } }, 'musicbox #c98fb2 #6b4a8a', 'Plays one tune. You know the one.'),
    K('u', 'Feather Bed', 1, { easy: 1 }, 'bed #f7f3ff #7d8fd6', 'Easy to get into. Easier than getting out.'),
    A('r', 'Bedtime', 1, 5, { hushSmall: 3 }, 'moonclock #cdd9ff #3c4a8f', 'No arguments. Teeth first.'),
  ],
  clock: [
    D('Grandmother Clock', 1, { pushAll: 1, draw: 1 }, 'tallclock #9b5f3c #ffe9c4', 'Strikes thirteen when she’s cross.'),
    D('Leap Day Lizard', 1, { draw: 2 }, 'lizard #6fb56a #f3d35c', 'Six years old. Has been for ages.'),
    F('c', 'Spare Cog', 1, 2, 1, 0, { gone: { back: 2 } }, 'cog #d79a5b #8a5a34', 'Left over. Nobody knows from what.'),
    F('c', 'Egg Timer', 1, 2, 1, { sleep: { pushAll: 1 } }, 0, 'timer #ffe9d1 #e05d4b', 'Soft-boiled. Hard-hearted.'),
    F('u', 'Second Hand', 2, 3, 1, { raid: { back: 1 } }, 0, 'hand #f0b895 #3f7d84', 'Previously owned by a first hand.'),
    F('c', 'Cuckoo Courier', 2, 3, 2, { arrive: { push: 2 } }, 0, 'bird #5aa7a0 #f3c14b', 'Express delivery, on the hour.'),
    F('c', 'Early Bird', 3, 5, 2, { early: 1 }, 0, 'bird #e8604c #f6cf5e', 'The worm would like a word.'),
    F('u', 'Snooze Button', 3, 2, 2, { arrive: { push: 3 } }, 0, 'button #ef6a5a #ffd9c9', 'The most powerful being in town.'),
    F('c', 'Pocket Watchdog', 3, 3, 2, { guard: 1 }, { rise: 1 }, 'dog #c79a6b #8a5a34', 'All tick, some bite.'),
    F('c', 'Pendulum Twins', 4, 6, 5, 0, { rise: 1 }, 'clock #fff1dc #b9563f', 'One’s always coming as the other goes.'),
    F('u', 'Overtime Clerk', 4, 5, 3, { midnight: { back: 2 } }, 0, 'person #e9bd97 #5b6b7a visor', 'Asleep at the desk still counts.'),
    F('r', 'Midnight Tailor', 4, 5, 3, { midnight: { draw: 2 } }, 0, 'person #5e3a2a #b03a5b curl', 'Takes in the evenings by an inch.'),
    M('c', 'Borrowed Hour', 1, { push: 3 }, 'hourglass #ffd8c2 #e0705c', 'You’ll never notice it’s gone.'),
    M('u', 'Daylight Saving', 2, { pushAll: 2, draw: 1 }, 'sunclock #ffd95a #d8604c', 'Nobody knows who’s saving it, or for what.'),
    K('r', 'Pocket Watch', 2, { swift: 1 }, 'watch #f1c456 #8a5a34', 'Runs fast. So do you.'),
    K('u', 'Sundial', 3, { midnight: { back: 2 } }, 'sundial #e9dcc4 #8f7f66', 'Useless at midnight. Allegedly.'),
    A('u', 'Overwound', 1, 4, { pushAll: 3 }, 'spring #d79a5b #c2443a', 'One more turn won’t hurt.'),
  ],
  moth: [
    D('Moth Mother', 4, { light: 1, ifTeam: 6 }, 'moth #e8dcc0 #b5533c shawl', 'Four hundred children, all favourites.'),
    D('Chandelier Queen', 3, { steal: 1 }, 'moth #ffe6a3 #b8862f crown', 'Hold court? She holds the ceiling.'),
    F('c', 'Dust Moth', 1, 2, 2, 0, 0, 'moth #cdbfa6 #8f7f66', 'Mostly dust.'),
    F('c', 'Coat-Closet Moth', 1, 1, 2, 0, { rise: 1 }, 'moth #a87c8e #6b4358 button', 'Has opinions about wool.'),
    F('u', 'Lamp Dancer', 1, 2, 1, { arrive: { draw: 1 } }, 0, 'moth #f2d06b #d98a3d bow', 'Knows it’s a bad idea. Does it anyway.'),
    F('u', 'Sock Nibbler', 1, 1, 1, { early: 1 }, 0, 'sock #e9716f #fff0e0', 'So that’s where they go.'),
    F('c', 'Silk Cousins', 2, 4, 2, 0, 0, 'moth #f3e9f2 #c98fb2', 'Second cousins, twice unravelled.'),
    F('c', 'Flutter Scout', 2, 3, 1, { rob: { draw: 1 } }, 0, 'moth #7fb58a #40704f scout', 'Badge in navigation. Lost it.'),
    F('u', 'Sweater Critic', 3, 4, 2, { arrive: { lull: 3 } }, 0, 'moth #6f8fae #2f4a63 specs', 'Three stars. Bit chewy.'),
    F('c', 'Curtain Crowd', 4, 1, 3, { crowd: 1 }, { guard: 1 }, 'curtain #c4506a #f1b9a5', 'You’re the show.'),
    F('u', 'Nap Committee', 3, 3, 4, 0, { aura: 1 }, 'cocoon #d7e2c4 #8aa36f', 'All in favour, say zzz.'),
    F('r', 'Cloud of Wings', 4, 4, 3, { burglar: 1 }, 0, 'swarm #f4efe2 #a9bfa0', 'Don’t wear your good hat.'),
    M('r', 'Swarm the Bulb', 1, { readyAll: 1, draw: 1 }, 'swarmbulb #ffe08a #6d9a78', 'Everyone. Now. The light.'),
    M('u', 'Sticky Fingers', 1, { steal: 1, draw: 1 }, 'jam #e4572e #fff0e0', 'It was like this when we got here.'),
    K('r', 'Open Window', 1, { smallBlock: 2 }, 'window #bfe3e6 #6d9a78', 'Somebody left the light on, too.'),
    K('u', 'Moth-Eaten Map', 1, { smallBright: 2 }, 'map #f0dfb4 #b5533c', 'The holes are the best bit.'),
    A('u', 'Full Moon', 1, 5, { readyAll: 1, draw: 1 }, 'fullmoon #fff4c4 #6d9a78', 'It’s basically a very big lamp.'),
  ],
  any: [
    F('c', 'Paper Boy', 2, 3, 2, 0, 0, 'person #b87a55 #d9b25f flat', 'Tomorrow’s news, slightly damp.'),
    F('c', 'Lost Umbrella', 3, 3, 3, { guard: 1 }, 0, 'umbrella #3f8f8a #f2c14e', 'It isn’t lost. It left.'),
    F('c', 'Someone’s Grandad', 3, 5, 2, 0, 0, 'person #f0cbb0 #8b9a6b beard', 'Not yours. But he’ll do.'),
    F('u', 'Teapot Philosopher', 3, 3, 3, { arrive: { draw: 2 } }, 0, 'teapot #f6f1ea #4f86a8', 'I steep, therefore I am.'),
    F('u', 'Night Bus', 4, 8, 4, 0, 0, 'bus #d8453b #ffe9b8', 'Stops everywhere except your stop.'),
    M('c', 'Hush Now', 2, { lull: 5 }, 'hush #d9e2ea #5d7f95', 'Shhh. Shhhhh. There.'),
    M('c', 'Midnight Snack', 1, { draw: 3 }, 'snack #ffd9a0 #c8744a', 'It doesn’t count if it’s dark.'),
    M('r', 'Weighted Blanket', 2, { lull: 9 }, 'blanket #8aa9b8 #dcb8c4', 'Resistance is snuggly.'),
    K('u', 'Night Light', 1, { midnight: { draw: 1 } }, 'nightlight #ffe79a #7fb5b8', 'Just in case.'),
    K('c', 'House Key', 2, { toll: 1 }, 'key #f1c456 #8a5a34', 'Now, where did you put it?'),
    A('c', 'Rooster', 1, 3, { everyoneWakes: 1 }, 'rooster #fff7ec #d8423a', 'No respect for anybody.'),
    A('u', 'Lights Out', 1, 6, { hushBest: 1 }, 'switch #f6f1ea #35606b', 'Last one up gets the switch.'),
  ],
};
export const ALL = Object.entries(byFamily).flatMap(([fam, list]) => list.map(c => ({ ...c, fam, folk: c.type === 'folk' })));
export const CARDS = ALL.filter(c => c.type !== 'dreamer'), DREAMERS = ALL.filter(c => c.type === 'dreamer');
export const CARD = Object.fromEntries(ALL.map(c => [c.id, c]));

// ---------- rules text ----------
const n = (k, one) => k === 1 ? 'a ' + one : k + ' ' + one + 's', hrs = k => k + (k === 1 ? ' hour' : ' hours'), cap = s => s[0].toUpperCase() + s.slice(1);
const DO = {
  draw: k => `draw ${n(k, 'card')}`, light: k => `light ${n(k, 'new lantern')}`, back: k => `get ${hrs(k)} back`,
  push: k => `a rival loses ${hrs(k)}`, pushAll: k => `every rival loses ${hrs(k)}`,
  lull: k => `put a rival’s Folk with ${k} Glow or less to sleep`, wake: () => 'wake one of your Folk', wakeAll: () => 'wake all your Folk', doze: () => 'put one of your own Folk to sleep',
  ready: () => 'one of your tired Folk is ready again', readyAll: () => 'all your Folk are ready again', steal: k => `steal ${n(k, 'lantern')} from a rival who has more than you`,
  hushSmall: k => `everyone’s Folk with ${k} Glow or less fall asleep`, hushBest: () => 'each player’s strongest waking Folk falls asleep', everyoneWakes: () => 'everyone’s Folk wake up',
};
const list = e => cap(Object.entries(e).filter(([k]) => DO[k]).map(([k, v]) => DO[k](v)).join(', then ')) + '.';
const HALF = {
  arrive: e => ['Arrive', list(e)], sleep: e => ['Falls asleep', list(e)], midnight: e => ['Midnight', list(e)], raid: e => ['Raids', list(e)], rob: e => ['Steals', list(e)], gone: e => ['Leaves', list(e)],
  guard: () => ['Guard', 'Has to block, even when tired. Can block two.'], nap: () => ['', 'Arrives asleep.'], early: () => ['Quick', 'Raids with it take no time.'], burglar: () => ['Burglar', 'Steals 2 lanterns, not 1.'], walk: () => ['Sleepwalk', 'Can raid while dreaming. Wakes up if beaten.'], rise: () => ['Light sleeper', 'Wakes up at Midnight.'],
  aura: k => ['', `Your other waking Folk have +${k} Glow.`], crowd: k => ['', `+${k} Glow for each other Folk you have.`], alone: k => ['', `+${k} Glow if it’s your only waking Folk.`],
};
const KEEP = {
  midnight: e => ['Midnight', list(e)], bright: k => ['', `Your waking Folk have +${k} Glow.`], onSleep: e => ['', `When one of your Folk falls asleep, ${list(e).toLowerCase()}`], easy: k => ['', `Waking your Folk costs ${hrs(k)} less.`],
  swift: k => ['', `Your raids cost ${hrs(k)} less.`], smallBlock: k => ['', `Your Folk that cost ${k} or less can block even when tired.`], smallBright: k => ['', `Your waking Folk that cost ${k} or less have +1 Glow.`], toll: k => ['', `Raids against you cost ${hrs(k)} more.`],
};
const half = (o, T) => Object.entries(o).filter(([k]) => T[k]).map(([k, v]) => T[k](v));
/** { top, dream }: rules text for each half, as [keyword, sentence] pairs. */
export function rules(c) {
  if (c.type === 'folk') return { top: half(c.a, HALF), dream: half(c.z, HALF) };
  if (c.type === 'keepsake') return { top: half(c.a, KEEP), dream: [] };
  if (c.type === 'alarm') return { top: [[`In ${hrs(c.after)}`, list(c.a)]], dream: [] };
  if (c.type === 'dreamer') return { top: [['Once a day', (c.a.ifTeam ? `If you have ${c.a.ifTeam} or more Folk, ` + list(c.a).toLowerCase() : list(c.a))]], dream: [] };
  return { top: [['', list(c.a)]], dream: [] };
}

// ---------- decks and packs ----------
const pair = names => names.flatMap(x => [x, x]).map(x => { if (!CARD[x]) throw Error('no card ' + x); return x; });
export const STARTERS = {
  lamp: { dreamer: 'parade-marshal', cards: pair(['wick-apprentice', 'match-seller', 'porch-sitter', 'candle-twins', 'choir-of-bulbs', 'night-watchman', 'bonfire-aunt', 'lighthouse-keeper', 'storm-lantern', 'grand-opening', 'paper-boy', 'hush-now']) },
  sleep: { dreamer: 'snoring-moon', cards: pair(['pillow-thief', 'snail-in-slippers', 'yawning-cat', 'barefoot-baker', 'bedtime-reader', 'stairwell-ghost', 'quilt-giant', 'moonlit-barber', 'music-box', 'lullaby', 'paper-boy', 'hush-now']) },
  clock: { dreamer: 'grandmother-clock', cards: pair(['spare-cog', 'second-hand', 'cuckoo-courier', 'early-bird', 'snooze-button', 'pocket-watchdog', 'pendulum-twins', 'overtime-clerk', 'sundial', 'overwound', 'paper-boy', 'hush-now']) },
  moth: { dreamer: 'moth-mother', cards: pair(['dust-moth', 'coat-closet-moth', 'lamp-dancer', 'silk-cousins', 'flutter-scout', 'sweater-critic', 'curtain-crowd', 'cloud-of-wings', 'moth-eaten-map', 'full-moon', 'lost-umbrella', 'hush-now']) },
};
export const DECK_SIZE = 24, MAX_COPIES = 2, MAX_FAMILIES = 2;
/** Problems with a deck { dreamer, cards }, as sentences. Empty means it's legal. */
export function deckIssues({ dreamer, cards }) {
  const out = [], cnt = {}, fam = new Set();
  for (const id of cards) { cnt[id] = (cnt[id] || 0) + 1; if (CARD[id].fam !== 'any') fam.add(CARD[id].fam); }
  if (CARD[dreamer]?.type !== 'dreamer') out.push('Choose a Dreamer.'); else fam.add(CARD[dreamer].fam);
  if (cards.length !== DECK_SIZE) out.push(cards.length < DECK_SIZE ? `Add ${DECK_SIZE - cards.length} more.` : `Remove ${cards.length - DECK_SIZE}.`);
  if (fam.size > MAX_FAMILIES) out.push('Use at most two families, counting your Dreamer’s.');
  if (Object.values(cnt).some(v => v > MAX_COPIES)) out.push('At most two of each card.');
  return out;
}
/** A 12-card pack: 7 common, 3 uncommon, 1 rare, 1 Moonlit special. No repeats; at least 4 cheap cards and 7 Folk. */
export function openPack(r) {
  const of = k => CARDS.filter(c => c.r === k), take = (a, k) => { a = a.slice(); const o = []; while (k--) o.push(a.splice((r() * a.length) | 0, 1)[0]); return o; };
  for (;;) {
    const p = [...take(of('c'), 7), ...take(of('u'), 3), ...take(of('r'), 1)], x = r(), left = of(x < .6 ? 'c' : x < .9 ? 'u' : 'r').filter(c => !p.includes(c));
    const all = [...p, take(left, 1)[0]];
    if (all.filter(c => c.h <= 2).length >= 4 && all.filter(c => c.folk).length >= 7) return all.map((c, i) => ({ id: c.id, moonlit: i === 11 }));
  }
}
