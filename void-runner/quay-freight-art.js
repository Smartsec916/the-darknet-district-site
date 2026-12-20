/* Freight apron, receiving hall and elevated roadway. Repeated hardware shares
   geometry and material by 128 m span so distant spans can be culled together. */
(function(root){
 'use strict';
 // Bake one equirectangular panorama per session. Sampling noise on the sphere
 // keeps the tilted galactic plane continuous at the longitude seam and zenith.
 let panorama;
 function galaxyAtlas(){
  if(panorama)return panorama;
  const atlas=document.createElement('canvas');atlas.width=2048;atlas.height=1024;
  const layer=document.createElement('canvas');layer.width=1024;layer.height=512;
  const ctx=layer.getContext('2d'),pixels=ctx.createImageData(layer.width,layer.height),data=pixels.data;
  let seed=9127;const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const noise=new Float32Array(32**3);for(let i=0;i<noise.length;i++)noise[i]=random();
  const sample=(x,y,z)=>noise[((z&31)*32+(y&31))*32+(x&31)];
  const mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
  function cloud(x,y,z){
   const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z);
   const fx=smooth(x-a),fy=smooth(y-b),fz=smooth(z-c);
   return mix(mix(mix(sample(a,b,c),sample(a+1,b,c),fx),mix(sample(a,b+1,c),sample(a+1,b+1,c),fx),fy),
    mix(mix(sample(a,b,c+1),sample(a+1,b,c+1),fx),mix(sample(a,b+1,c+1),sample(a+1,b+1,c+1),fx),fy),fz);
  }
  const longitudes=Array.from({length:layer.width},(_,i)=>{const a=2*Math.PI*((i+.5)/layer.width-.5);return [Math.cos(a),Math.sin(a)];});
  for(let j=0;j<layer.height;j++){
   const lat=(1-(j+.5)/layer.height)*Math.PI/2,h=Math.sin(lat),horizontal=Math.cos(lat);
   for(let i=0;i<layer.width;i++){
    const [cos,sin]=longitudes[i],x=cos*horizontal,z=sin*horizontal;
    const warp=cloud(5*x+3,5*h,5*z)-.5,dist=.9*h-.2*x-.41*z+warp*.065;
    const broad=Math.exp(-dist*dist*46),band=Math.exp(-dist*dist*330);
    const billow=.47*cloud(12*x+warp,12*h+1,12*z)+.30*cloud(29*x,29*h,29*z+warp)+.16*cloud(75*x,75*h,75*z)+.07*cloud(170*x,170*h,170*z);
    const rift=Math.exp(-(((dist-.018-.077*warp-(billow-.5)*.16)/.021)**2));
    const stars=(.3+1.25*billow)*(.48*broad+.75*band)*(1-.82*rift);
    // The westward cloud has a cool outer shell and warm pockets of emitting gas.
    const core=Math.exp(-((x-.97)**2*15+(z+.035)**2*10+(h-.24)**2*48));
    const gas=core*Math.max(0,(billow-.26)*2.9)*(1-.73*rift);
    const filaments=gas*Math.exp(-(((billow-.54)/.105)**2));
    const horizon=.30+.70*Math.min(1,h/.14),k=(j*layer.width+i)*4;
    data[k]=horizon*(stars*45+gas*73+filaments*50);
    data[k+1]=horizon*(stars*53+gas*24+filaments*39);
    data[k+2]=horizon*(stars*75+gas*72+filaments*47);data[k+3]=255;
   }
  }
  ctx.putImageData(pixels,0,0);const c=atlas.getContext('2d');c.drawImage(layer,0,0,atlas.width,atlas.height);
  for(let i=0;i<21500;i++){
   const lon=(random()-.5)*2*Math.PI;
   const lat=i<10500?Math.asin(random()):Math.atan((.2*Math.cos(lon)+.41*Math.sin(lon))/.9)+(random()+random()+random()-1.5)*.16;
   if(lat<=0||lat>Math.PI/2)continue;
   const x=(lon/(2*Math.PI)+.5)*atlas.width,y=(1-lat/(Math.PI/2))*atlas.height;
   const brightness=random(),r=.43+1.65*brightness**7,opacity=(.36+.62*brightness)*Math.min(1,lat/.09),warm=random()<.16;
   const glow=c.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,'rgba('+(warm?'255,225,192':'215,231,255')+','+opacity+')');glow.addColorStop(1,'rgba(170,192,230,0)');
   c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2);
  }
  // Draw in angular sky coordinates so both limbs stay round on the dome.
  // Each disc masks the stars behind it and receives the same low, oblique light.
  function moon(longitude,elevation,radius,rock,offset){
   const sinE=Math.sin(elevation),cosE=Math.cos(elevation),disc=Math.sin(radius);
   const cx=(longitude/(2*Math.PI)+.5)*atlas.width,cy=(1-elevation/(Math.PI/2))*atlas.height;
   const halfWidth=Math.ceil(atlas.width*radius/(2*Math.PI*Math.cos(elevation+radius)))+2;
   const halfHeight=Math.ceil(atlas.height*radius/(Math.PI/2))+2;
   const left=Math.floor(cx)-halfWidth,top=Math.floor(cy)-halfHeight;
   const patch=c.getImageData(left,top,2*halfWidth+1,2*halfHeight+1),rgba=patch.data;
   const pits=[];
   for(let i=0;i<88;i++){
    const theta=random()*Math.PI*2,z=random(),r=Math.sqrt(1-z*z);
    pits.push({x:r*Math.cos(theta),y:r*Math.sin(theta),z,size:.026+.19*random()**3});
   }
   for(let j=0;j<patch.height;j++){
    const el=(1-(top+j+.5)/atlas.height)*(Math.PI/2),ce=Math.cos(el),se=Math.sin(el);
    for(let i=0;i<patch.width;i++){
     const dl=((left+i+.5)/atlas.width-.5)*2*Math.PI-longitude;
     const x=ce*Math.sin(dl)/disc,y=(se*cosE-ce*sinE*Math.cos(dl))/disc,rr=x*x+y*y;
     if(rr>=1)continue;
     const z=Math.sqrt(1-rr),basin=cloud(3*x+offset,3*y,3*z);
     const grit=.8*cloud(9*x,9*y+offset,9*z)+.2*cloud(23*x,23*y,23*z);
     let lithology=.80+.17*Math.tanh((basin-.5)*4)+.18*(grit-.5),relief=0;
     for(const pit of pits){
      const dx=x-pit.x,dy=y-pit.y,dz=z-pit.z,dist=Math.hypot(dx,dy,dz)/pit.size;
      if(dist>1.8)continue;
      const rim=Math.exp(-((dist-1)**2)/.075),bowl=Math.max(0,1-dist*dist);
      lithology+=.045*rim-.045*bowl;
      relief+=((-.72*dx+.56*dy+.41*dz)/pit.size)*(.18*rim-.11*bowl);
     }
     const incidence=-.72*x+.56*y+.41*z+relief;
     const sunlight=(incidence+Math.hypot(incidence,.08))/2;
     const light=.11+.88*sunlight**.86,k=4*(j*patch.width+i);
     const coverage=Math.min(1,(1-Math.sqrt(rr))*halfWidth*1.4);
     for(let channel=0;channel<3;channel++)rgba[k+channel]=mix(rgba[k+channel],rock[channel]*lithology*light,coverage);
    }
   }
   c.putImageData(patch,left,top);
  }
  moon(.12,.22,.112,[229,218,204],3.1);
  moon(.276,.29,.036,[235,153,92],9.7);
  panorama=atlas;return atlas;
 }
 function build(A,id,scene,parent,quality){
  const B=root.BABYLON,world=new B.TransformNode('west-quay-freight',scene);world.parent=parent;
  const farming=id===A.north.sector,ground=farming?A.farms.groundHeight:()=>0;
  const materials=[],textures=[],batches=new Map(),car=id===A.railway.car,rail=A.railway.stations.includes(id),indoor=car||rail||id===A.HUB||id===root.VoidHighQuay.security,lot=id===A.LOT;
  const inspection=id===root.VoidHighQuay.security,transit=rail||inspection||car;
  const prev={clear:scene.clearColor,fog:scene.fogMode,color:scene.fogColor,density:scene.fogDensity,exposure:scene.imageProcessingConfiguration.exposure};
  scene.clearColor=new B.Color4(.035,.052,.075,1);scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogColor=new B.Color3(.065,.09,.118);scene.fogDensity=indoor?.008:.0028;
  const borrowed=['ambient','sun'].map(n=>scene.getLightByName(n)).filter(Boolean).map(l=>[l,l.intensity]);
  for(const [l] of borrowed)l.intensity=l.name==='sun'?.36:.18;
  const fill=new B.HemisphericLight('freight-night-fill',new B.Vector3(.2,1,.4),scene);
  const hqTown=id===root.VoidHighQuay.city,receiving=farming||id===A.highlands.warehouse,low=quality==='low';
  fill.intensity=hqTown?1:receiving && !low ? .76 : .38;
  fill.diffuse=B.Color3.FromHexString('#afc3d1');
  fill.groundColor=B.Color3.FromHexString(hqTown?'#6a5a50':'#514039');
  // Reserve a light slot for sky fill. Low does tone mapping directly in
  // the surface shader, without the HDR post-process used by higher tiers.
  if(transit){
   fill.renderPriority=5;
   fill.intensity=low?.32:.78;
   scene.imageProcessingConfiguration.exposure=prev.exposure*(low?.84:1.46);
  }else if(hqTown||receiving){
   fill.renderPriority=5;
   scene.imageProcessingConfiguration.exposure=prev.exposure*(hqTown ? 1.15 : low ? .83 : 1.32);
  }
  function material(name,color,rough,metal=0,em){
   if(em){const m=new B.StandardMaterial('freight-'+name,scene);materials.push(m);m.disableLighting=true;m.diffuseColor=B.Color3.Black();m.emissiveColor=B.Color3.FromHexString(em);return m;}
   const m=new B.PBRMaterial('freight-'+name,scene);materials.push(m);m.albedoColor=B.Color3.FromHexString(color).toLinearSpace();m.roughness=rough;m.metallic=metal;m.maxSimultaneousLights=8;
   return m;
  }
  const roadSeal=material('charcoal-roadbed','#343b43',.91),asphalt=material('aggregate','#48515b',.87),concrete=material('concrete','#687078',.9),steel=material('girder','#475464',.45,.62),
   dark=material('weathered-iron','#2b343f',.76,.46),copper=material('oxide','#87452e',.74,.37),line=material('lane-inlay','#a5c9bf',.42,.16,'#70fff1'),
   amber=material('sodium','#ff912e',.24,0,'#ff610d'),glass=material('smoke-glass','#315263',.21,.48);
  if(transit){
   // The scans already contain charcoal and patina. A second dark albedo
   // factor lost the detail in the metalwork under the station fixtures.
   for(const [m,tint] of [[concrete,'#d4d8d9'],[steel,'#96a5ac'],[dark,'#62717c']]){
    m.albedoColor=B.Color3.FromHexString(tint).toLinearSpace();
   }
   steel.metallic=low?.21:.38;steel.roughness=low?.91:.67;
   if(low){
    steel.metallicF0Factor=.38;concrete.metallicF0Factor=.48;
    glass.roughness=.44;glass.metallic=.24;
   }
  }
  const grain=new B.DynamicTexture('quay-surface-grain',256,scene,false),g=grain.getContext();textures.push(grain);
  let seed=69;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  g.fillStyle='#bebbb6';g.fillRect(0,0,256,256);
  for(let i=0;i<6600;i++){g.fillStyle=rand()<.5?'rgba(10,16,22,.17)':'rgba(255,250,230,.19)';g.fillRect(rand()*256,rand()*256,1+rand()*2,1);}
  grain.update();roadSeal.albedoTexture=grain;roadSeal.metallicF0Factor=.16;asphalt.albedoTexture=grain;concrete.albedoTexture=grain;
  const baseURL=new URL('void-runner/',document.baseURI);
  const textureSets=new Map();
  async function surface(target,folder,kind,ext){
   try{
    const {assetUrl}=await import('./asset-url.js');
    const key=folder+kind;
    if(!textureSets.has(key))textureSets.set(key,Promise.all(['color','normal','orm'].map(async channel=>{
     const url=await assetUrl(new URL('assets/'+folder+'/kit_'+kind+'_'+channel+'.'+ext,baseURL).href);
     if(world.isDisposed())return null;
     const t=new B.Texture(url,scene,false,false);textures.push(t);t.gammaSpace=channel==='color';t.anisotropicFilteringLevel=4;return t;
    })));
    const [color,normal,orm]=await textureSets.get(key);if(world.isDisposed())return;
    target.albedoTexture=color;target.bumpTexture=normal;target.metallicTexture=orm;target.useRoughnessFromMetallicTextureAlpha=false;
    target.useRoughnessFromMetallicTextureGreen=true;target.useMetallnessFromMetallicTextureBlue=true;
   }catch(err){console.warn('[coastal surface]',kind,err.message);}
  }
  for(const m of (indoor?[asphalt]:[roadSeal,asphalt]))surface(m,'models/kit/textures','asphalt','png');
  surface(concrete,'textures/district-interior','concrete','jpg');
  for(const m of [steel,dark,copper])surface(m,'textures/district-interior','steel','jpg');
  // Lathed profiles for cabs, vent housings and service tanks.
  let batchParent=world;
  const trainGroups=new Map(),boards=[];
  function trainGroup(dir){
   if(!dir){batchParent=world;return;}
   const group=new B.TransformNode('platform-train-'+dir,scene);group.parent=world;trainGroups.set(dir,group);batchParent=group;
  }
  function stationBoard(dir,stop,title,x,y,z,yaw){
   boards.push({dir,stop,draw:root.VoidCoastalRail.boardDisplay(B,scene,world,x,y,z,yaw,title,materials,textures)});
  }
  function shaped(name,m,x,y,z,scales,rings){
   const paths=rings.map(([length,width,height,lift=0])=>Array.from({length:17},(_,i)=>{
    const a=i*Math.PI/8;return new B.Vector3(Math.cos(a)*width,lift+Math.sin(a)*height,length);
   }));
   const mesh=B.MeshBuilder.CreateRibbon(name,{pathArray:paths,sideOrientation:B.Mesh.DOUBLESIDE},scene);
   mesh.position.set(x,y+ground(x,z),z);mesh.scaling.set(...scales);mesh.material=m;mesh.parent=batchParent;mesh.isPickable=false;return mesh;
  }
  const waters=[];
  function basin(name,x,y,z,w,d,lake=false){
   const shader=new B.ShaderMaterial(name+'-surface',scene,{
    vertexSource:'precision highp float; attribute vec3 position; uniform mat4 world; uniform mat4 worldViewProjection; varying vec3 p; void main(){p=(world*vec4(position,1.)).xyz;gl_Position=worldViewProjection*vec4(position,1.);}',
    fragmentSource:`precision highp float; varying vec3 p; uniform float time; uniform float pond; uniform vec3 eye;
    void main(){vec2 q=p.xz;float t=time*mix(.85,.37,pond);
    float swell=sin(dot(q,vec2(.28,.41))+t)+.4*sin(dot(q,vec2(.78,-.35))-1.3*t);
    vec2 slope=vec2(cos(dot(q,vec2(.49,.21))+swell+t),sin(dot(q,vec2(-.27,.59))-t+swell))*.12;
    slope+=.07*vec2(sin(q.y*2.3+swell-t*1.7),cos(q.x*1.7+q.y+swell+t));
    vec3 n=normalize(vec3(slope.x,1.,slope.y)),v=normalize(eye-p),l=normalize(vec3(-.35,.32,.72));
    float fres=pow(1.-max(dot(n,v),0.),3.);float glint=pow(max(dot(n,normalize(v+l)),0.),64.);
    vec3 col=mix(vec3(.024,.075,.096),vec3(.12,.20,.24),fres)+vec3(.43,.50,.56)*glint;
    col+=.025*smoothstep(1.,1.36,swell);float fog=1.-exp(-pow(length(eye-p)*.0028,2.));
    gl_FragColor=vec4(mix(col,vec3(.065,.09,.118),fog),1.);}`
   },{attributes:['position'],uniforms:['world','worldViewProjection','eye','time','pond']});
   materials.push(shader);shader.backFaceCulling=false;shader.setFloat('pond',lake?1:0);
   const mesh=lake?B.MeshBuilder.CreateDisc(name,{radius:1,tessellation:96},scene):B.MeshBuilder.CreateGround(name,{width:w,height:d},scene);
   if(lake){mesh.rotation.x=Math.PI/2;mesh.scaling.set(w/2,d/2,1);}
   mesh.position.set(x,y,z);mesh.material=shader;mesh.parent=world;mesh.isPickable=false;waters.push(shader);
  }
  let fishing=null;
  function groundCover(name,sand=false){
   const t=new B.DynamicTexture(name,512,scene,true),ctx=t.getContext();textures.push(t);
   ctx.fillStyle=sand?'#c2b198':'#b6aa91';ctx.fillRect(0,0,512,512);
   for(let i=0;i<19000;i++){
    const u=rand()*512,v=rand()*512,light=rand(),r=rand();
    ctx.fillStyle=light>.52?'rgba(245,231,200,.39)':'rgba(47,43,36,.4)';
    ctx.fillRect(u,v,.4+2*r,.5+1.5*r);
    if(i%63===0){ctx.beginPath();ctx.ellipse(u,v,1+4*r,.8+2*r,light*6,0,Math.PI*2);ctx.fill();}
   }
   t.update();t.anisotropicFilteringLevel=4;return t;
  }
  function box(m,x,y,z,w,h,d,ry=0,rz=0,rx=0){
   const key=m.name+':'+Math.floor(x/128)+':'+batchParent.name;if(!batches.has(key))batches.set(key,{m,parent:batchParent,matrices:[]});
   const a=B.Matrix.Compose(new B.Vector3(w,h,d),B.Quaternion.RotationYawPitchRoll(ry,rx,rz),new B.Vector3(x,y+ground(x,z),z));
   batches.get(key).matrices.push(...a.m);
  }
  function sign(text,x,y,z,w,h,yaw=0,largeType=false){
   const t=new B.DynamicTexture(text,{width:1024,height:192},scene,false),c=t.getContext();textures.push(t);
   const redraw=words=>{c.fillStyle='#18212a';c.fillRect(0,0,1024,192);c.fillStyle='#ef953e';c.fillRect(12,14,14,164);
    c.fillStyle='#dfddd0';c.font=largeType?'bold 156px sans-serif':'bold 72px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(words,522,96,955);t.update();};
   redraw(text);
   const m=new B.StandardMaterial(text,scene);materials.push(m);m.emissiveTexture=t;m.diffuseTexture=t;m.disableLighting=true;m.backFaceCulling=false;
   const p=B.MeshBuilder.CreatePlane(text,{width:w,height:h,sideOrientation:B.Mesh.DOUBLESIDE},scene);p.position.set(x,y+ground(x,z),z);p.rotation.y=yaw;p.parent=world;p.material=m;
   return {redraw};
  }
  const bulbs=[];
  const practical=(x,y,z,tint='#ff8b39',power)=>bulbs.push({x,y,z,tint,power});
  function starDome(){
   if(indoor||id===root.VoidHighQuay.city||id===A.highlands.warehouse)return null;
   const t=new B.DynamicTexture('west-quay-galaxy-atlas',{width:2048,height:1024},scene,false),c=t.getContext();textures.push(t);
   c.drawImage(galaxyAtlas(),0,0);t.update(false);const m=new B.StandardMaterial('causeway-stars',scene);materials.push(m);m.disableLighting=true;m.fogEnabled=false;m.disableDepthWrite=true;
   m.diffuseColor=B.Color3.Black();m.specularColor=B.Color3.Black();m.emissiveTexture=t;m.emissiveColor=B.Color3.Black();m.alphaMode=B.Engine.ALPHA_ADD;m.transparencyMode=B.Material.MATERIAL_ALPHABLEND;m.alpha=0;
   const sky=B.MeshBuilder.CreateSphere('causeway-star-dome',{diameter:2,segments:48,slice:.5,sideOrientation:B.Mesh.BACKSIDE},scene);
   sky.infiniteDistance=true;sky.isPickable=false;sky.alwaysSelectAsActiveMesh=true;sky.material=m;
   return {sky,m};
  }
  const sky=starDome();
  function lamp(x,z,yaw){
   const dx=Math.sin(yaw),dz=Math.cos(yaw);
   practical(x+dx*3,7.45+ground(x,z),z+dz*3);
   box(concrete,x,.33,z,.78,.66,.78);box(steel,x,4.15,z,.22,7.9,.28,yaw);
   box(copper,x,1,z,.32,.75,.38,yaw);box(steel,x+dx*1.5,8,z+dz*1.5,.32,.24,3.25,yaw);
   box(dark,x+dx*3,7.86,z+dz*3,.69,.27,1.35,yaw);box(amber,x+dx*3,7.70,z+dz*3,.74,.16,1.42,yaw);
   box(steel,x+dx*.52,7.3,z+dz*.52,.18,1.6,.38,yaw);
   box(amber,x,6.55,z,.26,.58,.32,yaw);
  }
  const portals=[];   // where the gates stand (the highway billboards keep clear of them)
  function portal(x,z,w,label,alongX){
   portals.push({x,z});
   for(const n of [-1,1]){
    const px=x+(alongX?0:n*w/2),pz=z+(alongX?n*w/2:0);
    for(const end of [-1,1]){
     const sx=px+(alongX?end*2.8:0),sz=pz+(alongX?0:end*2.8);
     box(steel,sx,3.6,sz,.34,6.7,.34);
     box(copper,sx,1.42,sz,.55,.36,.55);
    }
    box(concrete,px,1,pz,alongX?7:.9,2,alongX?.9:7);
    box(steel,px,4.7,pz,alongX?7:.62,5.6,alongX?.62:7);
   }
   box(dark,x,7.5,z,alongX?8:w+1,.65,alongX?w+1:8);
   for(const d of [-3,3]){
    box(amber,x+(alongX?d:0),7.12,z+(alongX?0:d),alongX?.12:w-.6,.07,alongX?w-.6:.12);
   }
   sign(label,x+(alongX?4.06:0),7.55,z+(alongX?0:-4.06),Math.min(10,w),1,alongX?-Math.PI/2:0);
  }
  // A soft luminous fringe stays visible even at quality levels without bloom.
  const haloTexture=new B.DynamicTexture('lane-light-falloff',{width:64,height:4},scene,false),hc=haloTexture.getContext();textures.push(haloTexture);
  const falloff=hc.createLinearGradient(0,0,64,0);
  for(const [at,opacity] of [[0,0],[.22,.06],[.5,.44],[.78,.06],[1,0]])falloff.addColorStop(at,'rgba(72,236,218,'+opacity+')');
  hc.fillStyle=falloff;hc.fillRect(0,0,64,4);haloTexture.hasAlpha=true;haloTexture.update();
  const halo=new B.StandardMaterial('freight-lane-halo',scene);materials.push(halo);halo.disableLighting=true;halo.emissiveTexture=haloTexture;
  halo.diffuseTexture=haloTexture;halo.useAlphaFromDiffuseTexture=true;halo.disableDepthWrite=true;halo.alphaMode=B.Engine.ALPHA_ADD;
  function strip(pts,left,right,y,m,dashes=false){
   const mesh=new B.Mesh('freight-road-'+m.name,scene),p=[],indices=[],uv=[];
   pts.forEach((a,i)=>{for(const side of [a.clipLeft??left,right]){p.push(a.x+a.nx*side,y+ground(a.x,a.z),a.z+a.nz*side);uv.push(m===halo?(side===left?0:1):side/7,a.s/7);}
    if(i&&(!dashes||i%2===1)){const j=2*i;indices.push(j-2,j-1,j,j,j-1,j+1);}});
   const v=new B.VertexData();v.positions=p;v.indices=indices;v.uvs=uv;v.normals=[];B.VertexData.ComputeNormals(p,indices,v.normals);
   v.applyToMesh(mesh);mesh.parent=world;mesh.material=m;m.backFaceCulling=false;mesh.isPickable=false;
  }
  function apron(){
   box(concrete,-7,-1.2,0,90,2.3,68);strip([{x:38,z:0,nx:0,nz:1,s:0},{x:-52,z:0,nx:0,nz:1,s:90}],-34,34,0,asphalt);
   for(const z of [-28,-14,0,14,28])box(concrete,-4,.015,z,32,.03,.14);
   for(const z of [-34,34]){
    if(z>0)box(concrete,-7,.55,z,90,1.1,.6);
    else{box(concrete,-21.5,.55,z,61,1.1,.6);box(concrete,34.5,.55,z,7,1.1,.6);}
    for(const x of [-38,-4,z<0?35:25])lamp(x,z,z<0?0:Math.PI);
   }
   for(const z of [-20,20])box(concrete,38,.65,z,.7,1.3,27);
   portal(34,0,8,'WEST WAREHOUSES',true);
   sign('WEST CAUSEWAY',-40,4,-12,8,1.2,-Math.PI/2);box(steel,-40,2,-12,.22,4,.22);
   const {x,z}=A.depot,h=A.hubDoor;
   box(concrete,x,-1,z+25,84,2,41);box(asphalt,x,-.06,z+25,84,.12,41);
   box(concrete,h.x,3.3,h.z+8,26,6.6,15);box(steel,h.x,6.65,h.z+8,27,.46,16);
   for(let i=-11;i<=11;i+=2)box(steel,h.x+i,3.4,h.z+.44,.16,6.4,.24);
   for(const dx of [-8,9]){
    shaped('freight-intake-barrel',steel,h.x+dx,6.98,h.z+7,[1,1,1],[[-4,.1,.1],[-3.6,1.15,.92],[3.6,1.15,.92],[4,.1,.1]]);
    for(let f=0;f<8;f++)box(dark,h.x+dx,4.3+f*.15,h.z+.35,3.8,.08,.46);
   }
   box(glass,h.x,2,h.z+.28,4,4,.28);portal(h.x,h.z-2,6,'FREIGHT RECEIVING',false);
   for(const dx of [-36,36])lamp(x+dx,z+40,Math.PI);
  }
  function hall(){
   for(const side of [-1,1])for(const y of [3.85,4.35])shaped('receiving-utility-main',steel,side*11.78,y,0,[1,1,1],[[-9,.16,.16],[9,.16,.16]]);
   for(let x=-10;x<=10;x+=2.5)box(dark,x,3.0,8.91,.14,5.25,.20);
   box(asphalt,0,-.15,0,25,.3,19);box(concrete,0,2.8,9.4,25,5.6,.8);
   for(const x of [-12.4,12.4])box(concrete,x,2.8,0,.8,5.6,19);
   box(steel,0,5.7,0,25,.5,19);box(steel,0,2.75,-9.4,25,5.5,.8);
   box(glass,0,2,-8.94,3.8,4,.12);sign('FREIGHT APRON',0,4.4,-8.8,4,.63,Math.PI);
   for(const z of [-6,-2,2,6]){box(dark,0,5.28,z,24,.48,.4);box(amber,0,5.0,z,8,.08,.15);}
   box(steel,-5,.65,3,5,1.3,2);box(glass,-5,1.65,3.3,1.4,.64,.13);
   for(const z of [3,5])for(const y of [.65,1.95])box(copper,6,y,z,3,1.2,1.8);
   sign('INBOUND MANIFESTS',-5,3.4,8.9,7,.9);box(glass,-5,2.5,8.93,8,2,.09);
  }
  // how far the road is drawn past a checkpoint into the next stretch (the owner, 7 Dec 2026: "add the road ahead of the security vestibule"; it was 32 m, then black).
  // Drawing only: where a vehicle may drive (quay-freight-road.js bounds) and the crossing at the gate are unchanged.
  const VIEW=240;
  const roadPaths=[],adRoads=[];   // adRoads: the roads that get billboards (quay-highway-life.js adSpots)   // every stretch of road drawn here, for the traffic (quay-highway-life.js)
  function buildInterchange(){
   const {ramps,radius,rampStart,rampJoin,islandHalf}=A.interchange;
   const {x,z}=A.end;
   // The straight road's central parapet closes the former square turn.
   box(concrete,x,.48,z+9.86,islandHalf*2,.96,.45);
   box(steel,x,1,z+9.86,islandHalf*2,.16,.32);
   box(line,x,.032,z+8.5,islandHalf*2,.024,.18);
   for(const {at,points,sign:side} of ramps){
    // Trim the outside of the pavement against the through road and its
    // mirror. The three decks meet at grade without overlapping asphalt.
    const pavement=points.map(p=>({...p,clipLeft:Math.max(-10,
     radius-(radius-10)/p.nz,radius-radius/Math.abs(p.nx))}));
    const oriented=pts=>side>0?pts:[...pts].reverse();
    strip(oriented(pavement),-10,10,0,roadSeal);
    for(const n of [-1,1]){
     const edge=n>0?points:points.filter(p=>p.angle>=rampStart&&p.angle<=rampJoin);
     strip(oriented(edge),n*8.5-.35,n*8.5+.35,.015,halo);
     strip(oriented(edge),n*8.5-.09,n*8.5+.09,.032,line);
     for(let i=1;i<edge.length;i++){
      const a=at(edge[i-1].angle,n*9.86),b=at(edge[i].angle,n*9.86);
      const cx=(a.x+b.x)/2,cz=(a.z+b.z)/2,yaw=Math.atan2(b.x-a.x,b.z-a.z),length=Math.hypot(b.x-a.x,b.z-a.z)+.07;
      box(concrete,cx,.48,cz,.45,.96,length,yaw);
      box(steel,cx,1,cz,.32,.16,length,yaw);
      if(i%2===1)box(amber,cx,1.13,cz,.32,.11,.48,yaw);
     }
    }
    for(let i=1;i<points.length;i++){
     const a=points[i-1],b=points[i],yaw=Math.atan2(b.x-a.x,b.z-a.z);
     box(steel,(a.x+b.x)/2,-1.15,(a.z+b.z)/2,20,2.15,Math.hypot(b.x-a.x,b.z-a.z)*1.11,yaw);
    }
    for(let i=1;i<16;i++){
     const a=i*Math.PI/32,p=at(a),yaw=-side*(Math.PI/2-a);
     if(p.z>z+12&&Math.abs(p.x-x)>3)box(line,p.x,.034,p.z,.22,.038,4.8,yaw);
     if(i%4===0){
      const post=at(a,9.8);
      lamp(post.x,post.z,Math.atan2(-p.nx,-p.nz));
      box(concrete,p.x,-4,p.z,16,3.7,3.2,yaw);
      box(concrete,p.x,-24,p.z,4,39,4,yaw);
     }
    }
    const approach=side>0?A.road(A.LENGTH-radius-32,9.8):A.branches[0].at(radius+32,9.8);
    box(steel,approach.x,2.9,approach.z,.24,5.8,.24);
    if(side>0)sign('GREENHOUSE  →',approach.x,6.6,approach.z,10,1.65,-Math.PI/2,true);
    else sign('←  GREENHOUSE',approach.x,6.6,approach.z,10,1.65,Math.PI/2,true);
   }
   const split=A.north.at(radius+32);
   for(const side of [-1,1])box(steel,split.x+side*9.8,3,split.z,.24,6,.24);
   box(steel,split.x,6,split.z,19.8,.32,.32);
   sign('← LOW QUAY     HIGH QUAY →',split.x,6.9,split.z,18,1.8,Math.PI,true);
  }
  function buildRoad(pts,branch){
   if(id===A.WEST&&branch?.key==='straight')roadPaths[0].push(...pts.slice(1));
   else if(pts.length&&branch!==A.returning)roadPaths.push(pts.slice());
   if(pts.length)adRoads.push({pts,outer:branch===A.highlands});
   const first=pts[0].s,last=pts.at(-1).s,at=branch?.at||A.road,outer=branch===A.highlands,returnRoad=branch===A.returning;
   const fork=id===A.WEST&&(!branch||branch.key==='straight');
   const opening=s=>fork&&(branch?s:A.LENGTH-s)<A.interchange.radius;
   // The old industrial shoreline runs below the viaduct. Gantry cranes and
   // tank farms give the unlit water a visible scale from the driver's seat.
   for(let s=first+96;s<last;s+=144){
    if(opening(s)||returnRoad||outer||(farming&&s>A.farms.arrival-768)||(branch&&s<200))continue;
    const p=at(s),side=(s-first)%288===96?1:-1,shore=p.z+(branch?.dz?0:side*(105+rand()*48)),top=-10+rand()*18;
    if(branch?.dz)p.x+=side*(105+rand()*48);
    box(dark,p.x,-28,shore,110,26,45);box(steel,p.x,-14,shore,48,5,18);
    for(const offset of [-14,14]){box(steel,p.x+offset,(top-14)/2,shore,2.1,top+14,3);
     box(amber,p.x+offset,top+1.7,shore,.4,.35,.48);}
    box(dark,p.x,top,shore,43,2.9,4);
    for(let j=0;j<6;j++)box(steel,p.x-18+j*6,top+1.6,shore,3.8,.38,2.3);
    box(steel,p.x+16,top-4,shore,.17,8,.18);box(copper,p.x+16,top-8,shore,3.4,.9,2.2);
   }

   for(let i=0;i<pts.length-1;i+=16){
    const span=pts.slice(i,i+17),dashEnds=[];
    for(let j=0;j<span.length-1;j+=2){const a=span[j],b=span[j+1];for(const t of [.1875,.8125])dashEnds.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,nx:a.nx,nz:a.nz,s:a.s+8*t});}
    if(dashEnds.length)strip(dashEnds,-.35,.35,.016,halo,true);
    strip(span,-10,10,returnRoad ? .006 : 0,roadSeal);
    for(const n of [-1,1]){
     const edge=n===1?span.filter(p=>!opening(p.s)):span;
     if(edge.length>1){strip(edge,n*8.5-.35,n*8.5+.35,.015,halo);strip(edge,n*8.5-.09,n*8.5+.09,.032,line);}
    }
   }
   pts.forEach((p,i)=>{
    for(const dir of [-1,1]){
     let marker;
     if(outer||returnRoad)marker=branch.marker(p.s,dir===1);
     else if(farming&&p.s>branch.check&&p.s<A.farms.arrival&&(p.s-branch.check)%200===0){marker={label:'NEXT LOCATION',metres:dir===1?A.farms.arrival-p.s:p.s-branch.check};}
     else if(branch){if(p.s>0&&p.s<branch.check&&(p.s%200===0||p.s===branch.check-80))marker={label:'NEXT LOCATION',metres:dir===1?branch.check-p.s:p.s};}
     else if(A.markerStations.has(p.s))marker=A.nextMarker(p.s,dir===1);
     if(!marker||opening(p.s))continue;
     const place=at(p.s,dir*11.4),yaw=Math.atan2(-p.nz*dir,p.nx*dir);
     box(steel,place.x,1.45,place.z,.15,2.9,.2,yaw);
     sign(marker.label+'   '+marker.metres+' m',place.x,3.4,place.z,5.4,1.02,yaw);
    }
    if(i===pts.length-1)return;const q=pts[i+1],cx=(p.x+q.x)/2,cz=(p.z+q.z)/2,angle=Math.atan2(q.x-p.x,q.z-p.z);
    const grade=-Math.atan2(ground(q.x,q.z)-ground(p.x,p.z),8);
    box(steel,cx,-1.15,cz,20,2.15,8.2,angle,0,grade);
    if(i%2===0)box(line,cx,.034,cz,.22,.038,5,angle,0,grade);
    for(const n of [-1,1]){
     if(returnRoad&&(p.s<20||p.s>A.returning.length-20))continue;
     if(outer&&n===1&&p.s>=3792&&p.s<4272)continue;
     if(outer&&id===A.highlands.warehouse&&p.s>=A.highlands.inspection+40)continue;
     if(farming&&p.s>=A.farms.arrival&&p.s<A.farms.arrival+272)continue;
     if(lot&&n===1&&Math.abs(p.s-760)<44)continue;
     if(n===1&&opening((p.s+q.s)/2))continue;
     if(branch&&id===branch.sector&&p.s>=branch.length-64)continue;
     const ex=cx+n*(p.nx+q.nx)*4.93,ez=cz+n*(p.nz+q.nz)*4.93;
     box(concrete,ex,.48,ez,.45,.96,8.19,angle,0,grade);box(steel,ex,1,ez,.32,.16,8.19,angle,0,grade);
    }
    if(p.s%48===0&&!opening(p.s)&&!(branch&&p.s<24)){const n=p.s%96===0?1:-1;lamp(p.x+n*p.nx*9.8,p.z+n*p.nz*9.8,Math.atan2(-n*p.nx,-n*p.nz));}
    if(p.s%64===0){box(concrete,p.x,-4,p.z,16,3.7,3.2,angle);for(const n of [-1,1])box(concrete,p.x+n*p.nx*5,-24,p.z+n*p.nz*5,2.7,39,3.6,angle);}
   });
  }
  const railArt={trainGroup,stationBoard,shaped,box,sign,steel,concrete,amber,glass,dark,line,practical};
  if(rail||car){
   const glazing=material('rail-laminated-glass','#5d858b',.16,.12);glazing.alpha=.42;glazing.backFaceCulling=false;
   const fabric=material('woven-seat-fabric','#45646a',.97);fabric.albedoTexture=grain;
   Object.assign(railArt,{glazing,fabric});
  }
  if(rail)railArt.underpassFinish=root.VoidRailUnderpass.finishes(B,scene,materials,textures,amber);
  const hq=root.VoidHighQuay,custom=id===hq.city||id===hq.security;
  const homeDoors=id===hq.city?root.VoidApartments?.streetDoorsBuild?.({scene,parent:world,quarter:'high-quay'}):null;
  if(homeDoors)hq.apartmentDoors=homeDoors;
  let lastHomeTick=performance.now();
  if(id===hq.security)stationBoard(-1,4,'LOW QUAY LINE / SOLAR PANEL AREA',0,3.1,-12.4,Math.PI);
  const scan=([hq.city,hq.security,hq.station,A.highlands.warehouse,A.highlands.sea].includes(id))?hq.art(id,A.highlands,{B,scene,world,box,sign,portal,shaped,lamp,practical,material,steel,concrete,glass,dark,asphalt,amber,materials}):null;
  let carSigns=null;if(car)carSigns=root.VoidCoastalRail.carriage(A.railDestination,railArt);else if(rail)root.VoidCoastalRail.platform(id,railArt);else if(id===A.HUB)hall();else if(!custom){
   const site=A.railway.sites.find(s=>s.sector===id);if(site)root.VoidCoastalRail.entrance(site,railArt);
   // One water plane covers both arms of the fork without overlapping surfaces.
   const high=A.highlands,range=high.ranges[id];
   const link=A.returning,linkSpan=link.spans[id],openReturn=id===link.west||id===link.east;
   const basinCenter=openReturn?link.at((linkSpan[0].s+linkSpan.at(-1).s)/2):farming?A.north.at(A.north.check+1100):range?high.at((range[0]+range[1])/2):lot?A.road(600):A.end;basin('causeway-tidal-water',basinCenter.x,-42.7,basinCenter.z+180,openReturn?linkSpan.at(-1).s-linkSpan[0].s+1600:range?range[1]-range[0]+1200:3100,farming?3900:2400);
   if(linkSpan){
    buildRoad(linkSpan,link);
    for(const gate of link.gates.filter(g=>g.from===id||g.to===id)){
     const p=link.at(gate.s),crossesX=Math.abs(p.nz)>.7;
     portal(p.x,p.z,19,gate.key==='return-span-inspection'?'EASTBOUND FREIGHT INSPECTION':gate.key==='high-return-customs'?'HIGH QUAY DEPARTURES':'LOW QUAY FREIGHT ARRIVALS',crossesX);

    }
    for(const [i,post] of link.guardPosts(id).entries())root.VoidCorporateActors.buildRobot({B,scene,parent:world,own:materials,id:'return-customs-'+i,x:post.x,z:post.z,yaw:post.yaw});
    if(id===high.warehouse||lot){
     const yard=lot?link.finish:link.origin;
     sign(lot?'WEST FREIGHT YARD':'LOW QUAY / RETURN CAUSEWAY',yard.x-9.9,4.1,yard.z-2,8.5,.93,lot?0:Math.PI);
     box(steel,yard.x-9.9,1.95,yard.z-2,.18,3.9,.2);
     if(lot){sign('LOW QUAY  /  WAREHOUSES  →',yard.x+9,3.25,yard.z-8,7,.75,0);box(steel,yard.x+9,1.55,yard.z-8,.15,3.1,.18);}
     else{
      const door=hq.warehouseDoor(high);
      sign('←  LOW QUAY  /  TRUCK PICKUP',door.x+4.5,2.55,door.z-6.5,4.8,.58,Math.PI);
      box(steel,door.x+4.5,1.2,door.z-6.5,.14,2.4,.18);
      for(const x of [-2.4,2.4])box(concrete,yard.x+x,.023,yard.z+22,.12,.04,17);
     }
    }
   }
   if(lot)apron();
   if(farming)root.VoidNorthFarms.build(A.farms,{groundCover,shaped,B,scene,world,box,material,steel,dark,concrete,amber,glass,lamp,sign,grain,holes:A.railway.sites.filter(s=>s.sector===id).map(s=>root.VoidCoastalRail.stairs.hole(s))});
   if(lot||id===A.WEST){
    buildRoad(A.stations.filter(p=>p.s>=(lot?0:A.CHECK-VIEW)&&p.s<=(lot?A.CHECK+VIEW:A.LENGTH)));
    portal(A.gate.x,A.gate.z,19,'VEHICLE INSPECTION',true);
   }
   if(id===A.WEST)buildInterchange();
   if(range){
    buildRoad(high.stations.filter(p=>p.s>=range[0]-VIEW&&p.s<=range[1]+VIEW),high);
    const gates=[0,...high.gates.map(g=>g.s)].filter(s=>s>=range[0]&&s<=range[1]);
    for(const s of gates){const p=high.at(s);portal(p.x,p.z,19,s===high.inspection?'HIGH QUAY CUSTOMS':'VEHICLE INSPECTION',true);}
    if(id===high.island)fishing=root.VoidQuaySolarField.build(high,{practical,groundCover,basin,shaped,B,scene,world,material,box,lamp,sign,rand,steel,dark,concrete,asphalt,amber,glass,grain});

   }
   for(const b of A.branches){
    if(range||id!==A.WEST&&id!==b.sector)continue;
    const beyond=id===b.sector,start=beyond?b.check-VIEW:(b.dz?A.interchange.radius:0),finish=beyond?b.length:b.check+VIEW;
    buildRoad(b.stations.filter(p=>p.s>=start&&p.s<=finish),b);
    const gate=b.at(b.check);portal(gate.x,gate.z,19,'VEHICLE INSPECTION',!b.dz);
    if(beyond){
     const bay=b.at(b.length-32);box(concrete,bay.x,-1.18,bay.z,46,2.24,64,b.yaw);
     for(const side of [-1,1]){
      const a=b.at(b.length-32,side*22.9);box(concrete,a.x,.52,a.z,.45,1.04,64,b.yaw);
      const wall=b.at(b.length-64,side*16.5);box(concrete,wall.x,.52,wall.z,13,1.04,.42,b.yaw);
     }
     const stop=b.at(b.length);box(concrete,stop.x,.52,stop.z,46,1.04,.45,b.yaw);
    }
   }
  }
  const dock=A.docks[id];
  if(dock){
   const {bay,worker}=dock,story=root.VoidQuayStoryFreight,groundY=dock.site==='farm'?A.farms.landY:0;
   // Receiving aprons use the same small light pool as the road. Keep posts
   // outside the 10 m truck lane and the 5 m overhead clearance.
   if(dock.site==='farm'||dock.site==='high'){
    for(const [side,dz] of [[1,-10],[-1,-6],[1,3]]){
     const x=bay.x+side*5.65,z=bay.z+dz;
     box(concrete,x,.26,z,.52,.52,.52);
     box(steel,x,3.29,z,.21,5.9,.21);
     box(dark,x,1.03,z,.31,1.2,.31);
     box(copper,x,1.49,z,.325,.15,.325);
     box(steel,x-side*.88,6.13,z,1.94,.16,.18);
     box(steel,x-side*.53,5.73,z,1.34,.12,.14,0,-side*.58);
     box(dark,x-side*1.68,5.94,z,.58,.3,1.58);
     box(line,x-side*1.68,5.77,z,.48,.048,1.36);
     practical(x-side*1.68,ground(x,z)+5.64,z,'#ade0ff',low?67:175);
    }
   }
   for(const p of story.receivers(dock.site,bay,dock.receiver)){
    // A task light over the receiving desk shares the road's existing light pool.
    const lx=p.x+1.8,lz=p.z-1.5;
    box(steel,lx,1.85,lz,.10,3.7,.10);box(dark,lx,3.7,lz,.54,.18,.45);box(amber,lx,3.59,lz,.46,.04,.36);
    practical(lx,ground(lx,lz)+3.53,lz,'#ffcea2',low?32:49);
    story.actor(scene,world,p.id,'assets/models/crowd/'+p.model+'.vrpak',p.x,groundY,p.z,Math.PI/2,/idle$/i).catch(e=>console.warn('[freight] receiver',e.message));
    if(dock.site==='farm'){
     sign('NATURAL ORDER / GREENHOUSE',bay.x+6,2.4,bay.z+1,4,.52);
     for(const [i,h] of A.farms.halls.slice(0,2).entries()){const a=A.north.at(h.s-10,h.side);
      story.actor(scene,world,'greenhouse-crew-'+i,'assets/models/crowd/vesper-mechanic.glb',a.x,groundY,a.z,i*Math.PI,/work$/i).catch(e=>console.warn('[greenhouse] crew',e.message));}
    }else sign('COMMUNION / RECEIVING',p.x,2.5,p.z+.8,3,.5);
   }
   for(const side of [-1,1]){
    box(amber,bay.x+side*5,.03,bay.z,.10,.04,16);
    box(line,bay.x,.03,bay.z+side*8,10,.04,.09);
   }
   box(steel,bay.x+6,.62,bay.z+1,.82,1.24,.65);
   sign(dock.site==='farm'?'PRODUCE / COLD CHAIN':'FREIGHT / RECEIVING',bay.x+6,1.55,bay.z+1,2.7,.57);
   if(worker){
    sign('VANTA ROSE / DISPATCH',worker.x,2.4,worker.z+1.3,3.1,.55);
    const asset=root.VoidAssets.loadContainer({src:'assets/models/crowd/npc-vanta-rose.vrpak'},scene,undefined,'warehouse-dispatcher');
    world.onDisposeObservable.addOnce(()=>asset.then(c=>c.dispose()).catch(()=>{}));
    asset.then(container=>{
     if(world.isDisposed())return;
     const anchor=new B.TransformNode('vanta-warehouse-dispatch',scene);
     anchor.parent=world;anchor.position.set(worker.x,0,worker.z);
     const actor=container.instantiateModelsToScene(n=>'dispatch-'+n,false);
     for(const node of actor.rootNodes)node.parent=anchor;
     root.VoidAssets.ownInstance(actor,anchor);
     actor.animationGroups.find(g=>g.name.endsWith('idle'))?.start(true);
    }).catch(e=>console.warn('[freight] Vanta Rose',e.message));
   }
  }
  for(const [key,{m,parent,matrices}] of batches){
   const mesh=B.MeshBuilder.CreateBox(key,{size:1},scene);mesh.parent=parent;mesh.material=m;mesh.isPickable=false;
   mesh.thinInstanceSetBuffer('matrix',new Float32Array(matrices),16,true);
  }
  function trailer(made,record){
   if(world.isDisposed())return;
   const carrier=made.root,group=new B.TransformNode('container-chassis',scene);group.parent=carrier;
   const shell=record.key==='carrier-1'?copper:record.key==='carrier-2'?steel:dark;
   function part(name,m,x,y,z,w,h,d){
    const p=B.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);p.position.set(x,y,z);p.material=m;p.parent=group;p.isPickable=false;return p;
   }
   part('fifth-wheel-frame',dark,0,.96,-8.9,2.38,.45,12.1);part('sealed-container',shell,0,2.58,-9.2,2.5,2.72,11.6);
   for(const n of [-1,1]){
    for(let i=0;i<23;i++)part('corrugation',shell,n*1.26,2.58,-14.7+i*.50,.075,2.53,.085);
    for(const y of [1.24,3.92])part('container-rail',steel,n*1.25,y,-9.2,.09,.14,11.7);
    for(const z of [-13.3,-12.1]){const wheel=B.MeshBuilder.CreateCylinder('trailer-wheel',{diameter:1.07,height:.32,tessellation:14},scene);wheel.rotation.z=Math.PI/2;wheel.position.set(n*1.08,.53,z);wheel.material=dark;wheel.parent=group;}
    part('door-lock',steel,n*.51,2.58,-15.04,.06,2.44,.08);part('rear-marker',amber,n*1.03,1.03,-15,.22,.08,.1);
   }
   const combined=B.Mesh.MergeMeshes(group.getChildMeshes(),true,true,undefined,false,true);if(combined)combined.parent=group;
   // The vehicle fleet can outlive the road scene until its next update. Retire its scene-specific decoration now.
   const trailerMaterial=combined?.material;
   world.onDisposeObservable.addOnce(()=>{if(!group.isDisposed())group.dispose();if(trailerMaterial instanceof B.MultiMaterial)trailerMaterial.dispose();});
  }
  const pools=Array.from({length:rail?4:inspection?3:car?2:indoor?1:3},(_,i)=>{const l=new B.PointLight("freight-practical-"+i,B.Vector3.Zero(),scene);l.diffuse=B.Color3.FromHexString("#ff8b39");l.renderPriority=4;l.range=hqTown?30:23;l.intensity=indoor?40:hqTown?150:110;return l;});
  if(indoor){pools[0].position.set(0,car?2.95:4.1,0);pools[0].diffuse=B.Color3.FromHexString(car?'#a5c9cc':'#d6b699');pools[0].intensity=car?55:70;}
  // the carriage is 25 m long: two lamps, one over each half
  if(car)pools.forEach((l,i)=>{l.position.set(0,2.95,(i?1:-1)*6.2);l.diffuse=B.Color3.FromHexString('#a5c9cc');l.intensity=48;l.range=15;});
  const tunnelLamps=[];
  if(car)for(const side of [-1,1])for(let i=0;i<4;i++){const light=B.MeshBuilder.CreateBox('passing-tunnel-lamp',{width:.08,height:.22,depth:1.3},scene);light.material=amber;light.parent=world;light.position.set(side*2.9,1.9,0);tunnelLamps.push(light);}
  let lastX=Infinity,lastZ=Infinity;
  // trucks both ways on the causeway and far ships in the sky once the stars show (quay-highway-life.js, the owner 7 Dec 2026). Outdoors on the road only.
  /* Low Quay's ads along the highway (the owner, 7 Dec 2026: "Add the Low Quay ads along the highway without their sound. Stagger them"): silent screens
     (ad-screens.js quarter 'highway') on steel masts braced to the viaduct edge, staggered side to side (quay-highway-life.js adSpots). None near a gate,
     a rail entrance or the Solar Panel Area's lots and paths, and none on the stretch past the solar truck parking and rail entrance (3500-4600 m:
     the owner, 7 Dec 2026, "Remove 6,7, near the solar area"). */
  let billboards=null;
  if(!indoor&&adRoads.length&&root.VoidAdScreens?.quay&&root.VoidQuayHighwayLife?.adSpots){
   const H=root.VoidQuayHighwayLife,sites=A.railway.sites.filter(s=>s.sector===id).map(s=>({x:s.p.x+s.side*s.p.nx,z:s.p.z+s.side*s.p.nz}));
   const spots=[];for(const road of adRoads)spots.push(...H.adSpots(road.pts,{groundHeight:ground,clear:(x,z,s)=>(id!==A.WEST||Math.hypot(x-A.end.x,z-A.end.z)>A.interchange.radius+35)&&!portals.some(p=>Math.hypot(p.x-x,p.z-z)<70)&&!sites.some(p=>Math.hypot(p.x-x,p.z-z)<90)&&
    !(road.outer&&s>3500&&s<4600)&&!(farming&&s>=A.farms.arrival-40&&s<A.farms.arrival+320)}));
   if(spots.length)try{
    // Screens take world heights. The mast and braces go through box(), which already adds the grade.
    billboards=root.VoidAdScreens.quay({B,scene,parent:world,quality:root.VoidGraphics?.quality||'medium',quarter:'highway',places:spots.map(p=>({kind:'wall',at:[p.x,p.y,p.z],ry:p.ry,w:p.w}))});
    for(const p of spots){const [fx,fz]=p.face,mx=p.x-fx*.55,mz=p.z-fz*.55,screenY=p.y-ground(mx,mz),top=screenY+p.h*.3,base=-4.2;
     box(steel,mx,(top+base)/2,mz,.42,top-base,.42);                                                            // the mast, behind the screen
     const vx=mx-p.edge.x,vz=mz-p.edge.z,len=Math.hypot(vx,vz);
     for(const y of [-1.25,-2.9])box(steel,(mx+p.edge.x)/2,y,(mz+p.edge.z)/2,.28,.32,len,Math.atan2(vx,vz));   // two braces back to the deck edge
     box(dark,mx,screenY-p.h/2-.25,mz,1.1,.3,.9,p.ry);}                                                          // a service box under the screen
   }catch(e){console.warn('[freight] highway billboards',e);}
  }
  root.VoidQuayFreightArt.billboards=billboards;   // the scene's billboards (tests, Dev Tools)
  let lastAds=performance.now();
  let highway=null;if(!indoor&&roadPaths.length)try{highway=root.VoidQuayHighwayLife?.build({B,scene,parent:world,paths:roadPaths,groundHeight:farming?ground:undefined,quality:root.VoidGraphics?.quality||'medium',
   // the Solar Panel Area's truck lot: rigs sometimes stop there for a few minutes (quay-west-highlands.js truckBays)
   stops:id===A.highlands.island?A.highlands.truckBays(root.VoidQuayHighwayLife.TRAFFIC.lane).map(b=>({id:b.id,park:b.park,points:b.path.map(p=>A.highlands.at(p.s,p.side))})):null})||null;}catch(e){console.warn('[freight] highway life',e);}
  const stairSite=car||rail||indoor?null:A.railway.sites.find(s=>s.sector===id)||null;   // walking onto its stairs goes down to the platforms
  if(transit){
   const sources=rail?[[-20.8,8.98,144],[-13.2,6.64,130],[-4,3.91,76],[6,3.91,108]]:
    inspection?[[-10,3.91,88],[0,3.91,92],[10,3.91,88]]:[[-6.2,2.94,33],[6.2,2.94,33]];
   pools.forEach((lamp,i)=>{
    const [z,y,power]=sources[i];
    lamp.position.set(0,y,z);
    lamp.range=rail?15:11;
    lamp.intensity=power*(low?.42:1);
    lamp.diffuse=B.Color3.FromHexString(inspection?'#ffc597':i%2?'#8cd7eb':'#f7d1aa');
    lamp.specular=low?B.Color3.Black():B.Color3.FromHexString('#424242');
   });
  }
  const underpassLights=rail?root.VoidRailUnderpass.lighting(B,scene,world,[root.VoidRailUnderpass.remote],{transitionsOnly:true}):null;
  function tick(p){
   if(!Number.isFinite(p?.x)||!Number.isFinite(p?.z))p=typeof walker!=='undefined'?walker:null;
   for(const m of waters){m.setFloat('time',performance.now()*.001);m.setVector3('eye',scene.activeCamera.globalPosition);}
   if(homeDoors){const now=performance.now();homeDoors.tick(Math.min(.1,(now-lastHomeTick)/1000));lastHomeTick=now;}
   for(const board of boards){
    const train=root.VoidCoastalRail.service(board.stop,board.dir);board.draw(train.docked,train.seconds);
    const group=trainGroups.get(board.dir);if(group)group.position.z=train.offset;
   }
   scan?.();
   underpassLights?.tick(typeof walker!=='undefined'?walker:null);
   highway?.tick(p,sky?sky.m.alpha:0);
   if(billboards){const now=performance.now();billboards.tick(Math.min(.1,(now-lastAds)/1000));lastAds=now;}
   if(stairSite&&p&&typeof mode!=='undefined'&&mode==='walking')A.walkIntoRail?.(stairSite,p);
   if(car){const phase=performance.now()*.023;for(let i=0;i<tunnelLamps.length;i++)tunnelLamps[i].position.z=16-((phase+i*8)%32);return;}
   if(sky&&p){sky.sky.scaling.setAll((scene.activeCamera?.maxZ||2000)*.85);if(id===A.returning.west||id===A.returning.east)sky.m.alpha=A.returning.sky(A.returning.project(id,p.x,p.z)?.s??0);
    else if(id===A.highlands.sea)sky.m.alpha=A.highlands.approachSky(A.highlands.relative(p.x,p.z).s);
    else sky.m.alpha=A.starVisibility(A.metresAt(p.x,p.z));}
   if(indoor||!p||Math.hypot(p.x-lastX,p.z-lastZ)<5)return;lastX=p.x;lastZ=p.z;const distance=b=>(b.x-p.x)**2+(b.z-p.z)**2;const nearest=bulbs.slice().sort((a,b)=>distance(a)-distance(b));pools.forEach((l,i)=>{const b=nearest[i];if(b){l.position.set(b.x,b.y,b.z);l.diffuse=B.Color3.FromHexString(b.tint);l.intensity=b.power??(hqTown?150:110);}});}
  return {trailer,tick,fishing,highway,billboards,railNext:carSigns?.next,dispose(){scene.imageProcessingConfiguration.exposure=prev.exposure;highway?.dispose();billboards?.dispose();if(homeDoors){homeDoors.dispose();if(hq.apartmentDoors===homeDoors)hq.apartmentDoors=null;}underpassLights?.dispose();sky?.sky.dispose();for(const [l,intensity] of borrowed)l.intensity=intensity;for(const light of pools)light.dispose();world.dispose();fill.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();scene.clearColor=prev.clear;scene.fogMode=prev.fog;scene.fogColor=prev.color;scene.fogDensity=prev.density;}};
 }
 root.VoidQuayFreightArt={build};
})(globalThis);
