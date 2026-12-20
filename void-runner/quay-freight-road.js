/* Low Quay's west freight route. Stations are distance along the road, in metres.
   The two exterior scenes overlap under the inspection canopy for vehicle transfers. */
(function(root){
 'use strict';
 const CITY='planet-low-quay',LOT='quay-freight-apron',WEST='quay-west-causeway',HUB='quay-receiving-hub';
 const LENGTH=2000,CHECK=1232,STEP=8,HALF=10,stations=[];
 // End the last bend early. The new amplitude preserves its longitudinal
 // displacement, keeping the two inspection gates and all downstream sites fixed.
 const rampRadius=104;
 const bends=[[48,624,.54],[840,1152,-.52],[1320,1664,.65],[1664,LENGTH-rampRadius-32,-.6790385567364213]];
 function heading(s){
  const bend=bends.find(([a,b])=>s>=a&&s<b);
  return bend?bend[2]*Math.sin(2*Math.PI*(s-bend[0])/(bend[1]-bend[0])):0;
 }
 let x=-46,z=0;
 for(let s=0;s<=LENGTH;s+=STEP){
  const h=heading(s);stations.push({s,x,z,nx:Math.sin(h),nz:Math.cos(h)});
  const mid=heading(s+STEP/2);x-=STEP*Math.cos(mid);z+=STEP*Math.sin(mid);
 }
 function road(s,side=0){
  const p=stations[Math.round(s/STEP)];return {x:p.x+p.nx*side,z:p.z+p.nz*side};
 }
 const RECEIVING=760;
 const stops=[{s:0,name:''},{s:RECEIVING,name:''},{s:CHECK,name:''},{s:LENGTH,name:''}];
 function nextMarker(s,westbound){
  const next=westbound?stops.find(stop=>stop.s>s):stops.findLast(stop=>stop.s<s);
  return next?{label:next.name||'NEXT LOCATION',metres:Math.abs(next.s-s)}:null;
 }
 const markerStations=new Set([40,LENGTH-40]);
 for(let s=200;s<LENGTH;s+=200)markerStations.add(s);
 for(const stop of stops.slice(1,-1))for(const offset of [-80,80])markerStations.add(stop.s+offset);
 function starVisibility(s){const t=Math.min(1,Math.max(0,(s-80)/1520));return t*t*(3-2*t);}
 const depot=road(RECEIVING,0),gate=road(CHECK),end=road(LENGTH);
 // Separate highway sectors beyond each inspection point. Branch distance is
 // measured from the junction at the original two-kilometre mark.
 const branches=[
  {key:'straight',sector:'quay-west-outbound',dx:-1,dz:0,check:640},
  {key:'north',sector:'quay-north-outbound',dx:0,dz:1,check:560}
 ];
 for(const b of branches){
  b.length=b.check+(b.key==='straight'?32:2320);b.yaw=Math.atan2(b.dx,b.dz);
  b.at=(s,side=0)=>({s,x:end.x+s*b.dx+side*b.dz,z:end.z+s*b.dz-side*b.dx,nx:b.dz,nz:-b.dx});
  b.stations=Array.from({length:b.length/STEP+1},(_,i)=>b.at(i*STEP));
 }
 const north=branches[1],farms=(typeof module!=='undefined'&&module.exports?require('./quay-north-farms.js'):root.VoidNorthFarms).plan(north);
 const makeHighlands=typeof module!=='undefined'&&module.exports?require('./quay-west-highlands.js'):root.VoidWestHighlands;
 const straight=branches[0],highlands=makeHighlands(straight.at(straight.check),straight.sector);
 const railway=(typeof module!=='undefined'&&module.exports?require('./quay-coastal-rail.js'):root.VoidCoastalRail).network(north,farms,highlands);
 const HQ=typeof module!=='undefined'&&module.exports?require('./high-quay.js'):root.VoidHighQuay;
 const returning=(typeof module!=='undefined'&&module.exports?require('./quay-return-causeway.js'):root.VoidQuayReturn)(highlands,LOT);
 const sectorIds=[LOT,WEST,...branches.map(b=>b.sector),highlands.island,highlands.sea,highlands.warehouse,returning.west,returning.east];
 // Two tangential connectors. Positive side faces the inside of each curve.
 // Split exactly at the highway shoulder and the centre seam of the north merge.
 const rampStart=Math.acos((rampRadius-HALF)/(rampRadius+HALF));
 const rampJoin=Math.asin(rampRadius/(rampRadius+HALF));
 const ramps=[1,-1].map(sign=>{
  function at(angle,side=0){
   const nx=sign*Math.sin(angle),nz=Math.cos(angle);
   return {s:rampRadius*angle,x:end.x+sign*rampRadius-(rampRadius-side)*nx,
    z:end.z+rampRadius-(rampRadius-side)*nz,nx,nz,angle};
  }
  const angles=[...Array.from({length:33},(_,i)=>i*Math.PI/64),rampStart,rampJoin].sort((a,b)=>a-b);
  const points=angles.map(a=>at(a));
  return {sign,at,points};
 });
 const interchange={radius:rampRadius,ramps,rampStart,rampJoin,
  islandHalf:rampRadius-2*Math.sqrt(rampRadius*HALF)};
 function onRamp(x,z,r){
  const dx=rampRadius-Math.abs(x-end.x),dz=rampRadius-(z-end.z);
  return dx>=0&&dz>=0&&Math.abs(Math.hypot(dx,dz)-rampRadius)<=HALF-r-.25;
 }
 function branchDeck(id,x,z,r){
  return branches.some(b=>{
   if(id!==WEST&&id!==b.sector)return false;
   const dx=x-end.x,dz=z-end.z,s=dx*b.dx+dz*b.dz,side=dx*b.dz-dz*b.dx;
   const after=id===b.sector,limit=after?b.length:b.check+32;
   if(after&&b===north&&farms.onFarm(s,side,r))return true;
   const halfWidth=after&&s>b.length-58+r?23:HALF;
   return s>=(after?b.check-32:b===north?rampRadius-8:-9.75)+r&&s<=limit-r-.3&&Math.abs(side)<=halfWidth-r-.25;
  });
 }
 const rectangle=(x,z,r,x0,x1,z0,z1)=>x-r>=x0&&x+r<=x1&&z-r>=z0&&z+r<=z1;
 function segmentAt(x){
  let lo=0,hi=stations.length-1;while(hi-lo>1){const m=(hi+lo)>>1;if(stations[m].x>x)lo=m;else hi=m;}return lo;
 }
 function metresAt(x,z,i=segmentAt(x)){
  const a=stations[i],b=stations[i+1];return a.s+((x-a.x)*(b.x-a.x)+(z-a.z)*(b.z-a.z))/STEP;
 }
 function deck(id,x,z,r=0){
  if(returning.deck(id,x,z,r))return true;
  if(highlands.ranges[id])return highlands.deck(id,x,z,r);
  if(id===LOT&&(rectangle(x,z,r,-52,38,-34,34)||rectangle(x,z,r,depot.x-42,depot.x+42,depot.z+5,depot.z+46)))return true;
  if(id===WEST&&onRamp(x,z,r))return true;
  if(id!==LOT&&branchDeck(id,x,z,r))return true;
  if(id!==WEST&&id!==LOT)return false;
  const i=segmentAt(x),a=stations[i],b=stations[i+1],dx=b.x-a.x,dz=b.z-a.z,s=metresAt(x,z,i);
  return s>= (id===WEST?CHECK-32:0)+r&&s<= (id===WEST?LENGTH:CHECK+32)-r&&Math.abs((x-a.x)*dz-(z-a.z)*dx)/STEP<=HALF-r-.25;
 }
 const story=typeof module!=='undefined'&&module.exports?require('./quay-story-freight.js'):root.VoidQuayStoryFreight;
 const spot=(id,x,z,yaw)=>({id,x,z,yaw});
 const parked=[-21,-7,7].map((z,i)=>spot('carrier-'+(i+1),-9,z,-Math.PI/2));
 const highRig=HQ.carrierBay(highlands);
 const stay=new Map(sectorIds.map(id=>[id,id===LOT?parked:id===highlands.warehouse?[spot('high-quay-carrier',highRig.x,highRig.z,highRig.yaw)]:[]]));
 // Warehouse tractors travel as tractors. Keep their parking positions across scene changes.
 const warehouseTractors=new Map();
 const isTractor=key=>/^\d+$/.test(key);
 const point=(id,label,x,z,to,spawn,yaw)=>({id,action:'quay-freight-door',label,position:[x,1.6,z],range:3.6,to,spawn:[spawn.x,1.7,spawn.z],yaw});
 const entrance=point('west-apron-gate','ENTER WEST FREIGHT PARKING',-137,360,LOT,{x:29,z:0},-Math.PI/2);
 const hubDoor={x:depot.x,z:depot.z+30};
 const block=(id,x,z,w,d)=>({id,position:[x,2,z],size:[w,4,d]});
 function inspection(key,center,dx,dz,to,dir){
  return {...point(key,'PASS VEHICLE INSPECTION',center.x,center.z,to,{x:center.x+24*dx*dir,z:center.z+24*dz*dir},Math.atan2(dx*dir,dz*dir)),axis:{dx,dz}};
 }
 function atInspection(item,p){
  if(!item.axis)return false;
  const x=p.x-item.position[0],z=p.z-item.position[2],{dx,dz}=item.axis;
  return Math.abs(x*dx+z*dz)<1.6&&Math.abs(x*dz-z*dx)<HALF;
 }
 const docks={
  [LOT]:{site:'low',bay:{x:5,z:20}},
  [north.sector]:{site:'farm',bay:north.at(farms.arrival+242,44)},
  [highlands.warehouse]:{site:'high',bay:highlands.at(highlands.end-54,12),worker:highlands.at(highlands.end-74,40),receiver:highlands.at(highlands.end-62,36)}
 };
 function layout(id){
  if(id===HQ.city||id===HQ.security)return HQ.layout(id,highlands,railway);
  if(railway.stations.includes(id)){const room=railway.layout(id);if(id===HQ.station)room.solids=room.solids.concat(HQ.guardSolids(id,highlands));return room;}
  const site=railway.sites.find(s=>s.sector===id);
  const indoor=id===HUB,west=id===WEST,lot=id===LOT,beyond=branches.find(b=>b.sector===id);
  const interactions=indoor?[point('hub-exit','EXIT TO RECEIVING APRON',0,-7,LOT,{x:hubDoor.x,z:hubDoor.z-4},Math.PI)]:
   [...(!lot?[]:[point('yard-exit','RETURN TO WEST WAREHOUSES',34,0,CITY,{x:-132,z:360},Math.PI/2),
    point('hub-entry','ENTER RECEIVING HUB',hubDoor.x,hubDoor.z, HUB,{x:0,z:-5},0)]),
    ...(lot||west?[inspection('vehicle-inspection',gate,-1,0,west?LOT:WEST,west?-1:1)]:[]),
    ...branches.filter(b=>west||id===b.sector).map(b=>inspection('inspection-'+b.key,b.at(b.check),b.dx,b.dz,west?b.sector:WEST,west?1:-1)),
    ...highlands.gates.filter(g=>g.from===id||g.to===id).map(g=>inspection('west-inspection-'+g.s,highlands.at(g.s),-1,0,id===g.from?g.to:g.from,id===g.from?1:-1))];
  const checkpoints=returning.gates.filter(g=>g.from===id||g.to===id);
  for(const g of checkpoints){
   const p=returning.at(g.s),forward=g.from===id,dest=forward?g.to:g.from;
   const door=inspection(g.key,p,-p.nz,p.nx,dest,forward?1:-1);
   door.label=forward?'LOW QUAY / RETURN CAUSEWAY':'HIGH QUAY / FREIGHT CAUSEWAY';
   interactions.push(door);
  }
  const solids=indoor?[block('manifest-desk',-5,3,5,2),block('pallet-bank',6,4,3,4)]:
   id===north.sector?farms.solids.slice():id===highlands.island?highlands.solids.slice():!lot?[]:[block('receiving-building',hubDoor.x,hubDoor.z+8,26,15),block('yard-door',36,0,.6,8)];
  for(const [i,p] of returning.guardPosts(id).entries())solids.push(block('return-guard-'+i,p.x,p.z,.8,.66));
  if(id===highlands.warehouse||id===highlands.sea)solids.push(...HQ.guardSolids(id,highlands));
  if(id===highlands.warehouse){
   const p=HQ.warehouseDoor(highlands);
   for(const [offset,side,w,d] of HQ.cargo){const a=highlands.at(highlands.end+offset,side);solids.push(block('bonded-cargo-'+offset,a.x,a.z,w,d));}
   interactions.push(point('high-quay-freight-city-gate','PASS PEDESTRIAN SECURITY TO HIGH QUAY',p.x,p.z,HQ.city,{x:163,z:0},-Math.PI/2));
  }
  if(id===highlands.island){
   const d=highlands.dock,rack=d.rack;
   solids.push({id:'lake-pole-rack',position:[rack.x,d.floor(d.landing-2)+.65,rack.z],size:[.36,1.3,1.4]});
   const bench=highlands.at(d.s+1.05,d.end-2.6);
   solids.push({id:'lake-dock-bench',position:[bench.x,d.top+.45,bench.z],size:[.52,.9,1.85]});
   interactions.push({id:'forest-fishing-rack',action:'quay-fish',label:'TAKE A FISHING ROD',position:[highlands.at(d.s,d.landing-2).x,d.floor(d.landing-2)+1.1,highlands.at(d.s,d.landing-2).z],range:2.2});
   interactions.push({id:'lake-dock-cast',action:'quay-dock-cast',label:'CAST INTO THE LAKE',position:[rack.x,0,rack.z],range:1,hidden:true});
  }
  const dock=docks[id];
  if(dock){
   const {site:depotKey,bay,worker}=dock,y=id===north.sector?farms.landY:0;
   interactions.push({id:'manifest-'+depotKey,action:'quay-manifest',site:depotKey,label:depotKey==='farm'?'GREENHOUSE PRODUCE LOADING':'FREIGHT DISPATCH & RECEIVING',position:[bay.x+6,y+1.25,bay.z],range:3.5});
   for(const p of story.receivers(depotKey,bay,dock.receiver))interactions.push({id:p.id,character:p.id,action:'quay-story-receiver',label:p.label,position:[p.x,y+1.6,p.z],range:3});
   if(worker){
    interactions.push({id:'vanta-rose-dispatch',action:'quay-manifest',site:'high',worker:true,label:'SPEAK TO VANTA ROSE · FREIGHT DISPATCH',position:[worker.x,1.5,worker.z-1.2],range:3});
    solids.push(block('vanta-rose',worker.x,worker.z,.6,.6));
   }
  }
  if(site){
   interactions.push(railway.surface(site));
   for(const n of [-1,1])solids.push(block(site.id+n,site.p.x+n*2.7,site.p.z,.35,4));
   solids.push(block(site.id+'-wall',site.p.x,site.p.z+1.8,5.3,.3));
  }
  const entry=highlands.gates.find(g=>g.to===id);
  const inbound=checkpoints.find(g=>g.to===id),onReturn=id===returning.west||id===returning.east;
  const arrival=onReturn?returning.at(inbound.s+24):entry?highlands.at(entry.s+24):beyond?.at(beyond.check+24);
  return {id,name:onReturn?'Low Quay Return Causeway':id===highlands.warehouse?'High Quay Freight Terminal':indoor?'West Quay Receiving Hub':id===highlands.island?'Solar Highlands':(entry||beyond)?'Freight Causeway':west?'West Causeway':'West Quay Freight Parking',location:'low-quay',kind:'planet',planet:id,
   bounds:indoor?[12,9]:[0,0],...(id===north.sector?{walkFloor:farms.groundHeight}:{}),...(id===highlands.island?{walkFloor:(x,z)=>{const p=highlands.relative(x,z);if(highlands.dock.contains(p.s,p.side))return highlands.dock.floor(p.side);return p.side>65?highlands.height(p.s,p.side):0;}}:{}),walkable:indoor?undefined:(x,z,r)=>{if(deck(id,x,z,r))return true;if(id===highlands.warehouse)return HQ.warehouseFloor(highlands,x,z,r);if(id!==highlands.island)return false;const p=highlands.relative(x,z);return highlands.dock.contains(p.s,p.side,r)||highlands.footpath(p.s,p.side,r);},solids,interactions,signs:[],spawn:indoor?[0,1.7,-5]:arrival?[arrival.x,1.7,arrival.z]:west?[gate.x-24,1.7,gate.z]:[29,1.7,0],yaw:onReturn?Math.atan2(-arrival.nz,arrival.nx):indoor?0:(beyond?.yaw??-Math.PI/2)};
 }
 // Mission 014. The person receiving the freight is only the target once
 // the assigned rig is parked in that person's bay and the driver is outside.
 function inBay(p,bay){return Math.abs(p.x-bay.x)<=5&&Math.abs(p.z-bay.z)<=8;}
 const routes=new Map();
 function freightPath(key,id,loam,arm){
  if(routes.has(key))return routes.get(key);
  const span=(pts,start,finish,lane=4)=>{
   const dir=start<finish?1:-1;
   const path=pts.filter(p=>(p.s-start)*dir>=0&&(finish-p.s)*dir>=0);
   if(dir<0)path.reverse();
   return path.map(p=>({x:p.x+dir*lane*p.nx,z:p.z+dir*lane*p.nz}));
  };
  let path,exitIndex;
  if(id===CITY)path=[{x:entrance.position[0],z:entrance.position[2]}];
  if(id===LOT)path=[{x:19,z:0},...span(stations,0,CHECK)];
  if(id===WEST){
   const trunk=span(stations,CHECK,LENGTH-rampRadius);
   const west=span(straight.stations,rampRadius,straight.check);
   const fork=span(north.stations,rampRadius,north.check);
   if(loam){
    const approach=arm==='west'?span(straight.stations,straight.check,rampRadius):trunk;
    const ramp=arm==='west'?ramps[1]:ramps[0];
    exitIndex=approach.length-1;
    path=[...approach,...ramp.points.slice(1,-1).map(p=>ramp.at(p.angle,ramp.sign*4)),...fork];
   }else if(arm==='north'){
    const ramp=ramps[1];
    const approach=span(north.stations,north.check,rampRadius);
    exitIndex=approach.length-1;
    path=[...approach,
     ...ramp.points.slice(1,-1).reverse().map(p=>ramp.at(p.angle,4)),...west];
   }else path=[...span(stations,CHECK,LENGTH-STEP),...span(straight.stations,0,straight.check)];
  }
  if(id===north.sector){
   // Enter the apron beyond the last service building, clear of the rail stairs.
   const turn=farms.arrival+248;
   path=loam?[...span(north.stations,north.check,turn),north.at(turn,18),docks[id].bay]:
    [north.at(turn,18),...span(north.stations,turn,north.check)];
  }
  if(highlands.ranges[id]){
   const [a,b]=highlands.ranges[id];
   const start=a+32,finish=id===highlands.warehouse?highlands.end-88:b-32;
   path=span(highlands.stations,loam?finish:start,loam?start:finish);
   if(!loam&&id===highlands.warehouse)path.push(docks[id].bay);
  }
  if(id===returning.west||id===returning.east){
   const i=id===returning.west?0:1;
   path=span(returning.spans[id],returning.gates[i].s,returning.gates[i+1].s);
  }
  if(!path?.length)return null;
  let length=0;
  const route=path.map((p,i)=>{
   if(i)length+=Math.hypot(p.x-path[i-1].x,p.z-path[i-1].z);
   return {x:p.x,z:p.z,length};
  });
  const result={points:route,exit:route[exitIndex]?.length};
  routes.set(key,result);return result;
 }
 // Aim a short way down the actual carriageway, with distance to the gate or bay.
 // Pedestrian pathfinding would aim through the guardrails and across open water.
 function roadAim({points:path,exit},p){
  let best=Infinity,along=0,index=0;
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z;
   const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));
   const d=(p.x-a.x-t*dx)**2+(p.z-a.z-t*dz)**2;
   if(d<best){best=d;index=i;along=a.length+t*(b.length-a.length);}
  }
  const ahead=along+Math.min(36,16+Math.abs(p.speed||0));
  while(index<path.length-1&&path[index].length<ahead)index++;
  const b=path[index],a=path[index-1],t=a?Math.min(1,(ahead-a.length)/(b.length-a.length)):1;
  const x=a?a.x+t*(b.x-a.x):b.x,z=a?a.z+t*(b.z-a.z):b.z;
  const distance=Math.hypot(x-p.x,z-p.z)+Math.max(0,path.at(-1).length-ahead);
  const beforeExit=exit!=null&&exit-along>6;
  return {position:[x,1.7,z],distance:beforeExit?exit-along:distance,beforeExit};
 }
 function storyGuide(missionId,s,loc,V){
  if(missionId!==story.mission||!loc||V?.location!==loc.id)return null;
  const stage=story.stage(s),loam=stage==='driving';
  if(!loam&&stage!=='electronics')return null;
  const rig=V.fleet.find(r=>r.key===story.rig);
  if(!rig)return null;
  const id=loc.id,p=rig.state,dock=docks[id],destination=loam?'farm':'high';
  const parked=dock?.site===destination&&inBay(p,dock.bay);
  const key=story.mission+'|'+stage+'|'+id+'|';
  if(!V.driving||V.vehicle!==p){
   const receiver=loam?'greenhouse-receiver':'high-quay-receiver';
   const item=parked&&!V.driving?loc.interactions.find(i=>i.id===receiver):rig.item;
   return item?{key:key+item.id,position:item.position,targetItem:item,label:item.label,freight:true}:null;
  }
  const arm=id!==WEST?'':loam?(p.x<end.x?'west':'east'):(p.z>end.z+HALF&&Math.abs(p.x-end.x)<rampRadius?'north':'straight');
  const path=freightPath(stage+'|'+id+'|'+arm,id,loam,arm);
  if(!path)return null;
  const aim=roadAim(path,p);
  return {...aim,key:key+'drive',driver:p,freight:true,parked,
   label:parked?'PARK AND EXIT':id===CITY?'WEST FREIGHT GATE':dock?.site===destination?'LOADING BAY':
    aim.beforeExit?(loam?'GREENHOUSE EXIT':'HIGH QUAY EXIT'):'INSPECTION'};
 }
 let journey=null;
 const api={get railDestination(){return journey?.next||'Low Quay';},railway,storyGuide,interchange,north,farms,highlands,docks,returning,branches,sectorIds,atInspection,LOT,WEST,HUB,LENGTH,CHECK,stations,road,markerStations,nextMarker,metresAt,starVisibility,deck,layout,entrance,depot,hubDoor,gate,end};
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
 api.cityTractor=(key,base)=>{restoreCargo();return warehouseTractors.has(key)?warehouseTractors.get(key):base;};
 function resumeDriver(V,id){
  if(!pending||pending.to!==id||V?.location!==id)return;
  const r=V.fleet.find(f=>f.key===pending.key);if(r?.built&&V.enter(r.item))pending=null;
 }
 // the rail stairs at the Greenhouse and the Solar Panel Area: walk onto them and you go down (the owner, 7 Dec 2026). Armed only once the player has been
 // clear of the mouth, so coming back up out of the station never sends anyone straight down again.
 const stairsArmed=new Set();
 api.walkIntoRail=(site,walker)=>{
  const R=root.VoidCoastalRail?.stairs;if(!R||!walker||walkingLocation?.id!==site.sector)return;
  if(R.away(site,walker.x,walker.z)){stairsArmed.add(site.id);return;}
  if(transit||root.VoidVehicle?.driving||!stairsArmed.has(site.id)||!R.inMouth(site,walker.x,walker.z))return;
  stairsArmed.delete(site.id);void pass(railway.surface(site));
 };
 api.enterWestGate=walker=>{
  const V=root.VoidVehicle;
  resumeDriver(V,CITY);
  const driver=V?.driving&&V.fleet.find(r=>r.state===V.vehicle);
  if(!transit&&driver&&(isTractor(driver.key)||driver.key===story.rig&&['driving','electronics'].includes(story.stage(state)))&&V.vehicle.x<-133&&Math.abs(V.vehicle.z-360)<3.6){
   void pass({...entrance,axis:{dx:-1,dz:0},spawn:[19,1.7,0]});return;
  }
  if(!transit&&!root.VoidVehicle?.driving&&walker.x<=-137&&walker.x>-139.6&&Math.abs(walker.z-360)<3.6)void pass(entrance);
 };
 root.VoidQuayFreight=api;
 const trailerSpec=()=>({...root.VoidVehicleRules.RIG_SPEC,circles:[-13.6,-12,-10,-8,-6,...root.VoidVehicleRules.RIG_SPEC.circles],walkBoxes:[-13.5,-11.7,-9.9,-8.1,-6.3,...root.VoidVehicleRules.RIG_SPEC.walkBoxes]});
 api.parkTestRig=(id,spawn)=>{
  if(!root.VoidDevTest?.active||!stay.has(id)||!spawn)return;
  const rules=root.VoidVehicleRules,loc=layout(id),[sx,,sz]=spawn;
  const parked=stay.get(id);
  const distance=p=>Math.hypot(p.x-sx,p.z-sz);
  const stationsHere=[...(returning.spans[id]||[]),...(highlands.ranges[id]?highlands.stations:[]),
   ...(id===LOT||id===WEST?stations:[]),...branches.filter(b=>id===WEST||b.sector===id).flatMap(b=>b.stations.filter(p=>b!==north||p.s>=rampRadius)),
   ...(id===WEST?ramps.flatMap(r=>r.points):[])];
  const nearest=[...stationsHere].sort((a,b)=>distance(a)-distance(b));
  const yaw=Math.atan2(-nearest[0].nz,nearest[0].nx);
  const spec=trailerSpec();
  const world={ignore:()=>false,solids:[...loc.solids,...parked.flatMap(p=>rules.walkSolids(rules.create(p,spec),false))],inBounds:(x,z,r)=>deck(id,x,z,r)};
  // The rig must never be parked over the jump point itself: the tester would start inside the cab or the trailer, unable to move (the greenhouse jumps did).
  const covers=(x,z,yaw)=>rules.walkSolids(rules.create({x,z,yaw},spec),false).some(s=>Math.abs(sx-s.position[0])<s.size[0]/2+.7&&Math.abs(sz-s.position[2])<s.size[2]/2+.7);
  function fit(x,z,yaw){
   if(covers(x,z,yaw)||rules.collides(x,z,yaw,world,spec))return;
   const p=spot('test-rig-'+crypto.randomUUID(),x,z,yaw);
   parked.push(p);return p;
  }
  let truck=parked.find(p=>distance(p)<7);
  if(!truck){
   // Put the cab door beside the jump point when the tractor and trailer both fit.
   for(const direction of [yaw,yaw+Math.PI]){
    truck=fit(sx+3.2*Math.cos(direction)-2.55*Math.sin(direction),sz-3.2*Math.sin(direction)-2.55*Math.cos(direction),direction);
    if(truck)break;
   }
  }
  for(const radius of [5,10,16,24,32]){
   if(truck)break;
   for(let i=0;i<8&&!truck;i++){
    const angle=yaw+i*Math.PI/4,x=sx+radius*Math.sin(angle),z=sz+radius*Math.cos(angle);
    truck=fit(x,z,yaw)||fit(x,z,yaw+Math.PI/2);
   }
  }
  if(!truck)for(const p of nearest){
   truck=parked.find(other=>Math.hypot(other.x-p.x,other.z-p.z)<7)||
    fit(p.x+3*p.nx,p.z+3*p.nz,Math.atan2(-p.nz,p.nx));
   if(truck)break;
  }
  if(!truck)return;
  const door=rules.doorPoint(rules.create(truck,spec)),dx=door[0]-sx,dz=door[2]-sz;
  return {distance:Math.hypot(dx,dz),yaw:Math.atan2(dx,dz),solids:rules.walkSolids(rules.create(truck,spec),false)};
 };
 for(const id of [...sectorIds,HUB,HQ.city,HQ.security,...railway.stations])VoidExplorationData.locations[id]=layout(id);
 VoidExplorationData.locations[railway.car]=railway.carriage;
 let pending=null,transit=false;
 function capture(id){
  const V=root.VoidVehicle;if(V?.location!==id)return;
  stay.set(id,V.fleet.filter(r=>r.key!==story.rig).map(r=>spot(r.key,r.state.x,r.state.z,r.state.yaw)));
 }
 async function pass(item){
  if(transit||VoidGraphics.busy)return;
  if(root.VoidVehicle?.driving&&!item.axis&&walkingLocation.id===highlands.warehouse){announce('Park and exit the vehicle to enter pedestrian security.');return;}
  transit=true;
  const from=walkingLocation.id,V=root.VoidVehicle,driver=V?.driving&&V.fleet.find(r=>r.state===V.vehicle);
  if(stay.has(from))capture(from);
  let dest;
  if(driver&&item.axis){
   const {dx,dz}=item.axis;
   const lateral=Math.max(-6,Math.min(6,(driver.state.x-item.position[0])*dz-(driver.state.z-item.position[2])*dx));
   dest=spot(driver.key,item.spawn[0]+dz*lateral,item.spawn[2]-dx*lateral,driver.state.yaw);
   if(driver.key===story.rig)story.put(state,item.to,dest);
   else{
    if(from===CITY)warehouseTractors.set(driver.key,null);else stay.set(from,stay.get(from).filter(s=>s.id!==driver.key));
    if(item.to===CITY)warehouseTractors.set(driver.key,dest);else stay.get(item.to).push(dest);
   }
   pending={key:driver.key,to:item.to};
  }
  try{await enterWalking(item.to,{spawn:item.spawn,yaw:item.yaw});}
  finally{
   if(dest&&driver.key===story.rig){if(walkingLocation?.id!==item.to){story.put(state,from,driver.state);pending=null;}save();}
   else if(dest&&walkingLocation?.id!==item.to){if(item.to===CITY)warehouseTractors.set(driver.key,null);else stay.set(item.to,stay.get(item.to).filter(s=>s!==dest));
    const back=spot(driver.key,driver.state.x,driver.state.z,driver.state.yaw);
    if(from===CITY)warehouseTractors.set(driver.key,back);else stay.get(from).push(back);pending=null;}
   if(dest&&walkingLocation?.id===item.to&&state.story?.flags?.quayCargoRig===driver.key){
    state.story.flags.quayCargoPark=parkRecord(item.to,dest);save();
   }
   transit=false;
  }
 }
 function parkRecord(id,rig){return JSON.stringify([id,Math.round(rig.x*10)/10,Math.round(rig.z*10)/10,Math.round(rig.yaw*100)/100]);}
 const restored=new WeakSet();
 function restoreCargo(){
  if(typeof state==='undefined'||!state||restored.has(state))return;
  restored.add(state);
  const f=state.story?.flags;
  if(!f?.quayCargoRig||!f.quayCargoPark)return;
  try{
   const [id,x,z,yaw]=JSON.parse(f.quayCargoPark);
   const key=f.quayCargoRig,city=root.VoidLowQuay,tractor=isTractor(key)&&!!city?.rigSpots()[Number(key)];
   if(![x,z,yaw].every(Number.isFinite))return;
   if(id===CITY){if(!tractor||!city.yardBounds(x,z))return;}
   else if(!stay.has(id)||!deck(id,x,z,0))return;
   if(!tractor&&![...stay.values()].some(list=>list.some(s=>s.id===key)))return;
   if(tractor)warehouseTractors.set(key,id===CITY?spot(key,x,z,yaw):null);
   for(const [sector,list] of stay)stay.set(sector,list.filter(s=>s.id!==f.quayCargoRig));
   if(id!==CITY)stay.get(id).push(spot(key,x,z,yaw));
  }catch{}
 }
 api.deliverySite=()=>{
  const V=root.VoidVehicle,id=V?.location,dock=docks[id];if(!dock||V.driving)return '';
  const r=V.fleet.find(r=>r.key===story.rig);return r&&inBay(r.state,dock.bay)?dock.site:'';
 };
 function freightDesk({item,state,resume,save}){
  const jobs=root.VoidQuayJobs,f=state.story.flags,job=jobs.routes[f.quayManifest];
  const id=walkingLocation.id,dock=docks[id],site=dock.site,V=root.VoidVehicle;
  const contact=item.action==='quay-story-receiver'?item.character:null;
  const available=jobs.offers(site,f.quayLoadsPaid||0,contact,state);
  if(contact&&!available.length)return resume();
  function rigAtBay(){
   if(V.location!==id||V.driving)return null;
   const near=V.fleet.filter(r=>(r.key!==story.rig||story.stage(state)==='done')&&Math.abs(r.state.x-dock.bay.x)<=5&&Math.abs(r.state.z-dock.bay.z)<=8);
   const r=f.quayCargoRig?near.find(r=>r.key===f.quayCargoRig):near[0];
   return r?{key:r.key,park:parkRecord(id,r.state)}:null;
  }
  const choices=[];let message;
  function choice(label,action,value){
   choices.push({label,run:()=>{
    // A developer test keeps its manifest and payouts in its throwaway campaign.
    const ok=jobs.change(state,site,action,value,rigAtBay(),()=>root.VoidDevTest?.active||save(),contact);
    resume();if(ok)hud();
    announce(!ok?'Manifest unchanged. Check the parked rig and save storage.':action==='accept'?'Manifest accepted. Load at '+jobs.names[jobs.routes[value].from]+'.':action==='load'?'Cargo sealed. Deliver to '+jobs.names[job.to]+'.':'Delivery signed. '+job.pay+' credits paid.');
   }});
  }
  if(!job){
   message=contact?'Choose a load. Park a freight rig in the marked pickup bay and step out to load it.':site==='farm'?'Produce is released against a dispatch manifest from either Quay.':'Pick a manifest. Park your cab inside the marked bay at pickup, step out, and use the terminal. Bring the same rig to receiving.';
   for(const key of available){const j=jobs.routes[key];choice(j.cargo+' · '+jobs.names[j.from]+' → '+jobs.names[j.to]+' · '+j.pay+' CR','accept',key);}
  }else{
   const loaded=!!f.quayCargoRig;
   message=job.cargo+' · '+job.pay+' CR. '+(loaded?'Deliver rig '+f.quayCargoRig+' to '+jobs.names[job.to]:'Collect from '+jobs.names[job.from])+'. Park the cab inside the marked bay and use the bay terminal.';
   if(!item.worker&&rigAtBay()){
    if(!loaded&&site===job.from)choice('LOAD CARGO','load');
    if(loaded&&site===job.to)choice('SIGN FOR DELIVERY · '+job.pay+' CR','deliver');
   }
  }
  choices.push({label:'BACK',run:resume,leave:true});
  if(document.pointerLockElement)document.exitPointerLock();
  root.talkChoice([{who:contact?jobs.contacts[contact].name:item.worker?'Vanta Rose':'Freight terminal',text:message,silent:true}],choices,'QUAY FREIGHT',{menu:true,cancel:resume});
  const menu=document.querySelector('#screen .talk-menu');if(menu){menu.dataset.quayManifest='';root.VoidInputState?.scan();}
 }
 VoidInteractions.register('quay-story-receiver',freightDesk);
 VoidInteractions.register('quay-manifest',freightDesk);
 VoidInteractions.register('hq-resident',({item,resume})=>{
  const p=HQ.residents.find(person=>person.id===item.character);
  if(p)talk('',[{who:p.name,text:p.line,unvoiced:true}],resume,'BACK',p.role);
 });
 let cast=null,hasLakeRod=false;
 VoidInteractions.register('quay-fish',({item,resume})=>{
  hasLakeRod=!hasLakeRod;cast=null;
  item.label=hasLakeRod?'RETURN THE FISHING ROD':'TAKE A FISHING ROD';resume();
 });
 VoidInteractions.register('quay-dock-cast',({resume})=>{
  if(!hasLakeRod||!walker)return;
  const now=performance.now();
  if(!cast){
   const target=highlands.dock.target(walker.x,walker.z,walker.yaw);
   if(!target)return;
   cast={bite:now+2400+Math.random()*4200,target};resume();return;
  }
  const elapsed=now-cast.bite;cast=null;
  const result=elapsed<0?'You reel the line back before a bite.':elapsed<3900?'You land a silver lake perch and release it into the shallows.':'The fish slipped the hook.';
  talk('',[{who:'Fishing',text:result}],resume,'RETURN TO THE DOCK');
 });
 VoidInteractions.register('quay-freight-door',({item})=>pass(item));
 VoidInteractions.register('quay-coastal-board',async({item})=>{
  if(journey||transit||VoidGraphics.busy)return;
  if(!root.VoidCoastalRail.service(item.stop,item.direction).docked){
   announce('Train to '+item.next+' · Check the platform countdown.');return;
  }
  journey=item;
  try{await enterWalking(railway.car);}finally{if(walkingLocation?.id!==railway.car)journey=null;}
 });
 // EXIT AT <STOP>: shown only while the train stands at a stop part-way along the line (the carriage's tick below sets alight)
 let alight=null;
 VoidInteractions.register('quay-coastal-exit',({item})=>{if(!item.hidden&&!transit&&!VoidGraphics.busy)alight?.();});
 const previous=VoidPlanets.build;
 VoidPlanets.build=(id,ctx)=>(id===HQ.city||id===HQ.security||id===railway.car||id===HUB||railway.stations.includes(id)||stay.has(id))?build(id,ctx):previous(id,ctx);
 function build(id,{scene,parent,quality}){
  const graphics=root.VoidQuayFreightArt.build(api,id,scene,parent,quality);
  const V=root.VoidVehicle,R=root.VoidVehicleRules;
  if(id===railway.car){
   /* The journey goes on stop by stop in the direction the player boarded (quay-coastal-rail.js phase, leg, DWELL): at a stop part-way along the line the
      train halts, the arrival call plays and EXIT AT <STOP> (E) is offered; left alone, the departure call plays after DWELL and the train carries on. At the
      end of the line the player steps off on arrival, as before. Each stop sets the player down where that platform's train would have (the leg's spawn). */
   let leg=journey||railway.cityOutbound,start=null,approaching=false,arrived=false,leaving=false;
   // passengers for this journey (quay-coastal-rail.js); the ride is long enough to walk the car (RIDE)
   const CR=root.VoidCoastalRail,riders=CR.passengers(scene,parent,CR.riders((Math.random()*4294967296)>>>0,root.VoidGraphics?.quality||'medium'));
   const speaker={x:0,y:2.8,z:-2},exitItem=()=>walkingLocation?.id===id?walkingLocation.interactions.find(i=>i.id==='rail-exit-at-stop'):null;
   const closeDoors=()=>{const item=exitItem();if(item)item.hidden=true;};
   function step(to,announceOnPlatform){
    leaving=true;closeDoors();
    void enterWalking(to.to,{spawn:to.spawn,yaw:to.yaw}).then(()=>{
     if(walkingLocation?.id===to.to){if(announceOnPlatform)root.VoidRailPA?.say('arrival',to.next,{x:to.spawn[0]+1,y:2.8,z:to.spawn[2]});}
     else leaving=false;   // the scene change failed or was cancelled: still aboard, the stop carries on
    });
   }
   alight=()=>{if(arrived&&!leaving&&walkingLocation?.id===id)step(leg,false);};
   return {passengers:riders,dispose(){root.VoidRailPA?.stop();for(const i of railway.carriage.interactions)i.hidden=true;alight=null;if(journey===leg)journey=null;riders.dispose();graphics.dispose();},tick(){
    riders.tick(performance.now()/1000);
    if(leaving||VoidGraphics.busy||walkingLocation?.id!==id)return;
    if(start===null){start=performance.now();journey=leg;graphics.railNext?.(leg.next);root.VoidRailPA?.say('departure',leg.next,speaker);}
    const onward=railway.leg(leg.stop+leg.direction,leg.direction),now=CR.phase((performance.now()-start)/1000,!onward);
    if(now==='departing')return;
    if(now==='moving'||now==='approaching'){
     graphics.tick();
     if(now==='approaching'&&!approaching){approaching=true;root.VoidRailPA?.say('approach',leg.next,speaker);}
     return;
    }
    if(now==='end'){step(leg,true);return;}
    if(now==='stopped'){
     if(!arrived){arrived=true;root.VoidRailPA?.say('arrival',leg.next,speaker);}
     // the prompt sits where the player stands, so E works from anywhere in the car while the doors are open
     const item=exitItem();
     if(item&&typeof walker!=='undefined'&&walker){item.label='EXIT AT '+leg.next.toUpperCase();item.position=[walker.x,1.68,walker.z];item.hidden=false;}
     return;
    }
    // 'onward': doors close and the next leg starts with its departure call
    closeDoors();leg=onward;start=null;approaching=arrived=false;
   }};
  }
  if(id===HQ.city||id===HQ.security||railway.stations.includes(id))return {...graphics,dispose(){root.VoidRailPA?.stop();graphics.dispose();}};
  if(id!==HUB){
   restoreCargo();
   const long=trailerSpec();
   const savedRig=story.parked(state),storySpot=savedRig?.id===id&&['driving','electronics','done'].includes(story.stage(state))?[{...savedRig,id:story.rig,model:R.RIG_MODEL,spec:long,decorate:made=>story.deck(scene,made.root,state,made.parts.wheel)}]:[];
   V.configure(id,{extraSpots:()=>storySpot,groundHeight:id===north.sector?farms.groundHeight:undefined,spots:stay.get(id).map(s=>({...s,model:R.RIG_MODEL,spec:isTractor(s.id)?R.RIG_SPEC:long,decorate:isTractor(s.id)?undefined:graphics.trailer})),inBounds:(x,z,r)=>deck(id,x,z,r)});
  }
  const lakeItems=id===highlands.island?VoidExplorationData.locations[id].interactions:null;
  const fishingPrompt=lakeItems?.find(i=>i.id==='lake-dock-cast');
  return {dispose(){if(fishingPrompt){cast=null;hasLakeRod=false;fishingPrompt.hidden=true;lakeItems.find(i=>i.id==='forest-fishing-rack').label='TAKE A FISHING ROD';}graphics.dispose();},tick(){
   if(fishingPrompt&&walker&&walkingLocation?.id===id){
    const p=highlands.relative(walker.x,walker.z);
    if(cast&&!highlands.dock.contains(p.s,p.side))cast=null;
    fishingPrompt.hidden=!hasLakeRod||!(cast||highlands.dock.target(walker.x,walker.z,walker.yaw));
    if(!cast&&fishingPrompt.hidden===false){const dx=highlands.dock.rack.x-walker.x,dz=highlands.dock.rack.z-walker.z;
     if(Math.hypot(dx,dz)<2.2&&dx*Math.sin(walker.yaw)+dz*Math.cos(walker.yaw)>0)fishingPrompt.hidden=true;}
    if(!fishingPrompt.hidden){fishingPrompt.position=[walker.x,walker.y,walker.z];const elapsed=cast?performance.now()-cast.bite:0;
     fishingPrompt.label=!cast?'CAST INTO THE LAKE':elapsed<0?'LINE CAST · WAIT FOR A BITE':elapsed<3900?'BITE! REEL IN':'RETRIEVE YOUR LINE';}
    graphics.fishing?.(cast,walker,hasLakeRod);
   }
   graphics.tick(typeof walker==='undefined'?null:walker);
   if(id===HUB||typeof walker==='undefined'||walkingLocation?.id!==id||mode!=='walking'||transit)return;
   resumeDriver(V,id);
   if(id===LOT&&!pending&&V.driving&&V.vehicle.x>28&&Math.abs(V.vehicle.z)<3.6){
    const driver=V.fleet.find(f=>f.state===V.vehicle);
    if(driver&&isTractor(driver.key)){const exit=walkingLocation.interactions.find(i=>i.id==='yard-exit');void pass({...exit,axis:{dx:1,dz:0},spawn:[-125,1.7,360]});return;}
   }
   if(!pending){const item=walkingLocation.interactions.find(i=>atInspection(i,V.driving?V.vehicle:walker));if(item)pass(item);}
  }};
 }
})(globalThis);
