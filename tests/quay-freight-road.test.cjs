const test=require('node:test'),assert=require('node:assert/strict');
const freight=require('../void-runner/quay-freight-road.js'),city=require('../void-runner/low-quay.js');
const explorer=require('../void-runner/exploration-controller.js'),vehicles=require('../void-runner/vehicle-rules.js');

test('the west warehouse gate and each return door land on walkable ground',()=>{
 const places=new Map([['planet-low-quay',city.layout()],...[...freight.sectorIds,...freight.railway.stations,'high-quay-city','high-quay-rail-security',freight.HUB].map(id=>[id,freight.layout(id)])]);
 const entry=places.get('planet-low-quay').interactions.find(i=>i.id==='west-apron-gate');
 assert.equal(entry.to,freight.LOT);
 for(const place of places.values())for(const door of place.interactions.filter(i=>i.action==='quay-freight-door')){
  assert.ok(!explorer.blocked(door.position[0],door.position[2],place),door.id+' approach');
  assert.ok(!explorer.blocked(door.spawn[0],door.spawn[2],places.get(door.to)),door.id+' arrival');
 }
});

test('the two-kilometre road carries a loaded rig around the bends and keeps it on deck',()=>{
 const {stations,LOT,WEST,CHECK,LENGTH}=freight;
 let length=0;
 const loaded={...vehicles.RIG_SPEC,circles:[-13.6,-12,-10,-8,-6,...vehicles.RIG_SPEC.circles]};
 for(let i=1;i<stations.length;i++){
  const a=stations[i-1],b=stations[i],dx=b.x-a.x,dz=b.z-a.z;length+=Math.hypot(dx,dz);
  if(b.s<24||b.s>LENGTH-24)continue;
  const id=b.s<CHECK?LOT:WEST,inBounds=(x,z,r)=>freight.deck(id,x,z,r);
  for(const lane of [-4,4])assert.equal(vehicles.collides(b.x+b.nx*lane,b.z+b.nz*lane,Math.atan2(dx,dz),{inBounds},loaded),false,'station '+b.s);
 }
 assert.ok(Math.abs(length-2000)<.001);
 const edge=freight.road(544,14);assert.equal(freight.deck(LOT,edge.x,edge.z,.38),false);
 assert.ok(freight.deck(LOT,freight.depot.x,freight.depot.z+18,1.46));
});

test('markers give remaining road metres to the next stop on each carriageway',()=>{
 for(const s of freight.markerStations){
  const west=freight.nextMarker(s,true),east=freight.nextMarker(s,false);
  assert.ok(west.metres>0&&east.metres>0);assert.equal(west.label,'NEXT LOCATION');
  assert.ok([760,1232,2000].includes(s+west.metres));assert.ok([0,760,1232].includes(s-east.metres));
 }
 assert.equal(freight.nextMarker(680,true).metres,80);
 assert.equal(freight.nextMarker(840,false).metres,80);
});

test('stars fade by distance travelled on the bends, independently of the scene or travel direction',()=>{
 let last=-1;
 for(const p of freight.stations){
  const s=freight.metresAt(p.x,p.z);assert.ok(Math.abs(s-p.s)<1e-6);
  const alpha=freight.starVisibility(s);assert.ok(alpha>=last&&alpha<=1);last=alpha;
 }
 assert.equal(freight.starVisibility(0),0);assert.equal(freight.starVisibility(2000),1);
 assert.ok(freight.starVisibility(800)>.4&&freight.starVisibility(800)<.6);
});

test('both fork approaches fit a loaded rig and cross only their own inspection lane',()=>{
 const loaded={...vehicles.RIG_SPEC,circles:[-13.6,-12,-10,-8,-6,...vehicles.RIG_SPEC.circles]};
 const main=freight.layout(freight.WEST);
 for(const b of freight.branches){
  const out=main.interactions.find(i=>i.to===b.sector),back=freight.layout(b.sector).interactions[0];
  assert.equal(back.to,freight.WEST);
  for(const dir of [-1,1])for(let s=b===freight.north?freight.interchange.radius:24;s<b.length-24;s+=4){
   const id=s<b.check?freight.WEST:b.sector,p=b.at(s,dir*4);
   assert.equal(vehicles.collides(p.x,p.z,b.yaw+(dir<0?Math.PI:0),{inBounds:(x,z,r)=>freight.deck(id,x,z,r)},loaded),false,b.key+' '+s);
  }
  assert.ok(freight.atInspection(out,b.at(b.check,5)));assert.ok(!freight.atInspection(out,b.at(b.check,20)));
  assert.ok(!freight.atInspection(back,b.at(b.check+24)));
 }
});

test('the greenhouse ramps join both directions tangentially and carry the full trailer through each merge',()=>{
 const {radius,ramps}=freight.interchange;
 const loaded={...vehicles.RIG_SPEC,circles:[-13.6,-12,-10,-8,-6,...vehicles.RIG_SPEC.circles]};
 const inBounds=(x,z,r)=>freight.deck(freight.WEST,x,z,r);
 assert.ok(radius>=80);
 assert.equal(ramps.length,2);
 assert.equal(inBounds(freight.end.x,freight.end.z+24,.38),false,'no square shortcut over the water');
 for(const {at,sign} of ramps){
  const approach=sign===1?freight.road(freight.LENGTH-radius):freight.branches[0].at(radius);
  const start=at(0),finish=at(Math.PI/2),merge=freight.north.at(radius);
  assert.ok(Math.hypot(start.x-approach.x,start.z-approach.z)<1e-6);
  assert.ok(Math.hypot(finish.x-merge.x,finish.z-merge.z)<1e-6);
  // Drive the actual bicycle model at both limits, without braking or snapping the yaw.
  for(const boost of [false,true]){
   const speed=boost?loaded.boostSpeed:loaded.maxSpeed,laneRadius=radius-sign*4.6;
   const rig=vehicles.create({...at(0,sign*4.6),yaw:-sign*Math.PI/2},loaded);
   rig.vx=-sign*speed;
   const steer=sign*Math.atan(loaded.wheelbase/laneRadius)*(1+speed/loaded.steerFalloff)/loaded.maxSteer;
   const frames=Math.round(60*Math.PI/2*laneRadius/speed);
   for(let i=0;i<frames;i++)vehicles.step(rig,{steer,throttle:1,boost},1/60,{inBounds});
   assert.ok(rig.speed>speed-.1&&Math.abs(rig.yaw)<.01);
   assert.ok(Math.hypot(rig.x-merge.x-4.6,rig.z-merge.z)<4);
  }
  for(const dir of [-1,1])for(let i=-20;i<=380;i++){
   const angle=Math.max(0,Math.min(i,360))*Math.PI/720;
   const p=at(angle,sign*dir*4.6);
   if(i<0)p.x-=sign*i;
   if(i>360)p.z+=i-360;
   const yaw=sign*(angle-Math.PI/2)+(dir<0?Math.PI:0);
   assert.equal(vehicles.collides(p.x,p.z,yaw,{inBounds},loaded),false,'ramp '+sign+' step '+i+' dir '+dir);
  }
 }
});

test('the west extension carries the trailer through the winding section, island checkpoints and solar service lot',()=>{
 const h=freight.highlands,loaded={...vehicles.RIG_SPEC,circles:[-13.6,-12,-10,-8,-6,...vehicles.RIG_SPEC.circles]};
 assert.equal(h.gates[0].s,2000);
 for(const [id,[start,finish]] of Object.entries(h.ranges)){
  const layout=freight.layout(id);
  for(let s=start+24;s<=finish-24;s+=8)for(const dir of [-1,1]){
   const p=h.at(s,dir*4);
   assert.ok(!vehicles.collides(p.x,p.z,Math.atan2(-p.nz,p.nx)+(dir<0?Math.PI:0),{inBounds:layout.walkable,solids:layout.solids},loaded),'station '+s);
  }
 }
 assert.ok(h.height(2700,0)<-43&&Math.abs(h.height(3000,0))<.2);
 assert.ok(h.height(3220,80)>25&&h.height(4680,-80)>25&&h.height(5200,0)<-43);
 const lot=freight.layout(h.island);
 for(let side=4;side<60;side++){const p=h.at(4100,side);assert.ok(!explorer.blocked(p.x,p.z,lot));}
 for(const a of h.arrays.concat(h.buildings)){const p=h.at(a.s,a.side);assert.ok(explorer.blocked(p.x,p.z,lot));}
});

test('High Quay approaches pass through guarded customs and both pedestrian gates reach one walkable street grid',()=>{
 const h=freight.highlands,rail=freight.railway,HQ=require('../void-runner/high-quay.js');
 const exits=(id)=>freight.layout(id).interactions;
 const vehicleGate=exits(h.sea).find(i=>i.to===h.warehouse);
 assert.ok(vehicleGate.axis);assert.deepEqual(exits(h.warehouse).filter(i=>i.axis).map(i=>i.to).sort(),[h.sea,freight.returning.west].sort());
 assert.ok(exits(h.warehouse).some(i=>i.to===HQ.city&&!i.axis));
 assert.equal(h.approachSky(h.last),1);let previous=1;
 for(let s=h.last;s<=h.inspection;s+=8){const alpha=h.approachSky(s);assert.ok(alpha<=previous&&previous-alpha<.02);previous=alpha;}
 assert.equal(previous,0);
 assert.equal(exits(rail.stations[1]).find(i=>i.id==='rail-3-4').to,HQ.security);
 assert.deepEqual(exits(HQ.security).map(i=>i.to),[HQ.station,rail.stations[1]]);
 assert.deepEqual(exits(HQ.station).map(i=>i.to),[HQ.city,HQ.security]);
 assert.deepEqual(exits(HQ.city).filter(i=>i.to).map(i=>i.to),[h.warehouse,HQ.station]);
 // the rail-station robots are off for now (the owner, 7 Dec 2026), the customs robots stay; HQ.ROBOTS.rail brings the station ones back
 assert.equal(HQ.ROBOTS.rail,false);
 for(const [scene,count] of [[h.sea,4],[h.warehouse,10],[HQ.security,0],[HQ.station,0],[HQ.city,6]]){
  const room=freight.layout(scene),guards=room.solids.filter(s=>s.id.startsWith('security-robot-'));assert.equal(guards.length,count);
  for(const g of guards){const [x,y,z]=g.position;assert.ok(Math.abs(y-1-(room.walkFloor?.(x,z)||0))<.001);}
 }
 assert.equal(HQ.posts(HQ.station,h,{rail:true,freight:true}).length,6);assert.equal(HQ.posts(HQ.city,h,{rail:true,freight:true}).length,12);
 const town=freight.layout(HQ.city);for(let n=-160;n<=160;n++)for(const [x,z] of [[n,0],[0,n]])assert.equal(explorer.blocked(x,z,town),false);
});

test('the southern return causeway carries a loaded truck from High Quay to the Low Quay freight apron',()=>{
 const r=freight.returning,h=freight.highlands,loaded={...vehicles.RIG_SPEC,circles:[-13.6,-12,-10,-8,-6,...vehicles.RIG_SPEC.circles]};
 const route=[h.warehouse,r.west,r.east,freight.LOT];
 assert.ok(r.length>10000);
 for(let i=0;i<route.length;i++){
  const id=route[i],place=freight.layout(id),span=r.spans[id];
  for(let s=span[0].s+18;s<span.at(-1).s-18;s+=4){
   const p=r.at(s,3.8);
   assert.ok(!vehicles.collides(p.x,p.z,Math.atan2(-p.nz,p.nx),{inBounds:place.walkable,solids:place.solids},loaded),id+' at '+s);
   assert.ok(Math.abs(r.project(id,p.x,p.z).s-s)<.5);
  }
  if(i+1===route.length)break;
  const gate=place.interactions.find(g=>g.to===route[i+1]&&g.id===r.gates[i].key);
  assert.ok(gate.axis&&freight.atInspection(gate,{x:gate.position[0],z:gate.position[2]}));
  const next=freight.layout(gate.to);assert.ok(!vehicles.collides(gate.spawn[0],gate.spawn[2],gate.yaw,{inBounds:next.walkable,solids:next.solids},loaded));
 }
 assert.equal(r.marker(400,true).metres,Math.round(r.length-400));assert.equal(r.sky(r.length),0);
});

test('loaded trucks fit the seven diagonal solar lot bays and can pull forward into the departure aisle',()=>{
 const h=freight.highlands,b=h.parking,layout=freight.layout(h.island);
 const spec={...vehicles.RIG_SPEC,circles:[-13.6,-12,-10,-8,-6,...vehicles.RIG_SPEC.circles]};
 const clear=(p,yaw)=>!vehicles.collides(p.x,p.z,yaw,{inBounds:layout.walkable,solids:layout.solids},spec);
 assert.equal(b.boundaries.length-1,7);assert.equal(b.angle,Math.PI/4);
 for(let i=1;i<b.boundaries.length;i++){
  const mid=(b.boundaries[i]+b.boundaries[i-1])/2;
  const width=(b.boundaries[i]-b.boundaries[i-1])*Math.sin(b.angle);
  assert.ok(width>spec.circleR*2+1);
  const tail=Math.min(...spec.circles)-spec.circleR,nose=Math.max(...spec.circles)+spec.circleR;
  assert.ok(b.length>nose-tail+3);
  for(let t=-16;t<=19;t+=.5)assert.ok(clear(b.point(mid,t),-Math.PI/2+b.angle));
  // Follow 15 m radius forward-only arcs from the entry aisle and into the exit aisle.
  const a=b.point(mid,-16),z=b.point(mid,19);
  for(let d=0;d<=45;d++){
   const u=d*Math.PI/180,ds=15*(Math.sin(b.angle)-Math.sin(u)),dl=15*(Math.cos(u)-Math.cos(b.angle));
   assert.ok(clear({x:a.x+ds,z:a.z-dl},-Math.PI/2+u));
   assert.ok(clear({x:z.x-ds,z:z.z+dl},-Math.PI/2+u));
  }
 }
});

test('01 descends continuously to the north farms two kilometres after inspection; drivers and walkers share its floor',()=>{
 const {north:b,farms:f}=freight,loc=freight.layout(b.sector),loaded={...vehicles.RIG_SPEC,circles:[-13.6,-12,-10,-8,-6,...vehicles.RIG_SPEC.circles]};
 assert.equal(f.arrival-b.check,2000);assert.equal(f.elevation(b.check),0);
 let prev=0;
 for(let s=b.check;s<=f.arrival;s+=8){
  const p=b.at(s,4),y=f.groundHeight(p.x,p.z);assert(y<=prev&&prev-y<.65);prev=y;
  const rig=vehicles.create({...p,yaw:b.yaw},loaded);vehicles.pose(rig,f.groundHeight);
  assert(Math.abs(y-rig.y)<.04);assert(!vehicles.collides(p.x,p.z,b.yaw,{inBounds:loc.walkable,solids:loc.solids},loaded));
 }
 assert.equal(prev,f.landY);assert.equal(f.elevation(f.arrival+240),prev);
 for(const h of f.halls){
  for(let ds=-17;ds<=17;ds++){const p=b.at(h.s+ds,h.side);assert.ok(!explorer.blocked(p.x,p.z,loc));}
  const p=b.at(h.s,h.side),walker={x:p.x,z:p.z,y:0,yaw:0};
  explorer.step(walker,{x:0,z:0},.016,loc);assert(Math.abs(walker.y-f.landY-1.68)<.01);
 }
});

test('coastal passengers can board each adjacent stop and walk each station staircase',()=>{
 const rail=freight.railway,[green,solar]=rail.stations;
 assert.equal(rail.cityOutbound.to,green);
 for(const [id,adjacent] of [[green,['planet-low-quay',solar]],[solar,[green,rail.security]]]){
  const room=rail.layout(id);
  assert.deepEqual(room.interactions.filter(i=>i.action==='quay-coastal-board').map(i=>i.to),adjacent);
  for(let z=-23;z<=9;z+=.25)assert.equal(explorer.blocked(0,z,room),false);
  assert.equal(room.walkFloor(0,-23),6);assert.equal(room.walkFloor(0,-14),3);assert.equal(room.walkFloor(0,6),0);
 }
});
test('each service has a rising, walkable boarding ramp and a reachable NPC waypoint at its prompt',()=>{
 const route=require('../void-runner/npc-escort.js');
 const R=city.ramps,rail=freight.railway,[green,solar]=rail.stations,main=city.layout();
 for(const [place,lane,id] of [[main,R.pad,'quay-train-pad'],[main,R.city,'quay-train-city'],
  [main,R.outbound,'rail-1-2'],[rail.layout(green),R.inbound,'rail-2-1'],
  [rail.layout(green),R.east,'rail-2-3'],[rail.layout(solar),R.inbound,'rail-3-2']]){
  const board=place.interactions.find(i=>i.id===id),[x,,z]=board.position;
  const bottom={x:lane.x-lane.dir*lane.length,z};
  const floor=place.walkFloor||((px,pz)=>city.groundHeight(pz,px));
  let last=0;
  for(let i=0;i<=20;i++){
   const px=bottom.x+(x-bottom.x)*i/20;
   const h=floor(px,z);assert.ok(!explorer.blocked(px,z,place),id);assert.ok(h>=last-1e-9);last=h;
  }
  assert.ok(last>.2);
  const npc=board.boardingWaypoint;
  assert.ok(route.gridRoute(bottom,npc,place.solids,{grid:.5,radius:.35,pad:6})?.length,id);
  assert.ok(Math.hypot(x-npc.x,z-npc.z)<board.range);
 }
});
test('every parallel-track station has a continuous ramp down, crossing and ramp up on the opposite side',()=>{
 const U=require('../void-runner/quay-rail-underpass.js');
 for(const [p,place] of [[U.pad,city.layout()],[U.city,city.layout()],...freight.railway.stations.map(id=>[U.remote,freight.layout(id)])]){
  const floor=place.walkFloor||((x,z)=>city.groundHeight(z,x));
  for(const x of p.xs){
   for(let s=-2;s<=Math.abs(p.mid-p.start);s+=.125){
    const z=p.start+s*p.dir;
    assert.equal(explorer.blocked(x,z,place),false,place.id+' approach '+x+','+z);
    assert.ok(Math.abs(floor(x,z)+5*Math.min(1,Math.max(0,s/21)))<1e-8);
   }
  }
  assert.equal(p.tunnel[3]-p.tunnel[2],6);
  for(let x=p.xs[0];x<=p.xs.at(-1);x+=.125){
   for(const offset of [-2.5,0,2.5]){
    assert.equal(explorer.blocked(x,p.mid+offset,place),false);
    assert.equal(floor(x,p.mid+offset),-5);
   }
  }
  assert.ok(explorer.blocked((p.xs[0]+p.xs[1])/2,p.end-.1*p.dir,place));
 }
});
test('both lakeshore paths, the fishing rack and the beach are connected on foot',()=>{
 const h=freight.highlands,area=freight.layout(h.island),paths=h.trails;
 assert.deepEqual(paths[0].at(-1),paths[1][0]);
 assert.ok(paths[1].some(p=>p.every((v,i)=>v===paths[2][0][i])));
 for(const path of paths)for(let i=1;i<path.length;i++){
  const [s,b]=path[i-1],[ds,db]=[path[i][0]-s,path[i][1]-b],steps=Math.ceil(Math.hypot(ds,db));
  let previous;
  for(let j=0;j<=steps;j++){
   const p=h.at(s+ds*j/steps,b+db*j/steps),y=area.walkFloor(p.x,p.z);
   assert.equal(explorer.blocked(p.x,p.z,area),false);
   assert.ok(Number.isFinite(y)&&(previous===undefined||Math.abs(y-previous)<.4));previous=y;
  }
 }
 const rack=area.interactions.find(i=>i.action==='quay-fish');
 assert.equal(explorer.blocked(rack.position[0],rack.position[2],area),false);
 assert.equal(freight.deck(h.island,rack.position[0],rack.position[2],1),false);
 const center=h.at(h.pool.s,h.pool.side);assert.ok(h.height(h.pool.s,h.pool.side)<h.pool.water);
 assert.ok(explorer.blocked(center.x,center.z,area));assert.ok(h.height(...paths[2].at(-1))>-42.7);
});

test('coastal map and editor destinations refer to the same registered walking scenes',()=>{
 const maps=require('../void-runner/quay-location-maps.js'),places=require('../void-runner/places.js');
 const encounters=require('../void-runner/chance-encounter.js');
 for(const entry of maps.scenes){
  assert.equal(encounters.castLocations[entry.id],entry.name);
  assert.equal(places.node(entry.id).enter.walk,entry.id);
  const model=maps.space(entry.id).model();
  const editor=maps.editorData(entry.id);
  assert.deepEqual(editor.view,model.bounds);
  assert.deepEqual(editor.shops,model.pois);
  assert.equal(editor.walk.length,model.streets.length);
  for(const p of model.pois){
   const node=places.node(p.id);
   assert.equal(node.enter.walk,entry.id);
   assert.deepEqual(node.target,[p.x,p.z]);
   assert.ok(p.x>=model.bounds.x0&&p.x<=model.bounds.x1&&p.z>=model.bounds.z0&&p.z<=model.bounds.z1);
  }
 }
});

test('loaded trucks have continuous lane clearance in both directions along the trunk, both branches and the return causeway',()=>{
 const {highlands:h,returning:r,branches:[west,north]}=freight;
 const rooms=new Map(freight.sectorIds.map(id=>[id,freight.layout(id)]));
 const truck={...vehicles.RIG_SPEC,circles:[-13.6,-12,-10,-8,-6,...vehicles.RIG_SPEC.circles]};
 function sector(s,start,gates){return gates.reduce((id,g)=>s>=g.s?g.to:id,start);}
 function verify(name,start,end,at,room){
  for(let s=start;s<=end;s+=2)for(const dir of [-1,1]){
   const p=at(s,dir*4),ahead=at(s+1,dir*4),loc=rooms.get(room(s));
   const yaw=Math.atan2(ahead.x-p.x,ahead.z-p.z)+(dir<0?Math.PI:0);
   assert.equal(vehicles.collides(p.x,p.z,yaw,{inBounds:loc.walkable,solids:loc.solids},truck),false,name+' '+s+' m, direction '+dir);
  }
 }
 const trunk=(s,side)=>{
  const i=Math.min(Math.floor(s/8),freight.stations.length-2),a=freight.road(i*8,side),b=freight.road((i+1)*8,side),t=s/8-i;
  return {x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z)};
 };
 verify('main approach',0,2000,trunk,s=>s<freight.CHECK?freight.LOT:freight.WEST);
 verify('west fork',0,west.check,west.at,()=>freight.WEST);

 verify('north fork',freight.interchange.radius,north.length-18,north.at,s=>s<north.check?freight.WEST:north.sector);
 verify('solar to High Quay',0,h.end-18,h.at,s=>sector(s,west.sector,h.gates));
 verify('southern return',18,r.length-18,r.at,s=>sector(s,h.warehouse,r.gates));
 for(const loc of rooms.values())for(const gate of loc.interactions.filter(i=>i.axis)){
  assert.ok(freight.atInspection(gate,{x:gate.position[0],z:gate.position[2]}));
  const dest=rooms.get(gate.to);
  assert.equal(vehicles.collides(gate.spawn[0],gate.spawn[2],gate.yaw,{inBounds:dest.walkable,solids:dest.solids},truck),false,gate.id+' arrival');
 }
});

test('014 guides the driver from Ivo to the assigned door, each road leg and both receivers',()=>{
 const story=require('../void-runner/quay-story-freight.js'),G=require('../void-runner/guide-route.js');
 const objectives={nia:true},state={universe:{missions:{[story.mission]:{acquired:true,objectives}}}};
 const p=vehicles.create(city.rigSpots()[0],vehicles.RIG_SPEC),item={id:'door',position:vehicles.doorPoint(p)};
 const V={location:story.city,vehicle:p,driving:false,fleet:[{key:'decoy'},{key:story.rig,state:p,item}]};
 let loc=city.layout();
 const guide=()=>freight.storyGuide(story.mission,state,loc,V);
 assert.equal(guide(),null,'let the original guide handle collection from Ivo');
 objectives.collect=true;
 assert.equal(freight.storyGuide('another-mission',state,loc,V),null);
 assert.equal(guide().targetItem,item);
 assert.deepEqual(guide().position,vehicles.doorPoint(p));
 assert.equal(freight.storyGuide(story.mission,state,loc,{...V,driving:true,vehicle:{}}).targetItem,item);
 V.driving=true;
 assert.deepEqual([guide().position[0],guide().position[2]],[-137,360]);
 const follower=G.follower();
 function drive(id,point){
  if(id!==loc.id){loc=freight.layout(id);V.location=id;}
  Object.assign(p,{x:point.x,z:point.z,speed:17});item.position=vehicles.doorPoint(p);
  const g=guide();assert.equal(g.driver,p);
  assert.ok(Number.isFinite(g.distance)&&g.distance>=0);
  const [x,y,z]=g.position;
  assert.ok(Number.isFinite(follower.update({scene:id,key:g.key,goal:{x,y,z},player:p,dt:.016}).bearing));
  return {x,z};
 }
 const {LOT,WEST,north,highlands:h,docks,interchange}=freight;
 assert.ok(drive(LOT,{x:19,z:0}).x<19);
 for(let s=0;s<freight.CHECK-40;s+=8){
  const a=freight.road(s,4),b=drive(LOT,a);
  assert.ok(b.x<a.x&&freight.deck(LOT,b.x,b.z,1.46),'follows the bend at '+s);
 }
 drive(WEST,freight.road(freight.LENGTH-interchange.radius-32,4));
 assert.equal(guide().label,'GREENHOUSE EXIT');
 assert.ok(Math.abs(guide().distance-32)<.01);
 const entry=interchange.ramps[0].at(0,4);
 assert.ok(drive(WEST,entry).z>entry.z+3,'leads onto the new exit');
 assert.ok(drive(north.sector,north.at(584,4)).z>584);
 V.driving=false;assert.equal(guide().targetItem,item,'early exit leads back to the truck');
 V.driving=true;drive(north.sector,docks[north.sector].bay);
 assert.equal(guide().label,'PARK AND EXIT');
 V.driving=false;assert.equal(guide().targetItem.id,'greenhouse-receiver');
 objectives.loam=true;assert.equal(guide().targetItem,item,'return to the same truck for High Quay');
 V.driving=true;assert.ok(drive(north.sector,north.at(2200,-4)).z<2200);
 drive(WEST,north.at(interchange.radius+50,-4));
 assert.equal(guide().label,'HIGH QUAY EXIT');
 assert.equal(guide().distance,50);
 const exit=interchange.ramps[1].at(Math.PI/2,4);
 assert.ok(drive(WEST,exit).x<exit.x-3,'follows the west ramp');
 for(const [id,[from]] of Object.entries(h.ranges)){
  const a=h.at(from+56,4);assert.ok(drive(id,a).x<a.x);
 }
 drive(h.warehouse,docks[h.warehouse].bay);
 V.driving=false;assert.equal(guide().targetItem.id,'high-quay-receiver');
 state.universe.missions[story.mission].completed=true;
 assert.equal(guide(),null);
});
