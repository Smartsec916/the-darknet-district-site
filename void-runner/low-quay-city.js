/* LOW QUAY, the end of the line (the owner's direction, 27 Nov 2026): the security vestibule where the rail enters the city, the dark tunnel with a repeating series of wall lamps,
   the underground subway station (platform, tiled walls, pillars, benches, route map and board as plain graphics, stairs and an escalator up) and the pedestrian-only quay city above it:
   the main walk, side passages between tall buildings mirrored across it, the food court, and the canal ring with its three bridges (layout: low-quay.js). No roads, no vehicles, no road markings, no traffic lights.
   No white lights: every lamp is a colour (amber, orange, teal, blue, magenta, green, red). Signs carry only the owner's text (LOW QUAY, HIGH-SPEED RAIL); the vestibule's
   SECURITY CHECKPOINT is generic wording and PROPOSED. Everything repeated is one built piece placed many times (low-quay.js kits and instances). Presentation only: the collision boxes
   and the two train interactions come from low-quay.js. Called from VoidLowQuay.build with its helpers. */
(function(root){
 'use strict';
 const api={warehouseScreens,beyondWarehouse};
 // A whole world-space bounding box must project inside a single solid face.
 // Insetting its edges leaves space around doorways, silhouette edges and glowing trim.
 function insideFaceRange(lo,hi,eye,t0,t1,min,max){
  const a=lo-eye,b=hi-eye;
  return eye+Math.min(a*t0,a*t1)>min+.4&&eye+Math.max(b*t0,b*t1)<max-.4;
 }
 function behindFace(box,eye,axis,side,wall){
  const cross=axis==='x'?'z':'x',plane=side>0?wall.min[axis]:wall.max[axis];
  const depth=(plane-eye[axis])*side;
  if(depth<=wall.clearance)return false;
  const lo=box.minimumWorld,hi=box.maximumWorld;
  const near=((side>0?lo:hi)[axis]-eye[axis])*side,far=((side>0?hi:lo)[axis]-eye[axis])*side;
  if(near<=depth+.1)return false;
  const t0=depth/far,t1=depth/near;
  return insideFaceRange(lo[cross],hi[cross],eye[cross],t0,t1,wall.min[cross],wall.max[cross])&&
   insideFaceRange(lo.y,hi.y,eye.y,t0,t1,wall.min.y,wall.max.y);
 }
 // Derive blockers from the actual warehouse wall boxes, omitting lintels
 // so both the staff door and the full roll-up stay open even at steep angles.
 function warehouseScreens(layout){
  return layout.WAREHOUSES.flatMap(w=>layout.warehouseParts(w).filter(p=>p.h===w.h).map(p=>({
   axis:p.w<p.d?'x':'z',clearance:2,
   min:{x:p.x-p.w/2,y:0,z:p.z-p.d/2},max:{x:p.x+p.w/2,y:p.h,z:p.z+p.d/2}
  })));
 }
 function beyondWarehouse(bounds,eye,screens){
  const {minimumWorld:l,maximumWorld:h}=bounds;
  if(l.x< -55||l.z<315||h.z>476||h.y>5||l.y< -1)return false;
  // Rest bounds omit motion. Extend for gestures, head turns and seated poses.
  const box={minimumWorld:{x:l.x-3,y:l.y-1,z:l.z-3},maximumWorld:{x:h.x+3,y:h.y+2,z:h.z+3}};
  for(const wall of screens){
   const axis=wall.axis,side=eye[axis]<wall.min[axis]?1:eye[axis]>wall.max[axis]?-1:0;
   if(side&&behindFace(box,eye,axis,side,wall))return true;
  }
  return false;
 }
 function previewOcclusion(scene,parent,blocks){
  const wrapped=new Map(),faces=[],target=/^(court-stall-|court-divider-|court-booth-|club-booth|utility-vehicle-|lowquay:robot-)/;
  let eye=null,cell=null;
  const corners=[],opaque=new Map();
  function solid(mesh){
   if(opaque.has(mesh))return opaque.get(mesh);
   const mat=mesh?.material,ok=!!(mesh?.isEnabled()&&mesh.isVisible&&mesh.visibility===1&&mat&&mat.alpha===1&&!mat.disableDepthWrite&&!mat.needAlphaBlending()&&!mat.needAlphaTesting());
   opaque.set(mesh,ok);return ok;
  }
  function prepare(){
   eye=null;opaque.clear();
   const cam=scene.activeCamera;
   if(cam?.name!=='presentation-camera'||cam.cameraRigMode||scene.activeCameras?.length||root.VoidDeviceCamera?.active||root.VoidZoom?.now()<1)return;
   const m=parent.getWorldMatrix().m;
   // Only the city's usual translation is supported. Other transforms fall back to normal drawing.
   if(m[0]!==1||m[5]!==1||m[10]!==1||m[1]||m[2]||m[4]||m[6]||m[8]||m[9])return;
   eye=cam.globalPosition;
   const x=Math.floor(eye.x),y=Math.floor(eye.y),z=Math.floor(eye.z);
   if(cell&&x===cell.x&&y===cell.y&&z===cell.z&&m[12]===cell.tx&&m[13]===cell.ty&&m[14]===cell.tz&&cam.minZ===cell.near)return;
   cell={x,y,z,tx:m[12],ty:m[13],tz:m[14],near:cam.minZ};
   faces.length=0;corners.length=0;
   for(let i=0;i<8;i++)corners.push({x:x+(i&1),y:y+((i>>1)&1),z:z+((i>>2)&1)});
   // A face hides a box throughout this cell only if the same face covers it from every corner.
   // Each edge of the face defines a half-space of valid eyes for each vertex of the box.
   for(const block of blocks){
    const mesh=block.mesh;if(!solid(mesh))continue;
    const [x0,x1,y0,y1,z0,z1]=block.bounds;
    const wall=block.world;
    wall.clearance=Math.max(2,cam.minZ*4);
    wall.min.x=x0+m[12];wall.max.x=x1+m[12];wall.min.y=y0+m[13];wall.max.y=y1+m[13];wall.min.z=z0+m[14];wall.max.z=z1+m[14];
    for(const axis of ['x','z']){
     const side=eye[axis]<wall.min[axis]?1:eye[axis]>wall.max[axis]?-1:0;
     if(side){const face=block.faces[axis];face.side=side;face.mesh=mesh;faces.push(face);}
    }
   }
  }
  function attach(mesh){
   if(!target.test(mesh.name)||wrapped.has(mesh))return;
   const original=mesh.isInFrustum,own=Object.hasOwn(mesh,'isInFrustum');
   let tested=null,occluder=null,lx,ly,lz,hx,hy,hz;
   mesh.isInFrustum=function(planes){
    if(!original.call(this,planes))return false;
    if(!eye||planes!==scene.frustumPlanes||this.hasThinInstances||this.hasInstances||this.skeleton||this.morphTargetManager)return true;
    const box=this.getBoundingInfo().boundingBox,lo=box.minimumWorld,hi=box.maximumWorld;
    if(tested!==cell){
     tested=cell;occluder=null;lx=lo.x;ly=lo.y;lz=lo.z;hx=hi.x;hy=hi.y;hz=hi.z;
     for(const face of faces){
      if(corners.every(c=>behindFace(box,c,face.axis,face.side,face.wall))){occluder=face.mesh;break;}
     }
    }
    // Moving targets immediately resume ordinary drawing outside their certified bounds.
    return !occluder||lo.x<lx||lo.y<ly||lo.z<lz||hi.x>hx||hi.y>hy||hi.z>hz||!solid(occluder);
   };
   wrapped.set(mesh,()=>{if(own)mesh.isInFrustum=original;else delete mesh.isInFrustum;});
  }
  scene.meshes.forEach(attach);
  const add=scene.onNewMeshAddedObservable.add(attach);
  const remove=scene.onMeshRemovedObservable.add(mesh=>{wrapped.get(mesh)?.();wrapped.delete(mesh);});
  const before=scene.onBeforeActiveMeshesEvaluationObservable.add(prepare);
  const after=scene.onAfterActiveMeshesEvaluationObservable.add(()=>{eye=null;});

  return ()=>{scene.onNewMeshAddedObservable.remove(add);scene.onMeshRemovedObservable.remove(remove);
   scene.onBeforeActiveMeshesEvaluationObservable.remove(before);scene.onAfterActiveMeshesEvaluationObservable.remove(after);
   for(const restore of wrapped.values())restore();wrapped.clear();};
 }
 api.build=function(c){
  const {B,scene,parent,K,place,mat,glow,tex,sprite,hide,C,S,owned,textures,concD,conc,dark,steel,amber,blue,red,green,hazard,glass,Z,CX,SEG,WY,BLOCKS,quality,waterMat,STAIRS}=c,Y=c.CITY_Y;   // the quay city stands on ground Y above the viaduct; the tunnel and the subway station are under it
  const low=quality==='low',orange=glow('orange','#ff7a22',1.1),teal=glow('teal','#25c9c2',1),magenta=glow('magenta','#ff3fa6',1),violet=glow('violet','#8f5cff',1),dimTeal=glow('dimTeal','#12706e',.9);
  const sg=(key,w,h,draw,x,y,z,ry,k=1)=>{const t=tex(key,512,Math.round(512*h/w),draw),m=new B.StandardMaterial('lq-'+key,scene);m.diffuseColor=B.Color3.Black();m.emissiveTexture=t;m.disableLighting=true;m.specularColor=B.Color3.Black();t.level=k;owned.push(m);const p=B.MeshBuilder.CreatePlane('lq-'+key,{width:w,height:h},scene);p.material=m;p.position.set(x,y,z);p.rotation.y=ry;p.parent=parent;p.isPickable=false;return p;};
  const poolOf=(key,rgb,a)=>sprite(key,tex(key,128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba('+rgb+','+a+')');gr.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},true),true);
  const R=(()=>{let s=733;return ()=>((s=s*16807%2147483647)-1)/2147483646;})();
  // ---------------- the security vestibule (one reusable structure) ----------------
  const V=K(),vz0=Z.vestA,vz1=Z.vestB;
  const dk=mat('vdark','#1a1c20',{spec:.25}),band=mat('vband','#d6a018',{spec:.1});
  function vestibule(z0,z1){
   for(const sx of [1.2,16.8]){V.box(dk,1.6,8,z1-z0,sx,4,(z0+z1)/2);V.box(steel,.4,8,.4,sx+(sx<9?.9:-.9),4,z0+.2);V.box(steel,.4,8,.4,sx+(sx<9?.9:-.9),4,z1-.2);}
   V.box(dk,17.6,1.6,z1-z0,9,7.2,(z0+z1)/2);
   for(const zz of [z0,z1])for(let i=0;i<9;i++)V.box(i%2?dk:band,1.9,.7,.3,.5+i*1.95,6.4,zz);     // hazard header
   for(const zz of [z0+.3,z1-.3])for(const sx of [2.2,15.8]){V.box(steel,1.3,5.6,.5,sx,2.8,zz);V.box(amber,.12,5,.05,sx+(sx<9?.7:-.7),2.8,zz+(zz<(z0+z1)/2?-.28:.28));}   // blast-door leaves, drawn back
   for(const tx of [6,12]){for(const sx of [-1.9,1.9])V.box(steel,.35,4.4,.45,tx+sx,2.2,(z0+z1)/2);V.box(dk,4.15,.55,.6,tx,4.55,(z0+z1)/2);       // scanner arch
    for(let i=0;i<5;i++)V.box(i===2?red:green,.2,.12,.05,tx-.8+i*.4,4.55,(z0+z1)/2-.32);V.box(teal,3.4,.05,.05,tx,4.15,(z0+z1)/2-.3);}
   V.box(orange,15,.1,.3,9,6.9,(z0+z1)/2);
  }
  vestibule(vz0,vz1);const vk=V.done('vestibule');vk.forEach(m=>{m.isVisible=true;});
  sg('sign-sec',6,1.1,(g,w,h)=>{g.fillStyle='#1a0c04';g.fillRect(0,0,w,h);g.strokeStyle='#ff9a2a';g.lineWidth=6;g.strokeRect(5,5,w-10,h-10);g.fillStyle='#ffab3d';g.font='bold 62px sans-serif';g.textAlign='center';g.fillText('SECURITY CHECKPOINT',w/2,h*.67,w-44);},9,5.5,vz0-.45,0);   // PROPOSED wording
  // ---------------- the tunnel: ONE segment of shell and ONE lamp, placed in a row ----------------
  const TS=9,tN=Math.floor((Z.tunB-vz1)/TS),T=K(),tmat=mat('tunnel','#0b0c0e',{spec:.03});
  T.box(tmat,1.2,7.4,TS,1.4,3.7,0);T.box(tmat,1.2,7.4,TS,16.6,3.7,0);T.box(tmat,18.4,1.2,TS,9,7.4,0);
  const tun=T.done('tunnel');
  const L=K();L.box(orange,.3,.5,1.5,2.0,3.4,0);L.box(steel,.12,.12,1.9,1.88,3.4,0);L.box(orange,.3,.5,1.5,16.0,3.4,0);L.box(steel,.12,.12,1.9,16.12,3.4,0);const lampsT=L.done('tunnel-lamp');
  const gtex=tex('tglow',64,128,(g,w,h)=>{const gr=g.createRadialGradient(0,h/2,0,0,h/2,h*.5);gr.addColorStop(0,'rgba(255,150,60,.75)');gr.addColorStop(1,'rgba(255,130,40,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},true),gmat=sprite('tglow',gtex,true);
  const GL=K();GL.plane(gmat,3.2,2.4,2.03,3.4,0,Math.PI/2);GL.plane(gmat,3.2,2.4,15.97,3.4,0,-Math.PI/2);const tglow=GL.done('tunnel-glow');
  for(let i=0;i<tN;i++){const z=vz1+TS/2+i*TS;place(tun,0,0,z);place(lampsT,0,0,z);place(tglow,0,0,z);}
  // ---------------- the subway station under the city ----------------
  const hz0=Z.hallA,hz1=Z.hallB,H=5.2,tileTex=tex('tiles',256,256,(g,w,h)=>{g.fillStyle='#161b1f';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=32)for(let x=0;x<w;x+=32){const v=(R()*14)|0;g.fillStyle='rgb('+(26+v)+','+(40+v)+','+(44+v)+')';g.fillRect(x+1,y+1,30,30);}g.fillStyle='rgba(255,140,50,.18)';g.fillRect(0,h-34,w,6);}),tileM=new B.StandardMaterial('lq-tiles',scene);
  tileM.diffuseTexture=tileTex;tileM.specularColor=new B.Color3(.25,.3,.3);tileM.specularPower=48;tileM.maxSimultaneousLights=8;owned.push(tileM);
  const wallBox=(w,h,d,x,y,z)=>{const m=B.MeshBuilder.CreateBox('lq-hall-wall',{width:w,height:h,depth:d,faceUV:Array.from({length:6},(_,i)=>new B.Vector4(0,0,(i<2?w:d)/8,h/8))},scene);m.material=tileM;m.position.set(x,y,z);m.parent=parent;m.isPickable=false;return m;};
  wallBox(.8,H,hz1-hz0,-18.4,H/2,(hz0+hz1)/2);wallBox(.8,H,hz1-hz0,19.9,H/2,(hz0+hz1)/2);wallBox(3.7,H,.8,-16.35,H/2,hz1+.4);wallBox(19.2,H,.8,9.9,H/2,hz1+.4);wallBox(15,Y+1.2-H,.8,-7.1,H+(Y+1.2-H)/2,hz1+.4);   // the back wall, open at the stairwell (x -14.6..0.4); the headwall above it rises to a parapet on the quay
  wallBox(1,H,.8,-17.5,H/2,hz0-.4);wallBox(21.6,H,.8,-7,H/2,hz0-.4);
  S.box(concD,38.4,.6,hz1-hz0,.75,H+.3,(hz0+hz1)/2);                      // roof (the terrace's underside)
  const floorM=mat('hfloor','#44484e',{spec:.45,pow:48});const underpass=root.VoidRailUnderpass.city;
  for(const slab of [[-18.2,3.7,hz0,hz1],[16,19.5,hz0,hz1]])
   for(const [a,b,c,d] of underpass.cut(slab,underpass.holes))S.box(floorM,b-a,.54,d-c,(a+b)/2,-.23,(c+d)/2);   // platform floor either side of the line's deck (x 2..16)
  S.box(hazard,.3,.05,hz1-hz0-2,2.9,.06,(hz0+hz1)/2);S.box(red,.08,.04,hz1-hz0-2,3.3,.07,(hz0+hz1)/2);   // platform-edge markings
  // ceiling light rows and pillars
  const PL=K();PL.box(conc,.9,H,.9,0,H/2,0);PL.box(orange,.1,.12,.05,0,1.2,.47);PL.box(orange,.1,.12,.05,0,1.2,-.47);const pillars=PL.done('pillar');
  const CL=K();CL.box(dark,2.6,.12,.7,0,0,0);CL.box(teal,2.3,.06,.45,0,-.08,0);const ceilLamp=CL.done('ceil-lamp');
  const BN=K();BN.box(steel,2.2,.12,.6,0,.5,0);BN.box(steel,2.2,.7,.1,0,.9,-.28);BN.box(dark,.1,.5,.5,-.9,.25,0);BN.box(dark,.1,.5,.5,.9,.25,0);const bench=BN.done('bench');
  for(let z=hz0+6;z<hz1;z+=8){place(pillars,-6,0,z);if(!underpass.walkable(17.6,z))place(pillars,17.6,0,z);}   // clear of both tracks (the second train runs at x 12)
  for(let z=hz0+4;z<hz1;z+=6){
   place(ceilLamp,-10,H-.1,z);place(ceilLamp,1,H-.1,z);place(ceilLamp,9,H-.1,z);
   S.box(steel,17.5,.17,.25,-7.1,H-.18,z);
   S.box(teal,.12,.036,2.8,2.66,H-.32,z);
  }
  S.box(steel,.24,.31,hz1-hz0,2.81,H-.26,(hz0+hz1)/2);
  // the benches: three-seat station benches people sit on (station-benches.js; Kiko Bloom uses them). The plain kit stays only if that file is missing.
  const benchH=root.VoidStationBenches?.build({B,scene,parent,station:'low-quay-city',quality,material:{steel}});if(!benchH?.meshes.length)for(let z=hz0+8;z<hz1-4;z+=10)place(bench,-14.8,0,z,Math.PI/2);
  for(const [z,label] of [[root.VoidBoardingRamps.city.z,'BOARD  /  SPACE PORT'],[root.VoidBoardingRamps.outbound.z,'HIGH QUAY  /  VIA GREENHOUSE']]){
   sg('coastal-direction-'+z,5.2,.8,(g,w,h)=>{g.fillStyle='#10232a';g.fillRect(0,0,w,h);g.fillStyle='#83e3d2';g.font='bold 64px sans-serif';g.textAlign='center';g.fillText(label,w/2,h*.7,w-36);},z===root.VoidBoardingRamps.outbound.z?15.7:2.6,3.6,z,z===root.VoidBoardingRamps.outbound.z?-Math.PI/2:Math.PI/2,1);
  }
  sg('hq-underpass',6,.8,(g,w,h)=>{g.fillStyle='#10232a';g.fillRect(0,0,w,h);g.fillStyle='#83e3d2';g.font='bold 46px sans-serif';g.textAlign='center';g.fillText('HIGH QUAY LINE  /  USE UNDERPASS',w/2,h*.72,w-20);},-9,3,279.8,Math.PI,1);
  // the route map and departure board: plain graphics, no text
  sg('route-map',7,2.6,(g,w,h)=>{g.fillStyle='#07090d';g.fillRect(0,0,w,h);g.strokeStyle='#25c9c2';g.lineWidth=14;g.beginPath();g.moveTo(40,h*.7);g.lineTo(w*.4,h*.7);g.lineTo(w*.55,h*.3);g.lineTo(w-40,h*.3);g.stroke();g.strokeStyle='#ff3fa6';g.beginPath();g.moveTo(40,h*.3);g.lineTo(w*.3,h*.3);g.lineTo(w*.55,h*.7);g.lineTo(w-40,h*.7);g.stroke();g.fillStyle='#ffab3d';for(const [x,y] of [[w*.4,h*.7],[w*.55,h*.3],[w*.3,h*.3],[w*.55,h*.7]]){g.beginPath();g.arc(x,y,16,0,7);g.fill();}g.strokeStyle='#ffab3d';g.lineWidth=5;g.strokeRect(6,6,w-12,h-12);},-17.95,2.8,hz0+16,-Math.PI/2,1);
  sg('board',4.4,1.1,(g,w,h)=>{g.fillStyle='#07090d';g.fillRect(0,0,w,h);const cols=['#25c9c2','#ffab3d','#ff3fa6'];for(let i=0;i<4;i++){g.fillStyle=cols[i%3];g.fillRect(24,18+i*(h/4.3),70+R()*140,h/9);g.fillStyle='#8f5cff';g.fillRect(w-120,18+i*(h/4.3),90,h/9);}g.strokeStyle='#25c9c2';g.lineWidth=5;g.strokeRect(4,4,w-8,h-8);},-6,4.2,hz0+30,0,1);
  sg('sign-hall-rail',6,1,(g,w,h)=>{g.fillStyle='#0b2a4e';g.fillRect(0,0,w,h);g.strokeStyle='#4aa8ff';g.lineWidth=6;g.strokeRect(5,5,w-10,h-10);g.fillStyle='#7cc4ff';g.font='bold 72px sans-serif';g.textAlign='center';g.fillText('HIGH-SPEED RAIL',w/2,h*.7,w-44);},-17.95,4.2,hz0+30,-Math.PI/2,1);
  sg('sign-hall-quay',3.4,.9,(g,w,h)=>{g.fillStyle='#1b2a52';g.fillRect(0,0,w,h);g.fillStyle='#8fb6ff';g.font='bold 80px sans-serif';g.textAlign='center';g.fillText('LOW QUAY',w/2,h*.72,w-44);},-7,4.5,hz1-.45,Math.PI,1);
  // ---------------- stairs and escalator up to the quay ----------------
  const [s0,s1]=STAIRS,SL=s1-s0,NS=28,run=SL/NS,rise=Y/NS;   // the walk height follows VoidLowQuay.groundHeight(z): a straight ramp from s0 to s1 under the steps
  for(let i=0;i<NS;i++){S.box(concD,11,(i+1)*rise,run,-8.7,(i+1)*rise/2,s0+i*run+run/2);if(i%2===0)S.box(amber,11,.03,.06,-8.7,(i+1)*rise+.015,s0+i*run+.04);}
  S.box(concD,.6,Y+1.4,SL,-14.5,(Y+1.4)/2,s0+SL/2);S.box(concD,.6,Y+1.4,SL,.3,(Y+1.4)/2,s0+SL/2);S.box(concD,.4,Y+.6,SL,-3.05,(Y+.6)/2,s0+SL/2);S.box(steel,.08,.08,SL+1,-3.05,Y+.65,s0+SL/2);
  const escMat=new B.StandardMaterial('lq-esc',scene),escTex=tex('esc',64,256,(g,w,h)=>{g.fillStyle='#14171b';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=16){g.fillStyle='#2b3138';g.fillRect(4,y+2,w-8,11);g.fillStyle='#ff7a22';g.fillRect(4,y+13,w-8,2);}});
  escMat.diffuseTexture=escTex;escMat.emissiveColor=new B.Color3(.12,.07,.03);escMat.specularColor=B.Color3.Black();owned.push(escMat);escTex.vScale=10;
  const esc=B.MeshBuilder.CreateBox('lq-escalator',{width:2.2,height:.25,depth:Math.hypot(SL,Y)},scene);esc.material=escMat;esc.position.set(-1.6,Y/2-.1,s0+SL/2);esc.rotation.x=-Math.atan2(Y,SL);esc.parent=parent;esc.isPickable=false;
  // ---------------- the quay terrace, the canal ring and its three bridges (low-quay.js CANAL, BRIDGES) ----------------
  const pave=new B.StandardMaterial('lq-pave',scene),pt=tex('pave',512,512,(g,w,h)=>{g.fillStyle='#57595c';g.fillRect(0,0,w,h);g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=2;for(let i=0;i<=w;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();}for(let i=0;i<30;i++){const x=R()*w,y=R()*h,rad=20+R()*60,gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(45,43,42,.28)');gr.addColorStop(1,'rgba(45,43,42,0)');g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2);}});
  pave.diffuseTexture=pt;pave.specularColor=new B.Color3(.4,.4,.45);pave.specularPower=40;pave.maxSimultaneousLights=8;owned.push(pave);
  const LQ=root.VoidLowQuay,{AXIS,SIDE_LIGHT,CANAL,BRIDGES,ROWS,WALK,PASSAGE,STORES,WAREHOUSES,FREIGHT_STORE,storeParts,YARD,warehouseParts,APARTMENT_DOORS,mirrorX}=LQ,XB=LQ.EAST_EDGE,[ox0,ox1,oz0,oz1]=CANAL.outer,[ix0,ix1,iz0,iz1]=CANAL.inner;
  const QZ0=Z.vestB,QZ1=496,top=(x0,x1,z0,z1)=>{const g=B.MeshBuilder.CreateGround('lq-terrace',{width:x1-x0,height:z1-z0},scene),uv=g.getVerticesData('uv');for(let i=0;i<uv.length;i+=2){uv[i]*=(x1-x0)/8;uv[i+1]*=(z1-z0)/8;}g.setVerticesData('uv',uv);g.position.set((x0+x1)/2,Y+.01,(z0+z1)/2);g.material=pave;g.parent=parent;g.isPickable=false;};
  // the ground of the quay: the station roof (x +-64) either side of the stairwell, then the city from the stairs' top (x +-XB), open over the canal ring
  top(-64,64,QZ0,s0);top(-64,-14.8,s0,s1);top(.6,64,s0,s1);top(-XB,XB,s1,oz0);top(-XB,ox0,oz0,QZ1);top(ox1,XB,oz0,QZ1);top(ox0,ox1,oz1,QZ1);top(ix0,ix1,iz0,iz1);top(YARD.x0,-XB,YARD.z0,YARD.z1);
  // the sea wall: the quay's outer faces, the tunnel mouth left open in the south face; the city's wider part steps out at the stairs' top
  const face=(w,h,x,y,z,ry)=>{const p=B.MeshBuilder.CreatePlane('lq-seawall',{width:w,height:h},scene);p.material=concD;p.position.set(x,y,z);p.rotation.y=ry;p.parent=parent;p.isPickable=false;return p;};
  face(64.8,Y-WY,-32,(Y+WY)/2,QZ0,0);face(46.8,Y-WY,40.6,(Y+WY)/2,QZ0,0);face(16.4,Y-8,9,(Y+8)/2,QZ0,0);face(16.4,-1.6-WY,9,(WY-1.6)/2,QZ0,0);
  face(s1-QZ0,Y-WY,64,(Y+WY)/2,(QZ0+s1)/2,-Math.PI/2);face(s1-QZ0,Y-WY,-64,(Y+WY)/2,(QZ0+s1)/2,Math.PI/2);
  face(XB-64,Y-WY,(64+XB)/2,(Y+WY)/2,s1,0);face(XB-64,Y-WY,-(64+XB)/2,(Y+WY)/2,s1,0);
  face(QZ1-s1,Y-WY,XB,(Y+WY)/2,(s1+QZ1)/2,-Math.PI/2);for(const [a,b,x] of [[s1,YARD.z0,-XB],[YARD.z0,YARD.z1,YARD.x0],[YARD.z1,QZ1,-XB]])face(b-a,Y-WY,x,(Y+WY)/2,(a+b)/2,Math.PI/2);
  face(-XB-YARD.x0,Y-WY,(YARD.x0-XB)/2,(Y+WY)/2,YARD.z0,0);
  face(-XB-YARD.x0,Y-WY,(YARD.x0-XB)/2,(Y+WY)/2,YARD.z1,Math.PI);
  S.box(concD,130,.5,1.2,0,Y+.25,QZ0+.6);S.box(amber,130,.06,.06,0,Y+.55,QZ0+.1);   // the parapet along the sea wall
  // the canal: its walls inside and out, the water a little below the paths (four strips round the ring)
  const wallRun=(x0,z0,x1,z1,ry)=>face(Math.hypot(x1-x0,z1-z0),1.8,(x0+x1)/2,Y-.9,(z0+z1)/2,ry);
  wallRun(ox0,oz0,ox1,oz0,Math.PI);wallRun(ox0,oz1,ox1,oz1,0);wallRun(ox0,oz0,ox0,oz1,Math.PI/2);wallRun(ox1,oz0,ox1,oz1,-Math.PI/2);   // the outer banks, facing the water
  wallRun(ix0,iz0,ix1,iz0,0);wallRun(ix0,iz1,ix1,iz1,Math.PI);wallRun(ix0,iz0,ix0,iz1,-Math.PI/2);wallRun(ix1,iz0,ix1,iz1,Math.PI/2);   // the core's banks
  for(const [x0,x1,z0,z1] of [[ox0,ox1,oz0,iz0],[ox0,ox1,iz1,oz1],[ox0,ix0,iz0,iz1],[ix1,ox1,iz0,iz1]]){const cw=B.MeshBuilder.CreateGround('lq-canal',{width:x1-x0,height:z1-z0},scene);cw.position.set((x0+x1)/2,Y-1.6,(z0+z1)/2);cw.material=waterMat;cw.parent=parent;cw.isPickable=false;}
  // the bridges: the wide footbridge carrying the main walk at the south, one on the west and one on the east (the deck, its edge lights and side rails)
  const railKits=new Map();
  function railLine(start,end,fixed,alongZ,openings){
   for(const [a,b] of LQ.canalRailSpans(start,end,openings)){
    const length=b-a;
    if(!railKits.has(length)){const kit=K();kit.box(steel,.1,1,.1,.05,.5,0);kit.box(steel,length,.07,.07,length/2,1,0);railKits.set(length,kit.done('railing'));}
    place(railKits.get(length),alongZ?fixed:a,Y,alongZ?a:fixed,alongZ?-Math.PI/2:0);
   }
  }
  for(const [k,[x0,x1,z0,z1]] of Object.entries(BRIDGES)){const along=k==='south',w=x1-x0,d=z1-z0;S.box(concD,w,1.1,d,(x0+x1)/2,Y-.55,(z0+z1)/2);
   if(along){S.box(amber,.12,.05,d,x0+.1,Y+.03,(z0+z1)/2);S.box(amber,.12,.05,d,x1-.1,Y+.03,(z0+z1)/2);railLine(z0,z1,x0+.1,true);railLine(z0,z1,x1-.1,true);}
   else{S.box(amber,w,.05,.12,(x0+x1)/2,Y+.03,z0+.1);S.box(amber,w,.05,.12,(x0+x1)/2,Y+.03,z1-.1);railLine(x0,x1,z0+.1,false);railLine(x0,x1,z1-.1,false);}}
  // railings along both banks of the canal, broken at the bridges, and a quay lamp every 12 m on the paths
  const lp=K();lp.box(steel,.12,3.4,.12,0,1.7,0);lp.box(steel,.5,.1,.1,.2,3.35,0);lp.box(amber,.34,.26,.34,.42,3.22,0);lp.plane(poolOf('lamp-pool','255,160,70',.38),8,8,.42,.04,0,0,Math.PI/2);const lampPost=lp.done('quay-lamp');
  const onBridge=(x,z)=>Object.values(BRIDGES).some(([a,b,c,d])=>x>=a-.5&&x<=b+.5&&z>=c-.5&&z<=d+.5);
  const bank=(x0,z0,x1,z1,lamps,lampOff)=>{const len=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/len,uz=(z1-z0)/len,alongZ=x0===x1;
   const openings=Object.values(BRIDGES).filter(([a,b,c,d])=>alongZ?x0>=a-.5&&x0<=b+.5:z0>=c-.5&&z0<=d+.5).map(([a,b,c,d])=>alongZ?[c,d]:[a,b]);
   railLine(alongZ?z0:x0,alongZ?z1:x1,alongZ?x0:z0,alongZ,openings);
   if(lamps)for(let s=6;s<len-2;s+=12){const x=x0+ux*s+lampOff[0],z=z0+uz*s+lampOff[1];if(onBridge(x0+ux*s,z0+uz*s))continue;place(lampPost,x,Y,z,Math.atan2(-lampOff[0],-lampOff[1])+Math.PI/2);}};
  bank(ox0,oz0+.2,ox1,oz0+.2,false);bank(ox0,oz1-.2,ox1,oz1-.2,false);bank(ox0+.2,oz0,ox0+.2,oz1,true,[-2.4,0]);bank(ox1-.2,oz0,ox1-.2,oz1,true,[2.4,0]);   // the outer banks (lamps on the West Quay and east bank paths)
  bank(ix0,iz0-.2,ix1,iz0-.2,true,[0,2.4]);bank(ix0,iz1+.2,ix1,iz1+.2,true,[0,-2.4]);bank(ix0-.2,iz0,ix0-.2,iz1,true,[2.4,0]);bank(ix1+.2,iz0,ix1+.2,iz1,true,[-2.4,0]);   // the core's banks
  // ---------------- the buildings: windowed boxes; the core mirrored across the walk (low-quay.js) ----------------
  const winTex=(name,tints)=>tex(name,256,256,(g,w,h)=>{g.fillStyle='#090b10';g.fillRect(0,0,w,h);g.fillStyle='#12151c';for(let r=0;r<10;r++)g.fillRect(0,r*25.6+21,w,3);   // ten floors of eight bays: small windows, most of them dark
   for(let r=0;r<10;r++)for(let q=0;q<8;q++){const lit=R()<.32;g.globalAlpha=lit?.45+R()*.45:1;g.fillStyle=lit?tints[(R()*tints.length)|0]:'#0f131a';g.fillRect(q*32+7,r*25.6+6,18,12);if(lit&&R()<.4){g.globalAlpha=.6;g.fillStyle='#0b0d12';g.fillRect(q*32+7+R()*10,r*25.6+6,6,12);}}g.globalAlpha=1;});
  const faceMats=[['facA',['#ffb04a','#ff8a2a','#25c9c2']],['facB',['#25c9c2','#4aa8ff','#ffab3d']],['facC',['#ff3fa6','#ffab3d','#8f5cff']]].map(([k,t])=>{const m=new B.StandardMaterial('lq-'+k,scene);m.diffuseColor=new B.Color3(.05,.05,.06);m.emissiveTexture=winTex(k,t);m.specularColor=B.Color3.Black();m.maxSimultaneousLights=8;owned.push(m);m.emissiveTexture.wrapU=m.emissiveTexture.wrapV=1;return m;});
  const streetWall=faceMats.length;faceMats.push(mat('residential-masonry','#343434',{spec:.08}));
  const bparts=faceMats.map(()=>[]);
  const previewBlocks=[];
  // the quay's south end over the tunnel and the station: buildings seen from the viaduct and across the canal, not walkable (no solids; the city's walkable ground starts at the stairwell)
  const FAR=[[22,40,175,200,30],[44,62,175,205,46],[22,40,210,240,38],[44,62,212,245,26],[22,40,250,290,52],[44,62,255,292,34],[-62,-44,175,210,30],[-62,-44,220,260,44],[-40,-22,180,215,24],[-38,-22,225,262,36],[-62,-40,268,292,28],[-36,-20,270,292,20],[-52,38,478,492,24]];   // the last: across the north canal, behind the food court
  const CLUB=root.VoidLowQuayClub,isClub=b=>!!CLUB?.isClubBlock(b),CRT=root.VoidLowQuayCourt,FIRST=CRT?CRT.BOOTH.height+.4:4;   // FIRST: the top of the first storey (the booth row with its lintel)
  // a window block: its ground floor is set back on its side passage for the booths (the face's `into`); a store block: its alcove is cut out of the ground floor
  const eastBlock=CLUB?.east?.block;
  let facade=null;
  if(!low&&eastBlock){
   try{facade=root.VoidAssets?.instance?.(c.FACADE_ID,parent);}catch{}
   if(facade){
    const [x0,x1,z0,z1]=eastBlock;
    facade.position.set((x0+x1)/2,Y,(z0+z1)/2);
    if(!scene.useRightHandedSystem)facade.scaling.x=-1;
    for(const mesh of facade.getChildMeshes())mesh.isPickable=false;
   }
  }
  const isFacadeBlock=b=>!!facade&&eastBlock.every((n,i)=>n===b[i]);
  const warehouseOf=b=>WAREHOUSES.find(w=>w.x0===b[0]&&w.z0===b[2]);
  const winFace=b=>CRT?.WINDOW_FACES.find(f=>f.z0===b[2]&&f.z1===b[3]&&(f.into<0?b[1]===f.x:b[0]===f.x)),storeOf=b=>STORES.find(s=>s.rect[0]>=b[0]&&s.rect[1]<=b[1]&&s.rect[2]===b[2]&&s.rect[3]<b[3]);
  const boxAt=(k,x0,x1,z0,z1,y0,h)=>{const w=x1-x0,d=z1-z0,uv=a=>new B.Vector4(0,0,a/12,h/25.6),m=B.MeshBuilder.CreateBox('lq-block',{width:w,height:h,depth:d,faceUV:[uv(w),uv(w),uv(d),uv(d),new B.Vector4(.01,.01,.02,.02),new B.Vector4(.01,.01,.02,.02)]},scene);m.position.set((x0+x1)/2,y0+h/2,(z0+z1)/2);m.material=faceMats[k];bparts[k].push(m);
   if(previewBlocks){const world={min:{},max:{}};previewBlocks.push({k,bounds:[x0,x1,y0,y0+h,z0,z1],world,faces:{x:{axis:'x',wall:world},z:{axis:'z',wall:world}}});}};
  [...BLOCKS,...FAR].forEach((b,i)=>{if(warehouseOf(b)||isFacadeBlock(b))return;let [x0,x1,z0,z1,h0]=b;const k=i%3,f=winFace(b),st=storeOf(b);if(f){if(f.into<0)x1-=CRT.BOOTH.depth;else x0+=CRT.BOOTH.depth;}
   if(isClub(b))return boxAt(k,x0,x1,z0,z1,Y+CLUB.H,h0-CLUB.H);   // the club's block starts above its ground floor
   if(!st){
    if(z0<ROWS[0].z0||z0>CANAL.inner[3])return boxAt(k,x0,x1,z0,z1,Y,h0);
    boxAt(streetWall,x0,x1,z0,z1,Y,FIRST);return boxAt(k,x0,x1,z0,z1,Y+FIRST,h0-FIRST);
   }
   const [a0,a1,,c1]=st.rect;boxAt(k,x0,x1,z0,z1,Y+st.h,h0-st.h);boxAt(streetWall,x0,a0,z0,z1,Y,st.h);boxAt(streetWall,a1,x1,z0,z1,Y,st.h);boxAt(streetWall,a0,a1,c1,z1,Y,st.h);});
  bparts.forEach((list,k)=>{if(!list.length)return;const m=B.Mesh.MergeMeshes(list,true,true,undefined,false,false);m.material=faceMats[k];m.parent=parent;m.isPickable=false;
   if(previewBlocks)for(const block of previewBlocks)if(block.k===k)block.mesh=m;});
  // The west-bank warehouse doors and docks are real gaps in the same wall plan used for collision.
  const skin=mat('warehouse-skin','#263240',{spec:.32,pow:55,em:'#080e17'}),
   dockSteel=mat('warehouse-dock','#192431',{spec:.66,pow:82,em:'#080e18'}),
   bayLight=glow('freight-blue','#418cff',1.35),mark=mat('freight-mark','#776238',{em:'#21190c'});
  const rackUp=mat('rack-upright','#2c4a6a',{spec:.4,em:'#060c14'}),rackBeam=mat('rack-beam','#c8641a',{spec:.35,em:'#2a1204'}),rackDeck=mat('rack-deck','#3a3f46',{spec:.2,em:'#08090b'}),
   palletWood=mat('pallet-wood','#7a5a36',{spec:.05,em:'#140e07'}),cartonM=mat('pallet-carton','#9a7448',{spec:.04,em:'#191208'}),cartonB=mat('pallet-carton-b','#86623b',{spec:.04,em:'#150f07'}),
   wrapM=mat('pallet-wrap','#6f8796',{spec:.85,pow:90,em:'#0d1216'}),labelM=mat('pallet-label','#e8e4d6',{spec:.1,em:'#2a2924'}),crateM=mat('pallet-crate','#5d6b4a',{spec:.15,em:'#0c0e09'}),
   crateBand=mat('pallet-band','#26282b',{spec:.5,em:'#050506'}),drumM=mat('pallet-drum','#1f4f8a',{spec:.6,pow:70,em:'#06101c'});
  // Security exit aligned with the cross alley through the west warehouse apron.
  for(const z of [355.8,364.2]){S.box(dockSteel,7,5.6,.48,-137,Y+2.8,z);S.box(amber,5,.09,.14,-137,Y+4.65,z+(z<360?.27:-.27));}
  S.box(dockSteel,7.5,.42,9,-137,Y+5.6,360);
  sg('west-freight-gate',6,.9,(g,w,h)=>{g.fillStyle='#17202a';g.fillRect(0,0,w,h);g.fillStyle='#f0ac69';g.font='bold 48px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('WEST HIGHWAY  /  FREIGHT SECURITY',w/2,h/2,w-24);},-133.18,Y+5.62,360,-Math.PI/2,1);
  for(const x of [-138,-136,-134])S.box(amber,.14,.04,6.3,x,Y+.03,360);
  sg('west-gate-access',5,.8,(g,w,h)=>{g.fillStyle='#112421';g.fillRect(0,0,w,h);g.fillStyle='#9beec9';g.font='bold 44px sans-serif';g.textAlign='center';g.fillText('ENTER  /  WEST CAUSEWAY',w/2,h*.72,w-20);},-139.55,Y+5.63,360,-Math.PI/2,1);
  const freightPool=K();freightPool.plane(poolOf('freight-dock-wash','59,133,255',.38),11.6,8,0,.028,0,0,Math.PI/2);
  const freightWash=freightPool.done('freight-dock-wash');
  for(const w of WAREHOUSES){
   const {x0,x1,z0,z1,dock,h}=w,cx=(x0+x1)/2,len=z1-z0;
   for(const p of warehouseParts(w))S.box(skin,p.w,p.h,p.d,p.x,Y+p.y,p.z);
   // the stock (low-quay.js warehouseStock, the owner 7 Dec 2026): steel racks with orange beams, three levels of pallets
   {const st=root.VoidLowQuay.warehouseStock(w),R=root.VoidLowQuay.RACK;
    for(const r of st.racks){const n=Math.floor((r.x1-r.x0)/R.bay),bw=(r.x1-r.x0)/n,cx=(r.x0+r.x1)/2,len=r.x1-r.x0;
     for(let i=0;i<=n;i++)for(const dz of [-1,1])S.box(rackUp,.09,R.top,.09,r.x0+i*bw,Y+R.top/2,r.z+dz*(r.depth/2-.05));
     for(const y of [...R.levels.slice(1),R.top-.08])for(const dz of [-1,1])S.box(rackBeam,len,.13,.07,cx,Y+y-.07,r.z+dz*(r.depth/2-.04));
     for(const y of R.levels.slice(1))S.box(rackDeck,len,.03,r.depth-.12,cx,Y+y-.02,r.z);
     for(let i=0;i<=n;i+=2)S.box(rackUp,.05,R.top*.9,.05,r.x0+i*bw,Y+R.top*.45,r.z);}
    for(const p of st.pallets){const y=Y+p.y;S.box(palletWood,1.2,.14,1,p.x,y+.07,p.z);
     if(p.kind==='drum'){for(const [dx,dz] of [[-.3,-.25],[.3,-.25],[-.3,.25],[.3,.25]])S.box(drumM,.5,p.h,.46,p.x+dx,y+.14+p.h/2,p.z+dz);}
     else if(p.kind==='crate'){S.box(crateM,1.12,p.h,.94,p.x,y+.14+p.h/2,p.z);S.box(crateBand,1.14,.07,.96,p.x,y+.14+p.h*.3,p.z);S.box(crateBand,1.14,.07,.96,p.x,y+.14+p.h*.75,p.z);}
     else if(p.kind==='wrap'){S.box(wrapM,1.16,p.h,.97,p.x,y+.14+p.h/2,p.z);S.box(labelM,.36,.24,.005,p.x+.2,y+.14+p.h*.55,p.z-.49);}
     else{const k=p.h>1?3:2;for(let j=0;j<k;j++)for(const dx of [-.29,.29])S.box(j%2?cartonB:cartonM,.56,p.h/k-.02,.92,p.x+dx,y+.14+(j+.5)*p.h/k,p.z);}}}
   S.box(dockSteel,20.45,.32,len+.45,cx,Y+h,(z0+z1)/2);
   S.box(steel,20.28,.22,len+.25,cx,Y+h-.46,(z0+z1)/2);
   for(let z=z0+1.2;z<z1-1;z+=1.6){
    for(const [x,opening] of [[x0,3.08],[x1,1.55]])if(Math.abs(z-dock)>opening)S.box(dockSteel,.11,h-.8,.062,x,Y+h/2,z);
   }
   for(let z=z0+2;z<z1;z+=5){
    S.box(steel,19.25,.27,.22,cx,Y+h-1.1,z);
    S.box(amber,3.4,.045,.11,cx,Y+h-1.29,z);
   }
   for(const side of [-1,1]){
    S.box(dockSteel,.23,4.51,.14,x0-.025,Y+2.25,dock+side*2.67);
    S.box(bayLight,.055,3.6,.078,x0-.15,Y+2.12,dock+side*2.76);
    S.box(dockSteel,.16,2.85,.12,x1+.02,Y+1.42,dock+side*1.14);
    for(let x=x0-18;x<x0-1;x+=2)S.box(mark,1.18,.012,.10,x,Y+.026,dock+side*2.7);
   }
   S.box(dockSteel,3.3,.22,5.8,x0-1.32,Y+4.72,dock);
   S.box(bayLight,.065,.042,5.36,x0-2.92,Y+4.59,dock);
   S.box(amber,.11,.04,2.45,x1+.22,Y+2.95,dock);
   for(const [x,ry,label] of [[x1+.025,-Math.PI/2,w.name.toUpperCase()],[x0-.09,Math.PI/2,'LOADING · '+w.name.slice(-2)]]){
    sg(w.id+Math.sign(ry),4.45,.66,(g,width,height)=>{
     g.fillStyle='#0d1825';g.fillRect(0,0,width,height);
     g.fillStyle='#63aaff';g.fillRect(8,8,7,height-16);
     g.fillStyle='#9ab8d2';g.font='bold 52px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(label,width/2,height/2,width-49);
    },x,Y+(x<x0?5.35:3.56),dock,ry,1.25);
   }
   place(freightWash,x0-5.6,Y,dock);
   place(lampPost,x0-22,Y,dock-7,0);
   place(lampPost,x0-22,Y,dock+7,Math.PI);
  }
  const store=FREIGHT_STORE,sx=(store.x0+store.x1)/2,sz=(store.z0+store.z1)/2;
  for(const p of storeParts())S.box(skin,p.w,p.h,p.d,p.x,Y+p.y,p.z);
  S.box(dockSteel,store.x1-store.x0+.1,.21,store.z1-store.z0+.16,sx,Y+store.h,sz);
  S.box(bayLight,.052,.047,store.z1-store.z0-.36,store.x1+.07,Y+store.h-.19,sz);
  for(const x of [-85,-81,-77])S.box(amber,.18,.041,1.25,x,Y+store.h-.15,sz);
  for(let z=YARD.z0+3;z<YARD.z1-2;z+=6){
   S.box(dockSteel,.26,.77,5.7,YARD.x0+.42,Y+.38,z);
   S.box(bayLight,.14,.05,.21,YARD.x0+.57,Y+.73,z);
  }
  // ---- the two Unidentified Store alcoves: empty recesses (a dark floor, walls and ceiling; no sign, no fittings: the owner decides) ----
  const alcoveM=mat('store-alcove','#3a3840',{spec:.2,em:'#141318'}),alcoveF=mat('store-floor','#2e2d33',{spec:.5,pow:60,em:'#0e0d12'});   // plain concrete with a faint self-glow (no light cast) so the empty recess reads at night
  for(const {rect:[a0,a1,c0,c1],h} of STORES){S.box(alcoveF,a1-a0,.03,c1-c0,(a0+a1)/2,Y+.015,(c0+c1)/2);S.box(alcoveM,a1-a0,h,.12,(a0+a1)/2,Y+h/2,c1-.06);S.box(alcoveM,.12,h,c1-c0,a0+.06,Y+h/2,(c0+c1)/2);S.box(alcoveM,.12,h,c1-c0,a1-.06,Y+h/2,(c0+c1)/2);S.box(alcoveM,a1-a0,.12,c1-c0,(a0+a1)/2,Y+h-.06,(c0+c1)/2);}
  // ---- the light strips (the owner's concept): one thin strip round each building at the top of its first storey, blue on the west buildings, pink on the east.
  // One unit strip per colour, plus small pavement washes that read even on Low.
  const STRIP={y:FIRST+.08,t:.06},stripKit=hex=>{const k=K();k.box(glow('strip-'+hex.slice(1),hex,1.66),1,STRIP.t,STRIP.t,0,0,0);return k.done('light-strip-'+hex.slice(1));},strips={west:stripKit(SIDE_LIGHT.west.neon),east:stripKit(SIDE_LIGHT.east.neon)};
  for(const b of BLOCKS){const [x0,x1,z0,z1]=b,cxm=(x0+x1)/2;if(z1<=s1||warehouseOf(b))continue;const kit=strips[cxm<AXIS?'west':'east'],o=.07,y=Y+STRIP.y;
   place(kit,cxm,y,z0-o,0,x1-x0+2*o);place(kit,cxm,y,z1+o,0,x1-x0+2*o);place(kit,x0-o,y,(z0+z1)/2,Math.PI/2,z1-z0);place(kit,x1+o,y,(z0+z1)/2,Math.PI/2,z1-z0);
   // Reuse the same fixtures at skirting height, with breaks for openings and recessed glass.
   const baseY=Y+.17,windows=winFace(b),store=storeOf(b);
   const door=CLUB?.VENUES.find(v=>v.block.every((n,i)=>n===b[i]))?.DOOR;
   const across=(from,to,z)=>{if(to-from>.15)place(kit,(from+to)/2,baseY,z,0,to-from);};
   const along=(from,to,x)=>{if(to-from>.15)place(kit,x,baseY,(from+to)/2,Math.PI/2,to-from);};
   if(store){
    across(x0,store.rect[0]-.10,z0-o);
    across(store.rect[1]+.10,x1,z0-o);
   }else{
    const apartment=APARTMENT_DOORS.find(d=>d.z===z0&&d.x>x0&&d.x<x1);
    if(apartment){across(x0,apartment.x-1.08,z0-o);across(apartment.x+1.08,x1,z0-o);}
    else across(x0,x1,z0-o);
   }
   across(x0,x1,z1+o);
   for(const [face,x] of [[x0,x0-o],[x1,x1+o]]){
    if(windows?.x===face)continue;
    if(door?.x===face){
     along(z0,door.z-door.half-.10,x);
     along(door.z+door.half+.10,z1,x);
    }else{
     const entries=APARTMENT_DOORS.filter(d=>d.n[0]&&d.x===face&&d.z>z0&&d.z<z1).sort((a,b)=>a.z-b.z);
     let start=z0;for(const d of entries){along(start,d.z-1.08,x);start=d.z+1.08;}along(start,z1,x);
    }
   }
  }
  const sideWash={};
  for(const [side,light] of Object.entries(SIDE_LIGHT)){
   const rgb=light.wash.slice(1).match(/../g).map(c=>parseInt(c,16)).join(',');
   const wash=K();wash.plane(poolOf('side-wash-'+side,rgb,.28),3.7,10.0,0,.026,0,0,Math.PI/2);
   sideWash[side]=wash.done('side-wash-'+side);
  }
  for(const row of ROWS){
   const east=WALK.x1+row.inner+PASSAGE/2,span=row.z1-row.z0;
   for(const offset of [.19,.50,.81]){
    const z=row.z0+span*offset;
    place(sideWash.west,mirrorX(east),Y,z);
    place(sideWash.east,east,Y,z);
    place(sideWash.west,WALK.x0+.65,Y,z);
    place(sideWash.east,WALK.x1-.65,Y,z);
   }
  }
  // Wall fixtures leave residential entrances and passage openings clear.
  const brk=K();brk.box(steel,.1,.1,.4,0,3.3,-.2);brk.box(amber,.28,.24,.28,0,3.2,-.42);const bracket=brk.done('bracket');
  const pp=K();pp.cyl(steel,.1,12,.0,6,0,8);pp.box(steel,.3,.12,.3,0,4,0);pp.box(steel,.3,.12,.3,0,9,0);const pipe=pp.done('pipe');
  const AC=K();AC.box(dark,.9,.7,.5,0,0,0);AC.box(dimTeal,.3,.04,.04,0,-.1,-.27);const ac=AC.done('unit');
  for(const b of BLOCKS){if(warehouseOf(b))continue;const [x0,x1,z0,z1,h]=b,f=winFace(b),st=storeOf(b),club=CLUB?.VENUES.find(v=>v.block.every((n,i)=>n===b[i]));
   // skip the window row's face, each club's doorway face (it carries only its own sign) and the store alcove's opening
   const faces=[[x0,z0,1,0,0,-1,x1-x0],[x0,z1,1,0,0,1,x1-x0],[x0,z0,0,1,-1,0,z1-z0],[x1,z0,0,1,1,0,z1-z0]].filter(fc=>!(f&&fc[4]===-f.into)&&!(club&&fc[4]===(club.mirror?1:-1)));   // origin, along, outward normal, length
   for(const [ox,oz,ax,az,nx,nz,len] of faces){const rot=nz>0?Math.PI:nz<0?0:nx>0?-Math.PI/2:Math.PI/2;
    const nearDoor=(x,z)=>APARTMENT_DOORS.some(d=>Math.hypot(d.x-x,d.z-z)<1.65);
    for(let s=5.6;s<len-1;s+=9){const px=ox+ax*s+nx*.06,pz=oz+az*s+nz*.06;
     if(!nearDoor(px,pz)&&!(st&&nz<0&&px>st.rect[0]-1&&px<st.rect[1]+1))place(bracket,px,Y,pz,rot);}
    if(R()<.7){const s=len*.5,px=ox+ax*s+nx*.05,pz=oz+az*s+nz*.05;if(!nearDoor(px,pz)&&!(nz<0&&st))place(pipe,px,Y,pz,rot,1,Math.min(1,h/12));}
    if(R()<.5){const s=len*(.25+R()*.5),px=ox+ax*s+nx*.3,pz=oz+az*s+nz*.3;place(ac,px,Y+6+R()*5,pz,rot);}}
  }
  // abstract neon blades (no text) and the owner's LOW QUAY sign with the wave mark
  const neon=tex('neon',256,256,(g,w,h)=>{g.fillStyle='#07090d';g.fillRect(0,0,w,h);g.lineWidth=8;const cols=['#ff3fa6','#25c9c2','#ffab3d','#8f5cff'];cols.forEach((col,i)=>{g.strokeStyle=col;const x=i*64+10,y=0;g.strokeRect(x+4,y+8,48,h-16);g.beginPath();g.moveTo(x+14,h*.3);g.lineTo(x+42,h*.3);g.moveTo(x+14,h*.55);g.lineTo(x+42,h*.55);g.moveTo(x+14,h*.8);g.lineTo(x+42,h*.8);g.stroke();});}),nm=new B.StandardMaterial('lq-neon',scene);
  nm.diffuseColor=B.Color3.Black();nm.emissiveTexture=neon;nm.disableLighting=true;nm.specularColor=B.Color3.Black();nm.backFaceCulling=false;owned.push(nm);
  const blades=[];BLOCKS.forEach(([x0,x1,z0,z1,h],i)=>{if(h<30||warehouseOf([x0,x1,z0,z1]))return;const nz=i%2?1:-1,z=nz>0?z1+.05:z0-.05,cx=(x0+x1)/2;const p=B.MeshBuilder.CreatePlane('lq-blade',{width:1.4,height:4.6,frontUVs:new B.Vector4((i%4)/4,0,(i%4)/4+.25,1),backUVs:new B.Vector4((i%4)/4,0,(i%4)/4+.25,1),sideOrientation:B.Mesh.DOUBLESIDE},scene);p.position.set(cx,Y+Math.min(h-4,10+R()*6),z);p.rotation.y=nz>0?Math.PI:0;p.material=nm;blades.push(p);});
  if(blades.length){const m=B.Mesh.MergeMeshes(blades,true,true,undefined,false,false);m.material=nm;m.parent=parent;m.isPickable=false;}
  sg('sign-city',16,5,(g,w,h)=>{g.fillStyle='#0b0d1e';g.fillRect(0,0,w,h);g.strokeStyle='#ff3fa6';g.lineWidth=10;g.strokeRect(6,6,w-12,h-12);g.fillStyle='#ff7ac8';g.font='bold 150px sans-serif';g.textAlign='center';g.fillText('LOW QUAY',w*.5,h*.5,w-44);g.strokeStyle='#25c9c2';g.lineWidth=14;for(let k=0;k<2;k++){g.beginPath();for(let q=0;q<=80;q++){const x=w*.3+q*(w*.4/80),y=h*.72+k*28+Math.sin(q*.35)*9;q?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}},AXIS,Y+14,477.95,0,1.1);   // on the building across the north canal, over the food court's north walkway, facing the court and the main walk
  // A rain hood, side channels and a shielded downlight framing the existing
  // slider, number and reader. Keep the centre and both access points clear.
  const hood=K(),porcelain=glow('entry-lens','#ffdbb1',.85);
  hood.box(dark,2.57,.13,.78,0,2.87,-.33);
  hood.box(steel,2.61,.125,.08,0,2.845,-.70);
  hood.box(porcelain,1.43,.037,.15,0,2.793,-.515);
  hood.box(steel,2.41,.038,.27,0,.022,-.12);
  for(const sign of [-1,1]){
   const x=1.176*sign;
   hood.box(dark,.16,2.76,.235,x,1.408,-.093);
   hood.box(steel,.064,2.39,.047,x,1.58,-.22);
   hood.box(steel,.18,.354,.28,x,.207,-.121);
   hood.box(steel,.113,.096,.64,x,2.58,-.365,0,-.61);
   for(const y of [.6,1.91,2.27])hood.box(dark,.137,.066,.086,x,y,-.227);
  }
  const hoods=hood.done('lq-entry');
  for(const d of APARTMENT_DOORS)place(hoods,d.x,Y,d.z,d.ry);
  const pumps=c.pumps||[];
  // A painted service hatch at each dead end. Bake wear into the same
  // four opaque door skins as the brush work, so no alpha planes or light maps.
  const hatches=tex('pump-skins',1024,1024,g=>{
   let seed=91;
   const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   for(let i=0;i<4;i++){
    g.save();g.translate(i%2*512,(i>>1)*512);g.beginPath();g.rect(0,0,512,512);g.clip();
    const paint=['#354d57','#694543','#4a5147','#4c4255'][i];
    const ink=['#ffc28c','#a1e7de','#edd99e','#ffa8a5'][i],tar='#171e25';
    g.fillStyle=paint;g.fillRect(0,0,512,512);
    g.fillStyle='#191c22';g.fillRect(0,0,512,61);
    g.fillStyle='#ffda95';g.font='bold 25px monospace';
    g.fillText('LQ  /  PUMP   '+['NE','NW','SE','SW'][i]+'    •    0'+(i+1),29,40);
    g.fillStyle='#d6d5c1';g.font='bold 19px monospace';
    g.fillText(['NO FREIGHT LEFT HERE','KEEP FILTERS CLEAR','HIGH WATER LINE','CREW ACCESS ONLY'][i],29,483);
    g.save();g.translate(254,249);g.rotate([-.18,.07,-.09,.16][i]);
    g.lineJoin=g.lineCap='round';
    function stroke(d,col=ink,w=12,fill){
     const p=new Path2D(d);g.lineWidth=w;g.strokeStyle=col;
     if(fill){g.fillStyle=fill;g.fill(p);}
     for(let j=0;j<7;j++){
      g.save();g.globalAlpha=.095;g.translate(rand()*18-9,rand()*18-9);g.stroke(p);g.restore();
     }
     g.globalAlpha=.85;g.stroke(p);g.globalAlpha=1;
    }
    if(i===0){
     // A lantern fish swallows a price tag.
     stroke('M-142 24 Q-30 -132 112 -54 L198 -117 171 -1 192 93 99 42 Q40 103 -112 76 L-41 27Z',tar,22,ink);
     stroke('M-73 -26 Q-97 -165 -155 -129 L-170 -97 M-168 -92l-7 12',ink,13);
     stroke('M-49 -21l28 21m-31 3l33 -28 M30 -41 Q-11 2 34 40 M63 -21l22 13 -26 23',tar,11);
     stroke('M-206 26l40 -11 27 27 -19 40 -48 -18Z M-187 36l-4 27m15 -23l-5 23',ink,6);
    }else if(i===1){
     // Cut cable, flooded camera.
     stroke('M-158 -134L94 -75 39 21 -183 -31Z M80 -39l64 4 -25 83 -65 -20 M-84 1 Q-86 82 -186 41',tar,21,ink);
     stroke('M-51 -132L-90 -61 -36 -63 -91 42 M55 -112L12 4',paint,19);
     stroke('M-188 90Q-154 53 -96 86T2 80T127 92T200 72 M-113 123Q-70 102 -15 129T102 126',ink,12);
     stroke('M165 -129l-330 284','#ef805c',17);
    }else if(i===2){
     // Disappearing container boat, no corporate flag.
     stroke('M-190 -27L182 -66 92 37 -110 81Z M-107 -36l-15 -62 68 -5 12 54 M-29 -56l-4 -66 126 -18 16 70',tar,20,ink);
     stroke('M-73 -23l21 45m12 -47l23 42m12 -53l20 43M31 -34L51 0M66 -37l17 28',tar,8);
     stroke('M-189 125C-147 28 -92 155 -15 81S124 110 188 41 M12 136L124 92',ink,15);
    }else{
     // Tethered eye with a crossed-out pupil.
     stroke('M-194 29 Q-21 -185 196 -21 Q65 135 -194 29Z',tar,21,ink);
     stroke('M-58 17C-64 -95 68 -112 73 -8S-58 96 -58 17Z',tar,12,paint);
     stroke('M-22 -31l57 61m-51 7l48 -78 M-121 53l-25 61m61 -46l-12 35M116 43l34 35',tar,11);
     stroke('M-139 -52l-28 -45M-84 -86l-15 -51M73 -96l24 -43M141 -75l34 -51',ink,10);
    }
    stroke('M137 122l18 28 11 -37 12 30 29 -36 M147 158l56 -15',ink,6);
    // Thin rivulets start on the lowest paint strokes.
    for(const [x,y,h,col] of [
     [[-112,76,37,tar],[97,48,26,tar],[-186,72,44,ink]],
     [[-136,129,33,'#ef805c'],[48,126,19,ink],[82,89,44,ink]],
     [[-98,78,25,tar],[62,116,42,ink],[140,74,19,ink]],
     [[-145,118,39,tar],[66,69,51,tar],[-87,85,28,tar]]
    ][i]){
     g.globalAlpha=.59;g.strokeStyle=col;g.fillStyle=col;g.lineWidth=2.7;
     g.beginPath();g.moveTo(x,y-6);g.quadraticCurveTo(x+2,y+8,x+1,y+h);g.stroke();
     g.beginPath();g.ellipse(x+1,y+h,2.3,4.6,0,0,2*Math.PI);g.fill();
    }
    for(let j=0;j<390;j++){
     const x=390*rand()-195,y=300*rand()-150;
     g.fillStyle=rand()<.5?ink:tar;g.globalAlpha=.12+rand()*.35;
     g.fillRect(x,y,1+rand()*2,1+rand()*3);
    }
    g.restore();
    for(let k=0;k<6100;k++){
     g.globalAlpha=.12+rand()*.46;g.fillStyle=k%4?paint:k%3?'#13121a':'#baa590';
     g.fillRect(rand()*512,rand()*512,rand()*3,rand()**8*12+1);
    }
    g.globalAlpha=1;
    for(const y of [66,435]){
     g.fillStyle='#1b1a1d';g.fillRect(0,y,512,5);
     g.fillStyle='#80807b';g.fillRect(0,y+5,512,2);
     for(const x of [24,128,384,485]){
      g.fillStyle='#121415';g.fillRect(x,y-4,8,13);g.fillStyle='#898481';g.fillRect(x+1,y-2,5,4);
      g.fillStyle='rgba(49,26,17,.44)';g.fillRect(x+rand()*4,y+8,3,rand()*64);
     }
    }
    g.restore();
   }
  });
  const pumpSkin=mat('pump-skin','#ffffff',{spec:.035,pow:23});
  pumpSkin.diffuseTexture=hatches;
  const panels=K();
  pumps.forEach(({x,z,n},i)=>{
   const dir=n[1],a=dir>0?0:Math.PI,u=(i%2)/2,v=(1-(i>>1))/2;
   panels.box(dark,2.93,2.92,.108,x,Y+1.47,z-dir*.048,a);
   panels.plane(pumpSkin,2.863,2.82,x,Y+1.47,z-dir*.107,a,0,new B.Vector4(u+.003,v+.003,u+.497,v+.497));
   panels.box(porcelain,2.06,.043,.184,x,Y+2.889,z-dir*.628,a);
   panels.box(steel,2.055,.073,.256,x,Y+2.95,z-dir*.623,a);
  });
  panels.done('lq-tide').forEach(m=>{m.isVisible=true;});
  // the city's lamps: quay lamp posts in the cross alleys and the side passages' mouths (none on the main walk) and on the terrace
  const lampAt=[];for(const z of [ROWS[0].z1+2,ROWS[1].z1+2])for(const d of [16.5,30])lampAt.push([AXIS+d,z],[mirrorX(AXIS+d),z]);
  lampAt.push([AXIS-22,s1+2],[AXIS+22,s1+2],[AXIS-50,s1+2],[AXIS+50,s1+2],[ox0-3,s1+2],[ox1+3,s1+2]);
  for(const [x,z] of lampAt)place(lampPost,x,Y,z,x<AXIS?0:Math.PI);
  // ---------------- the nightclubs: one design, two venues (low-quay-club.js VENUES). Each is drawn in its own frame node: Plug & Play moved east of the walk, the
  // west club the same frame mirrored across the walk (scaling.x = -1), so its geometry, kits and instances are the exact reflection. ----------------
  const clubH=(CLUB?.VENUES||[]).map(v=>{const frame=new B.TransformNode('lq-club-frame-'+v.key,scene);frame.parent=parent;
   if(v.mirror){frame.scaling.x=-1;frame.position.x=2*CLUB.AXIS-CLUB.SHIFT.dx;}else frame.position.x=CLUB.SHIFT.dx;frame.position.z=CLUB.SHIFT.dz;frame.computeWorldMatrix(true);c.frames?.push(frame);
   return CLUB.build({...c,Y,venue:v,facade:v.key==='east'&&!!facade,parent:frame,K:()=>K(frame),place:(kit,x,y,z,ry=0,sx=1,sy=1,sz=1)=>place(kit,x,y,z,ry,sx,sy,sz,frame)});});
  const courtH=CRT?.build?CRT.build({...c,Y}):null;
  let stopPreview=null;
  if(previewBlocks){
   api.occlusionPreview={get enabled(){return !!stopPreview;},set enabled(value){
    if(value&&!stopPreview)stopPreview=previewOcclusion(scene,parent,previewBlocks);
    else if(!value&&stopPreview){stopPreview();stopPreview=null;}
   }};
   api.occlusionPreview.enabled=root.VoidGraphicsPrefs.lowQuayOcclusion();
  }
  // the street screens on the building sides (ad-screens-data.js PLACES, quarter 'lowquay'): Hardwired, Plug & Play and the other street ads
  const ads=root.VoidAdScreens?.quay&&root.VoidAdData?root.VoidAdScreens.quay({B,scene,parent,quality,quarter:'lowquay'}):null;let adT=null;
  return {tick(time,walker){escTex.vOffset=(time*.35)%1;for(const h of clubH)h?.tick?.(time,walker);courtH?.tick?.(time,walker);if(ads){ads.tick(adT===null?0:Math.min(.1,Math.max(0,time-adT)));adT=time;}},dispose(){stopPreview?.();if(previewBlocks)delete api.occlusionPreview;courtH?.dispose();ads?.dispose();benchH?.dispose();}};
 };
 if(typeof module!=='undefined')module.exports={...api,behindFace};else root.VoidLowQuayCity=api;
})(globalThis);
