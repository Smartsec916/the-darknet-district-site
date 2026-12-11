# Cybernetic implants

**Status: PROPOSED (December 2026). Built as reusable infrastructure, reachable only through Mission 016, which is not in the game until the owner approves it.** Every number, price and limitation here is a proposal for his review. Requested in the owner's Mission 016 brief; script: [FAITH_AND_PROFIT_SCRIPT_015-018.md](../void-runner/FAITH_AND_PROFIT_SCRIPT_015-018.md).

## What was reviewed first, and how implants fit in

- The game already has one place where temporary effects change the player: the **consumable modifiers** (`consumable-spec.js`: stamina drain and recovery, walking and running speed, interaction awareness, accuracy, recoil, reload speed, damage dealt and resisted, maximum health, health recovery, jump height). Movement, the sidearm and health all read them through `VoidConsumableGame.modifier`.
- **Implants use the same modifiers.** A fitted implant adds a small permanent amount to one of them, and the consumable system's own upper and lower limits still cap the total. A drink and an implant add together; neither can push a statistic past the cap the game already had.
- There are **no levels, points, skill trees or new statistics**, with one exception: `hackSpeed` (how fast an access point is hacked), because hacking had a fixed time and nothing to modify.
- Implants are **not** weapons, ship parts or inventory items. They take no inventory space and cannot be dropped, sold or traded.

## What the system supports

| Asked for | How |
|---|---|
| Implant slots | Six body slots: eyes (1), ears (1), neural (1), body (2), arms and hands (1), interface port (1) |
| Installation and removal | At a clinic. Fitting costs the price; removal costs 100 credits with no refund |
| Replacement | Have the old one removed, then fit the new one in the free slot |
| Upgrades and quality tiers | Three grades exist in the rules: Basic, Standard (1.5 times the effect, 2.5 times the price), Clinical (2 times the effect, 6 times the price). An upgrade costs the difference. **Only Basic is offered at High Quay.** |
| Prices and availability | Each implant has a price and a "fitted here" switch; each clinic says which grades it offers |
| Player compatibility | The assessment is per player. One implant can require another (Resonance Interface needs a Neural Interface). All players are compatible with the introductory set |
| Benefits and limitations | Each implant lists what it does and what it costs the player besides credits |
| Persistent, player-specific | Kept in each player's own save (a short text such as `vm1,mr1`), which the save server already accepts. One player's implants cannot affect another's |
| Existing statistics | Uses the consumable modifiers (above) |
| Future faction equipment, clinic services, black-market cybernetics | Each implant carries a classification, a slot, grades and requirements; another fitter can offer other grades or implants by passing its own list |

## Proposed introductory implants (High Quay Cybernetics Clinic)

Mission pay in this chapter is 500 to 850 credits, so one implant is roughly two to four missions' pay.

| Implant | Slot | Class | Price | What it does (proposed) | Limitation (proposed) | Fitted now? |
|---|---|---|---|---|---|---|
| Vital Monitor | Body | Conventional | 300, or the one **complimentary** implant | Shows exact health and sprint reserve on screen while on foot | Information only | Yes |
| Metabolic Regulator | Body | Conventional | 900 | Sprinting drains the reserve 10% slower | Reserve refills 5% slower | Yes |
| Optical Processor | Eyes | AI-enabled | 1,200 | Interaction prompts appear from 10% farther away | Takes the only eye slot | Yes |
| Motor Controller | Arms and hands | Conventional | 1,500 | 10% less sidearm recoil, 5% faster reloads | Jumps 5% lower | Yes |
| Neural Interface | Neural | AI-enabled | 1,800 | Access points are hacked 15% faster | Takes the only neural slot | Yes |
| Auditory Processor | Ears | AI-enabled | 1,000 | Enhanced detection of nearby sounds | Takes the only ear slot | **Listed, not fitted yet**: the game has no sound-detection display for it to improve |
| Resonance Interface | Interface port | AI-enabled | 2,500 | Compatibility with specialized Communion technology | Needs a Neural Interface | **Listed, not fitted yet**: there is no Communion equipment for it to connect to |

Balance notes:

- For comparison, consumables already give 10% to 50% for a few minutes. The strongest implant effect is 15%, permanent. With every fitted implant installed a player gains: 10% slower stamina drain, 10% more prompt range, 10% less recoil, 5% faster reloads, 15% faster hacks.
- Two implants are listed but cannot be bought, so nobody pays for something that does nothing.
- **Complimentary implant:** one per player, the Vital Monitor, offered at the assessment. It changes no statistic.

## The clinic

After Halcyon-12's Mission 016 interview, talking to Halcyon-12 again opens the clinic screen. It is a terminal readout, not dialogue.

1. "A compatibility assessment takes a minute and costs nothing. Nothing is fitted unless you ask for it, and you can leave at any point." Choices: TAKE THE COMPATIBILITY ASSESSMENT · NO CHARGE / NOT NOW.
2. "ASSESSMENT COMPLETE · You are compatible with every implant this clinic lists. (What is fitted.) Choose one to read about it. There is no obligation to have anything fitted." Then one row per implant with its slot and price.
3. Each implant's page shows its class, slot, what it does, its limitation, its price and the removal fee, with HAVE IT FITTED, ACCEPT AS YOUR COMPLIMENTARY IMPLANT or HAVE IT REMOVED as they apply.

Nothing in Mission 016 waits for any of this.

## Classification (PROPOSED, data only)

- **Conventional:** mechanical prosthetics, artificial limbs and eyes, physical enhancements, non-AI medical devices.
- **AI-enabled:** intelligent neural processors, resonance interfaces, AI-assisted targeting, advanced sensory processing, localized intelligent assistants.

Each implant records its class. **Nothing reads it to restrict anybody.** The idea that the Natural Order may accept conventional implants and reject AI-enabled ones is not approved canon: there are no faction restrictions, religious prohibitions or reputation penalties in the code, and none may be added without the owner's approval. A test checks the implant rules contain no faction or reputation rule.

## Files

- `void-runner/cybernetics.js`: the rules (catalogue, slots, grades, fitting, removal, what an implant adds). Runs in the browser and in tests.
- `void-runner/cybernetics-game.js`: adds implants to the game's modifiers, the clinic screen, the Vital Monitor readout, faster hacks.
- `void-runner/quay-freight-road.js` (`hq-resident`): Halcyon-12 opens the clinic once the interview is done.
- `void-runner/apartment-integration.js`: the hack timer reads the Neural Interface.
- Tests: `tests/mission-016.test.cjs`.

## Not built

- Standard and Clinical grades at any clinic; other clinics; black-market fitters; faction-specific implants.
- The Auditory Processor's display and anything for the Resonance Interface to connect to.
- A page in the V1 device listing implants (the clinic lists them; the Vital Monitor shows on screen).
