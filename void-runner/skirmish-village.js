/* Standalone simulation copy. Road-site coordinates stay local to this match. */
(function(root){
 'use strict';
 const node=typeof module!=='undefined'&&module.exports;
 const data=(node?require('./vesper-sites-data.js'):root.VoidVesperSitesData).village;
 const [west,east,south,north]=data.zone.area,cz=(north+south)/2;
 const bounds=[(east-west)/2,(north-south)/2];
 const sites=node?require('./vesper-sites.js'):root.VoidVesperSites;
 const centre=([x,z])=>[x,z-cz];
 const [westYard,eastYard]=sites.yards.map(centre);
 const crates=sites.ammoCrates.map(({id,x,z})=>({id,x,z:z-cz}));
 const patrols=[sites.streetRun,sites.backLane].map(route=>{
  const outward=route.map(centre).reverse();
  return outward.concat(outward.slice(1,-1).reverse()).map(([x,z])=>({x,z}));
 });
 const soloLayout={soloYards:true,id:'skirmish-cinderwash',name:sites.VILLAGE_NAME,kind:'village-skirmish',bounds,
  spawn:[westYard[0],1.68,westYard[1]],yaw:Math.PI,interactions:[],signs:[],
  solids:data.solids.concat(sites.crateSolids).map(({id,rect:[a,b,c,d],h})=>({id,position:[(a+b)/2,h/2,(c+d)/2-cz],size:[b-a,h,d-c]}))};
 const soloPosts=[{id:'hostile',enemies:[eastYard,[eastYard[0]+1,eastYard[1]+1],[eastYard[0]-1,eastYard[1]-1]]}];
 const layout={id:'skirmish-cinderwash',name:sites.VILLAGE_NAME,kind:'village-skirmish',bounds,
  spawn:[west+6,1.68,-cz],yaw:Math.PI/2,interactions:[],signs:[],
  solids:data.solids.map(({id,rect:[a,b,c,d],h})=>({id,position:[(a+b)/2,h/2,(c+d)/2-cz],size:[b-a,h,d-c]}))};
 const posts=[{id:'hostile',enemies:[[east-6,-cz],[east-8,2-cz],[east-8,-2-cz]]}];
 const vertex='precision highp float; attribute vec3 position; uniform mat4 world; uniform mat4 worldViewProjection; varying vec3 wp; void main(){wp=(world*vec4(position,1.)).xyz;gl_Position=worldViewProjection*vec4(position,1.);}';
 const fragment=`precision highp float; varying vec3 wp; uniform vec2 playerXZ;
 void main(){float proximity=1.-smoothstep(1.,9.,distance(wp.xz,playerXZ));if(proximity<.005)discard;
 vec2 cell=abs(fract(vec2(wp.x+wp.z,wp.y)*1.5)-.5);float grid=smoothstep(.45,.5,max(cell.x,cell.y));
 float bits=step(.78,fract(sin(dot(floor(vec2(wp.x+wp.z,wp.y)*6.),vec2(21.7,53.1)))*412.73));
 gl_FragColor=vec4(.12,.81,1.,proximity*(.075+.62*grid+.12*bits));}`;
 async function build(B,scene,parent,soloYards=false){
  const previous=scene.clearColor;scene.clearColor=new B.Color4(.31,.23,.21,1);
  const source=await root.VoidAssets.loadContainer({src:data.zone.model},scene,null,'vesper-site:village');
  const village=source.instantiateModelsToScene(n=>'practice-'+n,false);
  for(const r of village.rootNodes){r.parent=parent;r.position.z-=cz;}
  const W=root.VoidVesperWorld,[ox,oz]=data.zone.origin,level=W.groundAt(ox,oz);
  const soil=new B.StandardMaterial('vesper-soil',scene);
  soil.diffuseTexture=root.VoidVesperVisuals.surfaceTexture(B,scene,'range-grit','soil','#ac8064','low');
  soil.diffuseTexture.wrapU=soil.diffuseTexture.wrapV=B.Texture.WRAP_ADDRESSMODE;
  soil.diffuseTexture.uScale=soil.diffuseTexture.vScale=85;
  soil.specularColor=B.Color3.Black();
  const land=B.MeshBuilder.CreateGround('village-valley',{width:800,height:800,subdivisions:100,updatable:true},scene);land.parent=parent;land.material=soil;
  const verts=land.getVerticesData(B.VertexBuffer.PositionKind),normals=[];
  for(let i=0;i<verts.length;i+=3){const x=verts[i],z=verts[i+2];verts[i+1]=Math.abs(x)<=bounds[0]+8&&Math.abs(z)<=bounds[1]+8?-.05:W.height(ox+x,oz+z+cz)-level-.12;}
  B.VertexData.ComputeNormals(verts,land.getIndices(),normals);land.updateVerticesData(B.VertexBuffer.PositionKind,verts,true);land.updateVerticesData(B.VertexBuffer.NormalKind,normals);
  const road=B.MeshBuilder.CreateGround('village-main-road',{width:135,height:W.WIDTH},scene);road.parent=parent;road.position.set(0,-.015,-cz);
  const gravel=new B.StandardMaterial('road-gravel',scene);gravel.diffuseColor=new B.Color3(.5,.48,.46);gravel.diffuseTexture=root.VoidVesperVisuals.surfaceTexture(B,scene,'range-road','soil','#ad9586','low');gravel.diffuseTexture.wrapU=gravel.diffuseTexture.wrapV=B.Texture.WRAP_ADDRESSMODE;gravel.diffuseTexture.uScale=23;gravel.diffuseTexture.vScale=2;road.material=gravel;
  const props=soloYards?sites.townProps(B,scene,parent,-cz,()=>0,false):null;
  const mat=new B.ShaderMaterial('digital-perimeter',scene,{vertexSource:vertex,fragmentSource:fragment},{attributes:['position'],uniforms:['world','worldViewProjection','playerXZ'],needAlphaBlending:true});mat.backFaceCulling=false;mat.disableDepthWrite=true;
  const walls=[];for(const side of [-1,1])for(const axis of ['x','z']){
   const alongX=axis==='z',half=alongX?bounds[1]:bounds[0],width=2*(alongX?bounds[0]:bounds[1]);
   const wall=B.MeshBuilder.CreatePlane('boundary-'+axis+side,{width,height:7},scene);wall.parent=parent;wall.position.y=3.45;wall.position[axis]=half*side;wall.rotation.y=alongX?0:Math.PI/2;wall.material=mat;wall.isPickable=false;walls.push({wall,axis,edge:half*side});}
  return {tick(time,p){mat.setVector2('playerXZ',new B.Vector2(p.x,p.z));for(const {wall,axis,edge} of walls)wall.setEnabled(Math.abs(p[axis]-edge)<9);},
   dispose(){props?.dispose(false,true);scene.clearColor=previous;village.dispose();source.dispose();land.dispose();road.dispose();gravel.dispose(false,true);soil.dispose(false,true);for(const {wall} of walls)wall.dispose();mat.dispose();}};
 }
 const api={layout,posts,soloLayout,soloPosts,crates,patrols,build};if(node)module.exports=api;else root.VoidVillageArena=api;
})(globalThis);
