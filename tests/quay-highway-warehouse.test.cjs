// The owner's 7 Dec 2026 requests for Low Quay's warehouses and the freight causeway: pallets in the warehouses, truck headlights, the road past the
// inspection gates, faster rigs, traffic, far ships, and the GREENHOUSE sign.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../void-runner',f),'utf8');
const LQ=require('../void-runner/low-quay.js'),V=require('../void-runner/vehicle-rules.js'),H=require('../void-runner/quay-highway-life.js');
test('every warehouse holds racks of pallets, with the aisle between its two doors and the receiver left clear',()=>{
 for(const w of LQ.WAREHOUSES){const {racks,pallets}=LQ.warehouseStock(w);assert.ok(racks.length>=2,w.name);assert.ok(pallets.length>=40,w.name+' pallets '+pallets.length);
  for(const r of racks){assert.ok(Math.abs(r.z-w.dock)-r.depth/2>=LQ.RACK.clear-1e-9,w.name+' aisle');assert.ok(r.z-r.depth/2>=w.z0+.5-1e-9&&r.z+r.depth/2<=w.z1-.5+1e-9);assert.ok(r.x0>w.x0&&r.x1<w.x1);}
  for(let i=1;i<racks.length;i++)if(Math.sign(racks[i].z-w.dock)===Math.sign(racks[i-1].z-w.dock))assert.ok(Math.abs(racks[i].z-racks[i-1].z)-racks[i].depth>=LQ.RACK.aisle-1e-9,'room to walk between racks');
  assert.deepEqual(LQ.warehouseStock(w),LQ.warehouseStock(w),'the same stock every visit');}
 const w=LQ.WAREHOUSES[0];assert.ok(Math.abs(LQ.receiver.z-w.dock)<LQ.RACK.clear,'Ivo Rusk stands in the clear aisle');
 const S=LQ.solids();for(const w of LQ.WAREHOUSES)assert.equal(S.filter(s=>s.id.startsWith(w.id+'-rack-')).length,LQ.warehouseStock(w).racks.length,'the racks are solid');});
test('freight rigs have headlights, drawn by vehicle-lights.js on every rig',()=>{
 assert.ok(V.RIG_MODEL.headlights&&V.RIG_MODEL.headlights.z>4);
 assert.match(read('vehicle.js'),/VoidVehicleLights\?\.headlights\(b,sc,made\.root,model\.headlights\)/);assert.match(read('ncz-industrial.js'),/VoidVehicleLights\?\.headlights/);
 const html=fs.readFileSync(path.join(__dirname,'../void-runner.html'),'utf8');assert.ok(html.indexOf('vehicle-lights.js')>0&&html.indexOf('vehicle-lights.js')<html.indexOf('void-runner/vehicle.js'));});
test('the rigs are slightly faster (was 10.5 m/s, boost 12.5)',()=>{assert.ok(V.RIG_SPEC.maxSpeed>10.5&&V.RIG_SPEC.maxSpeed<=14);assert.ok(V.RIG_SPEC.boostSpeed>12.5);});
test('the road is drawn well past each inspection gate, not 32 m',()=>{const art=read('quay-freight-art.js');const view=+art.match(/const VIEW=(\d+)/)[1];assert.ok(view>=200);
 assert.ok(!/CHECK\+32|CHECK-32|check\+32|check-32/.test(art),'no 32 m road ends left');});
test('the West Causeway sign points to the GREENHOUSE',()=>{assert.match(read('quay-freight-art.js'),/sign\('GREENHOUSE  →'/);assert.ok(!/sign\('01  →'/.test(read('quay-freight-art.js')));});
test('traffic keeps to its lane and ships stay far and high',()=>{
 const pts=[];for(let i=0;i<=50;i++)pts.push({x:-i*8,z:0});const t=H.track(pts);assert.equal(t.length,400);
 const a=H.lanePose(t,100,1,H.TRAFFIC.lane),b=H.lanePose(t,100,-1,H.TRAFFIC.lane);assert.ok(Math.abs(a.z-b.z)>2*H.TRAFFIC.lane-1e-9,'the two directions use opposite lanes');
 assert.ok(H.SHIPS.distance[0]>=500&&H.SHIPS.height[0]>=100,'far and high');assert.ok(H.SHIPS.every[0]>=10,'every so often');
 const art=read('quay-freight-art.js');assert.match(art,/highway\?\.tick\(p,sky\?sky\.m\.alpha:0\)/);assert.match(art,/if\(!indoor&&roadPaths\.length\)/);assert.match(art,/highway\?\.dispose\(\)/);});

test('Greenhouse: stairs into the rail station (walk in, no E), parking and a turnaround; Solar trail reaches the rail mouth',()=>{
 const A=require('../void-runner/quay-freight-road.js'),R=require('../void-runner/quay-coastal-rail.js');
 const green=A.railway.sites.find(s=>s.sector===A.north.sector);
 const hole=R.stairs.hole(green);assert.ok(hole.s1-hole.s0>3&&hole.side1-hole.side0>4);
 // the trigger sits on the top steps, inside the headhouse, and the exit spawn (5 m out) is clear of it and far enough to re-arm
 assert.ok(R.stairs.inMouth(green,green.p.x,green.p.z-1));
 assert.equal(R.stairs.inMouth(green,green.p.x,green.p.z-5),false);
 const src=fs.readFileSync(path.join(__dirname,'../void-runner/quay-freight-road.js'),'utf8');
 assert.match(src,/api\.walkIntoRail=/);assert.match(src,/stairsArmed/);
 const art=fs.readFileSync(path.join(__dirname,'../void-runner/quay-freight-art.js'),'utf8');
 assert.match(art,/A\.walkIntoRail\?\.\(stairSite,p\)/);assert.match(art,/holes:A\.railway\.sites/);
 const P=A.farms.parking,T=A.farms.turnaround;
 assert.ok(P&&P.s1>P.s0&&P.side1<0,'the lot is across the road from the rail entrance');
 for(let s=P.s0+1;s<P.s1;s+=3)for(let side=P.side0+1;side<P.side1;side+=3){const p=A.north.at(s,side);assert.ok(A.deck(A.north.sector,p.x,p.z,.5),'the lot is drivable');}
 assert.ok(T.s+T.r<=A.north.length&&T.r<=22);
 const trail=A.highlands.trails.at(-1),solar=A.railway.sites.find(s=>s.sector===A.highlands.island);
 assert.ok(trail.some(([s,b])=>Math.hypot(s-solar.p.s,b-(solar.side-5))<3),'the trail passes the rail mouth');
 assert.ok(trail.at(-1)[0]>=A.highlands.lots.s0,'and runs on to the truck parking');
});
