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
 const TRUCK_FLAGS={pickup:'vesperTruckPickup',sequence:'vesperTruckPickupSequence',lease:'vesperTruckLease',expiry:'vesperTruckLeaseExpiry'};
 const ownedKey=id=>'vesperTruckOwned-'+id;
 const findOffer=id=>TRUCK_OFFERS.find(o=>o.id===id);
 const dispatch=(flags,id)=>{flags[TRUCK_FLAGS.pickup]=id;flags[TRUCK_FLAGS.sequence]=(Number.isSafeInteger(flags[TRUCK_FLAGS.sequence])?flags[TRUCK_FLAGS.sequence]%1000000:0)+1;};
 function rental(flags,now){
  const offer=findOffer(flags?.[TRUCK_FLAGS.lease]),expires=flags?.[TRUCK_FLAGS.expiry];
  return offer&&Number.isSafeInteger(expires)&&expires>now?{id:offer.id,expires}:null;
 }
 function truckStatus(state,id,now=Date.now()){
  const f=state?.story?.flags||{},lease=rental(f,now);
  return {owned:f[ownedKey(id)]===true,rented:lease?.id===id,lease,selected:f[TRUCK_FLAGS.pickup]===id,
   expires:lease?.id===id?lease.expires:0};
 }
 function truckOrder(state,id,action,now=Date.now()){
  const offer=findOffer(id),flags=state?.story?.flags;
  if(!offer||!flags)return {ok:false,reason:'That truck is unavailable.'};
  const status=truckStatus(state,id,now);
  if(action==='return'){
   if(!status.rented)return {ok:false,reason:'There is no active rental for this truck.'};
   delete flags[TRUCK_FLAGS.lease];delete flags[TRUCK_FLAGS.expiry];
   if(status.selected){delete flags[TRUCK_FLAGS.pickup];}
   return {ok:true,reason:'Rental returned.'};
  }
  if(action==='dispatch'){
   if(!status.owned&&!status.rented)return {ok:false,reason:'Buy or rent this truck first.'};
   dispatch(flags,id);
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
  dispatch(flags,id);
  return {ok:true,reason:action==='buy'?'Truck purchased. Collect it in the pickup bay.':'Rental started. Collect it in the pickup bay.'};
 }
 function truckSpots(state,R,now=Date.now()){
  const id=state?.story?.flags?.[TRUCK_FLAGS.pickup];
  if(!findOffer(id)||!R)return [];
  const status=truckStatus(state,id,now);
  const pad=TRUCK_STORE;
  return status.owned||status.rented?[{...pad.pickup,id:'store-'+id+'-'+(state.story.flags[TRUCK_FLAGS.sequence]||0),model:id==='freight'?R.RIG_MODEL:R.MODEL,spec:id==='freight'?R.RIG_SPEC:R.SPEC}]:[];
 }
 function truckStoreParts(){
  const {rect:[x0,x1,z0,z1],door:[d0,d1]}=TRUCK_STORE,cx=(x0+x1)/2,cz=(z0+z1)/2;
  const wall=(w,h,d,x,z)=>({w,h,d,x,z,y:h/2,kind:'wall'});
  return [wall(x1-x0,4.2,.40,cx,z0+.2),wall(.40,4.2,z1-z0,x0+.2,cz),wall(.40,4.2,z1-z0,x1-.2,cz),
   wall(d0-x0,4.2,.40,(d0+x0)/2,z1-.2),wall(x1-d1,4.2,.40,(x1+d1)/2,z1-.2),
   {...wall(d1-d0,1.25,.4,(d0+d1)/2,z1-.2),y:3.575,kind:'lintel'},
   {...wall(5,1.12,1.1,cx,cz-1.95),kind:'counter'}];
 }
 const truckStore={layout:TRUCK_STORE,offers:TRUCK_OFFERS,rentalMs:RENTAL_MS,status:truckStatus,order:truckOrder,spots:truckSpots,
  solids:()=>truckStoreParts().filter(p=>p.kind!=='lintel').map((p,i)=>({id:'vesper-truck-store-'+i,position:[p.x,p.y,p.z],size:[p.w,p.h,p.d]})),
  interaction:()=>({id:'vesper-truck-store',label:'TRUCK STORE · BUY OR RENT',position:TRUCK_STORE.terminal.slice(),action:'vesper-truck-store',range:2.3})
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
  E.step=function(p,input,dt,loc){let mine=false;try{mine=!!(loc&&loc.id==='vesper'&&typeof walker!=='undefined'&&p===walker);}catch{}
   if(mine&&sitesApi()?.ride&&sitesApi().rideStep?.(p,dt))return;   // riding the mine's cage: the walker stands in it (vesper-sites.js)
   const r=step0.apply(this,arguments);try{if(mine)p.y+=groundAt(p.x,p.z);}catch{}return r;};E.step.vesperGround=true;}
 const api={road,WORKSHOP,KIT,REPLACED,vehicleBounds,truckStore};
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
  nodes.push(...buildTruckStore(B,scene,parent,owned));
  // The utility vehicle (vehicle.js, VoidVehicle.configure) follows the road and terrain height, and may drive the yard's rectangle (as before) and the road corridor
  // all the way out (vesper-world.js walkable: its body circles must fit in it). Its parking spot stays its own (owner decision).
  try{root.VoidVehicle?.configure?.('vesper',{groundHeight:road.groundAt,inBounds:vehicleBounds,extraSpots:()=>truckSpots(typeof state==='undefined'?null:state,root.VoidVehicleRules)});}catch(e){console.warn('[VOID Vesper] vehicle ground not set',e.message);}
  return {model,dispose(){for(const n of nodes)n.dispose(false,false);for(const o of owned)o.dispose();}};
 };
 function buildTruckStore(B,scene,parent,owned){
  const nodes=[],C=B.Color3.FromHexString;
  const paint=(name,color,em)=>{const m=new B.StandardMaterial('truck-store-'+name,scene);m.diffuseColor=C(color);if(em)m.emissiveColor=C(em);m.specularPower=55;owned.push(m);return m;};
  const skin=paint('cladding','#594b3f','#1d1511'),steel=paint('steel','#303a42','#0e1016'),stone=paint('apron','#423a32','#0c0a08'),
   amber=paint('amber','#191118','#ff9b51'),blue=paint('terminal','#111b27','#3699df'),glass=paint('glass','#263b4a','#0c1925'),line=paint('mark','#ac8450','#493018');
  const box=(w,h,d,x,y,z,m)=>{
   const b=B.MeshBuilder.CreateBox('truck-store',{width:w,height:h,depth:d},scene);b.position.set(x,y,z);b.parent=parent;b.material=m;b.isPickable=false;nodes.push(b);return b;
  };
  for(const p of truckStoreParts())box(p.w,p.h,p.d,p.x,p.y,p.z,p.kind==='counter'?steel:skin);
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
  g.font='bold 24px monospace';g.fillText('SALES  /  RENTALS  /  RETURNS',320,108);t.update();
  const m=paint('sign','#10141a');m.emissiveTexture=t;m.disableLighting=true;m.backFaceCulling=false;owned.push(t);
  const sign=B.MeshBuilder.CreatePlane('vesper-truck-store-sign',{width:6.7,height:1.34},scene);
  sign.position.set(61.5,4.66,-11.56);sign.rotation.y=Math.PI;sign.parent=parent;sign.material=m;sign.isPickable=false;nodes.push(sign);
  return nodes;
 }
 let truckPanel=null;
 function openTruckStore(){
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
   const credits=campaign.credits,flags={...campaign.story.flags},result=truckOrder(campaign,id,verb,Date.now());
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
   clearInterval(register);VoidInteractions.register('vesper-truck-store',openTruckStore);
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
  const pts=L.filter((p,i)=>i%step===0||i===L.length-1);
  const mat=new B.PBRMaterial('vesper-road',scene);mat.albedoTexture=roadTexture(B,scene,quality);mat.roughness=.96;mat.metallic=0;mat.environmentIntensity=.5;mat.zOffset=-2;mat.backFaceCulling=false;owned.push(mat,mat.albedoTexture);
  const smat=new B.PBRMaterial('vesper-road-shoulder',scene);smat.albedoTexture=shoulderTexture(B,scene);smat.useAlphaFromAlbedoTexture=true;smat.transparencyMode=B.PBRMaterial.PBRMATERIAL_ALPHABLEND;smat.roughness=1;smat.metallic=0;smat.environmentIntensity=.5;smat.zOffset=-1;smat.backFaceCulling=false;owned.push(smat,smat.albedoTexture);
  const ground=(x,z)=>Math.hypot(x,z)<=W.YARD_R?.008:W.height(x,z)+.05;
  const mesh=(name,positions,uvs,indices,m)=>{const me=new B.Mesh(name,scene),vd=new B.VertexData(),normals=[];B.VertexData.ComputeNormals(positions,indices,normals);for(let i=1;i<normals.length;i+=3)if(normals[i]<0){normals[i-1]*=-1;normals[i]*=-1;normals[i+1]*=-1;}Object.assign(vd,{positions,uvs,indices,normals});vd.applyToMesh(me);me.parent=parent;me.material=m;me.isPickable=false;me.receiveShadows=true;me.alwaysSelectAsActiveMesh=false;nodes.push(me);return me;};
  // carriageway and shoulders in chunks of about 300 m (so the far road is culled with the camera's view), surface at roadY across its width
  const per=Math.round(200/step);
  for(let c0=0;c0<pts.length-1;c0+=per){const part=pts.slice(c0,Math.min(pts.length,c0+per+1)),P=[],U=[],I=[],S1=[],S1u=[],S1i=[];
   part.forEach((p,k)=>{const nx=-p.tz,nz=p.tx,h=halfWidthAt(p.s),y=roadY(p.s),v=p.s/14;
    P.push(p.x+nx*h,y,p.z+nz*h,p.x-nx*h,y,p.z-nz*h);U.push(0,v,1,v);
    if(k){const a=(k-1)*2;I.push(a,a+2,a+1,a+1,a+2,a+3);}
    // shoulders: from the road edge down (or up) to the ground, fading out
    for(const side of [1,-1]){const ex=p.x+nx*h*side,ez=p.z+nz*h*side,ox=p.x+nx*(h+SHOULDER)*side,oz=p.z+nz*(h+SHOULDER)*side;S1.push(ex,y-.004,ez,ox,Math.max(y-.3,Math.min(y+.05,ground(ox,oz))),oz);S1u.push(1,v*3.5,0,v*3.5);}
    if(k){const b=(k-1)*4;S1i.push(b,b+4,b+1,b+1,b+4,b+5,b+2,b+6,b+3,b+3,b+6,b+7);}});
   const tag=c0?'-'+(c0/per|0):'';mesh('vesper-road-surface'+tag,P,U,I,mat);mesh('vesper-road-shoulders'+tag,S1,S1u,S1i,smat).sideOrientation=B.Mesh.DOUBLESIDE;}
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
