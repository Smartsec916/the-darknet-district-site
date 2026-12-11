const test=require('node:test'),assert=require('node:assert/strict');
const port=require('../void-runner/high-quay-port.js'),U=require('../void-runner/universe.js');
const explorer=require('../void-runner/exploration-controller.js');

test('High Quay Skyport is a planetside landing in the Stale System, on the same world as Low Quay',()=>{
 const place=U.locations['high-quay'];
 assert.equal(place.system,'stale');assert.ok(U.planetside('high-quay'));
 assert.equal(place.world,U.locations['low-quay'].world);
 // A hop between two pads on one world is a short atmospheric flight: nothing intercepts it.
 const hop=U.route('low-quay','high-quay');assert.equal(hop.interdiction,false);
 // Every other Stale route keeps the rule it had.
 assert.equal(U.route('low-quay','stale-arrival').interdiction,true);
});

test('every point a pilot uses on the Skyport deck stands on open ground',()=>{
 const place=port.layout();
 assert.equal(place.location,'high-quay');
 assert.ok(!explorer.blocked(place.spawn[0],place.spawn[2],place),'arrival point');
 for(const item of place.interactions)assert.ok(!explorer.blocked(item.position[0],item.position[2],place),item.id+' can be reached');
 for(const action of ['board','services','maintenance','hq-port-terminal','manifest-terminal','quay-freight-door'])assert.ok(place.interactions.some(i=>i.action===action),action);
 // Both scanner lanes and the freight lane's ends are walkable; the scanner bodies are not.
 for(const x of port.LANES)for(let z=port.HALL.z0+1.5;z<port.HALL.z1+3;z+=.5)assert.ok(!explorer.blocked(x,z,place),'lane '+x+' at '+z);
 assert.ok(!explorer.blocked(port.PORT_SIDE[0],port.PORT_SIDE[2],place),'city-side arrival');
 // The home pad is clear for the ship and its stairs.
 const b=port.BERTHS[port.HOME];assert.ok(!explorer.blocked(b.x+8,b.z,place));
});

test('the ship stands at whichever of the two Quay landings the pilot walks onto',()=>{
 const state={location:'low-quay',story:{flags:{shipAccess:'granted'}}};
 assert.equal(port.berthHere(state,'high-quay'),true);assert.equal(state.location,'high-quay');
 assert.equal(port.berthHere(state,'high-quay'),false);
 assert.equal(port.berthHere(state,'low-quay'),true);assert.equal(state.location,'low-quay');
 // A ship parked on another world does not follow the pilot, and a pilot without a ship has nothing to move.
 const away={location:'earth',story:{flags:{}}};assert.equal(port.berthHere(away,'high-quay'),false);assert.equal(away.location,'earth');
 const none={location:'low-quay',story:{flags:{shipAccess:'none'}}};assert.equal(port.berthHere(none,'high-quay'),false);assert.equal(none.location,'low-quay');
});

test('the cargo desk reads back the hold and the job as the save has them',()=>{
 assert.deepEqual(port.manifest({},6),{hold:[],used:0,capacity:6,job:null,empty:true});
 const m=port.manifest({progression:{cargo:[{id:'medical',units:2},{id:'parts',units:1}]},contract:'m013'},6);
 assert.equal(m.used,3);assert.equal(m.job,'m013');assert.equal(m.empty,false);assert.equal(m.hold.length,2);
});
