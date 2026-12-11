/* Stable location IDs and route policy shared by campaign, saves and HUD. */
(function(root){
 const progression=typeof module!=='undefined'?require('./progression.js'):root.VoidProgression;
 const systems={erebus:{name:'Erebus System',hub:'meridian',ownerFaction:null,securityFaction:'erebus-local',populationPool:[],shopPool:[],missionPool:[]},sol:{name:'Tessaly System',hub:'sol-belt',ownerFaction:null,securityFaction:'sol-local',populationPool:[],shopPool:[],missionPool:[]},
  // Faction territory. Each system opens when the player accepts its District delivery.
  communion:{name:'Cantor System',hub:'vigil',ownerFaction:'communion',securityFaction:'communion',populationPool:[],shopPool:[],missionPool:[]},'natural-order':{name:'Garro System',hub:'holdfast',ownerFaction:'natural-order',securityFaction:'natural-order',populationPool:[],shopPool:[],missionPool:[]},
  // Stale System (owner's request 27 Nov 2026): Low Quay is the landing for the Tessaly–faction travel hub.
  stale:{name:'Stale System',hub:'low-quay',ownerFaction:null,securityFaction:'neutral',populationPool:[],shopPool:[],missionPool:[]}};
 const locations={
  vesper:{system:'erebus',surface:true,name:'Vesper',district:'WARD FREIGHT WORKSHOP',color:'#c2a584',bar:'Workshop'},
  meridian:{system:'erebus'},kepler:{system:'erebus'},rusthaven:{system:'erebus'},foundry:{system:'erebus'},
  'sol-belt':{system:'sol',name:'Tessaly Belt Anchorage',district:'TESSALY / ASTEROID BELT',color:'#8dbea9',bar:'Belt Canteen'},
  earth:{system:'sol',surface:true,name:'NeoChinatown',district:'TESSALY / CITY LANDING',color:'#9b7bff',bar:'The Darknet District'},
  mars:{system:'sol',surface:true,name:'Vantor / Underground City',district:'TESSALY / SUBSURFACE ACCESS',color:'#ba6847',bar:'Transit Canteen'},
  vigil:{system:'communion',name:'The Vigil',district:'CANTOR / COMMUNION STATION',color:'#9fd2ec',bar:'Refectory',ownerFaction:'communion',securityFaction:'communion'},
  holdfast:{system:'natural-order',name:'Holdfast',district:'GARRO / NATURAL ORDER OUTPOST',color:'#d08a3c',bar:'Mess Hall',ownerFaction:'natural-order',securityFaction:'natural-order'},
  // Faction homeworlds (doc 10): open when the homeworld offer is accepted. The Natural Order world has no name yet.
  nexus:{system:'communion',name:'The Nexus',district:'CANTOR / COMMUNION HOMEWORLD',color:'#8fd4ee',bar:'Aid Station',ownerFaction:'communion',securityFaction:'communion',planet:true},
  // Low Quay: a landing pad raised on viaducts over dark water at the edge of a quay city (void-runner/low-quay.js). Always night. District text PROPOSED.
  'low-quay':{system:'stale',surface:true,name:'Low Quay',district:'STALE / QUAY LANDING',color:'#5fb4c8',bar:'Quay Canteen',ownerFaction:null,securityFaction:'neutral',world:'stale-quay'},
  // High Quay Skyport (Faith and Profit, 11 Dec 2026; void-runner/high-quay-port.js): the Communion's landing on the north edge of High Quay. The same world as Low Quay.
  'high-quay':{system:'stale',surface:true,name:'High Quay',district:'STALE / COMMUNION SKYPORT',color:'#9fd2ec',bar:'Skyport Concourse',ownerFaction:null,securityFaction:'neutral',world:'stale-quay'},
  // Open-space sites of the Stale System (Faith and Profit, Missions 017 to 022; ship-scan.js holds what is out there). type 'site': a point in space with no dock. A ship can
  // fly to it once it is known and stays in flight on arrival; it is never a freight or contract destination (missionDestination false, by type). None is known until a mission says so.
  'stale-outer-lane':{system:'stale',name:'Stale Outer Lane',district:'STALE / OUTER SHIPPING LANE',type:'site',ownerFaction:null,securityFaction:'neutral'},
  'stale-graveyard':{system:'stale',name:'The Graveyard',district:'STALE / DEBRIS FIELD',type:'site',ownerFaction:null,securityFaction:'neutral'},
  'stale-relay-09':{system:'stale',name:'Relay 09',district:'STALE / COMMS RELAY',type:'site',ownerFaction:null,securityFaction:'neutral'},
  // Crosspoint Station: the neutral exchange between the two faiths. An ordinary station on Meridian's plan (station-layouts.js).
  crosspoint:{system:'stale',name:'Crosspoint Station',district:'STALE / NEUTRAL EXCHANGE',color:'#b9a98c',bar:'Crosspoint Commons',ownerFaction:null,securityFaction:'neutral'},
  'order-homeworld':{system:'natural-order',name:'Natural Order Homeworld',district:'GARRO / NATURAL ORDER HOMEWORLD (NAME PENDING)',color:'#c9a24a',bar:'Cooperative Hall',ownerFaction:'natural-order',securityFaction:'natural-order',planet:true}
 };
 // Flight destinations retain their save IDs. Planet and settlement IDs identify geography
 // independently of the pad that the pilot targets or the name an editor displays.
 const planets={
  vesper:{name:'Vesper',pad:'vesper',settlement:'Ward Freight Workshop',facility:'Workshop Yard',facilityProvisional:true,orbital:'vesper-relay'},
  'cinder-ring':{name:'Cinder Ring',provisional:true,pad:'cinder-landing',settlement:'Ring Survey Site',settlementProvisional:true,facility:'Survey Landing',facilityProvisional:true,orbital:'meridian'},
  servo:{name:'Servo',pad:'earth',settlement:'NeoChinatown',facility:'The Port — Pad 01',orbital:'servo-orbital'},
  vantor:{name:'Vantor',pad:'mars',settlement:'Underground City',facility:'Pressure Control Landing Pad',facilityProvisional:true,orbital:'vantor-relay'},
  nexus:{name:'The Nexus',pad:'nexus',settlement:'Fractured Circuit',settlementProvisional:true,facility:'Synapse Port',facilityProvisional:true,orbital:'vigil'},
  'order-homeworld':{name:'Eden Prime',provisional:true,pad:'order-homeworld',settlement:'Haven’s Reach',settlementProvisional:true,facility:'Harvest Landing',facilityProvisional:true,orbital:'holdfast'}
 };
 Object.assign(locations,{
  'vesper-relay':{system:'erebus',name:'Vesper Relay',type:'station',placeholder:true},
  'servo-orbital':{system:'sol',name:'Servo Orbital Exchange',type:'station',placeholder:true},
  'vantor-relay':{system:'sol',name:'Vantor Relay',type:'station',placeholder:true},
  'cinder-landing':{system:'erebus',name:'Survey Landing',surface:true,placeholder:true}
 });
 // Fixed navigation chart. World-up is +Y and chart north is +Z.
 // System centers and local positions are in separate abstract scales.
 const chart={
  systems:{
   sol:{center:[0,0,0],radius:180},erebus:{center:[96,12,-76],radius:180},
   communion:{center:[-72,28,-121],radius:180},'natural-order':{center:[-131,-16,35],radius:180},
   stale:{center:[-43,-38,158],radius:180}
  },
  points:{
   earth:[0,0,0],'sol-belt':[-28,12,77],mars:[56,-5,65],'servo-orbital':[7,24,10],
   'vantor-relay':[63,17,70],'sol-arrival':[38,19,-86],
   vesper:[-60,-6,-16],meridian:[-32,0,24],kepler:[39,0,67],rusthaven:[-19,-9,85],
   foundry:[81,23,-17],'vesper-relay':[-54,17,-3],'cinder-landing':[96,-12,-31],
   'erebus-arrival':[58,12,-67],
   vigil:[-39,13,42],nexus:[46,-4,54],'communion-arrival':[-14,26,-92],
   holdfast:[-44,8,30],'order-homeworld':[40,-7,62],'natural-order-arrival':[-52,-9,-70],
   'low-quay':[32,-3,43],'high-quay':[41,-2,36],'stale-arrival':[-73,21,-33],
   'stale-outer-lane':[-96,14,88],'stale-graveyard':[104,-18,-61],'stale-relay-09':[-18,36,121],crosspoint:[-64,6,-108]
  },
  contacts:{'satellite:relay-t07':{system:'sol',position:[-5,18,57]}}
 };
 for(const [id,world] of Object.entries(planets)){
  world.settlementId=id+'-settlement';world.facilityId=id+'-pad';
  const pad=locations[world.pad],station=locations[world.orbital];
  world.system=pad.system;
  pad.parentPlanet=id;pad.type='pad';station.parentPlanet=id;
 }
 for(const [id,region] of Object.entries(systems)){
  region.arrival=id+'-arrival';
  locations[region.arrival]={name:region.name+' Arrival',system:id,type:'arrival',color:'#abc4d1',
   ownerFaction:region.ownerFaction,securityFaction:region.securityFaction};
 }
 for(const [id,place] of Object.entries(locations)){
  place.testable=true;place.status=place.placeholder?'Functional placeholder':'Existing';
  if(place.placeholder)place.awaiting=['custom assets','NPCs','missions'];
  place.missionDestination=place.type!=='arrival'&&place.type!=='site'&&!place.placeholder;
  if(place.type==='site')place.color??='#abc4d1';
  place.type??=id==='sol-belt'?'anchorage':'station';
  if(place.placeholder)place.color??='#a9b8bd';
 }
 for(const location of Object.values(locations)){location.ownerFaction??=null;location.securityFaction??=location.system==='sol'?'sol-local':'erebus-local';}
 function system(id){return locations[id]?.system||'erebus';}
 function chartPoint(id){
  if(Object.hasOwn(chart.points,id))return {system:locations[id].system,position:chart.points[id]};
  return Object.hasOwn(chart.contacts,id)?chart.contacts[id]:null;
 }
 function vectorBetween(from,to){
  const delta=to.map((v,i)=>v-from[i]),length=Math.hypot(...delta);
  return length?{x:delta[0]/length,y:-delta[1]/length,z:delta[2]/length}:null;
 }
 function routeCoordinates(origin,destination){
  const start=chartPoint(origin),target=chartPoint(destination);
  if(!start||!target||origin===destination)return null;
  if(start.system===target.system)return {origin:start,target,exit:null,entry:null};
  const from=chart.systems[start.system],to=chart.systems[target.system];
  // Parallel approaches to the same corridor keep its bearing reciprocal from
  // anywhere in the system. The exit is where that approach meets the boundary.
  const axis=to.center.map((v,i)=>v-from.center[i]),distance=Math.hypot(...axis);
  const heading=axis.map(v=>v/distance);
  const projection=start.position.reduce((sum,v,i)=>sum+v*heading[i],0);
  const across=start.position.reduce((sum,v)=>sum+v*v,0)-projection*projection;
  const length=Math.sqrt(from.radius*from.radius-across)-projection;
  const exit={system:start.system,position:start.position.map((v,i)=>v+heading[i]*length)};
  const entry=chartPoint(systems[target.system].arrival);
  return {origin:start,target:exit,exit,entry};
 }
 function direction(origin,destination){
  const leg=routeCoordinates(origin,destination);
  return leg?vectorBetween(leg.origin.position,leg.target.position):null;
 }
 // Planetside locations (on the ground, not docked in space): departures from them warp up into the sky.
 function planetside(id){const l=locations[id];return !!(l&&(l.surface||l.planet));}
 // Open space (a system's arrival point, or a site): there is no dock, so a ship that arrives stays in flight.
 function openSpace(id){const t=locations[id]?.type;return t==='arrival'||t==='site';}
 // Risk increases by region and is sampled reproducibly for the same route and campaign checkpoint.
 const threatBands={sol:{tier:0,chance:.20,enemies:1},erebus:{tier:1,chance:.38,enemies:2},communion:{tier:2,chance:.62,enemies:3},'natural-order':{tier:2,chance:.62,enemies:3},stale:{tier:3,chance:.80,enemies:4}};
 function routeThreat(origin,destination,completed=0){
  const band=threatBands[system(destination)]||threatBands.sol;
  const routeKey=origin+'>'+destination+'#'+Math.max(0,Math.floor(completed||0));
  let hash=2166136261;
  for(const char of routeKey)hash=Math.imul(hash^char.charCodeAt(0),16777619);
  hash=Math.imul(hash^(hash>>>16),0x45d9f3b);
  const encounter=((hash^(hash>>>16))>>>0)/4294967296<band.chance;
  return {tier:band.tier,enemies:route(origin,destination).interdiction&&encounter?band.enemies:0};
 }
 // Two landings on the same world (Low Quay and High Quay) are a short atmospheric hop: nobody interdicts it.
 function sameWorld(a,b){const w=locations[a]?.world;return !!w&&w===locations[b]?.world;}
 function route(a,b){const interstellar=system(a)!==system(b);return {kind:interstellar?'interstellar':'local',seconds:progression.tuning.jump[interstellar?'interstellar':'local'],interdiction:!interstellar&&!sameWorld(a,b)};}
 function fresh(){return {currentSystem:'erebus',discoveredSystems:['erebus'],discoveredLocations:['vesper','meridian'],visitedLocations:['vesper'],missionLogUnlocked:false,freeTravel:false,trackedMission:null,trackingInitialized:false,autoTrack:true,missions:{},completedObjectives:[],station:null};}
 function restore(raw={},state={}){const out={...fresh()},valid=xs=>Array.isArray(xs)?[...new Set(xs.filter(x=>Object.hasOwn(locations,x)))]:[];
  out.currentSystem=system(state.location);out.discoveredLocations=[...new Set([...out.discoveredLocations,...valid(raw.discoveredLocations),state.location].filter(Boolean))];out.visitedLocations=[...new Set([...out.visitedLocations,...valid(raw.visitedLocations),state.location].filter(Boolean))];
  // Earlier saves already received Rook's voucher; migrate its world unlock once.
  out.missionLogUnlocked=raw.missionLogUnlocked===true||state.progression?.opening?.pistol===true||state.missileOfferSeen===true||state.quest!=='inheritance';out.freeTravel=state.progression?state.progression.completed===true||raw.freeTravel===true:out.missionLogUnlocked;
  out.trackedMission=typeof raw.trackedMission==='string'?raw.trackedMission:null;
  out.trackingInitialized=raw.trackingInitialized===true||out.trackedMission!==null;
  // Only an explicit Untrack turns off automatic tracking of the next mission.
  out.autoTrack=raw.autoTrack!==false;
  for(const [id,entry] of Object.entries(raw.missions||{}).slice(0,100))if(/^[a-z][a-z0-9-]{0,79}$/.test(id)&&entry?.acquired===true){
   const objectives={};for(const [key,value] of Object.entries(entry.objectives||{}).slice(0,100))if(/^[a-z][a-z0-9-]{0,79}$/.test(key)&&value===true)objectives[key]=true;
   out.missions[id]={acquired:true,completed:entry.completed===true,objectives};
  }
  out.completedObjectives=Array.isArray(raw.completedObjectives)?raw.completedObjectives.filter(x=>typeof x==='string'&&x.length<80).slice(0,200):[];
  if(state.quest==='open')out.discoveredLocations=[...new Set([...out.discoveredLocations,'kepler','rusthaven','foundry'])];
  if(out.freeTravel)out.discoveredLocations=[...new Set([...out.discoveredLocations,'sol-belt','earth','mars'])];
  if(out.discoveredLocations.some(id=>factionSystem(system(id)))&&!out.discoveredLocations.includes('stale-arrival'))out.discoveredLocations.push('stale-arrival');
  // Known systems follow known locations, so a newly opened faction system survives a reload.
  out.discoveredSystems=[...new Set(['erebus',...(out.freeTravel?['sol']:[]),...out.discoveredLocations.map(system)])];
  if(raw.station?.location===state.location&&!openSpace(state.location))out.station={location:state.location};return out;
 }
 function unlock(s){const travel=s.progression?.completed===true||s.progression?.flags?.missileFired===true||s.missileOfferSeen===true||s.universe?.freeTravel===true;s.universe=restore({...s.universe,missionLogUnlocked:true,freeTravel:travel},s);if(travel&&!s.universe.trackingInitialized&&!s.universe.trackedMission)s.universe.trackedMission='meet-admin';}
 function visit(s){const u=s.universe;if(s.location==='stale-arrival')discover(s,'low-quay');u.currentSystem=system(s.location);for(const key of ['visitedLocations','discoveredLocations'])if(!u[key].includes(s.location))u[key].push(s.location);if(!u.discoveredSystems.includes(u.currentSystem))u.discoveredSystems.push(u.currentSystem);u.station=openSpace(s.location)?null:{location:s.location};}
 function discover(s,id){const u=s.universe;if(!Object.hasOwn(locations,id))return false;if(!u.discoveredLocations.includes(id))u.discoveredLocations.push(id);if(!u.discoveredSystems.includes(system(id)))u.discoveredSystems.push(system(id));if(factionSystem(system(id)))discover(s,'stale-arrival');return true;}
 function destinations(s){const u=s.universe||fresh();const here=system(s.location);
  const local=u.discoveredLocations.filter(id=>id!==s.location&&system(id)===here&&locations[id]?.type!=='arrival');
  const warps=u.discoveredLocations.filter(id=>system(id)!==here).map(id=>nextHop(s.location,id));
  return [...new Set([...local,...warps])];}
 function factionSystem(id){return id==='communion'||id==='natural-order';}
 function nextHop(origin,target){
  const from=system(origin),to=system(target);
  if(from===to)return target;
  if(from==='sol'&&factionSystem(to)||to==='sol'&&factionSystem(from))return systems.stale.arrival;
  return systems[to].arrival;
 }
 const api={sameWorld,systems,locations,planets,chart,chartPoint,routeCoordinates,direction,system,planetside,openSpace,route,routeThreat,threatBands,fresh,restore,unlock,visit,discover,destinations,nextHop};if(typeof module!=='undefined')module.exports=api;else root.VoidUniverse=api;
})(globalThis);
