# Next: play mats, then a web address

## 1. Four play mats
One for each family, 24 × 14 inches. The art comes first and has no words in it. Slots and headers go on top as a separate layer, so either can change without the other.

| Mat | Full-art scene | Colours |
|---|---|---|
| Lamplighters | The lantern parade winding through foggy streets at dusk | Amber, ember red, teal fog |
| Sleepwalkers | Nightgowned sleepwalkers crossing the rooftops under the giant snoring moon | Moonlit blue, silver, lavender |
| Clockmenders | Inside the town clock: huge gears, brass and workbenches | Brass, copper, mahogany |
| Mothkin | Inside an enormous old wardrobe, with moths around one glowing bulb | Dusty violet, moss green, faded gold |

Steps:
1. Paint small drafts of each scene with the same free model and style as the cards (`art/paint.py`). Choose one of each.
2. Paint the chosen four larger, then enlarge them for print. Aim: 7200 × 4200 pixels (300 per inch) plus the printer's bleed. Check faces and edges at full size.
3. Add the slots, see-through so the art shows.
4. Export two files for each mat: art only, and art with slots. Print the slots on paper first and play a game on them.

Slots, back to front as the player sees them (tired cards turn sideways, so Folk and the Dreamer get 3.5 inch square spaces):
- **Front row:** six Folk (21 inches, plus gaps)
- **Middle row:** Dreamer, four Keepsakes, deck, discards (19 inches, plus gaps)
- **Back row:** Time cards, overlapping
- Little Moths have no limit, so they have no slot. The sky card goes in the middle of the table.

Keep faces and the brightest part of the art away from the slots' edges, and nothing important within half an inch of the mat's edge.

## 2. A web address
The game is plain files with no build step, so Firebase Hosting can serve `app/` as it is, at `https://<project>.web.app`. A bought name can be added later.

1. **Settings in the repo:** `firebase.json` (serve `app/`, cache pictures for a long time, code for a short time) and a GitHub Action that runs the tests and then deploys. Nothing goes live if a test fails.
2. **Saving online:** today's online save uses the player's Claude account (`app/js/cloud.js`) and turns itself off on other sites. Replace that part with Firebase sign-in and Firestore, where each player can only read and write their own save. Saving on the device and backup codes already work anywhere.
3. **Moving over:** a player copies their backup code from the old version into the new one.
4. **Preview first:** put it on a preview address, test on a phone, then go live.
5. **Lighter loading:** keep pictures on the phone after the first visit, so the game works offline and uses less of the free allowance.

Needs the owner: create the Firebase project, choose its name (it is part of the address and can't be changed later), turn on Google sign-in, and save the deploy key as a GitHub secret. Keys never go in the repo or the chat.

Before sharing the address widely: check the name isn't already used by another game.

## Reviewing the cards
`review/` is a page for looking through every card, marking art to redo or cards to change, and writing notes. It uses the game's own `css/`, `js/` and `pics/`, so serve those beside it. Marks are kept in the page's database, in `marks`, one document per card id.
