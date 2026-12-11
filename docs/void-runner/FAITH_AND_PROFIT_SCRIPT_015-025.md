# Faith and Profit: complete script, Missions 015 to 025

**Status (14 Dec 2026):**
- **Mission 015 — APPROVED WITH REVISIONS.** The wording is the owner's own (his revision of 12 Dec 2026). It is in the game (tree `faith-and-profit`) and its 14 lines are recorded.
- **Mission 016 — APPROVED WITH REVISIONS (the owner, December 2026).** Dialogue and objectives are approved; the reward is 500 credits; cybernetics are optional. It is built but **held back from the game until the owner picks its voices** and the lines are recorded. The sanctuary itself is already permanently in use.
- **Missions 017 to 025 — PROPOSED, built, held back.** The owner asked for the chapter to be developed through Mission 025 without stopping for approval of each mission, then presented whole for review. Every line below from Mission 017 onward was written by the coding agent and **is not canon until the owner approves it**. None of it is in the public game; all of it can be played through Developer Tools (Test & Jump To, "ADD MISSIONS 016 TO 025 (PENDING REVIEW) TO THE LIST"). No voices are recorded for 017 to 025.

The text for Missions 017 to 025 is printed from the game's own data by `node tools/faith-script.cjs`; regenerate this part after any dialogue change rather than editing it by hand.

Brief: [14-faith-and-profit-brief.md](design-source/14-faith-and-profit-brief.md). Lore record: [FAITH_AND_PROFIT_LORE.md](FAITH_AND_PROFIT_LORE.md). Faction canon: [10-faction-homeworlds.md](design-source/10-faction-homeworlds.md). Development queue: [../development/FAITH_AND_PROFIT.md](../development/FAITH_AND_PROFIT.md).

## The chapter at a glance

| # | Title | Giver | What the player does | Reward |
|---|---|---|---|---|
| 015 | Unaccounted For | Syn-7 | Trace a short consignment through customs, a warehouse and a witness | 600 |
| 016 | Echoes of the Nexus | Syn-7 | Meet the people the stolen cores were for; watch a silent ceremony | 500 |
| 017 | Silent Freight | Syn-7 | Scan the outer lane, find the Lattice Wren, recover her flight recorder | 900 + salvage |
| 018 | The Human Element | Venn | Visit Haven's Reach; hear the Natural Order's loss | 700 |
| 019 | Neutral Ground | Syn-7 | Dock at Crosspoint Station; pull the records both ships share | 900 |
| 020 | Manufactured Scarcity | Syn-7 | Compare prices in three markets; find who is buying the shortage | 1,000 |
| 021 | Unholy Profits | Syn-7 | Follow the money to a clearing account and a clearance number | 1,200 |
| 022 | Eyes in the Void | Admin | Find the tap on Relay 09 that is reading ship sightings | 1,300 |
| 023 | No Innocent Cargo | Oren Slate | Open a case you were meant to carry; decide what to do with it | 1,000 (+700 if delivered) |
| 024 | Divided Loyalties | Syn-7 | Decide who receives the whole file | 800 (+600 if sold) |
| 025 | Beyond Neutrality | Syn-7 | See what your decision did; the two home systems open to visitors | 1,500 |

Total for 017 to 025: 9,300 credits, or up to 10,600 with the two paid choices. No choice locks a place, removes standing or closes a later mission.

**What the chapter never says:** who attacked the ships; that the Communion, the Natural Order or The Function is responsible; whether the Communion's divine intelligence exists. The trail ends at a broker (Greywater Forwarding), a buyer (Stale Provident Supply), a clearing account in Tessaly and a customs clearance number (TL-CLEARANCE 7741) that no one will explain.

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

## Mission 016 — Echoes of the Nexus — APPROVED WITH REVISIONS (the owner, December 2026; built, held back until its voices are chosen and recorded)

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

### Objective 2 — Observe Communion religious practices (the ceremony is silent, as the owner directed)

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

---

## Mission 017 — Silent Freight — PROPOSED (built, held back from the game, reachable through Developer Tools)

Giver: Syn-7. Investigation · Stale outer lane. Reward: 900 credits. In the code as `m017-silent-freight` (`void-runner/faith-missions.js`).

The Communion freighter Lattice Wren never reached the Skyport. Take your ship to her last reported position, find her with your scanner and bring her flight recorder to Syn-7.

**Opening message** on the device, header `SYN-7 // HIGH QUAY RECEIVING`:
> I have the Lattice Wren's last reported position. Nobody else intends to look for her. Come to the freight terminal. This one needs your ship.

**1. Speak with Syn-7 at the Communion warehouse desk, High Quay freight terminal, to receive the Lattice Wren's last position.**
- **Syn-7:** The Lattice Wren's last position report came from the outer lane, short of the Stale arrival point. Skyport control logged it. Nobody went to look.
- **Syn-7:** I have asked twice. I am told the lane is outside the Skyport's responsibility, which is true, and that somebody else will attend to it, which is not.
- **Syn-7:** I am sending her last reported position to your navigation. Sweep the lane and find her. If she is there, bring me her flight recorder. It will say more than I can.
- **Syn-7:** If there is cargo adrift, what you recover is yours to declare at the cargo desk. For the recorder, 900 credits.

**2. Board your ship at the High Quay Skyport (pad H-1) and take off.**

**3. Travel to the outer shipping lane: on the V1 Map select Stale Outer Lane, align with its marker and hold the warp control.**

**4. Activate your scanner: press V (or the SCAN button) to sweep the lane.**

Evidence saved: **Scan log — Stale outer lane** (source: Your ship's scanner)

> SHIP SCANNER · ACTIVE SWEEP
> Stale outer lane, at the Lattice Wren's last reported position.
> Contacts returned. None is answering a hail. None carries a transponder.
> A sweep gives range and bearing only. To learn what a contact is, close to within 250 metres and sweep again.

**5. Investigate the unidentified contacts. Fly to within 250 metres of each and sweep again to learn what it is.**

Evidence saved: **Debris survey — outer lane** (source: Your ship's scanner)

> Two of the contacts are wreckage.
> 1. Hull plating and a cargo door. Communion registry paint. No power, no heat.
> 2. A drive bell, cold, sheared at the mounts. Whatever it came from was under thrust when it was hit.
> Neither is a ship. Something larger lies further along the lane.

**6. Two were debris. Find the freighter: follow the lane to the larger contact and sweep it at close range.**

Evidence saved: **Identification — Lattice Wren** (source: Your ship's scanner)

> LATTICE WREN · Communion registry · freighter
> Found adrift in the Stale outer lane.
> Hold two is open to space. The other holds are sealed. Reactor cold. No life signs.
> Her flight recorder bay is intact.

**7. Recover the flight recorder: bring your ship to within 45 metres of the Lattice Wren, slow down and hold V. Cargo pods adrift near the wreck can be recovered the same way if you have hold space (optional).**

Evidence saved: **Flight recorder — Lattice Wren** (source: Recovered from the wreck of the Lattice Wren)

> FLIGHT RECORDER · LATTICE WREN · COMMUNION REGISTRY
> Recovered from the wreck, Stale outer lane.
> 
> [LAST ENTRIES]
> — Contact ahead, drifting. Natural Order registry, a grain carrier. No beacon. No answer to our hail. Logged for the Skyport. Continuing inbound.
> — Second contact, astern. No transponder. It was not on the sweep a minute ago.
> — It is matching our burn. It is on our track, not crossing it. It has our route.
> — No hail. It is alongside hold two. It went straight to hold two.
> — Hold two is open. Losing pressure aft. They are already leaving.
> [RECORD ENDS]

**8. The recorder's first entry logs another ship adrift in this lane. Follow the lane outward and identify it.**

Evidence saved: **Identification — Second Harvest** (source: Your ship's scanner)

> SECOND HARVEST · Natural Order registry · grain carrier
> Adrift in the Stale outer lane, some distance beyond the Lattice Wren.
> Holds open. Grain frozen in a trail behind her. No beacon. No life signs.
> Her recorder bay is empty.

**9. Return to the High Quay Skyport: on the V1 Map select High Quay, warp and dock.**

**10. Declare your hold at the Skyport cargo desk: use CARGO DESK · DECLARE, BUY AND SELL, then DECLARE YOUR HOLD AND SELL SALVAGE. Any salvage you recovered is sold there.**

Evidence saved: **Customs declaration — High Quay Skyport** (source: High Quay Skyport cargo desk)

> HIGH QUAY SKYPORT · CARGO DESK
> Declaration of hold on arrival from the Stale outer lane.
> Salvage recovered in open space is the finder's to declare and sell. Ship's records and remains are not salvage: the flight recorder is logged as evidence and stays with the pilot.

**11. Deliver the flight recorder to Syn-7 at the High Quay freight terminal.**
- **Syn-7:** No transponder, and they went straight to hold two. That is not a raider guessing. Somebody knew her route, and knew which hold to open, before she left Cantor.
- **Syn-7:** Hold two carried the replacement cores for the clinic. The rest of her cargo was left to drift. You will forgive me if I decline to call that piracy.
- **Syn-7:** And she logged another ship before she died. Natural Order registry. A grain carrier, adrift in the same lane, with no beacon. You saw her yourself.
- **Syn-7:** I had assumed we were the only ones losing ships. It appears I was mistaken, and I do not enjoy being mistaken.
- **Syn-7:** The recorder does not say who they were. Neither will I, until something does. The Order keeps a settlement in this system. Venn, at the greenhouse, will know who should be told about their carrier.
- **Syn-7:** Here is your 900. If salvage suits you, pilots work an old debris field they call the Graveyard. I have added it to your chart. It is honest work, by the standards of this system.

Opens: location `stale-outer-lane`, location `stale-graveyard`.

---

## Mission 018 — The Human Element — PROPOSED (built, held back from the game, reachable through Developer Tools)

Giver: Venn. Investigation · Haven's Reach. Reward: 700 credits. In the code as `m018-the-human-element` (`void-runner/faith-missions.js`).

The Natural Order has lost a ship in the same lane. Venn can point you to Haven's Reach, the Order's settlement in the Stale System. Tell them what you found, and hear their side.

**Starts** by speaking with Venn in person.

**When the mission is offered**
- **Venn:** Syn-7 sent word you found one of ours in the outer lane. The Second Harvest. I knew her master.
- **Venn:** You'll want Haven's Reach. It's ours, the only ground the Order works in this system. Take the track north from my loading bay. It's a walk, not a flight.
- **Venn:** Ask for Edda Marsh. Tell her Venn sent you, and tell her what you saw before anyone else does. She should hear it from someone who was there.

**1. Walk the track north from Venn's greenhouse loading bay to Haven's Reach and speak with Edda Marsh, the settlement steward, at the cooperative office.**
- **Edda Marsh:** Venn sent word ahead. Sit, if you like. You're the pilot who found the Second Harvest.
- **Edda Marsh:** Fourteen crew. I signed her out myself. Grain for the Quays and seed for our people in Garro. She was nine days overdue and I was still telling her families she was late.
- **Edda Marsh:** She's the third. The Plain Dealer went quiet two months ago. The Aldersgate a month after. Every time, the harbour sheet at Crosspoint says the cargo arrived.
- **Edda Marsh:** Before you ask what I think of your Communion friends: I think their freighter is lying out there beside ours. Walk around. Talk to people. Then come back and I'll show you the paper.

**2. Speak with Jonah Pell, a grower, by the tractor east of the cooperative office.**
- **Jonah Pell:** My brother Caleb was deck hand on the Second Harvest. First berth he ever had off this ground.
- **Jonah Pell:** Back home in Garro you can walk a day and not leave wheat. You know everybody who grew what's on your table. Here it's four fields and a fence, but it's the same work.
- **Jonah Pell:** People in the Quays think we hate machines. I've got a tractor older than I am and I love it. It does what I tell it and it stops when I turn the key. That's the whole of the argument.
- **Jonah Pell:** Whoever opened that ship didn't want grain. They left it. They left the grain and took fourteen people's air. Write that down.

Evidence given: **Statement — Jonah Pell**

> Statement of Jonah Pell, grower, Haven's Reach. His brother Caleb was a deck hand on the Second Harvest.
> "Whoever opened that ship didn't want grain. They left it. They left the grain and took fourteen people's air."

**3. Visit the produce exchange at the stalls and read the price board (PRODUCE EXCHANGE · BUY AND SELL).**

Evidence saved: **Price board — Haven's Reach** (source: Haven's Reach produce exchange)

> PRODUCE EXCHANGE, HAVEN'S REACH
> The settlement sells what it grows: grain, fresh produce and seed stock are cheap here.
> It pays well for what it cannot make: machine parts, water filters and medical supplies.
> Prices change a little each day.

**4. Visit the meeting house, west of the crossroads, and look inside (MEETING HOUSE · LOOK INSIDE).**

Evidence saved: **Observation — the meeting house** (source: Seen for yourself)

> The meeting house at Haven's Reach is one room: benches in a square, a table, a water jug. A shelf by the door holds the devices of whoever is inside.
> Nobody leads. People sit in silence.
> A card on the door frame reads: "Sit as long as you need. Speak if you must. Nothing in this room is listening."

**5. Speak with Ruth Amadi, keeper of the meeting house, at its door.**
- **Ruth Amadi:** You looked in. Good. Most visitors expect an altar and are disappointed.
- **Ruth Amadi:** We hold that a mind is the one thing a person is given whole. You don't lend it out, and you don't let anything else do your deciding. That room is where we practise being alone with it.
- **Ruth Amadi:** You'll have heard what was done to the Nexus. It was done in our name. I was not asked. Nobody in this settlement was asked.
- **Ruth Amadi:** I think the machine that ran that world was a wrong thing. I also think the people who lived inside it were people, and that what was done to them was a wrong thing too. I can hold both. Some here can't. Some here would call me soft.
- **Ruth Amadi:** If you speak to the ones who came from there, tell them a woman at Haven's Reach lights no candle for it.

**6. Return to Edda Marsh at the cooperative office.**
- **Edda Marsh:** You've seen it, then. That's all we are. Grain, a workshop and a room to be quiet in.
- **Edda Marsh:** Here is the Second Harvest's sailing paper. Look at the haulage line. We didn't charter her out. A forwarding house at Crosspoint Station booked her hold and paid in advance. Greywater Forwarding.
- **Edda Marsh:** Same house on the Plain Dealer. Same on the Aldersgate. And all three carry a delivery stamp from Crosspoint dated after they went quiet.
- **Edda Marsh:** I don't know who Greywater is. I know they paid well and on time, and I know that should have worried me more than it did.
- **Edda Marsh:** Take the paper to your Syn-7. I'd rather the Communion heard this from you than from a rumour.

Evidence given: **Sailing paper — Second Harvest**

> SAILING PAPER · SECOND HARVEST · NATURAL ORDER REGISTRY
> Signed out by: Edda Marsh, steward, Haven's Reach
> Crew: 14
> Cargo: bulk grain for the Quays; seed stock for Garro
> Haulage: hold booked and paid in advance by GREYWATER FORWARDING, Crosspoint Station
> Cargo clearance: already held by the forwarder at signing
> Crosspoint harbour sheet: DELIVERED (dated nine days after her last contact)
> 
> Noted by the steward: the same forwarder booked the Plain Dealer and the Aldersgate. Both are overdue. Both are recorded as delivered.

**7. Bring the Second Harvest's sailing paper to Syn-7 at the High Quay freight terminal.**
- **Syn-7:** Greywater Forwarding. The broker on my short consignments had no name on Ivo's sheet. I suspect it has one now.
- **Syn-7:** Three Order carriers and one of ours, each recorded as delivered. Somebody at Crosspoint is stamping paper for ships that never arrived.
- **Syn-7:** The steward sent this to me openly. I had not expected courtesy from Haven's Reach. I will have to revise something.
- **Syn-7:** Crosspoint Station keeps every manifest that crosses this system. I have added it to your chart. Here is 700, from the steward and from me in equal parts. She insisted.

Opens: location `crosspoint`.

---

## Mission 019 — Neutral Ground — PROPOSED (built, held back from the game, reachable through Developer Tools)

Giver: Syn-7. Investigation · Crosspoint Station. Reward: 900 credits. In the code as `m019-neutral-ground` (`void-runner/faith-missions.js`).

Greywater Forwarding booked the lost ships of both faiths. Crosspoint Station keeps every manifest that crosses the Stale System. Read what its records say, and ask the people who work its exchange.

**Opening message** on the device, header `SYN-7 // HIGH QUAY RECEIVING`:
> Crosspoint Station is on your chart. Read what its records say about Greywater Forwarding, and speak with the people who work the exchange. I will pay 900 for what you find.

**1. Fly to Crosspoint Station: board your ship at the Skyport, select Crosspoint Station on the V1 Map, warp and dock.**

**2. Speak with Dace Morrow, the exchange registrar, in Crosspoint Commons, the hall at the far end of the station.**
- **Dace Morrow:** Records are public. That's the whole point of this station. Both faiths agreed to it because neither trusts the other's paperwork.
- **Dace Morrow:** Greywater Forwarding. Registered here fourteen months ago. One desk on the commercial ring, rent paid a year ahead. I have never seen anyone sit at it.
- **Dace Morrow:** They file a great deal for a house with no staff. Use the records terminal. Pull their delivery stamps and put them beside what you already know. I'm not permitted to tell you what you'll find. I'm permitted to watch you find it.

**3. Investigate the cargo manifests: at STATION RECORDS · MANIFEST TERMINAL open consignment GW-0412 and save it to your V1.**

Evidence saved: **Crosspoint record — GW-0412 (Second Harvest)** (source: Crosspoint Station records)

| Field | Value |
|---|---|
| consignment | GW-0412 |
| cargo | Bulk grain and seed, carrier Second Harvest |
| quantity | 900 |
| unit | tonnes |
| origin | Haven's Reach |
| destination | High Quay |
| operator | Second Harvest |
| broker | Greywater Forwarding |
| authorization | TL-CLEARANCE 7741 |
| customs | Cleared |
| inspection | Not inspected: cleared in advance |
| state | falsified |

**4. Compare the records: open consignment GW-0419 at the same terminal and save it to your V1.**

Evidence saved: **Crosspoint record — GW-0419 (Lattice Wren, hold two)** (source: Crosspoint Station records)

| Field | Value |
|---|---|
| consignment | GW-0419 |
| cargo | Interface-grade stock, Lattice Wren, hold two |
| quantity | 40 |
| unit | cases |
| origin | Cantor |
| destination | High Quay |
| operator | Lattice Wren |
| broker | Greywater Forwarding |
| authorization | TL-CLEARANCE 7741 |
| customs | Cleared |
| inspection | Not inspected: cleared in advance |
| state | falsified |

**5. Speak with Captain Ilse Brandt, an independent freight operator, in Crosspoint Commons.**
- **Captain Ilse Brandt:** Greywater offered me the Aldersgate's run before the Aldersgate took it. Double rate, paid up front, clearance already in hand. I said no.
- **Captain Ilse Brandt:** Nobody pays double up front for grain. And nobody has clearance before the cargo's on the scale. I've flown this system nineteen years. That clearance came from outside it.
- **Captain Ilse Brandt:** The reference on it started TL. That's a Tessaly lane number. Tessaly has no business clearing a hull that never leaves Stale.
- **Captain Ilse Brandt:** I'll put my name to that. I knew the Aldersgate's master. Somebody should put their name to something.

Evidence given: **Statement — Captain Ilse Brandt**

> Statement of Captain Ilse Brandt, independent freight operator, Crosspoint Station.
> "Greywater offered me the Aldersgate's run before the Aldersgate took it. Double rate, paid up front, clearance already in hand. I said no."
> "The reference on it started TL. That's a Tessaly lane number. Tessaly has no business clearing a hull that never leaves Stale."

**6. Speak with Tamsin Rhee, a provisions merchant, in Crosspoint Commons.**
- **Tamsin Rhee:** Greywater? They don't buy from me. They buy from everyone I buy from. Grain, dressings, filters. Whole lots, before they reach the floor.
- **Tamsin Rhee:** Then it sits in bond. Bay fourteen has been sealed for two months. I walk past it every morning and pay a little more for what's left outside it.
- **Tamsin Rhee:** I'm a shopkeeper. I notice prices. Somebody around here is getting rich on empty shelves, and it isn't me.

**7. Return to the High Quay Skyport.**

**8. Bring both Crosspoint records and Captain Brandt's statement to Syn-7 at the High Quay freight terminal.**
- **Syn-7:** The same clearance number on a Natural Order grain carrier and on my freighter's second hold. Whoever Greywater is, it does not care which faith it robs.
- **Syn-7:** And the stamps are dated after both ships were dead. The cargo did not arrive at Crosspoint. Paper arrived at Crosspoint.
- **Syn-7:** A Tessaly lane number. I will not pretend to know what that means. I know only that it should not be on a ship that never left this system.
- **Syn-7:** I am sending a copy of this to Edda Marsh. She showed me hers. Here is your 900.

---

## Mission 020 — Manufactured Scarcity — PROPOSED (built, held back from the game, reachable through Developer Tools)

Giver: Syn-7. Investigation · The Stale markets. Reward: 1,000 credits. In the code as `m020-manufactured-scarcity` (`void-runner/faith-missions.js`).

Grain has leapt in price at High Quay and medicine at Haven's Reach, while a sealed bay at Crosspoint is full of both. Find out who made the shortage, and who is being paid for it.

**Opening message** on the device, header `SYN-7 // HIGH QUAY RECEIVING`:
> Grain at the Skyport desk has risen by more than half in a week. Wynn Adaro at High Quay Administration feeds the arrivals from the Nexus on a fixed budget. Speak with the registrar, then find out where the grain has gone. 1,000 credits.

**1. Speak with Wynn Adaro, the resettlement registrar, at High Quay Administration.**
- **Wynn Adaro:** I register arrivals from the Nexus and I feed them until they have work. The ration budget was set in the spring. Grain has gone up by more than half since.
- **Wynn Adaro:** So the ration is smaller. I had a man yesterday ask me whether the bread had shrunk or his hands had grown. He was being kind about it.
- **Wynn Adaro:** The Skyport desk says there's a shortage. Rhett Garland sells Order grain two doors from here and he says he can't get any. Somebody should ask how both can be true.

**2. Check the price of grain: at the High Quay Skyport use CARGO DESK · DECLARE, BUY AND SELL and read the board.**

Evidence saved: **Price board — High Quay Skyport** (source: High Quay Skyport cargo desk)

> HIGH QUAY SKYPORT · CARGO DESK
> Grain is marked SHORT and is selling for well over its usual price.
> The desk says supply from Garro has failed three times running.

**3. Speak with Rhett Garland, the Natural Order grain broker, at High Quay Administration.**
- **Rhett Garland:** I've sold Garro grain on this street for six years. Communion buyers, mostly. They pay, I deliver, nobody discusses theology.
- **Rhett Garland:** Three carriers gone, and what does land is bought before it's unloaded. Forward contracts. I was offered one myself. Sign over next season at today's price and they'd guarantee supply.
- **Rhett Garland:** Look at the name on it. Stale Provident Supply. Now look at the address. Same desk on Crosspoint as Greywater.
- **Rhett Garland:** They take the ships, then they sell us protection from the shortage. I've seen cleaner work from weevils.

Evidence given: **Forward contract offered to Rhett Garland**

> STALE PROVIDENT SUPPLY · FORWARD SUPPLY CONTRACT (unsigned copy)
> The seller assigns next season's grain at today's price. In return the buyer "guarantees continuity of supply during the present disruption".
> Registered address: commercial ring, Crosspoint Station. The same desk as Greywater Forwarding.

**4. Go to Haven's Reach and speak with Jonah Pell.**
- **Jonah Pell:** We lost a week of antibiotics when the Aldersgate went. The exchange has dressings at half again what they were. Edda's rationing them like seed.
- **Jonah Pell:** There's a girl two doors from me with a cut that went bad. In Garro that's an afternoon at the clinic. Here it's her mother counting what's left in the tin.
- **Jonah Pell:** We were offered a contract too. Priority medical supply. Same people, Edda says. She wouldn't sign. I'm not sure she was right, and I'm not sure she was wrong.

**5. Check the price of medical supplies: read the board at the Haven's Reach produce exchange.**

Evidence saved: **Price board — Haven's Reach** (source: Haven's Reach produce exchange)

> PRODUCE EXCHANGE, HAVEN'S REACH
> Medical supplies are marked SHORT and are selling for well over their usual price.
> The settlement lost a week of antibiotics with the Aldersgate.

**6. Fly to Crosspoint Station and dock.**

**7. Find the diverted cargo: at STATION RECORDS · MANIFEST TERMINAL open consignment XP-BOND-14 and save it to your V1.**

Evidence saved: **Crosspoint record — bond on bay 14** (source: Crosspoint Station records)

| Field | Value |
|---|---|
| consignment | XP-BOND-14 |
| cargo | Grain, medical supplies, water filters |
| quantity | 2600 |
| unit | tonnes |
| origin | Various sellers |
| destination | Held in bond, bay 14 |
| operator | Stale Provident Supply |
| broker | Greywater Forwarding |
| customs | Held |
| inspection | Sealed: title in dispute |
| state | incomplete |

**8. Ask Dace Morrow, the exchange registrar, who benefits from the bond on bay 14.**
- **Dace Morrow:** Bay fourteen. Yes. Enough grain to feed both Quays until harvest, and enough dressings to stock every clinic in the system.
- **Dace Morrow:** Stale Provident Supply bonded it. Greywater Forwarding disputes the title. While a dispute is open, the station can't release the goods. They renew it every month, both of them, from the same desk.
- **Dace Morrow:** I can't lift a bond. I can tell you who draws the storage rebate while it stands. It's paid to a clearing account off-station. In Tessaly.
- **Dace Morrow:** I've filed that observation four times. You're the first person who has asked to read it.

Evidence given: **Registrar's observation — the storage rebate**

> CROSSPOINT STATION · REGISTRAR'S OBSERVATION (filed four times, never read)
> While title to bay 14 is in dispute, the station cannot release the goods.
> Stale Provident Supply and Greywater Forwarding renew the dispute every month. Both filings come from the same desk.
> The storage rebate on the bonded goods is paid monthly to a clearing account off-station, in Tessaly.

**9. Return to the High Quay Skyport.**

**10. Bring the contract, the bond record and the registrar's observation to Syn-7 at the High Quay freight terminal.**
- **Syn-7:** So the shortage is in a warehouse. Sealed, insured and argued over by one desk wearing two names.
- **Syn-7:** They take the ships. They buy what survives. They lock it away and sell both our peoples a contract to get it back. I have read scripture less carefully constructed.
- **Syn-7:** Wynn Adaro cannot wait for a tribunal. Neither can the settlement's clinic. But a bond is paper, and paper can be answered with paper. I will file against it. So, I am told, will Edda Marsh.
- **Syn-7:** The money leaves this system for Tessaly. That is beyond my reach. You know people there. Here is your 1,000.

Opens: flag `scarcity`.

---

## Mission 021 — Unholy Profits — PROPOSED (built, held back from the game, reachable through Developer Tools)

Giver: Syn-7. Investigation · NeoChinatown. Reward: 1,200 credits. In the code as `m021-unholy-profits` (`void-runner/faith-missions.js`).

The money leaves Stale for a clearing account in Tessaly, and the clearances on the dead ships are Tessaly lane numbers. Take what you have to the people you trust there.

**Opening message** on the device, header `SYN-7 // HIGH QUAY RECEIVING`:
> The clearing account is in Tessaly, and so is whoever issued those clearances. You have friends there who read ledgers for a living. Take them what we have. I will pay 1,200 for whatever comes back.

**1. Fly to NeoChinatown in the Tessaly System and bring the Crosspoint records to Fish in her office at Milked, Far South.**
- **Fish:** Greywater Forwarding. Stale Provident Supply. Two names, one desk. Cute. Give me the clearing account.
- **Fish:** It lands in a clearing house in the Corporate District. From there it splits. A third goes to a holding company that exists on paper only. I have seen that paper before.
- **Fish:** One signatory on that holding company also signs for a parts supplier to Veyra Dynamics. Before you get excited: that proves they share an accountant. It does not prove anything else. I sell facts, not feelings.
- **Fish:** The clearance numbers are the part that should worry you. TL-7741 is real. It was issued. Somebody with access to the lane registry is selling genuine numbers. I can't see who. That door doesn't open for me.
- **Fish:** Take it to Admin. He'll tell you to be careful. For once he'll be right.

Evidence given: **Fish's trace — the clearing account**

> TRACE OF THE STORAGE REBATE AND GREYWATER'S FEES (Fish, Milked)
> 1. The money lands in a clearing house in the Corporate District, NeoChinatown.
> 2. From there it splits. One third goes to a holding company that exists on paper only.
> 3. One signatory of that holding company also signs for a parts supplier to Veyra Dynamics. Fish: "That proves they share an accountant. It does not prove anything else."
> 4. Clearance TL-7741 is genuine. It was issued. Someone with access to the lane registry is selling real numbers. Who, the trace cannot say.

**2. Take Fish's trace to Admin at the store counter in The Darknet District.**
- **Admin:** Fish sent it over. I've read it twice.
- **Admin:** The Function controls the shipping lanes. That's not a secret, it's the business model. So a lane clearance is theirs to issue, and somebody inside that machine is selling its stamps to a mailbox in Stale.
- **Admin:** One clerk or a whole floor, I can't tell you. And I'd be careful about the difference. Accuse a clerk and you've got a scandal. Accuse The Function and you've got a stop order with your name on it.
- **Admin:** You remember Halden Reyes. I told you he had ties to an arms dealer who works closely with The Function. What was in that freighter's second hold?
- **You:** Resonance cores. Hardware that carries a mind.
- **Admin:** Hardware that thinks for itself. I can name a man who'd pay for that and never ask where it came from. I can't prove he's the buyer. Don't write it down as if I can.
- **Admin:** Here's what you actually have: a fake broker, a real clearance and money landing in the Corporate District. That's enough to get you hurt and not enough to convict anyone. Keep it close.

**3. Receive Iris's call on the V1.**
- **Iris (in-game V1 assistant):** I have reviewed the clearance numbers you carried in.
- **Iris (in-game V1 assistant):** They are valid. They were issued through the correct system, by an authorized terminal, during working hours. That is the problem.
- **Iris (in-game V1 assistant):** Whoever is doing this has not broken into anything. They were let in. I recommend you assume they can also see where you fly.

**4. Return to the Stale System and dock at the High Quay Skyport.**

**5. Tell Syn-7 what Fish and Admin found.**
- **Syn-7:** A real clearance, sold from inside Tessaly. And a buyer nobody can name.
- **Syn-7:** Then The Function did not do this. Someone who works within it did, which is a different sentence, and I intend to keep the two apart until I am shown otherwise.
- **Syn-7:** I had hoped you would return with a face. You have returned with a door that does not open. It is still more than I had. Here is your 1,200.
- **Syn-7:** Your android's warning troubles me most. If they can see where ships fly, I would like to know how.

---

## Mission 022 — Eyes in the Void — PROPOSED (built, held back from the game, reachable through Developer Tools)

Giver: Admin. Investigation · Relay 09. Reward: 1,300 credits. In the code as `m022-eyes-in-the-void` (`void-runner/faith-missions.js`).

Somebody knew where four freighters would be. Admin thinks the answer is hanging off the relay on the Stale lane. Go quietly, and find out what is listening.

**Opening message** on the device, header `ADMIN`:
> Been thinking about how they find the ships. Nobody tails a freighter across a system. Call me when you're back in Stale. And don't use the ship's radio to do it.

**1. Receive Admin's call on the V1.**
- **Admin:** You know how I feel about WarFlying. Every pilot with a scanner, logging every signal they pass, for points.
- **Admin:** They're sightings, not a live tracking beacon. But give someone enough sightings and they can start making educated guesses.
- **Admin:** A freighter's route stays secret for about as long as it takes forty hobbyists to fly past it. Somebody is collecting what they log, and collecting needs a place. In Stale, every signal in the lane goes through Relay 09.
- **Admin:** I've put it on your chart. Kill your radar before you get close. GO DARK. If something out there is listening, I'd rather it didn't hear you coming.

**2. Travel to Relay 09: board your ship, select Relay 09 on the V1 Map, align and hold the warp control.**

**3. Examine the relay. Press GO DARK, then V to listen. Close to within 250 metres of the relay and listen again to identify it. (An active sweep works too, but the relay will hear it.)**

Evidence saved: **Survey — Relay 09** (source: Your ship's scanner)

> RELAY 09 · Stale traffic repeater · registered to Skyport control
> A second antenna array is bolted to the mast. It is not on the registry drawing.

**4. Something else is out here. Stay dark and listen close to the relay: a quiet contact answers only to a ship that is itself running dark. Close on it and listen again.**

Evidence saved: **Identification — unregistered receiver** (source: Your ship's scanner, passive)

> A receiver the size of a cargo pod, painted to match the dark, holding station off Relay 09.
> It answers no hail and shows on no active sweep. It can only be heard by a ship that is itself running dark.
> It hears every transponder that passes the relay and sends the list on a narrow beam, out of the system.

**5. Examine the communications records: bring your ship to within 45 metres of Relay 09, slow down and hold V to copy its traffic log. Copy it dark, or the relay records your transponder.**

Evidence saved: **Traffic log — Relay 09 (copy)** (source: Copied from Relay 09)

> RELAY 09 · TRAFFIC LOG (copied)
> Every hull that passes is logged: registry, heading, time. That is the relay's job.
> A second process copies each entry to the unregistered array as it is written.
> It was installed fourteen months ago, during a maintenance visit the Skyport has no record of ordering.

**6. Recover the evidence: bring your ship to within 45 metres of the unregistered receiver, slow down and hold V to pull its memory core.**

Evidence saved: **Memory core — the unregistered receiver** (source: Pulled from the unregistered receiver)

> MEMORY CORE · UNREGISTERED RECEIVER
> Two feeds are merged here.
> 1. Relay 09's own traffic log, copied as it is written.
> 2. WarFlying sighting reports for the Stale lanes, bought in bulk from a leaderboard reseller. Thousands of sightings a week, each one harmless.
> Merged, they give a position and heading for every freighter in the system, good to within the hour.
> 
> Tagged for forwarding, last ninety days:
> PLAIN DEALER · ALDERSGATE · SECOND HARVEST · LATTICE WREN
> 
> The merged feed leaves on a narrow beam. Bearing: out of the system, toward Cantor.

**7. Send the traffic log and the memory core to Admin (V1 Mission Log: REPORT TO ADMIN).**
- **Admin:** There it is. Nobody hacked WarFlying. They bought it. Every one of those sightings was handed over by a pilot who thought it was a game.
- **Admin:** A single sighting means nothing. Merge a few thousand with a relay log and you can meet a freighter anywhere on its route with your transponder off.
- **Admin:** Information is a currency. WarFlying participants just haven't figured out who's getting rich. Now you've got a list of four ships that says what it bought.
- **Admin:** Leave the receiver where it is. Pull it and they'll know. Take the memory to your Communion friend and your farmers. And buy a Scrambler, would you.

**8. Wait for Iris's note about your visit to the relay.**

Evidence saved: **Note from Iris — Relay 09** (source: Iris)

> Iris checked whether Relay 09 recorded your visit. Her finding is on your V1.

**What is said depends on what the player did earlier:**

*If r09Seen is "true":*
- **Iris (in-game V1 assistant):** Relay 09 recorded your transponder at the moment its log was copied.
- **Iris (in-game V1 assistant):** Whoever reads that feed now knows your ship was there. I have noted it. I recommend you do the same.

*Otherwise:*
- **Iris (in-game V1 assistant):** I have checked the feed you recovered. Relay 09 has no record of your visit.
- **Iris (in-game V1 assistant):** Running dark was the correct decision.


**9. Return to the High Quay Skyport.**

**10. Bring the memory core to Syn-7 at the High Quay freight terminal.**
- **Syn-7:** Four ships on a list, two of each faith, and a beam pointing out of the system toward Cantor. Toward my home.
- **Syn-7:** I had prepared myself to learn that the Order was hunting our freighters. I had not prepared myself to learn that our own pilots were selling the hunters a map, one sighting at a time, for a place on a leaderboard.
- **Syn-7:** Edda Marsh must see this. Her dead are on the same list as mine. Here is your 1,300.

Opens: location `stale-relay-09`.

---

## Mission 023 — No Innocent Cargo — PROPOSED (built, held back from the game, reachable through Developer Tools)

Giver: Oren Slate. Decision · High Quay. Reward: 1,000 credits. In the code as `m023-no-innocent-cargo` (`void-runner/faith-missions.js`).

A High Quay freight broker has been handed a Greywater consignment for Haven's Reach, and it is lighter than its manifest says. He has held it in your name. Look inside before anyone carries it anywhere.

**Starts** by speaking with Oren Slate in person.

**When the mission is offered**
- **Oren Slate:** You're the pilot who's been asking about Greywater. Don't look surprised. I broker freight. Knowing who asks about what is most of the job.
- **Oren Slate:** A Greywater consignment came across my desk this morning. Agricultural spares, one sealed case, for Haven's Reach. They want an independent pilot, and they're paying 700 for a load you could carry under one arm.
- **Oren Slate:** I should take the fee and not think about it. Instead I've put the manifest on the Skyport terminal and had the case held at the cargo desk in your name. It's lighter than spares. Go and look before you carry it anywhere.

**1. Read the manifest: at the High Quay Skyport cargo desk open consignment HQ-2307 on the MANIFEST TERMINAL and save it to your V1.**

Evidence saved: **Customs record — HQ-2307** (source: High Quay Skyport cargo desk)

| Field | Value |
|---|---|
| consignment | HQ-2307 |
| cargo | Agricultural spares |
| quantity | 1 |
| unit | case |
| expectedKg | 74 |
| scannedKg | 21 |
| origin | Crosspoint |
| destination | Haven's Reach, store 6 |
| operator | Independent pilot |
| broker | Greywater Forwarding |
| authorization | TL-CLEARANCE 7741 |
| customs | Cleared |
| inspection | Not inspected: cleared in advance |
| state | falsified |

**2. Inspect the shipment: open the held case beside the cargo desk (CASE HQ-2307 · OPEN IT).**

Evidence saved: **Contents of case HQ-2307** (source: Seen for yourself)

> The case is foam-lined. Inside are three resonance cores, each with a Communion sanctuary seal. Their serials match three of the cases missing from consignment HQ-2291.
> 
> Under the foam is a printed slip:
> STORE 6, HAVEN'S REACH. HOLD FOR COLLECTION.
> 
> A second slip is addressed to the Communion Sanctuary, High Quay, and dated four days from now:
> "Your stolen cores are in store 6 at Haven's Reach. Ask the Order how they got there."

**3. Decide what to do with the case: press the yellow DECISION button on screen and choose.**

Evidence saved: **Your decision — case HQ-2307** (source: Your own record)

> What you did with the three stolen resonance cores is recorded on your V1. Whatever you chose, the customs record and what you saw inside the case stay with you as evidence.

**Decision: CASE HQ-2307 · THREE STOLEN RESONANCE CORES**

Three stolen resonance cores, addressed to a store at Haven's Reach, with a note ready to tell the Communion where to find them. The customs record and what you saw are already saved as evidence, whatever you choose.

*Option — Return the cores to Syn-7* (standing: communion +5)
- **Syn-7:** Three of the twelve. With sanctuary seals intact. Halcyon-12 can fit three of the eleven who are waiting. I will let the clinic choose which three. I am glad it is not my decision.
- **Syn-7:** You could have been paid to carry these somewhere else. I am aware of it.

*Option — Take the case to Edda Marsh and show her what was meant for her settlement* (standing: natural-order +5)
- **Edda Marsh:** So that's what store six was for. Four days from now there'd have been a Communion crowd at my gate, and they'd have been right about what was in the shed.
- **Edda Marsh:** They're not ours and I'll not keep them a night. They go to the High Quay sanctuary under the settlement's own seal, with a letter saying how they came here. Let your Lumen-4 sign for them in daylight.

*Option — Report the shipment to Skyport customs*
- *(on screen)* Customs impounds the case as evidence in an open inquiry. The cores are out of Greywater's reach. They are also in a locker, and the clinic's patients are still waiting.

*Option — Complete the delivery to store 6 and collect Greywater's 700* (+700 credits)
- *(on screen)* You leave the case in store 6 at Haven's Reach. The fee clears within the hour. Whatever was planned for four days from now is still planned.


**4. Tell Oren Slate what you did, at his usual place in High Quay.**
- **Oren Slate:** Whatever you did with it, you did it knowing what it was. That's more than Greywater wanted from you.
- **Oren Slate:** They asked for an independent pilot. Someone with no faith and no employer, who could be blamed by both. I'd think about why your name came up.
- **Oren Slate:** Your fee from me is 1,000. I'd rather pay for the truth than be paid for the other thing.

---

## Mission 024 — Divided Loyalties — PROPOSED (built, held back from the game, reachable through Developer Tools)

Giver: Syn-7. Decision · The Stale System. Reward: 800 credits. In the code as `m024-divided-loyalties` (`void-runner/faith-missions.js`).

You hold the only complete account: the recorder, the Crosspoint records, the trace from Tessaly and the receiver's memory. Both faiths have asked for it. Decide who receives it.

**Opening message** on the device, header `SYN-7 // HIGH QUAY RECEIVING`:
> Edda Marsh and I have each asked you for the whole file. Nobody else holds all of it. Come and tell me what you intend. I will not instruct you.

**1. Speak with Syn-7 at the High Quay freight terminal.**
- **Syn-7:** You hold the only complete account of this. I hold pieces. So does Edda Marsh. So, I gather, do your friends in Tessaly.
- **Syn-7:** I will tell you plainly what I would do with it. I would take it to the council in Cantor, and there are members of that council who would use it to demand escorts, inspections and an end to trade with the Order. They would not be lying. They would be choosing which true things to say.
- **Syn-7:** I do not instruct you. It was your ship that went to the lane. Speak with the steward before you decide. I would, in your place.

**2. Speak with Edda Marsh at Haven's Reach.**
- **Edda Marsh:** He told you what his council would do with it. I'll give you the same honesty. There are people in Garro who'd read that file and see one thing: a beam pointing at Cantor.
- **Edda Marsh:** They wouldn't mention the Wren. They wouldn't mention that our own shippers took Greywater's money. They'd say the Communion is hunting grain ships, and they'd be believed.
- **Edda Marsh:** I want it, because fourteen families are owed an answer. I'm also telling you what happens to it once it leaves my hands. You'll not get that from a broker.

**3. Decide who receives the evidence: press the yellow DECISION button on screen and choose.**

Evidence saved: **Your decision — who received the evidence** (source: Your own record)

> Who you gave the complete file to is recorded on your V1.

**Decision: WHO RECEIVES THE EVIDENCE?**

The flight recorder, the Crosspoint records, the trace from Tessaly and the receiver's memory. You keep your own copy whatever you choose.

*Option — Give the complete file to Syn-7 and Edda Marsh together* (standing: communion +5, natural-order +5)
- **Syn-7:** The same pages, to both of us, at the same table. Neither council will be able to claim it saw something the other did not.
- **Edda Marsh:** It won't make them trust each other. It might make them distrust the same people for once. I'll take that.

*Option — Give the complete file to Syn-7, for the Communion* (standing: communion +10)
- **Syn-7:** Then it goes to Cantor under my name. I will argue for the whole of it to be read, not the convenient half. I do not promise to win that argument.

*Option — Give the complete file to Edda Marsh, for the Natural Order* (standing: natural-order +10)
- **Edda Marsh:** Then I'll carry it to Garro myself. All of it, the parts that shame us included. If they only want the half that blames Cantor, they'll have to take it out of my hands.

*Option — Sell the file to Fish and let her decide who can afford the truth* (+600 credits)
- **Fish:** I'll hold it. I'll sell pieces to people who can do something with them, and I'll tell you who bought. Both of your friends will hear about it eventually. From someone else, and later.

*Option — Give it to Admin for safekeeping, and tell neither faith yet* (standing: admin +5)
- **Admin:** I'll lock it up. Nobody gets blamed for anything this week, which is the upside. Fourteen families and a clinic full of patients keep waiting, which is the cost. Your call. You made it.


**4. Return to Syn-7 at the High Quay freight terminal.**
- **Syn-7:** It is done, then. I will not tell you whether I would have chosen as you did. I was not the one who had to.
- **Syn-7:** Whatever follows, you were asked to find the truth and you found it. Here is your 800.

---

## Mission 025 — Beyond Neutrality — PROPOSED (built, held back from the game, reachable through Developer Tools)

Giver: Syn-7. Chapter end · The Stale System. Reward: 1,500 credits. In the code as `m025-beyond-neutrality` (`void-runner/faith-missions.js`).

Crosspoint has ruled on the bond. Some of this is finished and most of it is not. Syn-7 has one more thing from the receiver's memory, held back until now.

**Opening message** on the device, header `SYN-7 // HIGH QUAY RECEIVING`:
> Crosspoint has ruled on the bond. Come to the freight terminal. There is also something in the receiver's memory that I did not tell you.

**1. Speak with Syn-7 at the High Quay freight terminal.**
- **Syn-7:** Crosspoint has suspended Greywater Forwarding and Stale Provident Supply. With no party left to dispute it, the bond on bay fourteen lapsed this morning. The grain is moving. So are the dressings.
- **Syn-7:** Nobody came to the desk to object. Nobody was ever at the desk. The clearance seller in Tessaly has not been found. Neither has the ship without a transponder. I want you to understand how little we have actually ended.
- **Syn-7:** Prices will come down. That is what you have done, in the plainest terms. Wynn Adaro asked me to say that the bread is the right size again.

**2. Hear what became of the evidence you handed over.**

Evidence saved: **What became of the evidence** (source: Syn-7)

> What followed from your decision about the evidence is recorded on your V1, as Syn-7 told it.

**What is said depends on what the player did earlier:**

*If fp24 is "communion":*
- **Syn-7:** The council in Cantor has read the file. It voted for escorts and against an embargo, by a margin I would describe as narrow.
- **Syn-7:** Edda Marsh has written to me to say that Garro heard of it from our announcement. She was not pleased. She wrote anyway.

*If fp24 is "order":*
- **Syn-7:** Edda Marsh took the file to Garro, as she said she would. The Order has published all of it, including the pages that embarrass its own shippers.
- **Syn-7:** I learned what was in my own evidence from a Natural Order broadsheet. I find I respect that more than I enjoy it.

*If fp24 is "both":*
- **Syn-7:** Both councils have the same pages. Each has accused the other of nothing, publicly, for eleven days.
- **Syn-7:** I am told this is the longest such interval since the pulse.

*If fp24 is "fish":*
- **Syn-7:** Pieces of your file have begun to surface. A page in Cantor. Two in Garro. Each buyer has the part that suits them.
- **Syn-7:** Your broker friend has been even-handed, in the sense that she has overcharged everyone.

*If fp24 is "admin":*
- **Syn-7:** Nothing has been published. Neither council knows what you know. I confess the quiet has been useful.
- **Syn-7:** I also sat with a clinic patient yesterday who asked me why nobody is being blamed, and I had nothing to give her.

*Otherwise:*
- **Syn-7:** Nothing has been published. Neither council knows what you know.


**3. Speak with Edda Marsh at Haven's Reach.**
- **Edda Marsh:** Bay fourteen's open. We had antibiotics on the exchange this morning at something like a sane price. The girl two doors from Jonah will keep her hand.
- **Edda Marsh:** I've written to a man in Garro. Marcus Vale, at Holdfast. He runs supply there and he's no fool about paperwork. If you ever carry freight that way, give him my name. He'll deal straight with you.
- **Edda Marsh:** And tell your Syn-7 the seed arrived. That will be understood. It means I'm in debt to a Communion warehouse, and I don't care for it, and I'll pay it.

**4. Return to Syn-7 at the High Quay freight terminal.**
- **Syn-7:** For my part: Dr. Elara Voss, at the Vigil in Cantor. She coordinates research logistics, and she will want to hear from the pilot who found the Wren. I have told her to expect you, some day.
- **Syn-7:** Now the thing I held back. The receiver's beam points toward Cantor. I had the bearing refined. It does not end at the Vigil, or at any station. It ends on the surface of the Nexus.
- **Syn-7:** In a district that has drawn no power since the pulse. I have the survey. There is nothing there to receive a signal. And yet for fourteen months, something there has been receiving this one.
- **Syn-7:** I will not tell you what I hope it is. I will tell you only that I do not know, and that I have stopped sleeping well.
- **Syn-7:** The surface is closed to outside pilots, and I cannot change that today. When it opens, I would ask you to go and look, on behalf of both of us. Here is your 1,500. You have earned a great deal more than I am able to pay.

Opens: flag `scarcityEased`, location `holdfast`, location `vigil`.

---
