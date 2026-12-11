# Cybernetic implants

**Status: APPROVED WITH REVISIONS (the owner, December 2026).** The seven introductory implants, their prices, effects and limitations, the 100-credit removal fee with no refund, the once-only complimentary Vital Monitor and the conventional / AI-enabled classes are approved. They reach players with Mission 016. Higher grades, other clinics and faction reactions are planned and not built. Script: [FAITH_AND_PROFIT_SCRIPT_015-025.md](../void-runner/FAITH_AND_PROFIT_SCRIPT_015-025.md).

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
| Grades | Four are named: Basic, Advanced, Military, Experimental. An implant has a grade only when that grade is written into it with approved numbers, so nothing unfinished can be sold. **Only Basic exists today.** An upgrade costs the difference in price |
| Prices and availability | Each implant has a price and a "fitted here" switch; each clinic says which grades it offers |
| Player compatibility | The assessment is per player. One implant can require another (Resonance Interface needs a Neural Interface). All players are compatible with the introductory set |
| Benefits and limitations | Each implant lists what it does and what it costs the player besides credits |
| Persistent, player-specific | Kept in each player's own save (a short text such as `vm1,mr1`), which the save server already accepts. One player's implants cannot affect another's |
| Existing statistics | Uses the consumable modifiers (above) |
| Future faction equipment, clinic services, black-market cybernetics | Each implant carries a classification, a slot, grades and requirements; another fitter can offer other grades or implants by passing its own list |

## Approved introductory implants (High Quay Cybernetics Clinic)

| Implant | Slot | Class | Price | Effect | Limitation | Sold now? |
|---|---|---|---:|---|---|---|
| Vital Monitor | Body | Conventional | 300, or free once | Displays exact health and sprint reserve | Information only | Yes |
| Metabolic Regulator | Body | Conventional | 900 | Sprint drains 10% slower | Reserve refills 5% slower | Yes |
| Optical Processor | Eyes | AI-enabled | 1,200 | Interaction prompts appear 10% farther away | Occupies the eye slot | Yes |
| Motor Controller | Arms and hands | Conventional | 1,500 | 10% less recoil, 5% faster reloads | Occupies the arms and hands slot | Yes |
| Neural Interface | Neural | AI-enabled | 1,800 | Hacking is 15% faster | Occupies the neural slot | Yes |
| Auditory Processor | Ears | AI-enabled | 1,000 | None yet | n/a | **No**, until its function exists |
| Resonance Interface | Interface port | AI-enabled | 2,500 | None yet | Needs a Neural Interface | **No**, until compatible Communion equipment exists |

- **Removal:** 100 credits, no refund.
- **Motor Controller (revised by the owner):** the lower-jump penalty is removed. Its limitation is its slot. The slot layout was reviewed: there is one "arms and hands" slot, no other implant uses it, and any later arm or hand implant will have to compete with it for that slot. The slot was left as it is.
- **Complimentary Vital Monitor:** one per player. It stays on offer at the clinic until that player claims it, including after Mission 016 and after declining it.
- **Nothing without a working benefit is sold.** A test checks every sold implant changes something and every unsold one changes nothing.
- **Optical Processor, later:** to grow into environmental scanning and object identification. The game has no on-foot object scanner today (the camera identifies people for photo steps; ship scanning is separate), so nothing was added here to avoid a second scanning system. When on-foot scanning is designed, this implant should feed it.

## Grades (planned beyond Basic)

| Grade | Meaning (the owner) | Where |
|---|---|---|
| Basic | Affordable, modest improvements | High Quay (built) |
| Advanced | Specialized commercial enhancements | Cantor, with specialized Communion technology (planned) |
| Military | High-performance combat and operational technology | Planned: progression requirements, limited availability, meaningful cost |
| Experimental | Rare technology with powerful benefits and potential drawbacks | Planned: progression requirements, limited availability, meaningful cost |

No statistics are assigned to the three higher grades. Before assigning any: the consumable caps are plus or minus 50% per statistic, and Basic uses 5% to 15%, so the higher grades have to share the room between 15% and 50% with consumables stacked on top.

## The clinic

After Halcyon-12's Mission 016 interview, talking to Halcyon-12 again opens the clinic screen. It is a terminal readout, not dialogue.

1. "A compatibility assessment takes a minute and costs nothing. Nothing is fitted unless you ask for it, and you can leave at any point." Choices: TAKE THE COMPATIBILITY ASSESSMENT · NO CHARGE / NOT NOW.
2. "ASSESSMENT COMPLETE · You are compatible with every implant this clinic lists. (What is fitted.) Choose one to read about it. There is no obligation to have anything fitted." Then one row per implant with its slot and price.
3. Each implant's page shows its class, slot, what it does, its limitation, its price and the removal fee, with HAVE IT FITTED, ACCEPT AS YOUR COMPLIMENTARY IMPLANT or HAVE IT REMOVED as they apply.

Nothing in Mission 016 waits for any of this.

## Classes and faction lore (APPROVED, the owner, December 2026)

- **Conventional:** mechanical prosthetics, artificial limbs, artificial eyes, physical enhancements, non-AI medical equipment, human-operated mechanical and electronic systems.
- **AI-enabled:** intelligent neural processors, resonance interfaces, AI-assisted targeting, advanced intelligent sensory processing, localized intelligent assistants.
- **The Natural Order** generally accepts conventional technology that does not rely on artificial intelligence, and considers AI-enabled cybernetics religiously objectionable. Its opposition is to artificial intelligence, not to technological advancement.
- **The Communion** accepts both.

In the game each implant records its class, and `cybernetics.js` holds each faction's view of each class (`STANCE`, read with `stance(faction, implant)`) for future NPC reactions, merchants and equipment availability.

**Restrictions:** none. There are no automatic reputation penalties, no refused fittings and no closed locations, and none may be added in this chapter without the owner's further approval. A test checks that nothing but the `stance` lookup reads the faction table.

## Files

- `void-runner/cybernetics.js`: the rules (catalogue, slots, grades, fitting, removal, what an implant adds). Runs in the browser and in tests.
- `void-runner/cybernetics-game.js`: adds implants to the game's modifiers, the clinic screen, the Vital Monitor readout, faster hacks.
- `void-runner/quay-freight-road.js` (`hq-resident`): Halcyon-12 opens the clinic once the interview is done.
- `void-runner/apartment-integration.js`: the hack timer reads the Neural Interface.
- Tests: `tests/mission-016.test.cjs`.

## Not built

- Advanced, Military and Experimental implants; other clinics; black-market fitters; faction-specific implants; NPC reactions to implants.
- The Auditory Processor's display and anything for the Resonance Interface to connect to.
- A page in the V1 device listing implants (the clinic lists them; the Vital Monitor shows on screen).
