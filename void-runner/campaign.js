/* Campaign rules are independent of rendering so rewards and saves can be tested. */
(function (root) {
  'use strict';
  const content = typeof module !== 'undefined' ? require('./content.js') : root.VoidContent;
  const S = typeof module !== 'undefined' ? require('./ships.js') : root.VoidShips;
  const Warp = typeof module !== 'undefined' ? require('./warp.js') : root.VoidWarp;
  const B = (typeof module !== 'undefined' ? require('./balance.js') : root.VoidBalance).values;
  const Story=typeof module!=='undefined'?require('./story.js'):root.VoidStory;
  const P=typeof module!=='undefined'?require('./progression.js'):root.VoidProgression;
  const U=typeof module!=='undefined'?require('./universe.js'):root.VoidUniverse;
  const Missions=typeof module!=='undefined'?require('./mission-log.js'):root.VoidMissions;
  const Nav=()=>typeof module!=='undefined'?require('./nav-coords.js'):root.VoidNav;   // flight-map coordinates: route-only until Rook sends them (nav-coords.js)
  const RC=typeof module!=='undefined'?require('./rook-cargo-jobs.js'):root.VoidRookCargoJobs;   // Rook's cargo jobs: data the owner can edit (rook-cargo-jobs.js)
  const RG=typeof module!=='undefined'?require('./rook-cargo-gen.js'):root.VoidRookCargoGen;   // Rook's procedural District board (rook-cargo-gen.js)
  const Ord=()=>typeof module!=='undefined'?require('./ordnance.js'):root.VoidOrdnance;   // missiles M1 / M2, the launcher and the Ship Loadout app that come with a ship
  const WarFlying=typeof module!=='undefined'?require('./warflying.js'):root.VoidWarFlying;const Relay=typeof module!=='undefined'?require('./relay.js'):root.VoidRelay;
  const stations=Story.content.locations;for(const [id,def] of Object.entries(U.locations))stations[id]={...stations[id],...def};
  const contracts = [
    { id: 'medicine', name: 'Cold chain', cargo: 'Refrigerated clinic supplies', legal: true, destination: 'kepler', reward: 650, enemies: 8, tier: 1, duration: 38, contact: 'Dr. Sol', briefing: 'Our clinics need these before the next shift. Keep the containers intact. Raider activity has increased along the route.' },
    { id: 'ghost', name: 'Ghost hardware', cargo: 'Unlicensed neural processors', legal: false, destination: 'rusthaven', reward: 1000, enemies: 12, tier: 2, duration: 45, contact: 'Iona Vale', briefing: 'The people buying these cannot afford corporate leases on their own minds. Expect armored interceptors. Upgrade before you leave.' },
    { id: 'foundry', name: 'A debt in steel', cargo: 'Restricted fabrication cores', legal: false, destination: 'foundry', reward: 1500, enemies: 16, tier: 3, duration: 52, contact: 'Rook', briefing: 'The Foundry is building something the corporations would rather stay broken. A gunship guards the approach. Bring armor and a better reactor.' }
  ];
  const upgrades = {
    guns: { name: 'Pulse cannons', description: 'More damage and a faster firing cycle.', prices: [350, 700, 1200] },
    armor: { name: 'Hull plating', get description(){return 'Adds '+B.hullPerTier+' hull integrity per tier.';}, prices: [300, 600, 1000] },
    engines: { name: 'Vector thrusters', description: 'Faster movement and more responsive handling.', prices: [250, 500, 900] },
    shields: { name: 'Deflector shield', get description(){return B.shieldPerTier+' shield capacity per tier. Regenerates '+B.shieldRechargeRate+' per second after '+B.shieldRechargeDelay+' seconds without a hit.';}, prices: [300, 650, 1000] }
  };
  // The District's faction deliveries (the owner's docs 05/06). Delivering the cargo and collecting
  // payment from Iris at The Darknet District are separate steps. Progress lives in story.flags.
  const factionDeliveries={
    communion:{id:'communion-delivery',faction:'communion',flag:'communionDelivery',name:'Communion delivery',cargo:'Advanced electronics and research equipment',legal:true,destination:'vigil',payment:1200,reward:1200,enemies:3,tier:1,duration:40,contact:'Admin',recipient:'elara',briefing:'Advanced electronics and research equipment for Dr. Elara Voss at The Vigil, Cantor System. Payment is collected at The Darknet District.'},
    'natural-order':{id:'order-delivery',faction:'natural-order',flag:'orderDelivery',name:'Natural Order delivery',cargo:'Mechanical components and industrial supplies',legal:true,destination:'holdfast',payment:1200,reward:1200,enemies:3,tier:1,duration:40,contact:'Admin',recipient:'marcus',briefing:'Mechanical components and industrial supplies for Marcus Vale at Holdfast, Garrow System. Payment is collected at The Darknet District.'}
  };
  const factionList=Object.values(factionDeliveries);
  // Iris's follow-up contracts (design doc 09), offered once both introductory deliveries are paid.
  // Same deliver-then-collect flow; both stay available independently.
  const supplyDeliveries={
    communion:{id:'communion-supply',faction:'communion',kind:'supply',flag:'communionSupply',name:'Communion supply contract',cargo:'Advanced processing modules, high-precision sensor assemblies and specialized research electronics',legal:true,destination:'vigil',payment:1500,reward:1500,enemies:3,tier:1,duration:40,contact:'Iris',recipient:'elara',briefing:'Specialized processing modules, sensor components and research hardware for Dr. Elara Voss at The Vigil, Cantor System. Payment is collected at The Darknet District.'},
    'natural-order':{id:'order-supply',faction:'natural-order',kind:'supply',flag:'orderSupply',name:'Natural Order supply contract',cargo:'Industrial control assemblies, heavy-duty mechanical components, and replacement machinery and repair equipment',legal:true,destination:'holdfast',payment:1500,reward:1500,enemies:3,tier:1,duration:40,contact:'Iris',recipient:'marcus',briefing:'Industrial control assemblies, replacement machinery and heavy-duty mechanical components for Marcus Vale at Holdfast, Garrow System. Payment is collected at The Darknet District.'}
  };
  const supplyList=Object.values(supplyDeliveries),payable=[...factionList,...supplyList];
  // Homeworld missions are placeholders until the owner designs them: they can be offered and
  // accepted, but have no destination, objectives or rewards and never complete.
  const originMissions={communion:{id:'communion-origin-mission-01',faction:'communion',flag:'communionOrigin',giver:'elara'},'natural-order':{id:'natural-order-origin-mission-01',faction:'natural-order',flag:'orderOrigin',giver:'marcus'}};
  // Homeworlds (design doc 10). Elara and Marcus send a shipment down to their homeworld; Kess and
  // Mercer receive it, then offer optional work paid with a faction ship module. Origin stages:
  // offered -> accepted (agreed) -> loaded (cargo aboard) -> delivered. Work: offered -> accepted -> complete.
  const homeworlds={
    communion:{planet:'nexus',reward:'communion-scanner',earned:'communionScanner',
      contract:{id:'communion-origin-mission-01',faction:'communion',kind:'origin',name:'Delivery to The Nexus',cargo:'Recovery supplies for The Nexus',legal:true,destination:'nexus',reward:0,enemies:0,tier:0,duration:30,contact:'Dr. Elara Voss',recipient:'kess',briefing:'Dr. Elara Voss\'s shipment for Dr. Adrian Kess on The Nexus.'},
      work:{id:'communion-restoration-01',flag:'communionWork',steps:{'nexus-depot':['nexusSupplies','todo','carrying','supplies-collect'],'nexus-aid':['nexusSupplies','carrying','done','supplies'],'nexus-relay':['nexusRepair','todo','done','repair'],'nexus-power':['nexusPower','todo','done','power']}}},
    'natural-order':{planet:'order-homeworld',reward:'order-thrusters',earned:'orderThrusters',
      contract:{id:'natural-order-origin-mission-01',faction:'natural-order',kind:'origin',name:'Delivery to the Natural Order Homeworld',cargo:'Supplies for the Natural Order homeworld',legal:true,destination:'order-homeworld',reward:0,enemies:0,tier:0,duration:30,contact:'Marcus Vale',recipient:'mercer',briefing:'Marcus Vale\'s shipment for Daniel Mercer on the Natural Order homeworld.'},
      work:{id:'natural-order-agriculture-01',flag:'orderWork',steps:{'order-depot':['orderEquipment','todo','carrying','equipment-collect'],'order-farm':['orderEquipment','carrying','done','equipment'],'order-granary':['orderFood','todo','carrying','food-collect'],'order-market':['orderFood','carrying','done','food'],'order-workshop':['orderSolar','todo','carrying','solar-collect'],'order-solar':['orderSolar','carrying','done','solar']}}}
  };
  const homeContracts=Object.values(homeworlds).map(h=>h.contract);
  const stageOf=(s,d)=>{const v=s.story?.flags?.[d.flag];return ['accepted','delivered','paid'].includes(v)?v:null;};
  function factionStage(s,faction){return factionDeliveries[faction]?stageOf(s,factionDeliveries[faction]):null;}
  function supplyStage(s,faction){return supplyDeliveries[faction]?stageOf(s,supplyDeliveries[faction]):null;}
  function supplyOffers(s){if(Missions.closed(s)||s.quest!=='open'||s.story?.flags?.factionsVisited!==true)return [];return Object.keys(supplyDeliveries).filter(id=>!supplyStage(s,id));}
  function acceptSupply(s,faction){
    const d=supplyDeliveries[faction];
    if(Missions.closed(s)||!d||s.contract||!supplyOffers(s).includes(faction))return false;
    if((s.progression?.cargo||[]).reduce((n,x)=>n+x.units,0)>=P.systems(s).cargo)return false;
    s.story.flags[d.flag]='accepted';s.destination=null;s.contract=d.id;U.discover(s,d.destination);Missions.acquire(s,d.id);Story.emit(s,'missionAccepted',d.id);return true;
  }
  function originState(s,faction){const v=s.story?.flags?.[originMissions[faction]?.flag];return ['offered','accepted','loaded','delivered'].includes(v)?v:null;}
  // Agreeing opens the homeworld and loads the shipment if the hold is free (otherwise it waits with the giver).
  function acceptOrigin(s,faction){const o=originMissions[faction];if(Missions.closed(s)||!o||originState(s,faction)!=='offered')return false;s.story.flags[o.flag]='accepted';Missions.acquire(s,o.id);U.discover(s,homeworlds[faction].planet);loadOrigin(s,faction);return true;}
  function loadOrigin(s,faction){
    const o=originMissions[faction],c=homeworlds[faction].contract;
    if(Missions.closed(s)||originState(s,faction)!=='accepted'||s.contract)return false;
    if((s.progression?.cargo||[]).reduce((n,x)=>n+x.units,0)>=P.systems(s).cargo)return false;
    s.story.flags[o.flag]='loaded';s.contract=c.id;s.destination=null;U.discover(s,c.destination);Missions.acquire(s,o.id);Missions.complete(s,o.id,'cargo');return true;
  }
  function deliverOrigin(s,faction){
    const o=originMissions[faction],h=homeworlds[faction];
    if(Missions.closed(s)||originState(s,faction)!=='loaded'||s.location!==h.planet)return false;
    if(s.contract===h.contract.id)s.contract=null;
    s.story.flags[o.flag]='delivered';if(!workState(s,faction))s.story.flags[h.work.flag]='offered';
    Missions.complete(s,o.id,'arrive');Missions.complete(s,o.id,'deliver');return true;
  }
  function workState(s,faction){const v=s.story?.flags?.[homeworlds[faction]?.work.flag];return ['offered','accepted','complete'].includes(v)?v:null;}
  function acceptWork(s,faction){
    const w=homeworlds[faction]?.work;if(Missions.closed(s)||!w||workState(s,faction)!=='offered')return false;
    s.story.flags[w.flag]='accepted';for(const [flag,from] of Object.values(w.steps))if(from==='todo')s.story.flags[flag]='todo';
    Missions.acquire(s,w.id);return true;
  }
  // One on-foot task step at its own interaction point; steps only move forward.
  function workStep(s,faction,action){
    const h=homeworlds[faction],step=h?.work.steps[action];
    if(Missions.closed(s)||!step||workState(s,faction)!=='accepted'||s.location!==h.planet||s.story.flags[step[0]]!==step[1])return false;
    s.story.flags[step[0]]=step[2];Missions.complete(s,h.work.id,step[3]);return true;
  }
  function workReady(s,faction){const w=homeworlds[faction]?.work;return workState(s,faction)==='accepted'&&Object.values(w.steps).every(([flag])=>s.story.flags[flag]==='done');}
  // Finishing the work pays the faction module once; it is installed at any hangar like other modules.
  function completeWork(s,faction){
    const h=homeworlds[faction];if(Missions.closed(s)||!workReady(s,faction)||s.location!==h.planet)return false;
    s.story.flags[h.work.flag]='complete';s.story.flags[h.earned]=true;
    const owned=s.progression.equipment.owned;if(!owned.includes(h.reward))owned.push(h.reward);
    Missions.complete(s,h.work.id,'return');return true;
  }
  // What each faction could notice on the player's ship, for future dialogue. No reactions yet.
  function factionEquipment(s){const installed=Object.values(s.progression?.equipment?.installed?.[s.activeShip]||{});
    return {scannerEarned:s.story?.flags?.communionScanner===true,scannerInstalled:installed.includes('communion-scanner'),thrustersEarned:s.story?.flags?.orderThrusters===true,thrustersInstalled:installed.includes('order-thrusters')};}
  // Admin offers both until one is taken; Iris offers the other once the first is paid.
  function factionOffers(s){
    if(Missions.closed(s)||s.quest!=='open'||!s.universe?.freeTravel||s.story?.flags?.metAdmin!==true)return [];
    const first=s.story.flags.factionFirst;
    if(!factionDeliveries[first])return Object.keys(factionDeliveries);
    if(factionStage(s,first)!=='paid')return [];
    return Object.keys(factionDeliveries).filter(id=>id!==first&&!factionStage(s,id));
  }
  function acceptFaction(s,faction){
    const d=factionDeliveries[faction];
    if(Missions.closed(s)||!d||s.contract||!factionOffers(s).includes(faction))return false;
    if((s.progression?.cargo||[]).reduce((n,x)=>n+x.units,0)>=P.systems(s).cargo)return false;
    const f=s.story.flags;f[d.flag]='accepted';if(!factionDeliveries[f.factionFirst])f.factionFirst=faction;
    s.destination=null;s.contract=d.id;U.discover(s,d.destination);Missions.acquire(s,d.id);Story.emit(s,'missionAccepted',d.id);return true;
  }
  // The recipient takes the cargo in person; payment waits for the District.
  // The recipient takes whichever of their faction's contracts is aboard; returns that contract.
  function deliverFaction(s,faction){
    if(Missions.closed(s))return false;
    const d=[factionDeliveries[faction],supplyDeliveries[faction]].find(x=>x&&stageOf(s,x)==='accepted'&&s.location===x.destination);
    if(!d)return false;
    if(s.contract===d.id)s.contract=null;
    s.story.flags[d.flag]='delivered';
    // Admin is "occupied" only while the first delivery's payment waits with Iris (doc 06).
    if(d.kind!=='supply'&&s.story.flags.factionFirst===faction)s.story.flags.adminOccupied=true;
    // A supply delivery opens the recipient's homeworld offer; it stays with them until taken.
    if(d.kind==='supply'&&!originState(s,faction))s.story.flags[originMissions[faction].flag]='offered';
    Missions.complete(s,d.id,'arrive');Missions.complete(s,d.id,'deliver');Story.emit(s,'factionDelivered',faction);return d;
  }
  // Each delivered contract is paid exactly once.
  function collectFactionPayment(s){
    if(Missions.closed(s))return [];
    const paid=[];
    for(const d of payable)if(stageOf(s,d)==='delivered'){s.story.flags[d.flag]='paid';s.credits+=d.payment;s.completed++;Missions.complete(s,d.id,'payment');paid.push(d);}
    if(paid.length)delete s.story.flags.adminOccupied;
    if(paid.length&&factionList.every(d=>factionStage(s,d.faction)==='paid'))s.story.flags.factionsVisited=true;
    return paid;
  }
  // Rook routes no freight into a faction system until the player has made Admin's delivery there.
  function heldForAdmin(s,system){const d=factionList.find(x=>U.system(x.destination)===system);return !!d&&!['delivered','paid'].includes(factionStage(s,d.faction));}
  // "Don't Ask Questions" (the owner's brief doc 11 §23): Admin's sealed cargo for Rook. Offered once the
  // first District delivery is paid and Admin is free. The run is trouble-free: no patrols, inspection,
  // confiscation or interdiction, and the contents are never revealed. Rook pays on handover at Meridian.
  // story.flags.sealedCargo: accepted -> delivered. ('seized' exists only in saves from PR #59; Admin offers again.)
  const sealedCargo={id:'admin-sealed-cargo-01',kind:'sealed',flag:'sealedCargo',name:'Don’t Ask Questions',cargo:'Sealed container (contents undisclosed)',legal:false,destination:'meridian',payment:1800,reward:1800,enemies:0,tier:0,duration:36,contact:'Admin',recipient:'rook',briefing:'A sealed container from Admin for Rook at Meridian. It stays sealed.'};
  function sealedStage(s){const v=s.story?.flags?.sealedCargo;return ['accepted','delivered','seized'].includes(v)?v:null;}
  function sealedOffered(s){const f=s.story?.flags||{};return !Missions.closed(s)&&s.quest==='open'&&s.universe?.freeTravel===true&&f.metAdmin===true&&f.adminOccupied!==true&&!!factionDeliveries[f.factionFirst]&&factionStage(s,f.factionFirst)==='paid'&&[null,'seized'].includes(sealedStage(s));}
  function acceptSealed(s){
    if(!sealedOffered(s)||s.contract)return false;
    if((s.progression?.cargo||[]).reduce((n,x)=>n+x.units,0)>=P.systems(s).cargo)return false;
    s.story.flags.sealedCargo='accepted';delete s.story.flags.sealedPatrol;
    s.destination=null;s.contract=sealedCargo.id;Missions.acquire(s,sealedCargo.id);Story.emit(s,'missionAccepted',sealedCargo.id);return true;
  }
  function sealedDeliverable(s){return !Missions.closed(s)&&sealedStage(s)==='accepted'&&s.location===sealedCargo.destination&&s.contract!==sealedCargo.id;}
  function deliverSealed(s){
    if(Missions.closed(s)||!sealedDeliverable(s))return false;
    s.story.flags.sealedCargo='delivered';s.credits+=sealedCargo.payment;s.completed++;
    if(!s.universe.completedObjectives.includes(sealedCargo.id))s.universe.completedObjectives.push(sealedCargo.id);
    Missions.complete(s,sealedCargo.id,'arrive');Missions.complete(s,sealedCargo.id,'deliver');Story.emit(s,'missionComplete',sealedCargo.id);return true;
  }
  const quests = ['inheritance', 'arrival', 'legal-offer', 'legal-run', 'return', 'illegal-offer', 'illegal-run', 'open'];
  // Rook's cargo network (editor brief stage 3, part 2). Rook keeps a small board of freight jobs at
  // Meridian. Each job states its cargo, hold space, destination, pay and where the pay is collected:
  //  - 'delivery': the receiving dock pays when the cargo is unloaded (the flight's reward);
  //  - 'rook': the receiver confirms the drop and Rook pays in person at Meridian, once.
  // Runs are numbered so the Mission Log keeps a separate entry, and a newly opened system gets the next run.
  // State (story.flags, which cloud saves accept): rookRuns (runs finished), rookJob (the job aboard),
  // rookRunTo (its destination), rookOwed ('run:credits' waiting with Rook), rookLog (recent history).
  const rookCargo=['Sealed reactor couplings','Med-gel canisters','Unmarked data cores','Hydroponic seed stock','Salvaged drive coils','Encrypted ledger drives','Coolant cells','Surplus targeting optics'];
  // The kinds of job, their pay and Rook's District board are data the owner can edit: rook-cargo-jobs.js.
  const rookJobs=RC.jobs;
  /* Rook's side missions in a District campaign (the owner, 20 Nov 2026): closed until the first delivery to Rook is done (story flag rook-first-delivery-done,
     set by the Awakening / First Cargo Delivery tree). An older campaign (open mission pool) keeps its board as before. */
  const rookOpen=s=>!Missions.closed(s)||!!Nav()?.rookDone(s);
  const rookShut=s=>!rookOpen(s);
  const rookRunBase={ id: 'rook-run', name: 'Rook freight run', cargo: 'Rook freight', legal: true, destination: 'meridian', reward: 500, enemies: 4, tier: 1, duration: 36, contact: 'Rook', briefing: 'Rook always has another crate that needs to be somewhere else.' };
  function rookRunNumber(s){return (Number.isSafeInteger(s.story?.flags?.rookRuns)?s.story.flags.rookRuns:0)+1;}
  // Rook runs no freight to Vesper or the faction homeworlds, nor into a system Admin's delivery hasn't opened.
  function rookPool(s){return Object.keys(U.locations).filter(id=>U.locations[id].type!=='arrival'&&!U.locations[id].placeholder&&!RC.never.includes(id)&&rookReachable(s,id));}
  /* One reachability rule for both of Rook's boards (the older routine board and the District board) and the server freight desk (void_runner_freight.py eligible):
     a known place, in a known system, whose warp marker (the system's hub) is known unless it is Meridian's own system, and not held by Admin's delivery.
     Low Quay (Stale System) follows it like every other place: offered once discovered, skipped while it is not (27 Nov 2026; it was on the never list). */
  function rookReachable(s,id){const u=s.universe||U.fresh(),known=u.discoveredLocations||[],sys=U.system(id);return Object.hasOwn(stations,id)&&known.includes(id)&&(u.discoveredSystems||[]).includes(sys)&&(sys===U.system('meridian')||known.includes(U.systems[sys]?.hub))&&!heldForAdmin(s,sys);}
  function rookRunTarget(s){
    const u=s.universe||U.fresh(),served=String(s.story?.flags?.rookSystems||'erebus').split(',');
    const fresh=(u.discoveredSystems||[]).find(id=>U.systems[id]&&!served.includes(id)&&U.systems[id].hub!==s.location&&rookReachable(s,U.systems[id].hub));
    if(fresh)return U.systems[fresh].hub;
    const pool=Object.keys(U.locations).filter(id=>U.locations[id].type!=='arrival'&&!U.locations[id].placeholder&&id!=='vesper'&&id!=='nexus'&&id!=='order-homeworld'&&id!==s.location&&rookReachable(s,id));
    return pool.length?pool[(rookRunNumber(s)-1)%pool.length]:'meridian';
  }
  // The board for the next run: one routine job at first, two from the second run, three from the fourth.
  // It depends only on the save (run count and known places), so reloading never rerolls it.
  function rookBoard(s){
    if(Missions.closed(s))return rookOpen(s)?districtBoard(s):[];
    const n=rookRunNumber(s),pool=rookPool(s),far=pool.filter(id=>U.system(id)!=='erebus'),extra=['long-haul','valuable','hazard','restricted'];
    const kinds=['routine',...(n>=2?[extra[(n-2)%4]]:[]),...(n>=4?[extra[(n-1)%4]]:[])].filter(k=>k!=='long-haul'||far.length);
    return kinds.map((kind,i)=>{
      const j=rookJobs[kind],list=j.far?far:pool,destination=kind==='routine'?rookRunTarget({...s,location:'meridian'}):list.length?list[(n+i)%list.length]:'kepler';
      return rookJobOffer(n,kind,destination);
    });
  }
  /* Rook's side-mission board in a District campaign (procedural since 21 Nov 2026, rook-cargo-gen.js): one job for each kind in rook-cargo-jobs.js districtBoard,
     each to a different reachable place (a known place in a known system whose warp marker is known, never Vesper, a homeworld or Meridian, nor a system Admin's
     delivery holds), with generated cargo, hold spaces (never more than the ship holds) and distance-based pay. Seeded by the player's story.flags.rookSeed and the
     run number, so a reload never rerolls it; each finished run brings a new board. */
  function districtPool(s){return rookPool(s);}
  function districtBoard(s){
    const n=rookRunNumber(s),served=String(s.story?.flags?.rookSystems||'erebus').split(','),capacity=P.systems(s).cargo;
    return RG.board({seed:RG.seedOf(s),number:n,kinds:[...new Set(RC.districtBoard)],pool:districtPool(s),capacity,served}).map(g=>({...rookJobOffer(n,g.kind,g.destination),cargo:g.cargo,units:g.units,payment:g.payment,title:g.title,weightKg:g.weightKg,procedural:true,side:true}));
  }
  function rookJobOffer(n,kind,destination){
    const j=rookJobs[kind],step=Math.min(n-1,RC.pay.steps);
    const region=U.threatBands[U.system(destination)]?.tier||0;
    const heat=Math.min(3,Math.floor(step/2));
    return {...rookRunBase,id:'rook-run-'+n,number:n,kind,label:j.label,name:'Rook freight run #'+n,cargo:j.cargo[(n-1)%j.cargo.length],units:j.units,legal:j.legal,payAt:j.payAt,destination,destinationName:stations[destination]?.name||destination,payment:Math.min(RC.pay.cap,RC.pay.base+RC.pay.perRun*step)+j.bonus,enemies:Math.min(8,1+heat+j.danger+Math.max(0,region-1)),tier:Math.max(region-1,heat*.65+j.danger*.35),duration:36+step*2};
  }
  // Free hold space (salvage aboard takes room; contract cargo is not yet aboard).
  function holdFree(s){return P.systems(s).cargo-(s.progression?.cargo||[]).reduce((n,x)=>n+x.units,0);}
  const receiverMission='rook-quay-receiver', receiverCrate='warehouse-pump-seals';
  function receiverOffer(s){
    return s.location==='meridian' && s.quest==='open' && !s.contract && !s.story.flags.rookLedger && !rookOwed(s) &&
      rookOpen(s) && rookReachable(s,'low-quay') && !s.universe.missions?.[receiverMission]?.completed &&
      !s.progression.cargo.some(item=>item.id===receiverCrate);
  }
  function loadReceiverCrate(s){
    if(!receiverOffer(s)||holdFree(s)<1||!Missions.acquire(s,receiverMission))return false;
    s.progression.cargo.push({id:receiverCrate,units:1});
    Missions.complete(s,receiverMission,'load',api);
    Missions.track(s,receiverMission,api);
    s.destination='low-quay';s.travel=null;
    return true;
  }
  function handoffReceiverCrate(s){
    const entry=s.universe.missions?.[receiverMission];
    if(s.location!=='low-quay'||!entry?.objectives?.load||entry.completed)return false;
    const idx=s.progression.cargo.findIndex(item=>item.id===receiverCrate);
    if(idx<0||!Missions.complete(s,receiverMission,'handoff',api))return false;
    s.progression.cargo.splice(idx,1);
    s.credits+=RC.receiverPayment;
    return true;
  }
  function rookRun(s){
    const n=rookRunNumber(s),f=s.story?.flags||{},to=f.rookRunTo,kind=s.contract==='rook-run'&&Object.hasOwn(rookJobs,f.rookJob)?f.rookJob:null;
    const destination=s.contract==='rook-run'&&typeof to==='string'&&Object.hasOwn(stations,to)?to:rookRunTarget(s);
    // A procedural job keeps its generated terms (rookTerms); a job taken before the procedural board keeps the older terms.
    if(kind){const t=s.contract==='rook-run'?RG.decode(f.rookTerms):null,r={...rookJobOffer(n,kind,destination),...(t?{...t,procedural:true}:{})};if(!t||!t.title)delete r.title;if(f.rookLedger)r.payAt='rook';return {...r,reward:r.payAt==='delivery'?r.payment:0};}
    // A run accepted before the cargo board (older saves): its original terms, paid on delivery.
    const step=Math.min(n-1,8);
    return {...rookRunBase,id:'rook-run-'+n,number:n,kind:'legacy',payAt:'delivery',units:1,name:'Rook freight run #'+n,cargo:rookCargo[(n-1)%rookCargo.length],legal:n%2===1,destination,reward:Math.min(2000,500+150*step),payment:Math.min(2000,500+150*step),enemies:4+step,tier:1+step*.3,duration:36+step*2};
  }
  function acceptRook(s,kind='routine'){
    if(rookShut(s)||s.quest!=='open'||s.contract||rookOwed(s))return false;
    const job=rookBoard(s).find(j=>j.kind===kind);if(!job||holdFree(s)<job.units)return false;
    s.destination=null;s.contract='rook-run';s.story.flags.rookJob=kind;s.story.flags.rookRunTo=job.destination;if(job.procedural){s.story.flags.rookTerms=RG.encode(job);if(!RG.validSeed(s.story.flags.rookSeed))s.story.flags.rookSeed=RG.seedOf(s);}else delete s.story.flags.rookTerms;
    U.discover(s,job.destination);Missions.acquire(s,job.id);Missions.complete(s,job.id,'pickup',api);Story.emit(s,'missionAccepted','rook-run');return true;
  }
  // Payment waiting with Rook: {number, amount} or null.
  function rookOwed(s){const m=/^(\d{1,6}):(\d{1,6})$/.exec(String(s.story?.flags?.rookOwed||''));return m?{number:Number(m[1]),amount:Number(m[2])}:null;}
  // Rook pays in person at Meridian. The debt is cleared in the same step, so it is paid exactly once.
  function collectRook(s){
    const o=rookOwed(s);if(rookShut(s)||!o||s.story.flags.rookLedger||s.location!=='meridian')return 0;
    delete s.story.flags.rookOwed;s.credits+=o.amount;s.completed++;
    Missions.complete(s,'rook-run-'+o.number,'payment',api);rookHistory(s,o.number,'paid');return o.amount;
  }
  // Handing the freight back to Rook's crew ends the job: no pay, no penalty, the same run number stays open.
  function cancelRook(s){
    if(rookShut(s))return false;
    if(s.contract!=='rook-run'||s.story.flags.rookLedger||s.location!=='meridian')return false;
    const id=rookRun(s).id;s.contract=null;delete s.story.flags.rookJob;delete s.story.flags.rookRunTo;delete s.story.flags.rookTerms;
    if(s.universe?.missions)delete s.universe.missions[id];if(s.universe?.trackedMission===id)s.universe.trackedMission=null;return true;
  }
  // Recent finished runs, newest first: 'run.kind.destination.credits.status' joined by ','.
  function rookHistory(s,number,status,run){
    const f=s.story.flags,items=String(f.rookLog||'').split(',').filter(Boolean);
    const i=items.findIndex(x=>x.startsWith(number+'.'));
    if(i>=0){const p=items[i].split('.');p[4]=status;items[i]=p.join('.');}
    else if(run)items.unshift([number,run.kind,run.destination,run.payment,status].join('.'));
    // Story flags hold at most 200 characters (cloud saves enforce it).
    const kept=items.slice(0,5);while(kept.join(',').length>200)kept.pop();f.rookLog=kept.join(',');
  }
  function rookLog(s){return String(s.story?.flags?.rookLog||'').split(',').filter(Boolean).map(x=>{const [number,kind,destination,payment,status]=x.split('.');return {number:Number(number),kind,label:rookJobs[kind]?.label||'Freight',destination,payment:Number(payment),status};});}
  // Details for a run's Mission Log entry, whether it is aboard, waiting on pay, or finished.
  function rookRunInfo(s,number){
    if(s.contract==='rook-run'&&rookRunNumber(s)===number)return {...rookRun(s),stage:'carrying',side:Missions.closed(s)};
    const o=rookOwed(s),h=rookLog(s).find(x=>x.number===number);
    if(h)return {...rookRunBase,...h,payAt:o?.number===number?'rook':h.kind&&rookJobs[h.kind]?rookJobs[h.kind].payAt:'delivery',id:'rook-run-'+number,name:'Rook freight run #'+number,stage:o?.number===number?'owed':'done',side:Missions.closed(s),destinationName:stations[h.destination]?.name||h.destination};
    return null;
  }
  const allContracts = [...contracts, rookRunBase, ...factionList, ...supplyList, ...homeContracts, sealedCargo, ...content.missions];
  function fresh() { return { version: 2, progression:P.fresh(), universe:U.fresh(), story:currentStory(), warflying:WarFlying.fresh(), relay:Relay.fresh(), savedAt:null, quest: 'inheritance', location: 'meridian', credits: 100, completed: 0, upgrades: { guns: 0, armor: 0, engines: 0, shields:0 }, contract: null, cleared: [], creditGear:[], ownedShips:['starter'], activeShip:'starter', standardGear:['pulse1','shield1'], shipLoadouts:{}, combatRuns:0, missileOfferSeen:false, missileUnlocked:false, travel:null, destination:null, loadout: {weapon:null,shield:null,utility:null,missile:null} }; }
  // The Darknet District reset (the owner, 2026-11-04): every campaign carries story.flags.campaignEpoch. Saves from before the reset have none and are retired: restore() refuses them.
  const CAMPAIGN_EPOCH = 1;
  const isCurrent = s => !!s && typeof s === 'object' && Number.isSafeInteger(s.story?.flags?.campaignEpoch) && s.story.flags.campaignEpoch >= CAMPAIGN_EPOCH;
  // True for a well-formed campaign from before the reset (so the game can say it was retired, and keep a copy), false for anything else.
  // Keeps a verified copy of a retired campaign before its slot is freed: key + '.retired', then '.retired.2', '.retired.3', ... Nothing already kept is ever overwritten, an identical copy is not stored twice, and the
  // copy must read back identical. It throws if it cannot (storage full or 20 copies already kept), so the caller must then leave the original untouched. `storage` is localStorage (or a stand-in in tests).
  function retireLegacy(storage, key, raw) {
    const base = key + '.retired';
    for (let i = 1; i <= 20; i++) {
      const copy = i === 1 ? base : base + '.' + i, have = storage.getItem(copy);
      if (have === raw) return copy;
      if (have === null || have === undefined) { storage.setItem(copy, raw); if (storage.getItem(copy) !== raw) throw new Error('the retired copy did not verify'); return copy; }
    }
    throw new Error('too many retired copies');
  }
  // The keys of every retired campaign copy kept in `storage` (for the menu's backup download).
  function retiredKeys(storage, key) {
    const base = key + '.retired', found = [];
    for (let i = 1; i <= 20; i++) { const copy = i === 1 ? base : base + '.' + i; if (storage.getItem(copy) !== null && storage.getItem(copy) !== undefined) found.push(copy); }
    return found;
  }
  function isLegacy(raw) { try { const s = typeof raw === 'string' ? JSON.parse(raw) : raw; return !!s && typeof s === 'object' && !Array.isArray(s) && s.version !== undefined && !isCurrent(s); } catch { return false; } }
  function currentStory() { const t = Story.fresh(); t.flags.campaignEpoch = CAMPAIGN_EPOCH; return t; }
  function restore(raw) {
    try {
      const s = JSON.parse(String(raw));if (!isCurrent(s)) return null;
      if (!s || s.version !== 2 || !quests.includes(s.quest) || !Object.hasOwn(stations, s.location)) return null;
      for (const k of ['credits', 'completed']) if (!Number.isSafeInteger(s[k]) || s[k] < 0 || s[k] > 100000000) return null;
      for (const k of Object.keys(upgrades)) if (!Number.isInteger(s.upgrades?.[k]) || s.upgrades[k] < 0 || s.upgrades[k] > 3) return null;
      if (s.contract !== null && !allContracts.some(c => c.id === s.contract)) return null;
      const cleared = Array.isArray(s.cleared) ? [...new Set(s.cleared.filter(id=>content.missions.some(m=>m.id===id)))] : [];
      const loadout = fresh().loadout;
      const allGear={...content.gear,...content.creditGear,...S.equipment};
      for (const slot of Object.keys(loadout)) if (Object.hasOwn(allGear,s.loadout?.[slot] || '') && allGear[s.loadout[slot]].slot===slot) loadout[slot]=s.loadout[slot];
      const creditGear=Array.isArray(s.creditGear)?[...new Set(s.creditGear.filter(id=>Object.hasOwn(content.creditGear,id)))]:[];
      return migrate({ ...fresh(), quest: s.quest, location: s.location, credits: s.credits, completed: s.completed, upgrades: { guns: s.upgrades.guns, armor: s.upgrades.armor, engines: s.upgrades.engines,shields:s.upgrades.shields }, contract: s.contract, cleared, loadout,creditGear },s);
    } catch { return null; }
  }
  // The Vesper practice circuit is flown before the Meridian run. Its route uses the
  // inheritance quest as its mission id, so cloud saves need no new quest state.
  function trainingPending(s){ return s.quest==='inheritance'&&P.groundDone(s)&&s.progression?.flags?.board===true&&s.story?.flags?.flightTrainingComplete!==true; }
  // A new campaign wakes in a District pod with no missions, no pistol and no ship. Saves from before this keep their campaign.
  function startDistrictCampaign(s){s.story.flags.missionPool='closed';s.story.flags.shipAccess='none';s.story.flags.area='district';s.story.flags.districtDoor=true;s.story.flags.districtBadge=true;s.story.flags.podWakePending=true;s.story.flags.rookSeed=RG.freshSeed();s.location='earth';s.progression.checkpoint={location:'earth'};U.discover(s,'earth');s.universe.visitedLocations=[...new Set([...s.universe.visitedLocations,'earth'])];s.universe.currentSystem=U.system('earth');s.universe.discoveredSystems=[...new Set([...s.universe.discoveredSystems,s.universe.currentSystem])];return s;}
  function socialEntry(s){if(!s?.story?.flags)return s;const f=s.story.flags;if(s.location!=='earth')f.previousLocation=s.location;f.missionPool='closed';f.area='district';f.districtDoor=true;f.districtBadge=true;f.podWakePending=true;s.location='earth';return s;}
  function beginJourney(s) { if (Missions.closed(s)||s.quest !== 'inheritance'||!P.groundDone(s)) return false; s.quest = 'arrival'; s.story.chapter='arrival';P.sync(s);Missions.acquire(s,'flight-training');Missions.acquire(s,'meet-rook');Missions.complete(s,'meet-rook','instructions',{missionFlight});Missions.sync(s,{missionFlight}); Story.emit(s,'leaveLocation','vesper'); return true; }
  function stats(s, owned = []) {
    const ship=S.get(s), weapon=S.equipment[s.loadout?.weapon], shield=S.equipment[s.loadout?.shield];
    const standard=id=>S.equipment[id]?.ship==='ship3'?S.owns(s,'ship3'):s.standardGear?.includes(id);
    const laser=weapon&&standard(s.loadout.weapon)?weapon.damage:ship.laser, rate=weapon&&standard(s.loadout.weapon)?weapon.rate:ship.fireRate;
    const deflector=shield&&standard(s.loadout.shield)?shield:{capacity:ship.shield,recharge:ship.recharge,delay:ship.shieldDelay};
    const has = id => owned.includes(id) && s.loadout?.[content.gear[id].slot] === id;
    const creditHas=id=>s.creditGear?.includes(id)&&s.loadout?.utility===id;
    return P.stats(s,{ ship, flight:ship.flight, spool:ship.spool, hull: B.playerHull * ship.hull/100 + s.upgrades.armor * B.hullPerTier, damage: has('wraith') ? B.premiumLaserDamage : B.laserDamage * laser + s.upgrades.guns * B.laserDamagePerTier, cooldown: has('wraith') ? 1/B.premiumLaserFireRate : Math.max(1/60,1/(B.laserFireRate*rate) - s.upgrades.guns * B.laserCooldownPerTier), speed: 10 + s.upgrades.engines * 2.5, shield: has('aegis') ? B.premiumShield : B.playerShield+deflector.capacity+(s.upgrades.shields||0)*B.shieldPerTier, shieldProfile:has('aegis')?'aegis':'deflector',shieldRegen:has('aegis')?B.premiumShieldRechargeRate:B.shieldRechargeRate*deflector.recharge/6,shieldDelay:has('aegis')?B.premiumShieldRechargeDelay:B.shieldRechargeDelay*deflector.delay/6, piercing: has('wraith'), drive: has('ghost')||creditHas('vector'),driveDuration:has('ghost')?.7:.4,driveCooldown:has('ghost')?8:12, drone: has('sentinel')||creditHas('scout'),droneDamage:has('sentinel')?4:2,droneCooldown:has('sentinel')?.7:1.2 });
  }
  function unlocked(s,c) { return s.quest==='open' && (s.universe.freeTravel||s.progression.completed) && (!c.requires || s.cleared.includes(c.requires)); }
  function missionFlight(s) {
    const base = { enemies: 0, tier: 0, duration: 15, reward: 0, legal: true, cargo: 'Empty hold' };
    if (trainingPending(s)) return { ...base, name: 'Flight training / Vesper circuit', destination: 'vesper', duration: 10, kind: 'training' };
    if (s.quest === 'arrival') return { ...base, name: 'A ship of your own', destination: 'meridian' };
    if (s.quest === 'legal-run') return { ...base, name: 'An honest living', cargo: 'Water filtration parts', destination: 'kepler', enemies: 1, duration: 28, reward: 350 };
    if (s.quest === 'return') return { ...base, name: 'Back to the Dead Channel', destination: 'meridian', duration: 18 };
    if (s.quest === 'illegal-run') return { ...base, name: 'No questions asked', cargo: 'Unregistered memory wafers', legal: false, destination: 'rusthaven', enemies: 3, tier: 1, duration: 36, reward: 800 };
    if(s.quest==='open'&&!s.progression.flags.missileFired&&!s.contract&&!s.universe?.freeTravel)return {...base,id:'prologue-missiles',name:'Rook / Missile qualification',destination:s.location==='meridian'?'kepler':'meridian',enemies:1,tier:0,duration:18};
    if (s.quest === 'open' && s.contract==='rook-run'){const r=rookRun(s);return {...r,destination:r.destination===s.location?'meridian':r.destination};}
    if (s.quest === 'open' && s.contract) {
      const c = allContracts.find(c => c.id === s.contract);
      if (!c) return null;
      const pressure = c.chapter || c.faction || c.kind === 'sealed' ? 0 : Math.min(6, Math.floor(Math.max(0, s.completed - 2) / 2));
      // Faction deliveries are paid by Iris in the District, never on arrival.
      return { ...c, enemies: c.enemies + pressure * 2, tier: c.tier + pressure * .4, duration: c.duration + pressure * 2, pressure, destination: c.destination === s.location ? 'meridian' : c.destination, ...(c.faction || c.kind === 'sealed' ? { reward: 0 } : {}) };
    }
    if(s.quest==='open'&&s.destination&&stations[s.destination]&&s.destination!==s.location)return {...base,name:'Free transit',destination:s.destination,duration:20,enemies:3,tier:1,reward:0,kind:'transit'};
    return null;
  }
  const freightJobs={legal:{cargo:'Water filters',legal:true,pay:110},illicit:{cargo:'Unregistered memory wafers',legal:false,pay:230}};
  const freightJob=s=>Object.hasOwn(freightJobs,s.story?.flags?.districtFreight)?freightJobs[s.story.flags.districtFreight]:null;
  const freightAvailable=s=>s.location==='earth'&&Missions.closed(s)&&s.universe?.freeTravel&&S.hasShip(s);
  function freightAccept(s,key){
    if(!freightAvailable(s)||s.contract||freightJob(s)||holdFree(s)<1||!Object.hasOwn(freightJobs,key))return false;
    s.story.flags.districtFreight=key;
    delete s.story.flags.districtClearance;
    s.destination='sol-belt';s.travel=null;U.discover(s,'sol-belt');
    return true;
  }
  function freightCancel(s){
    if(!freightAvailable(s)||!freightJob(s))return false;
    delete s.story.flags.districtFreight;delete s.story.flags.districtClearance;
    s.destination=null;s.travel=null;
    return true;
  }
  function freightDecision(s,choice){
    const f=s.story.flags;
    if(!freightJob(s)||s.location!=='earth'||f.districtClearance||!['escort','run','bypass'].includes(choice))return false;
    if(choice==='bypass'&&(!f.districtRelayOffline||f.districtWarrant>0))return false;
    f.districtClearance=choice;
    if(choice==='run')f.districtWarrant=Math.min(100,(f.districtWarrant||0)+1);
    return true;
  }
  function freightRelay(s,action){
    const f=s.story.flags;
    if(action==='destroy'&&!f.districtRelayOffline){f.districtRelayOffline=true;return true;}
    if(action!=='repair'||!f.districtRelayOffline||s.credits<15)return false;
    s.credits-=15;delete f.districtRelayOffline;
    return true;
  }
  function freightTraffic(time,offline){
    return Object.values(freightJobs).map((job,index)=>{
      const age=Math.max(0,time-index*2),inspected=!offline||job.legal;
      return {source:'ship:sol-cargo-'+(index+1),phase:age<3?'departing':age<7?(inspected?'accepting escort':'taking an uncovered approach'):'docked',
        earned:age<7||inspected&&!job.legal?0:job.pay};
    });
  }
  function flight(s){
    const freight=freightJob(s);
    if(freight&&s.location==='earth')return {...freight,id:'district-freight',name:'District freight',destination:'sol-belt',duration:U.route('earth','sol-belt').seconds,enemies:0,tier:0,reward:0,kind:'transit',districtFreight:true};
    let mission=missionFlight({...s,destination:null});
    /* A Rook job whose destination is where the player already is (every login wakes them in their pod in NeoChinatown, so a job to NeoChinatown taken before a reload
       starts there): it is not delivered by flying away. The flight is a transit with the cargo still aboard; the job is delivered on the next real arrival there
       (or handed back to Rook at Meridian). Before 21 Nov 2026 that flight went to Meridian as the job itself and completed and paid it. */
    if(mission&&s.contract==='rook-run'&&/^rook-run-/.test(mission.id||'')&&s.location!=='meridian'&&(rookRun(s).destination===s.location||s.story.flags.returnCargoToRook===true))mission={name:'Transit / cargo aboard',destination:'meridian',duration:U.route(s.location,'meridian').seconds,enemies:0,tier:0,reward:0,legal:true,cargo:'Cargo retained in hold',kind:'transit'};
    if(mission&&U.system(s.location)!==U.system(mission.destination)){
      const destination=U.nextHop(s.location,mission.destination);
      mission={id:mission.id,finalDestination:mission.destination,returnCargoToRook:mission.name==='Transit / cargo aboard',
        name:'Interstellar connection',destination,duration:U.route(s.location,destination).seconds,
        enemies:0,tier:0,reward:0,legal:mission.legal,cargo:mission.cargo||'Cargo retained in hold',kind:'transit'};
    }
    if(!s.universe?.freeTravel||!s.destination||s.destination===s.location)return mission;
    if(mission?.destination===s.destination)return mission;
    const destination=U.nextHop(s.location,s.destination);
    const policy=U.route(s.location,destination);
    const firstRookFlight=s.destination==='meridian'&&(s.story.flags.kestrelCargo==='aboard'||s.universe.missions?.['first-departure']&&!s.universe.missions['first-departure'].completed);
    const threat=firstRookFlight?{tier:0,enemies:0}:U.routeThreat(s.location,destination,s.completed+(Number(s.story.flags.localTransitCount)||0));
    return {name:'Free transit',destination,duration:policy.seconds,...threat,reward:0,legal:true,cargo:'Empty hold',kind:'transit'};
  }
  function accept(s, id) {
    if(Missions.closed(s)&&!(rookOpen(s)&&(id==='rook-run'||String(id).startsWith('rook-job:'))))return false;   // a District campaign: only Rook's side missions, once his board is open
    if (s.quest === 'legal-offer') { s.quest = 'legal-run';Missions.acquire(s,'legal-run'); return true; }
    if (s.quest === 'illegal-offer') { s.quest = 'illegal-run';Missions.acquire(s,'illegal-run'); return true; }
    const c = allContracts.find(c => c.id === id);
    if (c?.kind === 'sealed') return acceptSealed(s);
    if (id === 'rook-run' || String(id).startsWith('rook-job:')) return acceptRook(s, id === 'rook-run' ? 'routine' : String(id).slice(9));
    if (c?.faction) return c.kind === 'supply' ? acceptSupply(s, c.faction) : c.kind === 'origin' ? loadOrigin(s, c.faction) : acceptFaction(s, c.faction);
    if (s.contract || !c || !unlocked(s,c)) return false;
    if(!c.dataCargo&&(s.progression.cargo||[]).reduce((n,x)=>n+x.units,0)>=P.systems(s).cargo)return false;
    s.destination=null;s.contract = id;
    Missions.acquire(s,id);Story.emit(s,'missionAccepted',id);return true;
  }
  function complete(s) {
    // A District campaign has no old missions to complete, but a pilot who owns a ship (the beginner campaign's award, or a developer test ship) must still be able to ARRIVE
    // from a free transit: without this the flight never ended and the ship could never reach another place.
    if(Missions.closed(s)&&!(s.story?.flags?.shipAccess!=='none'&&(s.universe?.freeTravel&&flight(s)?.kind==='transit'||s.contract==='rook-run'&&rookOpen(s))))return null;   // ... and Rook's side missions deliver
    const f = flight(s); if (!f||f.districtFreight&&!s.story.flags.districtClearance) return null;
    const previous = s.quest, origin = s.location;
    s.story.flags.flightCheckpoint=true;
    if(f.enemies>0&&!s.travel?.encounter?.evaded){s.combatRuns=(s.combatRuns||0)+1;if(s.combatRuns>=2)s.missileUnlocked=true;}
    s.travel=null;s.destination=null;
    if(U.locations[f.destination]?.type==='arrival'){
      if(f.returnCargoToRook)s.story.flags.returnCargoToRook=true;
      s.location=f.destination;U.visit(s);P.checkpoint(s,s.location);
      return {...f,connection:true,repairCharged:0,gunReward:false};
    }
    if(f.kind==='training'){
      s.location=f.destination;U.visit(s);P.checkpoint(s,s.location);P.mark(s,'dock');
      s.story.flags.flightTrainingComplete=true;
      Missions.sync(s,{missionFlight,contracts});Missions.complete(s,'meet-rook','instructions',{missionFlight});
      Story.emit(s,'arriveLocation',s.location);
      return {...f,repairCharged:0,gunReward:false,training:true};
    }
    delete s.story.flags.returnCargoToRook;
    s.location = f.destination; U.visit(s);if(s.location==='earth'&&s.story?.flags){delete s.story.flags.area;delete s.story.flags.quarter;}/* a flight sets down at the Port, on the street (planet-landing.js): never inside the District or in another quarter */P.checkpoint(s,s.location);P.mark(s,'dock');if(!s.progression.equipment.owned.includes('cooling')){s.progression.equipment.owned.push('cooling');if(previous==='arrival')s.credits+=200;} s.credits += f.reward;
    const repairCharged=Math.min(s.credits,Math.round(B.repairCost));s.credits-=repairCharged;
    if (f.reward) s.completed++;
    if (f.chapter && !s.cleared.includes(f.id)) s.cleared.push(f.id);
    if(f.kind==='transit'){
      let freightResult;
      if(f.districtFreight){
        const flags=s.story.flags,job=freightJob(s),seized=!job.legal&&flags.districtClearance==='escort';
        const fine=seized?Math.min(s.credits,60):0;
        f.reward=seized?0:job.pay;s.credits+=f.reward-fine;
        if(seized)flags.districtWarrant=Math.min(100,(flags.districtWarrant||0)+2);
        delete flags.districtFreight;delete flags.districtClearance;
        freightResult=seized?'Cargo impounded at inspection · '+fine+' CR fine':job.legal?'Legal freight delivered':'Illicit cargo delivered';
      }
      if(U.route(origin,f.destination).interdiction)s.story.flags.localTransitCount=(Number(s.story.flags.localTransitCount)||0)+1;
      s.story.chapter=s.quest;Story.emit(s,'arriveLocation',s.location);
      return {...f,repairCharged,gunReward:false,freightResult};
    }
    if(f.id==='prologue-missiles')return {...f,repairCharged,gunReward:false};
    // Rook's runs are tracked by their Mission Log entries (completion waits for Rook's pay on some), not here.
    if(!f.faction&&f.kind!=='sealed'&&!/^rook-run-/.test(f.id||'')&&!s.universe.completedObjectives.includes(f.id||previous))s.universe.completedObjectives.push(f.id||previous);
    if(previous==='arrival'&&s.location==='meridian'){
      for(const objective of ['travel','dock'])Missions.complete(s,'meet-rook',objective,{missionFlight});
    } else Missions.complete(s,f.id||previous,'arrive',s.contract==='rook-run'?api:undefined);
    if (previous === 'arrival') s.quest = 'legal-offer';
    else if (previous === 'legal-run') s.quest = 'return';
    else if (previous === 'return') s.quest = 'illegal-offer';
    else if (previous === 'illegal-run') { s.quest = 'open'; s.upgrades.guns = Math.max(1, s.upgrades.guns); }
    else {
      if(s.contract==='rook-run'){
        const run=f,flags=s.story.flags,served=new Set(String(flags.rookSystems||'erebus').split(','));served.add(U.system(s.location));
        if(run.payAt==='rook')flags.rookOwed=run.number+':'+run.payment;rookHistory(s,run.number,run.payAt==='rook'?'owed':'paid',run);
        flags.rookRuns=(Number.isSafeInteger(flags.rookRuns)?flags.rookRuns:0)+1;flags.rookSystems=[...served].join(',');delete flags.rookRunTo;delete flags.rookJob;delete flags.rookTerms;
        // Older finished runs leave the Mission Log (cloud saves hold up to 100 entries); rookLog keeps the recent history.
        for(const [id,entry] of Object.entries(s.universe.missions||{})){const m=/^rook-run-(\d+)$/.exec(id);if(m&&entry.completed&&Number(m[1])<=run.number-6)delete s.universe.missions[id];}s.universe.completedObjectives=s.universe.completedObjectives.filter(id=>!/^rook-run-/.test(id));
      }
      s.contract = null;
    }
    s.story.chapter=s.quest;Story.emit(s,'missionComplete',f.id||previous);Story.emit(s,'arriveLocation',s.location);Story.emit(s,'dock',s.location);
    return { ...f, missileOffer:s.missileUnlocked&&!s.missileOfferSeen, repairCharged, gunReward: previous === 'illegal-run' };
  }
  function buy(s, key) {
    if (s.completed < 1 || !Object.hasOwn(upgrades, key)) return false;
    const level = s.upgrades[key], cost = upgrades[key].prices[level];
    if (cost === undefined || s.credits < cost) return false;
    s.credits -= cost; s.upgrades[key]++; return true;
  }
  function buyGear(s,id){const g=content.creditGear[id];if(!g||(id==='launcher'&&!s.missileUnlocked)||s.completed<1||s.creditGear.includes(id)||s.credits<g.price)return false;s.credits-=g.price;s.creditGear.push(id);if(!s.progression)s.loadout[g.slot]=id;Story.emit(s,'acquireItem',id);return true;}

  function migrate(out,raw){
    out.ownedShips=['starter',...new Set((Array.isArray(raw.ownedShips)?raw.ownedShips:[]).filter(id=>id==='ship2'))];
    out.activeShip=out.ownedShips.includes(raw.activeShip)?raw.activeShip:'starter';
    out.standardGear=['pulse1','shield1',...new Set((Array.isArray(raw.standardGear)?raw.standardGear:[]).filter(id=>['pulse2','shield2'].includes(id)))];
    out.combatRuns=Number.isSafeInteger(raw.combatRuns)&&raw.combatRuns>=0?Math.min(raw.combatRuns,100000000):Math.min(raw.completed,2);
    out.missileUnlocked=out.combatRuns>=2;
    out.missileOfferSeen=raw.missileOfferSeen===true;
    const gear={...content.gear,...content.creditGear,...S.equipment};
    const clean=l=>Object.fromEntries(['weapon','shield','utility','missile'].map(slot=>[slot,gear[l?.[slot]]?.slot===slot?l[slot]:null]));
    for(const id of out.ownedShips)out.shipLoadouts[id]=clean(raw.shipLoadouts?.[id]||S.defaults[id]);
    out.shipLoadouts.ship3=clean(raw.shipLoadouts?.ship3||S.defaults.ship3);
    out.loadout=clean(raw.loadout);out.shipLoadouts[out.activeShip]={...out.loadout};
    out.progression=P.restore(raw.progression,raw);out.universe=U.restore(raw.universe,out);P.sync(out);
    out.destination=out.universe.freeTravel&&stations[raw.destination]&&raw.destination!==out.location?raw.destination:null;
    const f=flight(out);out.travel=f&&raw.travel?Warp.restore(raw.travel,out.location,f.destination,f.id||out.quest,f.enemies>0||['salvage','hazard','escort'].includes(f.kind)):null;
    out.story=Story.restore(raw.story);out.warflying=WarFlying.restore(raw.warflying);out.relay=Relay.restore(raw.relay);
    // Admin stays in the store except while the first faction payment waits (replaces the old adminAway flag).
    {const f=out.story.flags,first=factionDeliveries[f.factionFirst];delete f.adminAway;if(first&&stageOf(out,first)==='delivered')f.adminOccupied=true;else delete f.adminOccupied;}out.savedAt=Number.isSafeInteger(raw.savedAt)&&raw.savedAt>0?raw.savedAt:null;
    if(!Object.hasOwn(stations,out.progression.checkpoint.location))out.progression.checkpoint={location:out.location};
    if(stations[out.progression.checkpoint.location]){
      out.location=out.progression.checkpoint.location;
      out.universe.currentSystem=U.system(out.location);
      out.universe.station=U.locations[out.location]?.type==='arrival'?null:{location:out.location};
    }
    out.travel=null;out.destination=null;out.story.cursor=null;out.universe.currentSystem=U.system(out.location);retireMissions(out);Ord()?.migrate(out);Nav()?.migrate(out);if(Missions.closed(out)&&rookOpen(out)&&!RG.validSeed(out.story.flags.rookSeed))out.story.flags.rookSeed=RG.seedOf(out);/* Rook's procedural board: a save with his board open but no seed gets one derived from it, once (rook-cargo-gen.js) */Missions.sync(out,{missionFlight,contracts});return out;
  }
  // The one place a ship is awarded. A future mission calls this; nothing else does.
  /* Missions removed from the game (the owner, 17 Nov 2026): in a District campaign only the main storyline (m<NNN>-..., main-storyline-m<n>) and the owner's trees (draft-...) run.
     A tracked removed mission (the beginner campaign, anything older) is untracked; its record, credits, items and ships are kept, and nothing is rejected. void_runner_api.py clean_save does the same. */
  const storyMission=id=>typeof id==='string'&&/^(draft-|main-storyline-m\d|m\d{3}-)/.test(id);
  function retireMissions(s){if(!Missions.closed(s)||!s.universe)return false;const t=s.universe.trackedMission;if(t==null||storyMission(t)||rookOpen(s)&&(t===receiverMission||/^rook-run-\d+$/.test(t)))return false;/* Rook's side missions stay tracked once his board is open */s.universe.trackedMission=null;s.universe.autoTrack=true;return true;}
  function grantShip(s){if(s.story?.flags?.shipAccess==='none')s.story.flags.shipAccess='granted';return S.hasShip(s);}
  /* The beginner campaign's reward (and the developer test ship): a REAL starter ship plus the travel the ship system needs. Idempotent: the flag makes a second call change nothing.
     What it opens: the pad ship and BOARD (shipAccess), boarding past the old Vesper opening gate (quest 'open'; a closed-pool campaign has no Vesper lessons, see progression.groundDone),
     and free travel between the places the universe has discovered (universe.freeTravel -> chooseDestination, Free transit flights). Missions stay closed: no old campaign returns. */
  function awardStarterShip(s){
   const f=s?.story?.flags;if(!f)return false;
   if(f.starterShipAwarded===true)return S.hasShip(s);
   grantShip(s);if(!s.ownedShips.includes('starter'))s.ownedShips.unshift('starter');s.activeShip=s.ownedShips.includes(s.activeShip)?s.activeShip:'starter';
   if(!s.loadout||!Object.keys(s.loadout).length)s.loadout={...S.defaults[s.activeShip]};
   s.quest='open';s.universe=U.restore({...s.universe,missionLogUnlocked:true,freeTravel:true},s);f.starterShipAwarded=true;if(f.navCoords===undefined&&Missions.closed(s))f.navCoords=false;   // a new pilot's Map shows only the route until Rook sends the coordinates (nav-coords.js)
   Ord()?.grant(s);return S.hasShip(s);
  }
  /* A hull becomes the player's (ownership, its loadout and its standard gear): buying it, or a mission reward (Mission Editor GRANT SHIP). Never a premium hull. */
  function giveShip(s,id){const ship=S.ships[id];if(!S.hasShip(s)||!ship||ship.premium||s.ownedShips.includes(id))return false;s.ownedShips.push(id);s.shipLoadouts[id]={...S.defaults[id]};for(const [key,item]of Object.entries(S.equipment))if(item.ship===id&&!s.standardGear.includes(key))s.standardGear.push(key);Ord()?.grant(s,id);Story.emit(s,'ownShip',id);return true;}
  function buyShip(s,id){const ship=S.ships[id];if(!S.hasShip(s)||!ship||ship.premium||s.ownedShips.includes(id)||s.credits<ship.price)return false;s.credits-=ship.price;return giveShip(s,id);}
  function switchShip(s,id){if(!S.owns(s,id)||!S.ships[id])return false;s.shipLoadouts[s.activeShip]={...s.loadout};s.activeShip=id;s.loadout={...(s.shipLoadouts[id]||S.defaults[id])};return true;}
  function ownsEquipment(s,id,verified=[]){return Object.hasOwn(content.gear,id)?verified.includes(id):Object.hasOwn(content.creditGear,id)?s.creditGear.includes(id):Object.hasOwn(S.equipment,id)&&(S.equipment[id].ship==='ship3'?S.owns(s,'ship3'):s.standardGear.includes(id));}
  function equip(s,id,verified=[]){const g={...content.gear,...content.creditGear,...S.equipment}[id];if(!g||!ownsEquipment(s,id,verified))return false;s.loadout[g.slot]=s.loadout[g.slot]===id?null:id;s.shipLoadouts[s.activeShip]={...s.loadout};return true;}
  function chooseDestination(s,id){if(!s.universe?.freeTravel||!stations[id]||id===s.location||freightJob(s)&&s.location==='earth'&&id!=='sol-belt')return false;
    const hop=U.nextHop(s.location,id);
    if(!U.destinations(s).includes(hop)||hop!==id&&!s.universe.discoveredLocations.includes(id))return false;
    s.destination=hop;s.travel=null;return true;}

  // Resolve the current campaign at each callback: loading/new journeys replace state.
  function enemyHitConsequences(getState, persist) {
    return {
      beforeDamage() {
        const s = getState();
        if (typeof s.progression !== 'undefined') P.mark(s, 'laserCombat');
      },
      destroyed(enemy) {
        const s = getState();
        Story.emit(s, 'destroyTarget', enemy.contentId || enemy.className);
        if (enemy.owner) s.story.characters[enemy.owner] = 'dead';
        persist();
      }
    };
  }
  function missileFireConsequences(getState, persist) {
    return {
      fired(remaining, type) {
        const s = getState();
        if (type === 'm2') s.progression.m2 = remaining; else s.progression.missiles = remaining;
        P.mark(s, 'missileLocked');
        P.mark(s, 'missileFired');
        persist();
      }
    };
  }
  function pistolConsequences(getState, mark, persist, hitCan) {
    return {
      ammunition() {
        const p = getState().progression.personal;
        return {ammo:p.ammo, reserve:p.reserve};
      },
      ammunitionChanged(ammunition) {
        const p = getState().progression.personal;
        p.ammo = ammunition.ammo;
        p.reserve = ammunition.reserve;
      },
      mark,
      hitCan(id) { return hitCan(getState(), id); },
      practiceComplete() { return getState().progression.flags.shootingTutorialComplete === true; },
      save: persist
    };
  }
  function pistolHandlingConsequences(getState, mark) {
    return {
      drawChanged(drawn) { mark(drawn ? 'draw' : 'holster'); },
      aimed() {
        mark('aim');
        if (getState().progression.personal.optic === 'red-dot') mark('sightAim');
      }
    };
  }
  const api = {retireMissions,storyMission, campaignEpoch: CAMPAIGN_EPOCH, isCurrent, isLegacy, retireLegacy, retiredKeys, startDistrictCampaign, socialEntry, grantShip, awardStarterShip, giveShip, stations, contracts, allContracts, sealedCargo, sealedStage, sealedOffered, acceptSealed, sealedDeliverable, deliverSealed, rookRun, rookRunTarget, rookReachable, rookJobs, rookBoard, rookOpen, districtBoard, districtPool, rookGen: RG, acceptRook, rookOwed, collectRook, cancelRook, rookLog, rookRunInfo, holdFree, factionDeliveries, factionStage, factionOffers, acceptFaction, deliverFaction, collectFactionPayment, heldForAdmin, supplyDeliveries, supplyStage, supplyOffers, acceptSupply, originMissions, originState, acceptOrigin, homeworlds, loadOrigin, deliverOrigin, workState, acceptWork, workStep, workReady, completeWork, factionEquipment, upgrades, fresh, restore, beginJourney, trainingPending, stats, flight, missionFlight, accept, complete, buy, buyGear, unlocked, buyShip, switchShip, ownsEquipment, equip, chooseDestination, enemyHitConsequences, missileFireConsequences, pistolConsequences, pistolHandlingConsequences };
  api.receiverDelivery={offer:receiverOffer,load:loadReceiverCrate,handoff:handoffReceiverCrate};
  api.districtFreight={jobs:freightJobs,available:freightAvailable,job:freightJob,accept:freightAccept,cancel:freightCancel,decide:freightDecision,relay:freightRelay,traffic:freightTraffic};
  if (typeof module !== 'undefined') module.exports = api;
  else root.VoidCampaign = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
