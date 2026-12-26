# LULL (working title): game plan

**Status:** third version of the rules (raids and blocking), playable in `app/` with 72 cards and 8 Dreamers, for 2 to 4 players.
Decided so far: sets can have different art and themes; packs in the app cost in-game coins only, never
money; the phone version comes first, and every card must stay playable on paper.

> **Everyone is someone else when they're asleep.**

## 1. What makes it ours

- **Cards cost time.** Everyone's marker sits on one clock. A 4-hour card moves you forward 4 hours, and
  *whoever is furthest behind goes next*. It works the same for two players or four.
- **Characters fall asleep instead of dying.** Each has a waking self and a dreaming self, with different
  Glow and different abilities. Beat one and it turns over. Beat it again and it's gone.
- **Raids are a choice for both sides.** The attacker picks who goes, the defender picks who blocks. Everyone
  fights over the same lanterns, so stealing pulls the leader back and nobody is knocked out.

## 2. How to play

**You need:** a Dreamer and a 24-card deck each (two copies of a card at most; two families at most,
counting the Dreamer's, plus Neutral), a clock with a marker each, and beads for lanterns.

**Setup:** 10 lanterns each, draw 5 cards, all markers at 12. Pick who starts at random.

**Winning:** have 16 lanterns when your turn starts, so rivals get one last chance to stop you. If nobody
does it in 3 nights, the most lanterns wins, then the most waking Glow.

**On your turn, do one thing:**

| Action | Hours | Effect |
|---|---|---|
| **Play** a card | printed on it | Up to six Folk and three Keepsakes at home. |
| **Raid** | 1 | Send any number of ready Folk to one rival's home. |
| **Wake** a Folk | 2 | Turn one of your dreaming Folk the right way up. |
| **Use your Dreamer** | printed on it | Once a day. |
| **Rest** | 2 | All your Folk are ready again, and draw a card (nine in hand at most). |

- **Whose turn:** the furthest behind. If level, whoever has waited longest.
- **Raids:** (1) Send your Folk; they're tired afterwards. (2) The defender chooses who blocks whom: any ready
  Folk, awake or asleep, one raider each. (3) Each pair compares Glow. The weaker is beaten; a tie beats both.
  (4) Each raider that wasn't blocked steals a lantern, up to 3 in one raid.
- **Guards** have to block, even when tired, and can block two raiders.
- **Beaten:** a waking Folk falls asleep. A dreaming one is gone.
- **Dreaming Folk** can't raid unless they Sleepwalk. A beaten Sleepwalker wakes up instead of leaving.
- **First evening:** nobody can raid before their own first Midnight.
- **Shutters:** once raided, you can't be raided again until you've had a turn. If you lost lanterns, you get
  2 hours back and draw a card.
- **Midnight:** each time you pass 12, draw 3, all your Folk are ready, and your Dreamer is back. Each
  Midnight happens only once, even if you're given hours back.
- **Alarms:** go off once every player has reached their hour.
- **Out of cards:** shuffle your discards.

**On paper:** upside down means asleep, sideways means tired. An Alarm sits beside the clock with a coin
on its hour.

## 3. Card types and families

| Type | What it does | Frame |
|---|---|---|
| **Folk** | Your team | Two arched windows, one each way up |
| **Moment** | Happens once | Ticket |
| **Keepsake** | Stays and keeps helping | Gilt picture frame |
| **Alarm** | Goes off later, where everyone can see it coming | Clock face |
| **Dreamer** | Your leader, one for each deck | Full picture with a banner |

| Family | Its own way to win |
|---|---|
| **Lamplighters** | Make new lanterns and guard them |
| **Sleepwalkers** | Raid while dreaming; being beaten only helps |
| **Clockmenders** | Take hours from rivals and act more often |
| **Mothkin** | Swarm with lots of small, cheap Folk |

Borders show rarity: dark for common, silver for uncommon, gold for rare, shimmering for Moonlit. 6 and 9
are underlined because cards get turned round.

## 4. What the simulator says

Computer players using these rules (`sim/check.sh` repeats it in about a minute).

| Question | 2 players | 3 players | 4 players |
|---|---|---|---|
| Wins by seat (fair share) | 49, 51 (50) | 33, 31, 36 (33) | 24, 26, 24, 26 (25) |
| Turns each | 21 | 21 | 21 |
| Goes all the way to the last dawn | 96% | 85% | 73% |
| Leader after night 1 goes on to win | 47% | 34% | 19% |
| Leader after night 2 goes on to win | 73% | 51% | 44% |
| Starter decks, simple AI: Lamp, Sleep, Clock, Moth | 44, 41, 65, 50 | 32, 25, 32, 45 | 22, 19, 27, 31 |

With two players, the normal AI beats random play 94% of the time, and the hard AI beats the normal one 99%.

**Why it changed:** in the second version a four-player game lasted about 15 turns each, four steals won it, and
an attack gave the defender no choice. Tested and dropped: letting tired Folk block (nobody attacked), no limit
on a raid (one raid could take half your lanterns), and four nights (31 turns each).

**Still to fix:** Clockmenders are too strong with two players, and Mothkin with three.

**A simulator can't measure fun.** It shows the game is fair and rewards thinking. People have to say the rest.

## 5. Sets, packs and collecting

- **Two packs make a deck.** Packs hold 12 cards: 7 common, 3 uncommon, 1 rare, 1 Moonlit. Each has at
  least four cheap cards and seven Folk, so friends can open two packs each and play.
- **Rarity means stranger, not stronger**, and Moonlit art is cosmetic.
- **Dreamers** aren't in packs. You get your family's two at the start; others cost 250 coins.
- **Room to grow:** each set can add an ability word, a family, a card type or Dreamers. One new idea per
  set. Art is separate from rules, so a set can have its own theme.
- **Coins** come only from playing, and can never be bought. Spare copies turn into coins.

## 6. Keeping it original

- No names, art, card layouts, symbols or rules wording from other games.
- A quick web search found no trading card game combining a shared clock with double-ended characters.
  That isn't legal advice. **Before paying for art or printing:** a proper trademark search on the name
  (LULL is a placeholder) and a short check with an IP lawyer.

## 7. Rules for making a card

1. Works on paper with nothing but the clock, lanterns and which way round the card is.
2. Nothing only a computer could do.
3. Never needs a decision on someone else's turn. Blocking a raid is the only one in the game.
4. Each half's text is short enough to read on a phone.

`npm test` fails if a card breaks these. Rules text is generated from the card's data, so words and
behaviour always match.

## 8. What's next

1. **Playtest** this version, with 2 players and with more.
2. Balance Clockmenders with two players and Mothkin with three.
3. Print-at-home cards.
4. Online play with friends.
5. Set 2.
