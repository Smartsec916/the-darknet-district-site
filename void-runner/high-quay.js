/* High Quay's customs facilities and the city streets shared by truck and rail arrivals. */
(function(root){
 'use strict';
 const city='high-quay-city',security='high-quay-rail-security',station='high-quay-station';
 const blocks=[];
 for(let row=-3;row<3;row++)for(let col=-3;col<3;col++){
  const x=col*56+28,z=row*56+28,seed=(row+3)*6+col+3;
  blocks.push({x,z,w:34+seed*7%9,d:34+seed*5%8,h:24+seed*37%87+(Math.abs(x)<60&&Math.abs(z)<60?55:0),seed});
 }
 const frontage=seed=>{const b=blocks[seed];return {x:b.x,z:b.z-b.d/2};};
 const businesses=[
  ['hq-steam-ledger','Steam Ledger',14,'food'],['hq-orchard-grill','Orchard Grill',15,'food'],
  ['hq-night-optics','Night Optics',20,'store'],['hq-shift-supply','Shift Supply',21,'store']
 ].map(([id,name,seed,kind])=>({id,name,kind,...frontage(seed)}));
 const addresses=[['Meridian House',9,'luxury'],['Argent Court',19,'normal'],['Crown Terrace',22,'luxury']].map(([name,seed,style],i)=>{
  const {x,z}=frontage(seed),number=201+i;
  return {id:'apt-high-quay-'+number,name,number,street:'high-quay',side:'south',quarter:'high-quay',scene:city,style,x,z,n:[0,1],ry:0,front:[x,z-2]};
 });
 const residents=[
  ['mara-argent','Mara Argent','Capital auditor','npc-mara-argent','orig',-3,-59,'I sign off on the cold-chain figures. Every minute a truck waits at customs costs the greenhouse money.'],
  ['oren-slate','Oren Slate','Freight broker','npc-oren-slate','orig',115,5,'An empty return trailer costs just as much in tolls. I always ask dispatch for a backhaul.'],
  ['iona-vale','Iona Vale','Transit architect','npc-iona-vale','orig',4,-115,'The last train brings the night shift in. Watch this avenue fill up when the platform clears.'],
  ['vera-kade','Vera Kade','Exchange director','npc-cyber-exec','orig',-6,53,'The exchange used to close at midnight. Now the solar crews trade on the way home.'],
  ['tomas-reed','Tomas Reed','Security contractor','npc-security','orig',109,-5,'Cargo inspections are down at the warehouse. Pedestrians have their own entrance.'],
  ['selene-moss','Selene Moss','Gallery buyer','npc-office-f','warm',-59,5,'The evening light on the waterfront is worth missing a train for.'],
  ['astrid-wren','Astrid Wren','Portfolio director','npc-executive','orig',-112,7,'Our first office overlooked these docks. Now I have to come down here to see what we actually ship.'],
  ['lucan-grey','Lucan Grey','Account manager','npc-office-m','orig',57,54,'I take clients to Steam Ledger. Lunch is the only thing here that runs on time.'],
  ['ellis-house','Ellis','Meridian House · Residential landlord','npc-office-m','orig',34,-104.6,'I’ll show you every available address. No fees, no deposit, and no decision until you confirm.']
 ].map(([id,name,role,model,variant,x,z,line],i)=>({id,name,role,model,variant,x,z,line,...(i<3?{residence:{door:addresses[i].id,slot:0,streetAccess:{mode:'public'},apartmentAccess:{mode:'locked'}}}:{})}));
 const homes=Object.fromEntries(residents.filter(p=>p.residence).map(p=>[p.id,p]));
 const wall=(id,x,z,w,d)=>({id,position:[x,2,z],size:[w,4,d]});
 const frontages=[[172,0,Math.PI/2],[0,-171,Math.PI]];
 const cargo=[[-81,-21,12,3.1],[-66,-21,12,3.1],[-79,-16,12,3.1]];
 const door=(id,label,x,z,to,spawn,yaw)=>({id,label,action:'quay-freight-door',position:[x,1.68,z],range:2.8,to,spawn,yaw});
 function carrierBay(h){return {...h.at(h.end-148,18),yaw:-2*Math.PI/3,width:5.6,length:22};}
 function warehouseDoor(h){return h.at(h.end-65,50);}
 function warehouseFloor(h,x,z,r=0){const p=h.relative(x,z);return Math.abs(p.s-(h.end-65))<=22-r&&p.side>=28+r&&p.side<=53-r;}
 /* Which security robots stand. rail: the pairs at the rail station, its security hall and the city's station gate. Off "for now" (the owner, 7 Dec 2026:
    "remove the robots at the stations for now"); set rail:true to bring them back. freight: the customs and warehouse posts, unchanged. */
 const ROBOTS={rail:false,freight:true};
 function posts(id,h,robots=ROBOTS){
  const list=[];
  function paired(x,z,angle,depths,level=()=>0){
   for(const n of [-1,1])for(const b of depths){
    const a=n*1.78,px=x+a*Math.cos(angle)+b*Math.sin(angle),pz=z-a*Math.sin(angle)+b*Math.cos(angle);
    list.push([px,level(pz),pz,angle-n*.62+(b>0?Math.PI:0)]);
   }
  }
  if(id===city&&robots.freight)paired(176,0,Math.PI/2,[-3,0,3]);
  if(id===city&&robots.rail)paired(0,-175,Math.PI,[-3,0,3]);
  if(id===station&&robots.rail)paired(0,-20.5,Math.PI,[-2.15,0,2.15],z=>Math.min(6,(-8-z)*.5));
  if(id===security&&robots.rail)paired(0,0,0,[-3.4,0,3.4]);
  if((id===h.warehouse||id===h.sea)&&robots.freight){const gate=h.at(h.inspection);
   for(const n of [-1,1])for(const dx of [-5,5])list.push([gate.x+dx,0,gate.z+n*8.55,n>0?Math.PI:0]);
   if(id===h.warehouse){const p=warehouseDoor(h);paired(p.x,p.z,0,[-3,0,3]);}
  }
  return list;
 }
 function guardSolids(id,h){return posts(id,h).map(([x,y,z],i)=>({id:'security-robot-'+i,position:[x,y+1,z],size:[.8,2,.66]}));}
 function layout(id,h,rail){
  const town=id===city,p=warehouseDoor(h);
  const wings=town?frontages.flatMap(([x,z,angle],i)=>[-1,1].map(n=>wall('gatehouse-'+i+'-'+n,x+n*Math.cos(angle)*9,z-n*Math.sin(angle)*9,i?10.5:7,i?7:10.5))):[];
  const interactions=town?[door('outbound-freight','ENTER FREIGHT CUSTOMS',178,0,h.warehouse,[p.x,1.68,p.z-4],Math.PI),
   door('outbound-rail','ENTER STATION SECURITY',0,-177,station,[0,7.68,-21],0)]:
   [door('arrivals-platform','CLEAR INSPECTION TO HIGH QUAY STATION',0,12,station,[0,1.68,3],0),
    {...rail.highReturn,id:'depart-for-solar',label:'BOARD TO SOLAR PANEL AREA',position:[0,1.68,-12]}];
  if(town){
   for(const v of businesses)interactions.push({id:v.id,action:'catalog-vendor',vendor:v.id,label:(v.kind==='food'?'ORDER AT ':'SHOP AT ')+v.name.toUpperCase(),position:[v.x,1.65,v.z-3.3],range:2});

   for(const p of residents)interactions.push({id:p.id,action:'hq-resident',character:p.id,label:'TALK TO '+p.name.toUpperCase(),position:[p.x,1.65,p.z-(p.id==='ellis-house'?2.3:1)],range:2.5});
  }
  return {id,planet:id,kind:'planet',location:'low-quay',name:town?'High Quay':'High Quay Rail Customs',bounds:town?[182,182]:[4,14],
   spawn:town?[0,1.68,-161]:[0,1.68,-9],yaw:0,interactions,signs:[],
   solids:[...(town?[wall('housing-desk',34,-105.6,3.4,.68),...businesses.map(v=>wall(v.id+'-counter',v.x,v.z-1.6,4,1.2)),...residents.map(p=>wall(p.id,p.x,p.z,.5,.5))]:[]),...wings,...guardSolids(id,h),...(town?blocks.map(b=>wall('high-quay-block-'+b.seed,b.x,b.z,b.w,b.d)):[wall('scanner-left',-3.32,0,1.5,4.8),wall('scanner-right',3.32,0,1.5,4.8)])]};
 }
 function art(id,h,{B,scene,world,box,sign,portal,shaped,lamp,practical,material,steel,concrete,glass,dark,asphalt,amber,materials}){
  const guards=[];
  function guard(x,y,z,yaw){
   const g=root.VoidCorporateActors.buildRobot({B,scene,parent:world,own:materials,id:id+'-'+guards.length,x,z,yaw});
   g.root.position.y=y;guards.push(g);
  }
  function pedestrian(x,y,z,angle,label){
   const co=Math.cos(angle),si=Math.sin(angle);
   const p=(a,b)=>[x+a*co+b*si,z-a*si+b*co];
   for(const n of [-1,1]){
    const [px,pz]=p(n*2.65,0);box(steel,px,y+1.9,pz,.35,3.8,5.2,angle);
    for(const b of [-2.35,2.35]){const [a,c]=p(n*2.42,b);box(amber,a,y+1.65,c,.065,3.1,.12,angle);}

   }
   box(dark,x,y+3.92,z,5.8,.35,5.4,angle);
   const [sx,sz]=p(0,-2.75);sign(label,sx,y+3.65,sz,5.1,.56,angle);practical(sx,y+3.15,sz);
  }
  for(const post of posts(id,h))guard(...post);
  /* High Quay's streets read too dark (the owner, 7 Dec 2026: "High Quay is too dark"). This scene's own copies of the shared freight materials are
     lifted here: paler concrete, less mirror-like steel (it reflected the black night sky), a faint glow behind the glass and brighter office windows. */
  /* The shared kit textures (dark concrete and asphalt scans) hold the streets near black whatever the light, so the city's towers, pavements and
     street get their own untextured finishes, and its steel is less mirror-like (it reflected the black sky). */
  const facade=id===city?material('high-quay-facade','#5f6870',.8,.08):concrete,street=id===city?material('high-quay-street','#30373e',.72):asphalt;
  if(id===city){steel.metallic=.3;steel.albedoColor=B.Color3.FromHexString('#6d7a88').toLinearSpace();}
  const windows=material('high-quay-lit-offices','#829ea3',.6,0,id===city?'#c4dade':'#80989c');
  function tower(x,z,w,d,height,seed,detail){
   box(facade,x,height*.48,z,w,height*.96,d);
   box(steel,x,height*.98,z,w*.86,height*.12,d*.86);
   box(dark,x,height*1.06,z,w*.50,height*.10,d*.50);
   for(const n of [-1,1]){
    for(let y=7+seed%4;y<height*.94;y+=detail?6:14){
     box(glass,x,y,z+n*(d/2+.1),w*.93,1.35,.22);
     box(glass,x+n*(w/2+.1),y,z,.22,1.35,d*.93);
     if((Math.floor(y)+seed)%3){box(windows,x+n*w*.18,y,z+n*(d/2+.24),w*.18,.51,.06);
      box(windows,x+n*(w/2+.24),y,z-n*d*.18,.06,.51,d*.20);}
    }
    if(detail){box(steel,x+n*w*.46,height*.51,z,w*.055,height*1.02,d+.35);
     box(steel,x,4.35,z+n*(d/2+.65),w*.72,.3,2);}
   }
  }
  if(id===city){
   for(const v of businesses){
    const {x,z}=v,food=v.kind==='food';
    box(steel,x,.55,z-1.6,4,1.1,1.2);box(glass,x,1.14,z-1.65,4.2,.1,1.35);
    for(const dx of [-2,2])box(steel,x+dx,1.6,z-1.2,.14,3.2,.14);
    box(dark,x,3.12,z-1.45,4.8,.22,2.7);box(amber,x,3,z-2.81,4.5,.07,.08);
    sign(v.name.toUpperCase(),x,2.71,z-2.84,4.3,.63);
    for(const dx of [-1.1,0,1.1]){
     if(food){const pot=B.MeshBuilder.CreateCylinder(v.id+'-steamer',{diameter:.58,height:.33,tessellation:20},scene);pot.material=steel;pot.parent=world;pot.position.set(x+dx,1.36,z-1.65);}
     else{box(glass,x+dx,1.49,z-1.7,.82,.59,.6);box(amber,x+dx,1.21,z-2,.8,.035,.04);}
    }
    practical(x,2.7,z-1.8);
   }
   const brass=material('aged-bronze','#725343',.64,.4);
   // Anchor each suspension cable inside two towers, clear of the footpaths.
   const diffuser=material('opal-diffuser','#d4edff',.42,0,'#d4edff');
   for(const p of residents){
    const x=p.x+1.2,z=p.z-2.6,desk=p.id==='ellis-house';
    const dx=desk?0:22,dz=desk?32:22,span=Math.hypot(dx,dz);
    for(const n of [-1,1]){
     box(steel,x+n*dx/2,6.55,z+n*dz/2,Math.hypot(span,2.6),.048,.048,-Math.atan2(dz,dx),n*Math.atan2(2.6,span));
     box(steel,x+n*.32,5.06,z,.045,.44,.045);
     box(steel,x+n*.59,4.83,z,.09,.26,.54);
    }
    box(dark,x,4.91,z,1.16,.14,.54);
    box(diffuser,x,4.8,z,1.1,.085,.43);
    // Low uses direct tone mapping without the HDR post-process.
    practical(x,4.63,z,'#bfdffa',root.VoidGraphics?.quality==='low'?56:208);
   }
   for(const d of addresses){
    const {x,z}=d;
    // A recessed reveal around the existing sliding slab, plate and reader.
    for(const n of [-1,1]){
     box(steel,x+n*2.55,2.06,z-.085,2.78,4.12,.16);
     box(glass,x+n*2.55,2.36,z-.18,2.65,3.05,.07);
     box(brass,x+n*1.18,2.06,z-.21,.12,4.12,.42);
     box(brass,x+n*3.96,2.06,z-.18,.10,4.12,.36);
     for(let i=0;i<7;i++)box(brass,x+n*(1.4+i*.39),2.35,z-.26,.048,3.1,.19,n*.4);
     box(dark,x+n*2.55,.5,z-.22,2.68,.7,.2);
     box(amber,x+n*2.55,.85,z-.26,2.65,.032,.12);
    }
    box(dark,x,3.55,z-.8,8.18,.23,1.68);
    box(brass,x,3.56,z-1.65,8.23,.14,.055);
    box(diffuser,x,3.42,z-1.26,1.78,.036,.19);
    box(steel,x,3.07,z-.15,2.28,.7,.29);
    sign(d.name.toUpperCase(),x,3.07,z-.32,2.18,.46);
    practical(x,3.27,z-1.27,d.style==='luxury'?'#ffc596':'#b9e0ff',31);
   }
   // Ground-floor concierge, offset from the existing Meridian House entrance.
   box(dark,34,.48,-105.6,3.18,.96,.54);
   box(steel,34,1,-105.6,3.42,.09,.76);
   box(steel,34,.1,-105.6,3.24,.16,.6);
   box(amber,34,.85,-105.89,3,.025,.026);
   for(const x of [32.45,35.55]){
    box(steel,x,1.55,-103.78,.1,3.1,.12);
    box(steel,x,3.02,-104.86,.09,.16,2.22);
   }
   box(dark,34,3.17,-104.85,3.6,.19,2.6);
   box(dark,34,2.8,-106.04,3.58,.6,.11);
   sign('MERIDIAN   /   HOMES',34,2.8,-106.11,3.45,.5);
   box(diffuser,34,3.04,-105.3,2.45,.045,.22);
   practical(34,2.72,-105.35,'#ffe6cd',root.VoidGraphics?.quality==='low'?8:24);
   box(steel,35.1,1.15,-105.64,.47,.24,.086);
   box(glass,35.1,1.15,-105.69,.41,.2,.024);
   const containers=new Map();
   for(const p of residents){
    if(!containers.has(p.model))containers.set(p.model,root.VoidAssets.loadContainer({src:root.VoidMadeNPCs.fileOf(p.model)},scene,undefined,'hq-'+p.model));
    containers.get(p.model).then(container=>{
     if(world.isDisposed())return;
     const anchor=new B.TransformNode('hq-resident-'+p.id,scene);anchor.parent=world;anchor.position.set(p.x,0,p.z);anchor.rotation.y=Math.PI;
     anchor.metadata={character:p.id,name:p.name};
     const actor=container.instantiateModelsToScene(n=>p.id+'-'+n,false,{doNotInstantiate:true});
     for(const node of actor.rootNodes)node.parent=anchor;
     root.VoidAssets.ownInstance(actor,anchor);root.VoidNPCVariants?.apply(anchor,p.model,p.variant);
     const idle=actor.animationGroups.find(a=>/idle$/i.test(a.name));idle?.start(true);
     root.VoidIdleLife?.direct?.(anchor,idle);
    }).catch(e=>console.warn('[High Quay]',p.name,e.message));
   }
   world.onDisposeObservable.addOnce(()=>{for(const promise of containers.values())promise.then(c=>c.dispose()).catch(()=>{});});
   box(street,0,-.3,0,365,.6,365);
   for(const b of blocks){
    box(facade,b.x,.075,b.z,b.w+3,.15,b.d+3);
    tower(b.x,b.z,b.w,b.d,b.h,b.seed,true);
    lamp(b.x-b.w/2-2,b.z-b.d/2-2,Math.PI*.25);
   }
   const lobby=material('recessed-lobby','#547282',.24,.29);
   for(const b of blocks){
    // The active frontages occupy the south wall. Keep generic glazing behind the block.
    const occupied=[...addresses,...businesses].some(d=>d.x===b.x&&d.z===b.z-b.d/2);
    const side=occupied||b.seed%2?1:-1,front=b.z+side*(b.d/2+.20),canopy=front+side*1.45;
    box(lobby,b.x,2.05,front,7.8,4.1,.25);
    for(const dx of [-3.95,0,3.95])box(brass,b.x+dx,2.05,front+side*.18,.14,4.12,.16);
    box(dark,b.x,4.4,canopy,10.3,.34,3.25);box(amber,b.x,4.16,canopy,4.6,.055,.22);
    practical(b.x,3.8,canopy);
    if(b.seed%3===0){
     shaped('rooftop-plant',steel,b.x,b.h*1.12,b.z,[1,1,1],[[-4.8,.65,.8],[-4,2.5,2],[4,2.5,2],[4.8,.65,.8]]);
     box(steel,b.x,b.h*1.12+5,b.z,.25,10,.25);box(amber,b.x,b.h*1.12+10,b.z,.25,.18,.25);
    }
   }
   for(const [x,z,y] of [[0,-84,18],[-112,28,24],[112,84,31]]){
    box(steel,x,y,z,32,1,5);box(dark,x,y+4.4,z,32,.55,5.4);
    for(const n of [-1,1]){box(glass,x,y+2.3,z+n*2.38,32,3.6,.16);
     for(let dx=-15;dx<=15;dx+=3)box(brass,x+dx,y+2.3,z+n*2.52,.22,3.75,.25);}
   }
   for(const [x,z,txt] of [[-8,-149,'HIGH QUAY CENTRAL'],[145,8,'BONDED FREIGHT'],[-9,69,'CIVIC EXCHANGE']]){
    box(concrete,x,1.65,z,1.12,3.3,.82);box(amber,x,3.34,z,1.22,.10,.92);
    sign(txt,x,2.25,z-.46,2.8,.58);practical(x,2.7,z-.75);
   }
   for(const [x,z,angle] of frontages){
    for(const side of [-1,1]){
     const px=x+side*Math.cos(angle)*9,pz=z-side*Math.sin(angle)*9;
     box(concrete,px,4.35,pz,10.5,8.7,7,angle);box(steel,px,8.8,pz,11.3,.5,7.8,angle);
     for(let y=2;y<7;y+=1.9)box(glass,px-3.55*Math.sin(angle),y,pz-3.55*Math.cos(angle),9,1.2,.2,angle);
    }
    box(steel,x,6.4,z,23,.55,7.4,angle);sign(angle===Math.PI?'HIGH QUAY CENTRAL':'FREIGHT EXCHANGE',
     x-3.85*Math.sin(angle),5.94,z-3.85*Math.cos(angle),8,.85,angle);
   }
   for(const [x,z] of [[-6,-161],[6,-109],[-6,-52],[6,8],[-6,61],[6,120],[158,6],[103,-6],[49,6]]){
    lamp(x,z,x<0?Math.PI/2:-Math.PI/2);
   }
   for(const [x,z,angle,label] of [[176,0,Math.PI/2,'FREIGHT CUSTOMS'],[0,-175,Math.PI,'HIGH QUAY CENTRAL']])pedestrian(x,0,z,angle,label);
   for(const [x,z,txt] of [[0,-119,'HIGH QUAY CENTRAL'],[114,0,'FREIGHT EXCHANGE'],[0,60,'CIVIC SQUARE']]){box(steel,x+4,2,z,.18,4,.18);sign(txt,x+4,3.65,z-.12,5.8,.66);}
  }
  if(id===security){
   box(concrete,0,-.18,0,9,.36,29);
   for(const n of [-1,1]){box(steel,n*4.3,2.3,0,.55,4.6,29);for(let z=-12;z<=12;z+=4)box(glass,n*4,2.45,z,.12,1.3,2.8);}
   box(dark,0,4.7,0,9,.45,29);for(const z of [-14,14])box(steel,0,2.2,z,9,4.4,.4);
   pedestrian(0,0,0,0,'HIGH QUAY / RAIL INSPECTION');
   for(const side of [-1,1]){box(dark,side*3.32,1.15,0,1.5,2.3,4.8);box(glass,side*3.32,2.88,0,1.5,1.15,4.8);}
   sign('HIGH QUAY CENTRAL',0,2.8,13.74,5,.65,0);sign('SOLAR PANEL AREA',0,2.8,-13.74,5,.65,Math.PI);
   for(const z of [-10,0,10]){
    box(steel,0,4.34,z,6.4,.23,.68);
    box(amber,0,4.19,z,3.5,.07,.25);
   }
  }
  if(id===station){
   pedestrian(0,6,-21,Math.PI,'CITY / PEDESTRIAN CUSTOMS');
   // The platform lighting spans the whole stair, including the arrival landing.
  }
  if(id===h.sea||id===h.warehouse){
   const gate=h.at(h.inspection);
   for(const n of [-1,1]){
    box(concrete,gate.x,1.3,gate.z+n*10.4,22,2.6,.85);
    box(glass,gate.x,3.3,gate.z+n*10.4,19,1.4,.4);
    for(const dx of [-10,0,10]){
     box(steel,gate.x+dx,4.1,gate.z+n*10.4,.65,8.2,.85);box(amber,gate.x+dx,5.35,gate.z+n*9.95,.21,2.3,.1);
    }
    box(steel,gate.x,8.2,gate.z+n*6.5,23,.55,8.5);
   }
   for(const dx of [-9,9]){box(steel,gate.x+dx,8.14,gate.z,.55,.46,21);
    box(amber,gate.x+dx,7.88,gate.z,.14,.08,17);practical(gate.x+dx,6.5,gate.z);}
   for(const side of [-1,1])sign('HIGH QUAY / FREIGHT INSPECTION',gate.x+side*10.85,7.85,gate.z,13,.86,-side*Math.PI/2);
   if(id===h.warehouse){
    const mid=h.at(h.end-65,38),p=warehouseDoor(h),apron=h.at(h.end-93);
    box(asphalt,apron.x,-.16,apron.z,181,.32,64);
    box(concrete,mid.x,-.12,mid.z,48,.24,31);
    for(const n of [-1,1]){box(concrete,mid.x+n*23.5,5,mid.z,.8,10,31);
     for(let k=-18;k<=18;k+=6)box(steel,mid.x+k,5,mid.z+n*15,.32,10,.48);}
    box(steel,mid.x,10,mid.z,49,.55,32);box(concrete,mid.x,4.8,mid.z+15.5,48,9.6,.5);
    for(const d of [-15,0,15]){box(steel,mid.x+d,7.9,mid.z-15,13,4.2,.5);box(amber,mid.x+d,5.7,mid.z-15,10,.1,.16);}
    const bay=carrierBay(h),sin=Math.sin(bay.yaw),cos=Math.cos(bay.yaw);
    // Centre the markings on the trailer and cab together. The spawn is the cab pivot.
    const bx=bay.x-5*sin,bz=bay.z-5*cos;
    for(const side of [-1,1]){
     const offset=side*bay.width/2;
     box(amber,bx+offset*cos,.026,bz-offset*sin,.12,.025,bay.length,bay.yaw);
    }
    box(amber,bx-bay.length/2*sin,.026,bz-bay.length/2*cos,bay.width,.025,.12,bay.yaw);
    for(const [offset,z,w,d] of cargo){
     const a=h.at(h.end+offset,z);box(dark,a.x,1.42,a.z,w,2.84,d);
     for(let j=-w/2+.22;j<w/2;j+=.56)box(steel,a.x+j,1.44,a.z+d/2,.095,2.60,.09);
    }
    pedestrian(p.x,0,p.z,0,'HIGH QUAY / CITY ACCESS');
    sign('HIGH QUAY FREIGHT TERMINAL',mid.x,8.0,mid.z-15.4,19,1.3);
    for(const d of [-57,-24,43,62])lamp(apron.x+d,apron.z-26,0);
   }
   if(id===h.sea)for(let j=0;j<5;j++){
    const p=h.at(h.inspection-480+j*96,65+j%2*29);
    box(concrete,p.x,-6.2,p.z,52,12,38);box(dark,p.x,10,p.z,1.4,21,1.4);
    box(steel,p.x-7,20.4,p.z,26,1.4,1.1);box(amber,p.x-19,20.65,p.z,.45,.45,.45);
    box(steel,p.x-15,16.4,p.z,.12,7.5,.12);box(dark,p.x-15,12.6,p.z,3.1,.5,.75);
   }
   const end=h.at(h.end);
   for(let i=0;i<32;i++)tower(end.x-75-(i%5)*42,end.z+(Math.floor(i/5)-3)*68+(i%2)*18,19+i*3%22,24+i%13,38+i*31%93,i,false);
  }
  // the street screens on the towers (ad-screens-data.js PLACES, quarter 'highquay'): Hardwired, Plug & Play and the other street ads
  const ads=id===city&&root.VoidAdScreens?.quay&&root.VoidAdData?root.VoidAdScreens.quay({B,scene,parent:world,quality:root.VoidGraphics?.quality||'medium',quarter:'highquay'}):null;let adT=null;
  if(ads)world.onDisposeObservable.addOnce(()=>ads.dispose());
  return ()=>{const now=performance.now(),time=now*.00065;guards.forEach((g,i)=>g.look(g.yaw+.45*Math.sin(time+i*2.1)));if(ads){ads.tick(adT===null?0:Math.min(.1,Math.max(0,(now-adT)/1000)));adT=now;}};
 }
 const api={businesses,addresses,residents,homes,cargo,carrierBay,guardSolids,posts,ROBOTS,city,security,station,blocks,warehouseDoor,warehouseFloor,layout,art};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidHighQuay=api;
})(globalThis);
