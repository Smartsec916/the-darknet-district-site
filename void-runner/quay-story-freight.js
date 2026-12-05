/* Mission 014 uses a dedicated surface truck. Its two loads follow the saved objectives. */
(function(root){
 'use strict';
 const mission='m014-two-deliveries',rig='warehouse-01-freight',city='planet-low-quay';

 function stage(s){
  const records=s?.universe?.missions||{},m=records[mission];
  if(m?.completed)return 'done';
  if(m?.acquired){const o=m.objectives||{};return o.loam?'electronics':o.collect?'driving':o.nia?'full':'loading';}
  return records['m013-west-quay-delivery']?.acquired?'empty':null;
 }
 function parked(s){try{const [id,x,z,yaw]=JSON.parse(s.story.flags.m014TruckPark);if(typeof id==='string'&&[x,z,yaw].every(Number.isFinite))return {id,x,z,yaw};}catch{}return null;}
 function put(s,id,p){s.story.flags.m014TruckPark=JSON.stringify([id,Math.round(p.x*10)/10,Math.round(p.z*10)/10,Math.round(p.yaw*100)/100]);}
 function receivers(site,bay,receiver){return site==='farm'?[{id:'greenhouse-receiver',label:'SPEAK WITH VENN',x:bay.x-6,z:bay.z,model:'vesper-mechanic'}]:
  site==='high'?[{id:'high-quay-receiver',label:'CHECK IN WITH SYN-7',x:receiver.x,z:receiver.z,model:'communion-worker'}]:[];}
 function actor(scene,parent,id,src,x,y,z,yaw,clip,optic=false){
  const B=root.BABYLON;
  return root.VoidAssets.loadContainer({src},scene,undefined,'quay-story:'+id).then(c=>{
   if(parent.isDisposed()||scene.isDisposed)return;
   const a=new B.TransformNode(id,scene);a.parent=parent;a.position.set(x,y,z);a.rotation.y=yaw;
   const inst=c.instantiateModelsToScene(n=>id+'-'+n,false);for(const n of inst.rootNodes)n.parent=a;
   root.VoidAssets.ownInstance(inst,a);
   root.VoidLipSync?.bind(a,id==='plugplay-nia'?'nia':id);
   inst.animationGroups.find(g=>clip.test(g.name))?.start(true);
   if(optic){
    const mesh=a.getChildMeshes().find(m=>m.skeleton),head=mesh?.skeleton?.bones.find(b=>/head$/i.test(b.name));
    const plate=B.MeshBuilder.CreateBox('receiver-optic',{width:.115,height:.054,depth:.055},scene);
    const lens=B.MeshBuilder.CreateSphere('receiver-lens',{diameter:.033,segments:8},scene);
    const metal=new B.StandardMaterial('receiver-optic-housing',scene),glass=new B.StandardMaterial('receiver-optic-glass',scene);
    metal.diffuseColor=new B.Color3(.19,.21,.23);glass.emissiveColor=new B.Color3(.16,.72,.74);
    plate.material=metal;lens.material=glass;plate.parent=a;plate.position.set(.057,1.64,.097);lens.parent=plate;lens.position.z=.033;
    if(head){
     const inverse=a.computeWorldMatrix(true).clone().invert(),local=new B.Vector3();
     const obs=scene.onBeforeRenderObservable.add(()=>{
      B.Vector3.TransformCoordinatesToRef(head.getAbsolutePosition(mesh),inverse,local);
      if(local.y>1.35&&local.y<1.85)plate.position.set(local.x+.057,local.y+.10,local.z+.097);
     });
     a.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(obs));
    }
    a.onDisposeObservable.addOnce(()=>{metal.dispose();glass.dispose();});
   }
   return a;
  });
 }
 function cargo(scene,parent){
  const B=root.BABYLON,goods=new B.TransformNode('electronics-half',scene),loam=new B.TransformNode('living-loam-half',scene);goods.parent=loam.parent=parent;
  const mats=[];
  function material(name,r,g,b){const m=new B.StandardMaterial(name,scene);m.diffuseColor=new B.Color3(r,g,b);mats.push(m);return m;}
  const crate=material('electronics-transit-case',.21,.25,.27),metal=material('ingot-band',.51,.54,.52),copper=material('reclaimed-copper',.69,.34,.16),seal=material('sealed-loam',.22,.31,.24);
  function box(id,p,x,y,z,w,h,d,mat){const m=B.MeshBuilder.CreateBox(id,{width:w,height:h,depth:d},scene);m.parent=p;m.position.set(x,y,z);m.material=mat;return m;}
  function cylinder(id,p,x,y,z,d,h,mat){const m=B.MeshBuilder.CreateCylinder(id,{diameter:d,height:h,tessellation:16},scene);m.parent=p;m.position.set(x,y,z);m.material=mat;return m;}
  const tex=new B.DynamicTexture('loam-handling-mark',{width:256,height:64},scene,false);tex.drawText('KEEP ALIVE',12,44,'bold 36px sans-serif','#232b25','#d8d4aa',false);const label=material('loam-handling-label',1,1,1);label.diffuseTexture=tex;
  for(const side of [-.56,.56]){
   box('gallium-wafer-case',goods,side,1.7,-5.4,.95,.88,1.7,crate);
   for(let i=0;i<3;i++)box('banded-ingots',goods,side,1.4+i*.22,-7.05,.91,.18,1.1,metal);
   cylinder('copper-spool',goods,side,1.83,-8.6,.92,1.15,copper);
   for(const z of [-10.4,-12,-13.6]){
    cylinder('sealed-loam-canister',loam,side,1.97,z,.98,1.48,seal);cylinder('canister-lid',loam,side,2.73,z,1.01,.10,metal);
    box('keep-alive',loam,side+Math.sign(side)*.475,2.17,z,.025,.19,.55,label);
   }
  }
  const repeatLoad=new B.TransformNode('quay-manifest-pallets',scene);repeatLoad.parent=parent;
  for(const z of [-5.6,-8.7,-11.8]){
   box('freight-case',repeatLoad,0,1.95,z,2.04,1.38,2.55,crate);
   for(const offset of [-.82,.82])box('case-band',repeatLoad,0,1.95,z+offset,2.06,1.4,.095,metal);
  }
  parent.onDisposeObservable.addOnce(()=>{for(const m of mats)m.dispose();tex.dispose();});
  return phase=>{repeatLoad.setEnabled(phase==='manifest');goods.setEnabled(['loading','full','driving','electronics'].includes(phase));loam.setEnabled(['full','driving'].includes(phase));};
 }
 function deck(scene,parent,s){
  const B=root.BABYLON,m=new B.StandardMaterial('flatbed-steel',scene);m.diffuseColor=new B.Color3(.19,.22,.23);
  const bed=B.MeshBuilder.CreateBox('freight-flatbed',{width:2.5,height:.34,depth:11.8},scene);bed.parent=parent;bed.position.set(0,1.09,-9.3);bed.material=m;
  for(const z of [-12.3,-13.6])for(const n of [-1,1]){const wheel=B.MeshBuilder.CreateCylinder('rear-wheel',{diameter:1,height:.32,tessellation:16},scene);wheel.rotation.z=Math.PI/2;wheel.parent=parent;wheel.position.set(n*1.02,.5,z);wheel.material=m;}
  const paint=cargo(scene,parent);let last;const tick=()=>{const now=s.story?.flags?.quayCargoRig===rig?'manifest':stage(s);if(now!==last){paint(now);last=now;}};tick();
  const obs=scene.onBeforeRenderObservable.add(tick);parent.onDisposeObservable.addOnce(()=>{scene.onBeforeRenderObservable.remove(obs);m.dispose();});
 }
 const api={deck,mission,rig,city,stage,parked,put,receivers,actor,cargo};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidQuayStoryFreight=api;
})(globalThis);
