/* Ship scanning (void-runner/ship-scan.js): open-space sites, the active sweep and the passive listen, resolving contacts, recovering evidence and salvage,
   what is saved, the Graveyard's daily field, and the universe's new places (three sites and Crosspoint Station). The browser half is ship-scan-game.js. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=p=>path.join(__dirname,'..',p);
const S=require(R('void-runner/ship-scan.js')),T=require(R('void-runner/trade-goods.js')),U=require(R('void-runner/universe.js')),C=require(R('void-runner/campaign.js')),V=require(R('void-runner/sensors.js'));
const P=require(R('void-runner/progression.js')),K=require(R('void-runner/keymap.js')),G=require(R('void-runner/rook-cargo-gen.js')),W=require(R('void-runner/warp.js')),N=require(R('void-runner/flight-nav.js'));
const DAY=86400000,NOW=Date.UTC(2026,11,11,12),SITES=['stale-outer-lane','stale-graveyard','stale-relay-09'];
const save=()=>({story:{flags:{}},progression:{cargo:[]}});
const ORIGIN={x:0,y:0,z:0},at=(site,id,off=0)=>{const c=site.contacts.find(x=>x.id===id);return {x:c.pos[0],y:c.pos[1],z:c.pos[2]-off};};
const lane=()=>{const site=S.site('stale-outer-lane',NOW);return {site,session:S.fresh(site)};};
const state=(x,id)=>S.stateOf(x.session,id);
const resolve=(x,id,mode='active')=>{S.sweep(x.session,x.site,at(x.site,id,60),mode);S.sweep(x.session,x.site,at(x.site,id,60),mode);return state(x,id);};

test('the three sites and Crosspoint Station are Stale System places; a site is open space with no dock and is never a freight destination',()=>{
 for(const id of SITES){const l=U.locations[id];assert.equal(l.system,'stale',id);assert.equal(l.type,'site',id);assert.equal(U.openSpace(id),true,id);assert.equal(l.missionDestination,false,id+' is never a mission or freight destination');assert.equal(U.planetside(id),false);assert.ok(S.has(id),id+' has something to scan');}
 assert.deepEqual([U.locations['stale-outer-lane'].name,U.locations['stale-graveyard'].name,U.locations['stale-relay-09'].name],['Stale Outer Lane','The Graveyard','Relay 09']);
 assert.deepEqual(SITES.map(id=>U.locations[id].district),['STALE / OUTER SHIPPING LANE','STALE / DEBRIS FIELD','STALE / COMMS RELAY']);
 const x=U.locations.crosspoint;assert.deepEqual([x.name,x.district,x.bar,x.type,x.system,x.ownerFaction,x.securityFaction],['Crosspoint Station','STALE / NEUTRAL EXCHANGE','Crosspoint Commons','station','stale',null,'neutral']);
 assert.equal(U.openSpace('crosspoint'),false);assert.equal(x.missionDestination,true,'Crosspoint is an ordinary destination');assert.equal(U.openSpace('stale-arrival'),true);assert.equal(U.openSpace('low-quay'),false);
 // the rule is the type, not a list of names: every freight pool is built from missionDestination
 assert.ok(!G.defaults().destinations.some(id=>U.locations[id].type==='site'),'the freight desk offers no site');assert.ok(G.defaults().destinations.includes('crosspoint'));
 const s=C.fresh();s.quest='open';for(const id of Object.keys(U.locations))U.discover(s,id);
 for(let n=0;n<40;n++){s.story.flags.rookRuns=n;const r=C.rookRun(s);assert.ok(U.locations[r.destination].type!=='site',r.destination);}
 for(const f of ['campaign.js','rook-cargo-gen.js'])assert.ok(!/stale-outer-lane|stale-graveyard|stale-relay-09/.test(fs.readFileSync(R('void-runner/'+f),'utf8')),f+' names no site (no denylist)');
});

test('nothing reveals the new places early: none is known in a new campaign, by Rook\'s coordinates, or by arriving in the system',()=>{
 const s=C.fresh(),NC=require(R('void-runner/nav-coords.js'));const mine=[...SITES,'crosspoint'];
 assert.ok(!mine.some(id=>s.universe.discoveredLocations.includes(id)));
 s.story.flags={};NC.grant(s,'test');assert.ok(!mine.some(id=>s.universe.discoveredLocations.includes(id)),'Rook\'s coordinates do not cover them');
 s.location='stale-arrival';U.visit(s);assert.ok(s.universe.discoveredLocations.includes('low-quay'));assert.ok(!mine.some(id=>s.universe.discoveredLocations.includes(id)),'arriving in Stale adds only Low Quay');
 assert.ok(!mine.some(id=>U.destinations(s).includes(id)));
 // a mission's `location` unlock is U.discover: then it is a local destination, and from there the pilot can fly on
 assert.equal(U.discover(s,'stale-outer-lane'),true);assert.ok(U.destinations(s).includes('stale-outer-lane'),'a known site is a local flight destination');
 s.universe.freeTravel=true;s.quest='open';assert.equal(C.chooseDestination(s,'stale-outer-lane'),true);assert.equal(C.flight(s).destination,'stale-outer-lane');
});

test('arriving at a site leaves the ship in flight: no dock, no station, and the way on (back to Low Quay or High Quay) is open',()=>{
 const s=C.fresh();s.quest='open';s.universe.freeTravel=true;s.location='low-quay';U.visit(s);U.discover(s,'stale-outer-lane');U.discover(s,'high-quay');U.discover(s,'crosspoint');
 assert.equal(C.chooseDestination(s,'stale-outer-lane'),true);const credits=s.credits,done=C.complete(s);
 assert.equal(done.connection,true,'handled like an arrival point: the flight goes on');assert.equal(s.location,'stale-outer-lane');assert.equal(s.universe.station,null,'not docked anywhere');assert.equal(s.credits,credits,'no docking fee or repair bill');
 assert.equal(s.universe.currentSystem,'stale');assert.ok(s.universe.visitedLocations.includes('stale-outer-lane'));
 assert.deepEqual(U.destinations(s).filter(id=>U.system(id)==='stale').sort(),['crosspoint','high-quay','low-quay']);
 assert.equal(W.create('stale-outer-lane','high-quay').phase,'align','leaving a site starts aligned in open space, with no hangar departure');assert.equal(W.create('low-quay','stale-outer-lane').phase,'departure');
 assert.equal(U.route('stale-outer-lane','high-quay').kind,'local');
 assert.equal(C.chooseDestination(s,'high-quay'),true);const back=C.complete(s);assert.ok(!back.connection);assert.equal(s.location,'high-quay');assert.deepEqual(s.universe.station,{location:'high-quay'});
 // a save made at the site loads back there, still in flight
 const t=C.fresh();t.quest='open';t.universe.freeTravel=true;t.location='stale-relay-09';U.discover(t,'stale-relay-09');U.visit(t);P.checkpoint(t,t.location);const loaded=C.restore(JSON.stringify(t));assert.equal(loaded.location,'stale-relay-09');assert.equal(loaded.universe.station,null);
 assert.equal(N.entries({...s,location:'low-quay',universe:{...s.universe}},U,[]).find(e=>e.id==='stale-outer-lane').kind,'site');
});

test('the new places are in the save manifest, on the chart inside the Stale System, and the server maps them to it',()=>{
 const manifest=JSON.parse(fs.readFileSync(R('void-runner/save-manifest.json'),'utf8'));
 for(const id of [...SITES,'crosspoint']){assert.ok(manifest.locations.includes(id),id+' in the manifest');const p=U.chartPoint(id);assert.equal(p.system,'stale');assert.ok(Math.hypot(...p.position)<U.chart.systems.stale.radius,id+' inside the system');
  assert.ok(U.direction('low-quay',id),'a heading from Low Quay to '+id);assert.match(fs.readFileSync(R('void_runner_api.py'),'utf8'),new RegExp("'"+id+"':'stale'"),id+' on the server');}
 const points=[...SITES,'crosspoint','low-quay','high-quay','stale-arrival'].map(id=>U.chart.points[id].join());assert.equal(new Set(points).size,points.length,'no two places share a point');
 const L=require(R('void-runner/station-layouts.js'));assert.ok(L.meridianClass.includes('crosspoint'),'Crosspoint is a walk-in station on the common plan');
 const plan=L.layout('crosspoint');assert.equal(plan.name,'CROSSPOINT STATION');assert.ok(plan.interactions.some(i=>i.action==='board'));assert.ok(Object.keys(plan.rooms).length>2,'the full interior, not a bare hangar');
});

test('the sweep key: V by default, on the flight KeyMap, and an older saved key set keeps every key it had',()=>{
 assert.equal(K.DEFAULTS.scan,'KeyV');assert.equal(K.FLIGHT_LABEL.scan,'Scan / listen');
 const keys=K.place(K.entries('flight',K.DEFAULTS));assert.equal(keys.keys.find(k=>k.code==='KeyV').label,'Scan / listen');assert.deepEqual(keys.conflicts,[]);
 const load=saved=>{delete require.cache[require.resolve(R('void-runner/input.js'))];globalThis.localStorage={getItem:()=>saved===undefined?null:JSON.stringify(saved),setItem(){}};const I=require(R('void-runner/input.js'));delete globalThis.localStorage;return I;};
 const I=load();assert.equal(I.defaults.scan,'KeyV');const old={...I.defaults};delete old.scan;
 assert.equal(load(old).bindings.scan,'KeyV');const mine=load({...old,missile:'KeyV',previous:'KeyF'});assert.equal(mine.bindings.missile,'KeyV','the player\'s V stays theirs');assert.equal(mine.bindings.scan,'KeyH');
 for(const f of ['menu.js','unified-controls.js'])assert.match(fs.readFileSync(R('void-runner/'+f),'utf8'),/'scan'\)\s*(globalThis|root)\.VoidShipScanGame\?\.press\(\)/,f+' sends the key to the scanner');
});

test('an active sweep finds contacts in range as unidentified, with range only; a second sweep from close by resolves one',()=>{
 const x=lane(),first=S.sweep(x.session,x.site,ORIGIN,'active');
 assert.equal(first.first,true);assert.deepEqual(first.detected,['lane-debris-a','lane-debris-b','lattice-wren']);assert.deepEqual(first.resolved,[]);
 assert.equal(state(x,'second-harvest'),'hidden','the far hull is beyond a sweep from the arrival point');
 const seen=S.view(x.session,x.site,ORIGIN,save());
 for(const v of seen.filter(v=>v.state==='detected')){assert.equal(v.name,S.UNKNOWN);assert.equal(v.kind,'contact');assert.equal(v.detail,null);assert.equal(v.action,null);assert.ok(v.range>0);}
 for(const v of seen.filter(v=>v.state==='hidden'))assert.deepEqual([v.kind,v.name,v.detail,v.action],[null,null,null,null],'a contact not yet found gives away nothing');
 assert.ok(!JSON.stringify(seen).includes('LATTICE WREN')&&!JSON.stringify(seen).includes('Communion'),'no name or detail before it is earned');
 // sweeping again from the same place changes nothing: too far to resolve
 const again=S.sweep(x.session,x.site,ORIGIN,'active');assert.equal(again.first,false);assert.deepEqual([again.detected,again.resolved],[[],[]]);
 // one sweep moves a contact one stage at most, even from right beside it
 const y=lane(),near=at(y.site,'lane-debris-a',40);assert.deepEqual(S.sweep(y.session,y.site,near,'active').resolved,[]);assert.equal(state(y,'lane-debris-a'),'detected');
 assert.deepEqual(S.sweep(y.session,y.site,near,'active').resolved,['lane-debris-a']);
 const v=S.view(y.session,y.site,near,save()).find(v=>v.id==='lane-debris-a');assert.deepEqual([v.kind,v.name,v.detail],['debris','Hull plating','Hull plating and a cargo door. Communion registry paint. No power, no heat.']);
 // just outside the resolve range it stays unidentified; just inside it resolves
 const z=lane(),R1=S.ranges().resolve;S.sweep(z.session,z.site,ORIGIN,'active');S.sweep(z.session,z.site,at(z.site,'lattice-wren',R1+5),'active');assert.equal(state(z,'lattice-wren'),'detected');
 S.sweep(z.session,z.site,at(z.site,'lattice-wren',R1-5),'active');assert.equal(state(z,'lattice-wren'),'resolved');
 assert.ok(S.ranges({range:560,passiveRange:150}).sweep===2*S.ranges().sweep&&S.ranges({range:560,passiveRange:150}).passive===2*S.ranges().passive,'a better sensor set reaches further');
});

test('the site text (PROPOSED wording) is word for word, and each hook gives the evidence id the missions ask for',()=>{
 const L=S.SITES['stale-outer-lane'],by=Object.fromEntries(L.contacts.map(c=>[c.id,c]));
 assert.deepEqual(L.events,{first:'lane-sweep',all:[{of:['lane-debris-a','lane-debris-b'],gives:'lane-debris'}]});
 assert.equal(by['lane-debris-b'].detail,'A drive bell, cold, sheared at the mounts. Whatever it came from was under thrust when it was hit.');
 assert.deepEqual([by['lattice-wren'].name,by['lattice-wren'].detail,by['lattice-wren'].gives],['LATTICE WREN','Communion freighter Lattice Wren. Hold two is open to space. Reactor cold. No life signs.','wren-found']);
 assert.deepEqual([by['lattice-wren'].action.id,by['lattice-wren'].action.label,by['lattice-wren'].action.gives,by['lattice-wren'].action.once],['wren-recorder','RECOVER FLIGHT RECORDER','wren-recorder',true]);
 assert.deepEqual([by['wren-pod-1'].detail,by['wren-pod-1'].action.label,by['wren-pod-1'].action.cargo,by['wren-pod-1'].needs],['A sealed cargo pod, tumbling. Machine parts by the manifest tag.','RECOVER CARGO POD',{id:'machine-parts',units:1},['lattice-wren']]);
 assert.deepEqual([by['wren-pod-2'].detail,by['wren-pod-2'].action.cargo],['A split cargo pod. Mostly frame, some of it worth cutting.',{id:'hull-scrap',units:1}]);
 assert.deepEqual([by['second-harvest'].name,by['second-harvest'].detail,by['second-harvest'].gives,by['second-harvest'].action],['SECOND HARVEST','Natural Order grain carrier Second Harvest. Adrift, holds open, grain frozen in a trail behind her. Her recorder bay is empty.','harvest-found',undefined]);
 const Rl=Object.fromEntries(S.SITES['stale-relay-09'].contacts.map(c=>[c.id,c]));
 assert.deepEqual([Rl['relay-09'].name,Rl['relay-09'].detail,Rl['relay-09'].gives,Rl['relay-09'].powered,!!Rl['relay-09'].quiet],['RELAY 09','Stale traffic repeater, registered to Skyport control. A second antenna array is bolted to the mast. It is not on the registry drawing.','relay-survey',true,false]);
 assert.deepEqual([Rl['relay-09'].action.id,Rl['relay-09'].action.label,Rl['relay-09'].action.gives,Rl['relay-09'].action.radarFlag],['relay-log','COPY THE TRAFFIC LOG','relay-log','r09Seen']);
 assert.deepEqual([Rl['relay-tap'].name,Rl['relay-tap'].detail,Rl['relay-tap'].gives,Rl['relay-tap'].quiet,Rl['relay-tap'].powered],['Unregistered receiver','A receiver the size of a cargo pod, painted to match the dark. It hears every transponder that passes the relay and sends the list on a narrow beam, out of the system.','tap-found',true,true]);
 assert.deepEqual([Rl['relay-tap'].action.id,Rl['relay-tap'].action.label,Rl['relay-tap'].action.gives],['tap-memory','PULL THE MEMORY CORE','tap-memory']);
 const Q=S.SITES['stale-graveyard'].contacts[0];assert.deepEqual([Q.name,Q.detail,Q.action],['ORCHARD QUEEN','A bulk hauler, older than the pulse. Stripped to the ribs years ago. Nobody remembers whose she was.',undefined]);assert.equal(S.SITES['stale-graveyard'].events.first,undefined);
 assert.deepEqual([...S.EVIDENCE].sort(),['harvest-found','lane-debris','lane-sweep','relay-log','relay-survey','tap-found','tap-memory','wren-found','wren-recorder']);
 for(const site of Object.values(S.SITES))for(const c of site.contacts){if(c.action?.cargo)assert.ok(T.GOODS[c.action.cargo.id]?.salvage,c.id+' gives a salvage good');for(const n of c.needs||[])assert.ok(site.contacts.some(o=>o.id===n));}
});

test('evidence is offered as it is earned: the first sweep, each resolved contact, and both pieces of debris together',()=>{
 const x=lane();assert.deepEqual(S.offers(x.session,x.site),[]);
 S.sweep(x.session,x.site,ORIGIN,'active');assert.deepEqual(S.offers(x.session,x.site),['lane-sweep']);
 resolve(x,'lane-debris-a');assert.deepEqual(S.offers(x.session,x.site),['lane-sweep'],'one piece of debris is not the set');
 resolve(x,'lane-debris-b');assert.deepEqual(S.offers(x.session,x.site),['lane-sweep','lane-debris']);
 resolve(x,'lattice-wren');assert.ok(S.offers(x.session,x.site).includes('wren-found'));assert.ok(!S.offers(x.session,x.site).includes('wren-recorder'),'the recorder is an action, not a sighting');
 // an earned sighting stays on offer for the rest of the visit, so the order the mission asks in never dead-ends
 assert.deepEqual(S.offers(x.session,x.site),S.offers(x.session,x.site));
 const y=lane();S.sweep(y.session,y.site,ORIGIN,'passive');assert.deepEqual(S.offers(y.session,y.site),['lane-sweep'],'a listen counts as the first sweep');
});

test('a contact that needs another is not picked out until that one is resolved',()=>{
 const x=lane(),wren=at(x.site,'lattice-wren',60);S.sweep(x.session,x.site,wren,'active');
 assert.equal(state(x,'wren-pod-1'),'hidden');assert.equal(state(x,'wren-pod-2'),'hidden');assert.equal(state(x,'lattice-wren'),'detected');
 const second=S.sweep(x.session,x.site,wren,'active');assert.deepEqual(second.resolved,['lattice-wren']);assert.deepEqual(second.detected,['wren-pod-1','wren-pod-2'],'the pods separate from the wreck once it is understood');
 assert.deepEqual(S.sweep(x.session,x.site,wren,'active').resolved,['wren-pod-1','wren-pod-2']);
});

test('running dark: a listen hears only what is powered, at shorter range, and only a listen finds the quiet receiver',()=>{
 const x=lane();const heard=S.sweep(x.session,x.site,at(x.site,'lattice-wren',30),'passive');assert.deepEqual([heard.mode,heard.detected,heard.resolved],['passive',[],[]],'cold wreckage makes no sound');
 const relay=()=>{const site=S.site('stale-relay-09',NOW);return {site,session:S.fresh(site)};};
 // active: the relay, never the tap, from any distance
 const a=relay();S.sweep(a.session,a.site,ORIGIN,'active');assert.equal(state(a,'relay-09'),'detected');assert.equal(state(a,'relay-tap'),'hidden');
 for(let i=0;i<4;i++)S.sweep(a.session,a.site,at(a.site,'relay-tap',10),'active');assert.equal(state(a,'relay-tap'),'hidden','an active sweep never finds it');assert.equal(state(a,'relay-09'),'resolved');
 // dark: the relay from the arrival point, the tap only from close by
 const d=relay();assert.deepEqual(S.sweep(d.session,d.site,ORIGIN,'passive').detected,['relay-09']);assert.equal(state(d,'relay-tap'),'hidden','too far to hear');
 assert.ok(S.distance(d.site.contacts[0],ORIGIN)<S.ranges().passive&&S.ranges().passive<S.ranges().sweep&&S.ranges().quiet<S.ranges().passive);
 const close=at(d.site,'relay-09',40);const r2=S.sweep(d.session,d.site,close,'passive');assert.deepEqual(r2.resolved,['relay-09']);assert.deepEqual(r2.detected,['relay-tap']);
 assert.deepEqual(S.sweep(d.session,d.site,close,'passive').resolved,['relay-tap']);assert.deepEqual(S.offers(d.session,d.site),['relay-survey','tap-found']);
 // once heard, an active sweep still cannot resolve it
 const m=relay();S.sweep(m.session,m.site,at(m.site,'relay-tap',20),'passive');assert.equal(state(m,'relay-tap'),'detected');S.sweep(m.session,m.site,at(m.site,'relay-tap',20),'active');assert.equal(state(m,'relay-tap'),'detected');
 // emissions: only an active sweep raises them, through the ship's one sensor state, and only for a few seconds
 const s=V.create();V.step(s,0);const quiet=s.signature.total;assert.equal(V.ping(s,S.TUNE.pulseSeconds,S.TUNE.pulseGain),true);V.step(s,.1);assert.ok(s.signature.total>quiet*1.5,'louder while the pulse lasts');
 V.step(s,S.TUNE.pulseSeconds);assert.equal(s.signature.total,quiet,'and back to normal after it');s.radar=false;assert.equal(V.ping(s,4,1.5),false,'a dark ship does not ping');V.step(s,.1);assert.ok(s.signature.total<quiet);
});

test('an action needs the contact resolved, the ship close and slow; evidence goes only to a step that asks for it',()=>{
 const x=lane(),s=save(),far=at(x.site,'lattice-wren',60),near=at(x.site,'lattice-wren',30),wants={wanted:e=>e==='wren-recorder'};
 assert.equal(S.canAct(s,x.session,x.site,'lattice-wren',{ship:near,speed:5,...wants}).reason,'unresolved');assert.equal(S.canAct(s,x.session,x.site,'lane-debris-a',{ship:near}).reason,'none');
 resolve(x,'lattice-wren');
 assert.equal(S.canAct(s,x.session,x.site,'lattice-wren',{ship:far,speed:5,...wants}).reason,'far');assert.equal(S.canAct(s,x.session,x.site,'lattice-wren',{ship:near,speed:S.TUNE.slowSpeed+1,...wants}).reason,'fast');
 assert.equal(S.canAct(s,x.session,x.site,'lattice-wren',{ship:near,speed:5,...wants}).ok,true);assert.equal(S.canAct(s,x.session,x.site,'lattice-wren',{ship:far,speed:5,holding:true,...wants}).ok,true,'a hold already begun tolerates a little drift');
 // nobody asks for the recorder yet: nothing happens and nothing is used up
 const early=S.act(s,x.session,x.site,'lattice-wren',{ship:near,speed:5,wanted:()=>false});assert.deepEqual([early.ok,early.reason],[false,'unwanted']);assert.deepEqual(s.story.flags,{});assert.equal(S.done(s,x.site,x.site.contacts[2]),false);
 // the mission step asks: the evidence is handed over and the action is marked done
 const got=S.act(s,x.session,x.site,'lattice-wren',{ship:near,speed:5,...wants});assert.deepEqual([got.ok,got.evidence,got.cargo],[true,'wren-recorder',null]);assert.equal(s.story.flags.ssLane,1);assert.deepEqual(s.progression.cargo,[],'evidence never takes hold space');
 assert.equal(S.act(s,x.session,x.site,'lattice-wren',{ship:near,speed:5,wanted:()=>false}).reason,'done');assert.equal(S.view(x.session,x.site,near,s).find(v=>v.id==='lattice-wren').done,true);
 // a step that asks again (a replayed mission) is never dead-ended by the saved bit
 assert.equal(S.act(s,x.session,x.site,'lattice-wren',{ship:near,speed:5,...wants}).evidence,'wren-recorder');assert.equal(s.story.flags.ssLane,1);
});

test('salvage goes into the one hold, once: no second unit from the same pod, in this visit or after a reload',()=>{
 const x=lane(),s=save();resolve(x,'lattice-wren');S.sweep(x.session,x.site,at(x.site,'wren-pod-1',20),'active');assert.equal(state(x,'wren-pod-1'),'resolved');
 const ctx={ship:at(x.site,'wren-pod-1',20),speed:6,capacity:2,extra:0};
 const got=S.act(s,x.session,x.site,'wren-pod-1',ctx);assert.deepEqual([got.ok,got.cargo,got.evidence],[true,{id:'machine-parts',units:1},null]);assert.deepEqual(s.progression.cargo,[{id:'machine-parts',units:1}]);assert.equal(s.story.flags.ssLane,2);
 assert.deepEqual(S.act(s,x.session,x.site,'wren-pod-1',ctx),{ok:false,reason:'done'});assert.equal(T.count(s,'machine-parts'),1,'the second try gives nothing');
 // a reload: the visit's memory is gone, the saved bit is not
 const loaded=JSON.parse(JSON.stringify(s)),y=lane();resolve(y,'lattice-wren');S.sweep(y.session,y.site,ctx.ship,'active');
 assert.equal(S.view(y.session,y.site,ctx.ship,loaded).find(v=>v.id==='wren-pod-1').done,true);assert.equal(S.act(loaded,y.session,y.site,'wren-pod-1',ctx).reason,'done');assert.equal(T.count(loaded,'machine-parts'),1);
 // the other pod is still there, and both bits are kept
 S.sweep(y.session,y.site,at(y.site,'wren-pod-2',20),'active');const two=S.act(loaded,y.session,y.site,'wren-pod-2',{...ctx,ship:at(y.site,'wren-pod-2',20)});assert.deepEqual(two.cargo,{id:'hull-scrap',units:1});assert.equal(loaded.story.flags.ssLane,6);
 // the bit is written by the same call that loads the cargo, before the cargo goes aboard
 const src=fs.readFileSync(R('void-runner/ship-scan.js'),'utf8');assert.ok(src.indexOf('mark(s,at,a);')<src.indexOf('Trade.add(s,load.id')&&src.indexOf('mark(s,at,a);')>0);
});

test('a full hold leaves the pod where it is: nothing is taken and nothing is marked',()=>{
 const x=lane(),s=save();resolve(x,'lattice-wren');const spot=at(x.site,'wren-pod-1',20);S.sweep(x.session,x.site,spot,'active');
 s.progression.cargo=[{id:'grain',units:2}];
 assert.deepEqual(S.act(s,x.session,x.site,'wren-pod-1',{ship:spot,speed:6,capacity:2,extra:0}),{ok:false,reason:'full'});assert.deepEqual(s.story.flags,{});assert.deepEqual(s.progression.cargo,[{id:'grain',units:2}]);
 // a contract's cargo counts against the same hold
 s.progression.cargo=[];assert.equal(S.act(s,x.session,x.site,'wren-pod-1',{ship:spot,speed:6,capacity:2,extra:2}).reason,'full');
 // room made: now it comes aboard
 assert.equal(S.act(s,x.session,x.site,'wren-pod-1',{ship:spot,speed:6,capacity:2,extra:1}).ok,true);assert.equal(T.used(s),1);
});

test('the relay remembers a ship that copies its log with the radar on, and not one that does it dark',()=>{
 const run=dark=>{const site=S.site('stale-relay-09',NOW),session=S.fresh(site),s=save(),spot=at(site,'relay-09',30),mode=dark?'passive':'active';S.sweep(session,site,spot,mode);S.sweep(session,site,spot,mode);
  const r=S.act(s,session,site,'relay-09',{ship:spot,speed:5,dark,wanted:e=>e==='relay-log'});return {r,s};};
 const loud=run(false);assert.deepEqual([loud.r.ok,loud.r.evidence,loud.r.flag],[true,'relay-log','r09Seen']);assert.equal(loud.s.story.flags.r09Seen,true);assert.equal(loud.s.story.flags.ssRelay,1);
 const dark=run(true);assert.deepEqual([dark.r.ok,dark.r.evidence,dark.r.flag],[true,'relay-log',null]);assert.equal(dark.s.story.flags.r09Seen,undefined);
 // exploring before the mission asks sets nothing, radar or not
 const site=S.site('stale-relay-09',NOW),session=S.fresh(site),s=save(),spot=at(site,'relay-09',30);S.sweep(session,site,spot,'active');S.sweep(session,site,spot,'active');
 assert.equal(S.act(s,session,site,'relay-09',{ship:spot,speed:5,dark:false,wanted:()=>false}).reason,'unwanted');assert.deepEqual(s.story.flags,{});
});

test('the Graveyard: the same field for everyone on a day, a new one the next day, and each pod once per pilot per day',()=>{
 const today=S.site('stale-graveyard',NOW),same=S.site('stale-graveyard',NOW+5*3600000),tomorrow=S.site('stale-graveyard',NOW+DAY);
 assert.deepEqual(today.contacts,same.contacts,'one field per UTC day');assert.notDeepEqual(today.contacts.map(c=>c.pos),tomorrow.contacts.map(c=>c.pos),'dealt again the next day');assert.equal(today.day+1,tomorrow.day);
 for(let d=0;d<60;d++){const f=S.site('stale-graveyard',NOW+d*DAY),pods=f.contacts.filter(c=>c.kind==='pod'),scrap=f.contacts.filter(c=>c.kind==='debris'),wreck=f.contacts.filter(c=>c.kind==='wreck');
  assert.equal(f.contacts.length,9);assert.equal(pods.length,4);assert.equal(scrap.length,4);assert.deepEqual(wreck.map(c=>[c.id,c.name,!!c.action]),[['orchard-queen','ORCHARD QUEEN',false]]);
  assert.deepEqual(pods.map(c=>c.action.bit).sort(),[0,1,2,3]);assert.equal(new Set(f.contacts.map(c=>c.id)).size,9);assert.equal(new Set(scrap.map(c=>c.name)).size,4,'four different pieces of debris');
  for(const p of pods){assert.deepEqual(p.action.cargo.units,1);assert.ok(['hull-scrap','wiring-looms','coolant-cells','machine-parts'].includes(p.action.cargo.id));assert.equal(p.action.label,'RECOVER CARGO POD');assert.ok(p.detail.length>20);}
  for(const c of scrap){assert.ok(c.detail.length>20);assert.equal(c.action,undefined);}
  for(const a of f.contacts)for(const b of f.contacts)if(a!==b)assert.ok(Math.hypot(a.pos[0]-b.pos[0],a.pos[1]-b.pos[1],a.pos[2]-b.pos[2])>S.TUNE.actionRange,'no two contacts on top of each other (day '+d+': '+a.id+', '+b.id+')');}
 // two pilots, the same day: the same pods, each with their own "taken"
 const take=(s,site,id)=>{const session=S.fresh(site),spot=at(site,id,20);S.sweep(session,site,spot,'active');S.sweep(session,site,spot,'active');return S.act(s,session,site,id,{ship:spot,speed:5,capacity:3,extra:0});};
 const a=save(),b=save();assert.equal(take(a,today,'gy-pod-0').ok,true);assert.deepEqual([a.story.flags.gyDay,a.story.flags.gyTaken],[today.day,1]);assert.equal(take(a,today,'gy-pod-0').reason,'done');assert.equal(T.used(a),1);
 assert.equal(take(b,today,'gy-pod-0').ok,true,'another pilot still finds it');assert.equal(take(a,today,'gy-pod-2').ok,true);assert.equal(a.story.flags.gyTaken,5);
 // the next day the field is new and the mask starts again
 assert.equal(S.taken(a,tomorrow),0);assert.equal(take(a,tomorrow,'gy-pod-0').ok,true);assert.deepEqual([a.story.flags.gyDay,a.story.flags.gyTaken],[tomorrow.day,1]);assert.equal(T.used(a),3);
 assert.equal(take(a,tomorrow,'gy-pod-1').reason,'full','three units is all this hold takes');
 assert.deepEqual(S.offers(S.fresh(today),today),[]);const session=S.fresh(today);S.sweep(session,today,ORIGIN,'active');assert.deepEqual(S.offers(session,today),[],'the Graveyard gives no evidence');
});

test('what is saved fits the save rules: a handful of flags, safe integers and one boolean, and the cloud validator\'s key pattern',()=>{
 const s=save(),names=new Set();
 for(const id of SITES){const site=S.site(id,NOW),session=S.fresh(site);for(const c of site.contacts){if(!c.action)continue;session.known[c.id]='resolved';for(const n of c.needs||[])session.known[n]='resolved';
   const spot=at(site,c.id,10);s.progression.cargo=[];const r=S.act(s,session,site,c.id,{ship:spot,speed:5,dark:false,capacity:3,extra:0,wanted:()=>true});assert.equal(r.ok,true,c.id);}}
 for(const [k,v] of Object.entries(s.story.flags)){names.add(k);assert.match(k,/^[a-zA-Z][\w-]{0,63}$/);assert.ok(v===true||Number.isSafeInteger(v)&&v>=0,k+' is a boolean or a safe integer');}
 assert.deepEqual([...names].sort(),['gyDay','gyTaken','r09Seen','ssLane','ssRelay']);assert.deepEqual([s.story.flags.ssLane,s.story.flags.ssRelay,s.story.flags.gyTaken],[7,3,15]);
 for(const site of Object.values(S.SITES))for(const c of site.contacts)if(c.action)assert.ok(Number.isInteger(c.action.bit)&&c.action.bit>=0&&c.action.bit<30);
 // a save at each new place, with those flags, survives the campaign's own restore
 for(const id of [...SITES,'crosspoint']){const c=C.fresh();c.quest='open';c.universe.freeTravel=true;U.discover(c,id);c.location=id;U.visit(c);P.checkpoint(c,id);Object.assign(c.story.flags,s.story.flags);c.progression.cargo=[{id:'hull-scrap',units:1}];
  const back=C.restore(JSON.stringify(c));assert.equal(back.location,id);for(const k of names)assert.deepEqual(back.story.flags[k],s.story.flags[k],k+' at '+id);assert.deepEqual(back.progression.cargo,[{id:'hull-scrap',units:1}]);}
});

test('the browser half is loaded after everything it extends, and offers evidence only to a running collect step',()=>{
 const html=fs.readFileSync(R('void-runner.html'),'utf8'),order=[...html.matchAll(/src="void-runner\/([a-z0-9-]+\.js)"/g)].map(m=>m[1]),i=f=>order.indexOf(f);
 for(const f of ['sensors.js','sensor-integration.js','trade-goods.js','world-integration.js','docking-flight.js','mission-mechanics-game.js','ship-scan.js'])assert.ok(i(f)>=0&&i(f)<i('ship-scan-game.js'),f+' loads before ship-scan-game.js');
 // trade-window.js reuses the global name VoidTrade for player-to-player trading: the scan rules must have taken the cargo rules before that
 assert.ok(i('trade-goods.js')<i('ship-scan.js')&&i('ship-scan.js')<i('trade-window.js'),'ship-scan.js loads between trade-goods.js and trade-window.js');
 assert.equal(S.Trade,T);assert.ok(!/root\.VoidTrade|[^.]\bVoidTrade\./.test(fs.readFileSync(R('void-runner/ship-scan-game.js'),'utf8')),'the browser half uses VoidShipScan.Trade');
 assert.equal(html,fs.readFileSync(R('static/void-runner.html'),'utf8'));
 const g=fs.readFileSync(R('void-runner/ship-scan-game.js'),'utf8');
 assert.match(g,/x\.kind==='collect'&&x\.o&&x\.o\.evidence===evidence/);assert.match(g,/fire\(\{type:'collect',step:step\.key\}\)/);assert.match(g,/VoidSensors\.ping\(sensors\(\)/,'an active sweep raises emissions through the one sensor state');
 assert.ok(!/m0\d\d-|silent-freight/.test(g+fs.readFileSync(R('void-runner/ship-scan.js'),'utf8')),'no mission is named: missions ask by evidence id');
 // scan evidence is never copied off a page on foot (mission-mechanics-game.js auto-opens a document for a collect step that names no object)
 assert.match(fs.readFileSync(R('void-runner/mission-mechanics-game.js'),'utf8'),/k==='collect'&&!o\.object&&!o\.terminal&&[^;{]*!root\.VoidShipScan\?\.isEvidence\?\.\(o\.evidence\)[^;{]*\{run\[x\.key\+'\|doc'\]=1;openDoc\(x\);\}/);
 assert.equal(S.isEvidence('wren-recorder'),true);assert.equal(S.isEvidence('hq2291-customs'),false);
});
