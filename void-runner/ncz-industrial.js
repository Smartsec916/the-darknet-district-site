/* World metres. Each yard or station owns its floor, shell and static collision.
   Both copies of each checkpoint come from the normal NeoChinatown gate builder. */
(function(root){
 'use strict';
 const yard='industrial',station='industrial-rail';
 const quarters={
  [yard]:{id:yard,name:'NeoChinatown Freight District',spawn:[3,1.7,-118.5],yaw:-Math.PI/2,streets:[[-95,5,-177,-75]],gates:['freight-entry','freight-rail']},
  [station]:{id:station,name:'High-Speed Rail Station',spawn:[-104,1.7,-118.5],yaw:-Math.PI/2,streets:[[-146,-101,-151,-86]],gates:['freight-rail']}
 };
 function checkpoint(id,name,sign,x,west,east){
  return {id,name,sign,code:id==='freight-entry'?'F1':'R1',axis:'x',guard:null,rect:[x,east==='oldtown'?13:x+6,-121,-116],
   ends:{lo:{quarter:west},hi:{quarter:east}},lanes:[{id:'foot',kind:'foot',v:[-120.4,-116.6]}]};
 }
 const gates=[checkpoint('freight-entry','Freight access','FREIGHT ACCESS',5,yard,'oldtown'),checkpoint('freight-rail','Rail security','RAIL SECURITY',-101,station,yard)];
 const connections={rearRoad:[-45,-173],platform:[-119,-125],destinations:[]};
 // One service per boarding point. A destination supplies its own registered walking
 // scene, arrival and return route. Only the selected scene is constructed.
 function addDestination(route){
  if(!route||typeof route.id!=='string'||!route.name||!route.walk||!Array.isArray(route.spawn)||route.spawn.length!==3||!route.spawn.every(Number.isFinite))return false;
  if(!Number.isFinite(route.z)||route.z < -146||route.z > -90||connections.destinations.some(r=>r.id===route.id||Math.abs(r.z-route.z)<4))return false;
  connections.destinations.push({...route,spawn:route.spawn.slice()});return true;
 }
 const materials={
  concrete:['#9a958c',.92,.03,'concrete-old'],steel:['#737976',.55,.72,'metal-leaks'],road:['#686663',.93,.02,'road-cracked'],
  rust:['#875643',.8,.46,'metal-leaks'],paint:['#d4a54b',.8,.08],wood:['#917152',.93,0],carton:['#ac8563',.97,0],
  facade:['#999a93',.84,.1,'facade-office'],siding:['#a9a298',.78,.5,'corrugated-rust'],green:['#898d83',.76,.48,'corrugated-green'],
  wrap:['#a7b1ad',.38,.1],ink:['#172429',.62,.45],lamp:['#ffe2ad',.4,.08],paper:['#ded5bd',.92,0]
 };
 function layout(q){
  const parts=[],solids=[],signs=[],workers=[],interactions=[];
  function box(id,x,y,z,w,h,d,mat,solid=false){
   const part={id,position:[x,y,z],size:[w,h,d],mat};parts.push(part);
   if(solid)solids.push({id,position:part.position,size:part.size});
  }
  function block(id,x,z,w,h,d,mat){box(id,x,h/2,z,w,h,d,mat,true);}
  function label(text,x,y,z,turn=0){signs.push({text,x,y,z,turn});}
  function bench(x,z){block('bench',x,z,3,.48,.68,'wood');box('backrest',x,.78,z+.27,3,.45,.14,'steel');}
  function shell(rect,westGap,eastGap){
   const [a,b,c,d]=rect;box('floor',(a+b)/2,-.12,(c+d)/2,b-a,.24,d-c,'road');
   for(const z of [c,d])block('boundary',(a+b)/2,z,b-a,5,.4,'concrete');
   for(const [x,gap] of [[a,westGap],[b,eastGap]]){
    for(const [lo,hi] of gap?[[c,-121],[-116,d]]:[[c,d]])block('retaining-wall',x,(lo+hi)/2,.4,5,hi-lo,'concrete');
   }
  }
  function rack(x,z,seed){
   solids.push({id:'rack',position:[x,3,z],size:[2.2,6,8]});
   for(const dx of [-1,1])for(const dz of [-3.9,0,3.9])box('upright',x+dx,3,z+dz,.12,6,.12,'steel');
   for(let tier=0;tier<3;tier++){
    const y=.27+tier*1.92;box('deck',x,y,z,2.2,.16,8,'rust');
    for(let j=0;j<3;j++){
     const cargo=(seed+j+tier)%4;if(cargo===3)continue;
     const p=z-2.65+j*2.65;box('pallet',x,y+.16,p,1.84,.17,2.25,'wood');
     for(let k=0;k<=cargo;k++){
      box('load',x,y+.47+k*.47,p,1.65,.45,2.03,['carton','wrap','steel'][cargo]);
      box('freight label',x+.831,y+.47+k*.47,p+.42,.016,.13,.24,'paper');
     }
     for(const dz of [-.6,.6])box('binding strap',x+.84,y+.25+(cargo+1)*.23,p+dz,.026,(cargo+1)*.46,.043,'ink');
    }
   }
  }
  function equipment(x,z,lift){
   block('chassis',x,z,lift?1.35:.6,lift?.76:.28,lift?2.1:.65,'paint');
   for(const dx of [-.42,.42])box('fork',x+dx,.11,z+1.42,.15,.14,1.8,'steel',true);
   if(lift){
    for(const dx of [-.43,.43])box('mast rail',x+dx,1.56,z+.88,.14,3.1,.22,'steel');
    box('lift carriage',x,.5,z+1.03,1.03,.64,.13,'ink');box('hydraulic ram',x,1.5,z+.92,.12,2.65,.12,'steel');
    box('counterweight',x,.82,z-.84,1.26,.77,.56,'paint');box('seat back',x,1.25,z-.51,.7,.5,.15,'ink');
   }else{
    box('pump rod',x,.7,z-.15,.1,1.1,.11,'steel');box('tiller grip',x,1.24,z-.15,.5,.1,.13,'ink');
    for(const dx of [-.42,.42])box('tyre',x+dx,.12,z+1.97,.13,.23,.23,'ink');
   }
   if(lift){box('seat',x,.96,z-.25,.72,.22,.69,'ink');box('cab roof',x,2.05,z,1.4,.16,1.5,'paint');
    for(const dx of [-.58,.58])for(const dz of [-.64,.64]){box('pillar',x+dx,1.4,z+dz,.08,1.23,.08,'steel');box('tyre',x+dx,.33,z+dz,.35,.66,.66,'ink');}}
  }
  function hall(cx,title){
   const z=-151;for(const dx of [-14,14])block('sidewall',cx+dx,z,.4,8,26,'concrete');
   block('rear wall',cx,z-13,28,8,.4,'concrete');
   for(const dx of [-12,0,12])block('bay pier',cx+dx,z+13,4,8,.4,'concrete');
   box('lintel',cx,6.9,z+13,28,2.2,.5,'steel');box('roof',cx,8.15,z,29,.35,27,'steel');
   for(const dx of [-7,7]){rack(cx+dx,z-3,dx+7);box('bay bumper',cx+dx, .26,z+13.4,2.1,.52,.46,'ink');
    for(const side of [-1,1])box('bay stripe',cx+dx+side*2.3,.021,z+19,.13,.04,13,'paint');}
   for(const dz of [-8,0,8]){box('truss',cx,7.7,z+dz,28,.45,.23,'rust');box('worklight',cx,7.41,z+dz,5,.08,.32,'lamp');}
   label(title,cx,6.7,z+13.28,Math.PI);
   equipment(cx+10,z+6,true);equipment(cx-10,z+7,false);
   workers.push({x:cx,z:z-7,end:z+6,look:'communion-tech'});
  }
  if(q===yard){
   shell(quarters[q].streets[0],true,true);
   hall(-69,'01  /  RECEIVING');hall(-25,'02  /  SHIPPING');
   // A roof monitor, rolled shutters and dock seals distinguish these transfer sheds.
   for(const cx of [-69,-25]){
    box('clerestory',cx,8.85,-151,22,1.4,5,'ink');box('upper cladding',cx+14.22,6.9,-151,.14,2.15,26,'siding');box('monitor cap',cx,9.62,-151,23,.2,6,'rust');
    for(let j=-9;j<=9;j+=3)box('clerestory glass',cx+j,8.87,-148.46,2.45,.75,.1,'wrap');
    for(const dx of [-7,7]){const x=cx+dx;
     for(const side of [-1,1])block('dock seal',x+side*4.05,-137.8,.32,4.95,.6,'ink');
     box('shutter coil',x,5.22,-137.8,8.3,.64,.82,'steel');
     for(let j=0;j<5;j++)box('shutter slat',x,4.85-j*.13,-137.75,7.86,.11,.19,'steel');
     box('bay lamp',x,5.72,-137.4,1.3,.13,.32,'lamp');
     box('dock plate',x,.06,-138.2,3.6,.12,2.8,'steel');
    }
    for(let i=0;i<3;i++){const x=cx-10+i*1.7;
     block('staging pallet',x,-143,1.4,.23,1.6,'wood');block('wrapped drums',x,-143,1.18,1.4,1.36,'wrap');
    }
   }
   // Neighbouring service blocks bound the open apron. Closed frontage leaves
   // the near-wall parcels free for later doors and independent interiors.
   for(const x of [-82,-57,-32,-7]){
    box('service block',x,6,-72,21,12,6,'facade');box('penthouse',x-3,13.5,-71,9,3.2,4,'green');box('coping',x,12,-72,21.6,.3,6.6,'steel');
    for(let j=-8;j<=8;j+=4){box('window recess',x+j,7.5,-75.04,2.8,1.5,.16,'ink');box('window sill',x+j,6.72,-75.16,3,.14,.48,'steel');}
   }
   for(const x of [-89,-5]){block('yard mast',x,-124,.38,8,.38,'steel');box('flood fixture',x,8,-124,2.35,.3,1,'ink');box('flood lens',x,7.81,-124,2,.08,.8,'lamp');}
   for(const x of [-68,-47,-26]){
    block('parked trailer',x,-92,3,3.65,13,'steel');block('tractor',x,-81.6,2.85,2.9,7.9,'rust');
    box('windscreen',x,2.05,-77.63,2.46,.85,.06,'ink');
    for(const dx of [-1.52,1.52]){for(let i=0;i<30;i++)box('corrugation',x+dx,2.15,-98+i*.4,.08,2.75,.08,'steel');
     for(const dz of [-5,-3.8,4.4,8.8])box('tyre',x+dx*.92,.48,-92+dz,.42,.94,.94,'ink');}
    for(const dx of [-2.45,2.45])box('parking line',x+dx,.012,-91,.12,.025,20,'paint');
   }
   for(const x of [-84,-77]){block('container',x,-100,5.1,3,2.6,'green');
    for(let i=0;i<16;i++)box('pressed rib',x-2.35+i*.31,1.5,-98.66,.09,2.8,.07,'rust');}
   // The office opens to the south. Staff have a separate side aisle.
   const x=-8,z=-106;for(const dx of [-5,5])block('office wall',x+dx,z,.25,3.25,9,'concrete');
   block('office wall',x,z+4.5,10,3.25,.25,'concrete');block('office frontage',x-2,z-4.5,6,3.25,.25,'steel');
   box('office roof',x,3.4,z,10.4,.3,9.4,'steel');block('counter',x-1,z+.5,7.6,1.02,1,'wood');
   box('window head',x-1,2.58,z+.5,7.6,1.1,.16,'steel');
   for(const dx of [-4.65,-1,2.65])box('window mullion',x+dx,1.51,z+.5,.13,1.04,.14,'steel');
   box('terminal',x-2,1.3,z+.55,.74,.53,.15,'ink');box('paperwork',x,1.05,z+.22,.45,.06,.32,'paper');bench(x-2,z-2.8);
   block('filing cabinet',x+3.65,z+3.25,1.25,1.42,1,'steel');for(const y of [.36,.8,1.25])box('drawer pull',x+3.65,y,z+2.7,.48,.045,.08,'ink');
   block('office chair',x-.7,z+3.05,.67,.53,.64,'ink');box('chair back',x-.7,.85,z+3.35,.67,.64,.12,'ink');
   box('computer tower',x-3.15,1.29,z+.65,.23,.52,.44,'steel');box('display glass',x-2,1.31,z+.635,.64,.42,.022,'wrap');
   for(let n=0;n<4;n++)box('waybill file',x+1+n*.14,1.24,z+.56,.09,.39,.34,n%2?'wood':'paper');
   box('counter light',x-1,2.02,z+.24,4.5,.055,.18,'lamp');
   label('DRIVER CHECK-IN',x-2,2.2,z-4.65);label('WAYBILLS',x-1,2.56,z+.38);
   workers.push({x:x-1,z:z+1.75,end:z+1.75,look:'fixer-01',clerk:true});
   interactions.push({id:'industrial-check-in',action:'industrial-check-in',label:'SPEAK TO RECEIVING',position:[x-1,1.6,z-.24],range:2.25});
   for(let i=0;i<12;i++)box('road dash',-89+i*8,.015,-170,3,.03,.14,'paint');
  }else{
   shell(quarters[q].streets[0],false,true);
   box('concourse roof',-123.5,8,-118.5,45,.35,65,'steel');
   for(const z of [-144,-132,-104,-92]){block('column',-117,z,.65,7.9,.65,'concrete');bench(-120,z);box('canopy light',-125,7.72,z,10,.12,.32,'lamp');}
   // Twin terminal platforms join at the head concourse beyond the buffer stop.
   solids.push({id:'track bed',position:[-134.6,.3,-121.5],size:[6.9,.6,58]});
   for(const x of [-131,-138.2]){
    block('track barrier',x,-121.5,.24,1.04,58,'steel');
    for(const z of [-144,-110]){box('platform marker',x+(x===-131?1:-1),3.3,z,1.5,.85,.16,'ink');label(x===-131?'01':'02',x+(x===-131?1:-1),3.3,z-.1);}
   }
   block('buffer stop',-134.6,-93.4,4.7,.9,1.2,'rust');
   bench(-142,-119);bench(-142,-139);box('west tactile edge',-138.9,.025,-121.5,.68,.05,58,'paint');
   box('west platform light',-142,6.6,-120,1,.14,28,'lamp');
   for(const x of [-136,-133])box('rail',x,.19,-121.5,.15,.38,58,'steel');
   for(let z=-150;z<-93;z+=.8)box('sleeper',-134.5,.09,z,5,.18,.28,'wood');
   for(const z of [-145,-135,-125,-115,-105,-95]){
    box('station beam',-123.5,7.55,z,44,.58,.26,'steel');box('platform luminaire',-129,7.18,z,1.8,.12,1,'lamp');
    box('trackside panel',-145.72,2.4,z,.16,3.8,8.9,'steel');
   }
   for(const r of connections.destinations){
    label(r.name,-128.2,2.3,r.z);interactions.push({id:'industrial-board-'+r.id,action:'industrial-board',destination:r.id,label:'BOARD · '+r.name,position:[-128.2,1.6,r.z],range:1.8});
   }
   box('tactile edge',-130.2,.025,-121.5,.68,.05,58,'paint');
   interactions.push({id:'industrial-platform',label:'CHECK DEPARTURES',action:'industrial-departures',position:[-119,1.6,-125],range:3});
   box('departure board',-119,4,-127,8,1.65,.28,'ink');label(connections.destinations.length?'DEPARTURES   /   '+connections.destinations.map(r=>r.name).join('  ·  '):'HIGH-SPEED RAIL   /   NO SCHEDULED DEPARTURES',-119,4,-126.83,Math.PI);
  }
  solids.forEach((s,i)=>s.id='industrial-'+q+'-'+i);
  return {parts,solids,workers,signs,interactions};
 }
 const base=typeof document!=='undefined'&&document.currentScript?new URL('.',document.currentScript.src):null;
 function build({scene,parent,quality,instance,quarter,startStreetPair=null},staticOnly=false){
  const B=root.BABYLON,data=layout(quarter),group=new B.TransformNode('freight-'+quarter,scene);
  const rigFallback=[],rigs=[];
  const mats=new Map(),batches=new Map(),textures=[],lights=[],geometryMeshes=new Set();
  // Record returned allocations before setup that may throw. Scene-owned
  // Babylon defaults are not ours to dispose; a constructor that throws
  // before returning still requires caller-owned private scene cleanup.
  function ownMesh(mesh){if(staticOnly)geometryMeshes.add(mesh);return mesh;}
  // A static destination owns only authored geometry. The renderer must mount
  // its own gate/collision authority and actor separately in its private scene.
  // Keep failed resources pending; never report successful cleanup just because
  // disposal started. The caller still needs independent scene/actor evidence.
  let pendingGeometry=null,disposingGeometry=false;
  function disposeGeometry(){
   if(disposingGeometry)throw new Error('Industrial geometry disposal already in progress');
   if(!pendingGeometry)pendingGeometry=new Set([group,...lights,...mats.values(),...textures,...geometryMeshes]);
   if(!pendingGeometry.size)return;
   const errors=[];disposingGeometry=true;
   try{
    for(const resource of pendingGeometry){
     try{if(!geometryMeshes.has(resource)||!resource.isDisposed())resource.dispose();pendingGeometry.delete(resource);}catch(error){errors.push(error);}
    }
   }finally{disposingGeometry=false;}
   if(errors.length)throw new AggregateError(errors,'Industrial geometry disposal incomplete');
  }

  function material(key){
   if(mats.has(key))return mats.get(key);
   const [hex,rough,metal,file]=materials[key],m=new B.PBRMaterial('industrial-'+key,scene);
   mats.set(key,m);
   m.albedoColor=B.Color3.FromHexString(hex);m.roughness=rough;m.metallic=metal;
   if(file){const texture=kind=>{const t=new B.Texture(new URL('assets/textures/ncz/'+file+'-'+kind+'.jpg',base).href,scene);textures.push(t);return t;};
    m.albedoTexture=texture('color');if(quality!=='low'&&key!=='facade')m.bumpTexture=texture('normal');}
   m.emissiveColor=m.albedoColor.scale(.10);if(m.albedoTexture)m.emissiveTexture=m.albedoTexture;
   if(key==='lamp')m.emissiveColor=m.albedoColor.scale(1.5);
   return m;
  }
  const streetFloors=[];
  try{
  group.parent=parent;
  // Group per material and local sector for frustum culling. Scale UVs in
  // metres on each face so long floors never stretch one concrete photograph.
  for(const p of data.parts){
   const [x,y,z]=p.position,[w,h,d]=p.size,key=[p.id,p.mat,Math.floor(x/32),Math.floor(z/32),w,h,d].join('/');
   if(!batches.has(key))batches.set(key,{p,positions:[]});batches.get(key).positions.push([x,y,z]);
  }
  const singles=new Map();
  for(const {p,positions} of batches.values()){
   const [w,h,d]=p.size,face=(a,b)=>new B.Vector4(0,0,a/3,b/3);
   const wheel=p.id==='tyre',drum=p.id==='wrapped drums';
   const mesh=wheel||drum?B.MeshBuilder.CreateCylinder(p.id,{diameter:wheel?h:w,height:wheel?w:h,tessellation:16},scene):B.MeshBuilder.CreateBox(p.id,{width:w,height:h,depth:d,faceUV:[face(w,h),face(w,h),face(d,h),face(d,h),face(w,d),face(w,d)]},scene);
   ownMesh(mesh);mesh.material=material(p.mat);mesh.parent=group;mesh.isPickable=false;
   if(positions.length===1){mesh.position.set(...positions[0]);if(wheel)mesh.rotation.z=Math.PI/2;}
   else{const matrices=new Float32Array(positions.length*16);positions.forEach((v,i)=>(wheel?B.Matrix.RotationZ(Math.PI/2).setTranslation(new B.Vector3(...v)):B.Matrix.Translation(...v)).copyToArray(matrices,16*i));mesh.thinInstanceSetBuffer('matrix',matrices,16,true);}
   if(['corrugation','pressed rib','paperwork','shutter slat','window mullion'].includes(p.id))mesh.addLODLevel(quality==='low'?36:76,null);
   if(p.id==='tractor'||p.id==='windscreen')rigFallback.push(mesh);
   // Keep the exact authored road floor out of mixed material batches for ground evidence.
   if(p.id==='floor'&&p.mat==='road'&&positions.length===1)streetFloors.push(mesh);
   else if(positions.length===1&&!mesh.getLODLevels().length&&!rigFallback.includes(mesh)){
    const key=[p.mat,Math.floor(positions[0][0]/32),Math.floor(positions[0][2]/32)].join('/');
    if(!singles.has(key))singles.set(key,[]);singles.get(key).push(mesh);
   }
   mesh.freezeWorldMatrix();
  }
  for(const meshes of singles.values())if(meshes.length>1){
   const merged=B.Mesh.MergeMeshes(meshes,true,true);if(merged){ownMesh(merged);merged.parent=group;merged.isPickable=false;merged.freezeWorldMatrix();}
  }
  let planeKey=0;
  for(const s of data.signs){
   const width=Math.min(9,Math.max(2,s.text.length*.19)),t=new B.DynamicTexture('industrial-sign',{width:512,height:96},scene,false);
   textures.push(t);const c=t.getContext();c.fillStyle='#20282a';c.fillRect(0,0,512,96);c.fillStyle='#ffdf96';c.font='bold 48px sans-serif';c.textAlign='center';c.fillText(s.text,256,64,490);t.update();
   const m=new B.StandardMaterial(s.text,scene);mats.set(planeKey++,m);m.emissiveTexture=t;m.emissiveColor=B.Color3.White();m.disableLighting=true;
   const plane=ownMesh(B.MeshBuilder.CreatePlane(s.text,{width,height:.8},scene));plane.material=m;plane.parent=group;plane.position.set(s.x,s.y,s.z);plane.rotation.y=s.turn;plane.isPickable=false;
  }
  for(const [x,y,z] of quarter===yard?[[-69,5,-144],[-25,5,-144],[-8,2.8,-106],[-53,8,-119]]:[[-120,5,-135],[-120,5,-108]]){
   const light=new B.PointLight('industrial-worklight',new B.Vector3(x,y,z),scene);lights.push(light);light.diffuse=new B.Color3(1,.86,.66);light.range=22;light.intensity=105;light.radius=.7;
  }
  }catch(error){
   if(staticOnly)try{disposeGeometry();}catch(cleanupError){
    const failure=new AggregateError([error,cleanupError],'Industrial static construction and cleanup failed');
    // Retain exact cleanup responsibility when rollback itself fails.
    failure.retryCleanup=disposeGeometry;throw failure;
   }
   throw error;
  }
  if(staticOnly)return Object.freeze({quarter,streetFloors:Object.freeze(streetFloors),dispose:disposeGeometry});
  // Same quarter-owned actor registry as the ordinary city gates. No private
  // geometry build mounts actors unless the district builder requests it.
  let streetPair=null,disposed=false;
  const gates=root.VoidGates.build({B,scene,parent,quality,quarter,instance,actorPeople:()=>disposed?null:streetPair?.made?.people});
  let previous=null,elapsed=0,retry=0;
  function prepare(){
   if(quarter===yard){
    const model=root.VoidVehicleRules?.RIG_MODEL;
    if(model)root.VoidAssets?.requestModel?.(model.id,{src:model.src},scene);
   }
  }
  function tick(time){
   if(disposed)return;
   const dt=previous===null?0:Math.max(0,Math.min(.12,time-previous));previous=time;elapsed+=dt;retry-=dt;streetPair?.tick(dt);gates.tick(dt,time);
   const model=root.VoidVehicleRules?.RIG_MODEL;
   if(quarter===yard&&!rigs.length&&retry<=0&&model&&root.VoidAssets?.container(model.id)){
    for(const x of [-68,-47,-26]){const rig=instance(model.id,group);if(rig){rig.position.set(x,0,-81.6);if(model.headlights)root.VoidVehicleLights?.headlights(B,scene,rig,model.headlights);rigs.push(rig);}}
    if(rigs.length===3)for(const m of rigFallback)m.setEnabled(false);
   }
   for(const w of data.workers){
    if(!w.node&&retry<=0){w.node=instance?.('crowd:'+w.look,group);if(w.node)w.anim=root.VoidCrowd?.animate?.(w.node,w.look,'idle');}
    if(!w.node)continue;
    const phase=elapsed%40,walk=!w.clerk&&(phase<13||(phase>=20&&phase<33));
    const offset=w.clerk?0:phase<13?phase:phase<20?13:phase<33?33-phase:0;
    w.node.position.set(w.x,0,w.z+offset);w.node.rotation.y=w.clerk||phase>=20?Math.PI:0;
    const action=walk?'walk':phase<20?'work':'idle';if(action!==w.action){w.anim?.play?.(action);w.action=action;}
   }
   if(retry<=0)retry=1;
  }
  function dispose(){if(disposed)return;disposed=true;try{streetPair?.dispose();}catch{}gates.dispose();for(const w of data.workers)w.anim?.dispose?.();
   disposeGeometry();}
  try{streetPair=startStreetPair?.({B,scene,parent,quality,where:{scene:'street',quarter}})||null;}
  catch(error){try{dispose();}catch{}throw error;}
  return {quarter,gates,streetPair,streetFloors:Object.freeze(streetFloors),bladeWords:[],wallScreens:[],tick,prepare,dispose};
 }
 if(typeof document!=='undefined'){
  const timer=setInterval(()=>{
   if(typeof VoidInteractions==='undefined'||!VoidInteractions.register||typeof announce==='undefined')return;
   clearInterval(timer);
   VoidInteractions.register('industrial-check-in',({resume})=>{announce('Receiving · Driver check-in is open. No ground loads are assigned.');resume();});
   VoidInteractions.register('industrial-departures',({resume})=>{announce(connections.destinations.map(d=>d.name).join(' · ')||'High-speed rail · No scheduled departures.');resume();});
   VoidInteractions.register('industrial-board',async({item,resume})=>{
    const r=connections.destinations.find(d=>d.id===item.destination);
    if(!r||!VoidExplorationData.locations[r.walk]){announce('Service unavailable.');resume();return;}
    await enterWalking(r.walk,{spawn:r.spawn.slice(),yaw:r.yaw||0,quarter:r.quarter,silent:true});
   });
  },300);
 }
 // Geometry-only construction is deliberately not a street mount or travel grant.
 function buildStaticDestination({scene,parent,quality,quarter}){
  if(!Object.hasOwn(quarters,quarter)||!scene||parent?.getScene?.()!==scene||parent?.isDisposed?.()!==false)throw new TypeError('Invalid static industrial destination owner');
  return build({scene,parent,quality,quarter},true);
 }
 const api={addDestination,yard,station,quarters,gates,connections,layout,build,buildStaticDestination};
 root.VoidIndustrial=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
