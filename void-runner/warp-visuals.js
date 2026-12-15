/* WARP GRAPHIC (the owner, 8 Dec 2026: "warping should have a warp graphic, planets and asteroid should go past"). While a route is in its warp phase the
   Babylon flight view gets: a tunnel of light around the ship whose streaks rush past, bright streaks flying by inside and outside it, a glow ahead, and
   planets that sweep past one after another. Asteroids passing close are babylon-renderer.js (the rocks' flyby). Everything is built once per space scene,
   parented to it (disposed with it), and hidden outside warp. Strength follows the drive: it builds up at the start and fades with the deceleration.
   Reduced motion: only a faint, still tunnel. The pure timing (strength, planet passes, streak depth) is exported for tests. */
(function(root){
 'use strict';
 // Planets passing during the warp: when (fraction of the warp), how long, where beside the line of flight (metres, x right / y up), size (x 330 m)
 const PLANETS=[{at:.08,span:.34,x:-560,y:140,size:2.1,look:'kepler'},{at:.38,span:.32,x:700,y:-180,size:3.1,look:'meridian'},{at:.66,span:.28,x:-420,y:-300,size:1.5,look:'rusthaven'}];
 const TUNNEL={radius:17,length:1500,ahead:600},STREAKS={low:50,medium:110,high:170,ultra:220},PASS={from:3300,to:-1100};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 // 0..1: how hard the drive is pulling. Builds over the first 1.5 s, full in the middle, fades over the deceleration at the end.
 function strength(progress,seconds,decelerate=3){
  const t=progress*seconds;if(!(seconds>0))return 0;
  return clamp(Math.min(t/1.5,(seconds-t)/Math.max(.1,decelerate)),0,1);
 }
 // Where planet p is at this point of the warp, or null when it is not passing. z: metres ahead of the ship (negative: already behind).
 function planetPass(p,progress){
  const t=(progress-p.at)/p.span;if(t<0||t>1)return null;
  const e=t*t*(3-2*t)*.35+t*.65;   // a little slower far away, faster as it goes by
  return {x:p.x,y:p.y,z:PASS.from+(PASS.to-PASS.from)*e,t};
 }
 // A streak's depth ahead of the ship for travelled distance d (metres): it comes from far ahead, rushes past and starts again.
 function streakDepth(i,d){return TUNNEL.ahead+200-((d*3+i*137.3)%(TUNNEL.ahead+260));}
 // Distance, not render cadence, sets the texture phase for a given route.
 function tunnelPose(distance,k,still){
  const power=k*k*(3-2*k);
  return {offset:still?0:(distance*.0028)%1,tube:(still?.09:.56)*power,
   halo:(still?.12:.58)*power,trail:still?0:.74*power};
 }
 function create({B,scene,parent,quality='medium',planetTexture}){
  const owned=[],node=new B.TransformNode('warp-graphic',scene);node.parent=parent;node.setEnabled(false);
  // the tunnel: open cylinder along the flight line, seen from inside; its streak texture scrolls past
  const tex=new B.DynamicTexture('warp-tunnel-streaks',{width:512,height:1024},scene,true),g=tex.getContext();owned.push(tex);
  g.fillStyle='#000';g.fillRect(0,0,512,1024);
  for(let i=0;i<150;i++){const x=(i*97.31)%512,y=(i*331.7)%1024,len=82+(i*53)%378,w=.6+(i%5)*.42;
   for(const top of [y,y-1024]){if(top+len<=0)continue;
   const grad=g.createLinearGradient(0,top,0,top+len),c=i%5===0?'190,140,255':i%3===0?'255,214,150':'130,235,255',a=.55+(i%4)*.15;
   grad.addColorStop(0,'rgba('+c+',0)');grad.addColorStop(.7,'rgba('+c+','+a+')');grad.addColorStop(1,'rgba('+c+',0)');
   g.fillStyle=grad;g.fillRect(x,top,w,len);}}
  tex.update();tex.wrapU=tex.wrapV=B.Texture.WRAP_ADDRESSMODE;tex.uScale=2;tex.vScale=2;
  const tm=new B.StandardMaterial('warp-tunnel',scene);owned.push(tm);
  tm.disableLighting=true;tm.emissiveTexture=tex;tm.opacityTexture=tex;tex.getAlphaFromRGB=true;tm.alphaMode=B.Engine.ALPHA_ADD;tm.backFaceCulling=false;tm.emissiveColor=new B.Color3(.35,.45,.55);tm.disableDepthWrite=true;
  const tunnel=B.MeshBuilder.CreateCylinder('warp-tunnel',{diameter:TUNNEL.radius*2,height:TUNNEL.length,tessellation:quality==='low'?20:36,cap:B.Mesh.NO_CAP,sideOrientation:B.Mesh.BACKSIDE},scene);
  tunnel.parent=node;tunnel.rotation.x=Math.PI/2;tunnel.position.z=TUNNEL.length/2-TUNNEL.ahead/3;tunnel.material=tm;tunnel.isPickable=false;
  // the glow ahead, where the line of flight leads
  const glowTex=new B.DynamicTexture('warp-glow',{width:256,height:256},scene,false),gg=glowTex.getContext();owned.push(glowTex);
  const rg=gg.createRadialGradient(128,128,4,128,128,128);rg.addColorStop(0,'rgba(255,255,255,1)');rg.addColorStop(.18,'rgba(170,240,255,.85)');rg.addColorStop(.5,'rgba(120,110,255,.25)');rg.addColorStop(1,'rgba(0,0,0,0)');
  gg.fillStyle=rg;gg.fillRect(0,0,256,256);glowTex.update();glowTex.hasAlpha=true;
  const gm=new B.StandardMaterial('warp-glow',scene);owned.push(gm);gm.disableLighting=true;gm.emissiveTexture=glowTex;gm.opacityTexture=glowTex;gm.alphaMode=B.Engine.ALPHA_ADD;gm.disableDepthWrite=true;gm.backFaceCulling=false;
  const glow=B.MeshBuilder.CreatePlane('warp-glow',{size:520},scene);glow.parent=node;glow.position.z=1600;glow.material=gm;glow.isPickable=false;
  // streaks: thin bright rods along the line of flight, some inside the tunnel, some outside it
  const sm=new B.StandardMaterial('warp-streak',scene);owned.push(sm);sm.disableLighting=true;sm.emissiveColor=new B.Color3(.85,1,1);sm.alphaMode=B.Engine.ALPHA_ADD;sm.alpha=.9;sm.disableDepthWrite=true;
  const rod=B.MeshBuilder.CreateBox('warp-streak-source',{width:.085,height:.085,depth:1},scene);rod.parent=node;rod.material=sm;rod.isVisible=false;rod.isPickable=false;
  const streaks=Array.from({length:STREAKS[quality]??STREAKS.medium},(_,i)=>{const s=rod.createInstance('warp-streak');s.parent=node;s.isPickable=false;
   const a=i*2.399963,r=4+((i*.618034)%1)*42;s.position.x=Math.cos(a)*r;s.position.y=Math.sin(a)*r*.8;return s;});
  // passing planets: lit spheres with a little glow of their own so they read against the dark
  const planets=PLANETS.map((p,i)=>{const m=new B.StandardMaterial('warp-planet-'+i,scene);owned.push(m);
   const t=planetTexture?.(p.look);if(t){m.diffuseTexture=t;m.emissiveTexture=t;owned.push(t);}m.emissiveColor=new B.Color3(.32,.32,.36);m.specularColor=new B.Color3(.03,.03,.03);
   const s=B.MeshBuilder.CreateSphere('warp-planet-'+i,{diameter:330*p.size,segments:quality==='low'?20:40},scene);s.parent=node;s.material=m;s.isPickable=false;s.setEnabled(false);return s;});
  parent.onDisposeObservable?.addOnce(()=>{for(const o of owned)o.dispose();});
  const ahead=new B.Vector3();
  return {node,tunnel,streaks,planets,
   // snapshot route, flight basis and the renderer's canopyPosition; distance: metres travelled in the warp so far
   update({route,basis,place,distance,reducedMotion,time}){
    const warp=route?.phase==='warp';node.setEnabled(!!warp);if(!warp)return 0;
    const seconds=route.policy?.seconds||root.VoidWarp?.config.warpSeconds||20,progress=route.progress||0;
    const k=strength(progress,seconds,root.VoidWarp?.config.decelerationSeconds||3);
    // the whole graphic looks down the line of flight from the camera (at the origin)
    place(ahead,basis,0,0,100);node.position.set(0,0,0);node.lookAt(ahead);
    const pose=tunnelPose(distance,k,reducedMotion);
    tm.alpha=pose.tube;gm.alpha=pose.halo;glow.scaling.setAll(.7+.5*k);
    tex.vOffset=pose.offset;tex.uOffset=reducedMotion?0:((time||0)*.004)%1;
    const show=!reducedMotion&&k>.02;
    for(let i=0;i<streaks.length;i++){const s=streaks[i];s.setEnabled(show);if(!show)continue;
     s.position.z=streakDepth(i,distance);s.scaling.z=3+k*(12+(i%5)*8);}
    sm.alpha=pose.trail;
    for(let i=0;i<planets.length;i++){const s=planets[i],pass=reducedMotion?null:planetPass(PLANETS[i],progress);s.setEnabled(!!pass);
     if(pass){s.position.set(pass.x,pass.y,pass.z);s.rotation.y=(time||0)*.02+i;}}
    return k;
   }};
 }
 const api={PLANETS,TUNNEL,STREAKS,PASS,strength,planetPass,streakDepth,tunnelPose,create};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidWarpVisuals=api;
})(globalThis);
