/* Building-sized holograms over NeoChinatown's checkpoints (the owner, 7 Dec 2026: "turn [Lil Pinky] into a building sized hologram, maybe using code for the graphic.
   Put her over the security vestibule between Old Town and the next area to the north. Seen from both areas.").
   build({B,scene,parent,quality,quarter}) -> {tick(dt), list, dispose()}   (called by ncz-gates.js for each quarter's build)

   The picture is a flat image, like the Low Quay club posters (docs/development/AD_SCREENS.md): Lil Pinky's licensed model was rendered once, offline, dancing a
   9.4-second stretch of her own pole routine (113 frames at 12 a second, the loop's last frames crossfaded into its first), and packed into one sheet. Nothing here
   loads a character model, skeleton or animation. The hologram look is code: the shader below crossfades the frames, tints them, adds scanlines, a rising sweep,
   flicker, colour fringing and the odd glitch, and adds the light over the city instead of covering it.
   The sheet is a licensed render, so it lives in the private asset repository (void-runner/assets/ads/holo/) and joins the site at the Pages build, like the posters.
   If it is missing, the projector stands on the roof and nothing is drawn above it.
   The North Gate is built whole in both Old Town and The Avenue (ncz-gates.js), and so is this: the figure turns about its upright axis to face whoever looks. */
(function(root){
 'use strict';
 const base=typeof document!=='undefined'&&document.currentScript?new URL('.',document.currentScript.src):null;
 /* One entry per hologram. at: [x, z] in the city's metres. roof: the height of the roof it stands on (the North Gate's bridge, ncz-gates.js: top 25 + .3 roof slab).
    height: the figure, head to heels, in metres. sheet: the frame sheet and how it is laid out (feet / head: where her heels and the top of her head reach, as a
    share of a frame's height from its bottom, measured on the sheet). Change any of these to resize, move or switch one off (enabled:false). opacity: how solid she looks (1 = fully lit; the owner, 7 Dec 2026: "slightly more
    transparent", from .8 to .56). */
 const HOLOGRAMS=[
  {id:'north-gate-lil-pinky',name:'Lil Pinky',gate:'north',quarters:['oldtown','avenue'],at:[61,-23],roof:25.3,height:28,enabled:true,
   sheet:{src:'assets/ads/holo/lil-pinky.webp',frames:113,cols:14,rows:9,fps:12,aspect:280/448,feet:.207,head:.78},
   tint:{low:'#ff3fb8',high:'#5fe6ff'},power:1.4,opacity:.56,glitch:1}];
 const holograms=()=>HOLOGRAMS;
 const plan=h=>{const S=h.sheet,tall=h.height/(S.head-S.feet),wide=tall*S.aspect,lift=.9;   // lift: the projector's top above the roof
  return {tall,wide,centreY:h.roof+lift-S.feet*tall+tall/2,feetY:h.roof+lift,headY:h.roof+lift+h.height};};
 const VERT=`precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 worldViewProjection;varying vec2 vUV;void main(){vUV=uv;gl_Position=worldViewProjection*vec4(position,1.0);}`;
 const FRAG=`precision highp float;varying vec2 vUV;uniform sampler2D sheet;uniform float time,frames,cols,rows,fps,feet,power,glitch,ready,opacity;uniform vec3 tintA,tintB;
float hash(float n){return fract(sin(n)*43758.5453);}
vec4 cell(float f,vec2 uv){uv=clamp(uv,vec2(.002),vec2(.998));float c=mod(f,cols),r=floor(f/cols);return texture2D(sheet,vec2((c+uv.x)/cols,(r+1.0-uv.y)/rows));}
void main(){
 vec2 uv=vUV;
 float tick=floor(time*6.0),g=step(.9,hash(tick*1.31))*glitch,band=floor(uv.y*34.0);
 uv.x+=g*(hash(band+floor(time*30.0))-.5)*.07*step(.55,hash(band*1.7+tick));
 float t=time*fps,f0=floor(mod(t,frames)),f1=mod(f0+1.0,frames),k=fract(t),ca=.003+g*.012;
 vec4 a0=mix(cell(f0,uv),cell(f1,uv),k);
 float r=mix(cell(f0,uv+vec2(ca,0.)).r,cell(f1,uv+vec2(ca,0.)).r,k),b=mix(cell(f0,uv-vec2(ca,0.)).b,cell(f1,uv-vec2(ca,0.)).b,k);
 vec3 c=vec3(r,a0.g,b);float lum=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(lum),c,1.6),0.);
 vec3 tint=mix(tintA,tintB,smoothstep(.62,1.0,vUV.y));
 vec3 col=mix(c,tint*(.3+lum*1.7),.5);
 float e=a0.a-(cell(f0,uv+vec2(.005,0.)).a+cell(f0,uv-vec2(.005,0.)).a+cell(f0,uv+vec2(0.,.003)).a+cell(f0,uv-vec2(0.,.003)).a)*.25;
 col+=tintB*clamp(e*3.5,0.,1.)*1.6;
 float scan=.62+.38*sin(vUV.y*640.0-time*9.0);
 float sweep=smoothstep(.035,0.,abs(fract(vUV.y*.6-time*.07)-.5));
 float flick=.9+.1*hash(floor(time*24.0))-step(.985,hash(floor(time*3.0)+7.0))*.45;
 float alpha=a0.a*smoothstep(feet-.03,feet+.012,vUV.y)*(1.0-smoothstep(.84,.97,vUV.y))*ready;
 col=(col*scan*flick*power+tintB*sweep*.55)*alpha*opacity;
 gl_FragColor=vec4(col,alpha*opacity);}`;
 function build({B,scene,parent,quality,quarter}){
  const own=[],nodes=[],list=[];let clock=0,disposed=false,cleanupOutcome=null;
  if(!B||!scene)return {tick(){},list,dispose(){},cleanupSucceeded:()=>false,cleanupVerified:()=>false};
  if(!B.Effect.ShadersStore.gateHoloVertexShader){B.Effect.ShadersStore.gateHoloVertexShader=VERT;B.Effect.ShadersStore.gateHoloFragmentShader=FRAG;}
  const C=hex=>B.Color3.FromHexString(hex);
  for(const h of HOLOGRAMS){if(!h.enabled||!h.quarters.includes(quarter))continue;const p=plan(h),S=h.sheet;
   const n=new B.TransformNode('holo-'+h.id,scene);n.parent=parent;n.position.set(h.at[0],0,h.at[1]);nodes.push(n);n.metadata={hologram:h.id,figure:h.name};
   // the projector: a squat drum on the roof with a lit ring and a faint beam up to her heels
   const metal=new B.StandardMaterial('holo-metal',scene);metal.diffuseColor=C('#1b1d24');metal.specularColor=C('#3a3d48');own.push(metal);
   const ringM=new B.StandardMaterial('holo-ring',scene);ringM.disableLighting=true;ringM.emissiveColor=C(h.tint.low);own.push(ringM);
   const drum=B.MeshBuilder.CreateCylinder('holo-drum',{diameterTop:3.2,diameterBottom:4.2,height:.8,tessellation:24},scene);drum.material=metal;drum.parent=n;drum.position.y=h.roof+.4;
   const ring=B.MeshBuilder.CreateTorus('holo-ring',{diameter:3.1,thickness:.14,tessellation:32},scene);ring.material=ringM;ring.parent=n;ring.position.y=h.roof+.82;
   const beamM=new B.StandardMaterial('holo-beam',scene);beamM.disableLighting=true;beamM.emissiveColor=C(h.tint.high);beamM.alpha=.12;beamM.alphaMode=B.Constants.ALPHA_ADD;beamM.backFaceCulling=false;beamM.disableDepthWrite=true;own.push(beamM);
   const beam=B.MeshBuilder.CreateCylinder('holo-beam',{diameterTop:6,diameterBottom:2.6,height:2.4,tessellation:24,cap:B.Mesh.NO_CAP},scene);beam.material=beamM;beam.parent=n;beam.position.y=h.roof+.9+1.2;
   for(const m of [drum,ring,beam]){m.isPickable=false;m.receiveShadows=false;nodes.push(m);}
   // the figure: one upright plane that turns to face the viewer
   const mat=new B.ShaderMaterial('holo-'+h.id,scene,{vertex:'gateHolo',fragment:'gateHolo'},{attributes:['position','uv'],
    uniforms:['worldViewProjection','time','frames','cols','rows','fps','feet','power','glitch','ready','opacity','tintA','tintB'],samplers:['sheet'],needAlphaBlending:true});
   mat.backFaceCulling=false;mat.alphaMode=B.Constants.ALPHA_ONEONE;mat.disableDepthWrite=true;own.push(mat);
   const rel='assets/'+S.src.replace(/^assets\//,''),url=base?new URL(rel,base).href:rel;let ready=0;
   const tex=new B.Texture(url,scene,false,false,B.Texture.TRILINEAR_SAMPLINGMODE,()=>{ready=1;},()=>{console.warn('[hologram] sheet missing: '+S.src);});tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;own.push(tex);
   mat.setTexture('sheet',tex);mat.setFloat('frames',S.frames);mat.setFloat('cols',S.cols);mat.setFloat('rows',S.rows);mat.setFloat('fps',S.fps);mat.setFloat('feet',S.feet);
   mat.setFloat('power',h.power);mat.setFloat('glitch',quality==='low'?h.glitch*.5:h.glitch);mat.setColor3('tintA',C(h.tint.low));mat.setColor3('tintB',C(h.tint.high));mat.setFloat('ready',0);mat.setFloat('opacity',h.opacity);
   const plane=B.MeshBuilder.CreatePlane('holo-figure',{width:p.wide,height:p.tall},scene);plane.material=mat;plane.parent=n;plane.position.y=p.centreY;plane.billboardMode=B.Mesh.BILLBOARDMODE_Y;
   plane.isPickable=false;plane.receiveShadows=false;plane.alwaysSelectAsActiveMesh=true;plane.metadata={hologram:h.id};nodes.push(plane);
   const phase=Math.random()*S.frames/S.fps;
   list.push({id:h.id,plane,mat,ring:ringM,plan:p,tick(){mat.setFloat('time',clock+phase);mat.setFloat('ready',ready);ringM.emissiveColor=C(h.tint.low).scale(.75+.25*Math.sin(clock*2.2));}});}
  // The controller retains the exact owned references until it is released.
  // Callback completion and removal from the scene registries are separate
  // evidence; neither alone proves that the entire checkpoint was disposed.
  function cleanupVerified(){
   if(cleanupOutcome===null)return false;
   try{
    const registries=[scene.meshes,scene.transformNodes,scene.materials,scene.textures];
    return registries.every(Array.isArray)&&[...nodes,...own].every(resource=>registries.every(items=>!items.includes(resource)));
   }catch{return false;}
  }
  return {list,tick(dt){if(disposed)return;clock+=dt||0;for(const h of list)h.tick();},
   cleanupSucceeded:()=>cleanupOutcome===true,cleanupVerified,
   dispose(){if(disposed)return;disposed=true;let failed=false;
    for(const m of nodes)try{m.dispose(false,false);}catch{failed=true;}
    for(const o of own)try{o.dispose();}catch{failed=true;}
    list.length=0;cleanupOutcome=!failed;
   }};}
 const api={HOLOGRAMS,holograms,plan,build};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.VoidGateHologram=api;
})(typeof globalThis!=='undefined'?globalThis:this);
