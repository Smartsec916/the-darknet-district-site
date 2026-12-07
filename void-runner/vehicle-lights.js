/* Headlights for the freight rigs (the owner, 7 Dec 2026: "The trucks need headlights"). The rig model's own lamps are two small warm strips that light nothing.
   This adds what reads as a lit pair at night, without real lights (a real lamp per truck would make every material in a busy yard pay for it):
   a bright lens over each lamp, a soft flare that faces the viewer, a faint beam ahead, and a warm pool on the road in front.
   headlights(B, scene, parentNode, spec) -> {nodes, dispose()}. spec: {x, y, z} (the lamps' centres: ±x, height y, front face z, in the model's own metres)
   and optional reach (how far the pool and beam go). The parts are children of the vehicle's root, so they move, park and dispose with it.
   Used by vehicle.js (every drivable / parked rig) and ncz-industrial.js (the yard's parked rigs). */
(function(root){
 'use strict';
 const shared=new WeakMap();   // per scene: the two gradient textures and the four materials, made once
 function kit(B,sc){
  let k=shared.get(sc);if(k&&!k.flare.isDisposed?.())return k;
  const grad=(name,draw)=>{const t=new B.DynamicTexture(name,{width:128,height:128},sc,true);const g=t.getContext();g.clearRect(0,0,128,128);draw(g);t.update();t.hasAlpha=true;return t;};
  const flareT=grad('rig-headlight-flare',g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,250,236,1)');r.addColorStop(.18,'rgba(255,236,196,.75)');r.addColorStop(.5,'rgba(255,210,150,.16)');r.addColorStop(1,'rgba(255,200,140,0)');g.fillStyle=r;g.fillRect(0,0,128,128);});
  // the pool: an oval that fades to nothing on every edge
  const poolT=grad('rig-headlight-pool',g=>{const r=g.createRadialGradient(64,64,2,64,64,62);r.addColorStop(0,'rgba(255,232,190,.8)');r.addColorStop(.4,'rgba(255,220,170,.32)');r.addColorStop(1,'rgba(255,210,160,0)');g.fillStyle=r;g.fillRect(0,0,128,128);});
  const add=(name,tex,alpha)=>{const m=new B.StandardMaterial(name,sc);m.disableLighting=true;m.emissiveTexture=tex;m.opacityTexture=tex;m.diffuseColor=B.Color3.Black();m.specularColor=B.Color3.Black();
   m.alpha=alpha;m.alphaMode=B.Constants.ALPHA_ADD;m.disableDepthWrite=true;m.backFaceCulling=false;return m;};
  const lens=new B.StandardMaterial('rig-headlight-lens',sc);lens.disableLighting=true;lens.emissiveColor=B.Color3.FromHexString('#fff4dc');lens.diffuseColor=B.Color3.Black();lens.specularColor=B.Color3.Black();
  const beam=new B.StandardMaterial('rig-headlight-beam',sc);beam.disableLighting=true;beam.emissiveColor=B.Color3.FromHexString('#ffe2b4');beam.alpha=.011;beam.alphaMode=B.Constants.ALPHA_ADD;beam.disableDepthWrite=true;beam.backFaceCulling=true;   // outer faces only: seen from inside the cone (in front of the truck) it disappears
  k={flare:add('rig-headlight-flare',flareT,.9),pool:add('rig-headlight-pool',poolT,.32),lens,beam,own:[flareT,poolT]};k.flare.backFaceCulling=true;
  for(const m of [k.flare,k.pool,lens,beam])k.own.push(m);
  shared.set(sc,k);sc.onDisposeObservable?.addOnce(()=>shared.delete(sc));return k;}
 function headlights(B,sc,parentNode,spec){
  if(!B||!sc||!parentNode||!spec)return null;const k=kit(B,sc),nodes=[],reach=spec.reach||11;
  const put=(m,mat)=>{m.material=mat;m.parent=parentNode;m.isPickable=false;m.receiveShadows=false;m.doNotSyncBoundingInfo=true;nodes.push(m);return m;};
  for(const side of [-1,1]){const x=side*spec.x;
   const lens=put(B.MeshBuilder.CreateBox('rig-headlight-lens',{width:.46,height:.14,depth:.02},sc),k.lens);lens.position.set(x,spec.y,spec.z+.012);
   const flare=put(B.MeshBuilder.CreatePlane('rig-headlight-flare',{size:1.5},sc),k.flare);flare.position.set(x,spec.y,spec.z+.08);flare.rotation.y=Math.PI;   // faces ahead only: no glow seen from behind the truck
   // the beam: an open cone along +z, tipped slightly down toward the road
   const beam=put(B.MeshBuilder.CreateCylinder('rig-headlight-beam',{diameterTop:.3,diameterBottom:3.2,height:reach*.75,tessellation:14,cap:B.Mesh.NO_CAP},sc),k.beam);
   beam.rotation.x=Math.PI/2+.06;beam.position.set(x*1.05,spec.y-.28,spec.z+reach*.375);}
  const pool=put(B.MeshBuilder.CreateGround('rig-headlight-pool',{width:5.2,height:reach},sc),k.pool);pool.position.set(0,.05,spec.z+reach/2-.2);
  return {nodes,dispose(){for(const n of nodes)try{n.dispose(false,false);}catch{}nodes.length=0;}};}
 root.VoidVehicleLights={headlights};
})(typeof globalThis!=='undefined'?globalThis:this);
