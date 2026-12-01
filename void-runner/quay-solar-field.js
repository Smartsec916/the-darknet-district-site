/* The outer slopes, tree stands and off-grid maintenance site beside the causeway. */
(function(root){
 'use strict';
 function build(route,{B,scene,world,material,box,lamp,sign,rand,steel,dark,concrete,asphalt,amber,glass,grain}){
  const rock=material('coastal-basalt','#827d77',.97),needles=material('wind-pine','#38554b',.93),
   bark=material('pine-bark','#665548',.95),panel=material('pv-cells','#264979',.32,.29),grid=material('cell-contacts','#697c91',.56,.36);
  rock.albedoTexture=grain;
  const lateral=[...Array.from({length:28},(_,i)=>(i-28)*16),-13,-10,0,10,13,...Array.from({length:28},(_,i)=>(i+1)*16)];
  for(let s0=2672;s0<5232;s0+=128){
   const mesh=new B.Mesh('west-coastal-relief',scene),pos=[],indices=[],colors=[],uv=[],segments=lateral.length-1;
   for(let i=0;i<=8;i++)for(let j=0;j<=segments;j++){
    const s=s0+16*i,side=lateral[j],p=route.at(s,side),y=route.height(s,side);pos.push(p.x,y,p.z);uv.push(s/5,side/5);
    const v=.71+.12*Math.sin(s*.048+side*.083)+.07*Math.sin(s*.111-side*.13);
    colors.push(v*(y>20?.78:.96),v*(y>20?.89:.94),v*.84,1);
    if(i&&j){const k=i*(segments+1)+j;indices.push(k-segments-2,k-1,k,k-segments-2,k,k-segments-1);}
   }
   const vd=new B.VertexData();vd.positions=pos;vd.indices=indices;vd.colors=colors;vd.uvs=uv;vd.normals=[];
   B.VertexData.ComputeNormals(pos,indices,vd.normals);if(vd.normals[1]<0)for(let k=0;k<vd.normals.length;k++)vd.normals[k]*=-1;
   vd.applyToMesh(mesh);rock.backFaceCulling=false;mesh.material=rock;mesh.parent=world;mesh.isPickable=false;
  }
  // Cluster wind-shaped evergreens on both shoulders. Each stand shares one mesh and its transforms.
  for(let s0=2848;s0<5104;s0+=128){
   const placements=[];
   for(let i=0;i<160;i++){
    const s=s0+rand()*128,side=(rand()<.5?-1:1)*(20+rand()*243),y=route.height(s,side);
    if(y<2||y>94||(s>3720&&s<4320&&Math.abs(side)<116))continue;
    const p=route.at(s,side),size=.57+rand()*.8;
    placements.push(...B.Matrix.Compose(new B.Vector3(size*(.72+rand()*.4),size,size),B.Quaternion.FromEulerAngles(0,rand()*6.28,0),new B.Vector3(p.x,y-.8,p.z)).m);
   }
   if(!placements.length)continue;
   const parts=[],trunk=B.MeshBuilder.CreateCylinder('pine-trunk',{height:9,diameterTop:.19,diameterBottom:.67,tessellation:7},scene);
   trunk.setVerticesData(B.VertexBuffer.ColorKind,new Float32Array(trunk.getTotalVertices()*4).fill(1));trunk.position.y=4.5;trunk.material=bark;parts.push(trunk);
   // Individual drooping sprays leave gaps and an irregular silhouette between whorls.
   const xyz=[],faces=[],tints=[];
   for(let layer=0;layer<10;layer++)for(let sprig=0;sprig<8;sprig++){
    const a=sprig*Math.PI/4+layer*2.4+rand()*.28,c=Math.cos(a),v=Math.sin(a),reach=(3-layer*.25)*(.65+rand()*.55);
    const y=2+layer*.73+rand()*.55,breadth=reach*.34,base=xyz.length/3,lean=.039*y;
    for(const [dist,side,rise] of [[.06,0,.65],[reach*.58,-breadth,0],[reach,0,-.34],[reach*.58,breadth,0],[reach*.42,0,.62]]){
     xyz.push(lean+c*dist-v*side,y+rise,v*dist+c*side);
     const shade=.67+rand()*.32;tints.push(shade*.87,shade,shade*.92,1);
    }
    for(const k of [0,1,4,1,2,4,2,3,4,3,0,4])faces.push(base+k);
   }
   const foliage=new B.Mesh('conifer-sprays',scene),data=new B.VertexData();data.positions=xyz;data.uvs=new Float32Array(xyz.length/3*2);data.indices=faces;data.colors=tints;data.normals=[];B.VertexData.ComputeNormals(xyz,faces,data.normals);
   data.applyToMesh(foliage);needles.backFaceCulling=false;foliage.material=needles;parts.push(foliage);
   const stand=B.Mesh.MergeMeshes(parts,true,true,undefined,false,true);stand.name='west-highland-pines';stand.parent=world;stand.isPickable=false;
   stand.thinInstanceSetBuffer('matrix',new Float32Array(placements),16,true);
  }
  const at=route.at,lot=route.lots;
  function slab(m,s,side,y,w,h,d){const p=at(s,side);box(m,p.x,y,p.z,w,h,d);}
  for(const a of route.arrays){
   const {s,side}=a,p=at(s,side),tilt=-.21;
   for(const dx of [-3,3])box(steel,p.x+dx,.65,p.z,.16,1.30,.3);
   box(steel,p.x,1.51,p.z,9.05,.17,4.5,0,0,tilt);box(panel,p.x,1.62,p.z,8.94,.11,4.43,0,0,tilt);
   for(let j=-4;j<=4;j++)box(grid,p.x+j,1.69,p.z,.035,.018,4.44,0,0,tilt);
   for(const dz of [-1.95,-.64,.64,1.95])box(grid,p.x,1.69-dz*Math.sin(tilt),p.z+dz*Math.cos(tilt),8.94,.02,.035);
   slab(dark,s-3.6,side-2,1.15,1.1,1.14,.65);
   slab(steel,s-3.6,side-2.35,1.16,.92,.93,.035);
   slab(glass,s-3.6,side-2.38,1.36,.52,.24,.03);
   slab(amber,s-3.9,side-2.4,1.4,.04,.13,.025);
  }
  // A paved shoulder connects the field and lot to the westbound lane.
  slab(asphalt,(lot.s0+lot.s1)/2,(lot.left+lot.right)/2,-.08,lot.s1-lot.s0,.16,lot.right-lot.left);
  slab(asphalt,4120,10,-.08,72,.16,12);
  const bays=route.parking,paint=material('truck-bay-paint','#e3cf98',.81);
  function stripe(a,b,width){
   const dx=b.x-a.x,dz=b.z-a.z;
   box(paint,(a.x+b.x)/2,.022,(a.z+b.z)/2,width,.025,Math.hypot(dx,dz),Math.atan2(dx,dz));
  }
  for(const s of bays.boundaries)stripe(bays.point(s,-bays.length/2),bays.point(s,bays.length/2),.19);
  // Both aisles flow west; the open apron at the west end leads back to the highway.
  for(const side of [21,57])for(const s of [4090,4134]){
   const tip=at(s+3,side);stripe(at(s-3,side),tip,.28);
   for(const n of [-1,1])stripe(at(s+.7,side+n*1.25),tip,.24);
  }
  for(const h of route.buildings){
   slab(concrete,h.s,h.side,2.45,h.w,4.9,h.d);slab(steel,h.s,h.side,5.0,h.w+.8,.35,h.d+.8);
   slab(dark,h.s+1,h.side-h.d/2-.1,1.6,2.3,3.2,.25);
   slab(amber,h.s+1,h.side-h.d/2-.24,3.45,2.4,.11,.12);
   slab(glass,h.s-3,h.side-h.d/2-.12,2.3,3.4,1.35,.2);
   slab(steel,h.s+2,h.side,5.7,3,1.3,2.7);
  }
  for(const [s,side] of [[3878,12],[3923,12],[3973,14],[4073,66],[4159,66]]){
   const p=at(s,side);lamp(p.x,p.z,0);
  }
  const signAt=at(4064,12);sign('SERVICE PARKING',signAt.x,3,signAt.z,5,.88,-Math.PI/2);
  box(steel,signAt.x,1.28,signAt.z,.15,2.56,.15);
  // Use the shipped skinned maintenance figures and their authored looping work clips.
  const containers=new Map();
  for(const [index,worker] of route.crew.entries()){
   const {model}=worker;
   if(!containers.has(model))containers.set(model,root.VoidAssets.loadContainer({src:'assets/models/crowd/'+model+'.glb'},scene,undefined,'solar-'+model));
   containers.get(model).then(container=>{
    if(world.isDisposed())return;
    const anchor=new B.TransformNode('solar-technician-'+index,scene),p=at(worker.s,worker.side);anchor.parent=world;anchor.position.set(p.x,-.12,p.z);
    const actor=container.instantiateModelsToScene(n=>'solar-tech-'+index+'-'+n,false);
    for(const node of actor.rootNodes)node.parent=anchor;root.VoidAssets.ownInstance(actor,anchor);
    const work=actor.animationGroups.find(g=>/(^|[-_| ])work$/i.test(g.name));
    if(work){work.start(true,.88+index*.095);work.goToFrame(work.from+(work.to-work.from)*index*.28);}
   }).catch(error=>console.warn('[solar field] worker model',error.message));
  }
  world.onDisposeObservable.addOnce(()=>{for(const value of containers.values())value.then(c=>c.dispose()).catch(()=>{});});
 }
 root.VoidQuaySolarField={build};
})(globalThis);
