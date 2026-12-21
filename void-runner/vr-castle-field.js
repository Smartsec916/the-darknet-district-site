/* Equipment and temporary objectives for the castle simulation. All state belongs to this visit. */
(function(){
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
  const solo={slots:[null,null,null,null],hp:[3,3,3,3],hits:[0,0,0,0],down:[false,false,false,false],towers:[-14,-17],shots:[null,null]};
  solo.slots[team*2]='you';
  const match=()=>shared?rp.vrSession?.siege:solo;
  let aiming=false,climb=null,reload=0,lastHits=null,aimPoint=null;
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
  const sentries=[[-2,-12],[6,-16],[-2.25,-1.3],[2.4,.2]].map(([x,z],i)=>{
   const n=node('sentry-'+i,x,0,z),jersey=colors[i>>1];
   for(const s of [-1,1]){
    box(n,[.155,.72,.19],[s*.12,.41,0],iron);
    box(n,[.19,.2,.34],[s*.12,.11,.05],wood);
    box(n,[.16,.54,.17],[s*.3,1.19,.09],iron,[-.4,0,0]);
    round(n,[.23,.16,.19],[s*.29,1.44,.02],steel);
   }
   round(n,[.59,.76,.48],[0,1.08,0],jersey);
   round(n,[.55,.08,.55],[0,1,0],wood);
   round(n,[.39,.32,.34],[0,1.62,0],steel);
   round(n,[.36,.11,.05],[0,1.825,0],iron);
   box(n,[.28,.055,.04],[0,1.64,.169],wood);
   box(n,[.05,.24,.045],[0,1.63,.185],brass);
   box(n,[.1,.29,.27],[0,1.88,-.03],jersey);
   round(n,[.63,.07,.63],[-.24,1.05,.35],jersey,[Math.PI/2,0,0]);
   round(n,[.21,.1,.21],[-.24,1.05,.38],brass,[Math.PI/2,0,0]);
   box(n,[.08,.84,.05],[.36,1.31,.29],steel,[-.35,0,-.14]);
   box(n,[.33,.06,.08],[.31,1,.39],brass);
   for(const mat of [wood,iron,steel,brass,jersey]){
    const parts=n.getChildMeshes().filter(m=>m.material===mat);
    if(parts.length>1)B.Mesh.MergeMeshes(parts,true,true).setParent(n);
   }
   return {n,x,z,wait:0};
  });
  function respawn(){
   climb=null;aiming=false;drawTime=null;aim(walker);
   const [x,y,z]=start(role,match()?.slots.indexOf(rp?.me));
   Object.assign(walker,{x,y,z,height:0,rampart:false});
   say('Hit! Back at your starting point.');
  }
  function fighters(state){
   const peers=shared?rp.peers:[];
   return sentries.map((bot,i)=>{
    const id=state.slots[i];
    if(!id)return state.down[i]?null:bot;
    return peers.find(p=>p.id===id);
   });
  }
  function updateSlots(state,w,dt){
   const me=state.slots.indexOf(shared?rp.me:'you');
   if(me>=0&&lastHits!==null&&lastHits!==state.hits[me])respawn();
   lastHits=me<0?null:state.hits[me];
   const players=fighters(state);
   sentries.forEach((b,i)=>{
    if(!shared&&b.wait>0&&(b.wait-=dt)<=0)solo.down[i]=false;
    b.n.setEnabled(!state.slots[i]&&!state.down[i]);
    const peer=players[i],badge=badges[i];
    badge.setEnabled(!!state.slots[i]&&!!peer&&i!==me);
    if(badge.isEnabled())badge.position.set(peer.x,2.28+(peer.footY||0),peer.z);
    if(!b.n.isEnabled())return;
    const foe=(i>>1)!==team?w:players[team?0:2]||players[team?1:3];
    if(foe)b.n.rotation.y=Math.atan2(foe.x-b.x,foe.z-b.z);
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
   const name=which?'defend':'attack',[ax,az]=battery[name],z=which?-18.5:-5.56;
   arms[name].parent.rotation.y=Math.atan2(x-ax,z-az);
   flight([ax,1.65,az],[x,y,z],5,1.25,false,()=>{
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
   const text=drawTime!==null?'Draw '+Math.round(drawTime/1.15*100)+'%   ·   Release to shoot':aiming?'AIM · '+(['Gate','Camp','Left wall','Right wall'][hit]||'Miss')+'   ·   Fire to launch   ·   Guard to cancel':
    climb?'Climbing siege tower':('Attack '+count(0)+'/2   ·   Defend '+count(2)+'/2   ·   Vacancies filled by NPCs');
   g.fillStyle='#091018dd';g.fillRect(w/2-220,h-129,440,29);g.fillStyle='#ffe2a6';g.fillText(text,w/2,h-109);g.restore();

   g.save();g.translate(0,-84);g.font='14px sans-serif';g.fillStyle='rgba(12,16,20,.82)';g.fillRect(16,h-99,Math.min(382,w-32),54);
   g.fillStyle='#f0e4c9';g.fillText((attack?'Attacker':'Defender')+'   ·   '+([equipped,offhand&&'shield'].filter(Boolean).join(' + ')||'Press E at your equipment rack')+(equipped==='bow'?'   ·   '+arrows+' arrows':''),27,h-77);
   const objective=attack?(gateHP?'Gate integrity '+gateHP+'/3':'Gate breached'):(campHP?'Camp standard '+campHP+'/3':'Field standard captured');
   g.fillText(guard?'Guard raised':warning?'Incoming volley · guard or move':objective+(equipped==='bow'?'   ·   Hold LMB to draw':'')+(equipped==='sword'?'   ·   LMB swing':'')+(offhand?'   ·   RMB guard':''),27,h-56);g.restore();
  }
  const active=()=>typeof walkingLocation!=='undefined'&&walkingLocation?.id==='vr-suite'&&typeof walker!=='undefined'&&walker;
  const say=t=>announce(t);
  let drawTime=null;
  function equip(tool){
   drawTime=null;
   const next=tool==='shield'?'sword':tool;
   const returning=equipped===next;
   if(equipped==='ram')ramStand.setEnabled(true);
   hand?.dispose();offhand?.dispose();hand=offhand=null;guard=0;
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
   if(!offhand||!active())return;
   if(shared)rp.siege('guard');
   guard=2.5;say('Shield raised.');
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
   const w=active();if(!w||cooldown>0||climb)return;
   if(aiming){
    aim(w);if(!aiming)return;
    if(reload>0){say('Reloading catapult.');return;}
    const [x,y]=aimPoint;
    if(shared)rp.siege('launch',x,y);else launch(team,x,y);
    reload=2.25;aiming=false;aim(w);return;
   }
   if(!equipped)return block();
   const bow=equipped==='bow';
   if(bow&&strength===undefined){
    if(!arrows){say('Refill your quiver at the rack.');return;}
    drawTime??=0;return;
   }
   cooldown=.45;bonus=.28;
   guard=0;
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
    if(victim>=0){
     if(shared)rp.siege('hit',victim,bow?1:0);
     else{solo.down[victim]=true;sentries[victim].wait=8;}
    }else if(hit)damage(bow?0:equipped==='ram'?2:1);
   };
   if(bow)flight([w.x,w.y,w.z],end,9.81*seconds*seconds/8,seconds,true,resolve);else resolve();
  }
  function interact(id){
   if(!id.startsWith('castle-'))return false;
   if(climb)return true;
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
  function tick(dt){
   const w=active();if(!w||mode!=='walking')return;
   const state=match();if(!state)return;
   syncDamage(state);debris(dt);updateSlots(state,w,dt);
   reload=Math.max(0,reload-dt);if(aiming)aim(w);
   w.siegeAim=aiming;
   if(aiming)w.y=attack?4.7:6;
   if(climb)ascend(w,dt);
   for(let i=0;i<2;i++){
    travel[i]=Math.max(0,state.towers[i]-engines[i].position.z);
    const shot=state.shots[i];
    if(shot&&shot.id!==lastShot[i]){lastShot[i]=shot.id;launch(i,shot.x,shot.y);}
   }
   cooldown=Math.max(0,cooldown-dt);guard=Math.max(0,guard-dt);bonus=Math.max(0,bonus-dt);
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
     if(drawTime!==null)drawTime=Math.min(1.15,drawTime+dt);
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
   // An arcade volley challenges a player who carries equipment into the open approach.
   const enemy=sentries.find((b,i)=>(i>>1)!==team&&b.n.isEnabled()&&Math.hypot(w.x-b.x,w.z-b.z)<23);
   if(enemy&&!climb&&!aiming&&(equipped||offhand)&&gateHP&&campHP&&((Math.abs(w.x)<6&&w.z<-7&&w.z>-16)||(!attack&&Math.abs(w.x)<2&&w.z>-3&&w.z<2))){volley+=dt;if(volley>=5&&!warning){warning=true;say('Incoming volley · raise a shield or leave the approach.');}
    if(volley>=7){const {x,z}=w;flight([enemy.x,1.5,enemy.z],[w.x,w.y,w.z],3,.55,true,()=>{if(guard)say('Volley blocked.');else if(!climb&&Math.hypot(w.x-x,w.z-z)<1.3)respawn();});volley=0;warning=false;}}
   else{volley=0;warning=false;}
  }
  return {tick,interact,fire,release,block,overlay,drawBow(){if(equipped==='bow'&&!aiming)fire();}};
 }
 const api={spawn,start,layout,build,rocks,impact};globalThis.VoidVRCastle=api;if(typeof module==='object')module.exports=api;
})();
