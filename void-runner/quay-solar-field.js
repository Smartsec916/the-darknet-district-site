/* The outer slopes, tree stands and off-grid maintenance site beside the causeway. */
(function(root){
 'use strict';
 function build(route,{practical,groundCover,basin,shaped,B,scene,world,material,box,lamp,sign,rand,steel,dark,concrete,asphalt,amber,glass,grain}){
  const rock=material('coastal-basalt','#827d77',.97),needles=material('wind-pine','#38554b',.93),
   bark=material('pine-bark','#665548',.95),panel=material('pv-cells','#264979',.32,.29),grid=material('cell-contacts','#697c91',.56,.36);
  rock.albedoTexture=groundCover('coastal-mineral-grains',true);
  const cells=new B.DynamicTexture('monocrystalline-cell-laminate',{width:512,height:256},scene,true),cx=cells.getContext();
  cx.fillStyle='#454d52';cx.fillRect(0,0,512,256);
  for(let j=0;j<4;j++)for(let i=0;i<12;i++){
   const x=1+i*42.5,y=1+j*63.8,w=40.5,h=61.6,k=4;
   const grad=cx.createLinearGradient(x,y,x+w,y+h);grad.addColorStop(0,'#536985');grad.addColorStop(1,'#283b55');cx.fillStyle=grad;
   cx.beginPath();cx.moveTo(x+k,y);for(const [dx,dy] of [[w-k,0],[w,k],[w,h-k],[w-k,h],[k,h],[0,h-k],[0,k]])cx.lineTo(x+dx,y+dy);
   cx.closePath();cx.fill();cx.fillStyle='#8f9eab';for(const dx of [.28,.72])cx.fillRect(x+w*dx,y+1,.8,h-2);
   cx.fillStyle='rgba(173,195,207,.32)';for(let dy=4;dy<h-2;dy+=3)cx.fillRect(x+2,y+dy,w-4,.6);
  }
  cells.update();cells.anisotropicFilteringLevel=4;panel.albedoTexture=cells;panel.albedoColor=B.Color3.FromHexString('#bac9d6').toLinearSpace();
  world.onDisposeObservable.addOnce(()=>cells.dispose());
  const baseLateral=[...Array.from({length:28},(_,i)=>(i-28)*16),-13,-10,0,10,13,...Array.from({length:28},(_,i)=>(i+1)*16)];
  for(let s0=2672;s0<5232;s0+=128){
   const fine=s0>=3696&&s0<=4208,lateral=fine?[...baseLateral.filter(x=>x<64),...Array.from({length:89},(_,j)=>64+4*j),432,448]:baseLateral,rows=fine?32:8;
   const mesh=new B.Mesh('west-coastal-relief',scene),pos=[],indices=[],colors=[],uv=[],segments=lateral.length-1;
   for(let i=0;i<=rows;i++)for(let j=0;j<=segments;j++){
    const s=s0+128*i/rows,side=lateral[j],p=route.at(s,side),y=route.height(s,side);pos.push(p.x,y,p.z);uv.push(s/5,side/5);
    const v=.71+.12*Math.sin(s*.048+side*.083)+.07*Math.sin(s*.111-side*.13);
    const upland=Math.min(1,Math.max(0,(y-8)/27)),sand=Math.min(1,Math.max(0,(-y-24)/15));
    colors.push(v*(.91-.23*upland+.28*sand),v*(.94-.07*upland+.09*sand),v*(.78+.09*upland-.06*sand),1);
    if(i&&j){const k=i*(segments+1)+j;indices.push(k-segments-2,k-1,k,k-segments-2,k,k-segments-1);}
   }
   const vd=new B.VertexData();vd.positions=pos;vd.indices=indices;vd.colors=colors;vd.uvs=uv;vd.normals=[];
   B.VertexData.ComputeNormals(pos,indices,vd.normals);if(vd.normals[1]<0)for(let k=0;k<vd.normals.length;k++)vd.normals[k]*=-1;
   vd.applyToMesh(mesh);rock.backFaceCulling=false;mesh.material=rock;mesh.parent=world;mesh.isPickable=false;
  }
  const spray=new B.DynamicTexture('pine-needle-spray',128,scene,true),brush=spray.getContext();
  brush.clearRect(0,0,128,128);
  function twig(x,y,tx,ty,color,width){brush.strokeStyle=color;brush.lineWidth=width;brush.beginPath();brush.moveTo(x,y);brush.lineTo(tx,ty);brush.stroke();}
  twig(64,4,64,124,'#95967a',3);
  for(let i=0;i<25;i++)for(const side of [-1,1]){
   const y=9+i*4.4,reach=(1-i/27)*(29+rand()*22),endX=64+side*reach,endY=y+14;
   twig(64,y,endX,endY,'#79906f',2);
   for(let j=0;j<15;j++){const t=j/15,x=64+side*reach*t,v=y+14*t;
    twig(x,v,x+side*(5+rand()*7),v+5+rand()*9,rand()>.5?'#b1c59d':'#809779',1.7);}
  }
  spray.hasAlpha=true;spray.update();needles.albedoTexture=spray;needles.transparencyMode=B.PBRMaterial.PBRMATERIAL_ALPHATEST;needles.alphaCutOff=.22;
  needles.albedoColor=B.Color3.FromHexString('#81997b').toLinearSpace();
  world.onDisposeObservable.addOnce(()=>spray.dispose());
  // Keep all nearby crowns. Outside the clearing, stagger thinning across
  // a broad depth band instead of dropping whole stands at a cell boundary.
  const woods=[];
  function grove(mesh,matrices){
   const source=new Float32Array(matrices),live=source.slice();
   mesh.thinInstanceSetBuffer('matrix',live,16,false);
   woods.push({mesh,source,live});
  }
  let lastX=Infinity,lastZ=Infinity;
  const density=scene.onBeforeRenderObservable.add(()=>{
   const cam=scene.activeCamera?.globalPosition;
   if(!cam||Math.hypot(lastX-cam.x,lastZ-cam.z)<12)return;
   lastX=cam.x;lastZ=cam.z;
   const r=root.VoidGraphics?.quality==='low'?100:175;
   for(const {mesh,source:m,live} of woods){
    let n=0;
    for(let i=0;i<m.length;i+=16){
     const dx=m[i+12]-lastX,dz=m[i+14]-lastZ,dist2=dx*dx+dz*dz;
     const limit=r+((i/16*137)%251);
     if(dist2>limit*limit&&i%(16*7)!==0)continue;
     for(let k=0;k<16;k++)live[n++]=m[i+k];
    }
    mesh.thinInstanceCount=n/16;
    if(n)mesh.thinInstanceBufferUpdated('matrix');
   }
  });
  world.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(density));
  // Cluster wind-shaped evergreens on both shoulders. Each stand shares one mesh and its transforms.
  for(let s0=2848;s0<5104;s0+=128){
   const placements=[];
   for(let i=0;i<245;i++){
    const s=s0+rand()*128,side=(rand()<.5?-1:1)*(20+rand()*342),y=route.height(s,side);
    const byTrail=side>80&&s>3850&&s<4065;
    if(y<(byTrail?-31:2)||y>94||(s>3720&&s<4320&&Math.abs(side)<105)||
     (byTrail&&(route.lakeRadius(s,side)<1.2||route.pathDistance(s,side)<5)))continue;
    const p=route.at(s,side),size=.57+rand()*.8;
    placements.push(...B.Matrix.Compose(new B.Vector3(size*(.72+rand()*.4),size,size),B.Quaternion.FromEulerAngles(0,rand()*6.28,0),new B.Vector3(p.x,y-.8,p.z)).m);
   }
   // Denser mixed-age groves around the walking trail, with clearings at the rack and beach.
   if(s0>=3744&&s0<4128)for(let i=0;i<460;i++){
    const s=s0+rand()*128,side=94+rand()*278,y=route.height(s,side);
    if(s<3845||s>4068||y<-26||route.lakeRadius(s,side)<1.17||route.pathDistance(s,side)<5)continue;
    const p=route.at(s,side),scale=.42+rand()**1.7*1.15;
    placements.push(...B.Matrix.Compose(new B.Vector3(scale*.9,scale,scale),B.Quaternion.FromEulerAngles((rand()-.5)*.1,rand()*6.28,0),new B.Vector3(p.x,y-.4,p.z)).m);
   }
   if(!placements.length)continue;
   const parts=[],trunk=B.MeshBuilder.CreateCylinder('pine-trunk',{height:9,diameterTop:.19,diameterBottom:.67,tessellation:7},scene);
   trunk.setVerticesData(B.VertexBuffer.ColorKind,new Float32Array(trunk.getTotalVertices()*4).fill(1));trunk.position.y=4.5;trunk.material=bark;parts.push(trunk);
   // Individual drooping sprays leave gaps and an irregular silhouette between whorls.
   const xyz=[],faces=[],tints=[],sprayUV=[];
   for(let layer=0;layer<10;layer++)for(let sprig=0;sprig<8;sprig++){
    const a=sprig*Math.PI/4+layer*2.4+rand()*.28,c=Math.cos(a),v=Math.sin(a),reach=(3-layer*.25)*(.65+rand()*.55);
    const y=2+layer*.73+rand()*.55,breadth=reach*.34,base=xyz.length/3,lean=.039*y;
    for(const [dist,side,rise] of [[.06,0,.65],[reach*.58,-breadth,0],[reach,0,-.34],[reach*.58,breadth,0],[reach*.42,0,.62]]){
     xyz.push(lean+c*dist-v*side,y+rise,v*dist+c*side);
     const shade=.46+layer*.025+rand()*.29;tints.push(shade*.87,shade,shade*.92,1);
    }
    sprayUV.push(.5,1,0,.48,.5,0,1,.48,.5,.57);
    for(const k of [0,1,4,1,2,4,2,3,4,3,0,4])faces.push(base+k);
   }
   const foliage=new B.Mesh('conifer-sprays',scene),data=new B.VertexData();data.positions=xyz;data.uvs=sprayUV;data.indices=faces;data.colors=tints;data.normals=[];B.VertexData.ComputeNormals(xyz,faces,data.normals);
   data.applyToMesh(foliage);needles.backFaceCulling=false;foliage.material=needles;parts.push(foliage);
   const stand=B.Mesh.MergeMeshes(parts,true,true,undefined,false,true);stand.name='west-highland-pines';stand.parent=world;stand.isPickable=false;
   grove(stand,placements);
  }
  // Wind-pruned coastal alder: a leaning forked trunk and loose sprays of individual leaves.
  const alderLeaf=material('alder-leaves','#648457',.87);alderLeaf.backFaceCulling=false;
  for(let variety=0;variety<3;variety++){
   const parts=[],verts=[],faces=[],tints=[];
   function branch(from,to,r){
    const axis=to.subtract(from),stem=B.MeshBuilder.CreateCylinder('alder-limb',{height:axis.length(),diameterBottom:2*r,diameterTop:r,tessellation:6},scene);
    stem.material=bark;stem.position.copyFrom(B.Vector3.Center(from,to));stem.rotationQuaternion=B.Quaternion.FromUnitVectorsToRef(B.Axis.Y,axis.normalize(),new B.Quaternion());
    stem.setVerticesData(B.VertexBuffer.ColorKind,new Float32Array(stem.getTotalVertices()*4).fill(1));parts.push(stem);
   }
   const fork=new B.Vector3(.32,2.65,0);branch(B.Vector3.Zero(),fork,.24);
   for(let arm=0;arm<14;arm++){
    const a=arm*2.4+variety,reach=1+rand()*2.1;
    const tip=new B.Vector3(.75+Math.cos(a)*reach,3.6+rand()*2.9,Math.sin(a)*reach);
    branch(fork,tip,.11);
    for(let leaf=0;leaf<94;leaf++){
     const theta=rand()*Math.PI*2,lat=rand()*2-1,r=Math.sqrt(1-lat*lat)*rand()**.32;
     const x=tip.x+Math.cos(theta)*r*1.45,y=tip.y+lat*1.12,z=tip.z+Math.sin(theta)*r*1.22,w=.12+rand()*.14,k=verts.length/3;
     verts.push(x-w,y,z,x,y+.19,z-w,x+w,y+.07,z,x+.02,y-.16,z+w);faces.push(k,k+1,k+2,k,k+2,k+3);
     const shade=.62+.36*rand();for(let j=0;j<4;j++)tints.push(shade*.93,shade,shade*.76,1);
    }
   }
   const canopy=new B.Mesh('alder-canopy',scene),vd=new B.VertexData();vd.positions=verts;vd.uvs=new Float32Array(verts.length/3*2);vd.indices=faces;vd.colors=tints;vd.normals=[];B.VertexData.ComputeNormals(verts,faces,vd.normals);vd.applyToMesh(canopy);canopy.material=alderLeaf;parts.push(canopy);
   const tree=B.Mesh.MergeMeshes(parts,true,true,undefined,false,true);tree.name='coastal-alder';tree.parent=world;tree.isPickable=false;
   const matrices=[];
   for(let k=0;k<170;k++){
    const s=3840+rand()*245,b=84+rand()*264;
    if(route.lakeRadius(s,b)<1.22||route.pathDistance(s,b)<4.7)continue;
    const y=route.height(s,b);if(y<-26)continue;
    const p=route.at(s,b),size=.46+rand()*.87;
    matrices.push(...B.Matrix.Compose(new B.Vector3(size,size*(.8+rand()*.4),size),B.Quaternion.FromEulerAngles(0,rand()*6.28,0),new B.Vector3(p.x,y-.2,p.z)).m);
   }
   grove(tree,matrices);
  }
  const at=route.at,lot=route.lots;
  const trailMat=material('forest-duff','#d2b087',.94);trailMat.albedoTexture=groundCover('pine-duff-and-gravel');
  // Terrain UVs cover many tiles. DynamicTexture clamps by default.
  rock.albedoTexture.wrapU=rock.albedoTexture.wrapV=B.Texture.WRAP_ADDRESSMODE;
  trailMat.albedoTexture.wrapU=trailMat.albedoTexture.wrapV=B.Texture.WRAP_ADDRESSMODE;
  // The trail and rest bays follow the existing survey and walkable corridor.
  // A separate seed keeps the road, traffic and worker placements unchanged.
  let seed=847318;
  const wild=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const low=root.VoidGraphics?.quality==='low';
  const duff=trailMat.albedoTexture.getContext();
  for(let i=0;i<1900;i++){
   const x=512*wild(),y=512*wild(),r=wild(),angle=6.28*wild();
   duff.fillStyle=r>.75?'#796348':'#a38a62';
   duff.beginPath();duff.ellipse(x,y,1+7*r,.42+1.05*r,angle,0,Math.PI*2);duff.fill();
  }
  trailMat.albedoTexture.update();
  const cedar=material('split-cedar','#a5744d',.82);
  for(const side of [-1,1]){
   const s=3960+side*68.5,b=210,p=at(s,b),y=route.height(s,b);
   for(const z of [-.86,.86]){
    for(const x of [-.2,.2])box(rock,p.x+x,y+.12,p.z+z,.16,.53,.26);
    box(steel,p.x,y+.39,p.z+z,.68,.085,.09);
    box(steel,p.x-side*.31,y+.7,p.z+z,.065,.84,.09,0,side*.14);
   }
   for(let k=0;k<5;k++)box(cedar,p.x+(k-2)*.123,y+.456,p.z,.11,.066,2.56);
   for(let k=0;k<3;k++)box(cedar,p.x-side*(.245+k*.024),y+.7+k*.16,p.z,.065,.14,2.56,0,side*.14);
   const marker=at(s,212.3);
   box(bark,marker.x,y+.38,marker.z,.17,.86,.17);
   box(amber,marker.x,y+.74,marker.z,.18,.085,.18);
   box(steel,marker.x,y+.85,marker.z,.26,.09,.26);
   practical(marker.x,y+.92,marker.z,'#ffce91',45);
  }
  // Pinnate understory in irregular colonies. One reusable folded frond rosette per variety.
  const green=material('lady-fern','#94ad65',.89);green.backFaceCulling=false;
  const breeze=[];
  for(let species=0;species<(low?1:2);species++){
   const v=[],f=[],color=[],placements=[];
   for(let k=0;k<7;k++){
    const a=k*2.4,c=Math.cos(a),d=Math.sin(a),l=.5+.45*wild(),rise=.23+.24*wild();
    const point=(u,w=0,up=0)=>{
     v.push(l*u*c-w*d,u*rise+.19*Math.sin(Math.PI*u)+up,l*u*d+w*c);
     const shade=.45+.47*u;color.push(shade*(species?.86:1.1),shade,shade*.95,1);
    };
    for(let j=0;j<7;j++){
     const u=j/7,o=v.length/3;
     point(u,-.008);point(u,.008);point(u+.15,.004);point(u+.15,-.004);
     f.push(o,o+1,o+2,o,o+2,o+3);
     for(const h of [-1,1]){
      const w=h*(.04+.092*Math.sin(u*3)),i=v.length/3;
      point(u);point(u+.06,w*.65,.035);point(u+.21,w,.016);point(u+.12,0);
      f.push(i,i+1,i+2,i,i+2,i+3);
     }
    }
   }
   for(const path of route.trails.slice(0,3))for(let j=1;j<path.length;j++){
    const [s,b]=path[j-1],[endS,endB]=path[j],ds=endS-s,db=endB-b,n=Math.hypot(ds,db);
    for(let i=wild()*3;i<n;i+=1.6+wild()*3.6){
     const off=(wild()>.5?1:-1)*(2.6+wild()*1.7),u=s+(ds*i-db*off)/n,w=b+(db*i+ds*off)/n;
     if(w<88||w>334||route.lakeRadius(u,w)<1.06||route.pathDistance(u,w)<2.4||Math.abs(w-210)<3)continue;
     const p=at(u,w),size=.43+wild()*.93;
     placements.push(...B.Matrix.Compose(new B.Vector3(size,size*(species?1.45:1),size),B.Quaternion.FromEulerAngles(0,6.28*wild(),0),new B.Vector3(p.x,route.height(u,w)-.06,p.z)).m);
    }
   }
   const fern=new B.Mesh('understory-'+species,scene),vd=new B.VertexData();
   vd.positions=v;vd.indices=f;vd.colors=color;vd.normals=[];B.VertexData.ComputeNormals(v,f,vd.normals);
   vd.applyToMesh(fern);fern.parent=world;fern.isPickable=false;fern.material=green;
   const matrices=new Float32Array(placements);
   fern.thinInstanceSetBuffer('matrix',matrices,16,false);
   breeze.push({fern,matrices});
  }
  let gustAt=0;
  const wind=scene.onBeforeRenderObservable.add(()=>{
   const t=performance.now()/1000;if(t<gustAt)return;gustAt=t+(low?.125:.067);
   const camera=scene.activeCamera?.globalPosition;
   if(!camera||camera.z<50||camera.z>380)return;
   for(const {fern,matrices:m} of breeze){
    for(let i=0;i<m.length;i+=16)m[i+4]=.075*Math.sin(2.17*t+.38*m[i+12]+.12*m[i+14])*(.73+.27*Math.sin(t*.7));
    fern.thinInstanceBufferUpdated('matrix');
   }
  });
  world.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(wind));
  function tread(path){
   const positions=[],indices=[],uv=[],colors=[],loop=path[0][0]===path.at(-1)[0]&&path[0][1]===path.at(-1)[1];
   // Shared rings across bends avoid seams and overlapping quads at every turn.
   const stations=[];let length=0;
   for(let k=1;k<path.length;k++){
    const [a,b]=path[k-1],ds=path[k][0]-a,db=path[k][1]-b,seg=Math.hypot(ds,db);
    const steps=Math.ceil(seg/.88);
    for(let i=0;i<steps;i++)stations.push([a+ds*i/steps,b+db*i/steps,length+seg*i/steps]);
    length+=seg;
   }
   stations.push([...path.at(-1),length]);
   stations.forEach(([s,b,d],i)=>{
    const prev=stations[i-1]||(loop?stations.at(-2):stations[0]),next=stations[i+1]||(loop?stations[1]:stations.at(-1));
    const ds=next[0]-prev[0],db=next[1]-prev[1],seg=Math.hypot(ds,db);
    const width=2.1+.21*Math.sin(s*.6+b*.27)+.09*Math.sin(.81*b);
    for(const sign of [-1,-.83,-.38,0,.38,.83,1]){
     const u=s-sign*db/seg*width,v=b+sign*ds/seg*width,p=at(u,v);
     const edge=Math.abs(sign),ruts=Math.abs(edge-.38)<.05;
     positions.push(p.x,route.height(u,v)+.105-.044*edge-(ruts?.026:0),p.z);
     uv.push(sign*.81,d/2.6);
     const light=(.96-.47*edge**4)*(1+.11*Math.sin(u*1.7+v*.64));
     colors.push(light,light*(ruts?.89:.97),light*.83,1);
    }
    if(i)for(let lane=0;lane<6;lane++){const j=positions.length/3-7+lane;indices.push(j-7,j,j-6,j-6,j,j+1);}
   });
   const mesh=new B.Mesh('forest-footpath',scene),vd=new B.VertexData();vd.positions=positions;vd.indices=indices;vd.uvs=uv;vd.colors=colors;vd.normals=[];B.VertexData.ComputeNormals(positions,indices,vd.normals);
   if(vd.normals[1]<0){for(let j=0;j<indices.length;j+=3)[indices[j+1],indices[j+2]]=[indices[j+2],indices[j+1]];B.VertexData.ComputeNormals(positions,indices,vd.normals);}
   vd.applyToMesh(mesh);
   mesh.parent=world;mesh.material=trailMat;trailMat.backFaceCulling=false;mesh.isPickable=false;
  }
  route.trails.forEach(tread);
  for(const path of route.trails){let since=36;
   for(let i=1;i<path.length;i++){
    const [s,b]=path[i],[a,c]=path[i-1],length=Math.hypot(s-a,b-c);since+=length;if(since<31)continue;since=0;
    const u=s-(b-c)*3.2/length,v=b+(s-a)*3.2/length,p=at(u,v),y=route.height(u,v);if(Math.hypot(u-4020,v-27)<7){since=31;continue;}   // never in front of the rail entrance's mouth
    box(dark,p.x,y+.38,p.z,.20,.76,.20);box(amber,p.x,y+.69,p.z,.18,.08,.22);box(steel,p.x,y+.8,p.z,.28,.11,.28);practical(p.x,y+.92,p.z);
   }
  }
  const lake=route.pool,center=at(lake.s,lake.side);
  basin('forest-lake',center.x,lake.water,center.z,2*lake.rx,2*lake.rz,true);
  const stones=B.MeshBuilder.CreateIcoSphere('shore-basalt', {radius:1,subdivisions:1,flat:false},scene);
  stones.parent=world;stones.material=rock;const stonesAt=[],grassAt=[];
  const reed=new B.Mesh('shore-sedges',scene),leafVerts=[],leafIndices=[];
  for(let k=0;k<16;k++){const angle=k*2.4,w=.035+rand()*.06,l=.3+rand()*.78,dx=Math.cos(angle),dz=Math.sin(angle),i=leafVerts.length/3;
   leafVerts.push(-dz*w,0,dx*w,dz*w,0,-dx*w,dx*.21+dz*w,l*.68,dz*.21-dx*w,dx*.21-dz*w,l*.68,dz*.21+dx*w,dx*.42,l,dz*.42);
   leafIndices.push(i,i+1,i+2,i,i+2,i+3,i+3,i+2,i+4);
  }
  const rv=new B.VertexData();rv.positions=leafVerts;rv.indices=leafIndices;rv.normals=[];B.VertexData.ComputeNormals(leafVerts,leafIndices,rv.normals);rv.applyToMesh(reed);
  reed.parent=world;reed.material=material('shore-grass','#657b4c',.91);reed.material.backFaceCulling=false;reed.isPickable=stones.isPickable=false;
  for(let i=0;i<1550;i++){
   const a=rand()*Math.PI*2,r=1.02+rand()*.25,beach=i%3===0;
   const s=beach?3895+rand()*120:lake.s+Math.cos(a)*lake.rx*r,b=beach?368+rand()*44:lake.side+Math.sin(a)*lake.rz*r;
   if(route.pathDistance(s,b)<2.7)continue;
   const p=at(s,b),y=route.height(s,b),size=.15+rand()**3*(beach?1.45:.86),stone=beach||i%5===0;
   (stone?stonesAt:grassAt).push(...B.Matrix.Compose(stone?new B.Vector3(size*1.4,size*.57,size):new B.Vector3(.8,1,.8),
    B.Quaternion.FromEulerAngles(0,rand()*6.28,0),new B.Vector3(p.x,y-.07,p.z)).m);
  }
  stones.thinInstanceSetBuffer('matrix',new Float32Array(stonesAt),16,true);
  reed.thinInstanceSetBuffer('matrix',new Float32Array(grassAt),16,true);
  // Follow the actual tide contour so breakers meet the sand as the coastline bends.
  const surfPos=[],surfUv=[],surfIndices=[];
  for(let s=3820;s<=4100;s+=2){
   let dry=340,wet=446;for(let i=0;i<13;i++){const mid=(dry+wet)/2;if(route.height(s,mid)>-42.7)dry=mid;else wet=mid;}
   for(const width of [-.22,6]){const p=at(s,wet+width);surfPos.push(p.x,-42.65,p.z);surfUv.push(s,width);}
   const j=surfPos.length/3-2;if(j)surfIndices.push(j-2,j-1,j,j,j-1,j+1);
  }
  const surf=new B.Mesh('beach-swash',scene),surfData=new B.VertexData();surfData.positions=surfPos;surfData.indices=surfIndices;surfData.uvs=surfUv;surfData.applyToMesh(surf);surf.parent=world;surf.isPickable=false;
  const foam=new B.ShaderMaterial('breaking-wave-foam',scene,{
   vertexSource:'precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 worldViewProjection;varying vec2 q;void main(){q=uv;gl_Position=worldViewProjection*vec4(position,1.);}',
   fragmentSource:'precision highp float;varying vec2 q;uniform float t;void main(){float rip=sin(q.x*.17+t*.4)+.4*sin(q.x*.81-q.y*.39);float band=sin(q.y*1.8+t*1.15+rip);float lace=.5+.5*sin(q.x*2.+rip*5.+q.y*3.);float opacity=smoothstep(.5,.99,band)*(.16+.3*lace)*(1.-smoothstep(.2,6.,q.y));gl_FragColor=vec4(.57,.66,.66,opacity);}'},
   {attributes:['position','uv'],uniforms:['worldViewProjection','t'],needAlphaBlending:true});
  foam.backFaceCulling=false;foam.disableDepthWrite=true;surf.material=foam;
  world.onDisposeObservable.addOnce(()=>foam.dispose());
  for(const [s,b,label] of [[3930,69,'LAKE TRAIL'],[3958,164,'FISHING BANK'],[3958,260,'BEACH  ›'],[3946,53,'HIGH-SPEED RAIL  ›']]){
   const p=at(s,b+3),y=route.height(s,b+3);box(bark,p.x,y+.85,p.z,.18,1.7,.18);sign(label,p.x,y+1.6,p.z-.12,2.1,.36,0);
  }
  const rack=at(3960,163),ry=route.height(3960,163);
  for(const dx of [-1.4,1.4])box(bark,rack.x+dx,ry+.52,rack.z, .15,1.04,.18);
  for(const y of [.3,.85])box(bark,rack.x,ry+y,rack.z,3,.10,.18);
  for(let i=-2;i<=2;i++){
   const rod=B.MeshBuilder.CreateCylinder('banked-fishing-rod',{height:2.4,diameterBottom:.052,diameterTop:.012,tessellation:8},scene);
   rod.parent=world;rod.material=steel;rod.position.set(rack.x+i*.45,ry+1.17,rack.z+.2);rod.rotation.x=.23;
   box(steel,rack.x+i*.45,ry+.52,rack.z+.12,.11,.11,.09);
  }
  const bob=B.MeshBuilder.CreateSphere('line-float',{diameter:.24,segments:10},scene);
  bob.material=amber;bob.parent=world;bob.position.set(rack.x,lake.water+.12,rack.z+22);bob.setEnabled(false);
  function slab(m,s,side,y,w,h,d){const p=at(s,side);box(m,p.x,y,p.z,w,h,d);}
  for(const a of route.arrays){
   const {s,side}=a,p=at(s,side),tilt=-.21;
   for(const dx of [-3,3])box(steel,p.x+dx,.65,p.z,.16,1.30,.3);
   for(const dx of [-3,3]){
    box(steel,p.x+dx,.87,p.z-.9,.11,.12,2.25,0,0,-.54);
    box(steel,p.x+dx,.87,p.z+.9,.11,.12,2.25,0,0,.54);
   }
   box(steel,p.x,1.51,p.z,9.05,.17,4.5,0,0,tilt);box(panel,p.x,1.62,p.z,8.94,.11,4.43,0,0,tilt);
   for(let j=-4;j<=4;j++)box(grid,p.x+j,1.69,p.z,.035,.018,4.44,0,0,tilt);
   for(const dz of [-1.95,-.64,.64,1.95])box(grid,p.x,1.69-dz*Math.sin(tilt),p.z+dz*Math.cos(tilt),8.94,.02,.035);
   if(a===route.arrays[0]||a===route.arrays[3]||a===route.arrays[13]){box(steel,p.x+3.8,2.05,p.z-2.8,.13,4.1,.13);box(amber,p.x+3.8,4.13,p.z-2.8,.63,.12,.44);practical(p.x+3.8,4.0,p.z-2.8);}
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
   const p=at(h.s,h.side);
   shaped('solar-air-handler',steel,p.x,5.4,p.z,[1,1,1],[[-3,.86,.65],[-2.75,1,.79],[2.75,1,.79],[3,.86,.65]]);
   for(const side of [-1,1])for(let bay=-h.w/2+1;bay<h.w/2;bay+=2.7)
    slab(steel,h.s+bay,h.side+side*(h.d/2+.13),2.45,.14,4.76,.24);
   slab(dark,h.s+1,h.side-h.d/2-.1,1.6,2.3,3.2,.25);
   slab(amber,h.s+1,h.side-h.d/2-.24,3.45,2.4,.11,.12);
   slab(glass,h.s-3,h.side-h.d/2-.12,2.3,3.4,1.35,.2);
   slab(steel,h.s+2,h.side,5.7,3,1.3,2.7);
  }
  for(const [s,side] of [[3878,12],[3923,12],[3973,14],[4073,66],[4159,66]]){
   const p=at(s,side);lamp(p.x,p.z,0);
  }
  const signAt=at(4064,12);sign('NATURAL ORDER / SOLAR FARM',signAt.x,3,signAt.z,5,.88,-Math.PI/2);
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
  const tip=new B.Vector3(rack.x+.45,ry+2.36,rack.z+.5);
  const linePoints=Array.from({length:14},(_,i)=>B.Vector3.Lerp(tip,bob.position,i/13));
  const fishingLine=B.MeshBuilder.CreateLines('cast-monofilament',{points:linePoints,updatable:true},scene);
  fishingLine.color=new B.Color3(.45,.58,.59);fishingLine.parent=world;fishingLine.isPickable=false;fishingLine.setEnabled(false);
  const updateFloat=bite=>{foam.setFloat('t',performance.now()*.001);bob.setEnabled(Number.isFinite(bite));fishingLine.setEnabled(Number.isFinite(bite));if(Number.isFinite(bite)){const t=performance.now(),biting=t>=bite&&t<bite+3900;bob.position.y=lake.water+.12+Math.sin(t*(biting?.015:.002))*(biting?.16:.045);for(let i=0;i<linePoints.length;i++){const f=i/(linePoints.length-1);linePoints[i].y=tip.y*(1-f)+bob.position.y*f-.55*Math.sin(f*Math.PI);}B.MeshBuilder.CreateLines('cast-monofilament',{points:linePoints,instance:fishingLine},scene);}};
  world.onDisposeObservable.addOnce(()=>{for(const value of containers.values())value.then(c=>c.dispose()).catch(()=>{});});
  return updateFloat;
 }
 root.VoidQuaySolarField={build};
})(globalThis);
