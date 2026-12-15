/* MISSION APARTMENTS: game wiring (browser only). apartments.js has the data and rules, apartment-build.js the two interiors. docs/development/APARTMENTS.md.
   - The STREET DOORS: drawn in every street quarter (one batch per part: thin instances, so a quarter's doors cost about a dozen draw calls), each with its house number,
     a frame light and an ACCESS POINT beside it. They are automatic sliding doors (the owner, 19 Nov 2026): they slide into the wall when someone allowed comes near and
     back about 1.5 s after. A door is LOCKED for the player unless one of their missions has an apartment instance on it now (or a hack opened it); then the frame light is
     amber, it opens as they come close, and walking in (or E: ENTER) takes them into the hallway of that apartment's style. A few street people come out of and go into
     these doors now and then (Medium and High; their own door opens for them).
   - The HALLWAY: the open door is the mission's (amber), every other door is locked (red). Its street door goes back out to the same street door.
   - The APARTMENT: everything in it can be used (computer, utility panel, safe, vending machine, closet, lights); each use is reported to the mission engine
     (live-content.js aptUse: "Use something in apartment X" steps). Leaving goes back to the hallway, in front of the same door.
   - ACCESS POINTS: E shows "ACCESS POINT · SECURED", or runs a hack when a "Hack the access point" step is in progress (a progress bar over a scrolling screen; the
     seconds the owner set; cancelled when the player walks away if he chose so; "You need a hacking device." when the step needs one the player does not carry).
     The progress bar is deliberately a stand-in: a real minigame replaces run() later.
   Private: nobody else sees the player inside (remote-players.js: a private location has no shared room). Nothing is saved. */
(function(root){
 'use strict';
 const A=root.VoidApartments;if(!A||!A.doors||typeof document==='undefined')return;
 const N=()=>root.VoidNeoChinatown,LC=()=>root.VoidLiveContent;
 const base=document.currentScript?new URL('.',document.currentScript.src):null,url=p=>base?new URL(p,base).href:p;
 const STREET_KEY=()=>root.VoidDistrictArea?.KEY?.street||'sacramento';
 // ---- what is open for this player now ----
 let preview=null;   // the Mission Editor's "JUMP INSIDE" (a throwaway test session): {style, door, number, key, items}
 function open(){let list=[];try{list=LC()?.apartments?.()||[];}catch{}if(preview&&!list.some(a=>a.key===preview.key))list=[...list,preview];const homes=A.residenceInstances({...A.districtPair,'sable-volt':A.sable,...root.VoidHighQuay?.homes,...LC()?.env?.characters});return A.mergeResidenceInstances(list,homes.filter(h=>h.key!==preview?.key));}
 function hacked(){try{return LC()?.hackedDoors?.()||[];}catch{return [];}}
 const onDoor=id=>open().filter(a=>a.door===id);
 const playerState=()=>typeof state==='undefined'?null:state;
 const deviceModel=()=>root.VoidDeviceV1?.restore?.(playerState()?.story?.flags)?.model||'v1';
 const ruleAllows=(rule,door,slot)=>A.accessAllows(rule,playerState(),A.accessKey(door,slot),deviceModel());
 const streetAccess=a=>a.mission||a.modular||!a.streetAccess||ruleAllows(a.streetAccess,a.door);
 const allowed=id=>onDoor(id).some(streetAccess)||hacked().some(h=>h.door===id);
 function unlockedStreetDoors(homes,hacks){
  const unlocked=new Set(hacks.map(h=>h.door));
  for(const home of homes)if(streetAccess(home))unlocked.add(home.door);
  return unlocked;
 }
 const roomLocked=a=>a.residenceSlot!=null?!ruleAllows(a.apartmentAccess,a.door,a.residenceSlot):!!a.locked;
 const accessHint=a=>!a?'A keypad and an intercom; nobody answers.':a.mode==='item'?'Requires '+(root.VoidProgression?.personalItems?.[a.value]?.name||a.value)+'.':a.mode==='device'?'Requires '+a.value.toUpperCase()+'.':a.mode==='hack'?'Use the access point with a hacking device.':a.mode==='mission'?'Authorization required.':'Access denied.';
 /* Street doors IN USE for this player (the owner, 20 Nov 2026: "doors on the streets without anything placed on them shouldn't show the option to open it when walking by"):
    only these show their prompts (the door and its access point; apartments.js doorsInUse: a taken mission's apartment or location on it, from-step reached or not, a hack
    step aimed at it) or one a hack opened, or the Mission Editor's test apartment. Every other street door shows nothing: the door itself is still drawn, locked. */
 function inUse(homes=open(),hacks=hacked()){const u=new Set();try{for(const id of LC()?.doorsInUse?.()||[])u.add(id);}catch{}for(const a of homes)u.add(a.door);for(const h of hacks)u.add(h.door);for(const c of root.VoidConsumableGame?.data?.keycards||[])for(const id of c.doors||[])if(!id.includes('/'))u.add(id);return u;}
 let visit=null;   // {door (street door record), list (instances on it), inst (the one inside), slots}
 const here=()=>{try{return typeof walkingLocation!=='undefined'&&walkingLocation?.apartment?walkingLocation:null;}catch{return null;}};
 // ---- the locations ----
 for(const st of A.STYLE_IDS)for(const part of ['hall','flat'])VoidExplorationData.locations[A.keyOf(part,st)]=A.layout(part,st);
 const note=t=>{try{resumeWalking();}catch{}try{announce(t);}catch{}};
 let transition=null;const screenOff=new Set(),screenSet=new Set(),lightOff=new Set(),lightSet=new Set();   // ad screens switched off, per apartment instance, for this session
 const DW=()=>Math.round(((A.DOOR&&A.DOOR.wait)||.62)*1000);   // the shared door timing (apartments.js DOOR): the door is open before the fade
 // every pass through a door: a short black fade over the game's silent load (no "Preparing" card), the doorway showing the next place first (door-views.js)
 function go(key,opts){
  if(transition)return transition;
  const V=root.VoidDoorViews;
  transition=Promise.resolve().then(()=>V?.pass?V.pass(()=>enterWalking(key,{...opts,silent:true})):enterWalking(key,opts))
   .finally(()=>{transition=null;});
  return transition;
 }
 async function enterHall(door,list,at){list=(list||[]).filter(a=>!a.modular);const style=(list[0]&&list[0].style)||door.style,slots=A.slotsFor(list,style);visit={door,list,inst:null,slots};
  const def=A.layout('hall',style);def.open=list.map(a=>({slot:slots[a.key],number:a.number,key:a.key,locked:roomLocked(a),id:a.id,mission:a.mission}));def.street=door.id;
  const GH=A.geo(style);for(const sl of GH.HALL.slots){const o=def.open.find(x=>x.slot===sl.i),w=A.world([sl.x-.75,1.4,sl.z>0?(GH.container?.55:.62):(GH.container?-.55:-.62)]);def.interactions.push({id:'hall-ap-'+sl.i,label:'ACCESS POINT',position:w,action:'apt-ap',ap:o?o.id+'/hall':'hall-slot-'+sl.i,mission:o?o.mission:null,range:1.0});}
  if(at&&Array.isArray(at.spawn)){def.spawn=at.spawn.slice();def.yaw=at.yaw;}   // at: where he comes out (in front of the apartment's door), so the fade lifts on the right view
  VoidExplorationData.locations[A.keyOf('hall',style)]=def;await go(A.keyOf('hall',style),{beforeReveal:()=>root.VoidEncounterGame?.prepareVisitRoom?.(def)});}
 async function enterFlat(inst,onEntered){const def=A.layout('flat',inst.style,{items:inst.items,visit:inst.mission?null:inst.id});def.inst=inst.key;
  if(inst.id==='no-strings'||(inst.door==='apt-road-n-27'&&inst.residenceSlot===1))def.musicStyle='low-quay-city';
  def.items=inst.items;def.residents=inst.residents||[];if(inst.mission)def.apt={mission:inst.mission,id:inst.id};def.door=inst.door;def.screenOff=screenSet.has(inst.key)?screenOff.has(inst.key):inst.screenOff===true;def.lightsOff=lightSet.has(inst.key)?lightOff.has(inst.key):inst.lightsOff===true;if(inst.mission)def.interactions.push({id:'apt-ap',label:'ACCESS POINT',position:(()=>{const ap=A.geo(inst.style).AP;return A.world([ap.x,1.4,ap.z+.45]);})(),action:'apt-ap',ap:inst.id+'/entry',mission:inst.mission,range:1.0});VoidExplorationData.locations[A.keyOf('flat',inst.style)]=def;visit={...(visit||{}),inst};await go(A.keyOf('flat',inst.style),{onEntered,beforeReveal:async()=>{await root.VoidEncounterGame?.prepareVisitRoom?.(def);await root.VoidEncounterGame?.prepareApartment?.(inst.key);}});}
 async function backToHall(){const v=visit;if(!v||!v.door){return backToStreet();}const slot=v.inst?v.slots?.[v.inst.key]:0;const style=(v.list[0]&&v.list[0].style)||v.door.style;await enterHall(v.door,v.list.length?v.list:[],A.hallFront(slot||0,style));}
 // at: {spawn, yaw} to come out somewhere else than the street door (the hallway's window: the foot of the building's fire escape, ncz-backalleys-integration.js)
 async function backToStreet(at){
  const leaving=visit,scene=here();
  // The hallway can accept input while the incoming door fade is finishing.
  if(transition)await transition;
  if(visit!==leaving||here()!==scene||transition)return;
  const door=leaving?.door,opts={};
  const local=door&&['low-quay','high-quay'].includes(door.quarter);
  if(door){
   if(!local){opts.quarter=at?.quarter||door.quarter;opts.checkpointArrival=true;}
   opts.spawn=Array.isArray(at?.spawn)?at.spawn.slice():[door.front[0],1.7,door.front[1]];
   opts.yaw=Array.isArray(at?.spawn)?at.yaw:Math.atan2(-door.n[0],-door.n[1]);
  }
  await go(local?door.scene:STREET_KEY(),opts);
  if(visit===leaving&&!here())visit=null;
 }
 // ---- street doors: the layout's prompts (two per door: the door, its access point) ----
 const apPos=d=>{const t=d.n[0]?[0,1]:[1,0];return [d.x+t[0]*.85-d.n[0]*(.12+(d.reach||0)),d.z+t[1]*.85-d.n[1]*(.12+(d.reach||0))];};
 function streetPrompts(q){const used=inUse();return A.doorsIn(q).flatMap(d=>{const ap=apPos(d);return [{id:'aptdoor-'+d.id,label:d.name.toUpperCase()+' · LOCKED',position:[d.x-d.n[0]*(.55+(d.reach||0)),1.7,d.z-d.n[1]*(.55+(d.reach||0))],action:'apt-door',door:d.id,range:1.6},
  {id:'aptap-'+d.id,label:'ACCESS POINT',position:[ap[0]-d.n[0]*.3,1.5,ap[1]-d.n[1]*.3],action:'apt-ap',ap:d.id,range:1.1}].map(it=>({...it,hidden:!used.has(d.id)}));});}
 const hqStreet=root.VoidExplorationData?.locations?.[root.VoidHighQuay?.city];
 if(hqStreet)hqStreet.interactions.push(...streetPrompts('high-quay'));
 {const NC=N();if(NC&&NC.layout&&!NC.layout.apartments){const orig=NC.layout;NC.layout=function(area,quarter){const l=orig.apply(this,arguments);if(area==='street'&&l&&l.quarter)l.interactions=[...l.interactions,...streetPrompts(l.quarter)];return l;};NC.layout.apartments=true;}}
 // the labels follow the player's missions (twice a second)
 setInterval(()=>{try{const wl=typeof walkingLocation!=='undefined'?walkingLocation:null;if(!wl)return;
   if((wl.area==='street'&&wl.id==='neochinatown')||wl.planet==='low-quay'||wl.id===root.VoidHighQuay?.city){const homes=open(),hacks=hacked(),used=inUse(homes,hacks);
    const unlocked=unlockedStreetDoors(homes,hacks);
    for(const it of wl.interactions){if(it.action==='apt-door'){const d=A.door(it.door);if(!d)continue;it.label=unlocked.has(d.id)?'ENTER · '+d.name.toUpperCase():d.name.toUpperCase()+' · LOCKED';it.hidden=!used.has(d.id)&&!root.VoidConsumableGame?.data?.keycards?.some(c=>c.discoverable===false);}
    else if(it.action==='apt-ap'&&/^aptap-/.test(it.id||''))it.hidden=!used.has(it.ap);}}
   else if(wl.apartment&&wl.part==='hall'){const op=new Map((wl.open||[]).map(o=>[o.slot,o]));for(const o of op.values()){const a=(visit?.list||[]).find(x=>x.key===o.key);if(a?.residenceSlot!=null){o.locked=roomLocked(a);root.VoidBabylon?.zone?.doors?.find(d=>d.slot===o.slot)?.set?.({locked:o.locked});}}for(const it of wl.interactions)if(it.action==='apt-hall-door'){const o=op.get(it.slot),num=o&&o.number||A.slotNumber(it.slot,wl.style);it.label=o?(o.locked?'APARTMENT '+num+' · LOCKED (ACCESS POINT)':'ENTER APARTMENT '+num):'APARTMENT '+num+' · LOCKED';}}
   else if(wl.apartment&&wl.part==='flat'){for(const it of wl.interactions){if(it.object==='lights')it.label='LIGHTS · '+(root.VoidBabylon?.zone?.lightsOn===false?'ON':'OFF');if(it.object==='screen')it.label='TURN SCREEN '+(root.VoidBabylon?.zone?.interactive?.screen?.open===false?'ON':'OFF');}}}catch{}},500);
 // ---- the street doors in 3D (thin instances), their lights and the people who use them ----
 function streetDoors({scene,parent,quality,quarter,instance,elevation=0}){
  const B=root.BABYLON,list=A.doorsIn(quarter);if(!list.length||!B)return null;const own=[],low=quality==='low';
  const tex=f=>{const t=new B.Texture(url('assets/textures/'+f),scene,false,true);t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;own.push(t);return t;};
  const P=(n,c,o={})=>{const m=new B.PBRMaterial('aptst-'+n,scene);m.albedoColor=B.Color3.FromHexString(c);m.roughness=o.r??.6;m.metallic=o.m??.4;m.usePhysicalLightFalloff=quarter==='high-quay';if(o.t)m.albedoTexture=tex(o.t);if(o.nrm&&!low)m.bumpTexture=tex(o.nrm);m.maxSimultaneousLights=8;own.push(m);return m;};
  const G=(n,c,k=1)=>{const m=new B.StandardMaterial('aptst-'+n,scene);m.disableLighting=true;m.emissiveColor=B.Color3.FromHexString(c).scale(k);m.diffuseColor=B.Color3.Black();m.specularColor=B.Color3.Black();own.push(m);return m;};
  const slabMat={office:P('slab-o','#1a2026',{t:'district-interior/kit_glass_color.jpg',r:.12,m:.6}),commercial:P('slab-c','#4a4c4e',{t:'district-interior/kit_metal_color.jpg',nrm:'district-interior/kit_metal_normal.jpg',r:.5,m:.75}),rundown:P('slab-r','#6a5e52',{t:'ncz/metal-leaks-color.jpg',nrm:'ncz/metal-leaks-normal.jpg',r:.55,m:.6}),normal:P('slab-n','#434951',{t:'district-interior/kit_gunmetal_color.jpg',r:.45,m:.7}),luxury:P('slab-l','#2a211a',{r:.35,m:.2})};
  if(quarter==='low-quay'){
   // The shared metal textures are already dark. Neutral tints let the hood
   // downlight pick up the brushed finish without lighting the door itself.
   slabMat.normal.albedoColor=B.Color3.FromHexString('#abb4c1');
   slabMat.normal.metallic=.33;
   slabMat.rundown.albedoColor=B.Color3.FromHexString('#b7a497');
   slabMat.rundown.metallic=.34;
  }
  const frame=P('frame','#2a2c30',{r:.5,m:.7}),surround=P('surround','#4a4c50',{t:'ncz/concrete-old-color.jpg',nrm:'ncz/concrete-old-normal.jpg',r:.9,m:0}),dark=G('recess','#030304'),panel=P('ap','#1d2024',{r:.4,m:.8}),screen=G('ap-screen','#2a8fb0',1.0);
  const lamp={locked:G('red','#ff2a2a',1.1),mine:G('amber','#ffb347',1.1),open:G('green','#39ff9c',1.1)};
  const unit=(name,mat,w,h,d)=>{const m=B.MeshBuilder.CreateBox('aptst-'+name,{width:w,height:h,depth:d},scene);m.material=mat;m.parent=parent;m.isPickable=false;m.alwaysSelectAsActiveMesh=true;own.push(m);return m;};
  const SLAB={rundown:'rundown',normal:'normal',luxury:'luxury','container-rundown':'rundown','container-regular':'normal',office:'office',commercial:'commercial'};
  const M=B.Matrix,Q=B.Quaternion,V=B.Vector3;const mat=(x,y,z,ry,s=[1,1,1])=>M.Compose(new V(...s),Q.RotationYawPitchRoll(ry,0,0),new V(x,y,z));
  const slab={rundown:unit('slab-r',slabMat.rundown,1,2.15,.05),normal:unit('slab-n',slabMat.normal,1,2.15,.05),luxury:unit('slab-l',slabMat.luxury,1,2.15,.05),office:unit('slab-o',slabMat.office,1,2.15,.05),commercial:unit('slab-c',slabMat.commercial,1,2.15,.05)},lampM={locked:unit('lamp-red',lamp.locked,.7,.035,.03),mine:unit('lamp-amber',lamp.mine,.7,.035,.03),open:unit('lamp-green',lamp.open,.7,.035,.03)};
  // behind each door, the place it leads to (door-views.js): its hallway, or the first room of a module location placed on it now
  const DV=root.VoidDoorViews,viewCache=DV?DV.cache(B,scene,own):null,views={};
  const viewKey=d=>{if(!DV)return 'dark';try{const loc=open().find(a=>a.door===d.id&&a.modular&&a.loc);if(loc){const MM=root.VoidModules,e=MM.parseRef(loc.loc.entry),m=e&&(loc.loc.modules||[]).find(x=>x.id===e.mod),t=m&&MM.TYPES[m.type];if(t&&t.legacy)return DV.housing('hall',t.legacy.style);if(t)return DV.mod(t.style);}
   const inst=open().find(a=>a.door===d.id);if(d.family==='office')return DV.mod('corp');if(d.family==='commercial')return DV.mod('back');return DV.housing('hall',(inst&&inst.style)||d.style);}catch{return DV.housing('hall',d.style);}};
  const jamb=unit('jamb',frame,.09,2.27,.16),head=unit('head',frame,1.18,.1,.16),fill=unit('fill',surround,.16,3.1,.1),over=unit('over',surround,1.5,.86,.1),rec=unit('recess',dark,1.05,2.2,.02),apBox=unit('ap',panel,.2,.32,.05),apScr=unit('ap-scr',screen,.13,.09,.01);
  // number plates: one atlas, one merged mesh
  const nt=new B.DynamicTexture('aptst-numbers',{width:2048,height:64},scene,true);own.push(nt);const g=nt.getContext(),cw=2048/Math.max(1,list.length);g.fillStyle='#0d0d0f';g.fillRect(0,0,2048,64);g.fillStyle='#e7e1d4';g.font='bold 52px monospace';g.textAlign='center';g.textBaseline='middle';list.forEach((d,i)=>g.fillText(String(d.number),i*cw+cw/2,34));nt.update();
  const nm=new B.StandardMaterial('aptst-num',scene);nm.diffuseTexture=nt;nm.emissiveTexture=nt;nm.emissiveColor=new B.Color3(.55,.55,.55);nm.disableLighting=true;own.push(nm);const plates=[];
  const doors=[],light={};
  list.forEach((d,i)=>{const ry=d.ry,n=d.n,t=n[0]?[0,1]:[1,0],P0=(a,b,c)=>[d.x+t[0]*a-n[0]*c,b+elevation,d.z+t[1]*a-n[1]*c];   // a: along the wall, b: height, c: out into the street
   const add=(mesh,a,b,c,s)=>{const p=P0(a,b,c);return mesh.thinInstanceAdd(mat(p[0],p[1],p[2],ry,s),false);};
   add(jamb,-.545,1.135,.11);add(jamb,.545,1.135,.11);add(head,0,2.3,.11);if(d.family!=='container'&&d.family!=='office'&&d.family!=='commercial'){add(fill,-.67,1.55,.05);add(fill,.67,1.55,.05);add(over,0,2.78,.05);}   // a container door is cut into the steel: no shopfront filleradd(rec,0,1.1,.035);
   const ai=add(apBox,.85,1.35,.12),si=add(apScr,.85,1.42,.15);
   const li={};for(const k of Object.keys(lampM))li[k]=add(lampM[k],0,2.37,.2,[1,1,1]);
   {const k=viewKey(d);if(!views[k]){const m=B.MeshBuilder.CreatePlane('aptst-view-'+k,{width:1.05,height:2.2},scene);m.material=viewCache?viewCache.get(k):dark;m.parent=parent;m.isPickable=false;m.alwaysSelectAsActiveMesh=true;own.push(m);views[k]=m;}add(views[k],0,1.1,.03);}   // the place behind the door, seen as it slides open (door-views.js)
   const sk=SLAB[d.style]||'normal',si2=add(slab[sk],0,1.075,.08);const ld={};for(const k of Object.keys(lampM))ld[k]=add(lampM[k],.85,1.25,.15,[.08,1,1]);   // the access point's LED
   const pl=B.MeshBuilder.CreatePlane('aptst-plate',{width:.44,height:.15,frontUVs:new B.Vector4(i/list.length,0,(i+1)/list.length,1),backUVs:new B.Vector4(i/list.length,0,(i+1)/list.length,1),sideOrientation:B.Mesh.DOUBLESIDE},scene);
   const pp=P0(-.85,1.62,.11);pl.position.set(pp[0],pp[1],pp[2]);pl.rotation.y=ry;plates.push(pl);
   const s=A.slider({mesh:{position:new V(0,0,0)},dir:[t[0],t[1]],dist:1.02,locked:true});s.door=d;s.slab=si2;s.style=sk;s.lamps=li;s.leds=ld;s.P0=P0;doors.push(s);});
  const plateMesh=B.Mesh.MergeMeshes(plates,true,true);if(plateMesh){plateMesh.material=nm;plateMesh.parent=parent;plateMesh.isPickable=false;own.push(plateMesh);}
  for(const m of [jamb,head,fill,over,rec,apBox,apScr,...Object.values(slab),...Object.values(lampM),...Object.values(views)]){
   // add() batches matrices without a GPU upload. The slider tick only flushes
   // slabs and indicators, leaving the static frames and readers out of place.
   if(quarter==='high-quay'||quarter==='low-quay'){
    if(!m.thinInstanceCount){m.setEnabled(false);continue;}
    m.thinInstanceBufferUpdated('matrix');
   }
   m.thinInstanceRefreshBoundingInfo?.(false);if(!elevation)m.freezeWorldMatrix();}
  const hide=[0,0,0];
  function show(s,state){for(const k of Object.keys(lampM)){const p=s.P0(0,2.37,.2);lampM[k].thinInstanceSetMatrixAt(s.lamps[k],mat(p[0],p[1],p[2],s.door.ry,k===state?[1,1,1]:hide),false);const q=s.P0(.85,1.25,.15);lampM[k].thinInstanceSetMatrixAt(s.leds[k],mat(q[0],q[1],q[2],s.door.ry,k===(state==='open'?'open':state)?[.08,1,1]:hide),false);}dirty=true;}
  let dirty=true,clock=0,check=0;
  // the people who live here: a few figures walk out of one door and into another (Medium: 2, High: 4; none on Low)
  const residents=[],R=root.VoidCrowd,count=low||!instance||!R?0:quality==='high'||quality==='ultra'?4:2;let rs=quarter.length*7919;const rnd=()=>((rs=rs*16807%2147483647)-1)/2147483646;
  const pairs=[];for(const a of list)for(const b of list)if(a!==b&&a.street===b.street&&a.side===b.side){const k=Math.hypot(a.x-b.x,a.z-b.z);if(k>6&&k<40)pairs.push([a,b]);}
  for(let i=0;i<count&&pairs.length;i++)residents.push({id:'resident-'+quarter+'-'+i,wait:3+rnd()*15,node:null,anim:null,phase:'away'});
  const doorOf=new Map(doors.map(s=>[s.door.id,s]));
  function resTick(r,dt){if(r.phase==='away'){r.wait-=dt;if(r.wait>0)return;const [a,b]=pairs[Math.floor(rnd()*pairs.length)];r.from=a;r.to=b;
    if(!r.node){const looks=R.orderAt?.(a.x,a.z,quarter,r.id)||[];for(const l of looks){const nd=instance('crowd:'+l,parent);if(nd){r.node=nd;R.dress?.(nd,l,r.id);r.anim=R.animate?.(nd,l,'walk');break;}}if(!r.node){r.wait=5;return;}}
    r.path=[[a.x+a.n[0]*.25,a.z+a.n[1]*.25],[a.front[0],a.front[1]],[b.front[0],b.front[1]],[b.x+b.n[0]*.25,b.z+b.n[1]*.25]];r.leg=0;r.k=0;r.phase='walk';r.node.position.set(r.path[0][0],0,r.path[0][1]);r.node.setEnabled(true);r.anim?.play?.('walk');return;}
   const [p,q]=[r.path[r.leg],r.path[r.leg+1]],L=Math.hypot(q[0]-p[0],q[1]-p[1])||.01;r.k+=dt*1.3/L;const x=p[0]+(q[0]-p[0])*Math.min(1,r.k),z=p[1]+(q[1]-p[1])*Math.min(1,r.k);r.node.position.set(x,0,z);r.node.rotation.y=Math.atan2(q[0]-p[0],q[1]-p[1]);
   for(const id of [r.from.id,r.to.id]){const s=doorOf.get(id),dd=Math.hypot(s.door.x-x,s.door.z-z);if(dd<2.2)s.nearNpc=clock;}
   if(r.k>=1){r.leg++;r.k=0;if(r.leg>=r.path.length-1){r.phase='away';r.wait=12+rnd()*30;r.node.setEnabled(false);}}}
  let pickupScene=null,pickupDoor=null,pickupUser=null,nextPoll=0,polling=false,disposed=false;
  const pickups=new Map();
  function clearPickups(){
   if(pickupScene)pickupScene.interactions=pickupScene.interactions.filter(it=>!pickups.has(it.id));
   for(const mesh of pickups.values())mesh.dispose();
   pickups.clear();
  }
  function placePickups(cards,d,wl){
   clearPickups();
   for(const [i,c] of cards.entries()){
    const id='keycard-'+c.id,x=d.front[0]+(i%4)*.15,z=d.front[1]+Math.floor(i/4)*.11;
    const mesh=B.MeshBuilder.CreateBox(id,{width:.13,depth:.085,height:.012},scene);
    mesh.parent=parent;mesh.position.set(x,.035,z);mesh.isPickable=false;
    mesh.material=cardMaterial||(cardMaterial=P('keycard','#71f4e1',{r:.35,m:.25}));
    mesh.material.emissiveColor=B.Color3.FromHexString('#247a6e');
    pickups.set(id,mesh);
    wl.interactions.push({id,action:'apt-keycard-pickup',card:c.id,door:d.id,label:'PICK UP · '+c.name,position:[x,.15,z],range:1.8});
   }
  }
  let cardMaterial;
  const npcChecks=new Map();
  function checkNpcDoors(){
   if(!root.VoidAccount?.user?.uid||typeof walkingLocation==='undefined'||walkingLocation?.quarter!==quarter)return;
   for(const item of walkingLocation.interactions||[]){
    const npc=item.character||item.npc,pos=item.position;
    if(typeof npc!=='string'||!Array.isArray(pos)||item.hidden)continue;
    const door=A.nearestDoor(pos[0],pos[2],2.5),state=door&&doorOf.get(door.id);
    if(!state)continue;
    const key=npc+'/'+door.id,previous=npcChecks.get(key);
    if(previous&&previous.until>clock){if(previous.allowed)state.nearNpc=clock;continue;}
    const check={allowed:false,until:clock+12};npcChecks.set(key,check);
    root.VoidConsumableGame?.request('keycards/npc-access',{npc,door:door.id}).then(answer=>{
     if(!disposed&&answer.allowed===true)check.allowed=true;
    }).catch(()=>{});
   }
  }
  function updatePickups(p){
   const wl=typeof walkingLocation==='undefined'?null:walkingLocation;
   const uid=root.VoidAccount?.user?.uid;
   const d=p&&wl?.area==='street'&&wl.quarter===quarter&&uid&&!root.VoidDevTest?.active?A.nearestDoor(p.x,p.z,5):null;
   if(pickupDoor!==d?.id||pickupScene!==wl||pickupUser!==uid){
    clearPickups();pickupDoor=d?.id;pickupScene=wl;pickupUser=uid;nextPoll=0;
   }
   if(!d||polling||clock<nextPoll||!root.VoidConsumableGame)return;
   nextPoll=clock+12;polling=true;
   root.VoidConsumableGame.request('keycards/drops/'+encodeURIComponent(d.id)).then(result=>{
    if(disposed||walkingLocation!==wl||pickupDoor!==d.id||root.VoidAccount?.user?.uid!==uid)return;
    const cards=result.cards||[];
    if(cards.length===pickups.size&&cards.every(c=>pickups.has('keycard-'+c.id)))return;
    placePickups(cards,d,wl);
   }).catch(()=>{}).finally(()=>{polling=false;});
  }
  function tick(dt){clock+=dt;const p=typeof walker!=='undefined'?walker:null;check-=dt;
   if(check<=0){check=.5;updatePickups(p);checkNpcDoors();const mine=unlockedStreetDoors(open(),hacked());for(const s of doors){const ok=mine.has(s.door.id);s.locked=!ok&&!(clock-(s.nearNpc??-9)<1.6);s.mine=ok;}}
   for(const r of residents)try{resTick(r,dt);}catch{}
   for(const s of doors){const npc=clock-(s.nearNpc??-9)<1.6;if(npc)s.locked=false;let near=npc;if(p&&s.mine){const dx=s.door.x-p.x,dz=s.door.z-p.z;near=near||dx*dx+dz*dz<3.2+(s.door.reach||0)*2.6;}s.near(near);const t0=s.t;s.tick(dt);
    const state=s.t>.02?'open':s.mine?'mine':'locked';if(state!==s.shown){s.shown=state;show(s,state);}
    if(s.t!==t0){const k=s.t<.5?2*s.t*s.t:1-Math.pow(-2*s.t+2,2)/2,q=s.P0(k*1.02,1.075,.08);slab[s.style].thinInstanceSetMatrixAt(s.slab,mat(q[0],q[1],q[2],s.door.ry),false);dirty=true;}
    // walking into an open door takes the player in
    if(p&&s.mine&&s.t>.9&&mode==='walking'&&!transition){const dx=s.door.x-p.x,dz=s.door.z-p.z,rr=.6+(s.door.reach||0);if(dx*dx+dz*dz<rr*rr)enterDoor(s.door.id);}}
   if(dirty){dirty=false;for(const m of [...Object.values(slab),...Object.values(lampM)])m.thinInstanceBufferUpdated('matrix');}}
  for(const s of doors){s.shown='locked';show(s,'locked');}
  return {tick,doors,visitorPassage(id){const door=doorOf.get(id);if(door)door.nearNpc=clock;},draws:()=>12,dispose(){disposed=true;clearPickups();for(const r of residents)r.node?.dispose?.(false,false);for(const x of own)try{x.dispose();}catch{}},forceOpen(id){const s=doorOf.get(id);if(s){s.locked=false;s.force(1);}},residents};}
 {const NC=N();if(NC&&NC.build&&!NC.build.apartments){const orig=NC.build;NC.build=function(args){const h=orig.apply(this,arguments);try{if(args&&args.area==='street'&&h&&h.quarter){const sd=streetDoors({...args,quarter:h.quarter});if(sd){h.aptDoors=sd;const t=h.tick,d=h.dispose;let last=null;
   h.tick=function(time){const r=t.apply(this,arguments);const dt=last===null?0:Math.min(.1,Math.max(0,time-last));last=time;try{sd.tick(dt);}catch(e){console.warn('[apartments]',e);}return r;};h.dispose=function(){try{sd.dispose();}catch{}return d.apply(this,arguments);};}}}catch(e){console.warn('[apartments] street doors',e);}return h;};NC.build.apartments=true;}}
 // ---- going in and out ----
 async function presentCard(door){
  if(root.VoidDevTest?.active&&root.VoidEncounterGame?.privateSession)return root.VoidEncounterGame.testAccess(door);
  const shop=root.VoidConsumableGame,uid=root.VoidAccount?.user?.uid;
  if(!uid||!shop)return false;
  try{
   const held=shop.data||await shop.refresh();
   if(!held?.keycards?.some(c=>c.discoverable===false||c.doors?.includes(door)))return false;
   const result=await shop.request('keycards/access',{door});
   return uid===root.VoidAccount?.user?.uid&&result.allowed===true;
  }catch{return false;}
 }
 async function enterDoor(id){const d=A.door(id);if(!d||transition)return;const list=onDoor(id),scene=walkingLocation;if(!allowed(id)&&!await presentCard(id)){note(d.name.toUpperCase()+': locked. '+accessHint(list.find(a=>a.streetAccess)?.streetAccess));return;}
  if(transition||walkingLocation!==scene)return;
  let was=1;try{const h=d.quarter==='high-quay'?root.VoidHighQuay?.apartmentDoors:d.quarter==='low-quay'?root.VoidLowQuay?.live?.aptDoors:root.VoidBabylon?.district?.aptDoors;was=h?.doors?.find(s=>s.door.id===id)?.t??0;h?.forceOpen(id);}catch{}if(was<.9)await new Promise(r=>setTimeout(r,DW()));
  const loc=list.find(a=>a.modular);if(loc&&root.VoidModules?.enter){await root.VoidModules.enter(d,loc);return;}   // a location built from modules (modules.js, module-integration.js)
  await enterHall(d,list);}
 // ---- the hack (a stand-in for a later minigame): a progress bar over a scrolling screen ----
 let hacking=null;
 const css=document.createElement('style');css.textContent=`
 #apt-hack{position:fixed;left:50%;bottom:clamp(128px,22vh,260px);transform:translateX(-50%);z-index:55;width:min(400px,80vw);box-sizing:border-box;padding:10px 15px 13px;background:#051417f5;border:1px solid #448c83;border-left:3px solid #63ffcf;font:600 12px/1.35 ui-monospace,Consolas,monospace;color:#b4dbd3;pointer-events:none}
 #apt-hack[hidden]{display:none}
 #apt-hack .connection{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:9px}
 #apt-hack b{color:#effffb;letter-spacing:.1em}
 #apt-hack .remaining{flex:none;font-size:23px;line-height:1.2;color:#63ffcf;font-variant-numeric:tabular-nums}
 #apt-hack .bar{height:5px;background:#17403b;overflow:hidden}
 #apt-hack .bar i{display:block;height:100%;width:0;background:#63ffcf}
 @media(max-height:600px){#apt-hack{bottom:20vh;padding:6px 12px}#apt-hack .connection{margin-bottom:4px}}
 `;document.head.append(css);
 const hud=document.createElement('div');hud.id='apt-hack';hud.hidden=true;hud.setAttribute('role','status');
 hud.innerHTML='<div class="connection"><div><b>ACCESS POINT</b><div class="advice"></div></div><span class="remaining" role="timer" aria-label="Time remaining"></span></div><div class="bar"><i></i></div>';document.body.append(hud);
 function run(job,pos,range=1.8){
  const attempt=hacking={job,pos,t:0},owner=playerState(),scene=typeof walkingLocation==='undefined'?null:walkingLocation;
  const timer=hud.querySelector('.remaining'),bar=hud.querySelector('i');
  hud.querySelector('.advice').textContent=job.stay?'Stay near the panel':'Connecting…';
  function paint(){
   const left=Math.ceil(Math.max(0,job.hold-attempt.t)),text=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');
   if(timer.textContent!==text)timer.textContent=text;
   bar.style.width=Math.min(100,attempt.t/job.hold*100)+'%';
  }
  paint();hud.hidden=false;
  // An authored hold is elapsed active seconds, not a count of rendered frames or interval callbacks.
  const active=()=>!document.hidden&&typeof mode!=='undefined'&&mode==='walking';
  let last=performance.now(),wasActive=active();
  const resetClock=()=>{last=performance.now();wasActive=active();};
  document.addEventListener('visibilitychange',resetClock);
  const id=setInterval(()=>{
   if(hacking!==attempt){attempt.stop();return;}
   if(!owner||playerState()!==owner){end(false,'Connection lost: session changed.');return;}
   if(job.stay&&(typeof walker==='undefined'||!walker||typeof walkingLocation==='undefined'||walkingLocation!==scene||Math.hypot(walker.x-pos[0],walker.z-pos[2])>range)){end(false,'Connection lost: you walked away from the access point. Go back and press E at it to try again.');return;}
   const now=performance.now(),on=active(),dt=wasActive&&on?Math.max(0,now-last):0;last=now;wasActive=on;
   if(!on)return;
   attempt.ms=(attempt.ms||0)+dt;attempt.t=Math.min(job.hold,attempt.ms/1000);
   paint();
   if(attempt.t>=job.hold)end(true);
  },80);
  attempt.stop=()=>{clearInterval(id);document.removeEventListener('visibilitychange',resetClock);};
 }
 function end(ok,why){const attempt=hacking,job=attempt&&attempt.job;hacking=null;attempt?.stop?.();hud.hidden=true;if(!job)return;if(!ok){try{announce(why||'Hack cancelled.');}catch{}return;}
  if(job.residenceKey){const f=playerState()?.story?.flags;if(f){f[job.residenceKey]=true;try{save();}catch{}}try{announce('ACCESS POINT: bypassed. The door is open to you.');}catch{}return;}
  let r=null;try{r=LC()?.hack?.(job);}catch{}
  try{const wl=here(),z=root.VoidBabylon?.zone;if(wl&&wl.part==='hall'&&job.unlock)for(const o of wl.open||[])if(o.id+'/hall'===job.ap&&o.mission===job.mission){o.locked=false;z?.doors?.find(d=>d.slot===o.slot)?.set?.({locked:false});}
   z?.accessPoint?.(job.ap,'open');}catch{}try{announce('ACCESS POINT: bypassed.'+(job.unlock?' The door is open to you.':''));}catch{}}
 function useAP(item){const ap=item.ap;const wl=here(),mission=wl&&wl.apt?wl.apt.mission:item.mission||null;let jobs=[];try{jobs=LC()?.hacks?.()||[];}catch{}
  let job=jobs.find(j=>j.ap===ap&&(!/\//.test(ap)||!mission||j.mission===mission));if(!job){const room=wl?.part==='hall'?(visit?.list||[]).find(a=>ap===a.id+'/hall'&&a.residenceSlot!=null):null,home=room||(!wl?onDoor(ap).find(a=>a.streetAccess):null),rule=room?.apartmentAccess||home?.streetAccess;if(home&&rule?.mode==='hack'&&!ruleAllows(rule,home.door,room?.residenceSlot))job={residenceKey:A.accessKey(home.door,room?.residenceSlot),needs:'hacking-device',hold:4,stay:true,unlock:true};}if(!job){// already bypassed in a mission in progress (Awakening QA 20 Nov 2026: E at No. 31's panel after the hack said SECURED)
   const by=(()=>{try{const recs=state.universe.missions||{};return (LC()?.env?.trees||[]).some(t=>(t.missions||[]).some(m=>{const r=recs[m.id];return r&&r.acquired&&!r.completed&&(m.objectives||[]).some(o=>o.kind==='hack'&&o.ap===ap&&(r.objectives||{})[o.id]===true);}));}catch{return false;}})();
   note(by?'ACCESS POINT · BYPASSED. The door is open to you.':'ACCESS POINT · SECURED. A card reader, a keypad and a small status screen.');return;}
  if(job.needs){const has=(state?.progression?.personal?.items||[]).includes(job.needs);if(!has){const nm=(root.VoidProgression?.personalItems?.[job.needs]?.name||job.needs).toLowerCase();note('You need a'+(/^[aeiou]/.test(nm)?'n ':' ')+nm+'.');return;}}
  if(hacking){note('Already connected.');return;}try{resumeWalking();}catch{}run(job,item.position,Math.max(1.8,item.range||0));}
 // ---- interactions ----
 const wait=setInterval(()=>{if(typeof VoidInteractions==='undefined'||!VoidInteractions.register||typeof announce==='undefined')return;clearInterval(wait);start();},300);
 function start(){const R=(a,f)=>VoidInteractions.register(a,f);
  R('apt-door',({item})=>{try{resumeWalking();}catch{}enterDoor(item.door);});
  R('apt-keycard-pickup',async({item})=>{
   if(root.VoidDevTest?.active||typeof walker==='undefined')return;
   const position=A.pickupPosition(walkingLocation,walker,item.door);
   if(!position||Math.hypot(walker.x-item.position[0],walker.z-item.position[2])>item.range)return;
   try{
    item.nonce||=crypto.randomUUID();
    await root.VoidConsumableGame.request('keycards/move',{action:'pickup',card:item.card,door:item.door,position,nonce:item.nonce});
    item.hidden=true;await root.VoidConsumableGame.refresh();note('Keycard added to inventory.');
   }catch(e){note(e.message||'Could not pick up this keycard.');}
  });
  R('apt-ap',({item})=>useAP(item));
  R('apt-hall-exit',()=>{try{resumeWalking();}catch{}backToStreet();});
  R('apt-hall-door',async({item})=>{
   const wl=here(),v=visit;if(!wl||!v?.door)return;
   const o=(wl.open||[]).find(x=>x.slot===item.slot);
   const home=o&&v.list.find(x=>x.key===o.key&&x.residenceSlot!=null);
   const target=A.residenceKey(v.door.id,item.slot);
   const number=A.slotNumber(item.slot,wl.style);
   if((!o||(home?roomLocked(home):o.locked))&&!await presentCard(target)){
    note('APARTMENT '+number+': locked. '+(home?accessHint(home.apartmentAccess):''));return;
   }
   if(here()!==wl||visit!==v||transition)return;
   const inst=o?(v.list.find(a=>a.key===o.key)||open().find(a=>a.key===o.key)):
    {key:target,id:'residence-'+item.slot,door:v.door.id,style:wl.style,residenceSlot:item.slot,number,items:[],residents:[]};
   if(!inst){note('Locked.');return;}
   v.slots[inst.key]=item.slot;
   try{resumeWalking();}catch{}const z=root.VoidBabylon?.zone;const d=z?.doors?.find(x=>x.slot===item.slot);d?.force?.(1);setTimeout(()=>enterFlat(inst),(d?.t??0)>.9?0:DW());});
  R('apt-exit',()=>{try{resumeWalking();}catch{}const z=root.VoidBabylon?.zone;const d=z?.doors?.find(x=>x.id==='entry');d?.force?.(1);setTimeout(()=>backToHall(),(d?.t??0)>.9?0:DW());});
  R('apt-item',({item})=>{const wl=here(),it=(wl?.items||[])[item.index];note(it?(it.type==='mission-item'?'MISSION ITEM: ':it.type==='loot'?'LOOT: ':it.type==='note'?'NOTE: ':'')+it.label+' (placed for this mission; picking things up comes later).':'Nothing here.');});
  const TEXT={
   computer:{rundown:'COMPUTER: a cracked screen on a bootleg OS. Borrowed signal, an empty wallet, a mail client that has not synced in weeks.',normal:'COMPUTER: HomeOS asks for a passcode. Three unread messages, rent due in four days.',luxury:'COMPUTER: a secure home node, locked behind a biometric reader. The concierge service is online.'},
   safe:{rundown:'SAFE: a cheap floor safe, bolted down. Locked.',normal:'SAFE: a keypad safe. Locked.',luxury:'SAFE: a heavy biometric safe. Locked.'},
   closet:{rundown:'CLOSET: worn jackets, a box of cables, boots by the door.',normal:'CLOSET: work clothes, a rain shell, storage boxes on the shelf.',luxury:'CLOSET: tailored coats, a shoe rack, boxes with designer labels.'},
   panel:'UTILITY PANEL: breakers, a junction block and a data port. Nothing to do here yet.'};
  R('apt-use',({item})=>{const wl=here(),z=root.VoidBabylon?.zone,st0=wl?.style||'normal',st=st0==='container-rundown'?'rundown':st0==='container-regular'?'normal':st0,obj=item.object;let msg='';
   if(obj==='lights'){const on=!(z?.lightsOn!==false);z?.lights?.(on);const k=visit?.inst?.key;if(k){lightSet.add(k);if(on)lightOff.delete(k);else lightOff.add(k);}msg='Lights '+(on?'on.':'off.');}
   else if(obj==='closet'||obj==='panel'){const v=z?.toggle?.(obj);msg=v===false?(obj==='closet'?'You close the closet.':'You close the utility panel.'):(obj==='panel'?TEXT.panel:TEXT.closet[st]);}
   else if(obj==='screen'){const v=z?.toggle?.('screen');const k=visit?.inst?.key;if(k){screenSet.add(k);if(v===false)screenOff.add(k);else screenOff.delete(k);}msg=v===false?'You switch the screen off.':'You switch the screen on. The city’s adverts, as on every street screen.';}
   else if(obj==='safe'){z?.toggle?.('safe');msg=TEXT.safe[st];}else if(obj==='computer')msg=TEXT.computer[st];
   else if(obj==='vending'){const g=(root.VoidPodVending?.products||[]).filter((d,i)=>(i+({rundown:0,normal:3,luxury:6}[st]||0))%3===0).slice(0,5);msg=({rundown:'VENDING (old, scuffed, half the lights dead): ',normal:'VENDING: ',luxury:'PANTRY DISPENSER: '}[st])+(g.length?g.map(d=>d.name+' '+Number(d.price).toFixed(2)).join(' · '):'food and drinks')+'. (Buying here comes later.)';}
   // (the owner, 21 Nov 2026) the thing the mission step in progress needs (Halden's computer in 005) shows only the mission's content, not its everyday description
   if(!(wl?.apt&&!['lights','screen'].includes(obj)&&LC()?.stepWants?.({mission:wl.apt.mission,apt:wl.apt.id,object:obj,mod:wl.modId||null})))note(msg);try{if(wl?.apt)LC()?.aptUse?.({mission:wl.apt.mission,apt:wl.apt.id,object:obj,mod:wl.modId||null});}catch{}});}
 // walking through an open door inside: hallway door -> apartment, the apartment's door -> hallway, the hallway's street door -> street
 setInterval(()=>{try{const wl=here(),z=root.VoidBabylon?.zone;if(!wl||wl.modular||!z||transition||mode!=='walking'||typeof walker==='undefined'||!walker)return;
  for(const d of z.doors||[]){if(!(d.t>.9))continue;const dx=A.ORIGIN[0]+d.at[0]-walker.x,dz=A.ORIGIN[1]+d.at[1]-walker.z;if(dx*dx+dz*dz>.36)continue;
   if(d.id==='street'){backToStreet();return;}if(d.id==='entry'){backToHall();return;}
   if(d.slot!=null){const o=(wl.open||[]).find(x=>x.slot===d.slot);const inst=o&&((visit?.list||[]).find(a=>a.key===o.key)||open().find(a=>a.key===o.key));if(inst&&!(inst.residenceSlot!=null?roomLocked(inst):o.locked)){enterFlat(inst);return;}}}}catch{}},120);
 // the apartment the player is inside now ('<mission>/<id>'), for the mission engine's place events
 function inside(){const wl=here();return wl&&wl.part==='flat'&&wl.apt?wl.apt.mission+'/'+wl.apt.id:null;}
 // Ownership lives in the property registry. Only the message read state
 // and date are campaign flags. Never restore a unit from local storage.
 const tenant=()=>root.VoidAccount?.user?.uid&&!root.VoidAccount.guestOnly&&!root.VoidDevTest?.active?root.VoidAccount.user.uid:null;
 const status=(body={})=>root.VoidConsumableGame.request('residency',body);
 let district=null,desk=null;
 function inCapital(){
  return typeof mode!=='undefined'&&mode==='walking'&&typeof walkingLocation!=='undefined'&&walkingLocation?.id==='high-quay-city'&&
   typeof walker!=='undefined'&&walker&&tenant();
 }
 function free(){
  return !root.VoidLiveContent?.nearBlocked?.()&&!root.VoidPersonalDevice?.isOpen&&!root.VoidCinematicPresentation?.active&&
   !root.VoidEncounterGame?.active&&!(typeof speech!=='undefined'&&speech)&&!document.hidden&&!document.querySelector('dialog[open]');
 }
 function invite(){
  const flags=playerState().story.flags;
  if(flags.v1m_residency_start)return;
  flags.v1m_residency_start=Math.floor(Date.now()/1000);
  const message=LC().inbox('comms').find(m=>m.id==='residency/start');
  if(!message){delete flags.v1m_residency_start;return;}
  LC().deliver({messages:[message]});
  save();
 }
 setInterval(()=>{
  if(!inCapital()){district=null;return;}
  const now=performance.now(),account=tenant(),s=playerState();
  if(!district||district.state!==s||district.account!==account)
   district={state:s,account,x:walker.x,z:walker.z,metres:0,seconds:0,last:now,retry:0};
  const d=district,dt=Math.min(1,(now-d.last)/1000),step=Math.hypot(walker.x-d.x,walker.z-d.z);
  d.last=now;d.x=walker.x;d.z=walker.z;
  if(s.story.flags.v1m_residency_start||s.story.flags.podWakePending||!free())return;
  if(step<7)d.metres+=step;
  d.seconds+=dt;
  if(!d.policy&&now>=d.retry){
   d.retry=now+30000;
   status().then(r=>{if(!r.assigned&&s.location==='low-quay'&&s.story.flags.districtBadge&&!s.travel)d.policy=r;else if(r.assigned)d.retry=Infinity;}).catch(()=>{});
  }
  if(d.policy&&d.seconds>=d.policy.arrivalSeconds&&d.metres>=d.policy.walkMetres&&!root.VoidAudio?.voiceStatus?.active)invite();
 },500);
 // The plot uses the same X/Z plans as the V1 maps. Do not pull in private
 // POIs or exploration fog. Only the server's current vacancies get pins.
 function vacancyPlot(rows,door){
  const buildings=new Map();
  for(const row of rows){
   const d=door(row.door);
   if(!d||!Number.isFinite(d.x)||!Number.isFinite(d.z))continue;
   if(!buildings.has(d.id))buildings.set(d.id,{door:d,count:0});
   buildings.get(d.id).count++;
  }
  const pins=[...buildings.values()];
  if(!pins.length)return null;
  const W=480,H=324;
  const xs=pins.map(p=>p.door.x),zs=pins.map(p=>p.door.z);
  const cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2;
  const scale=Math.min(13,(W-132)/(Math.max(...xs)-Math.min(...xs)||1),(H-130)/(Math.max(...zs)-Math.min(...zs)||1));
  const x=v=>W/2+(v-cx)*scale,y=v=>H/2+12-(v-cz)*scale;
  for(const pin of pins){
   pin.x=x(pin.door.x);pin.y=y(pin.door.z);
   // Displace adjoining number tags vertically, retaining the entrance dot.
   pin.labelY=pin.y-29;
   for(const prev of pins){
    if(prev===pin)break;
    if(Math.abs(prev.x-pin.x)<92&&Math.abs(prev.labelY-pin.labelY)<35)pin.labelY=pin.y+29;
   }
  }
  return {pins,W,H,x,y,scale};
 }
 function reservationMap(container,rows,selected,choose){
  const plot=vacancyPlot(rows,id=>A.door(id));
  container.replaceChildren();
  if(!plot){container.textContent='Map unavailable. Choose from the verified addresses.';return;}
  const {pins,W,H,x,y,scale}=plot;
  let model;
  const district=pins[0].door.quarter;
  try{
   model=district==='high-quay'?root.VoidQuayLocationMaps.space('high-quay-city').model():
    district==='low-quay'?root.VoidLowQuay.mapSpace.model():root.VoidDistrictMap.model(N());
  }catch{ /* Retain the surveyed entrance positions if the street plan isn't available. */ }
  const canvas=document.createElement('canvas');
  canvas.width=W*2;canvas.height=H*2;canvas.setAttribute('aria-hidden','true');
  container.append(canvas);
  const c=canvas.getContext('2d');c.scale(2,2);
  c.fillStyle='#0a1520';c.fillRect(0,0,W,H);
  const step=scale<3?25:scale<9?10:5;
  c.fillStyle='#172d39';
  for(let i=x(0)%(step*scale);i<W;i+=step*scale)c.fillRect(i,0,1,H);
  for(let i=y(0)%(step*scale);i<H;i+=step*scale)c.fillRect(0,i,W,1);
  function geometry(list,fill,stroke){
   for(const {rect:[l,r,b,t]} of list||[]){
    const w=(r-l)*scale,h=(t-b)*scale;
    if(w<1||h<1||x(l)>W||x(r)<0||y(b)<0||y(t)>H)continue;
    c.fillStyle=fill;c.fillRect(x(l),y(t),w,h);
    c.strokeStyle=stroke;c.strokeRect(x(l),y(t),w,h);
   }
  }
  geometry(model?.streets,'#294351','#46616e');
  geometry(model?.buildings,'#152531','#435461');
  c.fillStyle='#08131ee6';c.fillRect(0,0,W,35);
  c.fillStyle='#b4d4e1';c.font='600 13px system-ui';
  c.fillText(selected.city.toUpperCase()+'   /   '+rows.length+' AVAILABLE',16,23);
  c.fillText('N ↑',W-38,23);
  c.fillStyle='#08131ee6';c.fillRect(0,H-28,88+step*scale,28);
  c.fillStyle='#bfd3d9';c.fillRect(16,H-14,step*scale,2);c.fillText(step+' m',26+step*scale,H-9);
  for(const p of pins){
   const active=p.door.id===selected.door;
   c.fillStyle=active?'#f4cb91':'#77ebe1';
   c.fillRect(p.x-1,Math.min(p.y,p.labelY),2,Math.abs(p.labelY-p.y));
   c.beginPath();c.arc(p.x,p.y,5,0,Math.PI*2);c.fill();
   const button=document.createElement('button');
   button.type='button';button.textContent=p.door.number+' · '+p.count+' open';
   button.title=p.door.name;button.setAttribute('aria-label',p.door.name+', '+p.count+' available');
   button.setAttribute('aria-pressed',String(active));
   button.style.left=(p.x/W*100)+'%';button.style.top=(p.labelY/H*100)+'%';
   button.onclick=()=>choose(p.door.id);container.append(button);
  }
 }
 async function housingDesk(resume){
  const owner=tenant(),s=playerState(),location=typeof walkingLocation!=='undefined'&&walkingLocation;
  const fresh=()=>owner===tenant()&&s===playerState()&&location===walkingLocation;
  if(!owner){resume?.();announce('Register a District account to claim a home.');return;}
  if(desk){resume?.();return;}
  const modal=document.createElement('dialog');modal.className='residency-desk';desk=modal;
  const text=(tag,value,container=modal)=>{const el=document.createElement(tag);el.textContent=value;container.append(el);return el;};
  text('small','MERIDIAN HOUSE   /   HIGH QUAY');
  text('h2','Permanent residency');
  const note=text('p','Ellis is checking the register…'),fields=text('div',''),actions=text('footer','');
  const cancel=text('button','Leave',actions);cancel.onclick=()=>modal.close();
  document.body.append(modal);
  modal.onclose=()=>{desk=null;modal.remove();if(fresh())resume?.();};
  document.exitPointerLock?.();modal.showModal();
  let verification={};
  async function show(){
   const data=await status(verification);
   if(!fresh()||!modal.open)return modal.close();
   if(data.assigned){note.textContent=data.home?'Your home is registered. The keycard is in your inventory.':'You already have a property assignment.';return;}
   if(!data.eligible){
    if(verification.localJourney){note.textContent='This account needs a saved character before claiming a home.';return;}
    note.textContent='Your account backup hasn’t reached the Quays. Send this local campaign for an eligibility check? Your cloud save will stay unchanged.';
    const verify=text('button','Verify local journey',actions);
    verify.onclick=async()=>{
     if(!fresh())return modal.close();
     verify.remove();
     try{
      verification={localJourney:JSON.parse(JSON.stringify(s))};
      await show();
     }catch(error){note.textContent='Unable to verify your visit. '+error.message;}
    };
    return;
   }
   if(!s.story.flags.v1m_residency_start){note.textContent='Take a short walk around High Quay. Admin will call when your paperwork is ready.';return;}
   if(!data.available.length){note.textContent='Every listed home is taken. Please check back later.';return;}
   note.textContent='Ellis · No fees or deposit. This becomes your permanent home and normal wake-up address. Take your time.';
   const labels=[['system','Star system'],['city','City'],['door','Building entrance'],['number','Apartment']];
   fields.className='home-register';
   const choices=text('section','',fields);choices.className='home-fields';
   const list=labels.map(([,title])=>text('select','',text('label',title,choices)));
   const map=text('section','',fields);map.className='home-map';
   map.setAttribute('aria-label','Choose an available building on the city map');
   const summary=text('p','',fields),button=text('button','Review address',actions);
   let selected,review=false;
   function filter(start){
    let pool=data.available,cityRows;
    labels.forEach(([key],i)=>{
     const select=list[i];
     if(key==='door')cityRows=pool;
     if(i>=start)select.replaceChildren(...[...new Set(pool.map(row=>String(row[key])))].map(v=>{
      if(key!=='door')return new Option(v,v);
      const d=A.door(v);
      return new Option(d?(d.name.includes(String(d.number))?d.name:d.number+' · '+d.name):String(pool.find(r=>r.door===v).building),v);
     }));
     if(start===0&&i<2){
      const local=pool.find(row=>row.city==='High Quay');
      if(local)select.value=local[key];
     }
     pool=pool.filter(row=>String(row[key])===select.value);
     select.onchange=()=>filter(i+1);
    });
    selected=pool[0];review=false;button.textContent='Review address';
    summary.textContent=(selected.style==='luxury'?'Luxury':'Contemporary')+' apartment · '+list[2].selectedOptions[0].text+' · Unit '+selected.number;
    reservationMap(map,cityRows,selected,id=>{
     if(button.disabled)return;
     list[2].value=id;filter(3);list[3].focus();
    });
   }
   filter(0);
   button.onclick=async()=>{
    if(!fresh())return modal.close();
    if(!review){review=true;summary.textContent='Confirm '+selected.system+' / '+selected.city+' · Building '+selected.building+' · Apartment '+selected.number+' as your only permanent home?';button.textContent='Confirm residency';return;}
    button.disabled=cancel.disabled=true;modal.oncancel=e=>e.preventDefault();
    for(const l of [...list,...map.querySelectorAll('button')])l.disabled=true;
    try{
     const result=await status({...verification,revision:data.revision,unit:selected.unit});
     if(!fresh())return modal.close();
     if(result.home!==selected.unit)throw Error('Please recheck your assignment.');
     root.VoidConsumableGame.refresh().catch(()=>{});
     summary.textContent='Keycard issued · Apartment '+selected.number;
     note.textContent='Ellis · That’s your place now. Welcome home.';
    }catch(err){
     note.textContent='Check the register before trying again. '+err.message;
     const reload=text('button','Refresh availability',actions);
     reload.onclick=async()=>{
      reload.remove();fields.replaceChildren();fields.className='';
      note.textContent='Checking the register…';
      try{await show();}catch(e){note.textContent='The property register is unavailable. '+e.message;}
     };
    }
    finally{button.remove();cancel.disabled=false;modal.oncancel=null;}
   };
  }
  try{await show();}catch(e){note.textContent='The property register is unavailable. '+e.message;}
 }
 async function wakeAtHome(s,valid=()=>true){
  const uid=tenant(),flags=s.story?.flags;
  if(!uid||!flags?.districtBadge||flags.podWakePending||s.travel||s.contract||transition||root.VoidDevTest?.active)return false;
  const previous=s.location,prior=visit,system=s.universe?.currentSystem;
  const current=()=>valid()&&s===playerState()&&uid===tenant();
  let timer;
  try{
   const result=await Promise.race([status(),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),4500);})]);
   if(!current()||!result?.home)return false;
   const match=/^residence\/([a-z0-9-]+)\/([0-9])$/.exec(result.home);
   if(!match)return false;
   const d=A.door(match[1]),slot=Number(match[2]);
   if(!d||!['normal','luxury'].includes(d.style)||!A.geo(d.style).HALL.slots[slot])return false;
   // flightCheckpoint means a flight has completed. It persists after docking.
   // Never strand an active delivery or move a mission to another planet.
   const destination=['low-quay','high-quay'].includes(d.quarter)?'low-quay':'earth';
   if(destination!==previous&&(flags.quayManifest||flags.quayCargoRig||
      Object.values(s.universe?.missions||{}).some(m=>m?.acquired&&!m.completed)))return false;
   const list=onDoor(d.id);
   if(list.some(a=>a.mission||a.residenceSlot===slot))return false;
   const inst={key:result.home,id:'residence-'+slot,door:d.id,style:d.style,residenceSlot:slot,
    number:A.slotNumber(slot,d.style),items:[],residents:[],apartmentAccess:{mode:'locked'}};
   list.push(inst);
   visit={door:d,list,inst,slots:A.slotsFor(list,d.style)};
   s.location=destination;
   if(s.universe)s.universe.currentSystem=root.VoidUniverse.system(s.location);
   // Entering walking mode precedes the end of the door fade. Move the dock
   // in that same tick so the first interactive frame has a coherent chart.
   let mounted=false;
   const commitDock=()=>{
    if(mounted||s!==playerState()||uid!==tenant()||here()?.inst!==inst.key)return;
    if(previous!==destination&&s.universe)root.VoidUniverse.visit(s);
    mounted=true;
   };
   await enterFlat(inst,commitDock);
   commitDock();
   if(mounted)return true;
  }catch(error){console.warn('[Residency] Using normal login.',error.message);}
  finally{clearTimeout(timer);}
  if(s===playerState()&&uid===tenant()){s.location=previous;if(s.universe)s.universe.currentSystem=system;visit=prior;}
  return false;
 }

 Object.assign(root.VoidApartments,{open,allowed,housingDesk,wakeAtHome,inUse,inside,presentCard,enterDoor,enterHall,enterFlat,backToStreet,backToHall,useAP,setPreview(p){preview=p||null;},resetRun(){preview=null;for(const x of [screenOff,screenSet,lightOff,lightSet])x.clear();},streetDoorsBuild:streetDoors,streetPrompts});
 Object.defineProperties(root.VoidApartments,{visit:{get:()=>visit,configurable:true},hacking:{get:()=>hacking,configurable:true}});   // live values (Object.assign would copy them once)
})(globalThis);
