// The card pool. Data only: rules text is generated from it, so text and behaviour can't disagree.
//
// Types: folk, moment (once), keepsake (stays), alarm (goes off at the next Nightfall or Daybreak), time (your hours), dreamer (your leader).
// Folk have a day side (w, a) and a night side (d, z). Only the side that's the right way up counts.
// A Moment with now: true is a Surprise. It can also be played in the middle of a raid.
// Everything must be playable on paper: nothing hidden to keep track of (Glow gained for good is a bead on the card), and nothing that happens by itself may need a choice.
import { more } from './more.js';
export const FAMILIES = {
  lamp: { name: 'Lamplighters', blurb: 'Rule the day. Keep relighting your lanterns, then burn everyone else’s out.', how: 'Own the day' },
  sleep: { name: 'Sleepwalkers', blurb: 'Harmless at noon. Enormous after dark.', how: 'Own the night' },
  clock: { name: 'Clockmenders', blurb: 'More hours, bigger turns, and sometimes two in a row.', how: 'Bend time' },
  moth: { name: 'Mothkin', blurb: 'One moth is nothing. There is never one moth.', how: 'Swarm' },
  any: { name: 'Neutral', blurb: 'Friends of everybody.', how: 'Fits any deck' },
};
export const RARITY = { c: { name: 'Common', cost: 40, back: 8 }, u: { name: 'Uncommon', cost: 90, back: 18 }, r: { name: 'Rare', cost: 200, back: 40 }, t: { name: 'Tall Tale', cost: 500, back: 120 }, d: { name: 'Dreamer', cost: 250, back: 0 }, b: { name: 'Free in every deck', cost: 0, back: 0 } };
export const SETS = { first: { name: 'First Sleep', theme: 'town' } };
export const TYPES = { folk: 'Folk', moment: 'Moment', keepsake: 'Keepsake', alarm: 'Alarm', time: 'Time', dreamer: 'Dreamer' };

const slug = n => n.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
const base = (type, r, name, h, art, say) => ({ id: slug(name), name, type, r, h, art, say, set: 'first' });
const F = (r, name, h, w, d, a, z, art, say) => ({ ...base('folk', r, name, h, art, say), w, d, a: a || {}, z: z || {} });
const M = (r, name, h, a, art, say) => ({ ...base('moment', r, name, h, art, say), a });
const S = (...x) => ({ ...M(...x), now: true });
const K = (r, name, h, a, art, say) => ({ ...base('keepsake', r, name, h, art, say), a });
const A = (r, name, h, at, a, art, say) => ({ ...base('alarm', r, name, h, art, say), at, a }); // at: 'night' or 'day'
const T = (r, name, a, art, say) => ({ ...base('time', r, name, 0, art, say), a });
const D = (name, h, a, art, say) => ({ ...base('dreamer', 'd', name, h, art, say), a });

const byFamily = {
  lamp: [
    D('Parade Marshal', 2, { boost: 2 }, 'person #6f452f #c2305a top', 'Every night deserves a brass band.'),
    D('Torch Bear', 1, { light: 2 }, 'bear #a86b43 #f6a531', 'Hibernation is for other people.'),
    F('c', 'Wick Apprentice', 1, 2, 2, 0, { gone: { draw: 1 } }, 'candle #fff3d6 #e4572e', 'Burns the candle at the usual end.'),
    F('u', 'Firefly Jar', 2, 2, 3, { flutter: 1, turn: { light: 1 } }, 0, 'jar #bfe8dc #f6c945', 'Shy in company. Dazzling alone.'),
    F('c', 'Match Seller', 2, 3, 2, { arrive: { draw: 1 } }, 0, 'person #f2c6a0 #c8553d flat', 'Three for a penny, one for luck.'),
    F('c', 'Porch Sitter', 2, 3, 3, { guard: 1 }, { guard: 1 }, 'person #8d5a3b #f5f0e6 bun', 'Knows every footstep on the street.'),
    F('c', 'Candle Twins', 2, 4, 2, { arrive: { light: 2 } }, 0, 'candles #ffd9c7 #3d8a8a', 'They finish each other’s wax.'),
    F('u', 'Choir of Bulbs', 4, 4, 3, { aura: 1 }, 0, 'bulb #ffe79a #a8763e', 'They only know the one bright note.'),
    F('c', 'Night Watchman', 3, 6, 3, { guard: 1 }, 0, 'person #e8b48c #31586b helmet', 'Nothing gets past him. Except sleep.'),
    F('r', 'Toast Owl', 5, 5, 3, { flutter: 1, arrive: { rescue: 1 } }, 0, 'owl #b5794a #ffe0a8', 'Breakfast is a state of mind.'),
    F('u', 'Bonfire Aunt', 5, 6, 4, { arrive: { beat: 4 } }, 0, 'person #c98560 #e4572e flame', 'Her stories knock children out cold.'),
    F('r', 'Lighthouse Keeper', 6, 7, 4, { turn: { light: 1 } }, { guard: 1 }, 'lighthouse #fdf6ec #d8423a', 'The nearest sea is forty miles away.'),
    F('t', 'Last Lamplighter', 6, 5, 4, { save: 3 }, { save: 3 }, 'person #f2c6a0 #c8553d top', 'One wick left. Plenty.'),
    M('t', 'Endless Afternoon', 4, { light: 4, longDay: 1 }, 'sunrise #ffe28a #e8744a', 'It’s still four o’clock. Somehow.'),
    F('c', 'Matchstick Racer', 2, 3, 2, { quick: 1, gone: { dim: 2 } }, 0, 'person #f2c6a0 #e4572e helmet', 'Brakes are extra.'),
    F('c', 'Soup Ladler', 3, 4, 3, { arrive: { light: 3 } }, { guard: 1 }, 'person #c98560 #e8744a bun', 'There’s always another bowl.'),
    F('u', 'Kettle Drummer', 3, 4, 3, { onLight: { boostAll: 1 } }, 0, 'person #edb893 #3f7d84 flat', 'Comes to the boil in the second verse.'),
    F('r', 'Festival Dragon', 6, 6, 5, { turn: { dim: 2 } }, { turn: { light: 2 } }, 'lizard #d8423a #f6c945', 'Forty feet long. Eighty feet.'),
    M('c', 'Burnt Toast', 2, { dim: 3 }, 'snack #4a3528 #e4572e', 'Scrape it off. No one will know.'),
    M('u', 'Both Ends', 2, { draw: 3, pay: 2 }, 'candles #fff3d6 #e4572e', 'Twice the light. Half the evening.'),
    S('c', 'Rise and Shine', 2, { day: 1, boostAll: 1 }, 'sunrise #ffd25a #f28c5b', 'Five more minutes? No.'),
    M('u', 'Lantern Festival', 2, { light: 4, draw: 1 }, 'lanterns #ffd95a #e4572e', 'Bring a match. Bring a friend.'),
    K('u', 'Storm Lantern', 2, { onLight: { dim: 1 } }, 'lantern #ffd95a #35606b', 'Weatherproof. Mostly.'),
    K('r', 'Lamp Oil', 4, { bright: 1 }, 'oil #f3b04a #7a4a2b', 'Do not drink. Again.'),
    F('u', 'Chimney Sweep', 4, 5, 3, { arrive: { sweep: 2 } }, 0, 'person #8d5a3b #4a3528 flat', 'Doesn’t do windows. Does everything else.'),
    K('u', 'Hot Bulb', 3, { onLight: { sweep: 1 } }, 'bulb #ffe79a #d8423a', 'They always say they’ll only look.'),
    A('u', 'Grand Opening', 3, 'day', { light: 3, draw: 2 }, 'curtains #c4506a #ffd95a', 'Doors at eight. Bring your own chair.'),
  ],
  sleep: [
    D('Snoring Moon', 2, { flip: 1 }, 'moon #f6eec2 #c9b26b', 'That’s not thunder.'),
    D('Sofa Captain', 3, { night: 1 }, 'person #edb893 #2f5d62 captain', 'Goes down with the cushions.'),
    F('c', 'Pillow Thief', 1, 1, 3, 0, { thief: 1 }, 'pillow #f7f3ff #7d8fd6', 'Always sleeps on the evidence.'),
    F('c', 'Snail in Slippers', 2, 1, 4, { guard: 1 }, { guard: 1 }, 'snail #e6c9a8 #c96f8a', 'Late for tomorrow. Early for Thursday.'),
    F('u', 'Yawning Cat', 2, 3, 2, { sleep: { draw: 1 } }, 0, 'cat #f3a65a #fff2df', 'It’s catching.'),
    F('c', 'Barefoot Baker', 3, 3, 4, 0, { wake: { draw: 1 } }, 'person #f1c9a5 #fdfdfd chef', 'Best loaves are made with eyes shut.'),
    F('u', 'Dream Postmouse', 3, 2, 2, 0, { flutter: 1, through: { draw: 1 } }, 'mouse #b9b4c9 #e58fa3', 'Delivers yesterday’s letters tomorrow.'),
    F('u', 'Bedtime Reader', 4, 3, 4, { arrive: { beat: 3 } }, 0, 'person #d9a27a #4a6fa5 glasses', 'No one has ever heard the ending.'),
    F('c', 'Stairwell Ghost', 3, 2, 4, 0, { flutter: 1 }, 'ghost #eef4ff #9db4e8', 'Only haunts the third step. Mind it.'),
    F('c', 'Quilt Giant', 5, 4, 8, 0, { guard: 1 }, 'giant #8fb2d9 #e79bb0', 'Tuck in one side, the other pops out.'),
    F('r', 'Moonlit Barber', 4, 3, 3, 0, { aura: 2 }, 'person #7a4a35 #e9edf7 beard', 'You wake with excellent hair and questions.'),
    F('r', 'Whale in the Attic', 6, 4, 12, { guard: 1 }, { heavy: 1 }, 'whale #5d8fc7 #dcecf7', 'We stopped asking how it got up there.'),
    F('t', 'Thing Under the Bed', 6, 2, 8, { sleep: { weakest: 1 } }, { heavy: 1 }, 'ghost #5b4a8a #aebfee', 'It’s frightened of mornings.'),
    F('c', 'Sleeptalker', 2, 2, 2, { sleep: { dim: 1 } }, { wake: { dim: 1 } }, 'person #edb893 #6f7fcb', 'Knows all your secrets. Tells them to the cat.'),
    F('c', 'Blanket Hog', 3, 2, 5, { guard: 1 }, { wake: { light: 3 } }, 'pillow #e6c9a8 #8fb2d9', 'You had half. Had.'),
    F('u', 'Night Mare', 4, 2, 5, 0, { quick: 1, flutter: 1 }, 'dog #4a4f9e #cdd9ff', 'Lovely in the mornings.'),
    F('c', 'Mattress Mammoth', 6, 3, 9, { guard: 1 }, { heavy: 1 }, 'giant #6f7fcb #f7f3ff', 'Extinct? No. Extra firm.'),
    F('r', 'Lucid Dreamer', 6, 4, 5, { onFlip: { light: 1 } }, { onFlip: { dim: 1 } }, 'person #d9a27a #3c4a8f curl', 'Knows it’s a dream. Is making the most of it.'),
    S('u', 'Toss and Turn', 1, { turnAll: 1, draw: 1 }, 'bed #cdd9ff #6f7fcb', 'The cold side. The other cold side.'),
    K('t', 'Second Moon', 4, { dreamy: 1 }, 'moon #e3dcff #8fa9e6', 'Don’t point. It’s shy.'),
    S('c', 'Lullaby', 1, { flip: 1, draw: 1 }, 'note #cdd9ff #6f7fcb', 'Second verse, same as the zzz.'),
    M('c', 'Counting Sheep', 3, { beat: 4 }, 'sheep #ffffff #5b6b8a', 'Nobody has ever got past forty.'),
    K('u', 'Music Box', 3, { onFlip: { light: 1 } }, 'musicbox #c98fb2 #6b4a8a', 'Plays one tune. You know the one.'),
    K('u', 'Feather Bed', 2, { nightBright: 1 }, 'bed #f7f3ff #7d8fd6', 'Easy to get into. Easier than getting out.'),
    F('u', 'Dream Catcher', 5, 3, 5, { sleep: { sweep: 2 } }, { guard: 1 }, 'person #e8b48c #6f7fcb bun', 'Throws the small ones back.'),
    M('c', 'Big Sneeze', 3, { sweep: 2 }, 'pillow #f7f3ff #7d8fd6', 'Bless you. Bless everybody.'),
    A('r', 'Bedtime', 3, 'night', { hushSmall: 3 }, 'moonclock #cdd9ff #3c4a8f', 'No arguments. Teeth first.'),
  ],
  clock: [
    D('Grandmother Clock', 4, { nap: 1 }, 'tallclock #9b5f3c #ffe9c4', 'Strikes thirteen when she’s cross.'),
    D('Leap Day Lizard', 3, { draw: 1, dim: 2 }, 'lizard #6fb56a #f3d35c', 'Six years old. Has been for ages.'),
    F('c', 'Spare Cog', 1, 1, 1, { turn: { hour: 1 } }, { turn: { hour: 1 } }, 'cog #d79a5b #8a5a34', 'Left over. Nobody knows from what.'),
    F('c', 'Egg Timer', 1, 2, 2, { gone: { dim: 3 } }, { gone: { dim: 3 } }, 'timer #ffe9d1 #e05d4b', 'Soft-boiled. Hard-hearted.'),
    F('u', 'Second Hand', 2, 3, 3, { restless: 1 }, { restless: 1 }, 'hand #f0b895 #3f7d84', 'Previously owned by a first hand.'),
    F('c', 'Cuckoo Courier', 2, 2, 3, { flutter: 1 }, { flutter: 1 }, 'bird #5aa7a0 #f3c14b', 'Express delivery, on the hour.'),
    F('c', 'Early Bird', 3, 5, 2, { quick: 1 }, 0, 'bird #e8604c #f6cf5e', 'The worm would like a word.'),
    F('u', 'Snooze Button', 4, 4, 4, { guard: 1, arrive: { tire: 1 } }, { guard: 1, arrive: { tire: 1 } }, 'button #ef6a5a #ffd9c9', 'The most powerful being in town.'),
    F('c', 'Pocket Watchdog', 3, 4, 5, { guard: 1 }, { guard: 1 }, 'dog #c79a6b #8a5a34', 'All tick, some bite.'),
    F('c', 'Pendulum Twins', 4, 6, 5, { guard: 1 }, 0, 'clock #fff1dc #b9563f', 'One’s always coming as the other goes.'),
    F('u', 'Overtime Clerk', 4, 4, 4, { turn: { hour: 2 } }, { turn: { draw: 1 } }, 'person #e9bd97 #5b6b7a visor', 'Asleep at the desk still counts.'),
    F('r', 'Midnight Tailor', 5, 5, 5, { turn: { draw: 1 } }, { restless: 1 }, 'person #5e3a2a #b03a5b curl', 'Takes in the evenings by an inch.'),
    F('u', 'Bell Ringer', 3, 3, 3, { onRing: { draw: 1 } }, { onRing: { draw: 1 } }, 'person #c98560 #d79a5b', 'Pardon?'),
    F('c', 'Wind-Up Rhino', 6, 7, 6, { heavy: 1 }, { heavy: 1 }, 'dog #c79a6b #8a5a34', 'Point it away from the china.'),
    A('c', 'Tea Time', 1, 'day', { light: 1, draw: 2 }, 'teapot #f1c456 #8a5a34', 'It’s always four somewhere.'),
    A('u', 'Rude Awakening', 2, 'day', { weakest: 1 }, 'moonclock #ffb7a0 #c2443a', 'It has a snooze. It won’t tell you where.'),
    M('u', 'Second Wind', 3, { ready: 1, more: 1 }, 'spring #f1c456 #3f7d84', 'Wind it again. Wind it again!'),
    K('r', 'Echo Chamber', 3, { echo: 1 }, 'sunclock #d79a5b #4a2030', 'Is anybody there? There? There?'),
    F('t', 'Two O’Clock Knight', 5, 5, 5, { twice: 1 }, { twice: 1 }, 'person #e9bd97 #8a5a34 helmet', 'Late for every battle. Twice.'),
    M('t', 'Yesterday Again', 4, { rewind: 1 }, 'hourglass #cfe3ff #b03a5b', 'You’ll remember this tomorrow. Or did you?'),
    M('c', 'Borrowed Hour', 1, { hour: 3, draw: 1 }, 'hourglass #ffd8c2 #e0705c', 'You’ll never notice it’s gone.'),
    M('u', 'Daylight Saving', 5, { again: 1 }, 'sunclock #ffd95a #d8604c', 'Nobody knows who’s saving it, or for what.'),
    K('r', 'Pocket Watch', 3, { swift: 1 }, 'watch #f1c456 #8a5a34', 'Runs fast. So do you.'),
    K('u', 'Sundial', 2, { turn: { hour: 1 } }, 'sundial #e9dcc4 #8f7f66', 'Useless at midnight. Allegedly.'),
    F('r', 'Clockwork Butler', 6, 5, 5, { arrive: { sweep: 2 } }, { arrive: { sweep: 2 } }, 'person #e9bd97 #2a2030 top', 'One does not care for flapping.'),
    A('c', 'Fire Drill', 2, 'day', { sweep: 2, draw: 1 }, 'moonclock #ffb7a0 #d8423a', 'Leave in twos. Leave quickly.'),
    A('u', 'Overwound', 3, 'night', { dim: 4 }, 'spring #d79a5b #c2443a', 'One more turn won’t hurt.'),
    S('c', 'Wrong Time', 2, { bounce: 1, draw: 1 }, 'hourglass #cfe3ff #3c5a8f', 'You’re early. Come back yesterday.'),
  ],
  moth: [
    D('Moth Mother', 3, { moth: 1 }, 'moth #e8dcc0 #b5533c shawl', 'Four hundred children, all favourites.'),
    D('Chandelier Queen', 4, { boostAll: 1 }, 'moth #ffe6a3 #b8862f crown', 'Hold court? She holds the ceiling.'),
    F('c', 'Dust Moth', 1, 1, 1, { flutter: 1 }, 0, 'moth #cdbfa6 #8f7f66', 'Mostly dust.'),
    F('c', 'Coat-Closet Moth', 2, 2, 2, { guard: 1, gone: { moth: 1 } }, { guard: 1, gone: { moth: 1 } }, 'moth #a87c8e #6b4358 button', 'Has opinions about wool.'),
    F('u', 'Lamp Dancer', 3, 2, 2, { flutter: 1, arrive: { dim: 2 } }, { flutter: 1, arrive: { dim: 2 } }, 'moth #f2d06b #d98a3d bow', 'Knows it’s a bad idea. Does it anyway.'),
    F('u', 'Sock Nibbler', 1, 1, 1, { quick: 1, gone: { dim: 1 } }, { quick: 1, gone: { dim: 1 } }, 'sock #e9716f #fff0e0', 'So that’s where they go.'),
    F('c', 'Silk Cousins', 3, 2, 2, { arrive: { moth: 2 } }, { arrive: { moth: 2 } }, 'moth #f3e9f2 #c98fb2', 'Second cousins, twice unravelled.'),
    F('c', 'Flutter Scout', 2, 2, 2, { guard: 1, flutter: 1 }, { guard: 1 }, 'moth #7fb58a #40704f scout', 'Badge in navigation. Lost it.'),
    F('u', 'Sweater Critic', 4, 3, 4, { arrive: { beat: 3 } }, { arrive: { beat: 3 } }, 'moth #6f8fae #2f4a63 specs', 'Three stars. Bit chewy.'),
    F('c', 'Curtain Crowd', 4, 1, 1, { guard: 1, crowd: 1 }, { guard: 1, crowd: 1 }, 'curtain #c4506a #f1b9a5', 'You’re the show.'),
    F('u', 'Nap Committee', 4, 3, 3, { arrive: { moth: 1 } }, { aura: 1 }, 'cocoon #d7e2c4 #8aa36f', 'All in favour, say zzz.'),
    F('r', 'Cloud of Wings', 7, 5, 5, { flutter: 1, arrive: { moth: 4 } }, { flutter: 1, arrive: { moth: 4 } }, 'swarm #f4efe2 #a9bfa0', 'Don’t wear your good hat.'),
    F('c', 'Button Borrower', 2, 2, 1, { thief: 1 }, { flutter: 1, thief: 1 }, 'moth #8f9a5b #4a5530 button', 'Borrows them the way the sea borrows sand.'),
    F('c', 'Origami Moth', 3, 3, 3, { flutter: 1 }, { flutter: 1 }, 'moth #f7f0dc #c9a86b', 'Keep away from candles. And rain. And cats.'),
    F('u', 'Overdue Cocoon', 3, 2, 4, { guard: 1, sleep: { moth: 2 } }, 0, 'cocoon #d7e2c4 #6d9a78', 'Any day now. Any night, rather.'),
    F('r', 'Ballroom Duchess', 5, 3, 3, { flutter: 1, arrive: { moth: 2 }, wings: 1 }, { flutter: 1, arrive: { moth: 2 }, wings: 1 }, 'moth #b9a4c9 #6b4a8a crown', 'Has never once touched the floor.'),
    M('c', 'Moth Ball', 3, { moth: 3 }, 'swarm #f4efe2 #b89ac0', 'Carriages at dawn. Tiny ones.'),
    K('u', 'Sweet Tooth', 4, { turn: { light: 1, dim: 1 } }, 'jam #ffd95a #c98fb2', 'Dentists hate it. Moths adore it.'),
    F('t', 'Moon Eater', 6, 5, 5, { flutter: 1, turn: { moth: 1 } }, { flutter: 1, mothBright: 2 }, 'moth #cdbfe8 #ffe08a crown', 'It tasted like cheese, actually.'),
    K('t', 'Bottomless Wardrobe', 3, { onGone: { moth: 1 } }, 'curtain #6b4358 #cdbfa6', 'Do not try on the coats.'),
    S('r', 'Swarm the Bulb', 5, { boostAll: 2 }, 'swarmbulb #ffe08a #6d9a78', 'Everyone. Now. The light.'),
    M('u', 'Sticky Fingers', 4, { dim: 3, draw: 1 }, 'jam #e4572e #fff0e0', 'It was like this when we got here.'),
    K('r', 'Open Window', 3, { turn: { moth: 1 } }, 'window #bfe3e6 #6d9a78', 'Somebody left the light on, too.'),
    K('u', 'Moth-Eaten Map', 2, { smallBright: 1 }, 'map #f0dfb4 #b5533c', 'The holes are the best bit.'),
    A('u', 'Full Moon', 3, 'night', { moth: 4 }, 'fullmoon #fff4c4 #6d9a78', 'It’s basically a very big lamp.'),
  ],
  any: [
    F('c', 'Paper Boy', 2, 3, 2, 0, 0, 'person #b87a55 #d9b25f flat', 'Tomorrow’s news, slightly damp.'),
    F('c', 'Lost Umbrella', 3, 3, 3, { guard: 1 }, { guard: 1 }, 'umbrella #3f8f8a #f2c14e', 'It isn’t lost. It left.'),
    F('c', 'Someone’s Grandad', 3, 4, 3, 0, 0, 'person #f0cbb0 #8b9a6b beard', 'Not yours. But he’ll do.'),
    F('u', 'Teapot Philosopher', 4, 3, 3, { arrive: { draw: 2 } }, { arrive: { draw: 2 } }, 'teapot #f6f1ea #4f86a8', 'I steep, therefore I am.'),
    F('u', 'Night Bus', 5, 5, 7, 0, { heavy: 1 }, 'bus #d8453b #ffe9b8', 'Stops everywhere except your stop.'),
    F('c', 'Garden Gnome', 1, 1, 2, { guard: 1 }, { guard: 1 }, 'person #d8d2c4 #3f8f8a beard', 'Has seen things. Mostly slugs.'),
    F('c', 'Lost Property Clerk', 3, 3, 3, { arrive: { rescue: 1 } }, { arrive: { rescue: 1 } }, 'person #d9a27a #3f8f8a glasses', 'Can you describe your left glove?'),
    F('c', 'Very Large Duck', 5, 6, 6, 0, 0, 'bird #fdfdfd #f6a531', 'Nobody has asked it to leave.'),
    S('c', 'Banana Skin', 1, { slip: 3 }, 'snack #ffd95a #e0b53a', 'A classic. A menace.'),
    M('u', 'Spring Clean', 2, { tidy: 1, draw: 1 }, 'curtains #bfe3e6 #f5ead2', 'If it doesn’t spark, sweep it.'),
    K('c', 'Biscuit Tin', 3, { daybreak: { light: 3 } }, 'snack #4f86a8 #f1c456', 'It’s never biscuits.'),
    S('c', 'Hush Now', 2, { beat: 3 }, 'hush #d9e2ea #5d7f95', 'Shhh. Shhhhh. There.'),
    M('c', 'Midnight Snack', 2, { draw: 2 }, 'snack #ffd9a0 #c8744a', 'It doesn’t count if it’s dark.'),
    M('r', 'Weighted Blanket', 5, { beat: 99 }, 'blanket #8aa9b8 #dcb8c4', 'Resistance is snuggly.'),
    K('u', 'Night Light', 2, { nightfall: { draw: 1 } }, 'nightlight #ffe79a #7fb5b8', 'Just in case.'),
    K('c', 'House Key', 3, { shelter: 1 }, 'key #f1c456 #8a5a34', 'Now, where did you put it?'),
    S('c', 'Rooster', 1, { day: 1 }, 'rooster #fff7ec #d8423a', 'No respect for anybody.'),
    S('u', 'Lights Out', 1, { night: 1 }, 'switch #f6f1ea #35606b', 'Last one up gets the switch.'),
    S('c', 'Hot Cocoa', 1, { boost: 3 }, 'teapot #8a5a34 #ffe3c2', 'Two marshmallows. It’s an emergency.'),
    K('u', 'Deep Pockets', 3, { roomy: 4, daybreak: { draw: 1 } }, 'curtain #8a5a34 #f1c456', 'There’s a sandwich in there somewhere.'),
    F('u', 'Cloakroom Attendant', 4, 3, 3, { roomy: 3, arrive: { draw: 1 } }, { roomy: 3, guard: 1 }, 'person #e8b48c #7a2f3f flat', 'Never lost a coat. Lost a customer once.'),
    T('b', 'Quiet Hour', {}, 'watch #cfd9ea #4a6fa5', 'Sixty whole minutes, all yours.'),
    T('u', 'High Noon', { day: 1 }, 'sunclock #ffd95a #f28c5b', 'Everybody up. No exceptions.'),
    T('u', 'Witching Hour', { night: 1 }, 'moonclock #b9a4ff #2f2a6b', 'Not suitable for children, or adults.'),
  ],
};
for (const [f, l] of Object.entries(more({ D, F, M, S, K, A, T }))) byFamily[f].push(...l); // the second half of the set
export const ALL = Object.entries(byFamily).flatMap(([fam, list]) => list.map(c => ({ ...c, fam, folk: c.type === 'folk' })));
export const CARDS = ALL.filter(c => c.type !== 'dreamer' && c.r !== 'b'), DREAMERS = ALL.filter(c => c.type === 'dreamer'); // everything you can collect
export const CARD = Object.fromEntries(ALL.map(c => [c.id, c])), HOUR = CARD['quiet-hour'];
/** A Little Moth. It isn't a card: on paper, use a bead or any card face down. It takes up no space. */
export const MOTH = { id: 'little-moth', name: 'Little Moth', type: 'folk', folk: true, r: 'c', h: 0, w: 1, d: 1, a: { flutter: 1 }, z: { flutter: 1 }, fam: 'moth', art: 'moth #fff0c9 #d98a3d', say: 'Small. Determined.', token: true };

// ---------- rules text ----------
const n = (k, one) => k === 1 ? 'a ' + one : k + ' ' + one + 's', cap = s => s[0].toUpperCase() + s.slice(1);
const DO = {
  day: () => 'it becomes day', night: () => 'it becomes night', flip: () => 'turn any Folk over', bounce: () => 'send any Folk back to its owner’s hand',
  draw: k => `draw ${n(k, 'card')}`, light: k => `light ${n(k, 'lantern')}`, dim: k => `every rival loses ${n(k, 'lantern')}`, drain: k => `take ${n(k, 'lantern')} from a rival`, hour: k => `get ${n(k, 'hour')} to spend`.replace('a hour', 'an hour'),
  beat: k => k > 50 ? 'beat any rival’s Folk' : `beat a rival’s Folk with ${k} Glow or less`, hushSmall: k => `beat everyone’s Folk with ${k} Glow or less`, sweep: k => `beat every rival’s Folk with ${k} Glow or less`, tire: () => 'a rival’s Folk is tired until after their next turn', nap: () => 'make any Folk tired or not tired',
  boost: k => `one of your Folk gets +${k} Glow this turn`, boostAll: k => `your Folk get +${k} Glow this turn`, moth: k => k === 1 ? 'a Little Moth arrives' : `${k} Little Moths arrive`, rescue: k => k > 1 ? `take back the last ${k} Folk you lost` : 'take back the last Folk you lost', recall: () => 'take back the last Moment you used', again: () => 'take another turn after this one',
  slip: k => `a rival’s Folk gets −${k} Glow this turn`, pay: k => `you lose ${n(k, 'lantern')}`, turnAll: () => 'turn all your Folk over', ready: () => 'your Folk stop being tired', more: () => 'you can raid once more this turn', tidy: () => 'every rival discards their newest Keepsake',
  grow: k => `one of your Folk gets +${k} Glow for good`, swell: k => `this Folk gets +${k} Glow for good`, growAll: k => `your Folk get +${k} Glow for good`, beatTired: () => 'beat a rival’s tired Folk', ramp: k => k > 1 ? `put the top ${k} cards of your deck face down as hours` : 'put the top card of your deck face down as an hour',
  snatch: () => 'every rival discards a card at random', shrinkAll: k => `every rival’s Folk get −${k} Glow this turn`, tireTop: () => 'every rival’s strongest Folk is tired until after their next turn', tireAll: () => 'every rival’s Folk are tired until after their next turn', strongest: () => 'every rival’s strongest Folk is beaten',
  lightTime: k => `light a lantern for each Time card you have, up to ${k}`, dimMoth: k => `every rival loses a lantern for each Little Moth you have, up to ${k}`,
  lead: e => 'if no rival has more lanterns than you, ' + both(e), behind: e => 'if a rival has more lanterns than you, ' + both(e), dark: e => 'if it’s night, ' + both(e), sunny: e => 'if it’s day, ' + both(e), fed: e => 'if you have a Little Moth, lose one' + (Object.keys(e).length > 1 ? ', ' : ' and ') + both(e),
  longDay: () => 'it becomes day and stays day until your next turn', weakest: () => 'every rival’s weakest Folk is beaten', rewind: () => 'everyone’s Folk go back to their hands',
};
const both = e => Object.entries(e).map(([k, v]) => DO[k](v)).join(' and ');
const list = e => cap(Object.entries(e).filter(([k]) => DO[k]).map(([k, v]) => DO[k](v)).join(', then ')) + '.';
/** What each keyword means, for the rules page and the full view of a card. */
export const WORDS = {
  Guard: 'Has to block if it can, even when it’s tired.', Flutter: 'Only Guards and other Folk with Flutter can block it.', Quick: 'Can raid on the turn it arrives.', Heavy: 'If it beats everyone blocking it, any Glow left over gets through.',
  Restless: 'Raiding doesn’t tire it, so it can still block.', Thief: 'You light every lantern it puts out.', Slippery: 'Rivals’ cards can’t choose it. They can still block it, and cards that don’t choose still work.', Surprise: 'Play it on your turn, in a raid you’re in, or to answer a rival’s card that affects you. An answer happens before the card it answers.',
};
const word = k => () => [k, ''];
const lower = e => list(e).replace(/^./, x => x.toLowerCase()), when = (w, e) => `Whenever ${w}, ${lower(e)}`;
const HALF = {
  guard: word('Guard'), flutter: word('Flutter'), quick: word('Quick'), heavy: word('Heavy'), restless: word('Restless'), thief: word('Thief'), slippery: word('Slippery'),
  raids: e => ['Raids', list(e)], blocks: e => ['Blocks', list(e)], onMoment: e => ['', when('you play a Moment', e)], onTime: e => ['', when('you add an hour', e)], onGone: e => ['', when('one of your Folk cards is beaten', e)],
  proud: k => ['', `+${k} Glow while no rival has more lanterns than you.`], brave: k => ['', `+${k} Glow while a rival has more lanterns than you.`], perTime: k => ['', k > 1 ? `+1 Glow for every ${k} Time cards you have.` : '+1 Glow for each Time card you have.'], perKeep: k => ['', `+${k} Glow for each Keepsake you have.`], perMoth: k => ['', `+${k} Glow for each Little Moth you have.`], guardBright: k => ['', `Your other Guards have +${k} Glow.`],
  arrive: e => ['Arrives', list(e)], sleep: e => ['Falls asleep', list(e)], wake: e => ['Wakes up', list(e)], turn: e => ['Each turn', list(e)], through: e => ['Gets through', list(e)], gone: e => ['Beaten', list(e)],
  aura: k => ['', `Your other Folk have +${k} Glow.`], crowd: k => ['', `+${k} Glow for each other Folk you have.`],
  roomy: k => ['', `You can keep ${k} more cards in hand.`],
  save: k => ['', `If your last lantern goes out, lose this Folk and light ${k}.`], twice: () => ['', 'You can raid twice a turn.'], mothBright: k => ['', `Your Little Moths have +${k} Glow.`],
  onLight: e => ['', when('you light lanterns', e)], onFlip: e => ['', when('one of your Folk turns over', e)], onRing: e => ['', when('one of your Alarms goes off', e)], wings: k => ['', `Your other Folk with Flutter have +${k} Glow.`],
};
const KEEP = {
  turn: e => ['Each turn', list(e)], nightfall: e => ['Nightfall', list(e)], daybreak: e => ['Daybreak', list(e)], onLight: e => ['', when('you light lanterns', e)], onFlip: e => ['', when('one of your Folk turns over', e)], echo: () => ['', 'Your Alarms go off twice.'],
  bright: k => ['', `Your Folk have +${k} Glow.`], nightBright: k => ['', `Your Folk have +${k} Glow while they’re asleep.`], smallBright: k => ['', `Your Folk that cost 2 or less have +${k} Glow. So do Little Moths.`], swift: () => ['', 'All your Folk are Quick.'], shelter: k => ['', `Each raider puts out ${k} lantern fewer in your home.`],
  roomy: k => ['', `You can keep ${k} more cards in hand.`],
  onMoment: e => ['', when('you play a Moment', e)], onTime: e => ['', when('you add an hour', e)], onRaid: e => ['', when('you raid', e)], guardBright: k => ['', `Your Guards have +${k} Glow.`], mothBright: k => ['', `Your Little Moths have +${k} Glow.`], timeBright: k => ['', `Your Folk have +1 Glow for every ${k} Time cards you have.`], thorns: k => ['', `Whenever a rival raids you, they lose ${n(k, 'lantern')}.`],
  dreamy: () => ['', 'Your Folk arrive asleep, and they don’t wake when day breaks.'], onGone: e => ['', when('one of your Folk cards is beaten', e)],
};
const half = (o, T) => Object.entries(o).filter(([k]) => T[k]).map(([k, v]) => T[k](v));
/** { top, dream }: rules text for each side, as [keyword, sentence] pairs. */
export function rules(c) {
  if (c.type === 'folk') return { top: half(c.a, HALF), dream: half(c.z, HALF) };
  if (c.type === 'keepsake') return { top: half(c.a, KEEP), dream: [] };
  if (c.type === 'alarm') return { top: [[c.at === 'night' ? 'Next Nightfall' : 'Next Daybreak', list(c.a)]], dream: [] };
  if (c.type === 'dreamer') return { top: [['Once a round', list(c.a)]], dream: [] };
  if (c.type === 'time') return { top: [['', 'Gives you 1 hour every turn.'], ...(Object.keys(c.a).length ? [['Arrives', list(c.a)]] : [])], dream: [] };
  return { top: [[c.now ? 'Surprise' : '', list(c.a)]], dream: [] };
}

// ---------- decks and packs ----------
const pair = names => names.flatMap(x => [x, x]).map(x => { if (!CARD[x]) throw Error('no card ' + x); return x; });
export const STARTERS = {
  lamp: { dreamer: 'parade-marshal', cards: pair(['wick-apprentice', 'firefly-jar', 'match-seller', 'candle-twins', 'porch-sitter', 'night-watchman', 'choir-of-bulbs', 'bonfire-aunt', 'lighthouse-keeper', 'rise-and-shine', 'toast-owl', 'hush-now', 'soup-ladler', 'fireworks-display', 'chimney-sweep']) },
  sleep: { dreamer: 'snoring-moon', cards: pair(['pillow-thief', 'snail-in-slippers', 'yawning-cat', 'barefoot-baker', 'stairwell-ghost', 'moonlit-barber', 'quilt-giant', 'whale-in-the-attic', 'lullaby', 'counting-sheep', 'lights-out', 'dream-catcher', 'night-mare', 'big-sneeze', 'duvet-walrus']) },
  clock: { dreamer: 'grandmother-clock', cards: pair(['spare-cog', 'second-hand', 'cuckoo-courier', 'early-bird', 'pocket-watchdog', 'snooze-button', 'pendulum-twins', 'overtime-clerk', 'midnight-tailor', 'daylight-saving', 'egg-timer', 'overwound', 'wind-up-rhino', 'bell-ringer', 'fire-drill']) },
  moth: { dreamer: 'moth-mother', cards: pair(['curtain-crowd', 'sock-nibbler', 'coat-closet-moth', 'lost-umbrella', 'lamp-dancer', 'silk-cousins', 'sweater-critic', 'nap-committee', 'cloud-of-wings', 'sticky-fingers', 'moth-eaten-map', 'hush-now', 'button-borrower', 'sweet-tooth', 'moth-ball']) },
};
/** A second ready deck for each family, built around its other way to play. */
export const SECONDS = {
  lamp: { name: 'Town Fair', dreamer: 'mayor-of-mornings', cards: pair(['lantern-carrier', 'candle-twins', 'match-seller', 'town-crier', 'chip-fryer', 'prize-marrow', 'night-watchman', 'stilt-walker', 'carnival-queen', 'second-breakfast', 'bonfire-aunt', 'village-bunting', 'soup-ladler', 'hush-now', 'hot-cocoa']) },
  sleep: { name: 'The Unforgotten', dreamer: 'keeper-of-dreams', cards: pair(['drowsy-duckling', 'dozing-sentry', 'hot-water-bottle', 'nightcap-gnome', 'moonlight-hare', 'sleepy-librarian', 'nightgown-knight', 'dream-diver', 'sand-merchant', 'forgotten-king', 'bunk-bed-dragon', 'dream-journal', 'recurring-dream', 'deep-sleep', 'blackout-curtains']) },
  clock: { name: 'Overtime', dreamer: 'head-timekeeper', cards: pair(['apprentice-winder', 'tin-drummer', 'lift-operator', 'parking-warden', 'cuckoo-courier', 'pocket-watchdog', 'cog-collector', 'late-commuter', 'time-traveller', 'town-clock', 'wind-up-rhino', 'caught-napping', 'egg-timer', 'loft-extension', 'lunch-bell']) },
  moth: { name: 'The Hungry Wardrobe', dreamer: 'wardrobe-witch', cards: pair(['cardigan-grub', 'lace-weaver', 'peckish-grub', 'coat-closet-moth', 'moth-wrangler', 'patchwork-moth', 'sticky-fingers', 'silk-assassin', 'attic-bouncer', 'moth-piper', 'hungry-feather-boa', 'sweet-tooth', 'moth-ball', 'eat-the-evidence', 'button-jar']) },
};
for (const k in STARTERS) STARTERS[k].hours = SECONDS[k].hours = 20;
export const DECK_SIZE = 50, HOURS = 20, FEW = 16, MANY = 22, MAX_COPIES = 2, MAX_FAMILIES = 2, TALE_ODDS = 8; // 50 cards in all. Quiet Hours are free, and you choose how many of the 50 they are: HOURS to start with, FEW to MANY suits most decks
export const DUEL_HOURS = 16; // pack duels are smaller: two packs and these make 40
export const maxCopies = c => c.type === 'dreamer' || c.r === 't' ? 1 : MAX_COPIES;
/** Problems with a deck { dreamer, cards, hours }, as sentences. Empty means it's legal. */
export function deckIssues({ dreamer, cards, hours = HOURS }) {
  const out = [], cnt = {}, fam = new Set();
  for (const id of cards) { cnt[id] = (cnt[id] || 0) + 1; if (CARD[id].fam !== 'any') fam.add(CARD[id].fam); }
  if (CARD[dreamer]?.type !== 'dreamer') out.push('Choose a Dreamer.'); else fam.add(CARD[dreamer].fam);
  const all = cards.length + hours; if (all !== DECK_SIZE) out.push(all < DECK_SIZE ? `Add ${DECK_SIZE - all} more.` : `Remove ${all - DECK_SIZE}.`);
  if (fam.size > MAX_FAMILIES) out.push('Use at most two families, counting your Dreamer’s.');
  if (Object.values(cnt).some(v => v > MAX_COPIES)) out.push('At most two of each card.');
  if (Object.keys(cnt).some(id => CARD[id].r === 't' && cnt[id] > 1)) out.push('Only one of each Tall Tale.');
  return out;
}
/** A 12-card pack: 7 common, 3 uncommon, 1 rare (or, one time in eight, a Tall Tale), 1 shiny. No repeats; at least 4 cheap cards and 7 Folk. */
export function openPack(r) {
  const of = k => CARDS.filter(c => c.r === k), take = (a, k) => { a = a.slice(); const o = []; while (k--) o.push(a.splice((r() * a.length) | 0, 1)[0]); return o; };
  for (;;) {
    const p = [...take(of('c'), 7), ...take(of('u'), 3), ...take(of(r() < 1 / TALE_ODDS ? 't' : 'r'), 1)], x = r(), left = of(x < .6 ? 'c' : x < .9 ? 'u' : x < .99 ? 'r' : 't').filter(c => !p.includes(c));
    const all = [...p, take(left, 1)[0]];
    if (all.filter(c => c.h <= 2 && c.type !== 'time').length >= 4 && all.filter(c => c.folk).length >= 7) return all.map((c, i) => ({ id: c.id, moonlit: i === 11 }));
  }
}
