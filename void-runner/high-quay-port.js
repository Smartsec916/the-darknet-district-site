/* High Quay Skyport: the Communion's ship landing on the north edge of High Quay (Faith and Profit, Phase 1; docs/development/FAITH_AND_PROFIT.md).
   A flight destination of its own (universe.js 'high-quay', Stale System). Arriving ships set down here; the customs hall on its south side opens onto
   High Quay's northern avenue (high-quay.js, the SKYPORT CUSTOMS gate). Coordinates are metres in this scene: +z is north, the city lies to the south.
   Built with the coastal scenes' shared art kit (quay-freight-art.js), so it is one batch per finish. */
(function(root){
 'use strict';
 const node=typeof module!=='undefined'&&module.exports;
 const LOCATION='high-quay',ID='planet-'+LOCATION,NAME='High Quay Skyport';
 const BOUNDS=[66,86],SPAWN=[-10,1.68,6];
 // Four pads. H-1 is the visiting pilot's (the player's ship stands here); the others hold Communion craft.
 const BERTHS=[{key:'H-1',x:-27,z:24},{key:'H-2',x:27,z:24},{key:'H-3',x:-27,z:62},{key:'H-4',x:27,z:62}],HOME=0,PAD=[30,30];
 // The customs hall: the only way between the pad deck and the city. Two walk-through scanner lanes and a freight lane for hand cargo.
 const HALL={x0:-16,x1:16,z0:-84,z1:-56,h:7.5},LANES=[-5,5];
 const GATE={x:0,z:-81.5},CITY_SIDE=[0,1.68,170],PORT_SIDE=[0,1.68,-77];
 const TERMINAL={x:-9,z:1},SERVICE={x:11,z:-18},DESK={x:-11.5,z:-45},TOWER={x:48,z:-30};
 const cargo=[[-44,-44,12,3.1,0],[-44,-39.5,12,3.1,0],[-46,-33,6.1,2.6,.5],[40,-47,12,3.1,0],[42,-10,6.1,2.6,1.2],[-50,2,6.1,2.6,-.3]];
 const tanks=[[22,-26],[26,-26],[30,-26]];
 /* Which security robots stand in the customs hall (the same switch shape as high-quay.js ROBOTS; a default, not a rule). */
 const ROBOTS={customs:true};
 const posts=(robots=ROBOTS)=>robots.customs?LANES.flatMap(x=>[[x-2.3,0,-66,Math.PI/2],[x+2.3,0,-74,-Math.PI/2]]):[];
 const wall=(id,x,z,w,d,h=4)=>({id,position:[x,h/2,z],size:[w,h,d]});
 /* The crew working the deck: who, the model already in the game (no new models were made), where, and what they are doing. Ambient only: no lines. */
 const crew=[
  ['deckhand-1','communion-worker',-18,-30,2.4,'work'],['deckhand-2','communion-worker',36,-41,-1.2,'work'],['pad-tech','communion-tech',-15,17,-2.2,'work'],
  ['fuel-tech','communion-tech',20,-23,.4,'work'],['marshal','cyborg-01',2,40,Math.PI,'watch'],['manifest-clerk','communion-worker',-11.5,-47,0,'idle'],
  ['traveller-1','npc-courier',6,-52,Math.PI,'idle'],['traveller-2','npc-cyber-courier',-3,-12,.6,'look']
 ].map(([id,model,x,z,yaw,clip])=>({id,model,x,z,yaw,clip}));
 const MESSAGES={none:'No ship is registered to you.',here:'Your ship is on Pad H-1. Board it when ready.',services:'Hull and systems are checked on arrival. Outfitting is open at this terminal.'};
 function solids(){
  const out=[];
  // customs hall shell: side walls, and the north and south walls with their openings
  out.push(wall('customs-west',HALL.x0,-70,.8,28,HALL.h),wall('customs-east',HALL.x1,-70,.8,28,HALL.h));
  out.push(wall('customs-south-w',-9.5,HALL.z0,13,.8,HALL.h),wall('customs-south-e',9.5,HALL.z0,13,.8,HALL.h));
  out.push(wall('customs-north-w',-11,HALL.z1,10,.8,HALL.h),wall('customs-north-e',11,HALL.z1,10,.8,HALL.h));
  for(const x of LANES)for(const n of [-1,1])out.push(wall('scanner-'+x+'-'+n,x+n*1.55,-70,.7,4.8));
  out.push(wall('scanner-divider',0,-70,2.4,9.5),wall('customs-desk-w',-12.6,-70,2.2,7),wall('customs-desk-e',12.6,-70,2.2,7));
  for(const [i,[x,,z]] of posts().entries())out.push({id:'security-robot-'+i,position:[x,1,z],size:[.8,2,.66]});
  // deck furniture
  for(const [i,[x,z,w,d,ry]] of cargo.entries()){const s=Math.abs(Math.sin(ry)),c=Math.abs(Math.cos(ry));out.push(wall('bonded-cargo-'+i,x,z,w*c+d*s,w*s+d*c));}
  for(const [i,[x,z]] of tanks.entries())out.push(wall('service-tank-'+i,x,z,3.2,3.2,6));
  out.push(wall('service-gantry',SERVICE.x+1.6,SERVICE.z,1.2,3),wall('berth-terminal',TERMINAL.x,TERMINAL.z,.9,.7),wall('cargo-desk',DESK.x-1.6,DESK.z,1.4,4.4));
  out.push(wall('control-tower',TOWER.x,TOWER.z,14,14,30));
  for(const b of BERTHS.slice(1))out.push({id:'parked-craft-'+b.key,position:[b.x,2,b.z],size:[9,4,11]});
  // blast walls behind the pads and the deck edge
  for(const b of BERTHS)out.push(wall('blast-wall-'+b.key,b.x+Math.sign(b.x)*(PAD[0]/2+3),b.z,1,PAD[1]-4,5));
  for(const c of crew)out.push(wall('crew-'+c.id,c.x,c.z,.5,.5));
  return out;
 }
 function interactions(){
  const b=BERTHS[HOME];
  return [
   {id:'board',label:'BOARD YOUR SHIP',position:[b.x+4,1.7,b.z-6],action:'board',range:3.5,when:{notFlags:{shipAccess:'none'}}},
   {id:'skyport-terminal',label:'ACCESS BERTH TERMINAL',position:[TERMINAL.x,1.68,TERMINAL.z+1.1],action:'hq-port-terminal',range:2.6},
   // the same two consoles every station hangar has (prologue-integration.js): buy at the outfitter, fit at maintenance
   {id:'skyport-services',label:'SHIP SERVICES · REPAIR & OUTFITTING',position:[SERVICE.x,1.68,SERVICE.z-.9],action:'services',range:2.4},
   {id:'skyport-maintenance',label:'HANGAR / MAINTENANCE · INSTALL EQUIPMENT',position:[SERVICE.x,1.68,SERVICE.z+.9],action:'maintenance',range:2.4},
   {id:'skyport-cargo',label:'CARGO DESK · HOLD MANIFEST',position:[DESK.x,1.68,DESK.z],action:'hq-port-cargo',range:2.8},
   {id:'skyport-city-gate',label:'PASS CUSTOMS TO HIGH QUAY',action:'quay-freight-door',position:[GATE.x,1.68,GATE.z],range:2.8,to:'high-quay-city',spawn:CITY_SIDE.slice(),yaw:Math.PI}
  ];
 }
 function layout(){return {id:ID,planet:ID,kind:'planet',location:LOCATION,name:NAME,bounds:BOUNDS.slice(),spawn:SPAWN.slice(),yaw:Math.PI,color:'#9fd2ec',ship:'starter',
  interactions:interactions(),signs:[],solids:solids()};}
 /* What the cargo desk reads back: the hold as the save has it (progression.cargo) and any freight the pilot is carrying. Pure, so the tests can read it. */
 function manifest(state,capacity){
  const hold=(state?.progression?.cargo||[]).map(c=>({id:String(c.id),units:c.units|0})),used=hold.reduce((n,c)=>n+c.units,0);
  const job=state?.contract?String(state.contract):null;
  return {hold,used,capacity:Number.isFinite(capacity)?capacity:null,job,empty:!hold.length&&!job};
 }
 function art(h,{B,scene,world,box,sign,lamp,practical,material,steel,concrete,glass,dark,asphalt,amber,materials,ctx}){
  const state=ctx?.state||(typeof globalThis.state!=='undefined'?globalThis.state:null);
  const deck=material('skyport-deck','#4b535b',.78,.05),plate=material('skyport-pad-plate','#606a73',.7,.12),hull=material('skyport-hall-wall','#59636c',.82,.06);
  const cyan=material('skyport-guide-light','#8fd4ee',.4,0,'#8fd4ee'),hazard=material('skyport-hazard','#c98a2b',.7,0,'#6b4410'),pipe=material('skyport-pipe','#6f5a48',.55,.55);
  const windows=material('skyport-lit-glass','#829ea3',.6,0,'#c4dade');
  // ---- deck, edge and the city beyond ----
  box(deck,0,-.3,0,BOUNDS[0]*2+8,.6,BOUNDS[1]*2+8);
  for(const n of [-1,1]){box(steel,n*(BOUNDS[0]+3),.55,0,.5,1.1,BOUNDS[1]*2+8);box(hazard,n*(BOUNDS[0]+2.2),.02,0,.5,.03,BOUNDS[1]*2+6);}
  box(steel,0,.55,BOUNDS[1]+3,BOUNDS[0]*2+8,1.1,.5);
  for(let i=0;i<26;i++){const x=-232+(i%13)*38+(i>12?16:0),z=-128-(i>12?52:0)-(i*7%11)*2,w=20+i*5%16,d=22+i*3%13,t=40+i*29%86;
   box(hull,x,t/2-18,z,w,t,d);for(let y=-8;y<t-22;y+=9)box(windows,x,y,z+d/2+.1,w*.7,1.1,.1);}
  // ---- pads ----
  for(const [i,b] of BERTHS.entries()){
   box(plate,b.x,.03,b.z,PAD[0],.06,PAD[1]);
   for(const n of [-1,1]){box(amber,b.x+n*(PAD[0]/2-.4),.07,b.z,.22,.03,PAD[1]-.8);box(amber,b.x,.07,b.z+n*(PAD[1]/2-.4),PAD[0]-.8,.03,.22);}
   for(const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){box(cyan,b.x+dx*(PAD[0]/2-1.6),.09,b.z+dz*(PAD[1]/2-1.6),.5,.06,.5);}
   const side=Math.sign(b.x),wx=b.x+side*(PAD[0]/2+3);
   box(concrete,wx,2.5,b.z,1,5,PAD[1]-4);box(steel,wx,5.15,b.z,1.3,.3,PAD[1]-3.4);
   for(let dz=-10;dz<=10;dz+=5)box(steel,wx-side*.62,2.5,b.z+dz,.22,5,.4);
   sign('PAD '+b.key,wx-side*.56,3.6,b.z,7,1.1,side>0?Math.PI/2:-Math.PI/2,true);
   lamp(b.x-side*(PAD[0]/2+1.5),b.z-PAD[1]/2-1,side>0?Math.PI/2:-Math.PI/2);lamp(b.x-side*(PAD[0]/2+1.5),b.z+PAD[1]/2+1,side>0?Math.PI/2:-Math.PI/2);
   // flood strips along the blast wall, so the pad reads from across the deck
   for(let dz=-7.5;dz<=7.5;dz+=5)box(windows,wx-side*.54,4.55,b.z+dz,.06,.28,3.2);
   // umbilicals: a service trench and a coolant line to each pad
   box(dark,b.x-side*4,.05,b.z-PAD[1]/2-2.2,PAD[0]-8,.1,1.1);box(pipe,b.x-side*4,.32,b.z-PAD[1]/2-2.2,PAD[0]-9,.2,.2);
   if(i!==HOME){box(dark,b.x,2.1,b.z,6.5,2.6,9.5,.25*side);box(steel,b.x,3.55,b.z,4.4,.5,6,.25*side);box(steel,b.x-3.9,1.3,b.z,1.6,.35,5,.25*side);box(steel,b.x+3.9,1.3,b.z,1.6,.35,5,.25*side);
    for(const dz of [-3.2,3.2])box(dark,b.x,.55,b.z+dz,4.6,1.1,.4,.25*side);box(cyan,b.x,2.3,b.z-4.9*Math.cos(.25*side),1.6,.25,.08,.25*side);}
  }
  // taxi line down the middle of the deck, from the hall to the far pads
  for(let z=-52;z<80;z+=6)box(amber,0,.035,z,.25,.02,3.2);
  for(const z of [-36,-8,43])for(const n of [-1,1])lamp(n*7,z,n>0?-Math.PI/2:Math.PI/2);
  // ---- customs hall ----
  const hz=(HALL.z0+HALL.z1)/2,hd=HALL.z1-HALL.z0,hw=HALL.x1-HALL.x0;
  box(concrete,0,-.05,hz,hw,.12,hd);
  for(const x of [HALL.x0,HALL.x1]){box(hull,x,HALL.h/2,hz,.8,HALL.h,hd);for(let z=HALL.z0+4;z<HALL.z1;z+=6)box(glass,x-Math.sign(x)*.42,5.2,z,.1,1.5,3.6);
   for(let z=HALL.z0+1;z<=HALL.z1;z+=6)box(steel,x-Math.sign(x)*.5,HALL.h/2,z,.3,HALL.h,.45);}
  for(const [z,gapw] of [[HALL.z0,6],[HALL.z1,12]]){const w=(hw-gapw)/2;for(const n of [-1,1])box(hull,n*(gapw/2+w/2),HALL.h/2,z,w,HALL.h,.8);box(hull,0,HALL.h-1.2,z,gapw,2.4,.8);box(amber,0,HALL.h-2.45,z,gapw-.6,.08,.9);}
  box(dark,0,HALL.h+.25,hz,hw+1.6,.5,hd+1.6);box(steel,0,HALL.h+.75,hz,hw-6,.5,hd-8);
  for(let z=HALL.z0+3;z<HALL.z1;z+=5){box(steel,0,HALL.h-.35,z,hw-.8,.3,.35);box(windows,0,HALL.h-.55,z,hw-8,.06,.5);practical(0,HALL.h-1,z);}
  for(const x of [-13,13])for(let z=HALL.z0+2;z<HALL.z1-1;z+=1.1)box(pipe,x,HALL.h-1.1-(Math.abs(x)>12?.0:.2),z,.16,.16,1.0);
  for(const x of LANES){
   for(const n of [-1,1]){box(dark,x+n*1.55,1.25,-70,.7,2.5,4.8);box(glass,x+n*1.55,3,-70,.7,1,4.8);for(const dz of [-2.3,2.3])box(cyan,x+n*1.18,1.6,-70+dz,.06,2.9,.1);}
   box(steel,x,3.75,-70,3.8,.4,5);/* The west lane takes arrivals (pads to city), the east lane departures (city to pads); each is marked shut from its far end. */
   sign(x<0?'NO ENTRY · ARRIVALS LANE':'DEPARTURES · PERSONS',x,4.35,-72.6,3.6,.5,0);sign(x<0?'ARRIVALS · PERSONS':'NO ENTRY · DEPARTURES LANE',x,4.35,-67.4,3.6,.5,Math.PI);
  }
  box(hull,0,1.3,-70,2.4,2.6,9.5);box(glass,0,2.9,-70,2.2,.6,9.3);for(const n of [-1,1]){box(cyan,n*1.22,2.2,-70,.04,.08,9);box(hazard,n*1.22,.5,-70,.04,.5,9.3);box(dark,0,1.1,-70+n*4.76,1.7,1.5,.06);box(amber,0,1.95,-70+n*4.78,1.9,.1,.06);}
  sign('FREIGHT SCAN · HAND CARGO',0,3.45,-65.2,2.3,.34,Math.PI);sign('FREIGHT SCAN · HAND CARGO',0,3.45,-74.8,2.3,.34,0);box(steel,0,.6,-64.6,2.6,.25,1.4);box(steel,0,.6,-75.4,2.6,.25,1.4);
  for(const n of [-1,1]){box(steel,n*12.6,.55,-70,2.2,1.1,7);box(glass,n*12.6,1.75,-70,.12,1.3,6.6);box(cyan,n*11.55,1.12,-70,.05,.05,6.4);practical(n*11,3.2,-70);}
  sign('HIGH QUAY SKYPORT · CUSTOMS',0,HALL.h-.85,HALL.z1+.45,11,1,Math.PI);sign('HIGH QUAY · CITY ACCESS',0,HALL.h-1.2,HALL.z0+.45,5.4,.62,Math.PI);sign('TO PADS H-1 — H-4',0,HALL.h-1.2,HALL.z1-.45,8,.8,0);
  sign('DECLARE ALL CARGO · MANIFESTS ARE READ BEFORE THE HOLD IS OPENED',0,HALL.h-1.85,HALL.z1+.46,11.4,.5,Math.PI);
  // ---- apron: bonded cargo, service point, cargo desk, berth terminal ----
  for(const [x,z,w,d,ry] of cargo){box(dark,x,1.42,z,w,2.84,d,ry);box(steel,x,2.9,z,w+.1,.1,d+.1,ry);const c=Math.cos(ry),s=Math.sin(ry);for(let j=-w/2+.3;j<w/2;j+=.6)box(steel,x+j*c+d/2*s,1.44,z-j*s+d/2*c,.095,2.6,.09,ry);}
  box(dark,-44,4.3,-44,12,2.84,3.1);box(steel,-44,5.76,-44,12.1,.1,3.2);
  for(const [x,z] of tanks){const t=B.MeshBuilder.CreateCylinder('skyport-tank',{diameter:3,height:6,tessellation:20},scene);t.material=steel;t.parent=world;t.position.set(x,3.2,z);t.isPickable=false;box(dark,x,.2,z,3.4,.4,3.4);box(hazard,x,2.2,z+1.52,1.4,.5,.05);}
  box(pipe,26,6.4,-26,9.4,.24,.24);box(pipe,21.2,3.3,-24,.2,6.2,.2);box(steel,26,.5,-23.4,10.5,1,.5);
  box(steel,SERVICE.x+1.6,2.2,SERVICE.z,1.2,4.4,3);box(dark,SERVICE.x+.95,1.5,SERVICE.z,.12,1.1,1.6);box(cyan,SERVICE.x+.88,1.5,SERVICE.z,.04,.7,1.2);box(hazard,SERVICE.x+1.6,4.5,SERVICE.z,1.4,.2,3.2);
  for(const dz of [-1.1,1.1]){const r=B.MeshBuilder.CreateCylinder('skyport-hose-reel',{diameter:1,height:.35,tessellation:18},scene);r.material=dark;r.parent=world;r.rotation.z=Math.PI/2;r.position.set(SERVICE.x+.85,.75,SERVICE.z+dz*1.9);r.isPickable=false;}
  sign('SHIP SERVICES',SERVICE.x+.96,3.3,SERVICE.z,2.8,.5,Math.PI/2);practical(SERVICE.x-.5,3.2,SERVICE.z);
  box(steel,DESK.x-1.6,.55,DESK.z,1.4,1.1,4.4);box(glass,DESK.x-.95,1.7,DESK.z,.1,1.2,4.2);box(dark,DESK.x-1.6,3.1,DESK.z,2.6,.2,5.2);for(const dz of [-2.5,2.5])box(steel,DESK.x-2.2,1.55,DESK.z+dz,.14,3.1,.14);
  box(cyan,DESK.x-.9,1.18,DESK.z,.05,.05,4);sign('CARGO DESK · BONDED FREIGHT',DESK.x-.3,3.1,DESK.z,4.6,.5,-Math.PI/2);practical(DESK.x,2.8,DESK.z);
  box(steel,TERMINAL.x,.55,TERMINAL.z,.3,1.1,.25);box(dark,TERMINAL.x,1.32,TERMINAL.z+.05,.85,.58,.1,0,0,.42);box(cyan,TERMINAL.x,1.33,TERMINAL.z+.11,.7,.44,.02,0,0,.42);
  sign('BERTH TERMINAL',TERMINAL.x,2.25,TERMINAL.z,2.2,.36,Math.PI);practical(TERMINAL.x,2.6,TERMINAL.z+1);
  // ---- control tower and deck lights ----
  box(hull,TOWER.x,15,TOWER.z,14,30,14);box(steel,TOWER.x,30.6,TOWER.z,17,1.2,17);box(glass,TOWER.x,33,TOWER.z,15.5,3.6,15.5);box(dark,TOWER.x,35.2,TOWER.z,17,.8,17);
  box(steel,TOWER.x,40,TOWER.z,.3,9,.3);box(amber,TOWER.x,44.6,TOWER.z,.3,.2,.3);for(let y=5;y<28;y+=6)box(windows,TOWER.x-7.05,y,TOWER.z,.08,1.1,9);
  sign('HIGH QUAY SKYPORT',TOWER.x-7.1,24.5,TOWER.z,12,1.6,Math.PI/2,true);
  for(const [x,z,yaw] of [[-58,-20,Math.PI/2],[58,-56,-Math.PI/2],[-58,-60,Math.PI/2],[0,82,Math.PI],[58,44,-Math.PI/2],[-58,44,Math.PI/2],[-19,-52,0],[19,-52,0]])lamp(x,z,yaw);
  // ---- customs robots ----
  const guards=[];
  for(const [i,[x,y,z,yaw]] of posts().entries()){const g=root.VoidCorporateActors?.buildRobot?.({B,scene,parent:world,own:materials,id:'skyport-'+i,x,z,yaw});if(g){g.root.position.y=y;guards.push(g);}}
  // A robot's model arrives after the robot is placed. Leaving before it has arrived must stop the robot waiting for it, or the model lands in the next scene with nothing to stand on.
  world.onDisposeObservable.addOnce(()=>{for(const g of guards)try{g.dispose();}catch{}});
  // ---- deck crew (models already in the game) ----
  const containers=new Map(),fileOf=m=>root.VoidMadeNPCs?.fileOf?.(m)||'assets/models/crowd/'+m+'.glb';
  for(const p of crew){
   if(!containers.has(p.model))containers.set(p.model,root.VoidAssets.loadContainer({src:fileOf(p.model)},scene,undefined,'skyport-'+p.model));
   containers.get(p.model).then(container=>{
    if(world.isDisposed())return;
    const anchor=new B.TransformNode('skyport-crew-'+p.id,scene);anchor.parent=world;anchor.position.set(p.x,0,p.z);anchor.rotation.y=p.yaw;anchor.metadata={character:'skyport-'+p.id};
    const actor=container.instantiateModelsToScene(n=>'skyport-'+p.id+'-'+n,false,{doNotInstantiate:true});
    for(const n of actor.rootNodes)n.parent=anchor;root.VoidAssets.ownInstance(actor,anchor);
    const find=name=>actor.animationGroups.find(a=>new RegExp('(^|[-_ ])'+name+'$','i').test(a.name));
    for(const a of actor.animationGroups)a.stop();(find(p.clip)||find('idle')||actor.animationGroups[0])?.start(true);
   }).catch(e=>console.warn('[High Quay Skyport]',p.id,e.message));
  }
  world.onDisposeObservable.addOnce(()=>{for(const promise of containers.values())promise.then(c=>c.dispose()).catch(()=>{});});
  // ---- the pilot's ship on Pad H-1 ----
  const flags=state?.story?.flags||{};
  if(flags.shipAccess!=='none'&&ctx?.shipModel){const b=BERTHS[HOME],ship=ctx.shipModel(state?.activeShip||'starter','friendly',world,{landed:true});
   if(ship){ship.position.set(b.x,1.1,b.z);ship.scaling.setAll(1.6);ship.rotation.y=Math.PI-.3;}}
  // Walking onto the deck is how a pilot first learns the pad is there: it is on the chart from then on.
  try{if(state&&berthHere(state,LOCATION)&&typeof save==='function')save();}catch{}
  try{const U=root.VoidUniverse;if(state?.universe&&U&&!state.universe.discoveredLocations.includes(LOCATION)){U.discover(state,LOCATION);if(typeof save==='function')save();}}catch{}
  const beacons=[];
  for(const b of BERTHS){const m=B.MeshBuilder.CreateBox('skyport-beacon',{width:.4,height:.4,depth:.4},scene);m.parent=world;m.position.set(b.x+Math.sign(b.x)*(PAD[0]/2+3),5.6,b.z);m.material=cyan;m.isPickable=false;beacons.push(m);}
  return ()=>{const t=performance.now()*.001;guards.forEach((g,i)=>g.look(g.yaw+.45*Math.sin(t*.65+i*2.1)));beacons.forEach((m,i)=>m.setEnabled((t*1.2+i*.5)%2<1.2));};
 }
 /* Low Quay and High Quay are two landings on one world, and a pilot's ship stands at whichever pad they walk onto (the convention Low Quay's berths and
    NeoChinatown's Pad 01 already follow). Walking onto a pad therefore makes it the place the ship departs from. Returns true when the save changed. */
 function berthHere(state,location){
  const U=node?require('./universe.js'):root.VoidUniverse,here=U?.locations?.[state?.location],there=U?.locations?.[location];
  if(!state||!here||!there||state.location===location||!here.world||here.world!==there.world||state.story?.flags?.shipAccess==='none')return false;
  state.location=location;if(state.universe)U.visit(state);return true;
 }
 const api={berthHere,ID,LOCATION,NAME,BOUNDS,SPAWN,BERTHS,HOME,PAD,HALL,LANES,GATE,CITY_SIDE,PORT_SIDE,ROBOTS,MESSAGES,crew,cargo,posts,solids,interactions,layout,manifest,art};
 if(node)module.exports=api;else root.VoidHighQuayPort=api;
 // ---- wiring (also in Node, so the tests see the layout) ----
 const P=node?require('./planets.js'):root.VoidPlanets;
 if(P){P.worlds[LOCATION]={location:LOCATION,name:NAME,color:'#9fd2ec',solids:[],interactions:[]};const layout0=P.layout;P.layout=id=>id===LOCATION?layout():layout0(id);}
 if(typeof document!=='undefined'){const wait=setInterval(()=>{
  if(typeof VoidInteractions==='undefined'||!VoidInteractions.register||typeof announce==='undefined'||typeof talk!=='function')return;clearInterval(wait);
  VoidInteractions.register('hq-port-terminal',({state,resume})=>{announce(state?.story?.flags?.shipAccess==='none'?MESSAGES.none:MESSAGES.here);resume();});
  VoidInteractions.register('hq-port-cargo',({state,resume})=>{
   const ship=root.VoidProgression?.tuning?.ships?.[state?.activeShip||'starter'],m=manifest(state,ship?.cargo);
   const lines=state?.story?.flags?.shipAccess==='none'?[{who:'Cargo desk',text:'No ship is registered to you. Hand cargo goes through the customs lanes.',silent:true}]:
    [{who:'Cargo desk',text:'Hold: '+m.used+(m.capacity!=null?' of '+m.capacity:'')+' cargo spaces in use.'+(m.hold.length?' '+m.hold.map(c=>c.units+' × '+c.id.replaceAll('-',' ')).join(', ')+'.':' Nothing is stowed.'),silent:true},
     {who:'Cargo desk',text:m.job?'A contract is open on your ship. Its cargo is released at the delivery point.':'No bonded freight is waiting for your ship.',silent:true}];
   talk('',lines,resume,'RETURN TO THE DECK');
  });
 },300);}
})(globalThis);
