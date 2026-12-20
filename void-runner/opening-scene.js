/* Bounded Babylon workshop scene. Asset hooks replace models, not gameplay anchors. */
(function(root){
 const base=typeof document==='undefined'?null:new URL('.',document.currentScript.src);
 function build({scene,parent,quality,shadowLight,characterModel,shipModel,state,camera}){
  const B=BABYLON,low=quality==='low',owned=[],textures=[],staticMeshes=[],dynamic=[],canNodes=[],v=(x,y,z)=>new B.Vector3(x,y,z);
  let seed=719;const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  const mats={};
  function texture(name,kind,color){const t=VoidVesperVisuals.surfaceTexture(B,scene,name,kind,color,quality);textures.push(t);return t;}
  function mat(name,color,rough=.8,metal=.1,glow){if(mats[name])return mats[name];const m=new B.PBRMaterial('ward-'+name,scene);owned.push(m);m.albedoColor=B.Color3.FromHexString(color);m.roughness=rough;m.metallic=metal;m.environmentIntensity=.6;if(glow)m.emissiveColor=B.Color3.FromHexString(glow);mats[name]=m;return m;}
  const sand=mat('sand','#ad8662',.97,0),paint=mat('paint','#887b68',.81,.32),steel=mat('steel','#464b4a',.52,.55),rust=mat('faded-orange','#b4773a',.75,.26),dark=mat('rubber','#222b2e',.9),floorMat=mat('concrete','#9d9483',.85,.09),blue=mat('monitor','#163443',.5,.2,'#3289a8'),warm=mat('warm','#efd59b',.5,.1,'#ffc373'),cloth=mat('cloth','#656b56');
  paint.albedoTexture=texture('paint','metal','#8e8b80');paint.albedoColor.set(1,1,1);
  steel.albedoTexture=texture('steel','metal','#555d5d');steel.albedoColor.set(1,1,1);
  rust.albedoTexture=texture('faded-orange','metal','#a97848');rust.albedoColor.set(1,1,1);
  floorMat.albedoTexture=texture('floor','floor','#999182');floorMat.albedoTexture.uScale=floorMat.albedoTexture.vScale=2;floorMat.albedoColor.set(1,1,1);
  sand.albedoTexture=texture('soil','soil','#b59570');sand.albedoColor.set(1,1,1);sand.albedoTexture.uScale=sand.albedoTexture.vScale=80;
  function add(mesh,m,p,owner=parent,merge=true){mesh.material=m;mesh.position.set(...p);mesh.parent=owner;mesh.receiveShadows=true;mesh.isPickable=false;if(merge)staticMeshes.push(mesh);return mesh;}
  function box(name,size,p,m=paint,owner=parent,merge=true){return add(B.MeshBuilder.CreateBox(name,{width:size[0],height:size[1],depth:size[2]},scene),m,p,owner,merge);}
  // Chamfered hero boxes: six faces, twelve bevels, eight corner triangles.
  function bevel(name,size,p,m=paint,owner=parent,b=.06,merge=true){const h=size.map(x=>x/2),q=h.map(x=>Math.max(.001,x-Math.min(b,Math.min(...h)*.5))),faces=[];
   for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){const other=[0,1,2].filter(x=>x!==axis);faces.push([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,c])=>{const point=[0,0,0];point[axis]=h[axis]*sign;point[other[0]]=q[other[0]]*a;point[other[1]]=q[other[1]]*c;return point;}));}
   for(let a=0;a<3;a++)for(let c=a+1;c<3;c++)for(const sa of [-1,1])for(const sc of [-1,1]){const free=3-a-c;faces.push([[true,-1],[false,-1],[false,1],[true,1]].map(([outer,side])=>{const p=[0,0,0];p[a]=(outer?h[a]:q[a])*sa;p[c]=(outer?q[c]:h[c])*sc;p[free]=q[free]*side;return p;}));}
   for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])faces.push([0,1,2].map(axis=>[0,1,2].map(i=>(i===axis?h[i]:q[i])*[x,y,z][i])));
   const positions=[],indices=[],normals=[],uvs=[];for(const face of faces){const ab=v(...face[1]).subtract(v(...face[0])),ac=v(...face[2]).subtract(v(...face[0]));if(B.Vector3.Dot(B.Vector3.Cross(ab,ac),v(...face[0]))<0)face.reverse();const start=positions.length/3;for(let i=0;i<face.length;i++){positions.push(...face[i]);uvs.push(i===1||i===2?1:0,i>=2?1:0);}for(let i=1;i<face.length-1;i++)indices.push(start,start+i+1,start+i);}B.VertexData.ComputeNormals(positions,indices,normals);const mesh=new B.Mesh(name,scene),data=new B.VertexData();Object.assign(data,{positions,indices,normals,uvs});data.applyToMesh(mesh);return add(mesh,m,p,owner,merge);}
  function cylinder(name,radius,height,p,m=steel,owner=parent,segments=12,merge=true){return add(B.MeshBuilder.CreateCylinder(name,{height,diameter:radius*2,tessellation:segments},scene),m,p,owner,merge);}
  function tube(name,points,radius,m=dark){return add(B.MeshBuilder.CreateTube(name,{path:points.map(a=>v(...a)),radius,tessellation:6},scene),m,[0,0,0]);}
  function sign(name,text,p,w=2,h=.6,mcolor='#6dbea9',owner=parent){const t=new B.DynamicTexture(name,{width:512,height:128},scene,false);textures.push(t);const g=t.getContext();g.fillStyle='#132228';g.fillRect(0,0,512,128);g.strokeStyle=mcolor;g.lineWidth=4;g.strokeRect(8,8,496,112);g.fillStyle=mcolor;g.font='bold 25px monospace';g.textAlign='center';g.fillText(text,256,72);t.update();const m=new B.StandardMaterial(name,scene);owned.push(m);m.diffuseTexture=t;m.emissiveTexture=t;m.specularColor=B.Color3.Black();const mesh=B.MeshBuilder.CreatePlane(name,{width:w,height:h,sideOrientation:B.Mesh.DOUBLESIDE},scene);add(mesh,m,p,owner,false);return mesh;}
  function hook(id,at,fallback){const imported=VoidAssets.instance('opening:'+id,parent);if(imported){imported.position.set(...at);return imported;}return fallback();}
  // The yard's sand plane. With the streamed terrain (vesper-terrain.js) it only needs to cover the yard (r < 245 m; the chunks sink under it there): a disc of
  // radius 252 m, its UVs scaled so the sand keeps its old 20 m tiling (no far plane left to z-fight with the land). Without that module: the old 1600 m square.
  const groundSize=root.VoidVesperTerrain?504:1600,ground=add(groundSize===1600?B.MeshBuilder.CreateGround('vesper-terrain',{width:1600,height:1600,subdivisions:1},scene):B.MeshBuilder.CreateDisc('vesper-terrain',{radius:groundSize/2,tessellation:96},scene),sand,[0,-.07,0],parent,false);if(groundSize!==1600){ground.rotation.x=Math.PI/2;const uv=ground.getVerticesData(B.VertexBuffer.UVKind);for(let k=0;k<uv.length;k++)uv[k]*=groundSize/1600;ground.updateVerticesData(B.VertexBuffer.UVKind,uv);}
  const sky=new B.ShaderMaterial('ward-sky',scene,{vertexSource:'precision highp float;attribute vec3 position;uniform mat4 worldViewProjection;varying vec3 p;void main(){p=position;gl_Position=worldViewProjection*vec4(position,1.);}',fragmentSource:'precision highp float;varying vec3 p;void main(){float h=clamp(normalize(p).y,0.,1.);vec3 c=mix(vec3(.90,.76,.62),vec3(.10,.33,.74),smoothstep(0.,.32,h));gl_FragColor=vec4(c,1.);}'},{attributes:['position'],uniforms:['worldViewProjection']});owned.push(sky);sky.backFaceCulling=false;sky.disableDepthWrite=true;sky.fogEnabled=false;
  const dome=B.MeshBuilder.CreateSphere('vesper-sky',{diameter:1900,segments:16,sideOrientation:B.Mesh.BACKSIDE},scene);add(dome,sky,[0,0,0],parent,false);dome.infiniteDistance=true;
  scene.clearColor=B.Color4.FromHexString('#9aaab9ff');scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogDensity=.0006;scene.fogColor=B.Color3.FromHexString('#cfb99c');scene.ambientColor=B.Color3.Black();
  const hemi=scene.lights.find(l=>l.name==='ambient');if(hemi){hemi.intensity=.38;hemi.diffuse=B.Color3.FromHexString('#b7d3ec');hemi.groundColor=B.Color3.FromHexString('#a78461');}shadowLight.direction=v(-.55,-.8,.25);shadowLight.intensity=2.2;shadowLight.diffuse=B.Color3.FromHexString('#ffe0ad');shadowLight.position=v(45,75,-30);shadowLight.shadowMinZ=1;shadowLight.shadowMaxZ=180;shadowLight.autoUpdateExtends=false;shadowLight.orthoLeft=-65;shadowLight.orthoRight=65;shadowLight.orthoBottom=-65;shadowLight.orthoTop=65;
  const previousLook={tone:scene.imageProcessingConfiguration.toneMappingEnabled,exposure:scene.imageProcessingConfiguration.exposure,contrast:scene.imageProcessingConfiguration.contrast};scene.imageProcessingConfiguration.toneMappingEnabled=true;scene.imageProcessingConfiguration.exposure=1.18;scene.imageProcessingConfiguration.contrast=1.08;
  // The whole horizon is a continuous 3D heightfield. Flight can look down or behind the shop.
  const rock=mat('rock','#a0684a',.94,0),ridgeMat=mat('mesa','#ffffff',.96,0);ridgeMat.backFaceCulling=false;
  // The land (vesper-world.js heights): streamed chunks around the camera (vesper-terrain.js); the old single ring mesh only if that module is missing.
  const terrain=root.VoidVesperTerrain?.create({scene,parent,quality,camera})||(VoidVesperVisuals.mountainRing(B,scene,parent,ridgeMat,quality),null);
  // The road's sites (vesper-sites.js: the village, ...): their models stream in kilometres ahead and appear once compiled; their collision is layout data.
  let sites=null;try{sites=root.VoidVesperSites?.create({scene,parent,quality,terrain})||null;}catch(e){console.warn('[VOID Vesper] road sites skipped',e.message);}
  const butteField=VoidVesperVisuals.buttes(B,scene,parent,quality);owned.push(...butteField.materials);textures.push(butteField.materials[0].diffuseTexture);
  const moonMat=mat('moon','#d9dfeb',1,0,'#242937');moonMat.fogEnabled=false;moonMat.albedoTexture=texture('moon','moon','#bdc9dd');moonMat.albedoColor.set(1,1,1);const moon=add(B.MeshBuilder.CreateSphere('distant-moon',{diameter:240,segments:32},scene),moonMat,[410,270,850],parent,false);moon.receiveShadows=false;const companion=add(B.MeshBuilder.CreateSphere('vesper-companion',{diameter:38,segments:16},scene),moonMat,[285,245,760],parent,false);companion.receiveShadows=false;
  // Independent open-front workshop; no station shell, solar arrays or interior corridor.
  hook('workshop',[0,0,0],()=>{box('workshop-slab',[29,.25,28],[0,-.1,-10],floorMat);for(const x of [-13,13]){bevel('wall-panel',[.35,6,24],[x,3,-11.5]);for(let z=-21;z<1;z+=4)bevel('support-column',[.42,6.2,.5],[x*.97,3.1,z],steel);}
   box('back-panel',[26,6,.35],[0,3,-23],paint);box('garage-roof',[28,.28,25],[0,6.2,-11.5],steel);bevel('header',[27,.6,.65],[0,5.8,.5],rust);for(let z=-21;z<2;z+=4){bevel('roof-crossbeam',[26,.22,.22],[0,5.8,z],steel);for(const x of [-8,8]){const beam=bevel('diagonal-brace',[.16,.16,6],[x,5.4,z+1],steel);beam.rotation.z=x<0?.08:-.08;}}
   for(const x of [-12,12]){bevel('door-track',[.22,5.8,.25],[x,2.9,.9],dark);for(let y=1;y<5;y+=1.2)bevel('panel-repair',[.06,.8,1.4],[x>0?12.78:-12.78,y,-14],y%2?paint:steel);}
   for(const x of [-8,7])for(const z of [-6,-17]){bevel('light-fixture',[2.8,.16,.35],[x,5.9,z],dark);box('warm-strip',[2.5,.04,.2],[x,5.79,z],warm);}return parent;});
  // Shared wall and floor treatments keep the old collision shell and gameplay anchors intact.
  const inset=mat('wall-inset','#59615d',.78,.34),seam=mat('joint','#292f30',.91,.18),warning=mat('safety-ochre','#ba8950',.72,.22);
  const panelAlbedo=new B.Texture(new URL('art/vesper-weathered-panels.webp',base).href,scene,true,false),panelNormal=new B.Texture(new URL('art/vesper-weathered-normal.webp',base).href,scene,true,false);textures.push(panelAlbedo,panelNormal);
  panelAlbedo.anisotropicFilteringLevel=quality==='low'?2:8;panelNormal.anisotropicFilteringLevel=quality==='low'?2:8;
  inset.albedoTexture=panelAlbedo;inset.bumpTexture=panelNormal;inset.bumpTexture.level=.28;inset.albedoColor=B.Color3.FromHexString('#9caaa6');
  for(const side of [-1,1]){
   for(const z of [-19,-13,-7]){
    bevel('service-wall-panel',[.07,3.5,5.25],[side*12.76,2.9,z],inset,parent,.035);
    box('vertical-joint',[.10,4.5,.07],[side*12.69,2.9,z+2.65],seam);
    box('kick-plate',[.12,.75,5.25],[side*12.67,.46,z],steel);
    box('overhead-cable-tray',[.22,.16,5.25],[side*12.62,5.45,z],dark);
    if(z===-13){bevel('utility-cover',[.13,1.15,1.2],[side*12.60,2.1,z],paint,parent,.04);box('utility-screen',[.15,.32,.72],[side*12.52,2.25,z],blue);}
   }
   for(const z of [-18,-8]){
    bevel('exterior-buttress',[.35,6.0,.55],[side*13.18,3,z],steel,parent,.07);
    box('exterior-rail',[.12,.17,8.6],[side*13.25,1.05,z+2],rust);
   }
   box('portal-jamb',[.52,6.1,.55],[side*12.8,3.05,1.12],steel);
   box('portal-safety-stripe',[.035,3.8,.15],[side*12.47,2.1,1.47],warning);
  }
  for(const z of [-18,-12,-6]){
   bevel('ceiling-plate',[11,.055,5.1],[0,6.015,z],paint,parent,.035);
   box('ceiling-joint',[25,.09,.12],[0,5.95,z+2.55],seam);
  }
  for(const x of [-8,8])for(const z of [-17,-7]){
   box('floor-access',[2.0,.018,1.35],[x,.042,z],inset);
   for(const side of [-1,1])box('access-edge',[.065,.023,1.45],[x+side*1.02,.055,z],steel);
  }
  box('door-threshold',[26,.035,.55],[0,.055,1.0],steel);
  for(let x=-12;x<=12;x+=.5)box('threshold-slot',[.17,.038,.11],[x,.08,1.0],seam);
  for(const z of [7,11,15])for(const x of [4,12,20]){
   box('apron-joint',[5.2,.012,.035],[x,.064,z],seam);
  }
  for(const side of [-1,1])for(const z of [4,8,12]){
   box('apron-track',[.09,.018,2.2],[side*4.9,.063,z],seam);
  }
  const lamp=new B.PointLight('ward-worklamp',v(-7,3,-6),scene);lamp.diffuse=B.Color3.FromHexString('#ffc57c');lamp.intensity=45;lamp.range=12;lamp.parent=parent;
  if(!low){const entryLamp=new B.PointLight('ward-entrance-worklight',v(7,4,-1),scene);entryLamp.diffuse=B.Color3.FromHexString('#ffd4a0');entryLamp.intensity=22;entryLamp.range=15;entryLamp.parent=parent;}
  // Workbench, drawers, diagnostic screen and restrained tool silhouettes.
  hook('bench',[-10,0,-11],()=>{bevel('bench-top',[2.5,.18,8],[-10,1.03,-11],steel);for(const z of [-14,-8]){bevel('cabinet',[2.25,.95,2.6],[-10,.5,z],rust);for(let i=0;i<4;i++){bevel('drawer',[2.05,.16,.035],[-10,.22+i*.2,z+1.32],paint);bevel('drawer-handle',[.65,.045,.07],[-10,.22+i*.2,z+1.36],steel);}}for(let i=0;i<8;i++){const tool=bevel('bench-tool',[.12,.05,.45],[-10.8+rand()*1.4,1.16,-13+rand()*4],steel);tool.rotation.y=rand()*5;}return parent;});
  bevel('diagnostic-case',[1.8,1.2,.22],[-10,2,-13.7],rust);sign('diagnostic','KESTREL / SYSTEMS NOMINAL',[-10,2,-13.55],1.5,.85,'#69b9cc');
  for(let i=0;i<3;i++){bevel('service-case',[1.3,.7,1],[-11+i*1.7,.38,-20],i===1?steel:rust);bevel('case-lid',[1.34,.1,1.05],[-11+i*1.7,.79,-20],paint);}
  for(const z of [-18,-15]){cylinder('gas-bottle',.23,1.35,[9.6,.75,z],z===-18?rust:blue);cylinder('valve',.07,.14,[9.6,1.49,z],steel);}
  const hose=[];for(let i=0;i<48;i++){const a=i*.19;hose.push([-5+Math.cos(a)*(1.2-i*.008),.08,-14+Math.sin(a)*(1.2-i*.008)]);}tube('coiled-service-hose',hose,.045);tube('power-cable',[[-10,.09,-11],[-7,.09,-10],[-5,.09,-7],[-6,.09,-4]],.035);
  for(const x of [8.2,10.2])bevel('hoist-upright',[.18,3.2,.18],[x,1.6,-17],rust);bevel('hoist-crossbar',[2.6,.22,.3],[9.2,3.2,-17],rust);cylinder('hoist-cable',.018,1.3,[9.2,2.45,-17],steel);const hookRing=B.MeshBuilder.CreateTorus('hoist-hook',{diameter:.3,thickness:.06,tessellation:12},scene);add(hookRing,steel,[9.2,1.7,-17]);hookRing.rotation.x=Math.PI/2;
  // Useful workshop clutter stays along the sides, leaving a clear walking lane.
  for(let i=0;i<5;i++){bevel('tool-drawer',[1.3,.16,.05],[-10.3,.25+i*.14,-6.6],paint);bevel('tool-pull',[.6,.035,.09],[-10.3,.25+i*.14,-6.54],steel);}
  cylinder('shop-stool-seat',.4,.13,[-7.8,.86,-10],dark);for(const x of [-8,-7.6])for(const z of [-10.2,-9.8])cylinder('stool-leg',.035,.8,[x,.4,z],steel);
  for(let i=0;i<5;i++)bevel('floor-expansion-joint',[25,.012,.025],[0,.036,-20+i*4.5],dark);
  for(let i=0;i<55;i++)box('drain-slot',[.08,.016,.5],[-11+i*.4,.045,.6],dark);
  for(let i=0;i<10;i++){const z=-18+i*1.7;bevel('electrical-conduit',[.045,.045,1.55],[-12.7,2.4,z],steel);}
  for(let i=0;i<62;i++){const x=rand()*92-46,z=5+rand()*72;if(Math.abs(x-12)<14&&Math.abs(z-25)<15||Math.abs(x)<16&&z<10)continue;const stone=VoidVesperVisuals.boulder(B,scene,'apron-stone',.1+rand()*.45,rand()*90,'low');add(stone,rock,[x,0,z]);stone.rotation.y=rand()*6.28;}
  // Landing apron and maintained, older Kestrel. A single hook owns its replacement.
  box('landing-pad',[22,.12,24],[12,-.005,25],floorMat);for(const x of [2,22])for(let z=16;z<36;z+=3)box('pad-stripe',[.18,.025,1.8],[x,.07,z],rust);
  const ship=hook('kestrel',[12,1.8,25],()=>{const n=shipModel('starter','friendly',parent);n.position.set(12,2,25);n.scaling.set(2.4,2.4,2.8);n.rotation.y=Math.PI+.4;return n;});
  for(const x of [8.5,15.5])for(const z of [21,29]){cylinder('landing-leg',.1,1.5,[x,.78,z]);bevel('landing-foot',[.75,.12,1],[x,.1,z],dark);}
  for(let i=0;i<5;i++)bevel('boarding-step',[2,.14,.55],[5.5+i*.3,.13+i*.22,24],steel);
  for(const x of [-3,2])cylinder('sign-hanger',.015,.6,[x,5.5,.86],steel);
  sign('workshop-name','WARD REPAIR / INDEPENDENT',[-.8,4.8,.86],7,.8,'#dbbf85');
  cylinder('fuel-drum',1.8,2.2,[-22,1.10,14],paint, parent,16);cylinder('fuel-cap',.5,.15,[-22,2.27,14],steel);tube('fuel-hose',[[-22,.08,16],[-18,.08,20],[-16,.08,23]],.09);
  // Frontier village: a small lived-in cluster linked to the repair shop by a worn dirt road.
  const roadMat=mat('compacted-earth','#8c6b51',1,0),habitat=mat('habitat-shell','#a8a092',.88,.12),habitatTrim=mat('habitat-trim','#4d5959',.62,.36),shadeCloth=mat('shade-canvas','#8c745d',.98,0),amber=mat('village-amber','#d29a56',.55,.1,'#b06627');
  roadMat.albedoTexture=texture('compacted-road','soil','#a18468');roadMat.albedoColor.set(.88,.78,.68);roadMat.albedoTexture.uScale=8;roadMat.albedoTexture.vScale=3;
  habitat.albedoTexture=panelAlbedo;habitat.bumpTexture=panelNormal;habitat.albedoColor.set(1,1,1);
  function road(name,points,width){const left=[],right=[];for(let i=0;i<points.length;i++){const p=points[i],prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)],dx=next[0]-prev[0],dz=next[1]-prev[1],len=Math.hypot(dx,dz)||1;left.push(v(p[0]-dz/len*width/2,.015,p[1]+dx/len*width/2));right.push(v(p[0]+dz/len*width/2,.015,p[1]-dx/len*width/2));}
   const strip=B.MeshBuilder.CreateRibbon(name,{pathArray:[left,right],sideOrientation:B.Mesh.DOUBLESIDE,updatable:false},scene);add(strip,roadMat,[0,0,0],parent,false);strip.receiveShadows=false;
   for(const side of [-1,1])for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,ox=-dz/len*width*.34*side,oz=dx/len*width*.34*side;tube('worn-wheel-track',[[a[0]+ox,.034,a[1]+oz],[b[0]+ox,.034,b[1]+oz]],.025,dark);}
  }
  road('shop-to-village-dirt-road',[[-14,5],[-25,7],[-34,14],[-40,27],[-44,36],[-49,45],[-55,53],[-65,58]],8);
  road('village-side-path',[[-45,35],[-53,32],[-61,28],[-67,21]],4);
  road('village-habitat-path',[[-52,47],[-43,52],[-37,59]],3.6);
  function awning(name,x,z,width,depth,color=shadeCloth,owner=parent){const roof=box(name,[width,.085,depth],[x,3.2,z],color,owner,false);roof.rotation.z=.045;for(const side of [-1,1])cylinder(name+'-post',.055,3.1,[x+side*(width/2-.15),1.55,z+depth/2-.12],steel,owner,8,false);for(let i=0;i<4;i++)box(name+'-rib',[width,.035,.045],[x,3.15,z-depth/2+i*depth/3],habitatTrim,owner,false);}
  function mergeModule(n){const pos=n.position.clone(),yaw=n.rotation.y;n.position.set(0,0,0);n.rotation.y=0;n.computeWorldMatrix(true);const groups=new Map();for(const mesh of n.getChildMeshes(true)){if(mesh.parent!==n||!mesh.material)continue;const group=groups.get(mesh.material)||[];group.push(mesh);groups.set(mesh.material,group);}for(const meshes of groups.values())if(meshes.length>1){const merged=B.Mesh.MergeMeshes(meshes,true,true,undefined,false,false);if(merged){merged.parent=n;merged.isPickable=false;merged.receiveShadows=true;}}n.position.copyFrom(pos);n.rotation.y=yaw;}
  function hut(id,x,z,yaw,variant){const n=new B.TransformNode('vesper-habitat-'+id,scene);n.parent=parent;n.position.set(x,0,z);n.rotation.y=yaw;
   const width=variant===2?9:7.5,depth=variant===1?8:6.5;
   bevel('habitat-plinth',[width+.6,.25,depth+.6],[0,.08,0],floorMat,n,.08,false);
   bevel('habitat-body',[width,3.5,depth],[0,1.9,0],habitat,n,.18,false);
   for(const side of [-1,1]){bevel('habitat-end-rib',[.26,3.7,.35],[side*(width/2-.18),1.95,depth/2-.16],habitatTrim,n,.05,false);box('habitat-window-frame',[1.4,.94,.17],[side*(width/2-.78),2.25,depth/2+.06],habitatTrim,n,false);box('habitat-window',[1.13,.68,.035],[side*(width/2-.78),2.25,depth/2+.16],blue,n,false);}
   bevel('habitat-roof',[width+.7,.32,depth+.8],[0,3.75,0],paint,n,.12,false);
   // Reference-art habitat: curved prefab roof shell, rooftop comms and climate gear.
   const vault=B.MeshBuilder.CreateCylinder('habitat-vault',{diameter:width*.86,height:depth+.5,tessellation:18,arc:.5,enclose:true},scene);vault.rotation.x=Math.PI/2;add(vault,habitat,[0,3.9,0],n,false);
   const mast=cylinder('habitat-mast',.04,3.2,[width*.28,5.6,-depth*.2],steel,n,6,false);
   const dish=B.MeshBuilder.CreateCylinder('habitat-dish',{diameterTop:1.1,diameterBottom:.16,height:.24,tessellation:14},scene);add(dish,paint,[-width*.25,5.15,-depth*.15],n,false);dish.rotation.set(.9,yaw,0);
   bevel('habitat-climate-unit',[1.2,.7,.9],[-width/2-.55,.42,depth*.1],habitatTrim,n,.06,false);for(let i=0;i<3;i++)box('climate-fin',[.05,.5,.8],[-width/2-1.16,.45,depth*.1-.3+i*.3],dark,n,false);
   for(let i=0;i<(variant===1?3:2);i++){bevel('habitat-crate',[.8,.6,.7],[width/2-1.2-i*.95,.3,depth/2+1.1],i%2?rust:paint,n,.05,false);}
   for(let i=0;i<5;i++)box('string-light',[.09,.09,.09],[-width*.25+i*width*.125,3.02-Math.sin(i/4*Math.PI)*.22,depth/2+2.3],warm,n,false);
   for(const side of [-1,1])bevel('habitat-roof-rail',[.12,.2,depth+.45],[side*(width/2+.25),3.94,0],habitatTrim,n,.02,false);
   bevel('habitat-door-frame',[1.72,2.6,.21],[0,1.45,depth/2+.05],habitatTrim,n,.06,false);bevel('habitat-door',[1.30,2.28,.09],[0,1.43,depth/2+.19],steel,n,.04,false);box('habitat-door-light',[.05,.5,.13],[.46,1.8,depth/2+.28],warm,n,false);
   for(let i=0;i<3;i++)bevel('habitat-vent',[.62,.10,.25],[-width/2+.7+i*.75,3.95,-depth/2+.8],habitatTrim,n,.02,false);
   const tank=cylinder('habitat-water-tank',.55,1.3,[width/2+.9,.68,-depth/4],paint,n,10,false);tank.rotation.z=.02;
   if(variant!==1){const shade=box('habitat-porch-shade',[width*.55,.08,2.5],[0,3.1,depth/2+1.38],shadeCloth,n,false);shade.rotation.x=-.13;for(const side of [-1,1])cylinder('porch-pole',.045,2.9,[side*width*.25,1.45,depth/2+2.48],steel,n,8,false);}
   mergeModule(n);return n;
  }
  hut('east',-36,46,2.75,0);hut('north',-38,65,2.45,1);hut('west',-66,17,1.85,2);hut('ridge',-65,65,2.55,0);
  function commerce(kind,x,z,yaw){const n=new B.TransformNode('vesper-'+kind,scene);n.parent=parent;n.position.set(x,0,z);n.rotation.y=yaw;const isBar=kind==='bar',w=isBar?11:10;
   bevel(kind+'-foundation',[w+1,.22,9.5],[0,.08,0],floorMat,n,.08,false);bevel(kind+'-shell',[w,4.3,8.5],[0,2.25,0],habitat,n,.16,false);bevel(kind+'-roof',[w+1,.45,9.3],[0,4.65,0],steel,n,.10,false);
   for(const side of [-1,1]){bevel(kind+'-corner',[.30,4.5,.32],[side*(w/2-.16),2.25,4.18],habitatTrim,n,.07,false);box(kind+'-window-frame',[1.9,1.25,.18],[side*3.08,2.7,4.32],habitatTrim,n,false);box(kind+'-window',[1.55,.91,.05],[side*3.08,2.7,4.43],isBar?amber:blue,n,false);}
   bevel(kind+'-door-frame',[2.35,3.25,.23],[0,1.66,4.31],habitatTrim,n,.06,false);bevel(kind+'-door',[1.9,2.83,.08],[0,1.55,4.46],dark,n,.05,false);
   awning(kind+'-awning',0,6.6,w+1,3,isBar?shadeCloth:paint,n);
   sign(kind+'-sign',isBar?'THE DUST BAR':'FRONTIER SUPPLY',[0,4.08,4.55],isBar?5.2:6.4,.68,isBar?'#efc187':'#a7d3c2',n).rotation.y=Math.PI;
   if(isBar){for(const side of [-1,1]){cylinder('bar-patio-table',.60,.14,[side*3,.8,7.0],steel,n,10,false);cylinder('bar-table-post',.055,.76,[side*3,.38,7],steel,n,8,false);for(const off of [-.85,.85])cylinder('bar-stool',.26,.45,[side*3+off,.23,7],rust,n,8,false);}}else for(let i=0;i<4;i++){bevel('store-cargo-crate',[.9,.7,.82],[-4.2+i*1.2,.37,7.3],i%2?paint:rust,n,.06,false);}
   mergeModule(n);return n;
  }
  const store=commerce('store',-50,23,2.12),bar=commerce('bar',-62,41,2.20);
  // A few villagers (the owner, 2026-10-16): patio talk at the Dust Bar, a trader at Frontier Supply, a mechanic up a comms pole.
  // They are background crew (no dialogue; skipped on low quality); the workshop stays Mara's.
  const villager=(id,node,p,yaw)=>{if(low)return null;const n=characterModel(id,node,p,true);if(n)n.rotation.y=yaw;return n;};
  villager('crew-vesper-sit1',bar,[2.15,0,7],Math.PI/2);villager('crew-vesper-sit2',bar,[3.85,0,7],-Math.PI/2);
  villager('crew-vesper-talk1',bar,[-2.3,0,6.2],Math.PI/2);villager('crew-vesper-talk2',bar,[-1.1,0,6.2],-Math.PI/2);
  villager('crew-vesper-watch',store,[2.6,0,6.3],.3);villager('crew-vesper-work',parent,[-29,0,27.9],Math.PI);
  for(const [x,z] of [[-29,27],[-44,29],[-55,48],[-68,54]]){cylinder('village-comms-pole',.065,8.5,[x,4.25,z],steel);box('utility-crossarm',[2.1,.10,.12],[x,7.3,z],paint);for(const side of [-1,1]){cylinder('insulator',.11,.22,[x+side*.85,7.4,z],dark);box('lamp-head',[.50,.14,.35],[x+side*.85,5.3,z],warm);}bevel('pole-control-box',[.65,.84,.4],[x,.95,z],habitatTrim);}
  for(const [x,z] of [[-24,8],[-31,12],[-47,51],[-70,35]]){cylinder('storage-drum',.33,.9,[x,.45,z],rust);bevel('utility-case',[1.0,.58,.8],[x+1.1,.30,z+.5],paint);}
  if(!low)for(const [x,z] of [[-30,30],[-52,15],[-70,45],[-48,63]])for(let i=0;i<7;i++){const pebble=VoidVesperVisuals.boulder(B,scene,'village-rock',.1+rand()*.32,rand()*90,'low');add(pebble,rock,[x+rand()*5,0,z+rand()*5]);pebble.rotation.y=rand()*6.28;}
  const scrub=mat('desert-scrub','#625f43',1,0),dryScrub=mat('dry-scrub','#8a7a52',1,0);
  // Tyre ruts from the pad to the village, and weathered outcrops around the flats.
  const rut=mat('tyre-rut','#6f553f',1,0);for(const off of [-.9,.9]){const pts=[];for(let t=0;t<=1;t+=.05){const x=10-t*48+off,z=18+t*28+Math.sin(t*6)*2.5;pts.push(v(x,.03,z));}const ribbon=B.MeshBuilder.CreateRibbon('tyre-rut',{pathArray:[pts.map(p=>p.add(v(-.18,0,0))),pts.map(p=>p.add(v(.18,0,0)))]},scene);add(ribbon,rut,[0,0,0],parent,false);}
  if(!low)for(const [x,z,sz] of [[-88,-30,9],[60,40,7],[70,-40,11],[-95,80,8],[25,95,10],[-20,-70,7]]){for(let i=0;i<5;i++){const o=VoidVesperVisuals.boulder(B,scene,'outcrop',sz*(.3+rand()*.4),rand()*90,quality);add(o,rock,[x+rand()*sz*1.4,0,z+rand()*sz*1.4]);o.scaling.y=.7+rand()*.6;o.rotation.y=rand()*6.28;}}
  for(let i=0;i<(low?20:70);i++){const x=-110+rand()*220,z=-90+rand()*200;if(Math.abs(x)<16&&z<26&&z>-26||Math.abs(x-12)<10&&Math.abs(z-25)<10||x>34&&x<50&&z>-18&&z<2)continue;const c=add(B.MeshBuilder.CreatePolyhedron('dry-scrub',{type:1,size:.2+rand()*.3},scene),i%3?dryScrub:scrub,[x,.12,z]);c.scaling.set(.8,.45,1.1);c.rotation.y=rand()*6.28;}
  for(let i=0;i<(low?32:88);i++){const x=-70+rand()*72,z=9+rand()*65;if(Math.abs(x+48)<12&&z>17&&z<50||Math.abs(x-12)<15&&z<38)continue;const clump=add(B.MeshBuilder.CreatePolyhedron('desert-scrub',{type:1,size:.18+rand()*.22},scene),scrub,[x,.10,z]);clump.scaling.set(.65,.35,1.2);clump.rotation.y=rand()*6.28;}
  // The exterior shell shares the interior frame, but gains a visible working facade.
  for(const side of [-1,1]){for(const z of [-18,-10,-2]){bevel('shop-exterior-rib',[.40,6.2,.55],[side*13.34,3.1,z],steel);box('shop-exterior-wall-band',[.12,.20,6],[side*13.25,4.9,z+1.3],rust);box('shop-exterior-lower-rail',[.17,.34,6],[side*13.24,.55,z+1.3],dark);}cylinder('shop-roof-antenna',.07,5,[side*10,8.65,-17],steel);box('shop-roof-aerial',[2.2,.07,.07],[side*10,10.8,-17],steel);}
  for(const x of [-11,-6,6,11]){bevel('garage-header-bracket',[.65,.36,.55],[x,5.9,1.15],steel);box('garage-threshold-warning',[.45,.025,.65],[x,.08,1.46],warning);}
  for(const [x,z] of [[-18,-9],[-20,-1],[-17,7]]){bevel('outdoor-parts-case',[1.7,1.2,1.1],[x,.62,z],paint);bevel('outdoor-parts-lid',[1.78,.16,1.16],[x,1.27,z],steel);}
  // Shooting lane faces away from settlement and landing pad, into a dirt backstop.
  const berm=VoidVesperVisuals.boulder(B,scene,'range-berm',5,41,quality);add(berm,rock,[48.5,0,-8]);berm.scaling.set(.9,1.1,2.5);
  bevel('target-shelf',[1,.2,14],[39,1.02,-8],steel);for(const z of [-14,-2])bevel('rack-leg',[.16,1,.16],[39,.5,z],rust);
  // Labelled tins, a plank across drums, sandbags and a painted target board.
  const canLabels=[['#b2302a','#f3e2c4','VESPER COLA'],['#2f5f8f','#e9eef0','RATION PACK'],['#d1a02d','#2a2016','FUEL GEL'],['#3c7a4c','#ecf0e2','GREEN TEA'],['#7a2f6b','#f3d7ea','PINK NOISE'],['#c95a1f','#fbead8','HOT BEANS']];
  const canMats=canLabels.map(([bg,fg,text],i)=>{const t=new B.DynamicTexture('can-label-'+i,{width:256,height:128},scene,true);textures.push(t);const g=t.getContext();g.fillStyle=bg;g.fillRect(0,0,256,128);g.fillStyle=fg;g.fillRect(0,20,256,6);g.fillRect(0,102,256,6);g.font='bold 26px sans-serif';g.textAlign='center';g.fillText(text,128,74);for(let k=0;k<160;k++){g.fillStyle='rgba(60,40,30,'+(Math.random()*.25)+')';g.fillRect(Math.random()*256,Math.random()*128,2+Math.random()*6,1+Math.random()*3);}t.update();const m=new B.PBRMaterial('can-label-'+i,scene);owned.push(m);m.albedoTexture=t;m.metallic=.55;m.roughness=.45;return m;});
  for(const z of [-13.4,-2.6])cylinder('range-drum',.32,.95,[39,.48,z],rust);bevel('range-plank',[.55,.08,11.6],[39,1.0,-8],mat('plank','#7a5a3a',.9,0),parent,.02);
  for(let row=0;row<3;row++)for(let i=0;i<11-row;i++){const bag=B.MeshBuilder.CreateSphere('sandbag',{diameter:1,segments:6},scene);add(bag,mat('sandbag','#9a8460',.98,0),[43.4,.32+row*.42,-13+i*1.05+row*.52]);bag.scaling.set(.55,.42,1.05);}
  {const t=new B.DynamicTexture('target-board',{width:256,height:256},scene,true);textures.push(t);const g=t.getContext();g.fillStyle='#d9cdb0';g.fillRect(0,0,256,256);for(const [r,c] of [[110,'#2a2a2a'],[84,'#d9cdb0'],[60,'#2a2a2a'],[36,'#b2302a'],[14,'#d9cdb0']]){g.fillStyle=c;g.beginPath();g.arc(128,128,r,0,Math.PI*2);g.fill();}t.update();const m=new B.StandardMaterial('target-board',scene);owned.push(m);m.diffuseTexture=t;const board=B.MeshBuilder.CreatePlane('target-board',{size:2.2},scene);add(board,m,[42.6,2.75,-8],parent,false);board.rotation.y=Math.PI/2;cylinder('target-post',.06,2.4,[42.7,1.2,-8.6],dark);cylinder('target-post',.06,2.4,[42.7,1.2,-7.4],dark);}
  for(const def of VoidOpening.cans){const node=new B.TransformNode('can-'+def.id,scene);node.parent=parent;node.position.set(...def.position);const body=cylinder('can-body-'+def.id,.14,.44,[0,0,0],canMats[def.id%canMats.length],node,14,false);body.isPickable=true;body.metadata={canId:def.id};cylinder('can-rim',.145,.025,[0,.23,0],steel,node,12,false);cylinder('can-rim',.145,.025,[0,-.23,0],steel,node,12,false);canNodes.push({id:def.id,node,body,velocity:null,spin:0,base:def.position.slice()});if(state.progression.opening?.cans.includes(def.id)){node.position.y=.2;node.rotation.z=1.3;body.isPickable=false;}}
  sign('range-note','KEEP FIRE TOWARD BERM',[36,1.5,-16],3,.55,'#c6b480').rotation.y=-Math.PI/2;
  // Mara is the only person here. Rounded primitives improve the interim silhouette.
  const mara=hook('mara',[7,0,-5],()=>{
   const n=new B.TransformNode('mara-visual',scene);n.parent=parent;n.position.set(7,0,-5);
   const jacket=mat('mara-jacket','#485c5b',.91,.08),jacketLight=mat('mara-seam','#72827b',.82,.09),trousers=mat('mara-trousers','#303b3b',.94,.04),skin=mat('mara-skin','#aa826c',.87,0),hair=mat('mara-hair','#c1c2b7',.92,0),boots=mat('mara-boots','#292e30',.9,.08),eye=mat('mara-eye','#222c30',.7,.05);
   bevel('mara-coat-body',[.58,.72,.35],[0,1.16,0],jacket,n,.09,false);
   bevel('mara-coat-hem',[.63,.30,.39],[0,.76,-.01],jacket,n,.08,false);
   for(const side of [-1,1]){
    const leg=cylinder('mara-trouser',.135,.76,[side*.16,.42,0],trousers,n,10,false);leg.rotation.z=side*.035;
    bevel('mara-boot',[.25,.20,.40],[side*.16,.11,.09],boots,n,.04,false);
    const sleeve=cylinder('mara-sleeve',.12,.61,[side*.405,1.20,0],jacket,n,10,false);sleeve.rotation.z=side*.20;
    cylinder('mara-cuff',.125,.09,[side*.48,.88,0],jacketLight,n,10,false);
    add(B.MeshBuilder.CreateSphere('mara-hand',{diameter:.18,segments:10},scene),skin,[side*.49,.79,.025],n,false);
    bevel('mara-lapel',[.18,.47,.055],[side*.15,1.36,.205],jacketLight,n,.025,false);
    box('mara-brow',[.115,.035,.038],[side*.093,1.77,.197],hair,n,false);
    add(B.MeshBuilder.CreateSphere('mara-eye',{diameter:.045,segments:8},scene),eye,[side*.095,1.735,.205],n,false);
    box('mara-work-pocket',[.18,.17,.06],[side*.17,1.07,.20],jacketLight,n,false);
   }
   cylinder('mara-neck',.12,.20,[0,1.56,0],skin,n,10,false);
   const head=add(B.MeshBuilder.CreateSphere('mara-head',{diameter:.42,segments:18},scene),skin,[0,1.75,0],n,false);head.scaling.set(.92,1.13,.89);
   bevel('mara-nose',[.075,.12,.09],[0,1.70,.205],skin,n,.018,false);
   const cap=add(B.MeshBuilder.CreateSphere('mara-silver-hair',{diameter:.46,segments:18},scene),hair,[0,1.91,-.047],n,false);cap.scaling.set(1.07,.45,.91);
   for(const side of [-1,1]){const lock=add(B.MeshBuilder.CreateSphere('mara-hair-lock',{diameter:.16,segments:10},scene),hair,[side*.19,1.78,-.02],n,false);lock.scaling.y=2.1;}
   box('mara-tool-belt',[.59,.085,.38],[0,.91,0],boots,n,false);
   bevel('mara-tool-pouch',[.19,.31,.23],[.39,.78,-.09],rust,n,.04,false);
   box('mara-jacket-patch',[.15,.08,.02],[-.19,1.40,.235],warning,n,false);
   for(const side of [-1,1]){bevel('mara-shoulder-pad',[.25,.18,.38],[side*.34,1.47,-.005],jacketLight,n,.055,false);add(B.MeshBuilder.CreateSphere('mara-ear',{diameter:.11,segments:8},scene),skin,[side*.205,1.70,0],n,false);}
   bevel('mara-collar',[.46,.13,.40],[0,1.51,0],jacketLight,n,.035,false);
   box('mara-jacket-zipper',[.025,.48,.02],[0,1.16,.222],boots,n,false);
   box('mara-mouth',[.12,.018,.015],[0,1.59,.195],boots,n,false);
   for(const side of [-1,1])box('mara-cheek',[.06,.014,.015],[side*.11,1.62,.18],jacketLight,n,false);
   const pivot=new B.TransformNode('mara:Head',scene);pivot.parent=n;pivot.position.y=1.7;
   for(const part of n.getChildren())if(/^mara-(head|silver-hair|hair-lock|ear|eye|brow|cheek|mouth|nose)$/.test(part.name)){
    part.parent=pivot;part.position.y-=pivot.position.y;
   }
   n.metadata={...n.metadata,headPivot:pivot.name};
   return n;
  });mara.rotation.y=Math.PI;mara.metadata={...mara.metadata,character:'mara'};
  const maraCue=B.MeshBuilder.CreateTorus('mara-conversation-locus',{diameter:1.8,thickness:.017,tessellation:24},scene);add(maraCue,blue,[0,.05,0],mara,false);maraCue.isPickable=false;
  // Elias is a cyan bust projection above a case, never a physical character actor.
  bevel('projector-case',[1.8,.8,1.2],[-6,.43,-3],rust);bevel('projector-top',[1.9,.12,1.25],[-6,.9,-3],steel);sign('archive-label','ELIAS WARD / RECORDING',[-6,.68,-2.37],1.5,.28,'#77c6dc');
  // One transparent, depth-safe projection material can be reused by other archived figures.
  const holoMaterial=new B.ShaderMaterial('elias-projection',scene,{
   vertexSource:'precision highp float;attribute vec3 position;attribute vec3 normal;uniform mat4 worldViewProjection;uniform mat4 world;varying vec3 p;varying vec3 n;void main(){p=(world*vec4(position,1.)).xyz;n=normalize(mat3(world)*normal);gl_Position=worldViewProjection*vec4(position,1.);}',
   fragmentSource:'precision highp float;varying vec3 p;varying vec3 n;uniform vec3 cameraPosition;uniform float time;void main(){float facing=abs(dot(normalize(n),normalize(cameraPosition-p)));float edge=pow(1.-facing,1.6);float scan=.78+.22*sin(p.y*125.+time*2.2);float shimmer=.96+.04*sin(time*13.+p.x*8.);vec3 color=mix(vec3(.12,.53,.80),vec3(.43,.87,1.),edge);float alpha=(.32+.30*edge)*scan*shimmer;gl_FragColor=vec4(color*(.86+.14*scan),alpha);}',
  },{attributes:['position','normal'],uniforms:['worldViewProjection','world','cameraPosition','time'],needAlphaBlending:true});
  owned.push(holoMaterial);holoMaterial.backFaceCulling=false;holoMaterial.disableDepthWrite=true;
  const hologram=hook('elias',[-6,1.1,-3],()=>{
   const n=new B.TransformNode('elias-hologram',scene);n.parent=parent;n.position.set(-6,1.1,-3);
   const bust=add(B.MeshBuilder.CreateSphere('projection-shoulders',{diameter:1,segments:16},scene),holoMaterial,[0,.25,0],n,false);bust.scaling.set(.76,.48,.37);
   bevel('projection-chest',[.65,.37,.23],[0,.31,.12],holoMaterial,n,.09,false);
   for(const side of [-1,1])bevel('projection-lapel',[.17,.30,.045],[side*.14,.40,.245],holoMaterial,n,.03,false);
   const neck=add(B.MeshBuilder.CreateCylinder('projection-neck',{height:.18,diameter:.24,tessellation:12},scene),holoMaterial,[0,.57,0],n,false);
   const head=add(B.MeshBuilder.CreateSphere('projection-head',{diameter:.43,segments:20},scene),holoMaterial,[0,.81,0],n,false);head.scaling.set(1,1.18,.94);
   const hair=add(B.MeshBuilder.CreateSphere('projection-hair',{diameter:.45,segments:16},scene),holoMaterial,[0,1.005,-.025],n,false);hair.scaling.set(1.07,.35,.92);
   const beard=add(B.MeshBuilder.CreateSphere('projection-beard',{diameter:.29,segments:16},scene),holoMaterial,[0,.65,.105],n,false);beard.scaling.set(.85,.64,.55);
   for(const side of [-1,1]){bevel('projection-brow',[.15,.03,.045],[side*.11,.88,.19],holoMaterial,n,.015,false);bevel('projection-eye',[.06,.025,.028],[side*.1,.83,.212],holoMaterial,n,.01,false);}
   bevel('projection-nose',[.06,.12,.07],[0,.78,.225],holoMaterial,n,.02,false);
   return n;
  });
  hologram.rotation.y=Math.PI;hologram.scaling.x=hologram.scaling.z=1.13;
  for(const mesh of hologram.getChildMeshes()){mesh.material=holoMaterial;mesh.isPickable=false;mesh.receiveShadows=false;}
  const projectorRing=B.MeshBuilder.CreateTorus('projection-emitter',{diameter:.72,thickness:.025,tessellation:24},scene);add(projectorRing,blue,[-6,.99,-3],parent,false);
  const projectionHalo=B.MeshBuilder.CreateTorus('projection-boundary',{diameter:1.65,thickness:.014,tessellation:32},scene);add(projectionHalo,blue,[-6,.052,-3],parent,false);
  const boardCue=B.MeshBuilder.CreateTorus('kestrel-boarding-locus',{diameter:1.6,thickness:.02,tessellation:24},scene);add(boardCue,warm,[5.4,.06,24],parent,false);
  sign('kestrel-boarding-label','KESTREL / BOARD',[5.4,.75,22.7],2.2,.35,'#d4bd87');
  // Reference-art dressing: glowing column tubes, a ship-schematic wall monitor, wet
  // floor patches, warmer interior pools and a lattice comms tower with a beacon.
  floorMat.roughness=.5;floorMat.metallic=.16;
  const tubeGlow=mat('tube-glow','#ffd9a0',.4,0,'#ffbe6a'),tubeHousing=mat('tube-housing','#2c2a26',.6,.5);
  for(const side of [-1,1]){
   for(const z of [-21,-17,-9,-5,-1]){bevel('tube-housing',[.14,3.4,.22],[side*12.32,2.8,z],tubeHousing,parent,.03);box('glow-tube',[.07,3.1,.11],[side*12.24,2.8,z],tubeGlow);}
   bevel('jamb-tube-housing',[.22,3.6,.14],[side*12.35,2.9,1.55],tubeHousing,parent,.03);box('jamb-glow-tube',[.12,3.3,.07],[side*12.35,2.9,1.64],tubeGlow);
  }
  const schematic=new B.DynamicTexture('kestrel-schematic',{width:512,height:300},scene,false);textures.push(schematic);
  {const g=schematic.getContext();g.fillStyle='#071a26';g.fillRect(0,0,512,300);g.strokeStyle='#1e4f66';g.lineWidth=1;for(let x=0;x<512;x+=24){g.beginPath();g.moveTo(x,0);g.lineTo(x,300);g.stroke();}for(let y=0;y<300;y+=24){g.beginPath();g.moveTo(0,y);g.lineTo(512,y);g.stroke();}
   g.strokeStyle='#7fe0ff';g.lineWidth=2.5;g.lineJoin='round';const hull=[[256,30],[282,80],[290,120],[400,150],[410,175],[300,182],[296,240],[318,262],[194,262],[216,240],[212,182],[102,175],[112,150],[222,120],[230,80]];g.beginPath();hull.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.stroke();
   g.lineWidth=1.5;g.strokeRect(238,64,36,34);for(const x of [214,298]){g.beginPath();g.arc(x,250,14,0,Math.PI*2);g.stroke();}g.beginPath();g.moveTo(256,98);g.lineTo(256,240);g.stroke();
   g.fillStyle='#ffb35c';g.font='bold 16px monospace';g.fillText('KESTREL / 01',16,26);g.fillStyle='#7fe0ff';g.font='12px monospace';g.fillText('HULL 100%  REACTOR OK',16,282);g.fillText('WARD REPAIR',404,26);schematic.update();}
  const screenMat=new B.StandardMaterial('kestrel-schematic',scene);owned.push(screenMat);screenMat.diffuseTexture=schematic;screenMat.emissiveTexture=schematic;screenMat.specularColor=B.Color3.Black();screenMat.disableLighting=true;
  bevel('wall-monitor-frame',[.16,1.62,2.62],[-12.45,3.05,-3],tubeHousing,parent,.05);
  const monitor=B.MeshBuilder.CreatePlane('wall-monitor-screen',{width:2.4,height:1.4},scene);add(monitor,screenMat,[-12.35,3.05,-3],parent,false);monitor.rotation.y=-Math.PI/2;
  const puddle=mat('wet-patch','#3a3631',.08,.35);puddle.alpha=.55;
  for(const [x,z,w,d] of [[2,-2,5,2.2],[-3,-9,3.2,1.6],[6,-14,2.6,1.3],[0,3.5,6,2.4]]){const pl=B.MeshBuilder.CreateGround('wet-floor',{width:w,height:d},scene);add(pl,puddle,[x,.035,z],parent,false);pl.rotation.y=(x*.37)%1;}
  if(!low){for(const [x,z] of [[-5,-15],[5,-9]]){const pool=new B.PointLight('ward-interior-pool',v(x,4.6,z),scene);pool.diffuse=B.Color3.FromHexString('#ffbf72');pool.intensity=18;pool.range=11;pool.parent=parent;}}
  const lattice=mat('lattice','#3d3f3c',.6,.6),beacon=mat('beacon','#ff6a3a',.4,0,'#ff5a2a');
  {const tx=27,tz=42,h=18;for(const [dx,dz] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const leg=cylinder('tower-leg',.07,h,[tx+dx*.9,h/2,tz+dz*.9],lattice,parent,6);leg.rotation.set(dz*.05,0,-dx*.05);}
   for(let y=1.5;y<h;y+=2.2)for(const [a,b] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]]){const taper=1-y/h*.45;tube('tower-brace',[[tx+a[0]*.9*taper,y,tz+a[1]*.9*taper],[tx+b[0]*.9*taper,y+1.1,tz+b[1]*.9*taper]],.03,lattice);}
   cylinder('tower-mast',.04,4,[tx,h+2,tz],lattice,parent,6);for(const y of [h-.5,h+3.4])add(B.MeshBuilder.CreateSphere('tower-beacon',{diameter:.32,segments:8},scene),beacon,[tx,y,tz],parent,false);
   bevel('tower-dish-mount',[.5,.5,.5],[tx,h-3,tz+.6],lattice,parent,.05);const dish=add(B.MeshBuilder.CreateCylinder('tower-dish',{diameterTop:1.6,diameterBottom:.3,height:.35,tessellation:16},scene),lattice,[tx,h-3,tz+1.1],parent,false);dish.rotation.x=Math.PI/2.4;}
  // Vesper art pass (vesper.js): clear scatter off the road, drop meshes the workshop model replaces (only when it loaded). Visual only.
  try{root.VoidVesper?.prune({staticMeshes,quality});}catch(e){console.warn('[VOID Vesper] prune skipped',e.message);}
  // Merge repeated static scenery by material; dynamic actors/targets stay independent.
  for(const m of Object.values(mats)){const batch=staticMeshes.filter(mesh=>mesh.material===m&&mesh.parent===parent&&Math.hypot(mesh.position.x,mesh.position.z)<80);if(batch.length>1){const merged=B.Mesh.MergeMeshes(batch,true,true,undefined,false,false);if(merged){merged.parent=parent;merged.receiveShadows=true;merged.isPickable=false;}}}
  let shadow;const noShadowMaterials=new Set([inset,seam,warning,warm,blue,tubeGlow,puddle,screenMat,beacon,rut,dryScrub,roadMat,habitat,habitatTrim,shadeCloth,amber,scrub,rock]);if(!low){shadow=new B.ShadowGenerator(quality==='high'||quality==='ultra'?2048:1024,shadowLight);shadow.usePercentageCloserFiltering=true;shadow.filteringQuality=B.ShadowGenerator.QUALITY_LOW;shadow.bias=.003;shadow.normalBias=.08;shadowLight.autoCalcShadowZBounds=false;for(const mesh of parent.getChildMeshes())if(mesh!==ground&&mesh!==dome&&mesh.material!==holoMaterial&&mesh!==moon&&!noShadowMaterials.has(mesh.material)&&!/^vesper-(habitat|store|bar)/.test(mesh.parent?.name||'')&&(mesh.parent!==mara||['mara-coat-body','mara-trouser','mara-head'].includes(mesh.name))&&Math.hypot(mesh.getAbsolutePosition().x,mesh.getAbsolutePosition().z)<55&&mesh.getTotalVertices()>0)shadow.addShadowCaster(mesh,false);}
  let vesperArt=null;try{vesperArt=root.VoidVesper?.dress({scene,parent,quality,shadow})||null;}catch(e){console.warn('[VOID Vesper] dress skipped',e.message);}
  const dust=new B.ParticleSystem('workshop-dust',low?24:60,scene);const dot=new B.DynamicTexture('dust-dot',16,scene,false);textures.push(dot);let dc=dot.getContext();dc.clearRect(0,0,16,16);const grad=dc.createRadialGradient(8,8,0,8,8,8);grad.addColorStop(0,'#fff');grad.addColorStop(1,'rgba(255,255,255,0)');dc.fillStyle=grad;dc.fillRect(0,0,16,16);dot.update();dust.particleTexture=dot;dust.emitter=v(0,1,2);dust.minEmitBox=v(-14,0,-10);dust.maxEmitBox=v(14,4,16);dust.color1=new B.Color4(.8,.65,.42,.09);dust.color2=new B.Color4(.9,.8,.6,.04);dust.colorDead=new B.Color4(.9,.8,.6,0);dust.minSize=.035;dust.maxSize=.09;dust.minLifeTime=5;dust.maxLifeTime=10;dust.emitRate=low?2:5;dust.direction1=v(.1,.01,.03);dust.direction2=v(.25,.05,.08);dust.minEmitPower=.1;dust.maxEmitPower=.3;dust.gravity=v(0,0,0);dust.start();
  const weaponRoot=new B.TransformNode('ward-first-person',scene);weaponRoot.parent=camera;
  const importedPistol=VoidAssets.instance('opening:pistol',weaponRoot);
  if(!importedPistol)root.VoidBabylon.wardPistol(scene,weaponRoot,'vesper-ward-pistol');
  for(const mesh of weaponRoot.getChildMeshes()){mesh.renderingGroupId=1;mesh.isPickable=false;mesh.receiveShadows=false;}weaponRoot.setEnabled(false);
  let leadIndex=state.progression.opening?.pistol?3:-1,shipRoute=state.progression.flags.shootingTutorialComplete===true;
  let route=shipRoute?[[24,0,12],[4,0,14],[3,0,22]]:[[7,0,4],[20,0,4],[24,0,-8]];
  if(shipRoute){leadIndex=route.length;mara.position.set(3,0,22);}else if(leadIndex===3)mara.position.set(24,0,-8);
  // Ambient sky traffic over the settlement: ships cross, circle and climb out while
  // the player is on the ground. Purely visual; no collisions or radar contacts.
  // A quiet frontier system: one distant shuttle loop and an occasional departure.
  const traffic=[['shuttle','friendly',{r:240,h:90,speed:-.025,phase:2.1,cx:30,cz:140}],['courier','friendly',{climb:true,phase:.15}]].map(([type,side,path])=>{const n=shipModel(type,side,parent);n.scaling.setAll(2.6);for(const m of n.getChildMeshes()){m.isPickable=false;m.receiveShadows=false;}return {node:n,path};});
  function flyTraffic(time){for(const {node,path} of traffic){
   if(path.climb){const cycle=((time*.018+path.phase)%1);node.setEnabled(cycle<.35);if(cycle>=.35)continue;const t=cycle/.35,x=-160+t*520,z=260-t*90,y=6+Math.pow(t,1.6)*170;node.position.set(x,y,z);node.rotation.set(-.35*Math.min(1,t*3),Math.atan2(520,-90),0);continue;}
   const a=path.phase+time*path.speed,x=path.cx+Math.cos(a)*path.r,z=path.cz+Math.sin(a)*path.r;node.position.set(x,path.h+Math.sin(a*2)*6,z);
   const dir=Math.sign(path.speed);node.rotation.set(0,Math.atan2(-Math.sin(a)*dir,Math.cos(a)*dir),-.35*dir);}}
  flyTraffic(0);
  let lastTime=null;const handle={root:parent,terrain,mara,hologram,canNodes,ship,
   lead(){leadIndex=0;},
   meetShip(){if(shipRoute)return;shipRoute=true;route=[[24,0,12],[4,0,14],[3,0,22]];leadIndex=0;},
   weapon(drawn,aim,reloading){weaponRoot.setEnabled(drawn);weaponRoot.position.set(aim?0:.21,reloading?-.40:aim?-.07:-.23,aim?.5:.55);weaponRoot.rotation.set(reloading?.65:0,0,reloading?.4:0);camera.metadata={...camera.metadata,openingAim:aim};},
   hit(id,direction){const can=canNodes.find(c=>c.id===id);if(!can||can.velocity)return;can.velocity=v(direction.x*2.6,1.8,direction.z*2.6);can.spin=6;can.body.isPickable=false;},
   tick(time){flyTraffic(time);terrain?.tick(camera.position);sites?.tick(camera.position);
    // the two moons keep their place in the sky wherever the road takes the camera (they sat 0.9 km from the yard; kilometres down the road they fell behind the far plane)
    if(terrain){const c=camera.position;moon.position.set(c.x+410,270,c.z+850);companion.position.set(c.x+285,245,c.z+760);}const dt=lastTime===null?0:Math.min(.05,Math.max(0,time-lastTime));lastTime=time;if(leadIndex>=0&&leadIndex<route.length){const target=v(...route[leadIndex]),delta=target.subtract(mara.position),distance=delta.length();if(distance<.12)leadIndex++;else if(shipRoute||B.Vector3.Distance(camera.position,mara.position)<16){mara.position.addInPlace(delta.scale(Math.min(distance,dt*1.6)/distance));mara.rotation.y=Math.atan2(delta.x,delta.z);}}
    holoMaterial.setFloat('time',time);holoMaterial.setVector3('cameraPosition',camera.position);hologram.scaling.y=1.14+Math.sin(time*19)*.004;for(const c of canNodes)if(c.velocity){c.velocity.y-=9.8*dt;c.node.position.addInPlace(c.velocity.scale(dt));c.node.rotation.z+=c.spin*dt;c.node.rotation.x+=c.spin*.4*dt;if(c.node.position.y<.15){c.node.position.y=.15;c.velocity.y=Math.abs(c.velocity.y)*.18;c.velocity.x*=Math.exp(-7*dt);c.velocity.z*=Math.exp(-7*dt);c.spin*=Math.exp(-5*dt);if(Math.hypot(c.velocity.x,c.velocity.z)<.04&&c.velocity.y<.3)c.velocity=null;}}},
   dispose(){sites?.dispose();terrain?.dispose();vesperArt?.dispose();weaponRoot.dispose();shadow?.dispose();dust.dispose();for(const t of textures)t.dispose();for(const m of owned)m.dispose(false,false);scene.fogMode=B.Scene.FOGMODE_NONE;scene.imageProcessingConfiguration.toneMappingEnabled=previousLook.tone;scene.imageProcessingConfiguration.exposure=previousLook.exposure;scene.imageProcessingConfiguration.contrast=previousLook.contrast;scene.ambientColor=B.Color3.Black();if(hemi){hemi.intensity=.48;hemi.diffuse=B.Color3.White();hemi.groundColor=new B.Color3(.12,.15,.21);}shadowLight.autoUpdateExtends=true;shadowLight.orthoLeft=shadowLight.orthoRight=shadowLight.orthoTop=shadowLight.orthoBottom=null;shadowLight.position=v(0,0,0);shadowLight.intensity=1.5;shadowLight.diffuse=B.Color3.White();shadowLight.direction=v(.6,-.7,.4);}
  };return handle;
 }
 root.VoidOpeningScene={build};
})(globalThis);
