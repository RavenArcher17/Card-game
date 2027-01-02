# LULL (working title): game plan

**Status:** fourth version of the rules (Time cards, day and night, real damage), playable in `app/` with 244 cards
and 16 Dreamers, for 2 to 4 players. Decided so far: it should feel like a full trading card game, with big turns,
growing power, blockers and surprises; sets can have different art and themes; packs in the app cost in-game
coins only, never money; the phone version comes first, and every card must stay playable on paper.

> **Everyone is someone else when they're asleep.**

## 1. What makes it ours

- **Day and night.** The whole table shares one sky. When night falls, everybody's Folk turn into their night
  selves, with different Glow and different abilities. Your army and your rivals' change at the same moment.
- **You can fight over the sky.** Some cards bring night or morning early, even in the middle of a raid, and some
  turn over a single Folk.
- **Time is what you spend.** Time cards give you hours, and hours pay for everything.

## 2. How to play

**You need:** a Dreamer and a deck of 50 cards. You choose how many of the 50 are Quiet Hours (free Time cards); 16 to 22
suits most decks. Of everything else, two copies at most and two families at most, counting the Dreamer's, plus Neutral.

**Setup:** 20 lanterns each with two players, 25 with three, 30 with four. Everyone shuffles and draws six cards. In turn
order, anyone who doesn't like their hand can shuffle it back in and draw a new one with one card fewer, as often as they
like. It starts by day.

Everyone always has the same lanterns and the same number of cards in their first hand.

Nobody draws on their first turn. Once all the hands are settled and before the first turn, everyone except the first player
may put one Time card from their hand into play. They can still add an hour on their first turn.

**Winning:** put out everyone else's lanterns. At 0 you're out. The last one glowing wins.

**Your turn:**

1. All your Folk are ready, your hours come back (one for each Time card), and you draw two.
2. Once a turn, add an hour: play a Time card, or put any other card face down as one. A face-down card
   doesn't give its hour until your next turn, so real Time cards are worth having.
3. Play as many cards as you have hours for. Up to six Folk and four Keepsakes, each with
   their own spaces. Little Moths don't take up a space, so there's no limit on them.
4. Once a turn, raid with any number of ready Folk. They can go to different rivals, but they're all announced at the
   same time. New Folk wait until your next turn. You can keep
   playing cards afterwards.
5. Once a round, use your Dreamer. This can be at any time, on anybody's turn: in between, before you choose
   blockers, in the fight, or as an answer. It comes back when your next turn starts.
6. When your turn ends, choose cards to discard until you have seven. There's no limit during the turn, and Deep Pockets and
   the Cloakroom Attendant let you keep more.

Unspent hours stay with you for Surprises and your Dreamer on other people's turns.

**Raids:** (1) Send your Folk, saying who each one raids; they're tired until your next turn. (2) Each defender, in turn
order, chooses who blocks the raiders coming for them, and several can block one raider. Tired Folk can't block.
(3) Everyone in the raid can play Surprises, raider first. (4) Everyone
fights at once: a raider is beaten if its blockers' Glow adds up to its own or more, and it beats its blockers,
weakest first, for as far as its Glow goes. Beaten Folk go to the discards. (5) Each raider nobody blocked puts out
lanterns equal to its Glow.

**Day and night:** once everybody has had a turn, the sky changes, and every Folk turns over to match.

**Answering:** when somebody plays a card (not a Time card) or uses their Dreamer, anyone it affects can answer with a
Surprise before it happens. Answers can be answered. They all happen newest first, and each goes by how things are when
its turn comes. The phone only asks players who have a Surprise they can use, and only when the card does something to
their Folk, their hand, the sky or a raid they're in.

**Out of cards:** you can't light lanterns any more, and lose three for each card you can't draw.

| Word | Meaning |
|---|---|
| **Guard** | Has to block if it can, even when tired |
| **Flutter** | Only Guards and other Folk with Flutter can block it |
| **Quick** | Can raid on the turn it arrives |
| **Heavy** | If it beats everyone blocking it, Glow left over gets through |
| **Restless** | Raiding doesn't tire it, so it can still block |
| **Thief** | You light every lantern it puts out |

**Printed cards have one look, day or night:** one painting (the day one), with the day and night boxes the same size and
neither one picked out. Only the card in the middle says which counts.

**On paper:** sideways means tired. One card in the middle shows day or night. A coin on a Folk means it has been
turned over by itself.

## 3. Card types and families

Every card has its cost and name on top, art across the whole card, then the type line and an ability box. Folk have
two rows in the box: the sun row counts by day and the moon row at night.

| Type | What it does |
|---|---|
| **Folk** | Your team |
| **Time** | An hour every turn. Two special ones also change the sky |
| **Moment** | Happens once |
| **Surprise** | A Moment you can also play in a raid you're in, or to answer a card that affects you |
| **Keepsake** | Stays and keeps helping |
| **Alarm** | Goes off at the next Nightfall or Daybreak, where everyone can see it coming |
| **Dreamer** | Your leader, one for each deck |

| Family | Its own way to win |
|---|---|
| **Lamplighters** | Strong by day. Light lanterns and guard them |
| **Sleepwalkers** | Weak by day, enormous at night |
| **Clockmenders** | More hours, bigger turns, extra turns |
| **Mothkin** | Swarm with lots of small Folk |

Borders show rarity: dark for common, silver for uncommon, gold for rare, ruby with a star for Tall Tales, a rainbow for shiny cards, which also have
foil over the picture.

### The phone is a real table

The match screen copies what happens with paper cards: a wooden table, a mat for each player, and the cards lying on it.

- **Every card in play shows its words.** Folk show the side that's up, with their Glow right now, and a small badge for
  the other side. A green or red ring means the Glow is higher or lower than printed.
- **Hold any card to read it up close**, whoever it belongs to and whoever's turn it is. That never changes what you had picked.
- Each mat has the player's name, lanterns, hand (face down), Time cards, deck and discards. Tap Time cards or discards to
  look through them. The Dreamer lies first on the mat; tap your own to use it.
- Tired cards are turned and dim. Little Moths are small tokens, three to the width of a card. Keepsakes have a row of four
  spaces under the Folk.
- Cards shrink to fit everybody on the screen, but stop at about 82 points wide so the words stay readable. After that
  the table slides up and down, and moves by itself to whoever is playing.

## 4. What the simulator says

The normal computer player, using these rules (`sim/check.sh` repeats it in under a minute).

| Question | 2 players | 3 players | 4 players |
|---|---|---|---|
| Wins by seat (fair share) | 49, 51 (50) | 37, 38, 25 (33) | 28, 23, 26, 23 (25) |
| Rounds in a typical game | 9 | 11 | 13 |
| First player out, on average | round 9 | round 8 | round 8 |
| Leader after round 3 goes on to win | 57% | 38% | 30% |
| Leader after round 5 goes on to win | 65% | 39% | 35% |
| Games where somebody's deck runs out | under 1% | 2% | 8% |
| Turns that end with a discard | under 1% | 2% | 5% |
| Starter decks: Lamp, Sleep, Clock, Moth | 53, 54, 51, 42 | 32, 34, 35, 33 | 25, 18, 27, 31 |
| Random one-family decks, same order | 27, 56, 59, 58 | not measured | not measured since the new spaces |

**How the starting rules were chosen.** Share of wins for the first player, normal computer player:

| Starting rule | Same deck on both sides, 2 players | Starter decks, 2 players | 3 players | 4 players |
|---|---|---|---|---|
| First player draws, no extra hours | 74% | not measured | 50% | 29% |
| First player doesn't draw, no extra hours | 56% | 59% | 41% | 31% |
| No draw, and extra hours for the rest | 48% | 51% | 37% | 25% |
| First player doesn't draw, the others may start with a Time card | 29% | 25% | | |
| **The rules now:** the same, and nobody draws on their first turn | 50% | 48% | 36% | 31% |

A Time card stays in play, so starting with one is worth far more than one extra hour. Without also skipping the second
player's first draw it was much too strong. Together they're about even, and with the hard computer player too: 50% in 240
games, where the extra hour gave the first player about 55%.

Extra hours made three and four players a little more even, but the last of four needed six of them, which felt like far too
much. One rule for every table is easier to remember, and at a bigger table the players can gang up on whoever is ahead.

**Spaces.** Folk and Keepsakes used to be limited to eight and three, and Little Moths took up a Folk's space. With no
limit on moths, Mothkin won 62% of four-player games. Instead of holding them back, the other families got cards that
beat every rival's small Folk at once: Chimney Sweep and Hot Bulb, Big Sneeze and Dream Catcher, Fire Drill and
Clockwork Butler. The starter decks use the first, the next two and Fire Drill. Boosted moths (Moth-Eaten Map, Nap
Committee) can survive, so Mothkin still have an answer.

**Hand limit.** It was nine at first, and hardly ever mattered. At seven, players discard about twice as often with four
players, and the seats are just as fair.

**How many Time cards?** Random decks that differed only in this, two players:

| Time cards out of 50 | 10 | 14 | 18 | 22 | 26 |
|---|---|---|---|---|---|
| Wins | 49% | 55% | 54% | 51% | 40% |

A card put face down as an hour used to count straight away. That made it as good as a real Time card, so there was no
reason to put many in a deck. Now it counts from the next turn.

**Why 50 cards?** With 40, a deck ran out in about 40% of four-player games. With 60, players need 36 different-enough
cards before they can build anything.

With two players, the normal AI beats random play and the easy AI nearly every time, and the hard AI beats the normal
one about 90% of the time.

**Tested and changed:** 20 lanterns for four players (somebody was out by round 6), and Flutter that Guards
couldn't stop (Mothkin won 79% of two-player games). The easy and normal computer players also avoid piling on to
somebody who has just been raided.

Giving later players more lanterns also evened out the seats, but it was dropped: it makes the last player the target.
Magic's four-player format has a similar edge for going first (about 29% for the first seat and 21.5% for the last on
https://playgroup.gg/commander/turn-order).

Clockmenders and Mothkin fell behind at bigger tables because they had one Guard each and get raided from several
sides. They have more Guards now.

**All eight ready decks against each other** (normal computer player; a fair share is 50%, 33% and 25%):

| Ready deck | 2 players | 3 players | 4 players |
|---|---|---|---|
| Lamplighters | 51% | 30% | 26% |
| Town Fair | 50% | 27% | 28% |
| Sleepwalkers | 56% | 33% | 22% |
| The Unforgotten | 53% | 34% | 19% |
| Clockmenders | 50% | 26% | 24% |
| Overtime | 45% | 43% | 24% |
| Mothkin | 46% | 34% | 32% |
| The Hungry Wardrobe | 50% | 40% | 25% |

These come from 2,400, 420 and 420 games, so the three and four player numbers can be off by about five points.

Random one-family decks with two players used to be uneven: Lamplighters won about 34%. After cheaper Lamplighter cards it's
48%, against 57% for Sleepwalkers, 44% for Clockmenders and 51% for Mothkin.

**Still to fix:** with two players, whoever goes second now wins 54%. Overtime does too well with three players.

**A simulator can't measure fun.** It shows the game is fair and rewards thinking. People have to say the rest.

## 5. Sets, packs and collecting

- **Two packs and 16 Quiet Hours make a 40-card deck** for a quick pack duel. Packs hold 12 cards: 7 common, 3 uncommon, 1 rare (a Tall Tale instead, one time in eight), 1 shiny. Each has at
  least four cheap cards and seven Folk, so friends can open two packs each and play.
- **Rarity means stranger, not stronger**, and shiny cards only look different. A card you own can be made shiny for three times its price in coins.
- **Tall Tales** are the top rarity: four for each family, and one copy of each at most in a deck. Each bends one rule.
  Everyone chooses one to keep for free. The others are in packs, or cost 500 coins.
- **Dreamers** aren't in packs. You get your family's four at the start; others cost 250 coins.
- **Room to grow:** each set can add an ability word, a family, a card type or Dreamers. One new idea per
  set. Art is separate from rules, so a set can have its own theme.
- **Coins** come only from playing, and can never be bought. Spare copies turn into coins.

### Three ways to play each family

Each family has 50 cards and four Dreamers, and there are 44 neutral cards. The second half of the set gives every
family a third plan, with a ready deck built on it that anyone can borrow.

| Family | First plan | Second plan | Third plan, and its ready deck |
|---|---|---|---|
| **Lamplighters** | **Warm:** light lanterns, and let that make the team stronger (Soup Ladler, Kettle Drummer, Storm Lantern) | **Burn:** put out everybody's lanterns without raiding (Burnt Toast, Festival Dragon, Matchstick Racer) | **Town Fair:** have the most lanterns, play lots of Moments and get rewarded for both (Prize Marrow, Town Crier, Carnival Queen) |
| **Sleepwalkers** | **Giants:** hold on through the day, then stomp at night (Blanket Hog, Mattress Mammoth, Whale in the Attic) | **Restless night:** get paid every time somebody turns over (Sleeptalker, Lucid Dreamer, Toss and Turn, Music Box) | **The Unforgotten:** let your Folk go, then bring them back, and take cards from people's hands at night (Nightcap Gnome, Dream Diver, Forgotten King) |
| **Clockmenders** | **Big machines:** extra hours, then heavy Folk and extra raids (Wind-Up Rhino, Second Wind) | **Alarms:** set them, hear them twice, draw for each one (Bell Ringer, Echo Chamber, Rude Awakening, Tea Time) | **Overtime:** turn cards from the deck into hours, and catch rivals while they're tired (Lift Operator, Cog Collector, Caught Napping) |
| **Mothkin** | **Swarm:** fill the room (Moth Ball, Overdue Cocoon, Curtain Crowd) | **Nibblers:** fly over blockers and steal lanterns (Button Borrower, Origami Moth, Ballroom Duchess, Sweet Tooth) | **The Hungry Wardrobe:** feed Little Moths to something bigger (Wardrobe Witch, Peckish Grub, Eat the Evidence) |

Neutral cards got answers everybody needs: Spring Clean gets rid of Keepsakes, Banana Skin upsets a raid, and Lost
Property Clerk brings back a lost Folk.

New things cards can do: grow for good (a bead on the card), do something when they raid or block, react to Moments,
added hours, raids and lost Folk, count your hours, Keepsakes or moths, help you only when you're ahead or behind, and be
Slippery, so rivals' cards can't choose them. All of it works with paper cards, a few beads and a coin.

Every card was rated in thousands of computer games with random decks. Cards that won or lost much more
than the rest got new costs or Glow.

### The first eight Tall Tales

| Card | Family | Cost | What it bends |
|---|---|---|---|
| **Last Lamplighter** | Lamplighters | 6 | Being knocked out: you lose it instead, and light 3 |
| **Endless Afternoon** | Lamplighters | 4 | The sky: it stays day until your next turn |
| **Thing Under the Bed** | Sleepwalkers | 6 | When it falls asleep, every rival's weakest Folk is beaten |
| **Second Moon** | Sleepwalkers | 4 | Your Folk don't wake up when day breaks |
| **Two O'Clock Knight** | Clockmenders | 5 | You can raid twice a turn |
| **Yesterday Again** | Clockmenders | 4 | Everybody's Folk go back to their hands |
| **Moon Eater** | Mothkin | 6 | At night, your Little Moths have +2 Glow |
| **Bottomless Wardrobe** | Mothkin | 3 | Each of your Folk that's beaten leaves a Little Moth |

They were measured by putting each one in the opening hand of a starter deck, in place of another card, and doing the
same with the family's normal rares. With two players the rares won 38% to 51% of games and the Tall Tales 40% to 47%.
With four, the rares won 16% to 28% and the Tall Tales 14% to 31%. The first Last Lamplighter won 42% with four players,
so it now costs more, has less Glow, lights fewer lanterns and isn't a Guard.

## 6. Keeping it original

- No names, art, symbols or rules wording from other games. Our own frames, fonts, icons and words.
- This version shares its *structure* with other trading card games on purpose: a resource card each turn,
  attackers and blockers, and the usual layout of a card. How a game plays generally isn't protected by copyright, but
  that isn't legal advice. **Before paying for art, printing or selling:** a trademark search on the name (LULL is a
  placeholder) and a check of the rules and card layout with an IP lawyer.

## 7. Rules for making a card

1. Works on paper with nothing but lanterns, a day and night marker, and a few coins.
2. Nothing only a computer could do.
3. On someone else's turn, the only decisions are blocking a raid and playing Surprises.
4. Each side's text is short enough to read on a phone.

`npm test` fails if a card breaks these. Rules text is generated from the card's data, so words and
behaviour always match.

## Card art

Pictures are painted with Z-Image-Turbo, a free image model with an Apache-2.0 licence, on an ordinary computer. No credits are used. The wooden table in
the match (`app/art/table.webp`) is one of them.
`art/prompts.py` and `art/prompts_more.py` say what each card shows. Every pack has one painting style, and each family has its own colours and
place. Folk have a day picture and a night picture. `art/paint.py` paints, `art/pack.sh` shrinks the pictures into
`app/pics`, two to a file, and `art/focus.json` says where a face is so the card shows it. Cards without a painting use the drawing in
`app/js/art.js`. A new pack needs a new style and places, and its own card descriptions.

Before selling cards, get advice on copyright: in some countries, pictures made by AI may not be protected.

## 8. What's next

1. **Playtest** this version, with 2 players and with more.
2. Print-at-home cards.
3. Online play with friends.
4. Set 2.
