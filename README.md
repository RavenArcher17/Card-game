# Lull (working title)

A collectible card game for 2 to 4 players, on phone and paper. *Everyone is someone else when they're asleep.*

- `app/` is the phone game. Run `npm run serve` and open http://localhost:8080.
- Progress saves on the device by itself (`app/js/store.js`). As a Claude artifact it also saves to the player's account
  (`app/js/cloud.js`), in a spot only they can read. Anywhere else that part stays off.
- `sim/` has the tests (`npm test`) and the balance simulator (`npm run sim`, or `sim/check.sh` for every player count).
- [docs/PLAN.md](docs/PLAN.md) is the game plan and rules.

## Print the starter decks

`node print/make.mjs OUT-FOLDER` makes PDFs of the four starter decks, the card backs, a two-sided rules sheet, and counters.
Print them at 100% ("Actual size"). The `-two-sided` ones have the backs in between: print on both sides, flipping on the long edge.
If the backs come out off to one side, add `--shift=RIGHT,DOWN` in millimetres to move them.
