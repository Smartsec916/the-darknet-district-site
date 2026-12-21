/* VR experience: Tropical Escape. A sandy beach on a calm sea: palms, loungers under an umbrella, a thatched
   shelter, a wooden pier with a bench at the end, shells along the tideline, and a day or sunset sky. Coastal rocks,
   shells and plants from Poly Haven (CC0); palms, pier and shelter built here; generated surf, wind and gulls.
   Dolphins offshore (Quaternius Animated Fish Pack, CC0) swim at the surface and leap on a code-drawn arc. */
(function(){
 const {kit,spot}=VoidVRKit;
 const SHORE=10,PIER=[20,23],PIER_END=34;
 // Sand rises gently from the waterline; small dunes toward the back.
 const height=(x,z)=>z>SHORE+2?-.6-(z-SHORE-2)*.25:(SHORE-z)*.035+.25*Math.sin(x*.12)*Math.max(0,(SHORE-6-z)/30);
 const onPier=(x,z)=>x>PIER[0]&&x<PIER[1]&&z>SHORE-2&&z<PIER_END;
 /* The pier's shore end (the owner, 17 Nov 2026: "the pier doesn't touch the sand on the beach side"). The deck (top .66) ended at z 8 over sand only .07 high, with no
    posts under its first 2 m: a floating edge and a 0.6 m step up. Now a plank ramp runs down from the deck onto the beach, its low end set 2 cm into the sand, on
    stringers and posts that go into the sand; the walking height follows the ramp, so you walk from the sand onto the pier without a step. */
 const DECK=.66,RAMP=[3.6,SHORE-2],sandAt=z=>(SHORE-z)*.035;   // sandAt: the beach's height on the pier's line (height() without its dune ripple, which is 0 for z>=4)
 const onRamp=(x,z)=>x>PIER[0]&&x<PIER[1]&&z>RAMP[0]&&z<=RAMP[1];
 const rampY=z=>{const y0=sandAt(RAMP[0])-.02,t=Math.max(0,Math.min(1,(z-RAMP[0])/(RAMP[1]-RAMP[0])));return y0+(DECK-y0)*t;};
 const spots={lounger:[[-6,3],[-2.5,3],[1,3]],pierBench:[21.5,32.5],hut:[-18,-14],surf:[-10,11.5],shells:[[-26,8.5],[6,9.2],[30,8]]};
 // Dolphins stay on the sea surface. The body is placed so the waterline (the opaque sea, untouched) cuts the belly;
 // a leap is a sine arc that leaves and returns to that height, then the model is hidden until it surfaces again.
 const Dolphins=(function(){
  const SURFACE=-.32,SEA=.08,SCALE=.85,X0=-36,X1=40,LEAP_H=3.2,LEAP_D=9,LEAP_T=1.45,UNDER=1.7;
  const lanes=[{x:14,z:48,yaw:Math.PI/2,wait:1.6,speed:3.3},{x:-6,z:62,yaw:-Math.PI/2,wait:7.5,speed:3.6},{x:-24,z:42,yaw:Math.PI/2,wait:4.4,speed:3.1}];
  function create(n){return lanes.slice(0,Math.max(0,n|0)).map(L=>({x:L.x,z:L.z,yaw:L.yaw,speed:L.speed,wait:L.wait,y:SURFACE,pitch:0,phase:'swim',t:0,shown:true}));}
  function step(d,dt){const ev=[];dt=Math.min(.1,Math.max(0,dt||0));
   if(d.phase==='swim'){d.shown=true;d.y=SURFACE;d.pitch=0;d.x+=Math.sin(d.yaw)*d.speed*dt;d.z+=Math.cos(d.yaw)*d.speed*dt;
    if(d.x<X0||d.x>X1){d.x=Math.max(X0,Math.min(X1,d.x));d.yaw=-d.yaw;d.wait=Math.max(d.wait,1.4);}
    d.wait-=dt;if(d.wait<=0){d.phase='leap';d.t=0;d.leap={x:d.x,z:d.z,yaw:d.yaw};ev.push({splash:true});}}
   else if(d.phase==='leap'){d.t+=dt;d.shown=true;const u=Math.min(1,d.t/LEAP_T),along=LEAP_D*u;d.x=d.leap.x+Math.sin(d.leap.yaw)*along;d.z=d.leap.z+Math.cos(d.leap.yaw)*along;
    d.y=SURFACE+LEAP_H*Math.sin(Math.PI*u);d.pitch=-Math.atan2(LEAP_H*Math.PI*Math.cos(Math.PI*u),LEAP_D);
    if(u>=1){d.phase='under';d.t=0;d.y=SURFACE;d.pitch=0;d.shown=false;ev.push({splash:true});}}
   else{d.t+=dt;d.shown=false;d.y=SURFACE;d.pitch=0;d.x+=Math.sin(d.yaw)*d.speed*1.15*dt;d.z+=Math.cos(d.yaw)*d.speed*1.15*dt;
    if(d.x<X0||d.x>X1){d.x=Math.max(X0,Math.min(X1,d.x));d.yaw=-d.yaw;}
    if(d.t>=UNDER){d.phase='swim';d.t=0;d.shown=true;d.wait=5.5+Math.abs(Math.sin(d.x))*3.2;ev.push({splash:true});}}
   return ev;}
  // Cloned glTF groups drive transform nodes, not the skeleton bones. Link each bone or the swim clip never reaches the mesh.
  function linkBones(node,prefix){const byName=new Map();for(const t of node.getChildTransformNodes(false))byName.set(t.name,t);const seen=new Set();
   for(const mesh of node.getChildMeshes(false)){mesh.isPickable=false;const sk=mesh.skeleton;if(!sk||seen.has(sk))continue;seen.add(sk);
    for(const bone of sk.bones){const link=byName.get(prefix+bone.name);if(link)bone.linkTransformNode(link);}}}
  function spawn(k,container,count){const B=k.B,plainMats=new Map();for(const g of container.animationGroups||[])g.stop();
   // One StandardMaterial per glTF colour, shared by every dolphin, so the beach does not pay for a PBR shader.
   function plain(node){for(const mesh of node.getChildMeshes(false)){const src=mesh.material;if(!src)continue;let m=plainMats.get(src);
    if(!m){const c=src.albedoColor||src.diffuseColor;m=k.material('dolphin-'+(src.name||'skin'),{spec:.28});if(c)m.diffuseColor=c.clone();m.specularColor=new B.Color3(.75,.82,.88);m.specularPower=42;m.emissiveColor=new B.Color3(.03,.045,.06);   /* wet skin: a bright, tight highlight */plainMats.set(src,m);}mesh.material=m;}}
   const tex=k.paint('dolphin-splash',64,64,(g,W)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,.85)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,W,W);},true);
   const dolphins=create(count).map((d,i)=>{const prefix='vr-dolphin'+i+'-';
    const inst=container.instantiateModelsToScene(n=>prefix+n,false,{doNotInstantiate:true});
    const node=new B.TransformNode('vr-dolphin'+i,k.scene);node.parent=k.parent;globalThis.VoidAssets?.ownInstance(inst,node);
    for(const r0 of inst.rootNodes)r0.parent=node;node.scaling.setAll(SCALE);linkBones(node,prefix);plain(node);
    const swim=(inst.animationGroups||[]).find(g=>/swim/i.test(g.name))||inst.animationGroups[0];swim.start(true,.9);
    const cap=count>2?36:24,splash=new B.ParticleSystem('vr-dolphin-splash'+i,cap,k.scene);splash.particleTexture=tex;splash.emitter=new B.Vector3(d.x,SEA,d.z);
    splash.minEmitBox=new B.Vector3(-.6,0,-.6);splash.maxEmitBox=new B.Vector3(.6,.25,.6);splash.minSize=.28;splash.maxSize=1.15;splash.minLifeTime=.4;splash.maxLifeTime=.95;splash.emitRate=0;
    splash.direction1=new B.Vector3(-1.5,1.8,-1.5);splash.direction2=new B.Vector3(1.5,3.6,1.5);splash.gravity=new B.Vector3(0,-7,0);splash.minEmitPower=.7;splash.maxEmitPower=1.5;
    splash.color1=new B.Color4(1,1,1,.55);splash.color2=new B.Color4(.85,.94,1,.3);splash.colorDead=new B.Color4(1,1,1,0);splash.blendMode=B.ParticleSystem.BLENDMODE_STANDARD;splash.start();
    return Object.assign(d,{node,swim,splash,splashT:0});});
   const burst=d=>{d.splash.emitter.set(d.x,SEA,d.z);d.splash.manualEmitCount=(d.splash.manualEmitCount||0)+42;d.splashT=.22;d.splash.emitRate=90;};
   // Swimming, a dolphin porpoises: it rises until its back and fin are out, tips forward and slides under again (drawn only; the rules above keep it on the surface line).
   const apply=d=>{const swim=d.phase==='swim',w=swim?Math.sin((d.x+d.z)*.55+d.speed):0,u=d.phase==='leap'?Math.min(1,d.t/LEAP_T):0;d.node.position.set(d.x,d.y+(swim?.05+.3*w:0),d.z);d.node.rotationQuaternion=B.Quaternion.RotationYawPitchRoll(d.yaw,d.pitch+(swim?-.3*Math.cos((d.x+d.z)*.55+d.speed):0),u?Math.sin(u*Math.PI)*.35:0);d.node.setEnabled(d.shown);
    if(swim&&w>.92&&!(d.splashT>0)){d.splash.emitter.set(d.x,SEA,d.z);d.splash.manualEmitCount=(d.splash.manualEmitCount||0)+8;}};
   for(const d of dolphins)apply(d);
   k.every(dt=>{for(const d of dolphins){for(const ev of step(d,dt))if(ev.splash)burst(d);if(d.splashT>0){d.splashT-=dt;if(d.splashT<=0)d.splash.emitRate=0;}apply(d);}});
   let dead=false;function dispose(){if(dead)return;dead=true;for(const d of dolphins){try{d.swim.stop();}catch(e){}try{d.splash.dispose();}catch(e){}try{d.node.dispose();}catch(e){}}dolphins.length=0;if(api.live===dolphins)api.live=null;}
   const prev=k.dispose.bind(k);k.dispose=function(){dispose();return prev();};api.live=dolphins;return {dolphins,dispose};}
  const api={create,step,spawn,SURFACE,SEA,SCALE,LEAP_H,lanes,live:null};return api;})();
 globalThis.VoidTropicalDolphins=Dolphins;
 /* Where you can fish from (the owner, 17 Nov 2026: "you pick up the fishing pole from the rack, but you can fish anywhere of the pier as long as you're facing the water").
    Until then the cast was an E-interaction at one point in the middle of the pier, and the game's interaction picker only offers a point you are looking toward
    (within about 57 degrees of it), so you had to face that point, not the water. Now the rule is about the water itself, pure and unit-tested:
    - you must be on the pier deck;
    - facing inland is no: if the line straight ahead reaches the sand before any water (within 28 m: the pier's length), there is no cast (on a pier that narrow, everything else has water in view);
    - otherwise the cast goes out along the ray nearest to straight ahead, within 60 degrees either side, that reaches open water (past the shallows, clear of the pier)
      within 14 m, and lands 3.5 to 11 m out on it. */
 const Fishing=(function(){
  const CONE=Math.PI/3,STEP=Math.PI/36,REACH=14,INLAND=28,MIN=3.5,MAX=11;
  const inSea=(x,z)=>z>SHORE+3&&z<PIER_END+16&&!(x>PIER[0]-.8&&x<PIER[1]+.8&&z<PIER_END+.8)&&Math.abs(x)<60;
  const land=(x,z)=>!onPier(x,z)&&z<SHORE+1;
  // Along one horizontal ray: the stretch of open water it crosses first ({near,far} in metres), {land} if it reaches the sand before any water, or null.
  function ray(x,z,yaw,max){const sx=Math.sin(yaw),sz=Math.cos(yaw);let near=-1,far=-1;for(let d=.25;d<=max+1e-9;d+=.25){const px=x+sx*d,pz=z+sz*d;if(inSea(px,pz)){if(near<0)near=d;far=d;}else if(near>=0)break;else if(land(px,pz))return {land:d};}return near<0?null:{near,far};}
  function facing(x,z,yaw){if(!onPier(x,z))return {ok:false,why:'off-pier'};
   const ahead=ray(x,z,yaw,INLAND);if(ahead&&ahead.land!=null)return {ok:false,why:'inland'};
   for(let i=0;i*STEP<=CONE+1e-9;i++)for(const s of i?[1,-1]:[1]){const off=s*i*STEP,r=ray(x,z,yaw+off,REACH);if(!r||r.land!=null)continue;const lo=Math.max(r.near,MIN),hi=Math.min(r.far,MAX);if(hi>=lo)return {ok:true,yaw:yaw+off,off,lo,hi};}
   return {ok:false,why:'away'};}
  // Where the float lands: on that water, a little to either side and at a new distance each time.
  function target(x,z,yaw,rnd=Math.random){const f=facing(x,z,yaw);if(!f.ok)return f;
   for(let n=0;n<8;n++){const a=f.yaw+(rnd()-.5)*.3,d=f.lo+rnd()*(f.hi-f.lo),tx=x+Math.sin(a)*d,tz=z+Math.cos(a)*d;if(inSea(tx,tz))return {...f,x:tx,z:tz};}
   const d=(f.lo+f.hi)/2;return {...f,x:x+Math.sin(f.yaw)*d,z:z+Math.cos(f.yaw)*d};}
  // The floor you walk on: the deck, the ramp down to the beach, or the sand.
  const groundY=(x,z)=>onPier(x,z)?DECK:onRamp(x,z)?Math.max(rampY(z),height(x,z)):height(x,Math.min(z,SHORE+1.5));
  return {onPier,onRamp,rampY,groundY,inSea,land,ray,facing,target,CONE,REACH,INLAND,RACK:[22.8,16],SHORE,PIER,PIER_END,DECK,RAMP};})();
 globalThis.VoidTropicalFishing=Fishing;
 function layout(){const sea=(x0,x1)=>({id:'vr-sea',position:[(x0+x1)/2,1,27],size:[x1-x0,2,26]});
  return {id:'vr-tropical',name:'VR · TROPICAL ESCAPE',bounds:[40,40],spawn:[-4,1.7,-24],yaw:0,music:null,signs:[],
   solids:[sea(-41,PIER[0]),sea(PIER[1],41),{id:'vr-pier-end',position:[21.5,1,PIER_END+1],size:[4,2,2]},{id:'vr-rod-rack',position:[Fishing.RACK[0],1,Fishing.RACK[1]],size:[.36,2,1.4]},{id:'vr-hut',position:[-18,1,-16.6],size:[.4,2,.4]},{id:'vr-hut2',position:[-14.6,1,-16.6],size:[.4,2,.4]}],
   interactions:[...spots.lounger.map(([x,z],i)=>spot('lounger'+i,'RELAX ON THE LOUNGER',x,z-1.2,1.8)),spot('pier-bench','SIT AT THE END OF THE PIER',21.5,31.6,2),spot('rack','TAKE A FISHING ROD',Fishing.RACK[0]-.65,Fishing.RACK[1],2.2),spot('fish','CAST',21.5,25,1),   /* moved to where you stand, and switched off (range -1), every frame by the world */spot('hut','CHANGE THE SKY (DAY / SUNSET)',-16.3,-12.4,2.4),spot('surf','WADE INTO THE SURF',-10,11.5,3),...spots.shells.map(([x,z],i)=>spot('shell'+i,'PICK UP THE SHELL',x,z,1.8))]};}
 async function build(ctx){
  const k=kit(ctx),B=k.B,api=ctx.api,low=ctx.quality==='low';
  const presets={day:{sky:'beach-day',light:{clear:[.55,.75,.95],fog:[.72,.82,.9],fogDensity:.0028,sunColor:[1,.97,.9],sunIntensity:1.7,sunDir:[-.3,-.9,.4],sky:[.85,.92,1],ground:[.6,.55,.42],ambient:.9,exposure:1.05},sea:'#0d4a63'},
   sunset:{sky:'beach-sunset',light:{clear:[.85,.5,.35],fog:[.82,.55,.42],fogDensity:.0035,sunColor:[1,.62,.35],sunIntensity:1.3,sunDir:[.15,-.35,1],sky:[.95,.7,.55],ground:[.45,.32,.25],ambient:.75,exposure:1.0},sea:'#26324c'}};
  let dome=null,sea=null;
  function setTime(t){const p=presets[t]||presets.day;k.light(p.light);dome?.dispose();dome=k.sky(p.sky,Math.PI);if(sea)sea.diffuseColor=B.Color3.FromHexString(p.sea);if(sea?.reflectionTexture){sea.reflectionTexture.dispose();const r=new B.Texture(k.base+'sky/'+p.sky+'.jpg',k.scene);r.coordinatesMode=B.Texture.EQUIRECTANGULAR_MODE;r.level=.12;sea.reflectionTexture=r;}k.time=t;}
  setTime(ctx.settings.time||'day');
  const sand=k.material('sand',{color:'sand-color',normal:'sand-normal',scale:30,hex:'#f2e3c4'});k.terrain('beach',220,160,height,sand);
  sea=k.water('sea',{hex:presets[k.time].sea,alpha:1,sky:presets[k.time].sky,scale:30,reflect:.12,spec:.45});const ocean=k.mesh(B.MeshBuilder.CreateGround('vr-ocean',{width:2400,height:2400},k.scene),sea,[0,-.05,1200+SHORE-1]);
  /* Better water and beach (the owner, 16 Nov 2026). The open sea keeps its plane and collision; over it and along the shore go:
     - shallows: clear turquoise over the sand near the beach, deepening to the sea's own colour further out;
     - wet sand: a darker, shinier band where the waves reach, which lightens as each wave draws back;
     - a second line of foam behind the first, and sun glitter far out on the water. */
  sea.specularPower=120;sea.specularColor=new B.Color3(.5,.5,.46);
  {const tex=k.paint('shallows',8,256,(g,W,H)=>{const r=g.createLinearGradient(0,0,0,H);r.addColorStop(0,'rgba(190,240,232,0)');r.addColorStop(.06,'rgba(120,214,204,.34)');r.addColorStop(.3,'rgba(40,178,184,.42)');r.addColorStop(.65,'rgba(20,128,150,.26)');r.addColorStop(1,'rgba(20,110,140,0)');g.fillStyle=r;g.fillRect(0,0,W,H);},true);
   const m=k.material('shallows',{spec:.6});m.diffuseTexture=tex;m.opacityTexture=tex;m.emissiveColor=new B.Color3(.01,.03,.03);m.specularColor=new B.Color3(.25,.25,.25);m.specularPower=90;m.bumpTexture=sea.bumpTexture;m.backFaceCulling=false;
   const g=k.mesh(B.MeshBuilder.CreateGround('vr-shallows',{width:420,height:30},k.scene),m,[0,-.03,SHORE+14.2]);g.isPickable=false;
   const wet=k.paint('wet-sand',8,128,(c,W,H)=>{const r=c.createLinearGradient(0,0,0,H);r.addColorStop(0,'rgba(92,70,44,0)');r.addColorStop(.45,'rgba(92,70,44,.42)');r.addColorStop(1,'rgba(70,58,44,.62)');c.fillStyle=r;c.fillRect(0,0,W,H);},true);
   const wm=k.material('wet-sand',{spec:.5});wm.diffuseTexture=wet;wm.opacityTexture=wet;wm.specularPower=60;wm.zOffset=-2;
   const near=[],far=[];for(let x=-210;x<=210;x+=10){near.push(new B.Vector3(x,height(x,SHORE-4.5)+.03,SHORE-4.5));far.push(new B.Vector3(x,height(x,SHORE+1.2)+.03,SHORE+1.2));}
   const band=B.MeshBuilder.CreateRibbon('vr-wet-sand',{pathArray:[near,far],sideOrientation:B.Mesh.DOUBLESIDE},k.scene);{const uv=[];for(let r=0;r<2;r++)for(let i=0;i<near.length;i++)uv.push(i/(near.length-1),r?0:1);band.setVerticesData(B.VertexBuffer.UVKind,uv);}k.mesh(band,wm,[0,0,0]);band.isPickable=false;
   k.every((dt,time)=>{band.visibility=.75+.25*Math.sin(time*.55+1.2);});
   if(!low){const sp=k.paint('sea-sparkle',256,256,(c,W,H)=>{c.clearRect(0,0,W,H);for(let i=0;i<170;i++){const x=Math.random()*W,y=Math.random()*H,l=2+Math.random()*7;c.strokeStyle='rgba(255,252,235,'+(.35+Math.random()*.6)+')';c.lineWidth=1;c.beginPath();c.moveTo(x-l,y);c.lineTo(x+l,y);c.stroke();}},true);sp.uScale=26;sp.vScale=14;sp.wrapU=sp.wrapV=B.Texture.WRAP_ADDRESSMODE;
    const sm=k.material('sea-sparkle');sm.diffuseTexture=sp;sm.opacityTexture=sp;sm.emissiveColor=new B.Color3(.9,.87,.78);sm.disableLighting=true;const gl=k.mesh(B.MeshBuilder.CreateGround('vr-sea-sparkle',{width:520,height:300},k.scene),sm,[0,.0,SHORE+175]);gl.isPickable=false;
    k.every((dt,time)=>{sp.uOffset+=dt*.006;sp.vOffset-=dt*.004;gl.visibility=.28+.16*Math.sin(time*1.7);});}}
  // Foam on the tideline: a band that washes in and out.
  {const t=k.paint('foam',256,64,(g,W,H)=>{g.clearRect(0,0,W,H);for(let i=0;i<500;i++){g.fillStyle='rgba(255,255,255,'+(Math.random()*.7)+')';g.beginPath();g.arc(Math.random()*W,Math.random()*H*.7+H*.15,1+Math.random()*3,0,Math.PI*2);g.fill();}},true);t.uScale=60;
   const m=k.material('foam');m.diffuseTexture=t;m.useAlphaFromDiffuseTexture=true;m.emissiveColor=new B.Color3(.6,.62,.62);const band=k.mesh(B.MeshBuilder.CreateGround('vr-foam',{width:400,height:3},k.scene),m,[0,.02,SHORE+.4]);
   const band2=k.mesh(B.MeshBuilder.CreateGround('vr-foam2',{width:400,height:2.2},k.scene),m,[0,.015,SHORE+4]);band2.isPickable=false;
   k.every((dt,time)=>{const w=Math.sin(time*.55),w2=Math.sin(time*.55-1.5);band.position.z=SHORE+.3+w*.9;band.visibility=.55+.35*Math.max(0,-w);band2.position.z=SHORE+3.6+w2*1.3;band2.visibility=.3+.3*Math.max(0,-w2);t.uOffset+=dt*.004;});}
  // Palms: a leaning ringed trunk and drooping painted fronds, two shapes, drawn as thin instances.
  const bark=k.material('palm-bark',{color:'bark-color',normal:'bark-normal',hex:'#c9b089'});bark.diffuseTexture.vScale=6;
  const frondTex=k.paint('frond',128,512,(g,W,H)=>{g.clearRect(0,0,W,H);g.strokeStyle='#6b7d2e';g.lineWidth=5;g.beginPath();g.moveTo(W/2,0);g.lineTo(W/2,H);g.stroke();
   for(let y=8;y<H-6;y+=7){const len=W*.48*Math.sin(Math.PI*y/H),c=['#3f7a2a','#4d8a30','#5a9a36','#356a24'][y%4];g.strokeStyle=c;g.lineWidth=4;for(const s of [-1,1]){g.beginPath();g.moveTo(W/2,y);g.quadraticCurveTo(W/2+s*len*.6,y+6,W/2+s*len,y+20);g.stroke();}}},true);
  const frondMat=k.foliage('frond',frondTex);
  const palmTemplates=[0,1].map(v=>{const h=7+v*2.5,lean=1.2+v*.8,path=[];for(let i=0;i<=12;i++){const t=i/12;path.push(new B.Vector3(lean*t*t,h*t,0));}
   const trunk=B.MeshBuilder.CreateTube('palm',{path,radiusFunction:(i)=>.24-i*.008,tessellation:10,cap:B.Mesh.CAP_END},k.scene);trunk.material=bark;
   const top=path[path.length-1],fronds=[];for(let i=0;i<10;i++){const a=i/10*Math.PI*2+v,L=3.6+(i%3)*.5,l=[],r=[];for(let j=0;j<=10;j++){const t=j/10,dist=t*L,y=t*1.1-t*t*2.4,w=.75*Math.sin(Math.PI*Math.min(1,t*1.15));const cx=top.x+Math.cos(a)*dist,cz=top.z+Math.sin(a)*dist,px=-Math.sin(a)*w,pz=Math.cos(a)*w;l.push(new B.Vector3(cx+px,top.y+y,cz+pz));r.push(new B.Vector3(cx-px,top.y+y,cz-pz));}
    const f=B.MeshBuilder.CreateRibbon('frond',{pathArray:[l,r]},k.scene);const uv=[];for(let s=0;s<2;s++)for(let j=0;j<=10;j++)uv.push(s,1-j/10);f.setVerticesData(B.VertexBuffer.UVKind,uv);fronds.push(f);}
   for(let c=0;c<3;c++){const nut=B.MeshBuilder.CreateSphere('nut',{diameter:.32,segments:6},k.scene);nut.position.set(top.x+Math.cos(c*2.1)*.25,top.y-.25,top.z+Math.sin(c*2.1)*.25);fronds.push(nut);}
   const crown=B.Mesh.MergeMeshes(fronds,true,true,undefined,false,false);crown.material=frondMat;return [trunk,crown];});
  const palmSpots=[[-30,-6],[-24,-12],[-12,-4],[-8,-18],[4,-8],[12,-14],[16,-2],[26,-10],[32,-4],[-34,-20],[36,-18],[-4,-30],[8,-26],[24,-24],[-20,-30],[30,-32],[-36,4],[38,6],[-14,6],[10,5]].map(([x,z],i)=>({x,z,v:i%2,r:i*1.9,s:.85+(i%5)*.08}));
  for(const v of [0,1]){const list=palmSpots.filter(p=>p.v===v),buf=new Float32Array(list.length*16);list.forEach((p,i)=>B.Matrix.Compose(new B.Vector3(p.s,p.s,p.s),B.Quaternion.RotationYawPitchRoll(p.r,0,0),new B.Vector3(p.x,height(p.x,p.z)-.1,p.z)).copyToArray(buf,i*16));
   for(const m of palmTemplates[v]){m.thinInstanceSetBuffer('matrix',buf.slice(),16);m.thinInstanceRefreshBoundingInfo(true);m.parent=k.parent;m.isPickable=false;}}
  // Coastal plants, rocks and shells.
  const [rocks,fern,grass,shell,patio,dolphin]=await Promise.all(['coast-rocks','fern','grass','shell','patio-set','dolphin'].map(n=>k.model(n)));
  let seed=11;const rnd=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  k.scatter(grass,Array.from({length:low?80:200},()=>{const x=(rnd()*2-1)*40,z=-40+rnd()*30;return {p:[x,height(x,z),z],r:rnd()*6,s:.7+rnd()*.7};}));
  k.scatter(fern,Array.from({length:low?30:70},()=>{const x=(rnd()*2-1)*40,z=-40+rnd()*24;return {p:[x,height(x,z),z],r:rnd()*6,s:.9+rnd()*.8};}));
  // The coast-rock model is a whole 64 m stretch of shore: a quarter of it makes an outcrop at each end of the beach.
  for(const [x,z,r,s] of [[-44,8,0,.26],[44,9,2.6,.24]])k.place(rocks,[x,height(x,Math.min(z,SHORE))-.6,z],r,s);
  const shells=spots.shells.map(([x,z],i)=>k.place(shell,[x,height(x,z)+.03,z],i*2,1.6));
  // Shelter: four posts, a thatched roof and a patio set beneath.
  const wood=k.material('wood',{color:'wood-floor-color',hex:'#b08a62'}),thatch=k.material('thatch');thatch.diffuseTexture=k.paint('thatch',256,256,(g,W,H)=>{g.fillStyle='#8a6a3a';g.fillRect(0,0,W,H);for(let i=0;i<1400;i++){g.strokeStyle=['#a4844a','#6e5228','#c09a58'][i%3];g.lineWidth=1+Math.random()*1.5;const x=Math.random()*W,y=Math.random()*H;g.beginPath();g.moveTo(x,y);g.lineTo(x+(Math.random()-.5)*4,y+14+Math.random()*10);g.stroke();}});
  for(const [x,z] of [[-18,-16.6],[-14.6,-16.6],[-18,-11.6],[-14.6,-11.6]])k.cyl('hut-post',.22,3,[x,height(x,z)+1.5,z],wood,8);
  const roof=k.cyl('hut-roof',6.4,2.2,[-16.3,height(-16.3,-14)+4,-14.1],thatch,12,.2);
  k.place(patio,[-16.3,height(-16.3,-14.1),-14.1],0,1);
  const glowSign=k.mesh(B.MeshBuilder.CreatePlane('vr-sky-panel',{width:.9,height:.5},k.scene),k.material('sky-panel',{hex:'#000000',emissive:'#ffcf8a'}),[-14.75,height(-14.75,-12)+1.6,-11.7],Math.PI);
  // Loungers under an umbrella, facing the sea.
  const cushion=k.material('cushion',{color:'fabric-color',normal:'fabric-normal',scale:2,hex:'#f4f0e6'}),pole=k.material('pole',{hex:'#e8e2d4'}),canvas=k.material('canvas',{hex:'#e8604a'});canvas.backFaceCulling=false;
  for(const [x,z] of spots.lounger){const y=height(x,z);const base=k.box('lounger',[.8,.18,2],[x,y+.32,z],wood);const back=k.box('lounger-back',[.8,.12,.9],[x,y+.62,z-1.05],wood);back.rotation.x=-.7;k.box('cushion',[.72,.1,1.8],[x,y+.46,z+.05],cushion);for(const dx of [-.34,.34])for(const dz of [-.85,.85])k.box('leg',[.06,.3,.06],[x+dx,y+.15,z+dz],wood);}
  k.cyl('umbrella-pole',.07,2.8,[-2.5,height(-2.5,2)+1.4,2],pole,8);k.cyl('umbrella',4.2,.7,[-2.5,height(-2.5,2)+2.9,2],canvas,16,.1);
  // The pier: planks on posts out over the water, a bench at the end.
  for(let z=SHORE-2;z<PIER_END;z+=.5)k.box('plank',[3,.08,.42],[21.5,.62,z],wood);for(let z=SHORE;z<PIER_END;z+=3)for(const x of PIER)k.cyl('pier-post',.25,2.4,[x,-.4,z],wood,8);
  // Its shore end: posts at the deck's first edge, and the ramp down onto the sand (planks on two stringers, a sill bedded in the sand, a short post halfway).
  {const [r0,r1]=RAMP,len=r1-r0,tilt=-Math.atan2(DECK-rampY(r0),len),run=Math.hypot(len,DECK-rampY(r0));
   for(const x of PIER)k.cyl('pier-post',.25,1.5,[x,.05,r1],wood,8);
   for(let z=r0+.21;z<r1;z+=.5){const p=k.box('ramp-plank',[3,.08,.44],[21.5,rampY(z)-.04,z],wood);p.rotation.x=tilt;}
   for(const x of [PIER[0]+.18,PIER[1]-.18]){const st=k.box('ramp-stringer',[.14,.24,run+.3],[x,(rampY(r0)+DECK)/2-.2,(r0+r1)/2+.1],wood);st.rotation.x=tilt;
    k.cyl('ramp-post',.2,1,[x,rampY(r0+len/2)-.6,r0+len/2],wood,8);}
   k.box('ramp-sill',[3.1,.2,.3],[21.5,sandAt(r0)-.1,r0+.12],wood);}
  const bench=await k.model('bench');k.place(bench,[21.5,.66,33],0,1);
  // Gulls wheeling out over the water.
  const gullMat=k.material('gull',{hex:'#f2f2f2'}),gulls=[];for(let i=0;i<6;i++){const n=new B.TransformNode('vr-gull',k.scene);n.parent=k.parent;for(const s of [-1,1]){const w=B.MeshBuilder.CreatePlane('vr-gwing',{width:.8,height:.22,sideOrientation:B.Mesh.DOUBLESIDE},k.scene);w.material=gullMat;w.parent=n;w.position.x=s*.4;w.rotation.x=Math.PI/2;w.side=s;w.isPickable=false;}gulls.push({n,a:i,r:20+i*5,h:12+i*2});}
  k.every((dt,time)=>{for(const g of gulls){g.a+=dt*.12;g.n.position.set(Math.cos(g.a)*g.r,g.h,40+Math.sin(g.a)*g.r*.6);g.n.rotation.y=-g.a;for(const w of g.n.getChildMeshes())w.rotation.z=w.side*Math.sin(time*5+g.a)*.45;}});
  // Offshore, in sight of the beach and the pier. The sea plane and its collision are left as they are.
  Dolphins.spawn(k,dolphin,low?2:3);
  let found=0;
  /* ---- Fishing from the pier (the owner, 16 Nov 2026: like fishing in World of Warcraft).
     The rod (17 Nov 2026): take one from the rack at the start of the pier ([E] TAKE A FISHING ROD) and put it back there ([E] RETURN THE ROD); leaving the
     simulation puts it back too. It is not saved. With it in your hands, [E] CAST works anywhere on the pier while you face the water (VoidTropicalFishing above):
     the "vr-fish" interaction is moved to where you stand each frame and offered only when a cast (or reeling in, or the strike) is possible, so the picker's
     look-toward-a-point rule no longer decides it. Facing away, a help hint says so.
     Cast (E on the pier): the rod swings back and forward and the float flies out to a spot on the water in front of you, a different spot each time.
     Then wait. Some seconds later the float splashes and dips: LOOK AT THE FLOAT AND CLICK IT (left mouse button, or E) before it stops, and the fish is yours.
     Click before it bites and you reel in with nothing; too late and it gets away. Every fish is counted, by kind and in all, and the count is kept outside the
     simulation and outside the campaign save (local-progress.js): it survives a new campaign. 100 fish is the goal of the Catch 100 Fish achievement.
     Each player fishes on their own screen: in a shared session the others do not see the line.
     RARE is where a rare catch goes when the owner adds one: give it a chance above 0 and it can come up (its own count is kept under its id). */
  const FISH=[['silver','a small silver fish',.2,.6,'#c8d4de'],['reef','a striped reef fish',.4,1.2,'#f0b23a'],['yellowtail','a yellow-tailed fish',.6,1.8,'#e8d24a'],['flat','a broad flat fish',.9,2.6,'#b89a6a'],['blue','a long blue fish',1.5,4.5,'#3f7fd0'],['red','a heavy red fish',2.5,7,'#d0503a']];
  const RARE={id:'rare',name:'a rare fish',chance:0,min:3,max:9,color:'#f4f0ff'};
  const CAST_TIME=1.05,FLY=.62,WINDOW=2.6,AIM=.17;   // AIM: how close to the float you must be looking, in radians (about 10 degrees)
  const rodMat=k.material('rod',{hex:'#3a2a1c',spec:.3}),floatMat=k.material('float',{hex:'#ff5a3c',emissive:'#5a1408'}),floatTop=k.material('float-top',{hex:'#fff6e6',emissive:'#3a3630'}),lineMat=k.material('fishing-line',{hex:'#e8eef2',emissive:'#8a9296'}),fishMat=k.material('fish',{hex:'#b9c7d4',spec:.6});
  const rodNode=new B.TransformNode('vr-rod',k.scene);rodNode.parent=k.parent;
  {const shaft=k.cyl('rod',.028,2.7,[0,1.35,0],rodMat,6,.01);shaft.parent=rodNode;const grip=k.cyl('rod-grip',.042,.42,[0,.2,0],k.material('rod-grip',{hex:'#1c1c1e'}),8);grip.parent=rodNode;const reel=k.cyl('rod-reel',.07,.045,[0,.5,.055],k.material('rod-reel',{hex:'#3c4046',spec:.5}),10);reel.parent=rodNode;reel.rotation.x=Math.PI/2;for(const m of rodNode.getChildMeshes())m.isPickable=false;}
  const bob=new B.TransformNode('vr-float',k.scene);bob.parent=k.parent;{const a=k.mesh(B.MeshBuilder.CreateSphere('vr-float-body',{diameter:.2,segments:10},k.scene),floatMat,[0,0,0]);a.parent=bob;const t=k.cyl('float-top',.05,.22,[0,.16,0],floatTop,6);t.parent=bob;for(const m of bob.getChildMeshes())m.isPickable=false;}
  let line=B.MeshBuilder.CreateLines('vr-line',{points:[B.Vector3.Zero(),B.Vector3.Zero(),B.Vector3.Zero()],updatable:true},k.scene);line.parent=k.parent;line.color=new B.Color3(.9,.93,.95);line.alpha=.7;line.isPickable=false;
  const fish=k.mesh(B.MeshBuilder.CreateSphere('vr-fish',{diameter:.5,segments:10},k.scene),fishMat,[0,0,0]);fish.scaling.set(1,.42,.3);{const tail=k.cyl('fish-tail',.02,.26,[-.3,0,0],fishMat,3,.16);tail.parent=fish;tail.rotation.z=Math.PI/2;tail.isPickable=false;}
  // ripples and the splash of a bite: soft rings and droplets at the float
  const ringTex=k.paint('fish-ring',128,128,(g,W)=>{g.clearRect(0,0,W,W);g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=5;g.beginPath();g.arc(W/2,W/2,W/2-8,0,Math.PI*2);g.stroke();},true),ringMat=k.material('fish-ring');ringMat.diffuseTexture=ringTex;ringMat.opacityTexture=ringTex;ringMat.emissiveColor=new B.Color3(.8,.9,.95);ringMat.disableLighting=true;ringMat.backFaceCulling=false;
  const rings=[0,1,2].map(i=>{const r=k.mesh(B.MeshBuilder.CreateGround('vr-fish-ring'+i,{width:1,height:1},k.scene),ringMat,[0,.03,0]);r.setEnabled(false);r.isPickable=false;return {mesh:r,t:-1};});
  const dropTex=k.paint('fish-drop',32,32,(g,W)=>{const r=g.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'rgba(255,255,255,.95)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,W,W);},true);
  const splash=new B.ParticleSystem('vr-fish-splash',60,k.scene);splash.particleTexture=dropTex;splash.emitter=new B.Vector3(0,0,0);splash.minEmitBox=new B.Vector3(-.12,0,-.12);splash.maxEmitBox=new B.Vector3(.12,.05,.12);splash.minSize=.05;splash.maxSize=.2;splash.minLifeTime=.3;splash.maxLifeTime=.7;splash.emitRate=0;
  splash.direction1=new B.Vector3(-.8,1.6,-.8);splash.direction2=new B.Vector3(.8,3,.8);splash.gravity=new B.Vector3(0,-9,0);splash.minEmitPower=.6;splash.maxEmitPower=1.4;splash.color1=new B.Color4(1,1,1,.8);splash.color2=new B.Color4(.85,.95,1,.5);splash.colorDead=new B.Color4(1,1,1,0);splash.blendMode=B.ParticleSystem.BLENDMODE_STANDARD;splash.start();
  for(const m of [rodNode,bob,line,fish])m.setEnabled(false);
  // The rod rack: weathered planks against the pier's edge, three rods standing in it (each part one mesh, the rods thin instances).
  const RACK=Fishing.RACK,rackSlots=[-.42,0,.42],rackParts=[];
  {const y=.66,x=RACK[0],z=RACK[1],planks=[k.box('rack-base',[.34,.07,1.36],[x-.04,y+.07,z],wood),k.box('rack-rail',[.1,.08,1.36],[x+.1,y+1.12,z],wood),k.box('rack-brace',[.06,.06,1.3],[x+.1,y+.5,z],wood)];
   for(const dz of [-.64,.64])planks.push(k.box('rack-post',[.09,1.24,.09],[x+.1,y+.62,z+dz],wood));for(const dz of [-.21,.21])planks.push(k.box('rack-peg',[.16,.05,.04],[x+.04,y+1.12,z+dz],wood));k.merge(planks,wood);
   const part=(m,mat,M)=>{m.bakeTransformIntoVertices(M);k.mesh(m,mat,[0,0,0]);rackParts.push(m);};
   part(B.MeshBuilder.CreateCylinder('vr-rack-rod',{diameterTop:.01,diameterBottom:.028,height:2.7,tessellation:6},k.scene),rodMat,B.Matrix.Translation(0,1.35,0));
   part(B.MeshBuilder.CreateCylinder('vr-rack-grip',{diameter:.042,height:.42,tessellation:8},k.scene),k.material('rod-grip',{hex:'#1c1c1e'}),B.Matrix.Translation(0,.2,0));
   part(B.MeshBuilder.CreateCylinder('vr-rack-reel',{diameter:.07,height:.045,tessellation:10},k.scene),k.material('rod-reel',{hex:'#3c4046',spec:.5}),B.Matrix.RotationX(Math.PI/2).multiply(B.Matrix.Translation(0,.5,.055)));}
  // each rod leans its tip out against the rail (+x), its reel turned a little differently
  const rackMatrix=(i,shown)=>B.Matrix.Compose(new B.Vector3(1,1,1).scale(shown?1:0),B.Quaternion.RotationYawPitchRoll(i*.9-.9,.07*Math.sin(i*.9-.9),-.07*Math.cos(i*.9-.9)),new B.Vector3(RACK[0]-.06,.74,RACK[1]+rackSlots[i]));
  for(const m of rackParts){const buf=new Float32Array(rackSlots.length*16);rackSlots.forEach((_,i)=>rackMatrix(i,true).copyToArray(buf,i*16));m.thinInstanceSetBuffer('matrix',buf,16);m.thinInstanceRefreshBoundingInfo(true);}
  const showRackRod=(i,shown)=>{const M=rackMatrix(i,shown);for(const m of rackParts)m.thinInstanceSetMatrixAt(i,M,true);};
  const fishing={rod:false,state:'idle',t:0,bite:0,target:[0,0],side:1,tip:new B.Vector3(),jump:0,from:null,session:0,last:''};
  const ring=()=>{const r=rings.find(x=>x.t<0)||rings[0];r.t=0;r.mesh.position.set(bob.position.x,.03,bob.position.z);r.mesh.setEnabled(true);};
  const plop=n=>{splash.emitter.set(bob.position.x,.02,bob.position.z);splash.manualEmitCount=n;ring();};
  // the counter on screen while you are on the pier
  const hud=document.createElement('div');hud.id='vr-fish-hud';hud.hidden=true;hud.setAttribute('role','status');hud.style.cssText='position:fixed;left:18px;top:42%;z-index:30;padding:.55rem .8rem;border:1px solid rgba(120,220,235,.55);background:rgba(4,14,22,.72);color:#dff6ff;font:600 13px/1.5 ui-monospace,Consolas,monospace;letter-spacing:.06em;pointer-events:none;max-width:15rem';document.body.appendChild(hud);
  const LP=()=>globalThis.VoidLocalProgress;
  function drawHud(){const P=LP(),total=P?.total?.('tropical-fish')||0,kinds=P?.kinds?.('tropical-fish')||{},rows=[...FISH.map(f=>[f[0],f[1]]),...(kinds[RARE.id]?[[RARE.id,RARE.name]]:[])].filter(([id])=>kinds[id]).map(([id,name])=>'<div style="display:flex;justify-content:space-between;gap:1rem;font-weight:400;opacity:.85"><span>'+name.replace(/^an? /,'')+'</span><span>'+kinds[id]+'</span></div>').join('');
   hud.innerHTML='<div style="color:#7fe6f2">FISH CAUGHT</div><div style="font-size:22px">'+total+' <span style="font-size:12px;opacity:.7">/ 100</span></div>'+(fishing.session?'<div style="opacity:.8">this visit: '+fishing.session+'</div>':'')+rows+(fishing.last?'<div style="margin-top:.3rem;color:#ffe9a8;font-weight:400">'+fishing.last+'</div>':'');}
  const stow=()=>{fishing.state='idle';for(const m of [bob,line])m.setEnabled(false);rodNode.setEnabled(fishing.rod);};
  const keyName=()=>globalThis.VoidControls?.label?.('interact')||'E';
  // A short help hint over the [E] prompt (data-help: the owner's Help switch can hide it; story.flags.helpOff hides it now).
  const hint=document.createElement('div');hint.id='vr-fish-hint';hint.dataset.help='1';hint.hidden=true;hint.setAttribute('role','status');hint.style.cssText='position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:9;padding:.3rem .7rem;border:1px solid rgba(255,206,120,.45);background:rgba(20,14,4,.62);color:#ffe2a8;font:600 12px/1.4 ui-monospace,Consolas,monospace;letter-spacing:.06em;pointer-events:none;white-space:nowrap';document.body.appendChild(hint);
  const setHint=text=>{if(text&&state?.story?.flags?.helpOff===true)text='';if(hint.textContent!==text)hint.textContent=text;if(hint.hidden===!!text)hint.hidden=!text;};
  function takeRod(){if(fishing.rod)return returnRod();fishing.rod=true;showRackRod(0,false);stow();poseRod(-.3);api.sfx(520,.12,'triangle',.04);announce('You take a fishing rod from the rack. Out on the pier, face the water and press '+keyName()+' to cast.');}
  function returnRod(silent){if(!fishing.rod)return;fishing.rod=false;stow();showRackRod(0,true);if(!silent){api.sfx(380,.12,'triangle',.04);announce('You put the rod back in the rack.');}}
  const hand=()=>{const f=[Math.sin(walker.yaw),Math.cos(walker.yaw)],r=[f[1],-f[0]];return new B.Vector3(walker.x+f[0]*.6+r[0]*.36,walker.y-.55,walker.z+f[1]*.6+r[1]*.36);};
  function poseRod(swing){   // swing: -1 drawn back over the shoulder .. 0 upright .. 1 forward over the water
   rodNode.position.copyFrom(hand());rodNode.rotationQuaternion=B.Quaternion.RotationYawPitchRoll(walker.yaw,.35+swing*.75,.12);rodNode.computeWorldMatrix(true);B.Vector3.TransformCoordinatesToRef(new B.Vector3(0,2.7,0),rodNode.getWorldMatrix(),fishing.tip);if(k.parent)B.Vector3.TransformCoordinatesToRef(fishing.tip,B.Matrix.Invert(k.parent.getWorldMatrix()),fishing.tip);}
  function drawLine(){const a=fishing.tip,b=bob.position,mid=new B.Vector3((a.x+b.x)/2,(a.y+b.y)/2-.22,(a.z+b.z)/2);line=B.MeshBuilder.CreateLines('vr-line',{points:[a,mid,new B.Vector3(b.x,b.y+.24,b.z)],instance:line});}
  function cast(){
   // out over the water in front of you (VoidTropicalFishing.target), at a new distance and angle each time; no rod or not facing the water, no cast
   if(!fishing.rod){announce('Take a fishing rod from the rack at the start of the pier first.');return;}
   const t=Fishing.target(walker.x,walker.z,walker.yaw);if(!t.ok){announce(t.why==='off-pier'?'Walk out onto the pier to fish.':'Face the water to cast.');return;}
   walker.pitch=.1;fishing.target=[t.x,t.z];fishing.state='casting';fishing.t=0;fishing.bite=5+Math.random()*13;fishing.last='';
   rodNode.setEnabled(true);bob.setEnabled(false);line.setEnabled(false);poseRod(0);api.sfx(240,.25,'sine',.04);announce('You draw the rod back and cast.');drawHud();}
  function land(){
   const rare=RARE.chance>0&&Math.random()<RARE.chance,f=rare?[RARE.id,RARE.name,RARE.min,RARE.max,RARE.color]:FISH[Math.min(FISH.length-1,Math.floor(Math.random()**1.6*FISH.length))],kg=(f[2]+Math.random()*(f[3]-f[2])).toFixed(1),r=LP()?.count('tropical-fish',1,f[0]);
   fishMat.diffuseColor=B.Color3.FromHexString(f[4]);fishing.from=[bob.position.x,bob.position.z];fish.setEnabled(true);fishing.jump=1;plop(40);stow();api.sfx(880,.3,'triangle',.07);fishing.session++;fishing.last=f[1].replace(/^an? /,'')+', '+kg+' kg';
   const total=r?r.total:0,got=r?.earned?.[0];announce('You land '+f[1]+', '+kg+' kg, and let it go.'+(total?' Fish caught: '+total+'.':'')+(got?' That is '+got.goal+': the goal of "'+got.title+'".':''));drawHud();
   try{globalThis.VoidAchievements?.report?.('vr_fish_landed',{world:'tropical',kind:f[0]});}catch{}}
  const aimed=()=>{const dx=bob.position.x-walker.x,dy=bob.position.y+.1-walker.y,dz=bob.position.z-walker.z,d=Math.hypot(dx,dy,dz)||1,p=walker.pitch||0,fx=Math.sin(walker.yaw)*Math.cos(p),fy=-Math.sin(p),fz=Math.cos(walker.yaw)*Math.cos(p);return Math.acos(Math.max(-1,Math.min(1,(dx*fx+dy*fy+dz*fz)/d)))<=AIM;};
  /* The player acts (E at the pier, or a click while the line is out). */
  function act(fromClick){
   if(fishing.state==='idle'){if(!fromClick)cast();return;}
   if(fishing.state==='casting')return;
   if(fishing.state==='waiting'){stow();api.sfx(200,.2,'sine',.04);announce('You reel in too early. Nothing on the line.');return;}
   if(fishing.state==='bite'){if(aimed())land();else announce('Look at the float and click it!');}}
  const onClick=e=>{if(e.button!==0||fishing.state==='idle'||!globalThis.VoidVR?.active)return;if(typeof mode!=='undefined'&&mode!=='walking')return;e.preventDefault();e.stopImmediatePropagation();act(true);};
  addEventListener('mousedown',onClick,{capture:true});
  // Each frame on foot: the cast prompt goes where you stand, offered only when E would do something; the rack's own prompt wins while you look at it with a rod.
  const item=id=>(typeof walkingLocation!=='undefined'&&walkingLocation?.interactions||[]).find(i=>i.id===id);
  const inView=it=>{if(!it||!(it.range>0))return false;const dx=it.position[0]-walker.x,dz=it.position[2]-walker.z,d=Math.hypot(dx,dz);return d<=it.range&&(d<=.5||(dx*Math.sin(walker.yaw)+dz*Math.cos(walker.yaw))/d>=.55);};
  function fishFrame(){const c=item('vr-fish'),r=item('vr-rack');if(!c)return;if(r)r.label=fishing.rod?'RETURN THE ROD':'TAKE A FISHING ROD';
   const pier=onPier(walker.x,walker.z),idle=fishing.state==='idle',atRack=inView(r),face=fishing.rod&&idle&&pier?Fishing.facing(walker.x,walker.z,walker.yaw):null;let label=null;
   if(fishing.rod&&pier){if(idle){if(face.ok&&!atRack)label='CAST';}else if(fishing.state==='waiting')label='REEL IN';else if(fishing.state==='bite')label='STRIKE (LOOK AT THE FLOAT)';}
   c.position[0]=walker.x;c.position[2]=walker.z;c.range=label?1:-1;if(label)c.label=label;
   setHint(atRack?'':fishing.rod?(idle?(!pier?'Walk out onto the pier to fish':face.ok?'':'Face the water to cast'):''):(pier?'Fishing rods are in the rack at the start of the pier':''));}
  {const prev=k.dispose.bind(k);k.dispose=function(){removeEventListener('mousedown',onClick,{capture:true});try{hud.remove();}catch{}try{hint.remove();}catch{}try{splash.dispose();}catch{}try{line.dispose();}catch{}return prev();};}
  k.every((dt,time)=>{
   for(const r of rings)if(r.t>=0){r.t+=dt;const u=r.t/1.3;r.mesh.scaling.setAll(.3+u*2.4);r.mesh.visibility=Math.max(0,.7*(1-u));if(u>=1){r.t=-1;r.mesh.setEnabled(false);}}
   if(fishing.jump>0&&fishing.from){fishing.jump-=dt*1.25;const j=1-Math.max(0,fishing.jump),fx=fishing.from[0]+(walker.x-fishing.from[0])*j*.85,fz=fishing.from[1]+(walker.z-fishing.from[1])*j*.85;fish.position.set(fx,Math.sin(j*Math.PI)*2.1+j*(walker.y-.7),fz);fish.rotation.z=j*7;fish.rotation.y=walker.yaw;if(fishing.jump<=0)fish.setEnabled(false);}
   const pier=onPier(walker.x,walker.z);if(hud.hidden===pier){hud.hidden=!pier;if(pier)drawHud();}
   if(typeof mode!=='undefined'&&mode!=='walking'&&!hint.hidden)setHint('');
   if(fishing.state==='idle'){if(fishing.rod)poseRod(-.3+Math.sin(time*1.1)*.01);return;}fishing.t+=dt;
   if(!pier){stow();announce('You reel in and leave the pier.');return;}
   if(fishing.state==='casting'){const u=fishing.t/CAST_TIME;
    // back over the shoulder, a quick whip forward, then the float flies out on an arc and lands
    const swing=u<.4?-(u/.4):u<.55?-1+2*((u-.4)/.15):1-.35*Math.min(1,(u-.55)/.45);poseRod(swing);
    const fly=(fishing.t-CAST_TIME*.5)/FLY;
    if(fly>=0){if(!bob.isEnabled()){bob.setEnabled(true);line.setEnabled(true);fishing.start=fishing.tip.clone();api.sfx(1400,.22,'sawtooth',.02);}
     const v=Math.min(1,fly);bob.position.set(fishing.start.x+(fishing.target[0]-fishing.start.x)*v,fishing.start.y*(1-v)+Math.sin(v*Math.PI)*1.6-.02*v,fishing.start.z+(fishing.target[1]-fishing.start.z)*v);drawLine();
     if(fly>=1&&u>=1){fishing.state='waiting';fishing.t=0;bob.position.y=-.02;plop(14);api.sfx(520,.18,'triangle',.05);announce('The float is out. Watch it; when it splashes, look at it and click.');}}
    return;}
   poseRod(.65+Math.sin(time*1.3)*.02);
   if(fishing.state==='waiting'){bob.position.y=-.02+Math.sin(time*2.2)*.025;bob.rotation.z=Math.sin(time*1.7)*.08;drawLine();if(fishing.t>=fishing.bite){fishing.state='bite';fishing.t=0;plop(46);api.sfx(300,.2,'sine',.09);api.sfx(1900,.12,'triangle',.04);announce('A BITE! Look at the float and click!');}}
   else if(fishing.state==='bite'){bob.position.y=-.15+Math.sin(time*26)*.06;bob.rotation.z=Math.sin(time*31)*.3;drawLine();if(Math.floor(fishing.t*3)!==Math.floor((fishing.t-dt)*3))plop(10);if(fishing.t>WINDOW){stow();api.sfx(180,.3,'sine',.05);announce('Too slow. It took the bait and got away.');}}});
  return {tick:k.tick,dispose:k.dispose,fishing:()=>({rod:fishing.rod,state:fishing.state,float:[bob.position.x,bob.position.y,bob.position.z],target:fishing.target.slice(),session:fishing.session}),
   onExit(){returnRod(true);setHint('');},
   update(){walker.y+=Fishing.groundY(walker.x,walker.z);fishFrame();api.audioLevel('waves',.06+.12*Math.max(0,1-Math.abs(walker.z-SHORE)/40)**2,.3);},
   interact(item){const id=item.id.slice(3);
    if(id.startsWith('lounger')){const [x,z]=spots.lounger[+id.slice(7)];api.sit({x,z:z-.6,yaw:0,eye:.95,pitch:.05,text:'You stretch out on the lounger. The sea is warm and blue.'});}
    else if(id==='pier-bench')api.sit({x:21.5,z:33.2,yaw:0,eye:1.75,text:'You sit at the end of the pier, the sea all around you.'});
    else if(id==='hut'){const next=k.time==='day'?'sunset':'day';setTime(next);api.session.settings.time=next;announce(next==='day'?'Bright afternoon.':'Sunset over the water.');}
    else if(id==='fish')act(false);
    else if(id==='rack')takeRod();
    else if(id==='surf'){api.sfx(220,.8,'sine',.06);announce('Warm water runs over your feet and draws back across the sand.');}
    else if(id.startsWith('shell')){const s=shells[+id.slice(5)];if(s.isEnabled()){s.setEnabled(false);found++;api.sfx(1200,.25,'triangle',.05);announce('A shell, pink inside. ('+found+' of '+shells.length+' found. They stay in the simulation.)');}}},
   setOption(key,val){if(key==='time'&&val!==k.time)setTime(val);if(key==='gulls')api.audioSet('birdLevel',val==='off'?0:1);}};
 }
 VoidVR.register({id:'tropical',shared:true,title:'Tropical Escape',status:'ready',station:1,preview:'void-runner/assets/vr/preview-tropical.jpg',
  description:'A sandy beach on a calm sea: palms, loungers, a thatched shelter, a pier, and dolphins leaping offshore.',
  defaults:{time:'day',gulls:'on'},settings:[{key:'time',label:'Time of day',values:[['day','Afternoon'],['sunset','Sunset']]},{key:'gulls',label:'Gulls',values:[['on','On'],['off','Off']]}],
  ambience:()=>({waves:.12,wind:.03,gulls:true,music:'vr-tropical',musicLevel:.3}),layout,build});
})();
