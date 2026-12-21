/* Equipment and temporary objectives for the castle simulation. All state belongs to this visit. */
(function(){
// Castle patrols run locally for solo visits and on the hub for shared visits.
// Keep this pure simulation in sync across the two independently deployed roots.
function patrol(i){
 const [x,z]=[[-10.5,-25.75],[-13.55,-27.2],[-2.15,-1.05],[2.25,.4]][i];
 return {x,z,next:0,swing:0,windup:0};
}
function rival(b,i,guards,slots,down){
 let enemy=-1,best=1.63;
 for(let j=0;j<4;j++){
  if((j>>1)===(i>>1)||slots[j]||down[j])continue;
  const d=Math.hypot(b.x-guards[j].x,b.z-guards[j].z);
  if(d<best){enemy=j;best=d;}
 }
 return enemy;
}
function duel(b,i,dt,guards,slots,down,hurt){
 const enemy=rival(b,i,guards,slots,down);
 b.enemy=enemy;
 if(enemy<0){b.strike=0;return false;}
 b.strike=(b.strike||0)+dt;
 if(b.strike>=1.65){b.strike-=1.65;b.swing++;hurt(enemy);}
 return true;
}
function advanceGuard(b,i,dt,gate){
 const side=i%2?1:-1;
 const approach=i<2?[[.32+side*.77,i?-25.7:-24.45],[.46+side*.8,-21.7],[1.35+side*.8,-18],[.34+side*.92,-12],[side*.57,-7.85],[side*.52,-6.56]]:[];
 const route=i<2?[[side*.4,-4],[side*.4,-.97],[side*1.86,.33],[side*1.88,-1.05],[side*.4,-1.06],[side*.4,-2.88]]:
  [[side*2.1,-1.03],[side*.39,-1.02],[side*.39,-3.71],[side*.39,-.42],[side*1.97,.52]];
 const outside=b.next<approach.length;
 if(!outside&&i<2&&gate){
  b.windup+=dt;
  if(b.windup>=4){b.windup-=4;b.swing++;return true;}
  return false;
 }
 const [x,z]=outside?approach[b.next]:route[(b.next-approach.length)%route.length];
 const dx=x-b.x,dz=z-b.z,d=Math.hypot(dx,dz),step=dt*(outside?2.24:i<2?1.56:1.17);
 if(d<=step){b.x=x;b.z=z;b.next++;}
 else{b.x+=dx*step/d;b.z+=dz*step/d;}
 return false;
}
 const attacker='siege-attacker';
 const spawn=[-12,1.7,-27];
 const rocks=[[-10,-20,12,8,5.8],[-15,-17,6,7,4.2],[-4,-19,4,4,3.3]];
 const towers=[[-4,-14],[4,-17]];
 const battery={attack:[5,-22],defend:[3.9,2.6]};
 function impact(team,x,y){
  if(team)return Math.abs(x-5.4)<1.25&&y<=2.65?1:-1;
  const a=Math.abs(x);
  if(a<=1.46&&y<=2.65)return 0;
  return a>=2.64&&a<=6.17&&y<=3.15?(x<0?2:3):-1;
 }
 function start(role,slot){
  const p=role===attacker?spawn.slice():[0,1.7,1.7];
  if(slot===1||slot===3)p[0]+=1.55;
  return p;
 }
 function stores(role){
  const attack=role===attacker,x=attack?-12:-4.4,z=attack?-30:2.55;
  return ['sword','shield','bow','arrows'].map((tool,i)=>({tool,x:x+i*1.85,z}));
 }
 const hull=(id,x,z,w,d,h)=>({id:'castle-'+id,position:[x,h/2,z],size:[w,h,d]});
 function layout(role,spot){
  const attack=role===attacker,solids=rocks.map(([x,z,w,d,h],i)=>hull('rock-'+i,x,z,w*.84,d*.8,h));
  solids.push(hull('gate',0,-5.45,2.9,.23,2.65));
  for(const camp of [attacker,'siege'])for(const {tool,x,z} of stores(camp))solids.push(hull(camp+'-'+tool,x,z,1.28,.46,.83));
  const interactions=[];
  const add=(id,label,x,z,range=2.2)=>{
   const item=spot('castle-'+id,label,x,z,range);
   interactions.push(item);return item;
  };
  for(const {tool,x,z} of stores(role))add(tool,tool==='arrows'?'REFILL QUIVER':tool==='bow'?'TAKE BOW + ARROWS':'TAKE SWORD + SHIELD',x,z).targetSolid='castle-'+role+'-'+tool;
  towers.forEach(([x,z],i)=>{solids.push(hull('tower-'+i,x,z,1.6,2,4));if(attack)add('tower-'+i,'PUSH SIEGE TOWER',x,z-1.25).targetSolid='castle-tower-'+i;});
  for(const [side,[x,z]] of Object.entries(battery)){
   solids.push(hull('catapult-'+side,x,z,1.5,2.1,1.5));if(side===(attack?'attack':'defend'))add('catapult','AIM CATAPULT',x,z,3).targetSolid='castle-catapult-'+side;
  }
  if(attack)add('ram','PICK UP RAM',-5,-27);
  // The same X/Z may be the gate passage or its roof. Only a stair or
  // the siege bridge can switch a player between those collision layers.
  const onStair=(x,z)=>Math.abs(Math.abs(x)-3.65)<.74&&z<=.52&&z>=-3.54;
  const walkFloor=(x,z)=>onStair(x,z)?(.52-z)*2.45/4.06:0;
  const upper={bounds:[5.89,4.96],interactions:[],solids:[hull('inner',0,0,5.82,6.98,1)],
   walkFloor:(x,z)=>onStair(x,z)?walkFloor(x,z):2.45};
  for(const side of [-1,1]){
   const x=side*3.65;
   for(const dx of [-.74,.74])solids.push(hull('rail-'+x+'-'+dx,x+dx,-1.43,.08,3.9,2));
   solids.push(hull('stair-back-'+side,x,-3.45,1.5,.1,2.45));
   upper.solids.push(hull('edge-'+side,side*4.42,0,.09,6.98,1),hull('rear-'+side,x,1.95,1.5,3.08,1));
  }
  return {solids,interactions,floors:{walkFloor,walkLayer(player){
   const {x,z}=player;
   if(onStair(x,z)){
    if(z< -2.95)player.rampart=true;
    if(z>-.14)player.rampart=false;
   }
   return player.rampart?upper:this;
  }}};
 }
 async function build(k,role,stone){
  const B=k.B,attack=role===attacker,root=new B.TransformNode('castle-field',k.scene);root.parent=k.parent;
  const wood=k.material('siege-oak',{color:'wood-floor-color',hex:'#946648'}),iron=k.material('siege-iron',{hex:'#616768',spec:.42}),
   brass=k.material('siege-brass',{hex:'#d49c52',spec:.35}),cloth=k.material('siege-standard',{color:'fabric-color',hex:'#a94637'});
  const node=(name,x,y,z,parent=root)=>{const n=new B.TransformNode('siege-'+name,k.scene);n.parent=parent;n.position.set(x,y,z);return n;};
  function part(parent,shape,size,p,m,rot=[0,0,0]){
   const mesh=shape==='box'?B.MeshBuilder.CreateBox('siege-detail',{width:size[0],height:size[1],depth:size[2]},k.scene):
    B.MeshBuilder.CreateCylinder('siege-detail',{diameterBottom:size[0],height:size[1],diameterTop:size[2],tessellation:size[0]>.7?40:16},k.scene);
   mesh.parent=parent;mesh.position.set(...p);mesh.rotation.set(...rot);mesh.material=m;mesh.isPickable=false;return mesh;
  }
  const box=(n,s,p,m=wood,r)=>part(n,'box',s,p,m,r),round=(n,s,p,m=iron,r)=>part(n,'round',s,p,m,r);
  // Use the forest world's scanned boulder for both the central outcrop and the distant scree.
  const [boulder,fern,grass]=await Promise.all(['boulder','fern','grass'].map(name=>k.model(name)));
  for(const [i,[x,z,w,d,h]] of rocks.entries()){
   const rock=k.place(boulder,[0,0,0],i*.31);
   const {min,max}=rock.getHierarchyBoundingVectors(true),size=max.subtract(min),center=min.add(max).scale(.5);
   // Apply world-axis fit on a separate parent so rotating the scan preserves the cover footprint.
   const fit=node('rock-cover',x,0,z);rock.parent=fit;
   rock.position.set(-center.x,-min.y,-center.z);fit.scaling.set(w*1.14/size.x,h/size.y,d*1.14/size.z);
  }
  // A dark bedrock ridge fills seams between the overlapping scans at eye height.
  const core=node('rock-cover',-10,0,-20);
  const ridge=B.MeshBuilder.CreateIcoSphere('bedrock',{radius:1,subdivisions:2,flat:true},k.scene);
  ridge.parent=core;ridge.position.y=.4;ridge.scaling.set(5.3,3.6,2.8);
  ridge.material=k.material('granite',{color:'bark-color',normal:'bark-normal',scale:3,hex:'#716f65',spec:0});
  let seed=851;const random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  const border=[],plants=[],tufts=[];
  for(let i=0;i<210;i++){const a=random()*Math.PI*2,r=1+random()*.21,x=Math.sin(a)*40*r,z=Math.cos(a)*42*r;
   if(i<38&&Math.sin(a*3+.4)>.2)border.push({p:[x,-.36,z],s:1.3+random()*3.4,r:a});}
  for(let i=0;i<2400;i++){const x=(random()-.5)*84,z=(random()-.5)*90;
   if(Math.abs(x)<8&&z>-31&&z<7||x>-16&&x<-6&&z<-23&&z>-32)continue;
   const item={p:[x,0,z],r:random()*6.28,s:.4+random()*.7};(i%8===0?plants:tufts).push(item);}
  // Broken verges leave the centre of the approach clear for the ram.
  for(let i=0;i<760;i++){
   const z=-24+random()*17,x=2*Math.sin(Math.PI*(-z-7)/16)+(random()<.5?-1:1)*(1.19+random()**2*6);
   if(Math.abs(x)>3&&Math.abs(x)<5&&z<-12)continue;
   (i%13?tufts:plants).push({p:[x,0,z],s:.55+random()*1.14,r:random()*6.28});
  }
  k.scatter(boulder,border);k.scatter(fern,plants);k.scatter(grass,tufts);
  const path=k.material('siege-track',{color:'forest-floor-color',normal:'forest-floor-normal',hex:'#9f9076'});
  const points=[[-13,-28],[-9,-27],[-5,-25],[0,-22],[2,-18],[2,-13],[.2,-9],[0,-5.6]];
  const banks=[-1,1].map(sign=>points.map(([x,z],i)=>{const [ax,az]=points[Math.max(0,i-1)],[bx,bz]=points[Math.min(points.length-1,i+1)],len=Math.hypot(bx-ax,bz-az);
   return new B.Vector3(x+sign*(1.6+random()*.52)*(bz-az)/len,.035,z-sign*(1.6+random()*.52)*(bx-ax)/len);}));
  const track=B.MeshBuilder.CreateRibbon('castle-approach',{pathArray:banks,sideOrientation:B.Mesh.DOUBLESIDE},k.scene);
  const uv=[];for(let face=0;face<2;face++)for(let side=0;side<2;side++)for(let i=0;i<points.length;i++)uv.push(side,i);
  track.setVerticesData(B.VertexBuffer.UVKind,uv);k.mesh(track,path);
  path.specularColor=B.Color3.Black();path.opacityTexture=k.paint('trail-edges',128,16,(g,w,h)=>{const fade=g.createLinearGradient(0,0,w,0);fade.addColorStop(0,'black');fade.addColorStop(.28,'white');fade.addColorStop(.72,'white');fade.addColorStop(1,'black');g.fillStyle=fade;g.fillRect(0,0,w,h);});path.opacityTexture.getAlphaFromRGB=true;
  // Distinct blue and ochre camp awnings help the player find the racks from the field.
  const camp=node('camp-awning',-9,0,-30.4);
  for(const x of [-3.8,3.8])for(const z of [-1.3,1.3])box(camp,[.1,2.45,.1],[x,1.22,z]);
  for(const sign of [-1,1])box(camp,[8.2,.12,1.65],[0,2.64,sign*.73],cloth,[sign*.38,0,0]);
  const steel=k.material('siege-edge',{hex:'#aeb9c0',spec:.62});
  function model(tool,parent){
   const n=node(tool,0,0,0,parent);
   if(tool==='sword'){
    box(n,[.078,.76,.034],[0,.38,0],steel);
    box(n,[.024,.62,.037],[0,.34,0],iron);
    round(n,[.081,.18,0],[0,.85,0],steel);
    box(n,[.31,.042,.067],[0,-.015,0],brass);
    for(const sign of [-1,1])box(n,[.067,.042,.068],[sign*.17,-.003,0],brass,[0,0,sign*.38]);
    round(n,[.064,.21,.06],[0,-.14,0],wood);
    round(n,[.076,.057,.088],[0,-.255,0],brass);
   }
   if(tool==='shield'){
    const face=[Math.PI/2,0,0];
    round(n,[.83,.08,.83],[0,.16,0],brass,face);
    round(n,[.79,.09,.79],[0,.16,0],iron,face);
    round(n,[.72,.1,.72],[0,.16,0],wood,face);
    round(n,[.27,.045,.27],[0,.16,.066],brass,face);
    round(n,[.23,.055,.23],[0,.16,.084],iron,face);
    round(n,[.18,.047,.12],[0,.16,.131],brass,face);
    for(const dx of [-.14,.14]){
     box(n,[.041,.32,.045],[dx,.16,-.108],wood);
     for(const y of [.01,.31])box(n,[.058,.045,.091],[dx,y,-.078],iron);
    }
    for(let i=0;i<12;i++){
     const a=i*Math.PI/6;
     round(n,[.022,.104,.022],[.378*Math.cos(a),.16+.378*Math.sin(a),0],brass,face);
    }
   }
   if(tool==='bow'){
    const strings=[];
    for(const sign of [-1,1]){
     box(n,[.048,.48,.047],[.06,sign*.22,0],wood,[0,0,-sign*.25]);
     box(n,[.035,.32,.036],[.19,sign*.6,0],wood,[0,0,-sign*.45]);
     strings.push(box(n,[.007,1,.007],[.26,0,0],brass));
    }
    const shaft=node('nocked',0,0,0,n);
    box(shaft,[.84,.016,.016],[-.42,0,.036],wood);
    round(shaft,[.046,.108,0],[-.89,0,.036],steel,[0,0,Math.PI/2]);
    box(shaft,[.115,.045,.008],[-.09,0,.036],cloth);
    n.draw=amount=>{
     const pull=Math.max(0,amount)*.42;
     strings.forEach((m,i)=>{
      const side=i?1:-1;
      m.scaling.y=Math.hypot(.74,pull);m.position.set(.26+pull/2,side*.37,0);
      m.rotation.z=side*Math.atan2(pull,.74);
     });
     shaft.setEnabled(amount>=0);shaft.position.x=.26+pull;
    };
    n.draw(0);shaft.setEnabled(false);
   }
   if(tool==='arrows'){round(n,[.21,.49,.24],[0,-.02,0],wood);for(let i=0;i<4;i++)box(n,[.024,.62,.024],[i*.042-.06,.28,.02],brass);}
   if(tool==='ram'){round(n,[.34,1.7,.34],[0,0,0],wood,[Math.PI/2,0,0]);for(const z of [-.68,.68])round(n,[.38,.21,.38],[0,0,z],iron,[Math.PI/2,0,0]);}
   return n;
  }
  const rackItems=new Map();
  for(const camp of [attacker,'siege'])for(const {tool,x,z} of stores(camp)){
   const rack=node('rack',x,0,z);box(rack,[1.28,.13,.46],[0,.69,0]);for(const dx of [-.46,.46])box(rack,[.095,.66,.36],[dx,.33,0]);
   const item=model(tool,rack);if(camp===role)rackItems.set(tool,item);item.position.y=tool==='bow'?1.44:.99;if(tool==='shield'&&camp===attacker)item.rotation.y=Math.PI;
  }
  const gate=node('gate',0,0,-5.45);for(let i=-4;i<=4;i++)box(gate,[.3,2.53,.17],[i*.315,1.265,0]);for(const y of [.4,1.85])box(gate,[2.82,.12,.24],[0,y,0],iron);
  for(const x of [-1.28,-.94,-.61,-.26,.26,.61,.94,1.28])for(const y of [.4,1.85])
   round(gate,[.064,.294,.064],[x,y,0],brass,[Math.PI/2,0,0]);
  for(const side of [-1,1])for(const z of [-.1,.1])box(gate,[.12,1.81,.066],[side*.7,1.125,z],wood,[0,0,-side*.73]);
  const ramStand=node('field-ram',-5,.65,-27);model('ram',ramStand);
  const keepFlag=node('keep-standard',-2.25,0,-6.36),campFlag=node('camp-standard',5,0,-18.5);
  for(const flag of [keepFlag,campFlag]){round(flag,[.08,2.4,.08],[0,1.2,0],wood);box(flag,[.89,1.05,.045],[.45,1.75,0],cloth);}
  function wheels(n){for(const x of [-.82,.82])for(const z of [-.68,.68]){
   const side=Math.sign(x),axis=[0,0,Math.PI/2];
   round(n,[.7,.17,.7],[x,.35,z],iron,axis);
   round(n,[.61,.184,.61],[x,.35,z],wood,axis);
   for(let i=0;i<4;i++)box(n,[.05,.064,.59],[x+side*.1,.35,z],iron,[i*Math.PI/4,0,0]);
   round(n,[.18,.32,.18],[x,.35,z],brass,axis);
  }}
  const bridges=[];
  const engines=towers.map(([x,z])=>{const n=node('tower',x,0,z);wheels(n);
   for(const dx of [-.66,.66])for(const dz of [-.8,.8])box(n,[.15,3.75,.15],[dx,2.08,dz]);
   for(const y of [.6,2.05,3.62])box(n,[1.65,.14,1.94],[0,y,0]);
   for(const dx of [-.7,.7])box(n,[.1,2.1,.16],[dx,1.35,0],wood,[.73,0,0]);
   for(let i=0;i<11;i++)box(n,[.92,.067,.1],[0,.32+i*.32,-1.04]);
   for(const dx of [-.45,.45])box(n,[.08,3.8,.09],[dx,1.9,-1.04]);
   for(const sign of [-1,1]){
    for(let i=0;i<7;i++)box(n,[.09,.146,1.87],[sign*.77,3.22+i*.154,0],wood);
    for(const y of [1.31,2.78])for(const dir of [-1,1])
     box(n,[.092,.105,2.11],[sign*.763,y,0],wood,[dir*.708,0,0]);
    for(const y of [.66,2.08,3.63,4.15])box(n,[.125,.085,2],[sign*.78,y,0],iron);
    box(n,[.08,1.37,.69],[sign*.86,3.51,0],cloth);
    box(n,[.024,.32,.32],[sign*.91,3.55,0],brass,[.785,0,0]);
   }
   const bridge=node('drawbridge',0,3.59,.86,n);box(bridge,[1.45,.11,1.95],[0,0,.95]);bridge.rotation.x=-Math.PI/2;bridges.push(bridge);

   return n;});
  const arms={};
  for(const [side,[x,z]] of Object.entries(battery)){const n=node('catapult',x,0,z);if(side==='defend')n.rotation.y=Math.PI;wheels(n);
   box(n,[1.49,.25,2.1],[0,.52,0]);for(const dx of [-.49,.49])box(n,[.2,1,.25],[dx,1,0]);
   const arm=node('throw',0,1.32,0,n);box(arm,[.18,.18,1.72],[0,0,-.25]);round(arm,[.35,.22,.56],[0,.14,-1.05],iron);arm.rotation.x=-.42;arms[side]=arm;for(const dx of [-.5,.5]){box(n,[.12,1.1,.12],[dx,.97,-.34],wood,[-.66,0,0]);box(n,[.12,1.1,.12],[dx,.97,.34],wood,[.66,0,0]);}round(n,[.2,1.22,.2],[0,1.32,0],brass,[0,0,Math.PI/2]);
  }
  // Bake static pieces within each moving assembly. Leave hinges and launch arms independent.
  for(const assembly of [gate,...engines,...Object.values(arms).map(arm=>arm.parent)]){
   for(const mat of [wood,iron,brass,cloth]){
    const parts=assembly.getChildMeshes(true).filter(m=>m.material===mat);
    if(parts.length<2)continue;
    const merged=B.Mesh.MergeMeshes(parts,true,true);
    if(merged){merged.setParent(assembly);merged.isPickable=false;}
   }
  }
  const held=node('held',0,0,0);let hand=null,offhand=null,equipped='',arrows=8,cooldown=0,guard=0,volley=0,warning=false,gateHP=3,campHP=3,bonus=0;
  const flights=[],travel=[0,0],side=attack?'attack':'defend';
  const rp=globalThis.VoidRemotePlayers;
  const shared=!!rp?.vrSession?.siege;
  const team=attack?0:1;
  const solo={health:[100,100,100,100],slots:[null,null,null,null],hp:[3,3,3,3],hits:[0,0,0,0],down:[false,false,false,false],towers:[-14,-17],shots:[null,null]};
  solo.slots[team*2]='you';
  const match=()=>shared?rp.vrSession?.siege:solo;
  let aiming=false,climb=null,reload=0,lastEnemy=-1,lastMelee=false,scan=0,aimPoint=null;
  const hp=[3,3,3,3],lastShot=[0,0],falling=[];
  // Stagger masonry joints, keeping each block independently movable on impact.
  const walls=[-1,1].map(sign=>{
   const bricks=[];
   for(let row=0;row<=6;row++){
    const count=row===6?3:row%2?5:4;
    const width=3.54/count;
    for(let j=0;j<count;j++){
     const x=sign*(2.64+(j+.5)*width),y=row===6?2.9:(row+.5)*2.65/6;
     const m=box(root,[row===6 ? .61:width-.008,row===6 ? .5:.438,.55],[x,y,-5.25],stone);
     const uv=m.getVerticesData(B.VertexBuffer.UVKind);
     for(let q=0;q<uv.length;q+=2){uv[q]=x+uv[q]*width;uv[q+1]=y+uv[q+1]*.44;}
     m.setVerticesData(B.VertexBuffer.UVKind,uv);
     bricks.push({m,stage:row===6?2:row>=4?1:0});
    }
   }
   return bricks;
  });
  function syncDamage(state){
   for(let i=0;i<4;i++){
    const value=state.hp[i];if(value>=hp[i])continue;
    if(i>=2)for(const b of walls[i-2]){
     if(b.stage<value||b.stage>=hp[i])continue;
     const p=b.m.position;
     falling.push({m:b.m,vx:(random()-.5)*3,vy:random()*2,vz:(random()-.32)*4,
      spin:random()*7-3.5,rest:.07+random()*.08});
    }
    hp[i]=value;
    if(i>=2){
     const wall=walkingLocation.solids.find(s=>s.id==='castle-wall-'+(i-2));
     if(wall){wall.size[1]=value===2?2.65:1.77;wall.position[1]=wall.size[1]/2;}
    }
    if(!value){
     const solid=walkingLocation.solids.find(s=>s.id===(i===0?'castle-gate':'castle-wall-'+(i-2)));
     if(solid)solid.open=true;
     if(i===0){gate.setEnabled(false);keepFlag.setEnabled(false);}
     if(i===1)campFlag.setEnabled(false);
    }
    say(['Gate','Camp standard','Left wall','Right wall'][i]+(value?' · '+value+'/3':i===1?' captured!':' breached!'));
   }
   gateHP=hp[0];campHP=hp[1];
  }
  function debris(dt){
   for(let j=falling.length-1;j>=0;j--){
    const b=falling[j],p=b.m.position;
    p.x+=b.vx*dt;p.z+=b.vz*dt;p.y+=(b.vy-=9.81*dt)*dt;
    b.m.rotation.x+=b.spin*dt;b.m.rotation.y+=b.vz*dt;
    if(p.y<=b.rest){
     p.y=b.rest;b.m.rotation.x=0;b.m.scaling.set(.76,.47,.8);falling.splice(j,1);
    }
   }
  }
  const colors=['#b0412b','#285e9a'].map((hex,i)=>k.material('tabard-'+i,{hex}));
  const guards=await k.model('siege-guard');
  const plate=k.own(new B.StandardMaterial('tempered-steel',k.scene));
  plate.diffuseColor=new B.Color3(.94,.94,.94);plate.specularColor=new B.Color3(.28,.29,.32);
  plate.emissiveColor=new B.Color3(.035,.032,.029);plate.transparencyMode=B.Material.MATERIAL_OPAQUE;plate.forceDepthWrite=true;plate.specularPower=32;plate.backFaceCulling=false;
  const blood=k.material('siege-blood',{hex:'#750811',spec:.14});
  blood.emissiveColor=new B.Color3(.085,0,0);
  const shade=k.own(new B.StandardMaterial('guard-shadow',k.scene));
  shade.disableLighting=true;shade.alpha=.35;shade.disableDepthWrite=true;
  const sentries=[0,1,2,3].map(i=>{
   const route=patrol(i),n=node('sentry-'+i,route.x,0,route.z);
   const knight=k.place(guards,[0,0,0]);knight.parent=n;
   const joints={};
   for(const m of knight.getChildMeshes()){
    if(!m.getTotalVertices())continue;
    joints[m.name.replace(/^vr-/,'')]=m;
    m.rotationQuaternion=null;m.material=plate;m.useVertexColors=true;m.hasVertexAlpha=false;
    if(i>=2){
     // Change the dyed cloth only. Keep leather, steel and gold identical.
     const key=B.VertexBuffer.ColorKind,rgba=m.getVerticesData(key,true,true);
     if(rgba){
      for(let j=0;j<rgba.length;j+=4)if(rgba[j]>rgba[j+1]*12&&rgba[j+1]<=rgba[j+2]*1.1){
       const red=rgba[j];rgba[j]=red*.035;rgba[j+1]=red*.29;rgba[j+2]=red*1.23;
      }
      m.makeGeometryUnique();m.setVerticesData(key,rgba,false,4);
     }
    }
   }
   const shadow=round(n,[.74,.002,.74],[0,.042,0],shade);
   shadow.scaling.z=.68;
   const stain=node('blood-'+i,0,.052,0,n);
   for(let j=0;j<13;j++){
    const a=j*2.4,r=j===0?0:.21+random()*.54;
    const drop=round(stain,[1,.003,1],[r*Math.cos(a),.0005*j,r*Math.sin(a)],blood);
    const size=j===0 ? 1.05:random()**2*.32+.042;
    drop.scaling.set(size,1,size*(.6+random()*.56));
   }
   stain.setEnabled(false);
   return {n,route,joints,stain,shadow,x:route.x,z:route.z,phase:i,wait:0,fall:0,swing:0,lastSwing:0,hit:0};
  });
  function animateGuard(b,i,state,dt){
   const {n,joints:j,stain}=b;
   if(state.slots[i]){
    n.setEnabled(false);b.fall=0;b.route=patrol(i);stain.setEnabled(false);return;
   }
   const died=state.down[i],fresh=!n.isEnabled()||(!died&&b.fall>0);
   n.setEnabled(true);
   if(fresh){b.fall=0;b.lastSwing=0;b.swing=0;b.route=patrol(i);stain.setEnabled(false);}
   const guardsNow=state.guards||sentries.map(g=>g.route);
   const fighting=!shared&&!died&&duel(b.route,i,dt,guardsNow,state.slots,state.down,j=>hurtBot(j,35));
   if(!shared&&!died&&!fighting&&advanceGuard(b.route,i,dt,solo.hp[0]))solo.hp[0]=Math.max(0,solo.hp[0]-1);
   const path=state.guards?.[i]||b.route;
   if(path.swing!==b.lastSwing){b.lastSwing=path.swing;b.swing=.61;sound('strike');}
   if(died){
    if(!b.fall){
     b.side=i%2?1:-1;
     b.swing=0;stain.setEnabled(true);
    }
    b.fall+=dt;
   }
   const dx=path.x-b.x,dz=path.z-b.z,d=Math.hypot(dx,dz);
   const step=fresh||d>2?d:Math.min(d,dt*2.75);
   if(!died&&d>.0001){
    b.x+=dx*step/d;b.z+=dz*step/d;
    n.position.set(b.x,0,b.z);
   }
   const moving=!died&&!fresh&&d>.001;
   if(moving)b.phase+=step*5.3;
   const speed=moving?Math.min(1,step/(dt||1)/1.65):0;
   b.walk=(b.walk||0)+(speed-(b.walk||0))*Math.min(1,dt*12);
   const swing=Math.sin(b.phase)*b.walk;
   if(!died){
    const foe=guardsNow[path.enemy];
    const yaw=foe?Math.atan2(foe.x-b.x,foe.z-b.z):moving?Math.atan2(dx,dz):i<2?0:Math.PI;
    const delta=yaw-n.rotation.y;
    n.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*11);
   }
   const fall=Math.min(1,b.fall/1.13),tip=Math.min(1,Math.max(0,(fall-.16)/.77));
   const roll=tip*tip*(3-2*tip),kneel=Math.sin(Math.PI*fall);
   const hit=Math.sin(Math.PI*b.swing/.61);
   b.swing=Math.max(0,b.swing-dt);
   // Knees buckle first, then the pelvis and shoulder land. Keep the body above the ground.
   j.Hips.position.y=.91+.03*Math.abs(swing)-.24*kneel-.724*roll+.055*Math.sin(tip*Math.PI*3)*roll;
   // Slide away from the gate when a backwards fall would put the helmet through it.
   const recoil=b.z<-5.6&&b.z>-7.05&&Math.cos(n.rotation.y)<-.5 ? .53:0;
   j.Hips.position.z=(-.29+recoil)*roll;
   b.shadow.scaling.z=.68+1.6*roll;
   j.Hips.rotation.x=-1.53*roll;
   j.Hips.rotation.z=(b.side||1)*roll*.11;
   j.Cuirass.rotation.x=.095+.23*kneel+.16*hit-.15*roll;
   j.Cuirass.rotation.y=-.11*swing+.48*hit;
   j.Helm.rotation.x=-.09+.32*kneel+.1*roll;
   j.Helm.rotation.y=(b.side||1)*roll*.56;
   for(const s of [-1,1]){
    const side=s===1?'R':'L';
    j['Thigh'+side].rotation.x=(-.12+s*.49*swing)*(1-roll)-.58*kneel-.08*roll;
    j['Thigh'+side].rotation.z=s*(.04+.17*roll);
    j['Shin'+side].rotation.x=.19+.62*Math.max(0,-s*Math.cos(b.phase))*b.walk+1.18*kneel+.18*roll;
    j['Upper'+side].rotation.x=-.25-s*.27*swing-(s===1?1.05*hit:.21)+.28*roll;
    j['Upper'+side].rotation.z=s*(.17+.71*roll);
    j['Fore'+side].rotation.x=-(s===1 ? .98:1.19)*(1-.8*roll)+.49*hit;
   }
   j.Blade.rotation.x=1.18+.92*hit-.39*roll;
   j.Blade.rotation.z=-.29-.51*roll;
   j.Kite.rotation.x=1.56-1.13*roll;
   j.Kite.rotation.y=-.19;
   if(died){
    const spread=Math.max(.01,Math.min(1,(b.fall-.59)/2.25));
    stain.position.z=-.62+recoil;stain.position.x=-.47;
    stain.scaling.set(spread,1,spread);
   }
  }
  const sound=id=>globalThis.VoidVR?.siegeSound?.(id);
  let health=100,dead=0,safe=0,guardReady=0,pulse=0,flash=0,feedback='',feedbackTime=0;
  const seen=match()?.hits.slice()||[0,0,0,0];
  const note=text=>{feedback=text;feedbackTime=.95;};
  function lower(){
   if(guard&&shared)rp.siege('lower');
   guard=0;
  }
  function respawn(){
   const [x,y,z]=start(role,match()?.slots.indexOf(shared?rp.me:'you'));
   Object.assign(walker,{x,y,z,height:0,rampart:false,siegeAim:false,vx:0,vz:0,yaw:attack?2.55:Math.PI,pitch:0});
   health=100;arrows=8;dead=0;safe=2;guardReady=0;volley=0;warning=false;scan=0;
   note('Back in battle');
  }
  function takeContact(event,value){
   if(event.blocked){
    sound(event.arrow?'arrowBlock':'swordBlock');note(event.arrow?'Arrow blocked':'Sword blocked');return;
   }
   health=value;flash=.32;
   if(value>0){pulse=0;sound('wound');note('−'+(event.arrow?25:35)+' HP');return;}
   sound('death');dead=3;climb=null;aiming=false;drawTime=null;lower();aim(walker);
   walker.siegeAim=false;volley=0;warning=false;
  }
  function incoming(i,arrow){
   if(dead||safe||!sentries[i].n.isEnabled()||match()?.down[i])return;
   if(shared){rp.siege('sentry',i,arrow?1:0);return;}
   takeContact({arrow,blocked:guard>0},Math.max(0,health-(arrow?25:35)));
  }
  function combat(state,me,dt){
   flash=Math.max(0,flash-dt);safe=Math.max(0,safe-dt);feedbackTime=Math.max(0,feedbackTime-dt);
   guardReady=Math.max(0,guardReady-dt);
   if(shared&&me>=0&&state.health){
    state.hits.forEach((id,i)=>{
     if(id===seen[i])return;
     seen[i]=id;
     const e=state.events[i];if(!e)return;
     if(i===me)takeContact(e,state.health[i]);
     else if(e.source===me){
      sound(e.blocked?(e.arrow?'arrowBlock':'swordBlock'):'strike');
      note(e.blocked?'Blocked':state.down[i]?'Enemy defeated':'Hit · '+state.health[i]+' HP left');
     }
    });
    health=state.health[me];
    if(!health&&!dead)dead=3;
   }
   if(dead){
    dead=Math.max(.01,dead-dt);
    if(shared?state.health?.[me]>0:dead<=.01)respawn();
   }else if(health<=30){
    if((pulse-=dt)<=0){sound('heartbeat');pulse=1.25;}
   }
  }
  function fighters(state){
   const peers=shared?rp.peers:[];
   return sentries.map((bot,i)=>{
    const id=state.slots[i];
    if(state.down[i])return null;
    if(!id)return bot;
    return peers.find(p=>p.id===id);
   });
  }
  function updateSlots(state,w,dt){
   const me=state.slots.indexOf(shared?rp.me:'you');
   combat(state,me,dt);
   walkingLocation.siegeDown=!!dead;
   const players=fighters(state);
   sentries.forEach((b,i)=>{
    if(!shared&&b.wait>0&&(b.wait-=dt)<=1e-8){solo.down[i]=false;solo.health[i]=100;}
    animateGuard(b,i,state,Math.min(.15,dt));
    const peer=players[i],badge=badges[i];
    badge.setEnabled(!!state.slots[i]&&!!peer&&i!==me);
    if(badge.isEnabled())badge.position.set(peer.x,2.28+(peer.footY||0),peer.z);
    if(!state.slots[i]&&!state.down[i]&&(i>>1)!==team&&Math.hypot(w.x-b.x,w.z-b.z)<2.3)b.n.rotation.y=Math.atan2(w.x-b.x,w.z-b.z);
   });
  }
  const badges=sentries.map((_,i)=>round(root,[.23,.25,0],[0,0,0],colors[i>>1],[Math.PI,0,0]));
  const dots=Array.from({length:19},(_,j)=>{
   const d=j===18 ? .32:.104,m=round(root,[d,d,d],[0,0,0],brass);
   m.setEnabled(false);return m;
  });
  function aim(w){
   const [x,z]=battery[side],t=target();
   if(Math.hypot(w.x-x,w.z-z)>3.6||Math.cos(w.yaw)*(attack?1:-1)<.45)aiming=false;
   const prompt=walkingLocation.interactions.find(i=>i.id==='vr-castle-catapult');
   if(prompt)prompt.label=aiming?'FIRE CATAPULT':'AIM CATAPULT';
   for(const d of dots)d.setEnabled(aiming);
   if(!aiming)return;
   const dx=Math.sin(w.yaw)*Math.abs(t[2]-z)/Math.max(.5,Math.abs(Math.cos(w.yaw)));
   const tx=Math.max(-15,Math.min(15,x+dx)),ty=Math.max(.12,Math.min(7,1.6+(.18-w.pitch)*10));
   aimPoint=[tx,ty,attack?-5.56:-18.5];
   arms[side].parent.rotation.y=Math.atan2(tx-x,aimPoint[2]-z);
   dots.forEach((m,j)=>{
    const f=(j+1)/dots.length;
    m.position.set(x+(tx-x)*f,1.65+(ty-1.65)*f+20*f*(1-f),z+(aimPoint[2]-z)*f);
   });
  }
  function launch(which,x,y){
   sound('launch');
   const name=which?'defend':'attack',[ax,az]=battery[name],z=which?-18.5:-5.56;
   arms[name].parent.rotation.y=Math.atan2(x-ax,z-az);
   flight([ax,1.65,az],[x,y,z],5,1.25,false,()=>{
    sound('rubble');
    if(shared)return;
    const hit=impact(which,x,y);
    if(hit>=0&&solo.hp[hit])solo.hp[hit]--;
   });
   flights.at(-1).arm=arms[name];
  }
  function ascend(w,dt){
   const c=climb,t=c.time=Math.min(5,c.time+dt);
   const f=Math.min(1,t/2.5),cross=Math.max(0,Math.min(1,(t-2.5)/1.65)),drop=Math.max(0,(t-4.15)/.85);
   w.x=c.x;w.z=-8.13+3.93*cross;
   w.y=1.68+3.7*f-1.25*drop*drop;w.height=0;
   if(t===5){climb=null;w.rampart=true;say('On the wall walk. Take the stairs down to the courtyard.');}
  }


  function overlay(g,w,h){
   const a=match();
   g.save();g.textAlign='center';g.font='bold 15px sans-serif';
   const count=j=>a?.slots.slice(j,j+2).filter(Boolean).length||0;
   const hit=aimPoint?impact(team,...aimPoint):-1;
   if(flash>0){g.fillStyle='rgba(195,23,9,'+flash*.5+')';g.fillRect(0,0,w,h);}
   const text=dead?'Defeated · Respawning in '+Math.ceil(dead):feedbackTime?feedback:drawTime!==null?'Draw '+Math.round(drawTime/1.15*100)+'%   ·   Release to shoot':aiming?'AIM · '+(['Gate','Camp','Left wall','Right wall'][hit]||'Miss')+'   ·   Fire to launch   ·   Guard to cancel':
    climb?'Climbing siege tower':('Attack '+count(0)+'/2   ·   Defend '+count(2)+'/2   ·   Vacancies filled by NPCs');
   g.fillStyle='#091018dd';g.fillRect(w/2-220,h-129,440,29);g.fillStyle='#ffe2a6';g.fillText(text,w/2,h-109);g.restore();

   g.save();g.translate(0,-84);g.font='14px sans-serif';g.fillStyle='rgba(12,16,20,.82)';g.fillRect(16,h-99,Math.min(382,w-32),54);
   g.fillStyle='#f0e4c9';g.fillText((attack?'Attacker':'Defender')+'   ·   '+([equipped,offhand&&'shield'].filter(Boolean).join(' + ')||'Press E at your equipment rack')+(equipped==='bow'?'   ·   '+arrows+' arrows':''),27,h-77);
   const objective=attack?(gateHP?'Gate integrity '+gateHP+'/3':'Gate breached'):(campHP?'Camp standard '+campHP+'/3':'Field standard captured');
   g.fillText(guard?'Guard raised':warning?(lastMelee?'Incoming sword · guard or move':'Incoming arrow · guard or move'):objective+(equipped==='bow'?'   ·   Hold LMB to draw':'')+(equipped==='sword'?'   ·   LMB swing':'')+(offhand?(guardReady?'   ·   Guard '+guardReady.toFixed(1)+'s':'   ·   RMB guard'):''),27,h-56);g.restore();
  }
  const active=()=>typeof walkingLocation!=='undefined'&&walkingLocation?.id==='vr-suite'&&typeof walker!=='undefined'&&walker;
  const say=t=>announce(t);
  let drawTime=null;
  function equip(tool){
   drawTime=null;
   const next=tool==='shield'?'sword':tool;
   const returning=equipped===next;
   if(equipped==='ram')ramStand.setEnabled(true);
   hand?.dispose();offhand?.dispose();hand=offhand=null;lower();
   equipped=returning?'':next;
   if(equipped)hand=model(equipped,held);
   if(equipped==='sword')offhand=model('shield',held);
   if(equipped==='ram')ramStand.setEnabled(false);
   if(equipped==='bow')arrows=8;
   for(const [name,item] of rackItems){
    if(name==='arrows')continue;
    const taken=name==='shield'?!!offhand:equipped===name;
    item.setEnabled(!taken);
    const spot=walkingLocation.interactions.find(s=>s.id==='vr-castle-'+name);
    if(spot)spot.label=(taken?'RETURN ':'TAKE ')+(name==='bow'?'BOW + ARROWS':'SWORD + SHIELD');
   }
   say(returning?'Equipment returned.':next==='sword'?'Sword and shield equipped. Left-click to swing. Right-click to guard.':tool==='ram'?'Ram lifted. Use Fire at the gate.':'Bow and 8 arrows equipped. Hold left mouse to draw, release to shoot.');
  }
  function block(){
   if(aiming){aiming=false;aim(walker);return;}
   if(!offhand||!active()||dead||guardReady)return;
   if(shared)rp.siege('guard');
   guard=1.8;guardReady=3;say('Shield raised.');
  }
  function hurtBot(i,damage){
   const remaining=solo.health[i]=Math.max(0,solo.health[i]-damage);
   if(!remaining){solo.down[i]=true;sentries[i].wait=8;}
   return remaining;
  }
  function damage(power){
   if(shared)rp.siege('strike',0,power);
   else solo.hp[team]=Math.max(0,solo.hp[team]-(power||1));
  }
  function flight(from,to,arc,duration,arrow,finish){
   const m=arrow?box(root,[.035,.035,.67],from,brass):B.MeshBuilder.CreateIcoSphere('siege-shot',{radius:.24,subdivisions:2},k.scene);
   if(!arrow){m.parent=root;m.material=stone;m.position.set(...from);m.isPickable=false;}
   m.rotation.y=Math.atan2(to[0]-from[0],to[2]-from[2]);flights.push({m,from,to,arc,duration,time:0,finish});
  }
  const target=()=>attack?[0,1.6,-5.7]:[5.4,1.7,-18.5];
  function release(shoot){
   if(drawTime===null)return;
   const strength=Math.min(1,drawTime/1.15);
   drawTime=null;
   if(shoot&&equipped==='bow'&&!aiming&&!climb)fire(strength);
  }
  function fire(strength){
   const w=active();if(!w||dead||cooldown>0||climb)return;
   if(aiming){
    aim(w);if(!aiming)return;
    if(reload>0){say('Reloading catapult.');return;}
    const [x,y]=aimPoint;
    if(shared)rp.siege('launch',x,y);else launch(team,x,y);
    reload=4.5;aiming=false;aim(w);return;
   }
   if(!equipped)return block();
   const bow=equipped==='bow';
   if(bow&&strength===undefined){
    if(!arrows){say('Refill your quiver at the rack.');return;}
    drawTime??=0;return;
   }
   cooldown=.45;bonus=.28;
   lower();sound(bow?'bow':'swing');
   if(bow)arrows--;
   const speed=bow?11+strength*39:1;let seconds=0;
   const dir=[Math.sin(w.yaw)*Math.cos(w.pitch),-Math.sin(w.pitch),Math.cos(w.yaw)*Math.cos(w.pitch)],t=target();
   // Resolve against simulation props only. Stop the trace at intervening castle walls and rocks.
   const targets=match()?fighters(match()):[];
   let victim=-1,hit=false,end=[w.x,w.y,w.z];const range=bow?54:equipped==='ram'?3:2.6;
   for(let d=.25;d<=range;d+=.25){seconds=d/speed;end=[w.x+dir[0]*d,w.y+dir[1]*d-(bow?4.905*seconds*seconds:0),w.z+dir[2]*d];
    victim=targets.findIndex((p,i)=>p&&(i>>1)!==team&&Math.hypot(end[0]-p.x,end[2]-p.z)<.43&&end[1]>=(p.footY||0)&&end[1]<(p.footY||0)+2);
    if(victim>=0)break;
    if(Math.hypot(end[0]-t[0],end[2]-t[2])<1.2&&Math.abs(end[1]-t[1])<1.35){hit=true;break;}
    if(end[1]<0||walkingLocation.solids.some(s=>!s.open&&Math.abs(end[0]-s.position[0])<s.size[0]/2&&Math.abs(end[2]-s.position[2])<s.size[2]/2&&Math.abs(end[1]-s.position[1])<s.size[1]/2))break;
   }
   const resolve=()=>{
    if(dead)return;
    if(victim>=0){
     if(shared)rp.siege('hit',victim,bow?1:0);
     else if(!solo.down[victim]){
      const remaining=hurtBot(victim,bow?25:35);
      sound('strike');note(remaining?'Hit · '+remaining+' HP left':'Enemy defeated');
     }
    }else if(hit){sound('strike');damage(bow?0:equipped==='ram'?2:1);}
   };
   if(bow)flight([w.x,w.y,w.z],end,9.81*seconds*seconds/8,seconds,true,resolve);else resolve();
  }
  function interact(id){
   if(!id.startsWith('castle-'))return false;
   if(climb||dead)return true;
   drawTime=null;
   const tool=id.slice(7);
   if(tool==='arrows'){if(equipped!=='bow')equip('bow');arrows=8;say('Quiver refilled · 8 arrows.');}
   else if(tool==='ram'&&equipped==='ram'){ramStand.position.set(walker.x,.65,walker.z);ramStand.setEnabled(true);hand.dispose();hand=null;equipped='';say('Ram set down.');}
   else if(['sword','shield','bow','ram'].includes(tool))equip(tool);
   else if(tool==='catapult'){
    if(aiming)fire();
    else{
     const [x,z]=battery[side],t=target();
     walker.yaw=Math.atan2(t[0]-x,t[2]-z);walker.pitch=.18;
     aiming=true;aim(walker);say('Look to aim. Fire to launch. Guard to cancel.');
    }
   }else if(tool.startsWith('tower-')&&!climb){
    const i=Number(tool.slice(-1)),e=engines[i];
    if(e.position.z>=-6.651){
     climb={x:e.position.x,time:0};walker.yaw=0;walker.pitch=.23;
    }else{
     if(shared)rp.siege('push',i);else solo.towers[i]=Math.min(-6.65,e.position.z+2.8);
     say('Pushing the tower toward the wall.');
    }
   }
   return true;
  }
  let lastFrame=performance.now();
  function tick(dt){
   const now=performance.now();
   // Shared combat timers follow the hub clock even when rendering slows the physics loop.
   const elapsed=shared?Math.max(0,Math.min(5,(now-lastFrame)/1000)):dt;
   lastFrame=now;
   const w=active();if(!w||mode!=='walking')return;
   const state=match();if(!state)return;
   syncDamage(state);debris(dt);updateSlots(state,w,elapsed);
   reload=Math.max(0,reload-elapsed);if(aiming)aim(w);
   w.siegeAim=aiming;
   if(aiming)w.y=attack?4.7:6;
   if(climb)ascend(w,dt);
   for(let i=0;i<2;i++){
    travel[i]=Math.max(0,state.towers[i]-engines[i].position.z);
    const shot=state.shots[i];
    if(shot&&shot.id!==lastShot[i]){lastShot[i]=shot.id;launch(i,shot.x,shot.y);}
   }
   cooldown=Math.max(0,cooldown-elapsed);guard=Math.max(0,guard-elapsed);bonus=Math.max(0,bonus-dt);
   if(hand||offhand){
    held.position.set(w.x,w.y,w.z);held.rotation.set(w.pitch,w.yaw,0);
    const swing=Math.sin(Math.PI*bonus/.28);
    if(hand){
     const sword=equipped==='sword';
     hand.position.set(.35-.25*swing,-.32+.12*swing,equipped==='ram'?1.05:.76);
     hand.scaling.setAll(sword ? .78 : 1);
     hand.rotation.set(sword ? .48+swing : 0,0,sword?-.16+.8*swing:0);
    }
    if(equipped==='bow'&&hand){
     if(drawTime!==null)drawTime=Math.min(1.15,drawTime+elapsed);
     const draw=drawTime===null?-1:drawTime/1.15;
     hand.draw(draw);
     hand.rotation.set(0,Math.PI/2,-.08);
     hand.position.set(draw<0?-.34:-.15,draw<0?-.26:-.065,.84);
    }
    if(offhand){
     offhand.rotation.y=guard?0:-.28;
     offhand.scaling.setAll(.76);
     offhand.position.set(guard?-.26:-.5,guard?-.35:-.48,.87);
    }
   }
   const ramSpot=walkingLocation.interactions.find(s=>s.id==='vr-castle-ram');if(ramSpot){ramSpot.position[0]=equipped==='ram'?w.x:ramStand.position.x;ramSpot.position[2]=equipped==='ram'?w.z:ramStand.position.z;ramSpot.label=equipped==='ram'?'SET DOWN RAM':'PICK UP RAM';}
   engines.forEach((e,i)=>{if(!travel[i])return;const n=Math.min(travel[i],dt*2);travel[i]-=n;e.position.z+=n;
    const h=walkingLocation.solids.find(s=>s.id==='castle-tower-'+i),p=walkingLocation.interactions.find(s=>s.id==='vr-castle-tower-'+i);if(h)h.position[2]=e.position.z;if(e.position.z>=-6.651)bridges[i].rotation.x=0;if(p){p.position[2]=e.position.z-1.25;if(e.position.z>=-6.651){p.label='CLIMB SIEGE TOWER';}}});
   for(let i=flights.length-1;i>=0;i--){const f=flights[i],t=Math.min(1,(f.time+=dt)/f.duration);f.m.position.set(...f.from.map((v,j)=>v+(f.to[j]-v)*t+(j===1?4*f.arc*t*(1-t):0)));if(f.arm)f.arm.rotation.x=-.42+1.15*Math.sin(Math.PI*t);if(t===1){f.m.dispose();flights.splice(i,1);f.finish();}}
   // A sentry threatens an exposed player on either side, never through a solid wall.
   const visible=b=>{
    const dx=w.x-b.x,dz=w.z-b.z,steps=Math.ceil(Math.hypot(dx,dz)*8);
    for(let j=1;j<steps;j++){
     const f=j/steps,x=b.x+dx*f,y=1.5+(w.y-1.5)*f,z=b.z+dz*f;
     if(walkingLocation.solids.some(s=>!s.open&&Math.abs(x-s.position[0])<s.size[0]/2&&Math.abs(z-s.position[2])<s.size[2]/2&&Math.abs(y-s.position[1])<s.size[1]/2))return false;
    }
    return true;
   };
   // Trace cover at 10 Hz and again at contact instead of marching rays every frame.
   scan-=dt;
   let nearest=22,enemy=-1;
   if(!dead&&!safe&&!climb&&!aiming&&equipped&&gateHP&&campHP)for(let i=0;i<4;i++){
    const b=sentries[i],distance=Math.hypot(w.x-b.x,w.z-b.z,w.y-1.5);
    if((i>>1)!==team&&!state.down[i]&&b.n.isEnabled()&&distance<nearest&&(scan<=0?visible(b):i===lastEnemy)){enemy=i;nearest=distance;}
   }
   if(scan<=0)scan=.1;
   if(enemy<0){lastEnemy=-1;volley=0;warning=false;return;}
   const melee=nearest<2.25;
   if(enemy!==lastEnemy||melee!==lastMelee){volley=0;warning=false;lastEnemy=enemy;lastMelee=melee;}
   volley+=dt;
   const interval=melee?1.65:5;
   warning=volley>=interval-(melee ? .65:1.25);
   if(melee&&interval-volley<=.29&&interval-volley+dt>.29)sentries[enemy].swing=.61;
   if(volley+1e-8>=interval){
    volley=Math.max(0,volley-interval);warning=false;
    if(melee){if(visible(sentries[enemy]))incoming(enemy,false);}
    else{
     const b=sentries[enemy],{x,y,z}=w;
     flight([b.x,1.5,b.z],[x,y,z],.18,.55,true,()=>{
      if(!climb&&Math.hypot(w.x-x,w.z-z,w.y-y)<1.3&&visible(b))incoming(enemy,true);
     });
    }
   }
  }
  return {get healthLabel(){return 'SIEGE HP '+health+(safe?' · PROTECTED':'');},tick,interact,fire,release,block,overlay,drawBow(){if(equipped==='bow'&&!aiming)fire();}};
 }
 const api={duel,patrol,advanceGuard,spawn,start,layout,build,rocks,impact};globalThis.VoidVRCastle=api;if(typeof module==='object')module.exports=api;
})();
