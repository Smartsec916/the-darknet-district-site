/* Map and editor coordinates come from the same road and platform plans as the walkable scenes. */
(function(root){
 const node=typeof module!=='undefined'&&module.exports;
 const F=node?require('./quay-freight-road.js'):root.VoidQuayFreight;
 const U=node?require('./quay-rail-underpass.js'):root.VoidRailUnderpass;
 const city='planet-low-quay',[green,solar]=F.railway.stations,[straight,north]=F.branches,H=F.highlands;
 const names={[F.LOT]:'West Quay Freight Parking',[F.WEST]:'West Causeway Junction',[F.HUB]:'West Quay Receiving Hub',
  [straight.sector]:'Westbound Freight Causeway',[north.sector]:'Route 01 / Greenhouse',[H.island]:'Solar Highlands',[H.sea]:'Outer Sea Causeway',
  [F.returning.west]:'Low Quay Return Causeway / West Span',[F.returning.east]:'Low Quay Return Causeway / East Span',[H.warehouse]:'High Quay Freight Terminal','high-quay-city':'High Quay City Streets','high-quay-rail-security':'High Quay Rail Customs','high-quay-station':'High Quay Central Station',...(F.PORT?{[F.PORT.ID]:F.PORT.NAME}:{}),
  [green]:'Greenhouse Rail Station',[solar]:'Solar Panel Rail Station'};
 const places=[];
 // Every coastal scene belongs to Low Quay's landing except the Skyport, which is a landing of its own.
 const locationOf=scene=>F.PORT&&scene===F.PORT.ID?F.PORT.LOCATION:'low-quay';
 const definitions=new Map(Object.keys(names).map(id=>[id,F.layout(id)]));
 const floorAt=(scene,x,z)=>definitions.get(scene)?.walkFloor?.(x,z)||0;
 function mark(scene,key,name,x,z,rects,kind='transit'){
  const id='quay-map-'+key,rect=rects||[[x-2,x+2,z-2,z+2]];
  places.push({id,name,parent:scene===city?'low-quay':scene,level:'place',scene,rects:rect,target:[x,z],
   enter:{location:locationOf(scene),walk:scene,spawn:[x,1.68+floorAt(scene,x,z),z]},kind,src:'quay-location-maps.js'});
 }
 const ids=Object.keys(names);
 const hq=node?require('./high-quay.js'):root.VoidHighQuay;
 for(const d of hq.addresses)mark(hq.city,d.id,d.name,...d.front,undefined,'service');
 for(const scene of ids){
  const loc=F.layout(scene);
  for(const item of loc.interactions){
   if(item.action==='quay-fish')continue;
   let [x,,z]=item.position;
   if(item.axis){x-=(item.spawn[0]-x)/3;z-=(item.spawn[2]-z)/3;}
   mark(scene,scene+'-'+item.id,item.label,x,z,undefined,item.vendor?'shop':item.character?'service':'transit');
  }
 }
 for(const [scene,u,key,name] of [[city,U.pad,'port','Low Quay Space Port'],[city,U.city,'city','Low Quay'],[green,U.remote,'greenhouse','Greenhouse'],[solar,U.remote,'solar','Solar Panel Area']]){
  mark(scene,key+'-underpass',name+' Track Underpass',u.xs[0],u.mid,[u.tunnel,...u.holes]);
 }
 for(const [key,name,z] of [['port-platform','Low Quay Space Port Platform',-362],['city-platform','Low Quay City Platform',266],['city-greenhouse','Greenhouse Boarding Ramp',284]])mark(city,key,name,2.4,z);
 for(const [i,h] of F.farms.halls.entries()){
  const {x,z}=north.at(h.s,h.side);mark(north.sector,'glasshouse-'+i,'Greenhouse '+(i+1)+' / '+h.crop,x,z,[[x-9,x+9,z-16,z+16]],'service');
 }
 for(const [key,name,s,side] of [['solar-field','Solar Panel Area',3910,10],['truck-parking','Diagonal Truck Parking',4112,39.5]]){
  const {x,z}=H.at(s,side);mark(H.island,key,name,x,z,undefined,'service');
 }
 for(const [key,name,s,b] of [['trailhead','Solar Forest Trail',3930,62],['fishing-bank','Lake Fishing Rack',3960,163],['forest-beach','Forest Beach',3947,400]]){
  const p=H.at(s,b);mark(H.island,key,name,p.x,p.z,undefined,'service');
 }
 for(const [key,name,x,z] of [['central-avenue','Central Avenue',0,-112],['freight-exchange','Freight Exchange',112,0],['civic-square','Civic Square',0,60]])mark('high-quay-city',key,name,x,z,undefined,'service');
 mark('high-quay-station','central-underpass','High Quay Central Track Underpass',U.remote.xs[0],U.remote.mid,[U.remote.tunnel,...U.remote.holes]);
 const pickup=F.returning.origin;
 mark(H.warehouse,'return-truck-pickup','Low Quay Return Truck Pickup',pickup.x-4,pickup.z+21,undefined,'transit');
 function paths(scene){
  if(scene===F.LOT)return [F.stations.filter(p=>p.s<=F.CHECK+32)];
  if(scene===F.WEST)return [F.stations.filter(p=>p.s>=F.CHECK-32),...F.branches.map(b=>b.stations.filter(p=>p.s<=b.check+32))];
  if(scene===north.sector)return [north.stations.filter(p=>p.s>=north.check-32)];
  const range=H.ranges[scene];return range?[H.stations.filter(p=>p.s>=range[0]&&p.s<=range[1])]:[];
 }
 const points=scene=>places.filter(p=>p.scene===scene).map(p=>({id:p.id,name:p.name,kind:p.kind,area:'street',x:p.target[0],z:p.target[1]}));
 function space(scene){
  const loc=F.layout(scene),pois=points(scene),streets=[],rail=[],buildings=[];
  const street=(name,rect)=>streets.push({name,rect});
  for(const road of [...paths(scene),...(F.returning.spans[scene]?[F.returning.spans[scene]]:[])])for(let i=0;i<road.length-1;i+=2){
   const a=road[i],b=road[Math.min(i+2,road.length-1)];street(names[scene],[Math.min(a.x,b.x)-9,Math.max(a.x,b.x)+9,Math.min(a.z,b.z)-9,Math.max(a.z,b.z)+9]);
  }
  if(scene===H.island)for(const trail of H.trails)for(let i=1;i<trail.length;i++){
   const a=H.at(...trail[i-1]),b=H.at(...trail[i]);street('Forest trail',[Math.min(a.x,b.x)-2,Math.max(a.x,b.x)+2,Math.min(a.z,b.z)-2,Math.max(a.z,b.z)+2]);
  }
  if(scene==='high-quay-city')for(let n=-3;n<=3;n++){street('City avenue',[56*n-6,56*n+6,-182,182]);street('Cross street',[-182,182,56*n-6,56*n+6]);}
  if(scene==='high-quay-rail-security')street('Inspection hall',[-4,4,-14,14]);
  if(F.PORT&&scene===F.PORT.ID){const P=F.PORT;street('Customs hall',[P.HALL.x0,P.HALL.x1,P.HALL.z0,P.HALL.z1]);street('Apron',[-P.BOUNDS[0],P.BOUNDS[0],P.HALL.z1,8]);for(const b of P.BERTHS)street('Pad '+b.key,[b.x-P.PAD[0]/2,b.x+P.PAD[0]/2,b.z-P.PAD[1]/2,b.z+P.PAD[1]/2]);}
  if(scene===H.warehouse){const a=H.at(H.end-93);street('Freight apron',[a.x-89,a.x+89,a.z-30,a.z+32]);const d=H.at(H.end-65,38);street('Warehouse',[d.x-22,d.x+22,d.z-12,d.z+15]);}
  if(scene===F.HUB)street(names[scene],[-12,12,-9,9]);
  if(scene===F.LOT)street(names[scene],[-52,38,-34,34]);
  if(F.railway.stations.includes(scene)){
   for(const rect of U.remote.paths)street('Track underpass',rect);
   street('Boarding platform',[-4,4,-8,15]);street('Station stairs',[-2.4,2.4,-24,-8]);
   for(const x of [-6.4,6.4])rail.push([[x,-20],[x,42]]);
  }else for(const s of loc.solids){const [x,,z]=s.position,[w,,d]=s.size;buildings.push({rect:[x-w/2,x+w/2,z-d/2,z+d/2]});}
  const extents=[...streets,...buildings].map(s=>s.rect).concat(pois.map(p=>[p.x,p.x,p.z,p.z]));
  const bounds=[0,1,2,3].map((n)=>n%2?Math.max(...extents.map(r=>r[n]))+12:Math.min(...extents.map(r=>r[n]))-12);
  const [x0,x1,z0,z1]=bounds;
  return {id:scene,name:names[scene],publicMap:true,bounds,model:()=>({bounds:{x0,x1,z0,z1},pois,streets,buildings,walls:{street:[]},rail})};
 }
 const scenes=ids.map(scene=>({id:scene,name:names[scene],parent:scene.startsWith('high-quay-')||locationOf(scene)==='high-quay'?'high-quay':'low-quay',level:'area',scene,whole:true,src:'quay-freight-road.js',
  enter:{location:locationOf(scene),walk:scene,spawn:F.layout(scene).spawn}}));
 function editorData(scene){
  const map=scene===city?root.VoidLowQuay?.mapSpace:names[scene]?space(scene):null;
  if(!map)return null;
  const model=map.model(),rect=({rect:[x0,x1,z0,z1]})=>({x0,x1,z0,z1});
  return {area:scene,name:map.name,view:model.bounds,areas:[{id:scene,name:map.name}],
   floors:model.buildings.map(rect),walk:model.streets.map(rect),shops:model.pois,
   roads:[],no:[],gates:[],ledges:[],obstacles:[],posts:[],labels:[]};
 }
 const api={names,scenes,places,points,space,floorAt,editorData};
 if(node)module.exports=api;else{
  root.VoidQuayLocationMaps=api;
  for(const id of ids)root.VoidExplorationData.locations[id].mapSpace=id;
 }
})(globalThis);
