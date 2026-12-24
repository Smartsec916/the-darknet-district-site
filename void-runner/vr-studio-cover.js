/* TEMPORARY: studio-cover
   Isolated clothes and face covering for studio-cast-1 and studio-cast-2.
   Set VoidStudioCover.ENABLED to false, or delete this file and the TEMPORARY
   hooks in vr-studio.js / void-runner.html, to remove the overlay. */
(function(root){
 'use strict';
 const CAST=['studio-cast-1','studio-cast-2'];
 // Bind-space sizes measured from the private Set_ studio rigs (Root at pelvis, Head at y=.84, +Z forward).
 const LOOKS={
  'studio-cast-1':{top:'#3a342f',lower:'#242226',sleeve:'#3a342f',mask:'#1a1c20',visor:'#2c343c',trim:'#6a5644',sleeves:true,skirt:false},
  'studio-cast-2':{top:'#6a3040',lower:'#2c1a22',sleeve:'#6a3040',mask:'#22161c',visor:'#4a2c38',trim:'#8a5848',sleeves:false,skirt:true}
 };
 let ENABLED=true,live=null;

 function babylon(k){return k?.B||root.BABYLON;}
 function jointsOf(node){
  const joints={};
  for(const n of node?.getDescendants?.()||[]){
   const key=String(n.name||'').split('Set_')[1];
   if(key)joints[key]=n;
  }
  return joints;
 }
 function color(B,hex){return B.Color3?.FromHexString?B.Color3.FromHexString(hex):hex;}
 function material(B,scene,name,hex,spec){
  const m=new B.StandardMaterial(name,scene);
  const diffuse=color(B,hex);
  m.diffuseColor=diffuse;
  m.specularColor=B.Color3?new B.Color3(spec,spec,spec):spec;
  if(m.specularPower!=null)m.specularPower=8;
  // Keep the temporary cloth readable under the studio's bright practicals.
  m.disableLighting=true;
  if(diffuse)m.emissiveColor=diffuse;
  else if(B.Color3?.Black)m.emissiveColor=B.Color3.Black();
  m.backFaceCulling=false;
  return m;
 }
 function make(B,scene,kind,name,opts){
  const MB=B.MeshBuilder||{};
  const fn=kind==='sphere'?MB.CreateSphere:kind==='box'?MB.CreateBox:MB.CreateCylinder;
  const m=fn?fn(name,opts,scene):{
   name,metadata:{},
   position:{x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}},
   rotation:{x:0,y:0,z:0},
   scaling:{x:1,y:1,z:1,set(x,y,z){this.x=x;this.y=y;this.z=z;},setAll(v){this.x=this.y=this.z=v;}},
   dispose(){this.disposed=true;}
  };
  m.isPickable=false;
  return m;
 }
 function put(mesh,joint,x,y,z,rx=0,ry=0,rz=0){
  mesh.parent=joint;
  if(mesh.position?.set)mesh.position.set(x,y,z);else mesh.position={x,y,z};
  if(mesh.rotation){mesh.rotation.x=rx;mesh.rotation.y=ry;mesh.rotation.z=rz;}
  return mesh;
 }

 function dress(B,scene,node,look){
  const joints=jointsOf(node);
  if(!joints.Root||!joints.Head)return null;
  const owned=[],meshes=[];
  const keep=(m,mat)=>{m.material=mat;meshes.push(m);owned.push(m);return m;};
  const cloth=material(B,scene,node.name+'-cover-top',look.top,.03);
  const pants=material(B,scene,node.name+'-cover-lower',look.lower,.03);
  const sleeveMat=look.sleeves?material(B,scene,node.name+'-cover-sleeve',look.sleeve,.03):null;
  const maskMat=material(B,scene,node.name+'-cover-mask',look.mask,.08);
  const visorMat=material(B,scene,node.name+'-cover-visor',look.visor,.28);
  const trimMat=material(B,scene,node.name+'-cover-trim',look.trim,.06);
  owned.push(cloth,pants,maskMat,visorMat,trimMat);if(sleeveMat)owned.push(sleeveMat);

  keep(put(make(B,scene,'cylinder',node.name+'-cover-top',{height:.74,diameterTop:.54,diameterBottom:.58,tessellation:16}),joints.Root,0,.46,.02),cloth);
  keep(put(make(B,scene,'cylinder',node.name+'-cover-collar',{height:.07,diameter:.32,tessellation:12}),joints.Root,0,.80,.01),trimMat);
  if(look.skirt){
   keep(put(make(B,scene,'cylinder',node.name+'-cover-skirt',{height:.46,diameterTop:.58,diameterBottom:.72,tessellation:16}),joints.Root,0,-.14,.01),pants);
  }else{
   keep(put(make(B,scene,'cylinder',node.name+'-cover-shorts',{height:.36,diameterTop:.58,diameterBottom:.62,tessellation:16}),joints.Root,0,-.12,.01),pants);
  }

  for(const side of ['L','R']){
   const hip=joints[side+'Hip'],knee=joints[side+'Knee'],arm=joints[side+'Arm'],elbow=joints[side+'Elbow'];
   if(hip&&knee){
    const kx=knee.position?.x||0,ky=knee.position?.y??-.58,kz=knee.position?.z||0;
    const thigh=make(B,scene,'cylinder',node.name+'-cover-thigh-'+side,{height:Math.hypot(kx,ky,kz)*.92,diameter:.24,tessellation:10});
    keep(put(thigh,hip,kx*.5,ky*.5,kz*.5,Math.atan2(Math.hypot(kx,kz),-ky||.0001),0,0),pants);
   }
   if(look.sleeves&&arm&&elbow){
    const ex=elbow.position?.x||0,ey=elbow.position?.y??-.22,ez=elbow.position?.z||0;
    const sleeve=make(B,scene,'cylinder',node.name+'-cover-sleeve-'+side,{height:Math.hypot(ex,ey,ez)*.88,diameter:.15,tessellation:10});
    keep(put(sleeve,arm,ex*.5,ey*.5,ez*.5,Math.atan2(Math.hypot(ex,ez),-ey||.0001),0,Math.atan2(ex,ez||.0001)),sleeveMat);
   }
  }

  const mask=make(B,scene,'sphere',node.name+'-cover-mask',{diameter:.36,segments:12});
  keep(put(mask,joints.Head,0,.10,.09),maskMat);
  if(mask.scaling?.set)mask.scaling.set(1.06,.98,.88);
  keep(put(make(B,scene,'box',node.name+'-cover-visor',{width:.30,height:.10,depth:.05}),joints.Head,0,.12,.165),visorMat);
  keep(put(make(B,scene,'box',node.name+'-cover-strap-l',{width:.035,height:.03,depth:.22}),joints.Head,.14,.12,.02),maskMat);
  keep(put(make(B,scene,'box',node.name+'-cover-strap-r',{width:.035,height:.03,depth:.22}),joints.Head,-.14,.12,.02),maskMat);

  return {
   node,meshes,
   dispose(){
    for(const item of owned)try{item.dispose?.();}catch{}
    owned.length=0;meshes.length=0;
   }
  };
 }

 function clearLive(){
  if(!live)return;
  live.disposed=true;
  for(const piece of live.pieces)piece.dispose();
  live.pieces.length=0;live.nodes=[];
 }

 function attach(k,nodes){
  clearLive();
  const B=babylon(k),scene=k?.scene;
  const overlay={
   pieces:[],nodes:(nodes||[]).filter(Boolean),disposed:false,
   update(){
    if(overlay.disposed)return;
    if(!ENABLED){
     for(const piece of overlay.pieces)piece.dispose();
     overlay.pieces.length=0;return;
    }
    if(!B||!scene)return;
    const dressed=new Set(overlay.pieces.map(p=>p.node));
    for(const node of overlay.nodes){
     if(dressed.has(node))continue;
     const look=LOOKS[node.name];
     if(!look)continue;
     const piece=dress(B,scene,node,look);
     if(piece)overlay.pieces.push(piece);
    }
   },
   dispose(){
    if(live===overlay)clearLive();
    else{overlay.disposed=true;for(const piece of overlay.pieces)piece.dispose();overlay.pieces.length=0;}
   },
   get meshes(){return overlay.pieces.flatMap(p=>p.meshes);}
  };
  live=overlay;
  overlay.update();
  return overlay;
 }

 const api={
  CAST,LOOKS,attach,dress,jointsOf,
  get ENABLED(){return ENABLED;},
  set ENABLED(v){ENABLED=!!v;if(!ENABLED)live?.update();else live?.update();},
  setEnabled(v){api.ENABLED=v;return ENABLED;},
  get live(){return live;}
 };
 if(typeof module==='object')module.exports=api;else root.VoidStudioCover=api;
})(globalThis);
