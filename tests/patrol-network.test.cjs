const test = require('node:test');
const assert = require('node:assert/strict');
const U = require('../void-runner/universe.js');
const signals = require('../void-runner/signals.js');
const scan = require('../void-runner/warflying-scan.js');
const C = require('../void-runner/campaign.js');
const nav = require('../void-runner/nav-coords.js');
const map = require('../void-runner/flight-nav.js');
const manifest = require('../void-runner/save-manifest.json');

for (const system of ['sol', 'stale']) {
  test(system + ' has a reachable patrol station and four independent relay contacts', () => {
    const state = C.startDistrictCampaign(C.fresh());
    C.awardStarterShip(state);
    nav.grant(state, 'test');
    if (system === 'sol') assert(state.universe.discoveredLocations.includes('stale-arrival'), 'Rook provides the Stale transit route');
    state.location = U.systems[system].hub;
    U.visit(state);
    const network = U.patrolNetworks[system];
    const relays = Object.entries(U.locations).filter(([, place]) => place.type === 'relay' && place.system === system);
    assert.equal(relays.length, 4);
    assert.equal(Object.values(U.locations).filter(p => p.patrol && p.system === system).length, 1);
    const seen = new Set();
    for (const [id, place] of [[network.station, U.locations[network.station]], ...relays]) {
      assert(manifest.locations.includes(id));
      assert.equal(manifest.locationSystems[id], system);
      assert.equal(map.entries(state, U, []).find(e => e.id === id)?.kind, place.type);
      assert(U.direction(state.location, id));
      assert(!seen.has(String(U.chartPoint(id).position)));
      seen.add(String(U.chartPoint(id).position));
      assert.equal(place.missionDestination, false);
      if (place.type === 'relay') {
        assert.equal(signals.source(place.signalId).location, id);
        assert.deepEqual(U.chartPoint(place.signalId), U.chartPoint(id));
        assert(scan.routeSources(network.station, id).some(p => p.source.id === place.signalId));
        assert.equal(signals.source('station:' + id), null);
        const pilot = structuredClone(state);
        assert(C.chooseDestination(pilot, id));
        const arrival = C.complete(pilot);
        assert(arrival.connection);
        assert.equal(pilot.location, id);
        assert.equal(pilot.universe.station, null);
        assert(U.destinations(pilot).includes(network.station));
      }
    }
  });
}

