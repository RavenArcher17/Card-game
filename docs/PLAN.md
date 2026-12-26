# LULL (working title): game plan

**Status:** the phone prototype is playable (`app/`), with 60 cards. Decisions so far: later sets can have
different art and themes; packs in the app cost in-game coins only, never money; the phone version comes
first, and every card must stay playable on paper.

> **Everyone is someone else when they're asleep.**

A two-player collectible card game for phone and paper: the same cards and the same rules on both.
A game is three short rounds, aimed at about 10 minutes.

## 1. The two ideas that make it ours

**Cards cost time, not mana.** Both players share one 12-hour dial. A 4-hour card moves your marker
forward 4 hours. *Whoever is further behind on the dial goes next.* Play one huge card and your
opponent may get three small turns in a row. There is no resource to get stuck on, and no long wait.

**Characters fall asleep instead of dying.** Every character ("Folk") is printed like a playing-card
king: a **Waking** self at one end and a **Dreaming** self at the other. Beat one and you rotate it
180°. Now its other self is in play, and sometimes that is the one its owner wanted.

These also solve the phone-and-paper problem. A card's state is just which way up it is, so paper needs
no damage counters. Nobody acts on your turn, so the phone never needs a "respond?" pop-up.

## 2. How to play

**You need:** a 24-card deck each (max 2 copies of a card, max 2 Families plus Neutrals), a dial with
two markers, and some lantern tokens.

**Setup:** put two places between you, the **Porch** and the **Attic**. Draw 5 cards. Both markers
start at 0. Pick a first player at random.

**On your turn, do one thing:**

| Action | Hours | Effect |
|---|---|---|
| **Play** a card | printed on it | Folk go to a place, awake (max 4 per side of a place). Moments happen, then are discarded. *Swarm the Bulb* stays at its place until the Bell. |
| **Lull** | 2 | One of your *awake* Folk turns an opposing Folk at the same place with equal or less Glow. |
| **Rest** | 1 | Draw a card (nine in hand at most). |
| **Done** | the rest | Move your marker to 12. |

Whoever is further behind on the dial goes next. If you are level, it's the player who didn't just act.
At 12 or beyond you are finished for the round. **Overspent hours carry over**, so playing a 6-hour
card at hour 11 is legal, but you start the next round at 5.

**Turning:** awake → dreaming → gone (discard pile).

**When both players reach 12, ring the Bell:**

1. At each place, the side with more Glow wins lanterns: **1** each in round 1, **2** in round 2,
   **3** in round 3. A tied place gives none.
2. After round 3 the game ends. Otherwise both markers go back 12 hours, and **winners stay up late**:
   move your marker forward 1 hour for each place you won.
3. Every Folk turns. (So anything you play lasts two rounds at most.)
4. Both players draw 3 cards.

**Most lanterns wins.** If tied, the higher total Glow in round 3 wins.

## 3. Why it should be fun

| What makes card games drag | What we do about it |
|---|---|
| Stuck with no resources | Time is the resource and everyone always has it |
| Waiting through a long enemy turn | One action at a time, and big plays hand over the initiative |
| The early leader just wins | Rounds are worth 1, 2, 3. Lose every place in rounds 1 and 2 (0–6), sweep round 3, and you **win** on the tiebreak. Nobody is ever mathematically out |
| Your favourite card gets killed at once | It wakes up as someone else, and some decks *want* that |
| Boards clog up | Everything turns at every Bell |

**The questions players should be chewing on:** One big card or three small ones? Is waking that Folk's
dreaming self a gift to my opponent? Play my sleeper late now so it scores next round? Borrow from
tomorrow to win today? Fight for both places or concede one?

### What the simulator says so far

I built the rules in code (`sim/`) and had a look-ahead AI play itself with four trial decks.

| Question | Result | Verdict |
|---|---|---|
| Does skill matter? | Look-ahead AI beats a one-move-ahead AI 84%; that AI beats random play 96% | Good |
| Is going first unfair? | First player wins 51% (±8) | No sign of it |
| Is one starter deck best? | Families win 47–54%; worst matchup is 58–42 | Good |
| Are there real choices? | About 9 options a turn, 28 turns a game in total | Good |
| Long waits? | Longest streak by one player averages 3 actions | Good |
| Can you come back? | Leader after round 2 still loses about 3 games in 10 | Good |
| Do two random packs make a game? | First player wins 52% (±7), and games run the same length | Good |

These come from 150–200 games each, so differences of a few points are noise.

**Watch:** the round 1 leader wins only about 54% of the time. If round 1 *feels* pointless to people,
remove "winners stay up late"; in earlier tests that made an early lead count for more.

**A simulator can't measure fun.** It shows the game is fair and rewards thinking. Whether people laugh,
groan and ask for a rematch takes real people, which is why playtesting comes first in the roadmap.

## 4. World and Families

A crooked, cosy town where everyone's dreaming self gets up to something. Funny, slightly spooky,
all ages. Nobody is hurt; the worst that happens is a nap.

| Family | Play style | Example (hours · Waking / Dreaming Glow) |
|---|---|---|
| **Lamplighters** | Shine now, boost neighbours | *Choir of Bulbs* 3h · 3/1. Your other Folk here have +1 Glow while this is awake |
| **Sleepwalkers** | Weak awake, mighty asleep | *Whale in the Attic* 6h · 5/12 |
| **Clockmenders** | Bend the dial | *Snooze Button* 3h · 3/2. Arrive: your opponent loses 2 hours |
| **Mothkin** | Many small Folk, many cards | *Flutter Scout* 2h · 3/2. When this falls asleep, draw a card |

Four ability words are enough for Set 1: **Arrive**, **Falls asleep**, **While awake**, **While dreaming**.
A card never has more than one. The first 60 cards are in `app/js/cards.js`.

## 5. Sets, packs and collecting

- **Every two packs is a playable deck.** Packs hold 12 cards and decks are 24, so two friends can buy
  two packs each, ignore the Family limit and play straight away. Each pack guarantees at least four
  1–2 hour cards so this always works.
- **Pack:** 7 common, 3 uncommon, 1 rare, 1 special-art card.
- **Rarity means stranger, not stronger.** Rare cards are more unusual, and special art is cosmetic.
- **Set 1, *First Sleep*:** 60 cards now (13 per Family, 8 Neutral), growing to 108.
- **Themed sets:** art is separate from rules, so a set can have its own look, and favourite cards can be
  reprinted in a new theme. *Moonlit* cards are the first example: special art, same rules.
- **Set 2:** a fifth Family and a new card type, *Keepsakes*. **Set 3:** new places with their own rules.
  One new idea per set, so the game stays learnable.
- **Starter box:** two ready decks, dial, lanterns and a one-page rulebook. Sell this before packs.

**Coins (decided):** packs in the app cost 100 coins. Coins come only from playing: 40, 60 or 90 for a win
by rival level and 20 for a loss. They can never be bought. Spare copies turn into coins, and any single
card can be bought with coins, so nobody is stuck waiting on luck.

## 6. Keeping it original

- No names, art, card layouts, symbols or rules wording from other games. We use our own words:
  hours, Glow, lull, Bell, Folk, Moment.
- Time tracks exist in board games. I found no trading card game combining one with double-ended
  characters, but that was a quick web search, not a legal one.
- **Before spending on art or printing:** a proper trademark search on the name (LULL is a placeholder)
  and a short check with an IP lawyer.

## 7. Phone and paper rules of thumb

A card only gets made if it passes all of these:

1. Works on paper with no counters beyond the dial and lanterns.
2. No "random card from anywhere" effects that only a computer can do.
3. Its text fits in two short lines, readable on a phone held upright.
4. Never needs a decision during the opponent's turn.

`node sim/test.js` fails if a card uses an effect outside the paper-safe list, has two abilities, or has
text that's too long. Rules text is generated from the card's data, so the words always match the game.

**App:** a web app first (instant to share, nothing to install), then wrapped for the app stores. One
rules engine runs the app, the AI opponent and the balance simulator, so they can't disagree. Because
nobody interrupts, "take your turn whenever" play against friends comes naturally.

## 8. Roadmap

Each step has a test to pass before moving on, so money is spent only on a game people like.

1. **Playable phone prototype. Built.** Three AI rivals, pass and play, pack duels, packs, collection,
   deck builder.
   First playtest: the player didn't know what they were trying to do, and rival cards vanished too fast.
   Fixed with a guided first round (`app/js/lesson.js`), rival moves that wait to be dismissed and explain
   themselves, and live "ahead / behind" scores with a preview before each play.
   *Still to pass:* a newcomer finishes a game with no help; games take 7–12 minutes; at least 7 of 10
   people ask for another game unprompted.
2. **Print-at-home paper version** of the same cards, with a dial and one-page rules.
   *Pass:* new players manage alone by round 2.
3. **Set 1 design.** Grow to 108 cards, simulating every change.
   *Pass:* every Family pair wins 45–55% and several different decks are viable.
4. **Look and name.** Name check, card frame, 8–10 finished illustrations.
   *Pass:* strangers can describe the game from one card.
5. **Starter box and online play.** Small print run or crowdfunding; friend matches in the app.
6. **Packs, collection and Set 2.**

## 9. Running it

```
npm run serve                     # the game, at http://localhost:8080
npm test                          # rules, paper-playability and packs
npm run sim                       # balance report on the starter decks, about 2 minutes on 4 cores
MODE=mix SKILL=0 node sim/run.js 240    # random decks from every card; lists strong and weak ones
MODE=pack node sim/run.js 150           # two random packs each
SKILL=0 node sim/run.js 200 '{"late":0}'  # try a rule change
```

`app/js/engine.js` holds the rules and is shared by the game, the AI and the simulator. New cards go in
`cards.js`; characters and art themes go in `art.js`. There is no build step.
