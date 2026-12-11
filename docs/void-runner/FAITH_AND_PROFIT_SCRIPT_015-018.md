# Faith and Profit: script, Missions 015 to 018

**Status (12 Dec 2026):**
- **Mission 015 — APPROVED WITH REVISIONS.** The wording below is the owner's own (his revision of 12 Dec 2026). It is in the game (tree `faith-and-profit`) and its 14 lines are recorded.
- **Missions 016, 017 and 018 — PENDING OWNER REVIEW.** They are drafts. They are not in the game, nothing starts them, and no voices are recorded for them. Do not finalise their dialogue or record them until the owner approves each one.

Brief: [14-faith-and-profit-brief.md](design-source/14-faith-and-profit-brief.md). Lore record: [FAITH_AND_PROFIT_LORE.md](FAITH_AND_PROFIT_LORE.md). Faction canon: [10-faction-homeworlds.md](design-source/10-faction-homeworlds.md).

---

## Mission 015 — Unaccounted For — APPROVED WITH REVISIONS (the owner, 12 Dec 2026)

Giver: Syn-7. Starts in High Quay. Needs Mission 014. Reward: 600 credits. In the game as `m015-unaccounted-for` (`void-runner/main-story.js`).

**What the investigation may show:** someone has access to shipping information and cargo clearance. **It does not say who.** Nothing in this mission makes the Natural Order, the Communion or The Function responsible.

**Opening message** on the device, header `SYN-7 // HIGH QUAY RECEIVING`:
> A consignment bearing my authorization never reached my receiving floor. Someone appears to have signed on my behalf. Come see me when you're in High Quay. I have some paid investigative work for you.

**1. Speak with Syn-7** (Communion warehouse desk, High Quay freight terminal)
- Syn-7: Twelve cases of interface-grade stock left Low Quay nine days ago. According to my ledger, I received them. According to my shelves, I did not. Someone has been rather generous with my authorization.
- Syn-7: These materials are intended for our sanctuary and cybernetics clinic. Their value to us extends considerably beyond their commercial price.
- Syn-7: Start with the customs records at the Skyport cargo desk. Then speak with Ivo at Warehouse 01 in Low Quay. Somewhere between his receiving floor and mine, twelve became nine. I would like to understand how.

**2. Investigate the Skyport customs records** (the manifest terminal at the High Quay Skyport cargo desk). The player opens the record and saves it to the device.

| Field | Value |
|---|---|
| Consignment | HQ-2291 |
| Origin | Low Quay |
| Destination | High Quay |
| Declared cargo | 12 cases |
| Expected weight | 286 kg |
| Scanned weight | 214 kg |
| Weight discrepancy | −72 kg |
| Customs status | Cleared |
| Receiving authorization | SYN-7 |

Evidence: **Customs record — HQ-2291**

**3. Interview Bram Okoro** (outside the Cybernetics Clinic, High Quay)
- Bram Okoro: I unloaded that truck. Nine cases, not twelve. The sheet said twelve, so I counted again. Nine.
- Bram Okoro: I told the shift lead. He told me the sheet was right and my eyes were tired.
- Bram Okoro: Look, I move freight. I don't investigate it. People who start asking questions around here tend to find themselves looking for another job.

Evidence: **Witness statement — Bram Okoro**

**4. Interview Ivo Rusk** (Warehouse 01, Low Quay)
- Ivo Rusk: Twelve went on the truck. I loaded them with this arm, and this arm keeps count.
- Ivo Rusk: Look at the driver line. That is not one of my regulars. The haulage was booked through a broker and paid in advance. It happens. It does not usually happen three times in a month.
- Ivo Rusk: What's strange is that the broker already had the cargo clearance before the truck arrived. Usually, that's something we process here.

Evidence: **Warehouse 01 dispatch sheet**

**5. Return to Syn-7** (needs all three items)
- Syn-7: Twelve dispatched, nine received, and a receipt bearing my authorization. Someone has learned how to move freight without leaving a discrepancy in the official records. Or rather, someone believes nobody will bother looking.
- Syn-7: Ivo mentioned three unusual bookings. I've found four short consignments since the last supply ship. Every one authorized in my name.
- Syn-7: Whoever is taking these materials may see nothing more than merchandise. To some of our people, they represent something considerably more sacred.
- Syn-7: Visit the sanctuary and the clinic. Speak with the people waiting for these supplies. I suspect you'll find their value difficult to express in credits.
- Syn-7: Speaking of credits, here are your 600. Your assistance is appreciated.

600 credits, once. Mission 015 complete. Mission 016 does not start: it is not in the game.

**Written by Claude to make the mission run, for the owner to check** (none of it is spoken):
- The five objective lines the player sees in the Mission Log, and the short description under the mission title.
- The text on the two evidence items that are not the customs record. The witness statement quotes Bram's first two lines. The dispatch sheet reads: "Consignment: HQ-2291 / Dispatched: 12 cases / Loaded by: Ivo Rusk / Driver: not a Warehouse 01 regular / Haulage: booked through a broker, paid in advance / Cargo clearance: already held by the broker before the truck arrived". It names nobody.
- Three ordinary consignments on the same terminal so the record has to be found (HQ-2288 produce, HQ-2290 service parts from Cantor, HQ-2293 pump parts, pending). Background only.

**Voices:** Syn-7 (8 lines) and Ivo Rusk (3 lines) in their existing ElevenLabs voices. Bram Okoro (3 lines) in a new voice designed from the owner's direction: see the lore record.

---

## Mission 016 — Echoes of the Nexus — PENDING OWNER REVIEW (draft, not in the game)

Given by Syn-7's referral; the player starts it by speaking to Lumen-4. Pay: 500 credits.

1. **Visit the Communion Sanctuary and speak with Lumen-4.**
   - Lumen-4: "Syn-7 said you would come. The missing cases held resonance cores. Small, dull, nothing to look at. Each one carries a local mind for one sanctuary column."
   - Lumen-4: "Before the EMP, nobody on the Nexus needed a room like this. The network was in the walls, in the street, in us. You did not go to it."
   - Lumen-4: "Now we build a column, give it one small mind, and people sit near it. It is not the same. We do not pretend it is."

2. **Speak with Sela Ioannou at Nexus Arrivals Housing.**
   - Sela Ioannou: "On the Nexus my house woke me, the street knew where I was walking, and the clinic called me before I felt ill. I was never alone in my own head. I did not know that was unusual until it stopped."
   - Sela Ioannou: "It went quiet in the middle of a sentence. I remember waiting for the rest of it."

3. **Speak with Marek Osei.**
   - Marek Osei: "People here talk about the Nexus like a temple. It was also plumbing. Power, water, trains, all run by the same mind. When it went, the lifts stopped between floors."
   - Marek Osei: "We adapted because we had to. Small minds now, one to a building, joined to nothing. They cannot all be taken from us at once. That is the point of them."

4. **Speak with Ines Calder.**
   - Ines Calder: "The cores are for people like me. Without a column near, I do not sleep. With one, I can hear something on the other side of the quiet."
   - Ines Calder: "Halcyon at the clinic will tell you it is a tuning signal and nothing more. Maybe. I sleep either way."

5. **Ask Halcyon-12 at the Cybernetics Clinic what the stock was for.**
   - Halcyon-12: "Three of those cases were mine. I have eleven Nexus arrivals whose implants were built to talk to a network that no longer answers. Unanswered, they misfire. Headaches, tremor, worse."
   - Halcyon-12: "A resonance core gives the implant something to answer to. Call that medicine or call it prayer. Without the stock I can offer neither."
   - Evidence: *Clinic waiting list: eleven patients.*

6. **Return to Syn-7.**
   - Syn-7: "Now you know what was in the cases. Somebody is taking the one thing these people cannot make here."
   - Syn-7: "A Communion freighter, the Lattice Wren, was due six days ago with replacement stock. She never called the Skyport. That is the next thing I need looked at. 500, for listening to them."

What the player learns: what the Nexus was like, how the Communion lives without it, and why the missing freight matters. No Communion member here speaks for all of them: Lumen-4, Ines and Halcyon-12 each see the cores differently.

---

## Mission 017 — Silent Freight — PENDING OWNER REVIEW (draft, not in the game)

Given by Syn-7 in person. Needs the player's ship. Pay: 900 credits, plus whatever the optional salvage sells for.

**Offer, Syn-7:** "The Lattice Wren's last position report came from the outer lane, short of the Stale arrival point. Skyport control logged it and nobody went to look. Take your ship and scan for her. If she is out there, her flight recorder will say more than I can."

1. **Board your ship at the Skyport and fly to the outer lane.**
2. **Scan for the Lattice Wren.** (Ship scan: three contacts to resolve. Two are debris. One is a hull.)
3. **Close with the wreck and recover the flight recorder.**
   - Evidence: *Flight recorder, Lattice Wren.*
4. **Optional: recover cargo pods from the wreck.** (Uses hold space. Declared and sold at the Skyport cargo desk.)
5. **Return to the High Quay Skyport and declare what you recovered at the cargo desk.**
6. **Bring the recorder to Syn-7.**
   - Flight recorder, on screen: "LATTICE WREN. Contact astern, no transponder. They are matching our burn. They have our route. They went straight to hold two."
   - Syn-7: "No transponder, and they went straight to hold two. That is not a raider guessing. Somebody gave them her manifest before she left Cantor."
   - Syn-7: "There is one more thing on this recorder. Before she was hit, the Wren logged a second hull adrift in the same lane. Natural Order registry. A grain carrier."
   - Syn-7: "I did not expect that either. The Order has a settlement in this system. Ask them what they are missing. Here is your 900."

What the player learns: scanning, wreck recovery and salvage, and that the Natural Order is losing ships too.

---

## Mission 018 — The Human Element — PENDING OWNER REVIEW (outline only, not in the game)

Not scripted yet. It depends on two decisions the owner has not made:

- **The settlement's name.** The brief calls it Haven's Reach. That name is already the provisional settlement on the Natural Order *homeworld* in Garro. Either the Stale settlement takes a different name, or the homeworld one is renamed.
- **Where it is.** A new Natural Order settlement in the Stale System is a new location (Phase 4).

Planned shape: the player arrives with the recorder; meets a settlement representative and two or three ordinary members (a grower, someone who lost family on the grain carrier, someone who thinks the EMP was wrong); visits the fields and the meeting house; hears the Order's side; learns three of their carriers are overdue. Venn can make the introduction, so the player does not arrive as a stranger.

---

## New things these drafts would establish

For the owner to accept, change or strike:

1. **Resonance cores.** Small devices that each carry one local AI mind for a sanctuary column, and that give Nexus-built implants "something to answer to". This is the chapter's reason the missing freight matters. It builds on the canon that localized AI still operates.
2. **Life on the Nexus before the EMP**, as remembered by arrivals: homes, streets, clinics, power, water and transit all run by the one network; people never "alone in their own head".
3. **How the Communion adapted:** one small mind per building, deliberately not joined together, so they cannot all be lost at once.
4. **The Lattice Wren**, a Communion freighter lost in Stale's outer lane to an attacker with no transponder who knew her manifest.
5. **A Natural Order grain carrier** adrift in the same lane.
6. **Small facts:** consignment HQ-2291; "nine days", "six days", "eleven patients", "four short consignments". These are colour and can be any numbers.
7. **Who is doing it is not stated.** Nothing here names The Function, a faction or a person as responsible. That is left for Missions 019 to 021 and the owner's decision on The Function.

Voices needed once the lines are approved: Syn-7 and Ivo Rusk (existing ElevenLabs voices, unchanged). Bram Okoro, Lumen-4, Sela Ioannou, Marek Osei, Ines Calder and Halcyon-12 would each need a new voice chosen by the owner.
