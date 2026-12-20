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
   stand.thinInstanceSetBuffer('matrix',new Float32Array(placements),16,true);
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
   tree.thinInstanceSetBuffer('matrix',new Float32Array(matrices),16,true);
  }
  const at=route.at,lot=route.lots;
  const trailMat=material('forest-duff','#ba9c78',.94);trailMat.albedoTexture=groundCover('pine-duff-and-gravel');
  function tread(path){
   const positions=[],indices=[],uv=[],colors=[];let length=0;
   for(let k=1;k<path.length;k++){
    const [s0,b0]=path[k-1],[s1,b1]=path[k],ds=s1-s0,db=b1-b0,seg=Math.hypot(ds,db),steps=Math.ceil(seg/1.25);
    for(let i=0;i<=steps;i++){const t=i/steps,s=s0+t*ds,b=b0+t*db;
     for(const sign of [-1,-.83,.83,1]){
      const width=2.25+.23*Math.sin(s*.6+b*.27),u=s-sign*db/seg*width,v=b+sign*ds/seg*width,p=at(u,v);
      positions.push(p.x,route.height(u,v)+.085,p.z);uv.push(sign,(length+t*seg)/3);const edge=Math.abs(sign)===1?.53:.88;colors.push(edge,edge*.96,edge*.88,1);
     }
     if(i){for(let lane=0;lane<3;lane++){const j=positions.length/3-4+lane;indices.push(j-4,j,j-3,j-3,j,j+1);}}
    }length+=seg;
   }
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
   if(route.pathDistance(s,b)<2.7||Math.abs(s-route.dock.s)<route.dock.width/2+1&&b>=route.dock.start-1&&b<=route.dock.end+1)continue;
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
  for(const [s,b,label] of [[3930,69,'LAKE TRAIL'],[3958,164,'FISHING DOCK'],[3958,260,'BEACH  ›'],[3946,53,'HIGH-SPEED RAIL  ›']]){
   const p=at(s,b+3),y=route.height(s,b+3);box(bark,p.x,y+.85,p.z,.18,1.7,.18);sign(label,p.x,y+1.6,p.z-.12,2.1,.36,0);
  }
  const dock=route.dock,wood=material('lake-pier-planks','#ac8560',.91),beams=material('lake-pier-timber','#715642',.97);
  wood.albedoTexture=grain;
  for(let n=dock.start+.2;n<dock.end;n+=.4){
   const p=at(dock.s,n),y=dock.floor(n),tilt=-Math.atan2(dock.floor(n+.2)-dock.floor(n-.2),.4);
   box(wood,p.x,y-.055,p.z,dock.width,.11,.388,0,0,tilt);
  }
  for(let n=dock.start+1;n<dock.end;n+=3)for(const offset of [-1.34,1.34]){
   const p=at(dock.s+offset,n),surface=dock.floor(n),bed=route.height(dock.s+offset,n)-.55;
   box(beams,p.x,(surface+bed)/2-.08,p.z,.22,surface-bed,.22);
  }
  for(let n=dock.start+.5;n<dock.end;n++)for(const offset of [-1.25,1.25]){
   const p=at(dock.s+offset,n),rise=dock.floor(n+.5)-dock.floor(n-.5);
   box(beams,p.x,dock.floor(n)-.16,p.z,.14,.21,Math.hypot(1,rise)+.02,0,0,-Math.atan(rise));
  }
  // A side bench leaves the lake-facing end clear for casting.
  for(const side of [dock.landing,dock.end-1]){
   const p=at(dock.s-1.55,side);
   box(beams,p.x,dock.top+.36,p.z,.16,.72,.16);
   box(amber,p.x,dock.top+.78,p.z,.19,.13,.19);
   practical(p.x,dock.top+.9,p.z);
  }
  const bench=at(dock.s+1.05,dock.end-2.6);
  for(const dz of [-.68,.68])box(beams,bench.x,dock.top+.2,bench.z+dz,.37,.4,.13);
  box(wood,bench.x,dock.top+.46,bench.z,.52,.12,1.85);
  box(wood,bench.x-.22,dock.top+.75,bench.z,.1,.48,1.85);
  const rack=dock.rack,ry=dock.floor(dock.landing-2);
  box(wood,rack.x-.04,ry+.07,rack.z,.34,.07,1.36);
  box(wood,rack.x+.1,ry+1.12,rack.z,.1,.08,1.36);
  box(wood,rack.x+.1,ry+.5,rack.z,.06,.06,1.3);
  for(const dz of [-.64,.64])box(wood,rack.x+.1,ry+.62,rack.z+dz,.09,1.24,.09);
  for(const dz of [-.21,.21])box(wood,rack.x+.04,ry+1.12,rack.z+dz,.16,.05,.04);
  const rackRods=[-.42,0,.42].map((dz,i)=>{
   const rod=new B.TransformNode('lake-rack-rod-'+i,scene);rod.parent=world;
   rod.position.set(rack.x-.06,ry+.09,rack.z+dz);rod.rotation.set(.07*Math.sin(i*.9-.9),i*.9-.9,-.07*Math.cos(i*.9-.9));
   function part(name,options,y,z,mat){
    const mesh=B.MeshBuilder.CreateCylinder('lake-rack-'+name,options,scene);
    mesh.parent=rod;mesh.position.set(0,y,z);mesh.material=mat;mesh.isPickable=false;return mesh;
   }
   part('shaft',{diameterTop:.01,diameterBottom:.028,height:2.7,tessellation:6},1.35,0,steel);
   part('grip',{diameter:.042,height:.42,tessellation:8},.2,0,dark);
   part('reel',{diameter:.07,height:.045,tessellation:10},.5,.055,steel).rotation.x=Math.PI/2;
   return rod;
  });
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
  const held=new B.TransformNode('lake-held-rod',scene);held.parent=world;
  const shaft=B.MeshBuilder.CreateCylinder('lake-rod-shaft',{height:1.9,diameterBottom:.035,diameterTop:.009,tessellation:8},scene);
  shaft.parent=held;shaft.material=steel;shaft.rotation.x=1.22;shaft.position.set(0,.32,.89);held.setEnabled(false);
  const tip=new B.Vector3(rack.x+.45,ry+2.36,rack.z+.5);
  const linePoints=Array.from({length:14},(_,i)=>B.Vector3.Lerp(tip,bob.position,i/13));
  const fishingLine=B.MeshBuilder.CreateLines('cast-monofilament',{points:linePoints,updatable:true},scene);
  fishingLine.color=new B.Color3(.45,.58,.59);fishingLine.parent=world;fishingLine.isPickable=false;fishingLine.setEnabled(false);
  const updateFloat=(cast,player,carried)=>{
   held.setEnabled(carried);rackRods[0].setEnabled(!carried);
   const dx=Math.sin(player.yaw),dz=Math.cos(player.yaw);
   if(carried){held.position.set(player.x+.28*dz+.2*dx,player.y-.37,player.z-.28*dx+.2*dz);held.rotation.y=player.yaw;}
   const bite=cast?.bite;foam.setFloat('t',performance.now()*.001);bob.setEnabled(Number.isFinite(bite));fishingLine.setEnabled(Number.isFinite(bite));if(Number.isFinite(bite)){tip.set(held.position.x+1.78*dx,held.position.y+.64,held.position.z+1.78*dz);bob.position.x=cast.target.x;bob.position.z=cast.target.z;const t=performance.now(),biting=t>=bite&&t<bite+3900;bob.position.y=lake.water+.12+Math.sin(t*(biting?.015:.002))*(biting?.16:.045);for(let i=0;i<linePoints.length;i++){const f=i/(linePoints.length-1);linePoints[i].x=tip.x*(1-f)+bob.position.x*f;linePoints[i].z=tip.z*(1-f)+bob.position.z*f;linePoints[i].y=tip.y*(1-f)+bob.position.y*f-.55*Math.sin(f*Math.PI);}B.MeshBuilder.CreateLines('cast-monofilament',{points:linePoints,instance:fishingLine},scene);}};
  world.onDisposeObservable.addOnce(()=>{for(const value of containers.values())value.then(c=>c.dispose()).catch(()=>{});});
  return updateFloat;
 }
 root.VoidQuaySolarField={build};
})(globalThis);
