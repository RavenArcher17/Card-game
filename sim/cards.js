// Prototype card pool. Each Folk has two ends: w = Waking Glow, d = Dreaming Glow.
// h = cost in hours. Abilities use a handful of generic effects (see engine.js).
const F = (name, h, w, d, fx = {}) => ({ name, h, w, d, fx, folk: true });
const M = (name, h, fx) => ({ name, h, w: 0, d: 0, fx, folk: false });

const families = {
  // Shine now: big Waking ends, group bonuses.
  Lamplighters: [
    F('Wick Apprentice', 1, 2, 0), F('Porch Sitter', 2, 4, 1), F('Match Seller', 2, 2, 1, { arrive: { draw: 1 } }),
    F('Choir of Bulbs', 3, 3, 1, { aura: 1 }), F('Night Watchman', 3, 6, 1), F('Bonfire Aunt', 4, 6, 2, { arrive: { lull: 3 } }),
    F('Lighthouse Keeper', 5, 9, 3), F('Parade Marshal', 6, 9, 3, { aura: 1 }),
    M('Hush Now', 2, { lull: 5 }), M('Rise and Shine', 2, { wake: 1 }),
  ],
  // Better asleep: weak Waking ends, strong Dreaming ends.
  Sleepwalkers: [
    F('Pillow Thief', 1, 2, 3), F('Yawning Cat', 2, 2, 3, { turn: { draw: 1 } }), F('Barefoot Baker', 2, 3, 4),
    F('Bedtime Reader', 3, 3, 4, { arrive: { doze: 1 } }), F('Stairwell Ghost', 3, 4, 7), F('Quilt Giant', 4, 4, 8),
    F('Moonlit Barber', 4, 4, 6, { turn: { lull: 4 } }), F('Whale in the Attic', 6, 5, 12),
    M('Lullaby', 1, { doze: 1, draw: 1 }), M('Hush Now', 2, { lull: 5 }),
  ],
  // Bend the dial.
  Clockmenders: [
    F('Spare Cog', 1, 2, 1), F('Second Hand', 2, 3, 1, { turn: { back: 1 } }), F('Cuckoo Courier', 2, 2, 2, { arrive: { push: 1 } }),
    F('Early Bird', 3, 5, 3), F('Snooze Button', 3, 3, 2, { arrive: { push: 2 } }), F('Pendulum Twins', 4, 5, 5),
    F('Overtime Clerk', 4, 5, 2, { turn: { back: 2 } }), F('Grandmother Clock', 5, 7, 5),
    M('Borrowed Hour', 1, { push: 2 }), M('Hush Now', 2, { lull: 5 }),
  ],
  // Many small bodies, card flow.
  Mothkin: [
    F('Dust Moth', 1, 2, 2), F('Coat-Closet Moth', 1, 1, 2), F('Lamp Dancer', 1, 2, 1, { arrive: { draw: 1 } }),
    F('Silk Cousins', 2, 4, 3), F('Flutter Scout', 2, 3, 2, { turn: { draw: 1 } }), F('Moth Mother', 3, 3, 3, { aura: 2 }),
    F('Sweater Critic', 3, 4, 3, { arrive: { lull: 3 } }), F('Cloud of Wings', 4, 6, 5),
    M('Swarm the Bulb', 2, { boost: 1 }), M('Hush Now', 2, { lull: 5 }),
  ],
};
// 24-card decks: 2 of each of 10 cards = 20, plus 2 extra copies' worth of the two Neutral fillers.
const neutral = [F('Paper Boy', 2, 3, 2), F('Lost Umbrella', 3, 4, 4)];
const decks = {};
for (const [k, v] of Object.entries(families)) decks[k] = [...v, ...v, ...neutral, ...neutral];
module.exports = { families, neutral, decks };
