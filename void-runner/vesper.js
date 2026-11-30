/* VESPER: the Ward Repair workshop's modelled exterior and the road out of the yard (docs/development/UNIVERSE_GRAPHICS_TRACKER.md, docs/development/VESPER_ROAD.md).
   opening-scene.js builds the authored workshop (collision, interactions, Mara, the range, the village) exactly as before and calls two hooks:
   - prune(): before its static meshes are merged. Removes the loose scatter stones and scrub that would sit on the road (every tier) and, when the workshop model
     has loaded (Medium and above), the plain fuel cylinder the modelled tank replaces. Nothing functional is touched; the fuel-tank solid stays.
   - dress(): after the shadow setup. Adds the workshop model (tools/assets/universe/build_vesper.py, assets/models/vesper/vesper-workshop.glb: cladding, pitched roof,
     roof plant, door barrel, flood lamps, generator, panels, nozzle, gantry with engine block, fuel tank, yard carts; inside: bridge crane, pendant lamps
     at the existing lights plus one over the back wall (its point light is added here), pegboard, shelving, compressor, air line, bins, lockers) on Medium and above, and the road on every tier:
     a compacted regolith track with tyre ruts, soft shoulders, a parking apron, reflector posts, blank route signs and an open gate (vesper-roadkit.glb pieces).
   The road part is pure and runs in Node too: VoidVesper.road (centre line, width, usable length, parking spot, groundAt()) is what a vehicle drives on.
   If a model fails to load nothing is hidden and the old visuals stay; the road needs no model (its posts and signs are skipped without the kit). */
(function(root){
 'use strict';
 const WORKSHOP={id:'vesper:workshop',src:'assets/models/vesper/vesper-workshop.glb'},KIT={id:'vesper:roadkit',src:'assets/models/vesper/vesper-roadkit.glb'};
 // Meshes the workshop model replaces (names from opening-scene.js): the plain fuel cylinder and its cap. The 5 x 5 m 'fuel-tank' solid is layout data and stays.
 const TRUCK_STORE={rect:[54,69,-25,-12],door:[59.8,63.2],pickup:{x:61.5,z:-3,yaw:0},terminal:[61.5,1.65,-19.1]};
 const TRUCK_OFFERS=[
  {id:'utility',name:'Utility truck',buy:450,rent:45,description:'Compact survey and workshop pickup.'},
  {id:'freight',name:'Freight rig',buy:1200,rent:95,description:'Six-wheel rigid truck with an enclosed cargo body.'}
 ];
 const RENTAL_HOURS=2,RENTAL_MS=RENTAL_HOURS*60*60*1000;
 const TRUCK_FLAGS={pickup:'vesperTruckPickup',site:'vesperTruckPickupSite',sequence:'vesperTruckPickupSequence',lease:'vesperTruckLease',expiry:'vesperTruckLeaseExpiry'};
 const ownedKey=id=>'vesperTruckOwned-'+id;
 const findOffer=id=>TRUCK_OFFERS.find(o=>o.id===id);
 const dispatch=(flags,id,site)=>{flags[TRUCK_FLAGS.pickup]=id;flags[TRUCK_FLAGS.site]=site==='branch'?'branch':'ward';flags[TRUCK_FLAGS.sequence]=(Number.isSafeInteger(flags[TRUCK_FLAGS.sequence])?flags[TRUCK_FLAGS.sequence]%1000000:0)+1;};
 function rental(flags,now){
  const offer=findOffer(flags?.[TRUCK_FLAGS.lease]),expires=flags?.[TRUCK_FLAGS.expiry];
  return offer&&Number.isSafeInteger(expires)&&expires>now?{id:offer.id,expires}:null;
 }
 function truckStatus(state,id,now=Date.now()){
  const f=state?.story?.flags||{},lease=rental(f,now);
  return {owned:f[ownedKey(id)]===true,rented:lease?.id===id,lease,selected:f[TRUCK_FLAGS.pickup]===id,
   expires:lease?.id===id?lease.expires:0};
 }
 function truckOrder(state,id,action,now=Date.now(),site='ward'){
  const offer=findOffer(id),flags=state?.story?.flags;
  if(!offer||!flags)return {ok:false,reason:'That truck is unavailable.'};
  const status=truckStatus(state,id,now);
  if(action==='return'){
   if(!status.rented)return {ok:false,reason:'There is no active rental for this truck.'};
   delete flags[TRUCK_FLAGS.lease];delete flags[TRUCK_FLAGS.expiry];
   if(status.selected){delete flags[TRUCK_FLAGS.pickup];delete flags[TRUCK_FLAGS.site];}
   return {ok:true,reason:'Rental returned.'};
  }
  if(action==='dispatch'){
   if(!status.owned&&!status.rented)return {ok:false,reason:'Buy or rent this truck first.'};
   dispatch(flags,id,site);
   return {ok:true,reason:'Truck ready in the pickup bay.'};
  }
  if(action!=='buy'&&action!=='rent')return {ok:false,reason:'Choose a purchase or rental.'};
  if(status.owned)return {ok:false,reason:'You already own this truck.'};
  if(status.rented||action==='rent'&&status.lease)return {ok:false,reason:'Return the active rental before starting a new one.'};
  const cost=offer[action];
  if(!Number.isFinite(state.credits)||state.credits<cost)return {ok:false,reason:'Insufficient credits.'};
  state.credits-=cost;
  if(action==='buy')flags[ownedKey(id)]=true;
  else{
   flags[TRUCK_FLAGS.lease]=id;
   flags[TRUCK_FLAGS.expiry]=now+RENTAL_MS;
  }
  dispatch(flags,id,site);
  return {ok:true,reason:action==='buy'?'Truck purchased. Collect it in the pickup bay.':'Rental started. Collect it in the pickup bay.'};
 }
 function truckSpots(state,R,now=Date.now()){
  const id=state?.story?.flags?.[TRUCK_FLAGS.pickup];
  if(!findOffer(id)||!R)return [];
  const status=truckStatus(state,id,now);
  const pad=truckLayout(state.story.flags[TRUCK_FLAGS.site]);
  return status.owned||status.rented?[{...pad.pickup,id:'store-'+id+'-'+(state.story.flags[TRUCK_FLAGS.sequence]||0),model:id==='freight'?R.RIG_MODEL:R.MODEL,spec:id==='freight'?R.RIG_SPEC:R.SPEC}]:[];
 }
 function truckLayout(site){
  if(site!=='branch')return TRUCK_STORE;
  const {x,z,y}=W.branchVillage(),dx=x-25-61.5,dz=z+28+18.5;
  const [x0,x1,z0,z1]=TRUCK_STORE.rect;
  return {rect:[x0+dx,x1+dx,z0+dz,z1+dz],door:TRUCK_STORE.door.map(x=>x+dx),y,
   terminal:[TRUCK_STORE.terminal[0]+dx,y+TRUCK_STORE.terminal[1],TRUCK_STORE.terminal[2]+dz],
   pickup:{...TRUCK_STORE.pickup,x:TRUCK_STORE.pickup.x+dx,z:TRUCK_STORE.pickup.z+dz}};
 }
 function truckStoreParts(site){
  const {rect:[x0,x1,z0,z1],door:[d0,d1]}=truckLayout(site),cx=(x0+x1)/2,cz=(z0+z1)/2;
  const wall=(w,h,d,x,z)=>({w,h,d,x,z,y:h/2,kind:'wall'});
  return [wall(x1-x0,4.2,.40,cx,z0+.2),wall(.40,4.2,z1-z0,x0+.2,cz),wall(.40,4.2,z1-z0,x1-.2,cz),
   wall(d0-x0,4.2,.40,(d0+x0)/2,z1-.2),wall(x1-d1,4.2,.40,(x1+d1)/2,z1-.2),
   {...wall(d1-d0,1.25,.4,(d0+d1)/2,z1-.2),y:3.575,kind:'lintel'},
   {...wall(5,1.12,1.1,cx,cz-1.95),kind:'counter'}];
 }
 const truckStore={layout:TRUCK_STORE,at:truckLayout,offers:TRUCK_OFFERS,rentalMs:RENTAL_MS,status:truckStatus,order:truckOrder,spots:truckSpots,
  solids:(site='ward')=>truckStoreParts(site).filter(p=>p.kind!=='lintel').map((p,i)=>({id:'vesper-truck-store-'+site+'-'+i,position:[p.x,p.y,p.z],size:[p.w,p.h,p.d]})),
  interaction:(site='ward')=>({id:site==='ward'?'vesper-truck-store':'vesper-branch-truck-store',label:'TRUCK STORE · BUY OR RENT',position:truckLayout(site).terminal.slice(),action:'vesper-truck-store',site,range:2.3})
 };
 const REPLACED=new Set(['fuel-drum','fuel-cap']);
 // Loose dressing that may be cleared off the road surface (non-solid scatter; opening-scene.js places it at random).
 const SCATTER=new Set(['apron-stone','dry-scrub','desert-scrub','village-rock','outcrop']);

 /* ---------------- the road (pure) ----------------
    The route, its height, the carved terrain and the walking corridor live in vesper-world.js (VoidVesperWorld); this is the road API the vehicle, the tests
    and the presentation below use. The yard stretch (to the old walkable x bound, X_LIMIT) is flat at SURFACE_Y exactly as before. Beyond it the road climbs
    through the pass and on: it is walkable and drivable along its whole length (the corridor), its surface at W.roadY(s). */
 const W=typeof module!=='undefined'?require('./vesper-world.js'):root.VoidVesperWorld;
 const {WIDTH,SURFACE_Y,SHOULDER,X_LIMIT,CONTROL}=W;
 // Clear, flat parking apron beside the road, north of it, east of the Kestrel pad: kept free of props (a parked vehicle goes here).
 const PARKING={center:[38,17.5],size:[8,5],yaw:Math.PI/2};
 const centreline=W.centreline,total=W.total,halfWidthAt=W.halfWidthAt;
 // usableLength(): the walkable / drivable length (now the whole road). yardLength(): the flat stretch inside the yard's rectangle (x <= X_LIMIT), as before.
 const yardLength=xLimit=>W.usableYard(xLimit);
 const usableLength=()=>total();
 const nearest=(x,z)=>W.nearest(x,z,true);
 function onRoad(x,z){const n=nearest(x,z);return !!n&&n.distance<=halfWidthAt(n.s);}
 function onParking(x,z){const [cx,cz]=PARKING.center,[w,d]=PARKING.size;return Math.abs(x-cx)<=w/2&&z>=cz-d/2-2.2&&z<=cz+d/2;}
 const roadY=s=>W.roadY(s);
 // The ground a wheel or a foot stands on at (x, z): the road or parking surface where they are, flat 0 on the yard's sand, the carved terrain beyond.
 function groundAt(x,z){if(Math.hypot(x,z)<=W.YARD_R-WIDTH)return onRoad(x,z)||onParking(x,z)?SURFACE_Y:0;const f=sitesApi()?.floorAt(x,z);if(f!=null)return f;return W.groundAt(x,z);}   // a mine tunnel's floor (vesper-sites.js floors, the player's level) before the land
 const sitesApi=()=>root.VoidVesperSites||(typeof module!=='undefined'?require('./vesper-sites.js'):null);
 const road={WIDTH,SURFACE_Y,SHOULDER,X_LIMIT,CONTROL,PARKING,centreline,total,usableLength,yardLength,nearest,onRoad,onParking,roadY,groundAt,halfWidthAt,walkable:W.walkable};

 /* ---------------- browser presentation ---------------- */
 // The truck's drivable area: the yard's rectangle (opening-data.js bounds, the vehicle's own default before) or the road corridor.
 const YARD_BOUNDS=[232,80];
 const vehicleBounds=(x,z,r)=>(Math.abs(x)<=YARD_BOUNDS[0]-r&&Math.abs(z)<=YARD_BOUNDS[1]-r)||W.walkable(x,z,r)||!!sitesApi()?.walkable(x,z,r,true);
 /* Walking on the land: the walker's eye rides on the ground under him (the yard is flat 0 as before; the road climbs through the pass). Wraps VoidExplorer.step
    for the walker in Vesper only, the way ncz-underground-integration.js puts the tunnels' floor under the walk. */
 if(typeof document!=='undefined'&&root.VoidExplorer&&!root.VoidExplorer.step.vesperGround){const E=root.VoidExplorer,step0=E.step;
  E.step=function(p,input,dt,loc){const live=typeof walker!=='undefined'&&p===walker,mine=live&&loc?.id==='vesper';
   if(mine&&sitesApi()?.ride&&sitesApi().rideStep?.(p,dt))return;   // riding the mine's cage: the walker stands in it (vesper-sites.js)
   const r=step0.apply(this,arguments);try{if(mine)p.y+=groundAt(p.x,p.z);else if(live&&loc?.id==='vesper-bunker-stairs')p.y+=stairHeight(p.z);}catch{}return r;};E.step.vesperGround=true;}
 // Local village geometry. The square and the approach are level with the end of the branch.
 const BRANCH_BUILDINGS=[
  [-42,-18,53,67,7.4],[-44,-20,76,89,9.1],[17,42,53,67,7.8],[20,45,76,89,10.3]
 ];
 const branchShells=()=>{
  const v=W.branchVillage(),parts=[];
  const box=(x,z,w,d,h,kind='structure',y=h/2)=>parts.push({x:v.x+x,z:v.z+z,w,d,h,y,kind});
  for(const [x0,x1,z0,z1,h] of BRANCH_BUILDINGS)box((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,h,'building');
  // Reserved shop: open toward the forecourt, no vendor or stock assigned.
  box(26,24,18,.42,5.1,'store');box(17.2,31,.42,14,5.1,'store');box(34.8,31,.42,14,5.1,'store');
  box(26,31,18.3,14.4,.36,'roof',5.25);
  // Concrete bunker entrance, with an open south mouth and a bulkhead at the back.
  box(-4.15,73,.70,10,3.4,'bunker');box(4.15,73,.70,10,3.4,'bunker');box(0,77.8,8.3,.40,3.4,'bunker');
  box(0,73.3,9.0,10.6,.50,'roof',3.64);
  return parts;
 };
 const branchSolids=()=>[...truckStore.solids('branch'),...branchShells().filter(p=>p.kind!=='roof').map((p,i)=>({
  id:'vesper-branch-building-'+i,position:[p.x,p.y,p.z],size:[p.w,p.h,p.d]
 }))];
 const bunkerMouth=()=>{const {x,z,y}=W.branchVillage();return [x,y+1.7,z+70.5];};
 const branchInteractions=()=>[truckStore.interaction('branch'),{id:'vesper-bunker-stairs',label:'DESCEND · BUNKER STAIRS',position:bunkerMouth(),action:'vesper-bunker-stairs',range:2.4}];
 const village={solids:branchSolids,interactions:branchInteractions,entrance:bunkerMouth};

 function buildVillage(B,scene,parent,owned){
  const v=W.branchVillage(),nodes=[],groups=new Map(),C=B.Color3.FromHexString;
  const m=(name,color,e)=>{const mat=new B.StandardMaterial('vesper-branch-'+name,scene);mat.diffuseColor=C(color);mat.specularPower=74;if(e)mat.emissiveColor=C(e);owned.push(mat);return mat;};
  const shell=m('shell','#687783','#121d29'),metal=m('rib','#333d48','#0d1720'),floor=m('square','#40494e','#11161b'),
   glass=m('glazing','#203c53','#102e46'),cyan=m('cyan','#112c42','#30a2e1'),
   amber=m('amber','#54402c','#ffc070'),concrete=m('bunker','#606267','#191b23');
  cyan.emissiveColor=C('#57ccff').scale(1.7);
  const box=(w,h,d,x,y,z,mat)=>{
   const b=B.MeshBuilder.CreateBox('vesper-branch-piece',{width:w,height:h,depth:d},scene);
   b.position.set(v.x+x,v.y+y,v.z+z);let list=groups.get(mat);if(!list)groups.set(mat,list=[]);list.push(b);
  };
  box(96,.13,89,0,-.06,43,floor);box(9,.050,19,0,.016,4,floor);
  for(const p of branchShells()){
   box(p.w,p.h,p.d,p.x-v.x,p.y,p.z-v.z,p.kind==='bunker'?concrete:p.kind==='roof'?metal:shell);
   if(p.kind!=='building')continue;
   const x=p.x-v.x,z=p.z-v.z;
   box(p.w+.52,.25,p.d+.45,x,p.h+.10,z,metal);
   box(p.w-.8,.11,.14,x,p.h-.26,z-p.d/2-.066,cyan);
   for(let level=1.85;level<p.h-1;level+=2.42){
    box(p.w-.66,.19,.17,x,level-.82,z-p.d/2-.10,metal);
    for(let wx=x-p.w/2+1.2;wx<x+p.w/2-1;wx+=2.13)
     box(1.64,1.1,.07,wx,level,z-p.d/2-.05,glass);
   }
   for(const side of [-1,1])box(.25,p.h-.36,.26,x+side*(p.w/2-.16),p.h/2,z-p.d/2-.12,metal);
   const face=x-Math.sign(x)*(p.w/2+.06);
   box(.17,.18,p.d,face,p.h-.3,z,cyan);
   for(let level=1.85;level<p.h-1;level+=2.42){
    box(.15,.18,p.d,face,level-.76,z,metal);
    for(let f=z-p.d/2+.92;f<z+p.d/2-.8;f+=1.95)box(.17,1.08,1.41,face,level,f,glass);
   }
  }
  for(const side of [-1,1]){
   for(const z of [13,25,49,61,84]){
    box(.17,4.5,.17,side*7,2.25,z,metal);box(1.2,.13,.18,side*6.55,4.45,z,metal);
    box(.60,.066,.15,side*6.32,4.36,z,cyan);
   }
   for(const z of [19,33,54,63])box(.075,.03,6,side*4.65,.025,z,cyan);
   for(const z of [24,40,56,66])box(.6,.023,.08,side*5,.024,z,metal);
  }
  box(7.5,.25,.5,0,2.95,68.08,metal);
  box(5.4,.055,.12,0,2.78,67.9,amber);
  box(13.4,.055,.13,26,4.8,38.08,cyan);
  const jx=1874.2-v.x,jz=672.9-v.z,jy=W.branchLine()[0].y-v.y;
  for(const dx of [-1.55,1.55])box(.13,2.38,.14,jx+dx,jy+1.18,jz,metal);
  for(const [mat,list] of groups){
   const mesh=B.Mesh.MergeMeshes(list,true,true);
   if(mesh){mesh.material=mat;mesh.parent=parent;mesh.isPickable=false;nodes.push(mesh);}
  }
  const signs=[
   {label:'RESIDENTIAL BUNKER',x:v.x,z:v.z+67.65,y:v.y+3.18,ry:0,w:6.75},
   {label:'VILLAGE  ·  2 KM',x:1874.2,z:672.9,y:W.branchLine()[0].y+2.76,ry:0,w:4.1}
  ];
  for(const d of signs){
   const t=new B.DynamicTexture('vesper-branch-wayfinding',{width:640,height:128},scene,true),g=t.getContext();
   g.fillStyle='#132232';g.fillRect(0,0,640,128);g.fillStyle='#81d5f4';g.font='bold 57px sans-serif';
   g.textAlign='center';g.textBaseline='middle';g.fillText(d.label,320,64,592);t.update();
   const mat=m('wayfinding','#111821');mat.disableLighting=true;mat.emissiveTexture=t;mat.backFaceCulling=false;owned.push(t);
   const sign=B.MeshBuilder.CreatePlane('vesper-branch-wayfinding',{width:d.w,height:d.w/5},scene);
   sign.position.set(d.x,d.y,d.z);sign.rotation.y=d.ry;sign.parent=parent;sign.material=mat;sign.isPickable=false;nodes.push(sign);
  }
  return nodes;
 }

 const stairHeight=z=>-Math.min(18,Math.max(0,z+6))/3;
 const bunkerDoors=[-1,1].flatMap((side,wing)=>[6,11,16].map((x,i)=>{
  const number=(wing+2)*100+i+1;
  return {id:'apt-vesper-bunker-'+number,number,name:'No. '+number+' · Vesper bunker',style:'normal',
   quarter:'vesper-bunker',scene:'vesper-bunker',street:wing?'East hall':'West hall',side:'north',
   x:side*x,z:13,ry:0,n:[0,1],front:[side*x,11.7]};
 }));
 const BUNKER_ROOMS=[[-3.5,3.5,-11.5,-2.5],[-1.9,1.9,-2.5,5],[-20,20,5,13.45],[-1.9,1.9,13.45,20]];
 function bunkerPlan(stairs){
  const parts=[];
  const box=(x,y,z,w,h,d,kind,solid=false)=>parts.push({position:[x,y,z],size:[w,h,d],kind,solid});
  const wall=(x,z,w,d,height=3.35,bottom=0)=>box(x,bottom+height/2,z,w,height,d,'wall',true);
  const slab=(x,z,w,d,y=0)=>{box(x,y-.16,z,w,.32,d,'floor');box(x,y+3.45,z,w,.2,d,'metal');};
  if(stairs){
   slab(0,-8,5.2,4);slab(0,15.5,5.2,7,-6);
   for(let i=0;i<30;i++){
    const z=-6+i*.6,y=stairHeight(z+.3);
    slab(0,z+.3,5.2,.6,y);
    box(0,y+.012,z+.57,5.1,.022,.052,'metal');
    if(i%5===0)box(0,y+3.29,z+.3,2.1,.12,.12,'cyan');
    if(i%3===0)for(const side of [-1,1])box(side*2.18,y+.12,z+.3,.21,.058,.34,'amber');
   }
   for(const side of [-1,1]){
    wall(side*2.7,-8,.22,4);
    for(let i=0;i<6;i++){
     const z=-4.5+3*i,y=stairHeight(z);
     wall(side*2.7,z,.26,3,4,y-.48);
     box(side*2.34,y+1.18,z,.16,.12,2.92,'metal');
    }
    wall(side*2.7,15.5,.23,7,3.35,-6);
   }
   wall(0,-10,5.6,.32);wall(0,18.85,5.6,.3,3.35,-6);
   box(0,-3.4,18.65,3.4,.11,.15,'cyan');
  }else{
   for(const [x0,x1,z0,z1] of BUNKER_ROOMS)slab((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0);
   wall(0,-11.5,7.25,.35);
   for(const side of [-1,1]){
    wall(side*3.5,-7,.32,9);wall(side*2.67,-2.5,1.82,.35);
    wall(side*1.9,1.15,.28,7.6);
    wall(side*10.9,5.05,18.2,.32);
    wall(side*20,9,.32,8.4);
    wall(side*1.9,16.5,.28,7);
    wall(side*10.95,13.31,18.1,.28);
    box(side*1.11,1.45,-2.68,.32,2.9,.44,'metal');
    box(side*1.10,1.74,-2.92,.09,.66,.06,'cyan');
    box(side*2.4,.014,-7,.09,.025,7.7,'amber');
    for(const x of [3.3,8.5,13.5,18.5]){
     box(side*x,3.16,9.1,2.8,.13,.38,'metal');
     box(side*x,3.079,9.1,2.38,.028,.12,'cyan');
    }
   }
   wall(0,19.95,4,.35);
   box(0,3.03,-2.65,2.55,.36,.5,'metal');
   box(0,2.81,-2.93,1.45,.055,.06,'amber');
   for(const z of [-10,-8,-6,-4])for(const side of [-1,1])box(side*3.27,2.72,z,.08,.085,1.68,'metal');
  }
  return parts;
 }
 function bunkerLayout(id){
  const stairs=id==='vesper-bunker-stairs';
  const prompt=(action,label,position)=>({id:action,action,label,position,range:1.9});
  const interactions=stairs?[
   prompt('vesper-bunker-surface','RETURN · VILLAGE',[0,1.68,-8.7]),
   prompt('vesper-bunker-security','ENTER · SECURITY VESTIBULE',[0,-4.32,17.1])
  ]:[
   prompt('vesper-bunker-back','RETURN · BUNKER STAIRS',[0,1.68,-10.25]),
   ...(root.VoidApartments?.streetPrompts?.('vesper-bunker')||[])
  ];
  const walkable=(x,z,r)=>[[x-r,z],[x+r,z],[x,z-r],[x,z+r]].every(([a,b])=>BUNKER_ROOMS.some(([x0,x1,z0,z1])=>a>=x0&&a<=x1&&b>=z0&&b<=z1));
  return {id,vesperBunker:true,stairs,name:stairs?'VESPER BUNKER STAIRS':'VESPER BUNKER / SECURITY VESTIBULE',
   kind:'bunker',bounds:stairs?[2.8,19]:[0,0],...(stairs?{}:{walkable}),spawn:stairs?[0,1.68,-6.8]:[0,1.68,-8.6],
   yaw:0,interactions,solids:bunkerPlan(stairs).filter(p=>p.solid).map((p,i)=>({...p,id:id+'-wall-'+i}))};
 }
 function buildBunker({scene,parent,quality,def}){
  const B=root.BABYLON,C=B.Color3.FromHexString;
  const palette={wall:['#555b61','#101820'],floor:['#3c444a','#101921'],metal:['#283037','#111b23'],
   cyan:['#265362','#53afc2'],amber:['#745336','#eaa456']};
  const materials={},groups={},owned=[];
  for(const [kind,[color,emissive]] of Object.entries(palette)){
   const m=new B.StandardMaterial('vesper-bunker-'+kind,scene);
   m.diffuseColor=C(color);m.emissiveColor=C(emissive).scale(kind==='cyan'||kind==='amber'?2:1);m.specularPower=60;
   materials[kind]=m;groups[kind]=[];owned.push(m);
  }
  for(const {position,size:[width,height,depth],kind} of bunkerPlan(def.stairs)){
   const mesh=B.MeshBuilder.CreateBox('vesper-bunker-piece',{width,height,depth},scene);
   mesh.position.set(...position);groups[kind].push(mesh);
  }
  for(const [kind,meshes] of Object.entries(groups)){
   if(!meshes.length)continue;
   const mesh=B.Mesh.MergeMeshes(meshes,true,true);
   if(mesh){mesh.material=materials[kind];mesh.parent=parent;mesh.isPickable=false;}
  }
  const light=new B.HemisphericLight('vesper-bunker-fill',new B.Vector3(.3,1,-.2),scene);
  light.diffuse=C('#a8bdcf');light.groundColor=C('#343b44');light.intensity=.42;light.parent=parent;
  for(const [x,y,z] of (def.stairs?[[0,2.85,-6],[0,-.15,2.5],[0,-3.1,14]]:[[0,2.95,-7],[0,2.95,1],[-12,2.95,8.8],[12,2.95,8.8]])){
   const lamp=new B.PointLight('vesper-bunker-practical',new B.Vector3(x,y,z),scene);
   lamp.diffuse=C('#a5d7ef');lamp.intensity=7;lamp.range=8;lamp.parent=parent;
  }
  const aptDoors=def.stairs?null:root.VoidApartments?.streetDoorsBuild?.({scene,parent,quality,quarter:'vesper-bunker'});
  let last;
  return {aptDoors,tick(time){if(last!=null)aptDoors?.tick(Math.min(.1,Math.max(0,time-last)));last=time;},
   dispose(){aptDoors?.dispose();for(const m of owned)m.dispose();}};
 }
 function goBunker(id,opts={}){
  if(id!=='vesper')VoidExplorationData.locations[id]=bunkerLayout(id);
  if(id==='vesper-bunker')return enterWalking(id,opts);
  const go=()=>enterWalking(id,{...opts,silent:true});
  return root.VoidDoorViews?.pass?root.VoidDoorViews.pass(go):go();
 }
 const api={road,WORKSHOP,KIT,REPLACED,vehicleBounds,truckStore,village,bunkerDoors,bunkerLayout,buildBunker};
 api.models=quality=>({...(quality!=='low'?{[WORKSHOP.id]:{src:WORKSHOP.src,scale:1}}:{}),[KIT.id]:{src:KIT.src,scale:1}});
 // Before the merge: drop scatter off the road and parking, and the meshes the workshop model replaces (only if it loaded).
 api.prune=({staticMeshes,quality})=>{
  const has=quality!=='low'&&!!root.VoidAssets?.container?.(WORKSHOP.id),drop=new Set();
  for(const m of staticMeshes){if(SCATTER.has(m.name)){const p=m.position,n=nearest(p.x,p.z),r=(m.getBoundingInfo?.().boundingSphere.radiusWorld||1);if(n.distance<=halfWidthAt(n.s)+SHOULDER+r||onParking(p.x,p.z))drop.add(m);}else if(has&&REPLACED.has(m.name))drop.add(m);}
  for(let i=staticMeshes.length-1;i>=0;i--)if(drop.has(staticMeshes[i]))staticMeshes.splice(i,1);
  for(const m of drop)m.dispose();return drop.size;
 };
 api.dress=({scene,parent,quality,shadow})=>{
  const B=root.BABYLON;if(!B||!parent)return null;const owned=[],nodes=[];
  let model=null;if(quality!=='low'){model=root.VoidAssets?.instance?.(WORKSHOP.id,parent)||null;if(model){model.name='vesper-workshop-model';const back=new B.PointLight('vesper-backwall-lamp',new B.Vector3(.5,3.95,-20.4),scene);back.diffuse=B.Color3.FromHexString('#ffc884');back.intensity=30;back.range=11;back.parent=parent;owned.push(back);for(const m of model.getChildMeshes(false)){m.isPickable=false;m.checkCollisions=false;m.receiveShadows=true;if(shadow&&m.getTotalVertices()>0)shadow.addShadowCaster(m,false);}}else console.warn('[VOID Vesper] workshop model unavailable; the plain exterior stays');}
  try{nodes.push(...buildRoad({B,scene,parent,quality,owned}));}catch(e){console.warn('[VOID Vesper] road skipped',e.message);}
  nodes.push(...buildTruckStore(B,scene,parent,owned),...buildTruckStore(B,scene,parent,owned,'branch'),...buildVillage(B,scene,parent,owned));
  // The utility vehicle (vehicle.js, VoidVehicle.configure) follows the road and terrain height, and may drive the yard's rectangle (as before) and the road corridor
  // all the way out (vesper-world.js walkable: its body circles must fit in it). Its parking spot stays its own (owner decision).
  try{root.VoidVehicle?.configure?.('vesper',{groundHeight:road.groundAt,inBounds:vehicleBounds,extraSpots:()=>truckSpots(typeof state==='undefined'?null:state,root.VoidVehicleRules)});}catch(e){console.warn('[VOID Vesper] vehicle ground not set',e.message);}
  return {model,dispose(){for(const n of nodes)n.dispose(false,false);for(const o of owned)o.dispose();}};
 };
 function buildTruckStore(B,scene,parent,owned,site='ward'){
  const nodes=[],C=B.Color3.FromHexString,loc=truckLayout(site),[x0,x1,z0,z1]=loc.rect,dx=(x0+x1)/2-61.5,dz=(z0+z1)/2+18.5,y0=loc.y||0;
  const paint=(name,color,em)=>{const m=new B.StandardMaterial('truck-store-'+name,scene);m.diffuseColor=C(color);if(em)m.emissiveColor=C(em);m.specularPower=55;owned.push(m);return m;};
  const skin=paint('cladding','#594b3f','#1d1511'),steel=paint('steel','#303a42','#0e1016'),stone=paint('apron','#423a32','#0c0a08'),
   amber=paint('amber','#191118','#ff9b51'),blue=paint('terminal','#111b27','#3699df'),glass=paint('glass','#263b4a','#0c1925'),line=paint('mark','#ac8450','#493018');
  const box=(w,h,d,x,y,z,m)=>{
   const b=B.MeshBuilder.CreateBox('truck-store',{width:w,height:h,depth:d},scene);b.position.set(x+dx,y+y0,z+dz);b.parent=parent;b.material=m;b.isPickable=false;nodes.push(b);return b;
  };
  for(const p of truckStoreParts('ward'))box(p.w,p.h,p.d,p.x,p.y,p.z,p.kind==='counter'?steel:skin);
  box(15.5,.24,13.6,61.5,4.28,-18.5,steel);
  box(15.1,.06,13.15,61.5,-.008,-18.5,stone);
  box(15.5,.07,12,61.5,-.01,-4.9,stone);
  box(5.4,.14,2.4,61.5,3.38,-11.14,steel);
  box(3.15,.05,.12,61.5,3.26,-10.44,amber);
  box(3.8,.035,.12,61.5,3.88,-19.28,amber);
  box(.96,.48,.07,61.5,1.51,-19.89,blue);
  for(const x of [54.4,55.5,57,58.5,64.5,66,67.5,68.6])box(.12,3.91,.10,x,2.0,-11.96,steel);
  for(const x of [56.7,66.35]){
   box(2.62,1.22,.10,x,2.06,-11.97,steel);
   box(2.38,1.00,.04,x,2.06,-11.9,glass);
   box(.08,1.03,.066,x,2.06,-11.87,steel);
  }
  for(const x of [58.15,64.85])box(.085,.013,10.5,x,.04,-3,line);
  box(6.7,.013,.09,61.5,.04,-8.1,line);
  const t=new B.DynamicTexture('vesper-truck-store-sign',{width:640,height:128},scene,true),g=t.getContext();
  g.fillStyle='#121923';g.fillRect(0,0,640,128);g.fillStyle='#ffc382';g.fillRect(12,10,616,4);
  g.textAlign='center';g.font='bold 62px sans-serif';g.fillText('TRUCK STORE',320,74);
  g.font='bold 24px monospace';g.fillText(site==='branch'?'SALES  /  RENTALS  /  RETURNS':'SALES  /  RENTALS',320,108);t.update();
  const m=paint('sign','#10141a');m.emissiveTexture=t;m.disableLighting=true;m.backFaceCulling=false;owned.push(t);
  const sign=B.MeshBuilder.CreatePlane('vesper-truck-store-sign',{width:6.7,height:1.34},scene);
  sign.position.set(61.5+dx,4.66+y0,-11.56+dz);sign.rotation.y=Math.PI;sign.parent=parent;sign.material=m;sign.isPickable=false;nodes.push(sign);
  return nodes;
 }
 let truckPanel=null;
 function openTruckStore(site){
  if(truckPanel?.open||typeof state==='undefined'||walkingLocation?.id!=='vesper')return;
  const campaign=state,location=walkingLocation,dialog=document.createElement('dialog');truckPanel=dialog;
  dialog.setAttribute('aria-label','Vesper Truck Store');
  dialog.style.cssText='background:#131b25;color:#f2dcc4;border:1px solid #a77a51;width:min(560px,90vw);max-height:75vh;overflow:auto;padding:20px';
  document.body.append(dialog);dialog.showModal();
  const close=()=>{dialog.close();dialog.remove();if(truckPanel===dialog)truckPanel=null;};
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el;};
  const button=(text,action,disabled=false)=>{
   const b=node('button',text);b.type='button';b.onclick=action;b.disabled=disabled;b.style.margin='4px';return b;
  };
  function draw(message=''){
   dialog.replaceChildren(node('h2','Vesper Truck Store'),node('p',campaign.credits+' CR · Collect your truck at the marked bay outside. Rentals run for '+RENTAL_HOURS+' real hours.'));
   for(const offer of TRUCK_OFFERS){
    const status=truckStatus(campaign,offer.id),group=node('fieldset','');
    group.append(node('legend',offer.name),node('p',offer.description));
    if(status.owned)group.append(node('p','Owned'+(status.selected?' · Selected':'')));
    if(status.rented)group.append(node('p','Rental · '+Math.ceil((status.expires-Date.now())/60000)+' min remaining'));
    const act=(label,verb,disabled)=>button(label,()=>order(offer.id,verb),disabled);
    if(status.owned||status.rented){
     group.append(act('Send to pickup bay','dispatch'));
     if(status.rented)group.append(act('Return rental','return'));
    }else{
     group.append(act('Buy · '+offer.buy+' CR','buy',campaign.credits<offer.buy),
      act('Rent for '+RENTAL_HOURS+' hours · '+offer.rent+' CR','rent',campaign.credits<offer.rent||!!status.lease));
    }
    dialog.append(group);
   }
   const note=node('p',message);note.setAttribute('role','status');
   dialog.append(note,button('Close',close));
  }
  function order(id,verb){
   if(state!==campaign||walkingLocation!==location){close();return;}
   const credits=campaign.credits,flags={...campaign.story.flags},result=truckOrder(campaign,id,verb,Date.now(),site);
   if(result.ok&&save()===false){
    campaign.credits=credits;campaign.story.flags=flags;draw('Could not save the order. No credits were spent.');return;
   }
   draw(result.reason);
  }
  draw();
 }
 if(typeof document!=='undefined'){
  const register=setInterval(()=>{
   if(typeof VoidInteractions==='undefined'||!VoidInteractions.register)return;
   clearInterval(register);VoidInteractions.register('vesper-truck-store',({item})=>openTruckStore(item.site));
   VoidInteractions.register('vesper-bunker-stairs',()=>goBunker('vesper-bunker-stairs'));
   VoidInteractions.register('vesper-bunker-security',()=>goBunker('vesper-bunker'));
   VoidInteractions.register('vesper-bunker-back',()=>goBunker('vesper-bunker-stairs',{spawn:[0,stairHeight(14)+1.68,14],yaw:Math.PI}));
   VoidInteractions.register('vesper-bunker-surface',()=>{const [x,y,z]=bunkerMouth();return goBunker('vesper',{spawn:[x,y,z-2.8],yaw:Math.PI});});
  },300);
 }
 function roadTexture(B,scene,quality){
  const W=256,H=1024,t=new B.DynamicTexture('vesper-road-albedo',{width:W,height:H},scene,true),g=t.getContext();let seed=4021;const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  // u across the carriageway (0 = left edge, 1 = right edge), v along it (one tile = 14 m). Compacted regolith: grey-brown fines, embedded gravel, two polished ruts.
  g.fillStyle='#7f6a55';g.fillRect(0,0,W,H);
  for(let i=0;i<46;i++){const x=rand()*W,y=rand()*H,r=20+rand()*90,f=g.createRadialGradient(x,y,0,x,y,r),c=rand()>.5?'60,48,38':'150,128,104';f.addColorStop(0,'rgba('+c+',.22)');f.addColorStop(1,'rgba('+c+',0)');g.fillStyle=f;g.fillRect(x-r,y-r,r*2,r*2);}
  for(const u of [.27,.73]){const x=u*W;for(let y=0;y<H;y+=2){const w=18+6*Math.sin(y*.013+u*9);const gr=g.createLinearGradient(x-w,0,x+w,0);gr.addColorStop(0,'rgba(52,42,34,0)');gr.addColorStop(.5,'rgba(52,42,34,.34)');gr.addColorStop(1,'rgba(52,42,34,0)');g.fillStyle=gr;g.fillRect(x-w,y,w*2,2);}
   for(let y=0;y<H;y+=7){g.fillStyle='rgba(30,25,21,'+(.12+rand()*.1)+')';g.fillRect(x-9+rand()*2,y,18,2);}}
  for(let i=0;i<(quality==='low'?5000:14000);i++){const x=rand()*W,y=rand()*H,inRut=Math.min(Math.abs(x/W-.27),Math.abs(x/W-.73))<.07,s=inRut?1:1+rand()*2.5;g.fillStyle=rand()>.55?'rgba(200,180,150,'+(.15+rand()*.3)+')':'rgba(35,28,22,'+(.15+rand()*.3)+')';g.fillRect(x,y,s,s);}
  for(let i=0;i<26;i++){const x=rand()*W,y=rand()*H;g.strokeStyle='rgba(40,32,26,.25)';g.lineWidth=1;g.beginPath();g.moveTo(x,y);for(let k=0;k<5;k++)g.lineTo(x+rand()*30-15,y+k*14+rand()*8);g.stroke();}
  t.update();t.wrapU=B.Texture.CLAMP_ADDRESSMODE;t.wrapV=B.Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=quality==='low'?4:8;return t;
 }
 function shoulderTexture(B,scene){const t=new B.DynamicTexture('vesper-road-shoulder',{width:64,height:256},scene,true),g=t.getContext();let seed=77;const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  // u 0 = outer edge (fades into the sand), u 1 = road edge (loose gravel berm).
  const gr=g.createLinearGradient(0,0,64,0);gr.addColorStop(0,'rgba(140,112,84,0)');gr.addColorStop(.55,'rgba(128,104,80,.55)');gr.addColorStop(1,'rgba(112,92,72,.9)');g.fillStyle=gr;g.fillRect(0,0,64,256);
  for(let i=0;i<900;i++){const x=Math.pow(rand(),.6)*64,y=rand()*256;g.fillStyle='rgba('+(rand()>.5?'190,170,140':'40,32,26')+','+(x/64*.6)+')';g.fillRect(x,y,1+rand()*2,1+rand()*2);}
  t.update();t.hasAlpha=true;t.wrapU=B.Texture.CLAMP_ADDRESSMODE;t.wrapV=B.Texture.WRAP_ADDRESSMODE;return t;}
 function buildRoad({B,scene,parent,quality,owned}){
  const low=quality==='low',L=centreline(),end=total(),nodes=[],step=low?2:1,TAPER=60;
  const sampled=line=>line.filter((p,i)=>i%step===0||i===line.length-1);
  const mat=new B.PBRMaterial('vesper-road',scene);mat.albedoTexture=roadTexture(B,scene,quality);mat.roughness=.96;mat.metallic=0;mat.environmentIntensity=.5;mat.zOffset=-2;mat.backFaceCulling=false;owned.push(mat,mat.albedoTexture);
  const smat=new B.PBRMaterial('vesper-road-shoulder',scene);smat.albedoTexture=shoulderTexture(B,scene);smat.useAlphaFromAlbedoTexture=true;smat.transparencyMode=B.PBRMaterial.PBRMATERIAL_ALPHABLEND;smat.roughness=1;smat.metallic=0;smat.environmentIntensity=.5;smat.zOffset=-1;smat.backFaceCulling=false;owned.push(smat,smat.albedoTexture);
  const ground=(x,z)=>Math.hypot(x,z)<=W.YARD_R?.008:W.height(x,z)+.05;
  const mesh=(name,positions,uvs,indices,m)=>{const me=new B.Mesh(name,scene),vd=new B.VertexData(),normals=[];B.VertexData.ComputeNormals(positions,indices,normals);for(let i=1;i<normals.length;i+=3)if(normals[i]<0){normals[i-1]*=-1;normals[i]*=-1;normals[i+1]*=-1;}Object.assign(vd,{positions,uvs,indices,normals});vd.applyToMesh(me);me.parent=parent;me.material=m;me.isPickable=false;me.receiveShadows=true;me.alwaysSelectAsActiveMesh=false;nodes.push(me);return me;};
  // carriageway and shoulders in chunks of about 300 m (so the far road is culled with the camera's view), surface at roadY across its width
  const per=Math.round(200/step);
  for(const [line,tag0] of [[L,''],[W.branchLine(),'-branch']]){const pts=sampled(line);
  for(let c0=0;c0<pts.length-1;c0+=per){const part=pts.slice(c0,Math.min(pts.length,c0+per+1)),P=[],U=[],I=[],S1=[],S1u=[],S1i=[];
   part.forEach((p,k)=>{const nx=-p.tz,nz=p.tx,h=halfWidthAt(p.s),y=p.y??roadY(p.s),v=p.s/14;
    P.push(p.x+nx*h,y,p.z+nz*h,p.x-nx*h,y,p.z-nz*h);U.push(0,v,1,v);
    if(k){const a=(k-1)*2;I.push(a,a+2,a+1,a+1,a+2,a+3);}
    // shoulders: from the road edge down (or up) to the ground, fading out
    for(const side of [1,-1]){const ex=p.x+nx*h*side,ez=p.z+nz*h*side,ox=p.x+nx*(h+SHOULDER)*side,oz=p.z+nz*(h+SHOULDER)*side;S1.push(ex,y-.004,ez,ox,Math.max(y-.3,Math.min(y+.05,ground(ox,oz))),oz);S1u.push(1,v*3.5,0,v*3.5);}
    if(k){const b=(k-1)*4;S1i.push(b,b+4,b+1,b+1,b+4,b+5,b+2,b+6,b+3,b+3,b+6,b+7);}});
   const tag=tag0+(c0?'-'+(c0/per|0):'');mesh('vesper-road-surface'+tag,P,U,I,mat);mesh('vesper-road-shoulders'+tag,S1,S1u,S1i,smat) .sideOrientation=B.Mesh.DOUBLESIDE;}}
  // parking apron: a flat gravel pad joined to the road's north edge
  {const [cx,cz]=PARKING.center,[w,d]=PARKING.size,n=nearest(cx,cz-d/2),edge=n.z+halfWidthAt(n.s)*n.tx-.3,x0=cx-w/2,x1=cx+w/2,z0=Math.min(edge,cz-d/2),z1=cz+d/2;
   mesh('vesper-road-parking',[x0,SURFACE_Y-.002,z0,x1,SURFACE_Y-.002,z0,x1,SURFACE_Y-.002,z1,x0,SURFACE_Y-.002,z1],[0,z0/14,1.1,z0/14,1.1,z1/14,0,z1/14],[0,2,1,0,3,2],mat);
   // soft gravel edges on its three open sides (the fourth joins the road)
   const E=[],Eu=[],Ei=[],y=SURFACE_Y-.004,o=SHOULDER,strip=(ax,az,bx,bz,ox,oz)=>{const k=E.length/3;E.push(ax,y,az,bx,y,bz,bx+ox,.008,bz+oz,ax+ox,.008,az+oz);Eu.push(1,0,1,1,0,1,0,0);Ei.push(k,k+1,k+2,k,k+2,k+3);};
   strip(x0,z0,x0,z1,-o,0);strip(x1,z0,x1,z1,o,0);strip(x0,z1,x1,z1,0,o);mesh('vesper-road-parking-edge',E,Eu,Ei,smat).sideOrientation=B.Mesh.DOUBLESIDE;}
  // kit pieces: reflector posts, blank signs, the open gate (thin instances, one draw call per piece part)
  const kit=root.VoidAssets?.instance?.(KIT.id,parent);
  if(kit){const pieces={};for(const n of kit.getDescendants(false))for(const key of ['kit_post','kit_sign','kit_gate','kit_block'])if(n.name.endsWith(key))pieces[key]=n;
   parent.computeWorldMatrix(true);const inv=parent.getWorldMatrix().clone().invert(),parts={};
   for(const [key,node] of Object.entries(pieces)){parts[key]=[node,...node.getChildMeshes(false)].filter(m=>m.getTotalVertices?.()>0).map(src=>{src.computeWorldMatrix(true);const rel=src.getWorldMatrix().multiply(inv),vd=B.VertexData.ExtractFromMesh(src,true,true);vd.transform(rel);
     if(rel.determinant()<0)for(let i=0;i<vd.indices.length;i+=3){const t=vd.indices[i+1];vd.indices[i+1]=vd.indices[i+2];vd.indices[i+2]=t;}
     const m=new B.Mesh('vesper-'+key,scene);vd.applyToMesh(m);m.material=src.material;m.parent=parent;m.isPickable=false;m.receiveShadows=true;m.alwaysSelectAsActiveMesh=true;nodes.push(m);return m;});}
   kit.dispose(false,false);
   const place=(key,x,y,z,yaw)=>{for(const m of parts[key]||[])m.thinInstanceAdd(B.Matrix.Compose(B.Vector3.One(),B.Quaternion.RotationYawPitchRoll(yaw,0,0),new B.Vector3(x,y,z)),false);};
   const at=s=>{let i=L.findIndex(p=>p.s>=s);if(i<0)i=L.length-1;return L[i];};
   // posts: both edges, every 24 m from the gate out to the usable end, then every 48 m into the distance (fewer on Low)
   const gateS=nearest(50,12.4).s,usable=yardLength(),gap=low?48:24;
   for(let s=gateS+12;s<end-TAPER;s+=s<usable?gap:gap*2){const p=at(s),h=halfWidthAt(p.s)+.7,y=roadY(p.s)-.02,yaw=Math.atan2(p.tx,p.tz);if(sitesApi()?.siteAt(p.x,p.z))continue;for(const side of [1,-1]){const x=p.x-p.tz*h*side,z=p.z+p.tx*h*side;place('kit_post',x,Math.max(y,Math.min(y+1.5,ground(x,z)-.05)),z,yaw);}}
   for(const p of W.branchLine().filter((p,i)=>p.s>46&&p.s<1978&&i%(low?16:9)===0)){
    const h=halfWidthAt(p.s)+.75,yaw=Math.atan2(p.tx,p.tz);
    for(const side of [-1,1]){const x=p.x-p.tz*h*side,z=p.z+p.tx*h*side;place('kit_post',x,ground(x,z)-.02,z,yaw);}
   }
   // the gate at x~50: pivot post on the north edge, boom raised (open), hut beside it off the road
   {const p=at(gateS),nx=-p.tz,nz=p.tx,h=halfWidthAt(p.s)+.4;place('kit_gate',p.x+nx*h,0,p.z+nz*h,Math.atan2(-nx,-nz));
    for(const d of [-3.2,3.2])place('kit_block',p.x+nx*(h+.2)+p.tx*d*1.5,0,p.z+nz*(h+.2)+p.tz*d*1.5,Math.atan2(p.tx,p.tz));}
   // blank route signs (no text: sign wording is the owner's call): one leaving the gate, one at the edge of the walkable flats, facing outbound traffic
   for(const s of [gateS+30,usable-20]){const p=at(s),h=halfWidthAt(p.s)+2.2;place('kit_sign',p.x+p.tz*h,roadY(p.s)-.02,p.z-p.tx*h,Math.atan2(-p.tx,-p.tz));}
   for(const list of Object.values(parts))for(const m of list){if(!m.thinInstanceCount)m.setEnabled(false);else m.thinInstanceBufferUpdated('matrix');m.thinInstanceRefreshBoundingInfo?.(false);}
  }
  return nodes;
 }
 if(typeof module!=='undefined')module.exports=api;else root.VoidVesper=api;
})(globalThis);
