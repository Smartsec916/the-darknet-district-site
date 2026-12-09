const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../void-runner/campaign.js'),M=require('../void-runner/mission-log.js'),P=require('../void-runner/progression.js'),U=require('../void-runner/universe.js');
const Meridian=require('../void-runner/meridian-interior.js'),Explorer=require('../void-runner/exploration-controller.js');

test('skipped Flight Training maneuvers stay incomplete after navigation, warp and docking',()=>{
 const s=C.fresh();s.quest='arrival';
 for(const id of ['throttle','navigation','jumpTravel','dock'])P.mark(s,id);
 M.sync(s,C);
 const training=M.all(s,C).find(m=>m.id==='flight-training');
 assert.equal(training.objectives.find(o=>o.id==='steer').complete,false);
 assert.equal(training.objectives.find(o=>o.id==='jumpTravel').complete,true);
 assert.equal(training.completed,false);
 assert(M.track(s,'flight-training',C));
 M.untrack(s);assert.equal(M.tracked(s,C),null);
 assert.equal(M.all(s,C).find(m=>m.id==='flight-training').objectives.find(o=>o.id==='steer').complete,false);
 assert(M.track(s,'flight-training',C));
 const restored=C.restore(JSON.stringify(s));
 assert(restored);assert.equal(M.tracked(restored,C).id,'flight-training');
 assert.equal(M.tracked(restored,C).objectives.find(o=>o.id==='steer').complete,false);
 P.mark(restored,'steer');M.sync(restored,C);
 assert.equal(M.tracked(restored,C).objectives.find(o=>o.id==='steer').complete,true);
});

test('Mission Log keeps completed missions and tracking never changes ownership',()=>{
 const s=C.fresh();s.quest='open';s.universe.freeTravel=true;M.sync(s,C);
 assert(M.track(s,'meet-admin',C));M.untrack(s);
 assert.equal(M.all(s,C).find(m=>m.id==='meet-admin').completed,false);
 assert.equal(M.tracked(s,C),null);
 M.complete(s,'meet-admin','meet-admin');
 assert.equal(M.all(s,C).find(m=>m.id==='meet-admin').completed,true);
 assert.equal(M.track(s,'meet-admin',C),false);
 const restored=C.restore(JSON.stringify(s));
 assert.equal(M.all(restored,C).find(m=>m.id==='meet-admin').completed,true);
});

test('finishing later qualification allows travel while a skipped maneuver remains available',()=>{
 const s=C.fresh();s.quest='open';s.missileOfferSeen=true;s.progression.opening.pistol=true;
 for(const id of M.trainingIds.filter(id=>id!=='steer'))P.mark(s,id);
 P.mark(s,'missileFired');
 U.unlock(s);M.sync(s,C);
 assert.equal(s.progression.completed,false);
 assert.equal(s.universe.freeTravel,true);
 assert.equal(M.all(s,C).find(m=>m.id==='flight-training').completed,true); // past Meridian arrival the circuit is behind you
 M.untrack(s);assert(C.chooseDestination(s,'kepler'));
 assert.equal(C.flight(s).kind,'transit');
 // The skipped maneuver no longer keeps the circuit open (it stayed on screen long after Vesper).
 assert.equal(M.track(s,'flight-training',C),false);
});

test('Mara handoff starts the Vesper practice circuit; Rook waits until it is flown',()=>{
 const s=C.fresh();s.location='vesper';s.progression.opening={version:2,hologram:true,pistol:true,cans:[0,1,2,3]};
 P.repairOpening(s);P.mark(s,'maraShipHandoff');M.sync(s,C);
 assert.equal(M.all(s,C).find(m=>m.id==='ground-training').completed,true);
 assert.equal(M.all(s,C).find(m=>m.id==='flight-training').completed,false);
 assert.equal(M.all(s,C).some(m=>m.id==='meet-rook'),false,'cargo must not start before the practice circuit');
 assert.equal(M.tracked(s,C)?.id,'flight-training');
 assert.equal(C.flight(s),null,'no flight until the pilot boards');
 P.mark(s,'board');
 const circuit=C.flight(s);
 assert.equal(circuit.kind,'training');assert.equal(circuit.destination,'vesper');assert.equal(circuit.enemies,0);
 assert.equal(M.all(s,C).some(m=>m.id==='inheritance'),false,'the circuit is not a separate log entry');
 for(const id of ['throttle','steer','roll','navigation','jumpTravel'])P.mark(s,id);
 const landed=C.complete(s);
 assert.equal(landed.training,true);assert.equal(s.quest,'inheritance');assert.equal(s.location,'vesper');
 assert.equal(s.story.flags.flightTrainingComplete,true);assert.equal(s.credits,100,'practice circuit pays and charges nothing');
 assert.equal(M.all(s,C).find(m=>m.id==='flight-training').completed,true);
 assert.equal(M.all(s,C).find(m=>m.id==='meet-rook').objectives[0].complete,true);
 assert.equal(M.tracked(s,C)?.id,'meet-rook','next mission is tracked automatically');
 assert.equal(C.trainingPending(s),false);
 assert(C.beginJourney(s));assert.equal(C.flight(s).destination,'meridian');
 const restored=C.restore(JSON.stringify(s));
 assert.equal(restored.story.flags.flightTrainingComplete,true);
});

test('a skipped tutorial maneuver on older saves does not block Rook',()=>{
 const s=C.fresh();s.progression.opening={version:2,hologram:false,pistol:true,cans:[0,1,2,3]};
 P.repairOpening(s);P.mark(s,'maraShipHandoff');
 assert(C.beginJourney(s));M.sync(s,C);
 assert.equal(M.all(s,C).find(m=>m.id==='meet-rook').objectives[0].complete,true);
 assert(M.track(s,'meet-rook',C));
 P.mark(s,'board');
 s.location='meridian';s.quest='legal-offer';M.sync(s,C);
 for(const id of ['enter','locate','speak'])M.complete(s,'meet-rook',id,C);
 assert.equal(M.all(s,C).find(m=>m.id==='meet-rook').completed,true);
 assert.equal(M.all(s,C).find(m=>m.id==='flight-training').completed,true); // past Meridian arrival the circuit is behind you
 assert(C.accept(s));
 assert.equal(s.quest,'legal-run');
});

test('later prologue lessons appear as their own Mission Log entries',()=>{
 const s=C.fresh();s.quest='legal-offer';s.location='meridian';M.sync(s,C);
 const station=M.all(s,C).find(m=>m.id==='first-station');
 assert(station);assert.equal(station.type,'tutorial');assert.equal(station.objectives[0].id,'shipInventory');
 assert.equal(M.all(s,C).some(m=>m.id==='combat-qualification'),false,'combat lessons wait for the first cargo run');
 for(const id of M.stationIds)P.mark(s,id);M.sync(s,C);
 assert.equal(M.all(s,C).find(m=>m.id==='first-station').completed,true);
 assert(C.accept(s));M.sync(s,C);
 const combat=M.all(s,C).find(m=>m.id==='combat-qualification');
 assert(combat);assert.deepEqual(combat.objectives.map(o=>o.id),M.combatIds);
 assert.deepEqual(M.guidance(s,{...station,completed:false,objectives:station.objectives.map(o=>({...o,complete:o.id!=='vendor'}))},true),{kind:'local',label:'Visit the ship outfitter',interaction:'services'});
});

test('auto-tracking follows completions but respects an explicit untrack',()=>{
 const s=C.fresh();s.quest='legal-offer';s.location='meridian';s.story.flags.rookIntroduced=true;M.sync(s,C);
 assert.equal(M.tracked(s,C)?.id,'first-station','at Meridian the flight circuit is behind you');
 M.untrack(s);M.sync(s,C);assert.equal(M.tracked(s,C),null);
 assert.equal(C.restore(JSON.stringify(s)).universe.autoTrack,false);
 for(const id of M.trainingIds)P.mark(s,id);M.sync(s,C);
 assert.equal(M.tracked(s,C),null,'an untracked log stays untracked');
 assert(M.track(s,'legal-offer',C)===false);
 assert(M.track(s,'first-station',C));
 for(const id of M.stationIds)P.mark(s,id);M.sync(s,C);
 assert.notEqual(M.tracked(s,C)?.id,'first-station');
 assert.equal(s.universe.autoTrack,true,'completing the tracked mission resumes automatic tracking');
});

test('tracking and independent objectives survive legacy save restoration',()=>{
 const s=C.fresh();s.quest='legal-offer';s.location='meridian';
 s.progression.opening={version:2,hologram:false,pistol:true,cans:[0,1,2,3]};
 s.progression.flags.maraShipHandoff=true;s.progression.flags.board=true;
 M.sync(s,C);assert(M.track(s,'meet-rook',C));
 const restored=C.restore(JSON.stringify(s));assert(restored);
 assert.equal(M.tracked(restored,C)?.id,'meet-rook');
 assert.equal(M.all(restored,C).find(m=>m.id==='meet-rook').objectives.find(o=>o.id==='dock').complete,true);
 assert.equal(M.all(restored,C).find(m=>m.id==='meet-rook').objectives.find(o=>o.id==='speak').complete,false);
});

test('Meridian follows the owner’s reference: hangar, door, narrow corridor, living area and store on the left, bar and seating at the end',()=>{
 const room=Meridian.layout(),R=room.rooms,find=id=>room.shell.find(o=>o.id===id).position;
 const door=room.shell.find(o=>o.id==='crew-pressure-door');assert.ok(door.position[2]===R.hangar.z1&&door.position[2]===R.corridor.z0,'the hangar door leads straight into the corridor');
 assert.ok(R.corridor.x1-R.corridor.x0<=door.size[0]+1.5,'the corridor is only a little wider than its door');
 assert.ok(R.living.z0>=R.hangar.z1,'the living area is not in the hangar');
 const quarters=find('quarters-door'),shop=find('shop-counter'),bar=find('bar-counter');
 assert.ok(quarters[0]<0&&quarters[2]>R.corridor.z0&&quarters[2]<R.store.z0,'living area off the left of the corridor, before the store');
 assert.ok(shop[0]<0&&shop[2]>quarters[2]&&shop[2]<R.hall.z0,'the store off the corridor, between the living area and the bar');
 assert.ok(bar[0]<0&&bar[2]>R.hall.z0,'the bar at the far end, on the left');
 // The owner's picture (9 Dec 2026): five lounge booths, three under the observation window and two under the aft window.
 const booths=room.furniture.booths;assert.equal(booths.length,5);
 assert.ok(booths.every(b=>b.x>bar[0]+5&&b.z>R.hall.z0)&&booths.filter(b=>b.opens==='-x').length===3&&booths.filter(b=>b.opens==='-z').length===2,'booths across from the bar, under the windows');
 assert.ok(room.furniture.tables.length===5&&room.furniture.tables.every(t=>booths.some(b=>b.id===t.booth)),'each booth has its table');
 assert.ok(find('observation-glass')[0]>0&&find('aft-window')[2]>=R.hall.z1,'windows along the seating side and the end of the hall');
 assert.ok(room.furniture.pods.length>=8&&!room.furniture.bunks.length,'sleeping pods, not beds');
 // Straight down the middle from the hangar door to the aft booths (which now stand under the aft window).
 door.open=true;for(let z=5;z<=57;z+=1)assert.equal(Explorer.blocked(0,z,room),false,'route blocked at z='+z);
 assert.equal(Explorer.select({x:-7.4,z:51,yaw:-Math.PI/2},room)?.id,'nyx');
});

test('a registered multi-objective mission completes only after each required event',()=>{
 assert(M.define('test-bounty',{title:'Test bounty',type:'bounty',objectives:[{id:'find',label:'Find target'},{id:'destroy',label:'Destroy target'}]}));
 const s=C.fresh();M.acquire(s,'test-bounty');
 assert(M.complete(s,'test-bounty','find',C));
 assert.equal(M.all(s,C).find(m=>m.id==='test-bounty').completed,false);
 assert(M.complete(s,'test-bounty','destroy',C));
 assert.equal(M.all(s,C).find(m=>m.id==='test-bounty').completed,true);
});

test('boarding after the opening unlocks the Flight Training Mission Log',()=>{
 const s=C.fresh();s.progression.opening={version:2,hologram:true,pistol:true,cans:[0,1,2,3]};
 for(const id of ['move','look','interact','draw','aim','fire','reload','groundCombat'])P.mark(s,id);
 assert(C.beginJourney(s));assert.equal(s.universe.missionLogUnlocked,true);
 assert.equal(M.tracked(s,C)?.id,'flight-training');
});
