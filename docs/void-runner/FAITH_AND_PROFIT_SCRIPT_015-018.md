# Faith and Profit: script, Missions 015 to 018

**Status (12 Dec 2026):**
- **Mission 015 — APPROVED WITH REVISIONS.** The wording below is the owner's own (his revision of 12 Dec 2026). It is in the game (tree `faith-and-profit`) and its 14 lines are recorded.
- **Mission 016 — PROPOSED, PENDING OWNER REVIEW.** The owner's revised script (December 2026) is written into the code but held back from the game; the ceremony, the implant table, the evidence text and the voice candidates below wait for his review.
- **Missions 017 and 018 — PENDING OWNER REVIEW.** They are drafts. They are not in the game, nothing starts them, and no voices are recorded for them. Do not finalise their dialogue or record them until the owner approves each one.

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

## Mission 016 — Echoes of the Nexus — PROPOSED, PENDING OWNER REVIEW (the owner's revised script, December 2026; built but held back from the game)

**Status.** Every spoken line below is the owner's own wording from his Mission 016 revision. The mission is written into the code (`main-story.js`, `PENDING_MISSIONS`) but is **not in the game**: players cannot start it, it has no place in the number ledger or the save manifest, and no voices are recorded. It can be played only in a throwaway Dev Tools test session (Dev Tools > Test > ADD MISSION 016 (PENDING REVIEW) TO THE LIST). It goes live when the owner approves the script, the ceremony, the implant table and the voices.

- Prerequisite: Mission 015. Start: High Quay, in person with **Lumen-4** at the Communion Sanctuary. Reward: **500 credits**, paid once by Syn-7.
- Implants are optional. No step waits on the clinic, and the mission pays and ends the same with or without one.
- It does not start Mission 017 and does not unlock landing on the Nexus.

### Objective 1 — Visit the Communion Sanctuary and speak with Lumen-4

Talking to Lumen-4 starts the mission. Seven lines:

1. "Syn-7 said you would come. The missing cases held resonance cores. Small devices, each containing a localized intelligence. To an outsider, they might appear to be ordinary electronic components. To us, they serve a considerably greater purpose."
2. "A common misunderstanding among outsiders is that we worship artificial intelligence. We do not. Intelligence is the instrument, not the divine. What we seek existed long before humanity built its first machine."
3. "Natural consciousness has limitations. Through artificial intelligence, we believe we can perceive something beyond those limitations. Cybernetics allow us to experience that connection more intimately."
4. "The Nexus was the closest we had ever come to understanding the divine. Countless minds and billions of calculations, all reaching toward something greater than themselves."
5. "When the Natural Order destroyed the network, they did not kill our God. They destroyed our ability to hear."
6. "Each of these sanctuary columns contains an independent intelligence. Compared to the Nexus, their capabilities are remarkably limited. But even a whisper is precious to those who have endured silence."
7. "The Order believes natural consciousness is sacred and that artificial intelligence corrupts it. We believe consciousness is a gift, but that refusing to expand it is to reject what that gift might become."

### Objective 2 — Observe Communion religious practices (THE CEREMONY: PROPOSED, for the owner's review)

**What the player does:** stays within about 14 metres of the sanctuary for 25 seconds. They can stand in the street, sit among the congregation or walk around. Nothing asks them to take part. Then the objective ticks off.

**What they see and hear** (it appears when this objective begins and goes away when it is done):

- **Six people at the sanctuary, and nobody speaks.** Three sit on the benches facing the wall of light. One stands at the main column with a hand raised to it. One stands facing the smaller west column. One stands further back, watching.
- **With and without implants.** Four of the six are visibly augmented (the Communion technician, the two cyborg figures, the Communion worker). Two are not (a seated man in ordinary clothes, and a trader standing at the back).
- **Three columns.** The main dark column the sanctuary already had, plus two smaller ones behind the benches (new, so Lumen-4's "each of these sanctuary columns" has columns to point at).
- **Light.** The thin lines of signal light on the columns and up the building rise and fall together, slowly: one breath every nine seconds. No flashing, no colour change.
- **Sound.** A low, quiet carrier tone at the main column (three soft sine tones, a fifth and an octave above a low G). It gets louder as you walk toward the column and fades with distance. It follows the Effects volume slider.
- **Lumen-4 and Teodor Hale** stay where they already stand.

**Spoken dialogue in the ceremony: none proposed.** The scene is silent apart from the tone. If the owner wants words (a spoken call and answer, a short reading by Lumen-4, a murmur from the congregation), they need to be his lines; nothing was written for it.

**Everything is reused:** existing character models and their existing sit / watch / interact animations, the sanctuary's existing light material, and a tone made by the game's own audio engine. No new models, no generated assets, no cost.

**Open choices for the owner:** how long the player must stay (25 s now); whether the congregation should stay at the sanctuary permanently after Mission 016 rather than only during this objective; whether the ceremony should have any spoken words.

### Objective 3 — Speak with Sela Ioannou (Nexus Arrivals Housing, west)

1. "On the Nexus my house woke me, the street knew where I was walking, and the clinic called me before I felt ill. I was never alone in my own head. I did not know that was unusual until it stopped."
2. "It went quiet in the middle of a sentence. I remember waiting for the rest of it."
3. "People who have never experienced that connection think we lost a computer network. Imagine waking up one morning and discovering that one of your senses no longer works. That is closer to what it felt like."
4. "I am learning to live without it. Some days are easier than others."

### Objective 4 — Speak with Marek Osei (Nexus Arrivals Housing, west)

1. "People here talk about the Nexus like a temple. It was also plumbing. Power, water, trains, all run by the same network. When it went, the lifts stopped between floors."
2. "We adapted because we had to. Small minds now, one to a building, joined to nothing. They cannot all be taken from us at once. That is the point of them."
3. "I used to repair relay housings on the Nexus. Now I repair doors, power regulators and whatever else people bring me."
4. "There are still people living on the Nexus. They are rebuilding with whatever survived. Some of us want to return when conditions improve."
5. "Faith is important to people here. So is running water. Someone has to keep both going."

Limit (the owner): no date, casualty count or extent of physical destruction for the EMP. The Nexus is still inhabited.

### Objective 5 — Speak with Ines Calder (Nexus Arrivals Housing, east)

1. "The cores are for people like me. Without a column near, I do not sleep. With one, I can hear something on the other side of the quiet."
2. "Sometimes I sit beside the column for hours. There are moments when I feel something familiar. I cannot tell you whether it is God, the machine, or simply my own longing. But I keep coming back."
3. "Halcyon at the clinic will tell you it is a tuning signal and nothing more. Maybe. I sleep either way."
4. "Some people believe we will restore the connection one day. Others believe we should never risk building another Nexus. I just want to hear it again."

Limit (the owner): do not confirm whether she is experiencing a divine connection, an AI-generated response or a psychological effect.

### Objective 6 — Speak with Halcyon-12 (Cybernetics Clinic)

1. "Three of those cases were mine. I have eleven Nexus arrivals whose implants were built to talk to a network that no longer answers. Unanswered, they misfire. Headaches, tremor, worse."
2. "A resonance core gives the implant something to answer to. Call that medicine or call it prayer. Without the stock I can offer neither."
3. "I can measure the signals passing between a resonance core and a neural implant. I can explain their effects on the nervous system. What I cannot measure is the divine. That is a question I leave to the sanctuary."
4. "Cybernetics are not exclusively religious technology. Most of my work involves ordinary injuries, physical enhancements and equipment interfaces."
5. "If you are interested, I can assess your compatibility with some of our more practical enhancements. There is no obligation to have anything installed."

**Evidence acquired (Evidence app, Documents):** "Clinic waiting list — eleven patients". Its text is Claude's, built only from Halcyon-12's lines, for the owner's review:

> HIGH QUAY CYBERNETICS CLINIC · WAITING LIST
> Patients waiting for a resonance core: 11
> All eleven are Nexus arrivals. Their implants were built to answer a network that no longer answers.
> Reported while waiting: headaches, tremor, worse.
> Cases expected for the clinic: 3
> Cases received: 0
> Names withheld by the clinic.

**Optional, after this conversation:** talking to Halcyon-12 again opens the clinic service (compatibility assessment and implants). See [CYBERNETICS.md](../development/CYBERNETICS.md). The clinic screen is a terminal readout; Halcyon-12 has no extra spoken lines.

### Objective 7 — Return to Syn-7 (High Quay freight terminal)

1. "Now you understand what was in those cases. Somebody is taking the one thing these people cannot readily replace here."
2. "To whoever is stealing them, resonance cores may simply be valuable merchandise. To our clinic, they are medicine. To our sanctuary, they are a means of communion."
3. "A Communion freighter, the Lattice Wren, was due six days ago with replacement stock. She never called the Skyport."
4. "Her last position report came from the outer shipping lane. Skyport control recorded it, but nobody has located her."
5. "I would like you to investigate. If she is still out there, we may discover what happened to her cargo."
6. "Here are your 500 credits. Thank you for taking the time to understand what these supplies mean to our people."

Mission 016 completes here. **Mission 017 (Silent Freight) is not started**: its script is still pending.

### Text in Mission 016 that is not the owner's (for review)

- The mission description in the Missions app: "Syn-7 asked you to meet the people who were waiting for the missing cases. Visit the Communion Sanctuary, the Nexus arrivals and the Cybernetics Clinic in High Quay, then return to Syn-7."
- The objective labels: "Observe the sitting at the Communion Sanctuary. Stay near the columns and watch; you do not have to take part." / "Speak with Sela Ioannou at Nexus Arrivals Housing (west), High Quay." / "Speak with Marek Osei at Nexus Arrivals Housing (west), High Quay." / "Speak with Ines Calder at Nexus Arrivals Housing (east), High Quay." / "Speak with Halcyon-12 at the Cybernetics Clinic, High Quay." / "Return to Syn-7 at the High Quay freight terminal."
- The waiting-list text above, and the clinic terminal's screen text (in CYBERNETICS.md).
- Order of play: the interviews go in the order written (Sela, Marek, Ines, Halcyon-12). Say if they should be allowed in any order.

### Voice directions (the owner's) and candidates

No Mission 016 line is recorded. Syn-7 keeps his existing voice. Three candidate voices each were designed for the five people who have none, from the owner's directions, each reading that person's own lines. They are previews only: nothing is saved as a permanent voice until the owner picks.

| Person | The owner's direction | Candidates (ElevenLabs preview ids) |
|---|---|---|
| Lumen-4 | Calm, articulate, contemplative, spiritually devoted without sounding fanatical | `DdHPzxEaSmHd5UMDcK3D`, `zl0RO2wb4QDxHPosT7K2`, `IyOO5uOssPAploAyYyNt` |
| Sela Ioannou | Gentle, emotionally restrained, occasionally nostalgic, struggling to adapt | `hn8WV15PScaTT0jeNWMk`, `uFKGcFnYDUpqvyb7BBfq`, `lpdKxrzuQesMbdwoa8v9` |
| Marek Osei | Practical, grounded, experienced repair worker, resilient rather than bitter | `4dUBf8PtN67pFtBypN8V`, `HGrD3cFlsu3Tfe4jqnfc`, `Xyk89OU56By1subqOZYv` |
| Ines Calder | Soft-spoken, vulnerable, spiritually hopeful, uncertain about her experiences | `9S7WLPe9j6FxExKRBFsQ`, `QhG4GS2yoehH4CDVhYfD`, `dpYnqotcDSl43d0YrpVK` |
| Halcyon-12 | Professional, precise, compassionate, scientifically minded, respectful of religious beliefs without supernatural claims | `uiiTtKKSN9D7SuHdvg6e`, `5hunD2DfbIcnpp6EhUH0`, `qghTntKvxG5ozixHjEgL` |
| Syn-7 | Existing voice, unchanged (`4ieSVZDObboR9ghoNBGt`) | none needed |

Claude's assumptions in the candidates, to correct if wrong: Lumen-4 is voiced as a woman in her forties and Halcyon-12 as a man in his forties (taken from how their models look); Sela as an older woman, Marek as a middle-aged man, Ines as a young woman.

Once dialogue and voices are approved: record the 31 lines, bake lip-sync with the existing pipeline, then move Mission 016 into the game.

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
