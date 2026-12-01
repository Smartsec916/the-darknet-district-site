/* Low Quay's west freight route. Stations are distance along the road, in metres.
   The two exterior scenes overlap under the inspection canopy for vehicle transfers. */
(function(root){
 'use strict';
 const CITY='planet-low-quay',LOT='quay-freight-apron',WEST='quay-west-causeway',HUB='quay-receiving-hub';
 const LENGTH=2000,CHECK=1232,STEP=8,HALF=10,stations=[];
 const bends=[[48,624,.54],[840,1152,-.52],[1320,1664,.65],[1664,1936,-.58]];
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
 const rectangle=(x,z,r,x0,x1,z0,z1)=>x-r>=x0&&x+r<=x1&&z-r>=z0&&z+r<=z1;
 function segmentAt(x){
  let lo=0,hi=stations.length-1;while(hi-lo>1){const m=(hi+lo)>>1;if(stations[m].x>x)lo=m;else hi=m;}return lo;
 }
 function metresAt(x,z,i=segmentAt(x)){
  const a=stations[i],b=stations[i+1];return a.s+((x-a.x)*(b.x-a.x)+(z-a.z)*(b.z-a.z))/STEP;
 }
 function deck(id,x,z,r=0){
  if(id===LOT&&(rectangle(x,z,r,-52,38,-34,34)||rectangle(x,z,r,depot.x-42,depot.x+42,depot.z+5,depot.z+46)))return true;
  const i=segmentAt(x),a=stations[i],b=stations[i+1],dx=b.x-a.x,dz=b.z-a.z,s=metresAt(x,z,i);
  return s>= (id===WEST?CHECK-32:0)+r&&s<= (id===WEST?LENGTH:CHECK+32)-r&&Math.abs((x-a.x)*dz-(z-a.z)*dx)/STEP<=HALF-r-.25;
 }
 const spot=(id,x,z,yaw)=>({id,x,z,yaw});
 const parked=[-21,-7,7].map((z,i)=>spot('carrier-'+(i+1),-9,z,-Math.PI/2));
 const stay=new Map([[LOT,parked],[WEST,[]]]);
 const point=(id,label,x,z,to,spawn,yaw)=>({id,action:'quay-freight-door',label,position:[x,1.6,z],range:3.6,to,spawn:[spawn.x,1.7,spawn.z],yaw});
 const entrance=point('west-apron-gate','ENTER WEST FREIGHT PARKING',-137,360,LOT,{x:29,z:0},-Math.PI/2);
 const hubDoor={x:depot.x,z:depot.z+30};
 const block=(id,x,z,w,d)=>({id,position:[x,2,z],size:[w,4,d]});
 function layout(id){
  const indoor=id===HUB,west=id===WEST;
  const interactions=indoor?[point('hub-exit','EXIT TO RECEIVING APRON',0,-7,LOT,{x:hubDoor.x,z:hubDoor.z-4},Math.PI)]:
   [...(west?[]:[point('yard-exit','RETURN TO WEST WAREHOUSES',34,0,CITY,{x:-132,z:360},Math.PI/2),
    point('hub-entry','ENTER RECEIVING HUB',hubDoor.x,hubDoor.z, HUB,{x:0,z:-5},0)]),
    point('vehicle-inspection','PASS VEHICLE INSPECTION',gate.x,gate.z,west?LOT:WEST,road(CHECK+(west?-24:24)),west?Math.PI/2:-Math.PI/2)];
  const solids=indoor?[block('manifest-desk',-5,3,5,2),block('pallet-bank',6,4,3,4)]:
   west?[]:[block('receiving-building',hubDoor.x,hubDoor.z+8,26,15),block('yard-door',36,0,.6,8)];
  return {id,name:indoor?'West Quay Receiving Hub':west?'West Causeway':'West Quay Freight Parking',location:'low-quay',kind:'planet',planet:id,
   bounds:indoor?[12,9]:[0,0],walkable:indoor?undefined:(x,z,r)=>deck(id,x,z,r),solids,interactions,signs:[],spawn:indoor?[0,1.7,-5]:west?[gate.x-24,1.7,gate.z]:[29,1.7,0],yaw:indoor?0:-Math.PI/2};
 }
 const api={LOT,WEST,HUB,LENGTH,CHECK,stations,road,markerStations,nextMarker,metresAt,starVisibility,deck,layout,entrance,depot,hubDoor,gate,end};
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
 root.VoidQuayFreight=api;
 for(const id of [LOT,WEST,HUB])VoidExplorationData.locations[id]=layout(id);
 let pending=null,transit=false;
 function capture(id){
  const V=root.VoidVehicle;if(V?.location!==id)return;
  stay.set(id,V.fleet.map(r=>spot(r.key,r.state.x,r.state.z,r.state.yaw)));
 }
 async function pass(item){
  if(transit||VoidGraphics.busy)return;
  transit=true;
  const from=walkingLocation.id,V=root.VoidVehicle,driver=V?.driving&&V.fleet.find(r=>r.state===V.vehicle);
  if(from===LOT||from===WEST)capture(from);
  let dest;
  if(driver&&item.id==='vehicle-inspection'){
   const lateral=Math.max(-6,Math.min(6,driver.state.z-gate.z));
   dest=spot(driver.key,item.spawn[0],gate.z+lateral,driver.state.yaw);
   stay.set(from,stay.get(from).filter(s=>s.id!==driver.key));stay.get(item.to).push(dest);pending=driver.key;
  }
  try{await enterWalking(item.to,{spawn:item.spawn,yaw:item.yaw});}
  finally{
   if(dest&&walkingLocation?.id!==item.to){stay.set(item.to,stay.get(item.to).filter(s=>s!==dest));stay.get(from).push(spot(driver.key,driver.state.x,driver.state.z,driver.state.yaw));pending=null;}
   transit=false;
  }
 }
 VoidInteractions.register('quay-freight-door',({item})=>pass(item));
 const previous=VoidPlanets.build;
 VoidPlanets.build=(id,ctx)=>[LOT,WEST,HUB].includes(id)?build(id,ctx):previous(id,ctx);
 function build(id,{scene,parent}){
  const graphics=root.VoidQuayFreightArt.build(api,id,scene,parent);
  const V=root.VoidVehicle,R=root.VoidVehicleRules;
  if(id!==HUB){
   const long={...R.RIG_SPEC,circles:[-13.6,-12,-10,-8,-6,...R.RIG_SPEC.circles],walkBoxes:[-13.5,-11.7,-9.9,-8.1,-6.3,...R.RIG_SPEC.walkBoxes]};
   V.configure(id,{spots:stay.get(id).map(s=>({...s,model:R.RIG_MODEL,spec:long,decorate:graphics.trailer})),inBounds:(x,z,r)=>deck(id,x,z,r)});
  }
  return {dispose:graphics.dispose,tick(){
   graphics.tick(typeof walker==='undefined'?null:walker);
   if(id===HUB||typeof walker==='undefined'||walkingLocation?.id!==id||mode!=='walking'||transit)return;
   if(pending&&V.location===id){const r=V.fleet.find(f=>f.key===pending);if(r?.built&&V.enter(r.item))pending=null;}
   if(!pending&&Math.abs((V.driving?V.vehicle:walker).x-gate.x)<1.6)pass(walkingLocation.interactions.find(i=>i.id==='vehicle-inspection'));
  }};
 }
})(globalThis);
