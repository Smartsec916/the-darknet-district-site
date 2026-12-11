# Trade goods, salvage and ship scanning

**Status: PROPOSED (built for Faith and Profit, Missions 017 to 025; held back with those missions; reachable through Developer Tools).** Prices and limits are the coding agent's first numbers, for the owner to change. Code: `void-runner/trade-goods.js` (rules), `void-runner/ship-scan.js` (rules), `void-runner/ship-scan-game.js` (flying and drawing), `void-runner/faith-places.js` (the desks). Tests: `tests/faith-chapter.test.cjs`, `tests/ship-scan.test.cjs`.

## In plain words

- **Scanning.** In open space the pilot presses **V** (or the SCAN button). A sweep shows what is out there as "unidentified contact" with range and bearing only. Flying close and sweeping again says what a contact actually is. Running dark (GO DARK) and listening hears only things that are powered, without being heard. Nothing is revealed that the pilot has not flown to and looked at.
- **Wrecks and recorders.** A wreck that has been identified can be worked on from close by, slowly: hold V to recover a flight recorder or a cargo pod. A flight recorder goes to the V1 as evidence. It is never cargo, so it cannot be sold or lost.
- **Salvage.** Cargo pods go into the ship's ordinary hold: hull scrap, wiring looms, coolant cells, machine parts. The hold is small (two or three units), so a pilot chooses what to keep.
- **Declaring and selling.** Salvage is declared at a cargo desk, which buys it. Commodities are bought and sold at three desks: the High Quay Skyport cargo desk, the Haven's Reach produce exchange and the Crosspoint exchange floor.
- **The Graveyard.** A debris field in Stale that is dealt afresh every real day, the same for every player that day: eight pieces, four of them cargo pods. It is the permanent salvage income.
- **WarFlying is separate.** WarFlying stays the passive V1 app that logs signals for points. The ship scanner is a different thing that shares the ship's sensor set (radar on, or GO DARK).

## Goods and base prices

| Good | Base price | Salvage | Traded |
|---|---|---|---|
| Hull scrap | 30 | yes | no |
| Wiring looms | 45 | yes | no |
| Coolant cells | 60 | yes | no |
| Machine parts | 80 | yes | yes |
| Grain | 40 | no | yes |
| Fresh produce | 55 | no | yes |
| Seed stock | 70 | no | yes |
| Water filters | 65 | no | yes |
| Medical supplies | 110 | no | yes |

**Resonance cores are deliberately not a trade good.** The owner approved the idea with no price ("Do not assign arbitrary prices or create an unbalanced new commodity economy"). The variants are recorded in the lore file only.

## The three desks

| Desk | Makes (cheap there, 80%) | Wants (dear there, 125%) | Also trades (100%) | Buys salvage |
|---|---|---|---|---|
| High Quay Skyport cargo desk | Water filters, medical supplies | Grain, produce, machine parts | Seed stock | yes |
| Haven's Reach produce exchange | Grain, produce, seed stock | Machine parts, water filters, medical supplies | none | no |
| Crosspoint Station exchange floor | Machine parts | none | Grain, produce, seed stock, filters, medical | yes |

- A desk always buys for less than it sells: 8% either side of the day's price.
- Prices drift by up to 8% each real day on one shared clock, the same for every player.
- **Story shortage:** from Wynn Adaro's conversation in Mission 020 until the bond lapses in Mission 025, grain at High Quay and medical supplies at Haven's Reach cost 60% more, and both cost 35% more at Crosspoint.

## Limits that stop easy money

| Limit | Value | Why |
|---|---|---|
| Hold | 3 stacks of 3, never more units than the ship's cargo capacity (2 or 3 today) | One hold, the one the game already has. No second inventory. |
| Sales per pilot per real day | 12 units, all desks together | Caps what trading and salvage can earn in a day. |
| Salvage actions | Each pod or recorder once; the Graveyard's four pods once per pilot per day | No duplication. |
| Evidence | Never in the hold | Mission evidence cannot be sold, dropped or lost. |

**What a day can earn (worked out from the numbers above):**
- Ordinary trading: the best run (medical supplies from High Quay to Haven's Reach) clears about 30 credits a unit, so about 360 credits a real day at the 12-unit limit.
- During the story shortage the same run clears about 105 credits a unit, so up to about 1,270 credits a real day while Missions 020 to 025 are in progress. That is the chapter's theme made playable: the player can profit from the shortage. It ends when the shortage does.
- The Graveyard: four pods a day, worth roughly 25 to 75 credits each, so about 150 to 250 credits a day.
- For comparison, the chapter's missions pay 700 to 1,500 each, and a Rook freight job pays about 1,000.

## Saved data (all in the existing save, nothing new on the server)

- The hold: `state.progression.cargo` (already validated by the save server).
- `story.flags`: `trDay`, `trSold` (the day's sales), `ssLane`, `ssRelay` (which once-only scan actions are done), `gyDay`, `gyTaken` (the Graveyard day and pods taken), `r09Seen` (the relay recorded the player's transponder), `mf_scarcity`, `mf_scarcityEased`.
- **Honest limit:** these prices and limits are enforced in the game, not on the server, like the rest of the walking economy today. A player who edits a local save can cheat themselves. Moving payouts to the server is recorded as future work, not done.

## Multiplayer

- Wrecks, the Graveyard and the price boards are the same for every player because they are worked out from the date, not stored per session. Nothing spawns a private copy of the world.
- What each pilot has already recovered or sold is per pilot. Two pilots can each recover the Lattice Wren's recorder for their own mission.
- **Not verified with two real players at once.** That test was not available. What is verified is that two separately loaded saves see the same field and the same prices and keep separate progress (unit tests).

## Repeatable salvage contracts (architecture ready, none offered yet)

A contract is plain data: a site, a thing to recover (a good, or any pod), how many, who pays and how much. The Graveyard's daily deal and the hold rules above are everything such a contract needs. None is put on a board yet because who offers them (Oren Slate and Captain Ilse Brandt are the natural candidates) and what they pay are the owner's decisions.

## Adding a new site or wreck

1. Add a location of type `'site'` in `void-runner/universe.js` (a point in open space with no dock) and its id to `void-runner/save-manifest.json`.
2. Describe what is there in `SITES` in `void-runner/ship-scan.js`: each contact's kind, position, name, what it gives when identified and what can be done at it.
3. To make a mission step wait for something found there, use an ordinary "copy to V1" step whose evidence id is the one the contact gives. The scanner completes it in flight. No new step kind is needed. The same rule serves the desks, notices and decisions in `void-runner/faith-places.js`.
