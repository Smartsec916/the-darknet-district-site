# Economy and progression matrix · first pass

Regenerate with `node tools/economy/report.cjs`. This is a scenario model, not measured time or a live save. No runtime pricing changes. Source files are main-story.js, campaign.js, progression.js, ships.js, quay-freight-jobs.js and Rook’s two separate job paths. Public items catalog v1 and public balance were sampled on 14 December. The published live-content response v9 contained characters and interactions. Reconcile Mission Editor overrides, additional sinks and availability against account play before revising prices.

## Mission cash flow

Start with 100 CR in the District. Credit each shipped completion and credit unlock once. M011 pays during the meeting. Count neither reputation nor the ship grant as cash. Figures are conditional on finishing each mission. Profiles deduct the optional vendor baskets in tools/economy/profiles.json at each checkpoint. No assumed random earnings, mandatory fees, transfers or loot. Other income and costs remain unmeasured.

| Mission | Title | Current | Proposed | Frugal | Average | Frequent | Completionist |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Awakening | 0 | 0 | 100 | 85 | 45 | 60 |
| 2 | Eyes on the Street | 100 | 100 | 200 | 173 | 93 | 148 |
| 3 | Corporate Connections | 0 | 0 | 200 | 173 | 93 | 148 |
| 4 | A Promising Investment | 0 | 0 | 200 | 173 | 41 | 148 |
| 5 | Behind Closed Doors | 0 | 0 | 200 | 173 | 41 | 148 |
| 6 | Hostile Takeover | 0 | 0 | 200 | 173 | 41 | 148 |
| 7 | The House Always Wins | 0 | 0 | 200 | 173 | 41 | 148 |
| 8 | Private Network | 0 | 0 | 200 | 173 | 29 | 148 |
| 9 | Ghost in the Network | 0 | 0 | 200 | 173 | 29 | 148 |
| 10 | The Price of Admission | 0 | 0 | 200 | 173 | 29 | 148 |
| 11 | Leverage | 5000 | 5000 | 5200 | 5173 | 2829 | 5148 |
| 12 | First Cargo Delivery | 500 | 500 | 5700 | 5633 | 3289 | 5648 |
| 13 | West Quay Delivery | 500 | 500 | 6200 | 6121 | 3765 | 6148 |
| 14 | Two Sides of Faith | 850 | 850 | 7050 | 6959 | 4522 | 6986 |

Completionist then delivers highLow → lowHigh → highFarm using three repeatable manifests and ends with 9936 CR. This is one route sample. Other optional content is excluded pending its audit. The frequent spender revisits Patch after Leverage. The basket assumes vendor access and sufficient time for inventory use.

## Regional checkpoints

Balances below are pre-spend mission-only values at the indicated boundary. The Outskirts is a detour. The two factions do not have fixed arrival balances in this model. Do not add post-M014 earnings to first arrival.

| Region | Milestone | Arrival CR | Optional work or spend |
| --- | --- | --- | --- |
| Darknet District | Pod start | 100 | Shop Here, kiosks and Admin |
| NeoChinatown | After M001 | 100 | Food stands, Patch, optional investigations |
| Outskirts | Detour | Depends on visit | Food stand, no separate guaranteed reward counted |
| Meridian | Before M012 handoff | 5200 | Rook unlocks after delivery |
| Low Quay | Before M013 handoff | 5700 | Warehouse and optional freight |
| High Quay / Greenhouse | During M014 | 6200 | After both drops receivers offer jobs |
| Communion / Natural Order | Discovered and eligible | Variable | Check faction gates and supply collection |
| Other stops | Discovery dependent | Variable | Separate legacy, repeat and account work |

## Repeatable road freight

Gross CR/hour at assumed end-to-end times. Include pickup, parking and return travel when measuring these in game. Estimates exclude downtime and failures.

| Job | Current | Proposed | 5 min | 10 min | 20 min |
| --- | --- | --- | --- | --- | --- |
| lowHigh | 850 | 850 | 10200 | 5100 | 2550 |
| highLow | 850 | 850 | 10200 | 5100 | 2550 |
| lowFarm | 1050 | 1050 | 12600 | 6300 | 3150 |
| highFarm | 1250 | 1250 | 15000 | 7500 | 3750 |
| farmLow | 1050 | 1050 | 12600 | 6300 | 3150 |
| farmHigh | 1250 | 1250 | 15000 | 7500 | 3750 |

## Rook · deterministic comparison

Sample 100 seeds per run with two hold slots and a hypothetical unlocked destination pool. These are local procedural offers. Account freight instead uses void_runner_freight.py with destination, surface, difficulty, quantity and a random component. Its default payment limits are 350–3500 CR. Story gates and editor settings can narrow the pool. The legacy restricted job is absent from the default District and server lists. An illicit profit comparison using that job would overstate actual access.

| Run | Kind | Base | Min | Mean | Max |
| --- | --- | --- | --- | --- | --- |
| 1 | routine | 500 | 450 | 586 | 880 |
| 1 | long-haul | 800 | 950 | 1154 | 1390 |
| 1 | valuable | 1000 | 900 | 1290 | 1590 |
| 1 | hazard | 1100 | 1020 | 1520 | 1950 |
| 5 | routine | 1100 | 990 | 1268 | 1970 |
| 5 | long-haul | 1400 | 1640 | 2012 | 2560 |
| 5 | valuable | 1600 | 1450 | 2048 | 2510 |
| 5 | hazard | 1700 | 1530 | 2304 | 3000 |
| 9 | routine | 1700 | 1530 | 2132 | 2990 |
| 9 | long-haul | 2000 | 2370 | 2887 | 3590 |
| 9 | valuable | 2200 | 1990 | 2686 | 3480 |
| 9 | hazard | 2300 | 2080 | 3024 | 4160 |

## Affordability and access

The first two missions leave 200 CR before optional spending. Admin’s basic listing is 350 CR. Verify alternate acquisition and optional jobs before assuming a player can afford it. M011 raises the cash balance to 5200 CR. Review access gates separately from nominal affordability. Do not change the owner-set payout. Reserved and premium items are excluded.

| Listing | Current | Proposed | First frugal cash threshold |
| --- | --- | --- | --- |
| missileM1Price | 60 | 60 | Start |
| missileM2Price | 180 | 180 | 2 |
| pistolPrice | 350 | 350 | 11 |
| capacitor | 150 | 150 | 2 |
| cooling | 120 | 120 | 2 |
| pulse | 240 | 240 | 11 |
| shield | 220 | 220 | 11 |
| engine | 200 | 200 | 2 |
| ablative-laminate | 170 | 170 | 2 |
| warp-inducer | 155 | 155 | 2 |
| communion-scanner | 0 | 0 | Start |
| order-thrusters | 0 | 0 | Start |
| warflying-module | 600 | 600 | 11 |
| warflying-scrambler | 900 | 900 | 11 |
| cipher-pulse | 360 | 360 | 11 |
| cipher-thrusters | 300 | 300 | 11 |
| cipher-laminate | 270 | 270 | 11 |
| cipher-inducer | 240 | 240 | 11 |
| starter | 0 | 0 | Start |
| ship2 | 1200 | 1200 | 11 |
| guns 1 | 350 | 350 | 11 |
| guns 2 | 700 | 700 | 11 |
| guns 3 | 1200 | 1200 | 11 |
| armor 1 | 300 | 300 | 11 |
| armor 2 | 600 | 600 | 11 |
| armor 3 | 1000 | 1000 | 11 |
| engines 1 | 250 | 250 | 11 |
| engines 2 | 500 | 500 | 11 |
| engines 3 | 900 | 900 | 11 |
| shields 1 | 300 | 300 | 11 |
| shields 2 | 650 | 650 | 11 |
| shields 3 | 1000 | 1000 | 11 |

Stress case only. All legacy tier prices sum to 7750 CR. At the end of M014 the Frugal, Average, Frequent, Completionist baskets would need 1, 1, 4, 1 additional 850 CR loads respectively to cover that sum. This is not a required purchase path.

## Public Items & Vendors

Reference price and actual available offers. A listing is not proof of reachable stock. All proposed prices retain the current vendor override. Check access, resale and discounts before allowing arbitrage.

| Item | Base | Proposed base | Available offers · current and proposed |
| --- | --- | --- | --- |
| sprint-tonic | 40 | 40 | shop-here 40, kiosk-entrance 40, kiosk-far-2 38, vend-drinks 45, vend-dispensary 42, food-stand-port 40, food-stand-oldtown 40, food-stand-avenue 40, food-stand-far-south 40, food-stand-outskirts 40, npc-patch 40, hq-shift-supply 40 |
| street-tint | 15 | 15 | shop-here 15, kiosk-far-1 15, kiosk-far-2 18, vend-dispensary 20, vend-neurohackers 17, npc-patch 15, hq-night-optics 15 |
| street-supper | 12 | 12 | food-stand-port 12, food-stand-oldtown 12, food-stand-avenue 12, food-stand-far-south 12, food-stand-outskirts 12 |
| wirewake | 45 | 45 | npc-patch 45, hq-shift-supply 45 |
| hardcase | 65 | 65 | npc-patch 65, hq-shift-supply 65 |
| kade-lace-apartment-key | 20 | 20 | No listing |
| low-quay-footlong | 12 | 12 | lq-food-stand-west 12 |
| low-quay-loaded-taco | 12 | 12 | lq-food-stand-east 12 |
| hq-amber-lens | 28 | 28 | hq-night-optics 28 |
| hq-sesame-buns | 12 | 12 | hq-steam-ledger 12 |
| hq-pepper-skewers | 12 | 12 | hq-orchard-grill 12 |
| grid-fuel | 15 | 15 | vend-drinks 15 |
| volt-rush | 40 | 40 | vend-drinks 40 |
| overclock | 110 | 110 | npc-patch 110 |
| redline | 240 | 240 | npc-patch 240 |
| infinite-circuit | 500 | 500 | npc-patch 500 |
| clear-signal | 20 | 20 | vend-neurohackers 20 |
| synapse | 55 | 55 | vend-neurohackers 55 |
| ghost-focus | 140 | 140 | npc-patch 140 |
| zero-noise | 280 | 280 | npc-patch 280 |
| oracle | 600 | 600 | npc-patch 600 |
| neon-fizz | 15 | 15 | vend-drinks 15 |
| dream-soda | 35 | 35 | vend-drinks 35 |
| chromaflux | 90 | 90 | npc-patch 90 |
| velvet-static | 120 | 120 | npc-patch 120 |
| afterglow | 210 | 210 | npc-patch 210 |
| liquid-midnight | 260 | 260 | npc-patch 260 |
| heaven-exe | 550 | 550 | npc-patch 550 |
| ghost-frequency | 650 | 650 | npc-patch 650 |
| second-wind | 25 | 25 | vend-drinks 25 |
| heartbeat | 60 | 60 | vend-drinks 60 |
| night-pulse | 150 | 150 | npc-patch 150 |
| velvet-rush | 175 | 175 | npc-patch 175 |
| heatwave | 300 | 300 | npc-patch 300 |
| after-hours | 350 | 350 | npc-patch 350 |
| endless-night | 750 | 750 | npc-patch 750 |
| repair-shot | 30 | 30 | vend-dispensary 30 |
| biopatch | 70 | 70 | vend-dispensary 70 |
| regen-x | 160 | 160 | npc-patch 160 |
| phoenix | 350 | 350 | npc-patch 350 |
| lazarus | 800 | 800 | npc-patch 800 |

## Decision and open measurements

Keep current prices. Published overrides already vary within a district. The Outskirts food stand currently matches the four other NeoChinatown stands. The WarFlying app is free, its legacy 600 CR module is still sold, and Admin’s 900 CR Scrambler is a ship fitting. Do not count WarFlying points as credits. Audit the redundant listing before any refund or migration.

Quay manifest rules previously accepted an empty truck identifier before loading. A direct rules call paid 850 CR. The normal UI checks the bay. Regress rejected IDs, failed-save rollback and duplicate receipts separately from server trust.

Still missing measured end-to-end play times, stock, services, choice costs, repair, resale, travel, combat, encounter, side, faction and bounty receipts, losses, fines and eventual replacement costs. Compare lawful and illicit net per hour as 60 × (mean received − direct costs − expected losses) / mean cycle minutes only after measuring opportunities and failures. Keep unknowns out of the guaranteed column. No inventory, balance or save migration.
