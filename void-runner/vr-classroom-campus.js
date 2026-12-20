// The classroom is one storey above the yard. Distances run west from the
// window, heights from the playing field, and lateral offsets along the facade.
export function buildCampus(k,room,low){
 const {B}=k,batch=room.batches(k),ground=-2.85,west=-6.31;
 const at=(d,h,z)=>[west-d,ground+h,z];
 const {sin,cos,PI}=Math,tau=2*PI;
 let seed=27183;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pick=list=>list[Math.floor(random()*list.length)];
 const surface=(name,hex,map,scale=1,roughness=.89)=>{
  const m=k.own(new B.PBRMaterial(name,k.scene));
  m.metallic=0;m.roughness=roughness;m.albedoColor=B.Color3.FromHexString(hex);
  if(map){
   m.albedoTexture=k.texture(map+'-color',scale);
   if(!low){m.bumpTexture=k.texture(map+'-normal',scale);m.bumpTexture.level=.38;}
  }
  return m;
 };
 const plaster=surface('stucco','#d9d2c5'),trim=surface('coping','#99968d'),shade=surface('recess','#242522'),
       glass=surface('glass','#182d37',null,1,.26),metal=surface('sash','#aaaead',null,1,.43),
       bark=surface('bark','#83624c','bark',.6),lawn=surface('field','#dfd5b9','sand',.11);
 // Fine stucco and vertical rain streaks on the sunlit concrete.
 const stucco=k.paint('stucco',512,512,g=>{
  const image=g.createImageData(512,512);
  for(let x=0;x<512;x++){
   const streak=6*random()+4*sin(x*.11);
   for(let y=0;y<512;y++){
    const light=238+random()*22-streak-9*cos(y*PI/256)**16;
    const i=(y*512+x)*4;
    image.data[i]=image.data[i+1]=image.data[i+2]=light;image.data[i+3]=255;
   }
  }
  g.putImageData(image,0,0);
 });
 stucco.uScale=stucco.vScale=.26;plaster.albedoTexture=stucco;
 const box=(m,d,h,z,length,height,width,roll=0)=>batch.add(m,room.box([length,height,width]),at(d,h,z),[0,0,roll]);
 // Reproject only the distant town, forest and sky from the original campus
 // onto a curved hillside. The nearer houses and the entire yard are geometry.
 const ridge=k.own(new B.StandardMaterial('ridge',k.scene));
 const photo=k.own(new B.Texture(k.base+'scenery/campus.jpg',k.scene));
 photo.wrapV=B.Texture.CLAMP_ADDRESSMODE;
 ridge.disableLighting=true;ridge.emissiveTexture=photo;
 ridge.backFaceCulling=false;
 batch.add(ridge,room.sheet(160,32,(u,v)=>{
  const a=(u-.5)*3.55;
  // Mirror the wooded region beyond the side wings without flattening the UVs.
  const az=.49+.274*(2/PI)*Math.asin(sin((u-.5)*tau));
  const rise=Math.min(1,v*2),r=108+rise*(83+12*cos(a*11)+7*sin(a*29))+v*26;
  const y=-3+rise*61+Math.max(0,v-.5)*700;
  const radius=r*(1-Math.max(0,v-.5)*1.99);
  return [...at(radius*cos(a),y,radius*sin(a)),az,.497+.468*rise-.11*Math.max(0,v-.5)];
 },[1,0,0]));

 // Side wings run the length of the yard, the far wing across it. Window
 // reveals, recessed sashes, concrete spandrels, drip edges and rooftop units.
 function school(d,z,count,floors,across){
  const bay=4.2,len=count*bay,top=floors*3.55;
  function part(m,x,y,depth,w,h,t){
   if(across)box(m,d+depth,y,z+x,t,h,w);
   else box(m,d+x,y,z+Math.sign(z)*depth,w,h,t);
  }
  part(plaster,0,top/2,4.4,len,top,8);
  part(shade,0,.19,.22,len,.38,.45);
  for(let floor=0;floor<floors;floor++){
   const y=floor*3.55;
   part(plaster,0,y+.68,.19,len,1.06,.45);
   part(plaster,0,y+3.36,.16,len,.51,.54);
   part(trim,0,y+1.21,0,len,.085,.43);
   part(shade,0,y+3.07,.13,len,.12,.39);
   part(trim,0,y+3.49,0,len,.08,.42);
   for(let j=0;j<count;j++){
    const x=(j+.5)*bay-len/2;
    part(glass,x,y+2.12,.32,bay,1.85,.08);
    part(shade,x,y+2.91,.26,bay,.31,.13);
    part(trim,x,y+1.34,.21,bay,.11,.2);
    if(j%3===1)part(metal,x+1.86,y+1.78,-.27,.085,3.55,.085);
    part(metal,x,y+2.63,.23,bay,.065,.1);
    for(const offset of [-1.05,0,1.05])part(metal,x+offset,y+2.12,.22,.07,1.8,.11);
    if(random()<.52){
     part(trim,x+1.58,y+2.05,.19,.72,1.45,.055);
     for(let fold=0;fold<(low?0:3);fold++)part(metal,x+1.27+fold*.16,y+2.05,.15,.04,1.45,.04);
    }
   }
  }
  for(let j=0;j<=count;j++)part(plaster,j*bay-len/2,top/2,.13,.39,top,.71);
  part(trim,0,top+.26,4,len+.65,.2,9.28);
  part(plaster,0,top+.052,4,len+.52,.22,9.1);
  for(let i=1;i<count;i+=3){
   const x=bay*(i-count/2);
   part(trim,x,top+.91,1.8,1.85,1.14,1.12);
   part(shade,x,top+.91,1.2,1.53,.81,.05);
   for(let j=-2;j<=2;j++)part(metal,x,top+.91+j*.15,1.15,1.58,.047,.09);
  }
 }
 school(9,-19,8,3,false);
 school(32,28,9,2,true);
 school(7,24,8,2,false);
 box(trim,31,1.94,11,7,3.88,9);
 box(shade,27.46,.22,11,.22,.44,9);
 for(let i=0;i<4;i++){
  box(glass,31+i*.95,1.88,6.45,.84,1.66,.13);
  box(metal,31+i*.95,2.31,6.35,.96,.07,.08);
 }
 box(trim,31,4.03,11,8,.3,9.6);
 box(shade,27.45,1.6,10,.15,3.2,3);
 for(const z of [9.32,10.68,13,14]){
  box(glass,27.32,1.85,z,.14,1.9,1.1);
  box(metal,27.25,2.36,z,.11,.07,1.1);
 }
 box(metal,27.23,1.45,10,.12,2.95,.09);
 box(trim,27,.12,10,1.8,.24,4);
 for(const z of [7,11.8,15])box(plaster,26.9,1.93,z,.55,3.86,.42);
 box(trim,26.9,3.8,11,1.4,.32,9.5);
 box(shade,26.85,3.57,11,1.24,.11,9.42);
 box(trim,30,5.03,9,3.1,1.86,4.2);
 box(metal,30,6.01,9,3.24,.13,4.4);
 for(let j=0;j<6;j++)box(shade,28.43,4.83+j*.105,9,.04,.056,1.67);

 // Staggered streets beyond the school fence. Each roof has two sloping
 // tiled planes, end gables and a raised ridge.
 const roofs=['#505565','#777879','#985944'].map((c,i)=>surface('tile'+i,c));
 const tiles=k.paint('kawara',128,128,g=>{
  for(let x=0;x<128;x++){
   const v=196+42*cos(x*PI/8);
   g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(x,0,1,128);
  }
  g.fillStyle='#0004';for(let y=0;y<128;y+=16)g.fillRect(0,y,128,2);
 });
 tiles.uScale=tiles.vScale=.48;
 for(const m of roofs)m.albedoTexture=tiles;
 for(let row=0;row<5;row++)for(let j=-6;j<=6;j++){
  const d=44+row*11+random()*3,z=j*10+random()*3+(row%2)*4;
  const h=3.55+random()*2.85+row*1.16,w=6+random()*3;
  const tile=pick([roofs[0],roofs[1],roofs[0],roofs[1],roofs[2]]);
  box(pick([plaster,trim]),d,h/2,z,6,h,w);
  for(const side of [-1,1]){
   box(glass,d-3.02,h-1.41,z+side*w*.24,.08,1.25,w*.31);
   box(trim,d-3.07,h-1.41,z+side*w*.24,.11,1.25,.08);
   box(tile,d+side*1.73,h+.49,z,3.83,.23,w+.86,side*.36);
   batch.add(trim,room.sheet(2,1,(u,v)=>[...at(d+(u-.5)*6,h+v*1.14*(1-Math.abs(2*u-1)),z+side*w/2),u,v],[0,0,side]));
  }
  if(!low&&(j+row)%3===0){
   box(trim,d-3.5,h-2.1,z,1.05,.14,w*.82);
   box(shade,d-4,h-1.34,z,.08,.08,w*.82);
   for(let rail=-4;rail<=4;rail++)box(metal,d-4,h-1.7,z+rail*w*.1,.06,.8,.06);
  }
  box(shade,d-3.13,h-.28,z,.45,.15,w+.7);
  box(tile,d,h+1.18,z,.38,.27,w+.95);
 }
 // A utility line follows the lane between the school and the tiled roofs.
 for(const z of [-16,4,24]){
  box(trim,42,4.85,z,.16,9.7,.16);
  box(shade,42,9.24,z,1.86,.09,.09);
  for(const side of [-1,1]){
   box(metal,42+side*.73,9.39,z,.09,.25,.09);
   if(z<24)batch.add(shade,room.sheet(12,1,(u,v)=>[
    ...at(42+side*.73,9.47-.52*sin(PI*u)+.034*v,z+20*u),u,v
   ],[1,0,0]));
  }
 }
 // Tapered branches carry irregular clusters of flowers. The clusters have
 // fixed orientations in the world so the crowns read in stereo and from the sides.
 function foliage(name,palette){
  const texture=k.paint(name,512,512,g=>{
   for(let i=0;i<95;i++){
    const a=random()*tau,r=random()**.69*215;
    const x=256+r*cos(a),y=256+r*sin(a);
    const shade=Math.min(2,Math.floor(y/190));
    for(let j=0;j<26;j++){
     const t=tau*random(),s=random()*43;
     g.fillStyle=palette[Math.floor(random()*3)+2-shade];
     g.beginPath();g.ellipse(x+s*cos(t),y+s*sin(t),3+random()*6,2+random()*3,t,0,tau);g.fill();
    }
   }
  },true);
  const m=k.foliage(name,texture);m.twoSidedLighting=false;m.alphaCutOff=.26;
  return m;
 }
 const cherry=foliage('sakura',['#c8949f','#e8b5be','#fbd1d3','#ffe6e3','#fff8ed']);
 const leaf=foliage('leaf',['#374426','#515e2a','#788b3c','#9cad4c','#bfcc6a']);
 const shadeCenters=[];
 function crown(m,d,y,z,w,h){
  for(let i=0;i<(low?4:7);i++){
   const yaw=random()*PI;
   const tuft=room.quad([0,0,0],[1,0,0],[0,1,0],w,h);
   // Light the leaf masses from above, independently of the crossed planes.
   tuft.n=[-.4,.35,-.5,.4,.35,-.5,.25,1,0,-.25,1,0];
   batch.add(m,tuft,at(d+random()*.68,y+random()*.65,z+random()*.62),[random()-.5,yaw,random()*.64-.32]);
  }
 }
 function branch(a,b,r,t){
  const axis=b.subtract(a).normalize(),u=B.Vector3.Cross(axis,B.Axis.X).normalize(),v=B.Vector3.Cross(axis,u);
  const rod=room.sheet(low?5:7,1,(s,f)=>{
   const p=B.Vector3.Lerp(a,b,f),radius=r+(t-r)*f;
   const offset=u.scale(radius*cos(tau*s)).add(v.scale(radius*sin(tau*s)));
   return [...p.add(offset).asArray(),s,f];
  },u.scale(-1).asArray());
  batch.add(bark,rod);
 }
 function tree(d,z,size,m){
  const base=new B.Vector3(...at(d,0,z)),fork=new B.Vector3(...at(d+.15,1.45*size,z+.12));
  branch(base,fork,.34*size,.21*size);
  const pink=m===cherry;
  shadeCenters.push([d+1.35*size,z-size,4*size]);
  for(let i=0;i<11;i++){
   const a=i*2.4+random()*.48,reach=(i<8?2.4:1.1)*size*(pink?1.32:.97);
   const h=(i<8?3.3:4.7)*size*(pink?1:1.31);
   const elbow=new B.Vector3(...at(d+cos(a)*reach*.54,h*.71,z+sin(a)*reach*.54));
   branch(fork,elbow,.15*size,.084*size);
   for(let j=-1;j<2;j++){
    const angle=a+j*.47,len=reach*(.87+random()*.63),y=h+(random()-.32)*size;
    const x=d+cos(angle)*len,lateral=z+sin(angle)*len;
    branch(elbow,new B.Vector3(...at(x,y,lateral)),.085*size,.018*size);
    crown(m,x,y,lateral,(2.8+random())*size,(pink?1.97:2.87)*size);
   }
  }
 }
 tree(33,-10.1,1.14,cherry);tree(36,-1.3,.85,cherry);tree(37,5.3,.66,cherry);
 tree(23,15,.99,leaf);tree(28,-16,.59,leaf);
 for(const z of [-16,21])for(let d=3;d<21;d+=8)tree(d,z,.24,leaf);
 for(let j=0;j<36;j++){
  crown(leaf,39,.73,j-20,2.95,2.5);
  for(const z of [-15.7,21])crown(leaf,j*.76,.31,z,2,1.55);
 }
 for(const z of [-15.7,21])box(shade,13.4,.22,z,27,.44,.54);
 box(shade,39.6,.65,0,.24,1.3,44);
 for(const z of [-6,2]){
  for(const x of [-.18,0,.18])box(bark,30+x,.46,z,.16,.09,2.42);
  for(const side of [-1,1])box(shade,30,.23,z+side*.93,.4,.46,.1);
 }

 // Keep the courtyard outside the indoor spotlight's shadow map. Bake the
 // static tree shade and worn grass patches into the ground's vertex colours.
 const n=low?76:132;
 const field=room.sheet(n,n,(u,v)=>[...at(u*55-5,0,v*60-30),u*55,v*60],[0,1,0]);
 const colors=[];
 for(let i=0;i<field.p.length;i+=3){
  const d=west-field.p[i],z=field.p[i+2];
  const grass=Math.max(0,Math.min(1,(Math.hypot((d-16)*.75,z)-10)*.19+.21*sin(d+sin(z))+.2*cos(z*3)+random()*.35));
  let shadow=(z<-14||d>27&&z>7||d>38||z>19) ? .52 : 1;
  for(const [x,y,r] of shadeCenters){
   const f=Math.hypot(x-d,y-z)/r;
   if(f<1.22)shadow*=.26+.26*random()+.79*Math.max(0,f-.57);
  }
  for(const bench of [-6,2])if(Math.abs(z-bench)<1.45&&Math.abs(d-30.2)<.49)shadow*=.46;
  colors.push((1-.54*grass)*shadow,(1-.36*grass)*shadow,(1-.71*grass)*shadow,1);
 }
 const mesh=new B.Mesh('vr-campus-yard',k.scene),data=new B.VertexData();
 data.positions=field.p;data.normals=field.n;data.uvs=field.uv;data.indices=field.i;data.colors=colors;
 data.applyToMesh(mesh);k.mesh(mesh,lawn);
 for(const z of [-17.3,22.55])box(trim,15,.006,z,40,.024,2.6);
 const exterior=batch.build('campus').filter(m=>m.material!==ridge);
 // A fixed outdoor sun only affects this courtyard. Render its static
 // shadow map once so moving around the classroom doesn't redraw it.
 if(!low){
  const light=k.own(new B.DirectionalLight('campus-sun',new B.Vector3(-.57,-1,-.52).normalize(),k.scene));
  light.position=new B.Vector3(...at(24,2,0)).subtract(light.direction.scale(64));
  light.diffuse=new B.Color3(1,.92,.79);light.intensity=2.15;
  light.shadowFrustumSize=76;light.shadowMinZ=1;light.shadowMaxZ=125;
  light.includedOnlyMeshes=[mesh,...exterior];
  // Give the courtyard sun priority over the indoor lamps on these meshes.
  light.renderPriority=1;
  const shadows=k.own(new B.ShadowGenerator(2048,light));
  shadows.usePercentageCloserFiltering=true;shadows.bias=.00025;shadows.normalBias=.028;
  for(const m of exterior){shadows.addShadowCaster(m);m.receiveShadows=true;}
  mesh.receiveShadows=true;
  shadows.getShadowMap().refreshRate=B.RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
 }
}
