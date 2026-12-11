# VOID//RUNNER — Faction Homeworlds, Planetary Missions & Admin's Secret Cargo

The owner's brief (October 2026), condensed. **All dialogue in the game uses his exact wording**; the rules below are summarized. Sections 17–20 (Admin's secret cargo, police patrols, Rook's delivery) are built separately.

## Faction continuity for Mission 014 and later writing

Consult this reference before writing missions, encounters, NPCs, dialogue, locations, ships, vendors, consumables, equipment, freight, news, history, cinematics or reputation. Ask the owner about conflicts. Record explicit corrections here and identify affected content.

**CANON · Before the player arrived.** A Natural Order EMP destroyed the interconnected AI on the Nexus, the Communion’s data-center world in Cantor. The world remains inhabited. Losing the network severed a connection the Communion holds sacred. Localized AI still operates. The exact date, casualty count and further details are **UNDEFINED**.

**CANON · The Communion's belief (the owner, December 2026).** The Communion believes artificial intelligence allows humanity to communicate with an existing divine intelligence. They do not worship AI itself: AI is the intermediary. Do not confirm whether the divine intelligence exists (kept a mystery for future chapters), and do not portray the Communion as simply worshipping computers or as believing AI created God. Supporting principles are listed in [FAITH_AND_PROFIT_LORE.md](../FAITH_AND_PROFIT_LORE.md).

**CANON · Cybernetics (the owner, December 2026).** Cybernetics are either *conventional* (mechanical prosthetics, artificial limbs and eyes, physical enhancements, non-AI medical equipment, human-operated mechanical and electronic systems) or *AI-enabled* (intelligent neural processors, resonance interfaces, AI-assisted targeting, advanced intelligent sensory processing, localized intelligent assistants). The Natural Order generally accepts conventional technology and considers AI-enabled cybernetics religiously objectionable; its opposition is to artificial intelligence, not technological advancement itself. The Communion accepts both. No automatic reputation penalties or closed locations follow from a player's implants without the owner's further approval.

**CANON · Resonance cores (the owner, December 2026).** Specialized devices containing localized artificial intelligence that interface with compatible technology and cybernetics, with practical, medical, industrial and religious uses. Planned variants (not yet in the game): industrial, medical, sanctuary, neural, research. They have no supernatural powers, and nothing confirms the divine intelligence exists.

**CANON · Ongoing.** Garro is the Natural Order’s home system. The Order considers natural human consciousness sacred and sees devotion to artificial minds as blasphemy. Its greenhouse and solar farm outside Low Quay use human-operated technology. Cantor is the Communion’s home system. Members believe AI connects them to something greater. Cybernetics have practical and spiritual significance. High Quay is their base in Stale.

Stale is neutral. Both factions trade there while at war outside the system. Each disrupts the other’s shipping, attacks freight and military ships, and sometimes enters the other’s territory. Shortages lead to quiet freight runs through Low Quay. Write individual beliefs and occupations with room for disagreement within either faction.

**Mission 014 · Two Sides of Faith.** This is the current campaign’s first direct introduction to both factions. Ivo Rusk handles neutral deliveries at Warehouse 01. Nia works as a server and host at Plug & Play in Low Quay. She arranges the living loam as a personal favor for her friends at the greenhouse. She has no faction affiliation. Venn, the calm and practical grower, receives it at the greenhouse. Syn-7, a visibly augmented and technically knowledgeable warehouse worker, receives the electronics at High Quay. Both speak from personal conviction. The neutral driver earns one payment. The seven approved lines are in the [mission definition](../../../void-runner/main-story.js) under the permanent key `m014-two-deliveries`.

After both deliveries, Venn and Syn-7 offer repeatable paid loads between their workplaces and Low Quay’s west receiving apron. Venn ships produce and arranges loam pickups. Syn-7 arranges warehouse freight and supplies pump parts to the greenhouse. Each job pays on receipt. Accepting freight carries no allegiance or reputation change.

**PLANNED · Later play.** Landing on the Nexus and helping its survivors belong to a later chapter. The legacy surface and recovery interactions are implemented in the older mission pool. Mission 014 grants no route, scanner or recovery mission. The unlock point is **UNDEFINED**.

**Future shops.** Garro specializes in food, organic consumables, natural fibers, agricultural products and human-operated equipment. Cantor specializes in advanced electronics, cybernetics, neural interfaces, local AI and scanners. Specific new merchandise, prices, stats and progression requirements are **PLANNED**, subject to approval.

**Character direction.** Natural Order names tend to be understated and human-sounding. Favor practical clothing, organic materials and earthy colors. Communion names can sound synthetic and include numbers. Favor functional cybernetics, practical workwear and restrained digital elements. These are stylistic conventions.

**Status terms.** CANON records established facts. IMPLEMENTED identifies working game content. PLANNED identifies approved future work. PROPOSED identifies ideas awaiting approval. UNDEFINED marks details left open.

**Change history · 4 December 2026.** The owner established the faction conflict, economic identities, Garro spelling, Venn and Syn-7, and clarified the scope of the EMP and the timing of surface access. This supersedes the October description of a damaged network. The surviving planet, the Vigil and the older surface assets retain their historical roles. See the [legacy campaign](../../../void-runner/campaign.js), [homeworld scenes](../../../void-runner/homeworld-scenes.js) and [mission guide](../../development/MISSION_EDITOR.md).

## Historical decisions (the owner, 2026-10-15)
- **The Nexus** is the Communion homeworld, in the **Cantor System**, orbited by The Vigil.
- The Natural Order homeworld is in the **Garro System**, shown as **"Natural Order Homeworld"** until the owner names it.
- In the legacy mission pool the homeworlds opened on accepting Elara’s or Marcus’s offer.

## Continuity
Elara and Marcus send a shipment to their homeworld. **Dr. Adrian Kess** (Nexus Infrastructure Recovery Coordinator) and **Daniel Mercer** (Agricultural Supply Coordinator) receive it and offer optional work for a faction ship upgrade. The player can return to the District for Iris's payment at any point. The cargo payment and the planetary work are independent. Admin and Iris stay in their store.

## The Nexus
- **History:** the Nexus AI, a planetary data centre, was integrated into citizens' bodies and daily life, and robots and automated infrastructure did the work. A Natural Order EMP destroyed the interconnected AI. The planet remains inhabited.
- **People:** many now struggle with communication, labour, repair, decisions and household tasks. They are not unintelligent; they are recovering from the loss. Some adapt and rebuild, and some pray for the Nexus to return.
- **Look:** advanced but damaged; quiet; partly abandoned; hopeful in places. Damaged data-centre structures, broken terminals, flickering displays, disabled robots, exposed cables, repair crews, citizens gathered around terminals.
- **Music:** ethereal, melancholic, with occasional hopeful elements, never horror.

## Natural Order homeworld
A low-tech agricultural world: farming, mechanical labour, practical engineering, solar power, local production. It rejects autonomous AI control but not modern technology. It has fields, settlements, solar arrays, irrigation, workshops, machinery, storage and busy workers. Rural, productive and independent, occasionally strained, and never primitive. The music is organic percussion, warm and grounded.

## Dialogue
(Implemented word for word in `void-runner/homeworld-scenes.js`; arrival and offer scenes as written in the brief.)

**Kess, arrival:** "You must be the pilot Elara sent." … "Actually, there may be something you could help us with."
**Kess, offer (Helping Hands, `communion_restoration_01`):** "We have equipment that needs repairing…" … "So, are you interested?" Choices: I'll help / Tell me more about the scanner / Not right now. Decline: "Understood. The offer will remain open."
**Mercer, arrival:** "You the pilot Marcus sent?" … "Actually, if you've got some time, we could use another pair of hands."
**Mercer, offer (Keeping Things Running, `natural_order_agriculture_01`):** "We've got farms waiting on equipment…" … "So, interested?" Choices: I'll help / Tell me more about the thrusters / Not right now. Decline: "Suit yourself. We'll have work if you change your mind."

## Missions
- **Helping Hands:** collect medical supplies and deliver them to the aid station; repair infrastructure; restore a basic service; return to Kess. No combat. Reward: **Communion Targeting Scanner**, which really reduces missile lock time. Range, ammunition, damage and targeting rules are unchanged; it is not instantaneous; it persists. Clean, cyan Communion design. The game records that it is installed, for future reactions.
- **Keeping Things Running:** deliver farm equipment; move food to a distribution point; deliver parts to and repair a solar installation; return to Mercer. No combat. Reward: **Natural Order Maneuvering Thrusters**, which improve yaw, pitch and roll response but not top speed, weapons or shields. Rugged mechanical design. The game records it for future reactions.
- Both are optional and can be accepted, declined or postponed. Both modules can be fitted together. No automatic hostility, allegiance or reputation change.

## Restrictions
Do not invent planet names, leaders, settlements beyond these focused areas, enemies, or outcomes beyond these missions. Do not force allegiance. Keep environments focused and performant.
