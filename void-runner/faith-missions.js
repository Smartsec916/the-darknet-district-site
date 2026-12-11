/* FAITH AND PROFIT, MISSIONS 017 TO 025: PROPOSED, PENDING THE OWNER'S REVIEW. Not in the game: main-story.js adds these to PENDING_MISSIONS, which only
   Dev Tools test sessions and the tests ever load (Dev Tools > Test > "ADD THE MISSIONS PENDING REVIEW"). No voices are recorded for any of this.
   The full script, in reading order, is docs/void-runner/FAITH_AND_PROFIT_SCRIPT_015-025.md; what is new lore and what is not is in FAITH_AND_PROFIT_LORE.md.
   Rules kept throughout (the owner's): nobody is named as responsible for the attacks; The Function is given no voice, face, office or rule (only what
   Admin has already said of it: it controls the shipping lanes); the Communion's divine intelligence is neither confirmed nor denied; the Nexus cannot be
   landed on; neither faith is the villain; the player is never made to join either; no choice blocks the story or costs standing.
   Things done in the world (a scanner sweep, a recovered recorder, a price board read, a decision made) complete a "copy to V1" step that names an
   evidence id: ship-scan-game.js and faith-places.js tell the step when it happens. No new kind of step was needed. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.VoidFaithMissions=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const say=who=>t=>({who,text:t});
 const SYN=say('high-quay-receiver'),VENN=say('greenhouse-receiver'),A=say('admin'),IRIS=say('iris'),FISH=say('milked-fish'),YOU=say('You');
 const EDDA=say('edda-marsh'),JONAH=say('jonah-pell'),RUTH=say('ruth-amadi'),DACE=say('dace-morrow'),ILSE=say('ilse-brandt'),TAMSIN=say('tamsin-rhee'),OREN=say('oren-slate'),RHETT=say('rhett-garland'),WYNN=say('wynn-adaro');
 const ID={m16:'m016-echoes-of-the-nexus',m17:'m017-silent-freight',m18:'m018-the-human-element',m19:'m019-neutral-ground',m20:'m020-manufactured-scarcity',m21:'m021-unholy-profits',m22:'m022-eyes-in-the-void',m23:'m023-no-innocent-cargo',m24:'m024-divided-loyalties',m25:'m025-beyond-neutrality'};
 const base={type:'main',ending:{npc:'',place:'',label:'',say:[]},choices:[]};
 const talk=(id,npc,label,lines,more={})=>({id,kind:'talk',npc,place:'',item:'',label,early:[],say:lines,...more});
 const copy=(id,evidence,label,more={})=>({id,kind:'collect',evidence,label,...more});
 const after=(mission,from,header,text)=>({how:'notification',channel:'messages',from,header,text,when:{kind:'after-mission',mission}});
 const doc=(id,title,text,more={})=>({id,title,kind:'document',category:'document',text,...more});
 const HQ="High Quay Skyport cargo desk",LANE='Stale outer lane',FT='High Quay freight terminal';

 // ------------------------------------------------------------------------------------------------ 017
 const M017={...base,id:ID.m17,number:17,title:'Silent Freight',category:'Investigation · Stale outer lane',giver:'high-quay-receiver',
  description:'The Communion freighter Lattice Wren never reached the Skyport. Take your ship to her last reported position, find her with your scanner and bring her flight recorder to Syn-7.',
  start:after(ID.m16,'high-quay-receiver','SYN-7 // HIGH QUAY RECEIVING','I have the Lattice Wren\'s last reported position. Nobody else intends to look for her. Come to the freight terminal. This one needs your ship.'),
  offer:[],rewards:900,
  evidence:[
   doc('lane-sweep','Scan log — Stale outer lane','SHIP SCANNER · ACTIVE SWEEP\nStale outer lane, at the Lattice Wren\'s last reported position.\nContacts returned. None is answering a hail. None carries a transponder.\nA sweep gives range and bearing only. To learn what a contact is, close to within 250 metres and sweep again.',{category:'intelligence',source:'Your ship\'s scanner',where:LANE}),
   doc('lane-debris','Debris survey — outer lane','Two of the contacts are wreckage.\n1. Hull plating and a cargo door. Communion registry paint. No power, no heat.\n2. A drive bell, cold, sheared at the mounts. Whatever it came from was under thrust when it was hit.\nNeither is a ship. Something larger lies further along the lane.',{category:'intelligence',source:'Your ship\'s scanner',where:LANE}),
   doc('wren-found','Identification — Lattice Wren','LATTICE WREN · Communion registry · freighter\nFound adrift in the Stale outer lane.\nHold two is open to space. The other holds are sealed. Reactor cold. No life signs.\nHer flight recorder bay is intact.',{category:'intelligence',source:'Your ship\'s scanner',where:LANE,faction:'Communion'}),
   doc('wren-recorder','Flight recorder — Lattice Wren','FLIGHT RECORDER · LATTICE WREN · COMMUNION REGISTRY\nRecovered from the wreck, Stale outer lane.\n\n[LAST ENTRIES]\n— Contact ahead, drifting. Natural Order registry, a grain carrier. No beacon. No answer to our hail. Logged for the Skyport. Continuing inbound.\n— Second contact, astern. No transponder. It was not on the sweep a minute ago.\n— It is matching our burn. It is on our track, not crossing it. It has our route.\n— No hail. It is alongside hold two. It went straight to hold two.\n— Hold two is open. Losing pressure aft. They are already leaving.\n[RECORD ENDS]',{category:'flight-recorder',source:'Recovered from the wreck of the Lattice Wren',where:LANE,faction:'Communion'}),
   doc('harvest-found','Identification — Second Harvest','SECOND HARVEST · Natural Order registry · grain carrier\nAdrift in the Stale outer lane, some distance beyond the Lattice Wren.\nHolds open. Grain frozen in a trail behind her. No beacon. No life signs.\nHer recorder bay is empty.',{category:'intelligence',source:'Your ship\'s scanner',where:LANE,faction:'Natural Order'}),
   doc('hold-declared','Customs declaration — High Quay Skyport','HIGH QUAY SKYPORT · CARGO DESK\nDeclaration of hold on arrival from the Stale outer lane.\nSalvage recovered in open space is the finder\'s to declare and sell. Ship\'s records and remains are not salvage: the flight recorder is logged as evidence and stays with the pilot.',{category:'manifest',source:HQ,where:'High Quay Skyport'})],
  objectives:[
   talk('position','high-quay-receiver','Speak with Syn-7 at the Communion warehouse desk, High Quay freight terminal, to receive the Lattice Wren\'s last position.',[
    SYN("The Lattice Wren's last position report came from the outer lane, short of the Stale arrival point. Skyport control logged it. Nobody went to look."),
    SYN('I have asked twice. I am told the lane is outside the Skyport\'s responsibility, which is true, and that somebody else will attend to it, which is not.'),
    SYN('I am sending her last reported position to your navigation. Sweep the lane and find her. If she is there, bring me her flight recorder. It will say more than I can.'),
    SYN('If there is cargo adrift, what you recover is yours to declare at the cargo desk. For the recorder, 900 credits.')]),
   {id:'depart',kind:'flight',stage:'launch',label:'Board your ship at the High Quay Skyport (pad H-1) and take off.'},
   {id:'lane',kind:'flight',stage:'jump',place:'stale-outer-lane',label:'Travel to the outer shipping lane: on the V1 Map select Stale Outer Lane, align with its marker and hold the warp control.'},
   copy('sweep','lane-sweep','Activate your scanner: press V (or the SCAN button) to sweep the lane.'),
   copy('contacts','lane-debris','Investigate the unidentified contacts. Fly to within 250 metres of each and sweep again to learn what it is.'),
   copy('identify','wren-found','Two were debris. Find the freighter: follow the lane to the larger contact and sweep it at close range.'),
   copy('recorder','wren-recorder','Recover the flight recorder: bring your ship to within 45 metres of the Lattice Wren, slow down and hold V. Cargo pods adrift near the wreck can be recovered the same way if you have hold space (optional).'),
   copy('second-hull','harvest-found','The recorder\'s first entry logs another ship adrift in this lane. Follow the lane outward and identify it.'),
   {id:'return',kind:'flight',stage:'dock',place:'high-quay',label:'Return to the High Quay Skyport: on the V1 Map select High Quay, warp and dock.'},
   copy('declare','hold-declared','Declare your hold at the Skyport cargo desk: use CARGO DESK · DECLARE, BUY AND SELL, then DECLARE YOUR HOLD AND SELL SALVAGE. Any salvage you recovered is sold there.'),
   talk('deliver','high-quay-receiver','Deliver the flight recorder to Syn-7 at the High Quay freight terminal.',[
    SYN('No transponder, and they went straight to hold two. That is not a raider guessing. Somebody knew her route, and knew which hold to open, before she left Cantor.'),
    SYN('Hold two carried the replacement cores for the clinic. The rest of her cargo was left to drift. You will forgive me if I decline to call that piracy.'),
    SYN('And she logged another ship before she died. Natural Order registry. A grain carrier, adrift in the same lane, with no beacon. You saw her yourself.'),
    SYN('I had assumed we were the only ones losing ships. It appears I was mistaken, and I do not enjoy being mistaken.'),
    SYN('The recorder does not say who they were. Neither will I, until something does. The Order keeps a settlement in this system. Venn, at the greenhouse, will know who should be told about their carrier.'),
    SYN('Here is your 900. If salvage suits you, pilots work an old debris field they call the Graveyard. I have added it to your chart. It is honest work, by the standards of this system.')],{holds:['wren-recorder']})],
  unlocks:[{kind:'location',id:'stale-outer-lane',when:'position'},{kind:'location',id:'stale-graveyard',when:'complete'}]};

 // ------------------------------------------------------------------------------------------------ 018
 const M018={...base,id:ID.m18,number:18,title:'The Human Element',category:"Investigation · Haven's Reach",giver:'greenhouse-receiver',
  description:"The Natural Order has lost a ship in the same lane. Venn can point you to Haven's Reach, the Order's settlement in the Stale System. Tell them what you found, and hear their side.",
  start:{how:'person'},
  offer:[
   VENN('Syn-7 sent word you found one of ours in the outer lane. The Second Harvest. I knew her master.'),
   VENN("You'll want Haven's Reach. It's ours, the only ground the Order works in this system. Take the track north from my loading bay. It's a walk, not a flight."),
   VENN('Ask for Edda Marsh. Tell her Venn sent you, and tell her what you saw before anyone else does. She should hear it from someone who was there.')],
  rewards:700,
  evidence:[
   doc('jonah-statement','Statement — Jonah Pell','Statement of Jonah Pell, grower, Haven\'s Reach. His brother Caleb was a deck hand on the Second Harvest.\n"Whoever opened that ship didn\'t want grain. They left it. They left the grain and took fourteen people\'s air."',{category:'statement',source:'Jonah Pell, grower',where:"Haven's Reach",faction:'Natural Order'}),
   doc('seen-meeting','Observation — the meeting house','The meeting house at Haven\'s Reach is one room: benches in a square, a table, a water jug. A shelf by the door holds the devices of whoever is inside.\nNobody leads. People sit in silence.\nA card on the door frame reads: "Sit as long as you need. Speak if you must. Nothing in this room is listening."',{category:'intelligence',source:'Seen for yourself',where:"Haven's Reach",faction:'Natural Order'}),
   doc('board-hr','Price board — Haven\'s Reach','PRODUCE EXCHANGE, HAVEN\'S REACH\nThe settlement sells what it grows: grain, fresh produce and seed stock are cheap here.\nIt pays well for what it cannot make: machine parts, water filters and medical supplies.\nPrices change a little each day.',{category:'financial',source:"Haven's Reach produce exchange",where:"Haven's Reach",faction:'Natural Order'}),
   doc('harvest-papers','Sailing paper — Second Harvest','SAILING PAPER · SECOND HARVEST · NATURAL ORDER REGISTRY\nSigned out by: Edda Marsh, steward, Haven\'s Reach\nCrew: 14\nCargo: bulk grain for the Quays; seed stock for Garro\nHaulage: hold booked and paid in advance by GREYWATER FORWARDING, Crosspoint Station\nCargo clearance: already held by the forwarder at signing\nCrosspoint harbour sheet: DELIVERED (dated nine days after her last contact)\n\nNoted by the steward: the same forwarder booked the Plain Dealer and the Aldersgate. Both are overdue. Both are recorded as delivered.',{category:'manifest',source:"Edda Marsh, steward of Haven's Reach",where:"Haven's Reach",faction:'Natural Order'})],
  objectives:[
   talk('edda','edda-marsh',"Walk the track north from Venn's greenhouse loading bay to Haven's Reach and speak with Edda Marsh, the settlement steward, at the cooperative office.",[
    EDDA("Venn sent word ahead. Sit, if you like. You're the pilot who found the Second Harvest."),
    EDDA('Fourteen crew. I signed her out myself. Grain for the Quays and seed for our people in Garro. She was nine days overdue and I was still telling her families she was late.'),
    EDDA("She's the third. The Plain Dealer went quiet two months ago. The Aldersgate a month after. Every time, the harbour sheet at Crosspoint says the cargo arrived."),
    EDDA("Before you ask what I think of your Communion friends: I think their freighter is lying out there beside ours. Walk around. Talk to people. Then come back and I'll show you the paper.")]),
   talk('jonah','jonah-pell','Speak with Jonah Pell, a grower, by the tractor east of the cooperative office.',[
    JONAH('My brother Caleb was deck hand on the Second Harvest. First berth he ever had off this ground.'),
    JONAH("Back home in Garro you can walk a day and not leave wheat. You know everybody who grew what's on your table. Here it's four fields and a fence, but it's the same work."),
    JONAH("People in the Quays think we hate machines. I've got a tractor older than I am and I love it. It does what I tell it and it stops when I turn the key. That's the whole of the argument."),
    JONAH("Whoever opened that ship didn't want grain. They left it. They left the grain and took fourteen people's air. Write that down.")],{gives:['jonah-statement']}),
   copy('exchange','board-hr',"Visit the produce exchange at the stalls and read the price board (PRODUCE EXCHANGE · BUY AND SELL)."),
   copy('meeting','seen-meeting','Visit the meeting house, west of the crossroads, and look inside (MEETING HOUSE · LOOK INSIDE).'),
   talk('ruth','ruth-amadi','Speak with Ruth Amadi, keeper of the meeting house, at its door.',[
    RUTH('You looked in. Good. Most visitors expect an altar and are disappointed.'),
    RUTH("We hold that a mind is the one thing a person is given whole. You don't lend it out, and you don't let anything else do your deciding. That room is where we practise being alone with it."),
    RUTH("You'll have heard what was done to the Nexus. It was done in our name. I was not asked. Nobody in this settlement was asked."),
    RUTH("I think the machine that ran that world was a wrong thing. I also think the people who lived inside it were people, and that what was done to them was a wrong thing too. I can hold both. Some here can't. Some here would call me soft."),
    RUTH("If you speak to the ones who came from there, tell them a woman at Haven's Reach lights no candle for it.")]),
   talk('paper','edda-marsh','Return to Edda Marsh at the cooperative office.',[
    EDDA("You've seen it, then. That's all we are. Grain, a workshop and a room to be quiet in."),
    EDDA("Here is the Second Harvest's sailing paper. Look at the haulage line. We didn't charter her out. A forwarding house at Crosspoint Station booked her hold and paid in advance. Greywater Forwarding."),
    EDDA('Same house on the Plain Dealer. Same on the Aldersgate. And all three carry a delivery stamp from Crosspoint dated after they went quiet.'),
    EDDA("I don't know who Greywater is. I know they paid well and on time, and I know that should have worried me more than it did."),
    EDDA("Take the paper to your Syn-7. I'd rather the Communion heard this from you than from a rumour.")],{gives:['harvest-papers']}),
   talk('syn','high-quay-receiver',"Bring the Second Harvest's sailing paper to Syn-7 at the High Quay freight terminal.",[
    SYN("Greywater Forwarding. The broker on my short consignments had no name on Ivo's sheet. I suspect it has one now."),
    SYN('Three Order carriers and one of ours, each recorded as delivered. Somebody at Crosspoint is stamping paper for ships that never arrived.'),
    SYN("The steward sent this to me openly. I had not expected courtesy from Haven's Reach. I will have to revise something."),
    SYN('Crosspoint Station keeps every manifest that crosses this system. I have added it to your chart. Here is 700, from the steward and from me in equal parts. She insisted.')],{holds:['harvest-papers']})],
  unlocks:[{kind:'location',id:'crosspoint',when:'syn'}]};

 // ------------------------------------------------------------------------------------------------ 019
 const GW_CLEAR='TL-CLEARANCE 7741';
 const M019={...base,id:ID.m19,number:19,title:'Neutral Ground',category:'Investigation · Crosspoint Station',giver:'high-quay-receiver',
  description:'Greywater Forwarding booked the lost ships of both faiths. Crosspoint Station keeps every manifest that crosses the Stale System. Read what its records say, and ask the people who work its exchange.',
  start:after(ID.m18,'high-quay-receiver','SYN-7 // HIGH QUAY RECEIVING','Crosspoint Station is on your chart. Read what its records say about Greywater Forwarding, and speak with the people who work the exchange. I will pay 900 for what you find.'),
  offer:[],rewards:900,
  evidence:[
   {id:'gw-harvest',title:'Crosspoint record — GW-0412 (Second Harvest)',kind:'document',category:'manifest',source:'Crosspoint Station records',where:'Crosspoint Station',faction:'Natural Order',terminal:'crosspoint-records',
    record:{consignment:'GW-0412',cargo:'Bulk grain and seed, carrier Second Harvest',quantity:900,unit:'tonnes',origin:"Haven's Reach",destination:'High Quay',operator:'Second Harvest',broker:'Greywater Forwarding',authorization:GW_CLEAR,customs:'Cleared',inspection:'Not inspected: cleared in advance',
     history:[{when:'Before sailing',event:'Hold booked and paid in advance by the broker'},{when:'Before sailing',event:'Cleared before departure'},{when:'Nine days after last contact',event:'Stamped DELIVERED at Crosspoint'}],state:'falsified'}},
   {id:'gw-wren',title:'Crosspoint record — GW-0419 (Lattice Wren, hold two)',kind:'document',category:'manifest',source:'Crosspoint Station records',where:'Crosspoint Station',faction:'Communion',terminal:'crosspoint-records',
    record:{consignment:'GW-0419',cargo:'Interface-grade stock, Lattice Wren, hold two',quantity:40,unit:'cases',origin:'Cantor',destination:'High Quay',operator:'Lattice Wren',broker:'Greywater Forwarding',authorization:GW_CLEAR,customs:'Cleared',inspection:'Not inspected: cleared in advance',
     history:[{when:'Before sailing',event:'Hold two insured separately by the broker'},{when:'Before sailing',event:'Cleared before departure'},{when:'Six days after last contact',event:'Stamped DELIVERED at Crosspoint'},{when:'Same day',event:'Re-consigned onward. Destination not stated'}],state:'falsified'}},
   doc('ilse-statement','Statement — Captain Ilse Brandt','Statement of Captain Ilse Brandt, independent freight operator, Crosspoint Station.\n"Greywater offered me the Aldersgate\'s run before the Aldersgate took it. Double rate, paid up front, clearance already in hand. I said no."\n"The reference on it started TL. That\'s a Tessaly lane number. Tessaly has no business clearing a hull that never leaves Stale."',{category:'statement',source:'Captain Ilse Brandt',where:'Crosspoint Station'})],
  objectives:[
   {id:'fly',kind:'flight',stage:'dock',place:'crosspoint',label:'Fly to Crosspoint Station: board your ship at the Skyport, select Crosspoint Station on the V1 Map, warp and dock.'},
   talk('dace','dace-morrow','Speak with Dace Morrow, the exchange registrar, in Crosspoint Commons, the hall at the far end of the station.',[
    DACE("Records are public. That's the whole point of this station. Both faiths agreed to it because neither trusts the other's paperwork."),
    DACE('Greywater Forwarding. Registered here fourteen months ago. One desk on the commercial ring, rent paid a year ahead. I have never seen anyone sit at it.'),
    DACE("They file a great deal for a house with no staff. Use the records terminal. Pull their delivery stamps and put them beside what you already know. I'm not permitted to tell you what you'll find. I'm permitted to watch you find it.")]),
   copy('harvest','gw-harvest','Investigate the cargo manifests: at STATION RECORDS · MANIFEST TERMINAL open consignment GW-0412 and save it to your V1.',{terminal:'crosspoint-records'}),
   copy('wren','gw-wren','Compare the records: open consignment GW-0419 at the same terminal and save it to your V1.',{terminal:'crosspoint-records'}),
   talk('ilse','ilse-brandt','Speak with Captain Ilse Brandt, an independent freight operator, in Crosspoint Commons.',[
    ILSE("Greywater offered me the Aldersgate's run before the Aldersgate took it. Double rate, paid up front, clearance already in hand. I said no."),
    ILSE("Nobody pays double up front for grain. And nobody has clearance before the cargo's on the scale. I've flown this system nineteen years. That clearance came from outside it."),
    ILSE("The reference on it started TL. That's a Tessaly lane number. Tessaly has no business clearing a hull that never leaves Stale."),
    ILSE("I'll put my name to that. I knew the Aldersgate's master. Somebody should put their name to something.")],{gives:['ilse-statement']}),
   talk('tamsin','tamsin-rhee','Speak with Tamsin Rhee, a provisions merchant, in Crosspoint Commons.',[
    TAMSIN("Greywater? They don't buy from me. They buy from everyone I buy from. Grain, dressings, filters. Whole lots, before they reach the floor."),
    TAMSIN("Then it sits in bond. Bay fourteen has been sealed for two months. I walk past it every morning and pay a little more for what's left outside it."),
    TAMSIN("I'm a shopkeeper. I notice prices. Somebody around here is getting rich on empty shelves, and it isn't me.")]),
   {id:'return',kind:'flight',stage:'dock',place:'high-quay',label:'Return to the High Quay Skyport.'},
   talk('syn','high-quay-receiver','Bring both Crosspoint records and Captain Brandt\'s statement to Syn-7 at the High Quay freight terminal.',[
    SYN('The same clearance number on a Natural Order grain carrier and on my freighter\'s second hold. Whoever Greywater is, it does not care which faith it robs.'),
    SYN('And the stamps are dated after both ships were dead. The cargo did not arrive at Crosspoint. Paper arrived at Crosspoint.'),
    SYN('A Tessaly lane number. I will not pretend to know what that means. I know only that it should not be on a ship that never left this system.'),
    SYN('I am sending a copy of this to Edda Marsh. She showed me hers. Here is your 900.')],{holds:['gw-harvest','gw-wren','ilse-statement']})],
  unlocks:[]};

 // ------------------------------------------------------------------------------------------------ 020
 const M020={...base,id:ID.m20,number:20,title:'Manufactured Scarcity',category:'Investigation · The Stale markets',giver:'high-quay-receiver',
  description:'Grain has leapt in price at High Quay and medicine at Haven\'s Reach, while a sealed bay at Crosspoint is full of both. Find out who made the shortage, and who is being paid for it.',
  start:after(ID.m19,'high-quay-receiver','SYN-7 // HIGH QUAY RECEIVING','Grain at the Skyport desk has risen by more than half in a week. Wynn Adaro at High Quay Administration feeds the arrivals from the Nexus on a fixed budget. Speak with the registrar, then find out where the grain has gone. 1,000 credits.'),
  offer:[],rewards:1000,
  evidence:[
   doc('price-hq','Price board — High Quay Skyport','HIGH QUAY SKYPORT · CARGO DESK\nGrain is marked SHORT and is selling for well over its usual price.\nThe desk says supply from Garro has failed three times running.',{category:'financial',source:HQ,where:'High Quay Skyport'}),
   doc('rhett-contract','Forward contract offered to Rhett Garland','STALE PROVIDENT SUPPLY · FORWARD SUPPLY CONTRACT (unsigned copy)\nThe seller assigns next season\'s grain at today\'s price. In return the buyer "guarantees continuity of supply during the present disruption".\nRegistered address: commercial ring, Crosspoint Station. The same desk as Greywater Forwarding.',{category:'financial',source:'Rhett Garland, grain broker',where:'High Quay Administration',faction:'Natural Order'}),
   doc('price-hr','Price board — Haven\'s Reach','PRODUCE EXCHANGE, HAVEN\'S REACH\nMedical supplies are marked SHORT and are selling for well over their usual price.\nThe settlement lost a week of antibiotics with the Aldersgate.',{category:'financial',source:"Haven's Reach produce exchange",where:"Haven's Reach",faction:'Natural Order'}),
   {id:'bay14',title:'Crosspoint record — bond on bay 14',kind:'document',category:'manifest',source:'Crosspoint Station records',where:'Crosspoint Station',terminal:'crosspoint-records',
    record:{consignment:'XP-BOND-14',cargo:'Grain, medical supplies, water filters',quantity:2600,unit:'tonnes',origin:'Various sellers',destination:'Held in bond, bay 14',operator:'Stale Provident Supply',broker:'Greywater Forwarding',customs:'Held',inspection:'Sealed: title in dispute',
     history:[{when:'Two months ago',event:'Bought forward from eleven sellers'},{when:'Two months ago',event:'Bonded by Stale Provident Supply'},{when:'The same week',event:'Title disputed by Greywater Forwarding'},{when:'Every month since',event:'Dispute renewed by both parties'}],state:'incomplete'}},
   doc('rebate-filing','Registrar\'s observation — the storage rebate','CROSSPOINT STATION · REGISTRAR\'S OBSERVATION (filed four times, never read)\nWhile title to bay 14 is in dispute, the station cannot release the goods.\nStale Provident Supply and Greywater Forwarding renew the dispute every month. Both filings come from the same desk.\nThe storage rebate on the bonded goods is paid monthly to a clearing account off-station, in Tessaly.',{category:'financial',source:'Dace Morrow, exchange registrar',where:'Crosspoint Station'})],
  objectives:[
   talk('wynn','wynn-adaro','Speak with Wynn Adaro, the resettlement registrar, at High Quay Administration.',[
    WYNN('I register arrivals from the Nexus and I feed them until they have work. The ration budget was set in the spring. Grain has gone up by more than half since.'),
    WYNN('So the ration is smaller. I had a man yesterday ask me whether the bread had shrunk or his hands had grown. He was being kind about it.'),
    WYNN("The Skyport desk says there's a shortage. Rhett Garland sells Order grain two doors from here and he says he can't get any. Somebody should ask how both can be true.")]),
   copy('price-hq','price-hq','Check the price of grain: at the High Quay Skyport use CARGO DESK · DECLARE, BUY AND SELL and read the board.'),
   talk('rhett','rhett-garland','Speak with Rhett Garland, the Natural Order grain broker, at High Quay Administration.',[
    RHETT("I've sold Garro grain on this street for six years. Communion buyers, mostly. They pay, I deliver, nobody discusses theology."),
    RHETT("Three carriers gone, and what does land is bought before it's unloaded. Forward contracts. I was offered one myself. Sign over next season at today's price and they'd guarantee supply."),
    RHETT('Look at the name on it. Stale Provident Supply. Now look at the address. Same desk on Crosspoint as Greywater.'),
    RHETT("They take the ships, then they sell us protection from the shortage. I've seen cleaner work from weevils.")],{gives:['rhett-contract']}),
   talk('jonah','jonah-pell',"Go to Haven's Reach and speak with Jonah Pell.",[
    JONAH("We lost a week of antibiotics when the Aldersgate went. The exchange has dressings at half again what they were. Edda's rationing them like seed."),
    JONAH("There's a girl two doors from me with a cut that went bad. In Garro that's an afternoon at the clinic. Here it's her mother counting what's left in the tin."),
    JONAH("We were offered a contract too. Priority medical supply. Same people, Edda says. She wouldn't sign. I'm not sure she was right, and I'm not sure she was wrong.")]),
   copy('price-hr','price-hr',"Check the price of medical supplies: read the board at the Haven's Reach produce exchange."),
   {id:'fly',kind:'flight',stage:'dock',place:'crosspoint',label:'Fly to Crosspoint Station and dock.'},
   copy('bay','bay14','Find the diverted cargo: at STATION RECORDS · MANIFEST TERMINAL open consignment XP-BOND-14 and save it to your V1.',{terminal:'crosspoint-records'}),
   talk('dace','dace-morrow','Ask Dace Morrow, the exchange registrar, who benefits from the bond on bay 14.',[
    DACE('Bay fourteen. Yes. Enough grain to feed both Quays until harvest, and enough dressings to stock every clinic in the system.'),
    DACE("Stale Provident Supply bonded it. Greywater Forwarding disputes the title. While a dispute is open, the station can't release the goods. They renew it every month, both of them, from the same desk."),
    DACE("I can't lift a bond. I can tell you who draws the storage rebate while it stands. It's paid to a clearing account off-station. In Tessaly."),
    DACE("I've filed that observation four times. You're the first person who has asked to read it.")],{gives:['rebate-filing']}),
   {id:'return',kind:'flight',stage:'dock',place:'high-quay',label:'Return to the High Quay Skyport.'},
   talk('syn','high-quay-receiver','Bring the contract, the bond record and the registrar\'s observation to Syn-7 at the High Quay freight terminal.',[
    SYN('So the shortage is in a warehouse. Sealed, insured and argued over by one desk wearing two names.'),
    SYN('They take the ships. They buy what survives. They lock it away and sell both our peoples a contract to get it back. I have read scripture less carefully constructed.'),
    SYN("Wynn Adaro cannot wait for a tribunal. Neither can the settlement's clinic. But a bond is paper, and paper can be answered with paper. I will file against it. So, I am told, will Edda Marsh."),
    SYN('The money leaves this system for Tessaly. That is beyond my reach. You know people there. Here is your 1,000.')],{holds:['rhett-contract','bay14','rebate-filing']})],
  unlocks:[{kind:'flag',id:'scarcity',value:true,when:'wynn'}]};

 // ------------------------------------------------------------------------------------------------ 021
 const M021={...base,id:ID.m21,number:21,title:'Unholy Profits',category:'Investigation · NeoChinatown',giver:'high-quay-receiver',
  description:'The money leaves Stale for a clearing account in Tessaly, and the clearances on the dead ships are Tessaly lane numbers. Take what you have to the people you trust there.',
  start:after(ID.m20,'high-quay-receiver','SYN-7 // HIGH QUAY RECEIVING','The clearing account is in Tessaly, and so is whoever issued those clearances. You have friends there who read ledgers for a living. Take them what we have. I will pay 1,200 for whatever comes back.'),
  offer:[],rewards:1200,
  evidence:[
   doc('fish-trace','Fish\'s trace — the clearing account','TRACE OF THE STORAGE REBATE AND GREYWATER\'S FEES (Fish, Milked)\n1. The money lands in a clearing house in the Corporate District, NeoChinatown.\n2. From there it splits. One third goes to a holding company that exists on paper only.\n3. One signatory of that holding company also signs for a parts supplier to Veyra Dynamics. Fish: "That proves they share an accountant. It does not prove anything else."\n4. Clearance TL-7741 is genuine. It was issued. Someone with access to the lane registry is selling real numbers. Who, the trace cannot say.',{category:'financial',source:'Fish, intel broker',where:'Milked, NeoChinatown'})],
  objectives:[
   talk('fish','milked-fish','Fly to NeoChinatown in the Tessaly System and bring the Crosspoint records to Fish in her office at Milked, Far South.',[
    FISH('Greywater Forwarding. Stale Provident Supply. Two names, one desk. Cute. Give me the clearing account.'),
    FISH('It lands in a clearing house in the Corporate District. From there it splits. A third goes to a holding company that exists on paper only. I have seen that paper before.'),
    FISH('One signatory on that holding company also signs for a parts supplier to Veyra Dynamics. Before you get excited: that proves they share an accountant. It does not prove anything else. I sell facts, not feelings.'),
    FISH("The clearance numbers are the part that should worry you. TL-7741 is real. It was issued. Somebody with access to the lane registry is selling genuine numbers. I can't see who. That door doesn't open for me."),
    FISH("Take it to Admin. He'll tell you to be careful. For once he'll be right.")],{gives:['fish-trace']}),
   talk('admin','admin','Take Fish\'s trace to Admin at the store counter in The Darknet District.',[
    A("Fish sent it over. I've read it twice."),
    A("The Function controls the shipping lanes. That's not a secret, it's the business model. So a lane clearance is theirs to issue, and somebody inside that machine is selling its stamps to a mailbox in Stale."),
    A("One clerk or a whole floor, I can't tell you. And I'd be careful about the difference. Accuse a clerk and you've got a scandal. Accuse The Function and you've got a stop order with your name on it."),
    A("You remember Halden Reyes. I told you he had ties to an arms dealer who works closely with The Function. What was in that freighter's second hold?"),
    YOU('Resonance cores. Hardware that carries a mind.'),
    A("Hardware that thinks for itself. I can name a man who'd pay for that and never ask where it came from. I can't prove he's the buyer. Don't write it down as if I can."),
    A("Here's what you actually have: a fake broker, a real clearance and money landing in the Corporate District. That's enough to get you hurt and not enough to convict anyone. Keep it close.")],{holds:['fish-trace']}),
   {id:'iris-call',kind:'call',via:'comms',delay:6,label:'Receive Iris\'s call on the V1.',say:[
    IRIS('I have reviewed the clearance numbers you carried in.'),
    IRIS('They are valid. They were issued through the correct system, by an authorized terminal, during working hours. That is the problem.'),
    IRIS('Whoever is doing this has not broken into anything. They were let in. I recommend you assume they can also see where you fly.')]},
   {id:'return',kind:'flight',stage:'dock',place:'high-quay',label:'Return to the Stale System and dock at the High Quay Skyport.'},
   talk('syn','high-quay-receiver','Tell Syn-7 what Fish and Admin found.',[
    SYN('A real clearance, sold from inside Tessaly. And a buyer nobody can name.'),
    SYN('Then The Function did not do this. Someone who works within it did, which is a different sentence, and I intend to keep the two apart until I am shown otherwise.'),
    SYN('I had hoped you would return with a face. You have returned with a door that does not open. It is still more than I had. Here is your 1,200.'),
    SYN("Your android's warning troubles me most. If they can see where ships fly, I would like to know how.")],{holds:['fish-trace']})],
  unlocks:[]};

 // ------------------------------------------------------------------------------------------------ 022
 const M022={...base,id:ID.m22,number:22,title:'Eyes in the Void',category:'Investigation · Relay 09',giver:'admin',
  description:'Somebody knew where four freighters would be. Admin thinks the answer is hanging off the relay on the Stale lane. Go quietly, and find out what is listening.',
  start:after(ID.m21,'admin','ADMIN','Been thinking about how they find the ships. Nobody tails a freighter across a system. Call me when you\'re back in Stale. And don\'t use the ship\'s radio to do it.'),
  offer:[],rewards:1300,
  evidence:[
   doc('relay-survey','Survey — Relay 09','RELAY 09 · Stale traffic repeater · registered to Skyport control\nA second antenna array is bolted to the mast. It is not on the registry drawing.',{category:'intelligence',source:'Your ship\'s scanner',where:'Relay 09, Stale System'}),
   doc('tap-found','Identification — unregistered receiver','A receiver the size of a cargo pod, painted to match the dark, holding station off Relay 09.\nIt answers no hail and shows on no active sweep. It can only be heard by a ship that is itself running dark.\nIt hears every transponder that passes the relay and sends the list on a narrow beam, out of the system.',{category:'intelligence',source:'Your ship\'s scanner, passive',where:'Relay 09, Stale System'}),
   doc('relay-log','Traffic log — Relay 09 (copy)','RELAY 09 · TRAFFIC LOG (copied)\nEvery hull that passes is logged: registry, heading, time. That is the relay\'s job.\nA second process copies each entry to the unregistered array as it is written.\nIt was installed fourteen months ago, during a maintenance visit the Skyport has no record of ordering.',{category:'comms-log',source:'Copied from Relay 09',where:'Relay 09, Stale System'}),
   doc('tap-memory','Memory core — the unregistered receiver','MEMORY CORE · UNREGISTERED RECEIVER\nTwo feeds are merged here.\n1. Relay 09\'s own traffic log, copied as it is written.\n2. WarFlying sighting reports for the Stale lanes, bought in bulk from a leaderboard reseller. Thousands of sightings a week, each one harmless.\nMerged, they give a position and heading for every freighter in the system, good to within the hour.\n\nTagged for forwarding, last ninety days:\nPLAIN DEALER · ALDERSGATE · SECOND HARVEST · LATTICE WREN\n\nThe merged feed leaves on a narrow beam. Bearing: out of the system, toward Cantor.',{category:'intelligence',source:'Pulled from the unregistered receiver',where:'Relay 09, Stale System'}),
   doc('b22-note','Note from Iris — Relay 09','Iris checked whether Relay 09 recorded your visit. Her finding is on your V1.',{category:'intelligence',source:'Iris',where:'V1'})],
  objectives:[
   {id:'admin-call',kind:'call',via:'comms',delay:4,label:'Receive Admin\'s call on the V1.',say:[
    A('You know how I feel about WarFlying. Every pilot with a scanner, logging every signal they pass, for points.'),
    A("They're sightings, not a live tracking beacon. But give someone enough sightings and they can start making educated guesses."),
    A("A freighter's route stays secret for about as long as it takes forty hobbyists to fly past it. Somebody is collecting what they log, and collecting needs a place. In Stale, every signal in the lane goes through Relay 09."),
    A("I've put it on your chart. Kill your radar before you get close. GO DARK. If something out there is listening, I'd rather it didn't hear you coming.")]},
   {id:'fly',kind:'flight',stage:'jump',place:'stale-relay-09',label:'Travel to Relay 09: board your ship, select Relay 09 on the V1 Map, align and hold the warp control.'},
   copy('survey','relay-survey','Examine the relay. Press GO DARK, then V to listen. Close to within 250 metres of the relay and listen again to identify it. (An active sweep works too, but the relay will hear it.)'),
   copy('tap','tap-found','Something else is out here. Stay dark and listen close to the relay: a quiet contact answers only to a ship that is itself running dark. Close on it and listen again.'),
   copy('log','relay-log','Examine the communications records: bring your ship to within 45 metres of Relay 09, slow down and hold V to copy its traffic log. Copy it dark, or the relay records your transponder.'),
   copy('memory','tap-memory','Recover the evidence: bring your ship to within 45 metres of the unregistered receiver, slow down and hold V to pull its memory core.'),
   {id:'report',kind:'report',npc:'admin',evidence:['relay-log','tap-memory'],via:'comms',label:'Send the traffic log and the memory core to Admin (V1 Mission Log: REPORT TO ADMIN).',say:[
    A('There it is. Nobody hacked WarFlying. They bought it. Every one of those sightings was handed over by a pilot who thought it was a game.'),
    A('A single sighting means nothing. Merge a few thousand with a relay log and you can meet a freighter anywhere on its route with your transponder off.'),
    A("Information is a currency. WarFlying participants just haven't figured out who's getting rich. Now you've got a list of four ships that says what it bought."),
    A("Leave the receiver where it is. Pull it and they'll know. Take the memory to your Communion friend and your farmers. And buy a Scrambler, would you.")]},
   copy('iris','b22-note','Wait for Iris\'s note about your visit to the relay.'),
   {id:'return',kind:'flight',stage:'dock',place:'high-quay',label:'Return to the High Quay Skyport.'},
   talk('syn','high-quay-receiver','Bring the memory core to Syn-7 at the High Quay freight terminal.',[
    SYN('Four ships on a list, two of each faith, and a beam pointing out of the system toward Cantor. Toward my home.'),
    SYN('I had prepared myself to learn that the Order was hunting our freighters. I had not prepared myself to learn that our own pilots were selling the hunters a map, one sighting at a time, for a place on a leaderboard.'),
    SYN('Edda Marsh must see this. Her dead are on the same list as mine. Here is your 1,300.')],{holds:['tap-memory']})],
  unlocks:[{kind:'location',id:'stale-relay-09',when:'admin-call'}]};

 // ------------------------------------------------------------------------------------------------ 023
 const M023={...base,id:ID.m23,number:23,title:'No Innocent Cargo',category:'Decision · High Quay',giver:'oren-slate',
  description:'A High Quay freight broker has been handed a Greywater consignment for Haven\'s Reach, and it is lighter than its manifest says. He has held it in your name. Look inside before anyone carries it anywhere.',
  start:{how:'person'},
  offer:[
   OREN("You're the pilot who's been asking about Greywater. Don't look surprised. I broker freight. Knowing who asks about what is most of the job."),
   OREN("A Greywater consignment came across my desk this morning. Agricultural spares, one sealed case, for Haven's Reach. They want an independent pilot, and they're paying 700 for a load you could carry under one arm."),
   OREN("I should take the fee and not think about it. Instead I've put the manifest on the Skyport terminal and had the case held at the cargo desk in your name. It's lighter than spares. Go and look before you carry it anywhere.")],
  rewards:1000,
  evidence:[
   {id:'hq2307',title:'Customs record — HQ-2307',kind:'document',category:'manifest',source:HQ,where:'High Quay Skyport',terminal:'hq-skyport-cargo',
    record:{consignment:'HQ-2307',cargo:'Agricultural spares',quantity:1,unit:'case',expectedKg:74,scannedKg:21,origin:'Crosspoint',destination:"Haven's Reach, store 6",operator:'Independent pilot',broker:'Greywater Forwarding',authorization:GW_CLEAR,customs:'Cleared',inspection:'Not inspected: cleared in advance',state:'falsified'}},
   doc('seen-case','Contents of case HQ-2307','The case is foam-lined. Inside are three resonance cores, each with a Communion sanctuary seal. Their serials match three of the cases missing from consignment HQ-2291.\n\nUnder the foam is a printed slip:\nSTORE 6, HAVEN\'S REACH. HOLD FOR COLLECTION.\n\nA second slip is addressed to the Communion Sanctuary, High Quay, and dated four days from now:\n"Your stolen cores are in store 6 at Haven\'s Reach. Ask the Order how they got there."',{category:'intelligence',source:'Seen for yourself',where:'High Quay Skyport cargo desk'}),
   doc('d23-choice','Your decision — case HQ-2307','What you did with the three stolen resonance cores is recorded on your V1. Whatever you chose, the customs record and what you saw inside the case stay with you as evidence.',{category:'document',source:'Your own record',where:'V1'})],
  objectives:[
   copy('manifest','hq2307','Read the manifest: at the High Quay Skyport cargo desk open consignment HQ-2307 on the MANIFEST TERMINAL and save it to your V1.',{terminal:'hq-skyport-cargo'}),
   copy('open','seen-case','Inspect the shipment: open the held case beside the cargo desk (CASE HQ-2307 · OPEN IT).'),
   copy('decide','d23-choice','Decide what to do with the case: press the yellow DECISION button on screen and choose.'),
   talk('oren','oren-slate','Tell Oren Slate what you did, at his usual place in High Quay.',[
    OREN("Whatever you did with it, you did it knowing what it was. That's more than Greywater wanted from you."),
    OREN("They asked for an independent pilot. Someone with no faith and no employer, who could be blamed by both. I'd think about why your name came up."),
    OREN("Your fee from me is 1,000. I'd rather pay for the truth than be paid for the other thing.")])],
  unlocks:[]};

 // ------------------------------------------------------------------------------------------------ 024
 const M024={...base,id:ID.m24,number:24,title:'Divided Loyalties',category:'Decision · The Stale System',giver:'high-quay-receiver',
  description:'You hold the only complete account: the recorder, the Crosspoint records, the trace from Tessaly and the receiver\'s memory. Both faiths have asked for it. Decide who receives it.',
  start:after(ID.m23,'high-quay-receiver','SYN-7 // HIGH QUAY RECEIVING','Edda Marsh and I have each asked you for the whole file. Nobody else holds all of it. Come and tell me what you intend. I will not instruct you.'),
  offer:[],rewards:800,
  evidence:[doc('d24-choice','Your decision — who received the evidence','Who you gave the complete file to is recorded on your V1.',{category:'document',source:'Your own record',where:'V1'})],
  objectives:[
   talk('syn','high-quay-receiver','Speak with Syn-7 at the High Quay freight terminal.',[
    SYN('You hold the only complete account of this. I hold pieces. So does Edda Marsh. So, I gather, do your friends in Tessaly.'),
    SYN('I will tell you plainly what I would do with it. I would take it to the council in Cantor, and there are members of that council who would use it to demand escorts, inspections and an end to trade with the Order. They would not be lying. They would be choosing which true things to say.'),
    SYN('I do not instruct you. It was your ship that went to the lane. Speak with the steward before you decide. I would, in your place.')]),
   talk('edda','edda-marsh',"Speak with Edda Marsh at Haven's Reach.",[
    EDDA("He told you what his council would do with it. I'll give you the same honesty. There are people in Garro who'd read that file and see one thing: a beam pointing at Cantor."),
    EDDA("They wouldn't mention the Wren. They wouldn't mention that our own shippers took Greywater's money. They'd say the Communion is hunting grain ships, and they'd be believed."),
    EDDA("I want it, because fourteen families are owed an answer. I'm also telling you what happens to it once it leaves my hands. You'll not get that from a broker.")]),
   copy('decide','d24-choice','Decide who receives the evidence: press the yellow DECISION button on screen and choose.'),
   talk('close','high-quay-receiver','Return to Syn-7 at the High Quay freight terminal.',[
    SYN('It is done, then. I will not tell you whether I would have chosen as you did. I was not the one who had to.'),
    SYN('Whatever follows, you were asked to find the truth and you found it. Here is your 800.')])],
  unlocks:[]};

 // ------------------------------------------------------------------------------------------------ 025
 const M025={...base,id:ID.m25,number:25,title:'Beyond Neutrality',category:'Chapter end · The Stale System',giver:'high-quay-receiver',
  description:'Crosspoint has ruled on the bond. Some of this is finished and most of it is not. Syn-7 has one more thing from the receiver\'s memory, held back until now.',
  start:after(ID.m24,'high-quay-receiver','SYN-7 // HIGH QUAY RECEIVING','Crosspoint has ruled on the bond. Come to the freight terminal. There is also something in the receiver\'s memory that I did not tell you.'),
  offer:[],rewards:1500,
  evidence:[doc('b25-word','What became of the evidence','What followed from your decision about the evidence is recorded on your V1, as Syn-7 told it.',{category:'document',source:'Syn-7',where:FT})],
  objectives:[
   talk('bond','high-quay-receiver','Speak with Syn-7 at the High Quay freight terminal.',[
    SYN('Crosspoint has suspended Greywater Forwarding and Stale Provident Supply. With no party left to dispute it, the bond on bay fourteen lapsed this morning. The grain is moving. So are the dressings.'),
    SYN('Nobody came to the desk to object. Nobody was ever at the desk. The clearance seller in Tessaly has not been found. Neither has the ship without a transponder. I want you to understand how little we have actually ended.'),
    SYN('Prices will come down. That is what you have done, in the plainest terms. Wynn Adaro asked me to say that the bread is the right size again.')]),
   copy('word','b25-word','Hear what became of the evidence you handed over.'),
   talk('edda','edda-marsh',"Speak with Edda Marsh at Haven's Reach.",[
    EDDA("Bay fourteen's open. We had antibiotics on the exchange this morning at something like a sane price. The girl two doors from Jonah will keep her hand."),
    EDDA("I've written to a man in Garro. Marcus Vale, at Holdfast. He runs supply there and he's no fool about paperwork. If you ever carry freight that way, give him my name. He'll deal straight with you."),
    EDDA("And tell your Syn-7 the seed arrived. That will be understood. It means I'm in debt to a Communion warehouse, and I don't care for it, and I'll pay it.")]),
   talk('nexus','high-quay-receiver','Return to Syn-7 at the High Quay freight terminal.',[
    SYN('For my part: Dr. Elara Voss, at the Vigil in Cantor. She coordinates research logistics, and she will want to hear from the pilot who found the Wren. I have told her to expect you, some day.'),
    SYN("Now the thing I held back. The receiver's beam points toward Cantor. I had the bearing refined. It does not end at the Vigil, or at any station. It ends on the surface of the Nexus."),
    SYN('In a district that has drawn no power since the pulse. I have the survey. There is nothing there to receive a signal. And yet for fourteen months, something there has been receiving this one.'),
    SYN('I will not tell you what I hope it is. I will tell you only that I do not know, and that I have stopped sleeping well.'),
    SYN('The surface is closed to outside pilots, and I cannot change that today. When it opens, I would ask you to go and look, on behalf of both of us. Here is your 1,500. You have earned a great deal more than I am able to pay.')])],
  unlocks:[{kind:'flag',id:'scarcityEased',value:true,when:'bond'},{kind:'location',id:'holdfast',when:'edda'},{kind:'location',id:'vigil',when:'nexus'}]};

 /* DECISIONS: a step that copies one of these evidence ids waits for the player to choose (faith-places.js shows the yellow DECISION button).
    Each option: what is kept (one short story flag), what is gained (credits; standing with a faction or a person: gains only, never a loss,
    per the owner: "Do not introduce automatic faction reputation penalties"), and what is said or shown once it is chosen. */
 const NOTE=t=>({who:'',text:t,note:true});
 const DECISIONS={
  'd23-choice':{flag:'fp23',title:'CASE HQ-2307 · THREE STOLEN RESONANCE CORES',prompt:'Three stolen resonance cores, addressed to a store at Haven\'s Reach, with a note ready to tell the Communion where to find them. The customs record and what you saw are already saved as evidence, whatever you choose.',options:[
   {id:'returned',label:'Return the cores to Syn-7',standing:{communion:5},say:[SYN('Three of the twelve. With sanctuary seals intact. Halcyon-12 can fit three of the eleven who are waiting. I will let the clinic choose which three. I am glad it is not my decision.'),SYN('You could have been paid to carry these somewhere else. I am aware of it.')]},
   {id:'warned',label:"Take the case to Edda Marsh and show her what was meant for her settlement",standing:{'natural-order':5},say:[EDDA("So that's what store six was for. Four days from now there'd have been a Communion crowd at my gate, and they'd have been right about what was in the shed."),EDDA("They're not ours and I'll not keep them a night. They go to the High Quay sanctuary under the settlement's own seal, with a letter saying how they came here. Let your Lumen-4 sign for them in daylight.")]},
   {id:'reported',label:'Report the shipment to Skyport customs',say:[NOTE('Customs impounds the case as evidence in an open inquiry. The cores are out of Greywater\'s reach. They are also in a locker, and the clinic\'s patients are still waiting.')]},
   {id:'delivered',label:"Complete the delivery to store 6 and collect Greywater's 700",credits:700,say:[NOTE("You leave the case in store 6 at Haven's Reach. The fee clears within the hour. Whatever was planned for four days from now is still planned.")]}]},
  'd24-choice':{flag:'fp24',title:'WHO RECEIVES THE EVIDENCE?',prompt:'The flight recorder, the Crosspoint records, the trace from Tessaly and the receiver\'s memory. You keep your own copy whatever you choose.',options:[
   {id:'both',label:'Give the complete file to Syn-7 and Edda Marsh together',standing:{communion:5,'natural-order':5},say:[SYN('The same pages, to both of us, at the same table. Neither council will be able to claim it saw something the other did not.'),EDDA("It won't make them trust each other. It might make them distrust the same people for once. I'll take that.")]},
   {id:'communion',label:'Give the complete file to Syn-7, for the Communion',standing:{communion:10},say:[SYN('Then it goes to Cantor under my name. I will argue for the whole of it to be read, not the convenient half. I do not promise to win that argument.')]},
   {id:'order',label:'Give the complete file to Edda Marsh, for the Natural Order',standing:{'natural-order':10},say:[EDDA("Then I'll carry it to Garro myself. All of it, the parts that shame us included. If they only want the half that blames Cantor, they'll have to take it out of my hands.")]},
   {id:'fish',label:'Sell the file to Fish and let her decide who can afford the truth',credits:600,say:[FISH("I'll hold it. I'll sell pieces to people who can do something with them, and I'll tell you who bought. Both of your friends will hear about it eventually. From someone else, and later.")]},
   {id:'admin',label:'Give it to Admin for safekeeping, and tell neither faith yet',standing:{admin:5},say:[A("I'll lock it up. Nobody gets blamed for anything this week, which is the upside. Fourteen families and a clinic full of patients keep waiting, which is the cost. Your call. You made it.")]}]}};
 /* BEATS: a step that copies one of these evidence ids plays the lines that fit what the player did earlier, then completes by itself. `by` is the
    story flag read; `else` is used when it has no listed value. */
 const BEATS={
  'b22-note':{by:'r09Seen',lines:{true:[IRIS('Relay 09 recorded your transponder at the moment its log was copied.'),IRIS('Whoever reads that feed now knows your ship was there. I have noted it. I recommend you do the same.')]},else:[IRIS('I have checked the feed you recovered. Relay 09 has no record of your visit.'),IRIS('Running dark was the correct decision.')]},
  'b25-word':{by:'fp24',lines:{
    communion:[SYN('The council in Cantor has read the file. It voted for escorts and against an embargo, by a margin I would describe as narrow.'),SYN('Edda Marsh has written to me to say that Garro heard of it from our announcement. She was not pleased. She wrote anyway.')],
    order:[SYN('Edda Marsh took the file to Garro, as she said she would. The Order has published all of it, including the pages that embarrass its own shippers.'),SYN('I learned what was in my own evidence from a Natural Order broadsheet. I find I respect that more than I enjoy it.')],
    both:[SYN('Both councils have the same pages. Each has accused the other of nothing, publicly, for eleven days.'),SYN('I am told this is the longest such interval since the pulse.')],
    fish:[SYN('Pieces of your file have begun to surface. A page in Cantor. Two in Garro. Each buyer has the part that suits them.'),SYN('Your broker friend has been even-handed, in the sense that she has overcharged everyone.')],
    admin:[SYN('Nothing has been published. Neither council knows what you know. I confess the quiet has been useful.'),SYN('I also sat with a clinic patient yesterday who asked me why nobody is being blamed, and I had nothing to give her.')]},
   else:[SYN('Nothing has been published. Neither council knows what you know.')]}};
 const STANDING_FACTIONS=['communion','natural-order'];
 /* Apply a decision to a save. Once only: a second call changes nothing. Returns {ok, option} or {ok:false, reason}. */
 function decide(s,id,optionId){const D=DECISIONS[id];if(!D)return {ok:false,reason:'unknown'};const o=D.options.find(x=>x.id===optionId);if(!o)return {ok:false,reason:'option'};
  if(!s.story)s.story={};if(!s.story.flags)s.story.flags={};const f=s.story.flags;if(f[D.flag])return {ok:false,reason:'decided',chose:f[D.flag]};f[D.flag]=o.id;
  if(o.credits)s.credits=Math.min(1e8,(s.credits|0)+o.credits);
  for(const [k,n] of Object.entries(o.standing||{})){if(STANDING_FACTIONS.includes(k)){if(!s.progression)s.progression={};if(!s.progression.reputation)s.progression.reputation={};s.progression.reputation[k]=Math.max(-100,Math.min(100,(s.progression.reputation[k]|0)+n));}
   else{if(!s.story.relationships)s.story.relationships={};s.story.relationships[k]=Math.max(-100,Math.min(100,(s.story.relationships[k]|0)+n));}}
  return {ok:true,option:o};}
 function beat(s,id){const Bt=BEATS[id];if(!Bt)return null;const v=((s&&s.story&&s.story.flags)||{})[Bt.by];return Bt.lines[String(v)]||Bt.else;}
 const MISSIONS=[M017,M018,M019,M020,M021,M022,M023,M024,M025];
 return {ID,MISSIONS,DECISIONS,BEATS,decide,beat,GW_CLEAR};
});
