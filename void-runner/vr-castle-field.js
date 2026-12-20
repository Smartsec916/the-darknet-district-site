/* Equipment and temporary objectives for the castle simulation. All state belongs to this visit. */
(function(){
 const attacker='siege-attacker';
 const spawn=[-12,1.7,-27];
 const rocks=[[-10,-20,12,8,5.8],[-15,-17,6,7,4.2],[-4,-19,4,4,3.3]];
 const towers=[[-4,-14],[4,-17]];
 const battery={attack:[5,-22],defend:[3.9,2.6]};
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
  for(const {tool,x,z} of stores(role))add(tool,tool==='arrows'?'REFILL QUIVER':'TAKE '+tool.toUpperCase(),x,z).targetSolid='castle-'+role+'-'+tool;
  towers.forEach(([x,z],i)=>{solids.push(hull('tower-'+i,x,z,1.6,2,4));if(attack)add('tower-'+i,'PUSH SIEGE TOWER',x,z-1.25).targetSolid='castle-tower-'+i;});
  for(const [side,[x,z]] of Object.entries(battery)){
   solids.push(hull('catapult-'+side,x,z,1.5,2.1,1.5));if(side===(attack?'attack':'defend'))add('catapult','LAUNCH CATAPULT',x,z,3).targetSolid='castle-catapult-'+side;
  }
  if(attack)add('ram','PICK UP RAM',-5,-27);
  return {solids,interactions};
 }
 async function build(k,role){
  const B=k.B,attack=role===attacker,root=new B.TransformNode('castle-field',k.scene);root.parent=k.parent;
  const wood=k.material('siege-oak',{color:'wood-floor-color',hex:'#946648'}),iron=k.material('siege-iron',{hex:'#616768',spec:.42}),
   brass=k.material('siege-brass',{hex:'#d49c52',spec:.35}),cloth=k.material('siege-standard',{color:'fabric-color',hex:attack?'#a94637':'#407395'});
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
    round(n,[.27,.115,.27],[0,.16,0],brass,face);
    round(n,[.23,.15,.23],[0,.16,0],iron,face);
    for(const sign of [-1,1])round(n,[.18,.047,.12],[0,.16,sign*.095],brass,[sign*Math.PI/2,0,0]);
    for(let i=0;i<12;i++){
     const a=i*Math.PI/6;
     round(n,[.022,.104,.022],[.378*Math.cos(a),.16+.378*Math.sin(a),0],brass,face);
    }
   }
   if(tool==='bow'){for(const sign of [-1,1]){box(n,[.06,.48,.055],[.06,sign*.22,0],wood,[0,0,-sign*.25]);box(n,[.045,.32,.05],[.17,sign*.60,0],wood,[0,0,-sign*.45]);}box(n,[.012,1.46,.014],[.24,0,0],brass);}
   if(tool==='arrows'){round(n,[.21,.49,.24],[0,-.02,0],wood);for(let i=0;i<4;i++)box(n,[.024,.62,.024],[i*.042-.06,.28,.02],brass);}
   if(tool==='ram'){round(n,[.34,1.7,.34],[0,0,0],wood,[Math.PI/2,0,0]);for(const z of [-.68,.68])round(n,[.38,.21,.38],[0,0,z],iron,[Math.PI/2,0,0]);}
   return n;
  }
  const rackItems=new Map();
  for(const camp of [attacker,'siege'])for(const {tool,x,z} of stores(camp)){
   const rack=node('rack',x,0,z);box(rack,[1.28,.13,.46],[0,.69,0]);for(const dx of [-.46,.46])box(rack,[.095,.66,.36],[dx,.33,0]);
   const item=model(tool,rack);if(camp===role)rackItems.set(tool,item);item.position.y=tool==='bow'?1.44:.99;
  }
  const gate=node('gate',0,0,-5.45);for(let i=-4;i<=4;i++)box(gate,[.3,2.53,.17],[i*.315,1.265,0]);for(const y of [.4,1.85])box(gate,[2.82,.12,.24],[0,y,0],iron);
  for(const x of [-1.28,-.94,-.61,-.26,.26,.61,.94,1.28])for(const y of [.4,1.85])
   round(gate,[.064,.294,.064],[x,y,0],brass,[Math.PI/2,0,0]);
  for(const side of [-1,1])for(const z of [-.1,.1])box(gate,[.12,1.81,.066],[side*.7,1.125,z],wood,[0,0,-side*.73]);
  const ramStand=node('field-ram',-5,.65,-27);model('ram',ramStand);
  const keepFlag=node('keep-standard',-3.78,0,-6),campFlag=node('camp-standard',5,0,-18.5);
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
   for(let i=0;i<9;i++)box(n,[.63,.06,.09],[0,.64+i*.36,-.88]);for(const dx of [-.53,0,.53])box(n,[.49,.76,.12],[dx,3.9,.88]);
   for(const sign of [-1,1]){
    for(let i=0;i<7;i++)box(n,[.09,.146,1.87],[sign*.77,3.22+i*.154,0],wood);
    for(const y of [1.31,2.78])for(const dir of [-1,1])
     box(n,[.092,.105,2.11],[sign*.763,y,0],wood,[dir*.708,0,0]);
    for(const y of [.66,2.08,3.63,4.15])box(n,[.125,.085,2],[sign*.78,y,0],iron);
    box(n,[.08,1.37,.69],[sign*.86,3.51,0],cloth);
    box(n,[.024,.32,.32],[sign*.91,3.55,0],brass,[.785,0,0]);
   }
   const bridge=node('drawbridge',0,3.59,.86,n);box(bridge,[1.45,.11,1.95],[0,0,.95]);bridge.rotation.x=-Math.PI/2;bridges.push(bridge);
   box(n,[.73,1.05,.06],[0,2.84,-.91],cloth);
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
  function overlay(g,w,h){
   g.save();g.translate(0,-84);g.font='14px sans-serif';g.fillStyle='rgba(12,16,20,.82)';g.fillRect(16,h-99,Math.min(382,w-32),54);
   g.fillStyle='#f0e4c9';g.fillText((attack?'Attacker':'Defender')+'   ·   '+([equipped,offhand&&'shield'].filter(Boolean).join(' + ')||'Press E at your equipment rack')+(equipped==='bow'?'   ·   '+arrows+' arrows':''),27,h-77);
   const objective=attack?(gateHP?'Gate integrity '+gateHP+'/3':'Gate breached'):(campHP?'Camp standard '+campHP+'/3':'Field standard captured');
   g.fillText(guard?'Guard raised':warning?'Incoming volley · guard or move':objective+(equipped==='sword'?'   ·   LMB swing':'')+(offhand?'   ·   RMB guard':''),27,h-56);g.restore();
  }
  const active=()=>typeof walkingLocation!=='undefined'&&walkingLocation?.id==='vr-suite'&&typeof walker!=='undefined'&&walker;
  const say=t=>announce(t);
  function equip(tool){
   const shield=tool==='shield';
   const returning=shield?!!offhand:equipped===tool;
   if(equipped==='ram')ramStand.setEnabled(true);
   if(!shield||equipped!=='sword'){
    hand?.dispose();hand=null;equipped='';
    if(!shield&&!returning){equipped=tool;hand=model(tool,held);}
   }
   if(shield||tool==='bow'||tool==='ram'){
    offhand?.dispose();offhand=null;guard=0;
    if(shield&&!returning)offhand=model('shield',held);
   }
   if(tool==='ram')ramStand.setEnabled(false);
   for(const [name,item] of rackItems){
    if(name==='arrows')continue;
    const taken=name==='shield'?!!offhand:equipped===name;
    item.setEnabled(!taken);
    const spot=walkingLocation.interactions.find(s=>s.id==='vr-castle-'+name);
    if(spot)spot.label=(taken?'RETURN ':'TAKE ')+name.toUpperCase();
   }
   say(returning?'Equipment returned.':shield?'Shield equipped. Right-click to guard.':tool==='sword'?'Sword equipped. Left-click to swing.':tool==='ram'?'Ram lifted. Use Fire at the gate.':'Bow equipped. Use Fire to loose an arrow.');
  }
  function block(){
   if(!offhand||!active())return;
   guard=2.5;say('Shield raised.');
  }
  function damage(power){
   if(attack){if(!gateHP)return;gateHP=Math.max(0,gateHP-power);if(!gateHP){gate.setEnabled(false);keepFlag.setEnabled(false);const h=walkingLocation.solids.find(s=>s.id==='castle-gate');if(h)h.open=true;}say(gateHP?'Gate integrity '+gateHP+'/3.':'Gate breached. The courtyard is open.');}
   else{if(!campHP)return;campHP=Math.max(0,campHP-power);if(!campHP)campFlag.setEnabled(false);say(campHP?'Camp standard '+campHP+'/3.':'The defenders captured the field standard.');}
  }
  function flight(from,to,arc,duration,arrow,finish){
   const m=arrow?box(root,[.035,.035,.67],from,brass):round(root,[.35,.36,.34],from,iron);
   m.rotation.y=Math.atan2(to[0]-from[0],to[2]-from[2]);flights.push({m,from,to,arc,duration,time:0,finish});
  }
  const target=()=>attack?[0,1.6,-5.7]:[5.4,1.7,-18.5];
  function fire(){
   const w=active();if(!w||cooldown>0)return;if(!equipped)return block();
   cooldown=.45;bonus=.28;
   guard=0;
   const bow=equipped==='bow';if(bow&&!arrows){say('Quiver empty. Refill at your equipment rack.');return;}if(bow)arrows--;
   const dir=[Math.sin(w.yaw)*Math.cos(w.pitch),-Math.sin(w.pitch),Math.cos(w.yaw)*Math.cos(w.pitch)],t=target();
   // Resolve against simulation props only. Stop the trace at intervening castle walls and rocks.
   let hit=false,end=[w.x,w.y,w.z];const range=bow?54:equipped==='ram'?3:2.6;
   for(let d=.25;d<=range;d+=.25){end=[w.x+dir[0]*d,w.y+dir[1]*d,w.z+dir[2]*d];
    if(Math.hypot(end[0]-t[0],end[2]-t[2])<1.2&&Math.abs(end[1]-t[1])<1.35){hit=true;break;}
    if(end[1]<0||walkingLocation.solids.some(s=>!s.open&&Math.abs(end[0]-s.position[0])<s.size[0]/2&&Math.abs(end[2]-s.position[2])<s.size[2]/2&&Math.abs(end[1]-s.position[1])<s.size[1]/2))break;
   }
   if(bow)flight([w.x,w.y-.18,w.z],end,0,.25,true,()=>{if(hit)damage(1);});else if(hit)damage(equipped==='ram'?2:1);
  }
  function interact(id){
   if(!id.startsWith('castle-'))return false;
   const tool=id.slice(7);
   if(tool==='arrows'){arrows=8;say('Quiver refilled · 8 arrows.');}
   else if(tool==='ram'&&equipped==='ram'){ramStand.position.set(walker.x,.65,walker.z);ramStand.setEnabled(true);hand.dispose();hand=null;equipped='';say('Ram set down.');}
   else if(['sword','shield','bow','ram'].includes(tool))equip(tool);
   else if(tool==='catapult'&&!flights.some(f=>f.arm)){const [x,z]=battery[side];flight([x,1.65,z],target(),5,1.25,false,()=>damage(1));flights.at(-1).arm=arms[side];say('Catapult launched.');}
   else if(tool.startsWith('tower-')){const i=Number(tool.slice(-1)),e=engines[i];if(e.position.z>=-6.651){walker.x=e.position.x;walker.z=-3.95;say('You cross the tower bridge into the courtyard.');}
    else{travel[i]=Math.min(-6.65-e.position.z,2.8);say('Pushing the tower toward the wall.');}}
   return true;
  }
  function tick(dt){
   const w=active();if(!w||mode!=='walking')return;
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
    if(offhand){
     offhand.scaling.setAll(.76);
     offhand.position.set(guard?-.26:-.5,guard?-.35:-.48,.87);
    }
   }
   const ramSpot=walkingLocation.interactions.find(s=>s.id==='vr-castle-ram');if(ramSpot){ramSpot.position[0]=equipped==='ram'?w.x:ramStand.position.x;ramSpot.position[2]=equipped==='ram'?w.z:ramStand.position.z;ramSpot.label=equipped==='ram'?'SET DOWN RAM':'PICK UP RAM';}
   engines.forEach((e,i)=>{if(!travel[i])return;const n=Math.min(travel[i],dt*2);travel[i]-=n;e.position.z+=n;
    const h=walkingLocation.solids.find(s=>s.id==='castle-tower-'+i),p=walkingLocation.interactions.find(s=>s.id==='vr-castle-tower-'+i);if(h)h.position[2]=e.position.z;if(p){p.position[2]=e.position.z-1.25;if(e.position.z>=-6.651){p.label='CROSS TOWER BRIDGE';bridges[i].rotation.x=0;}}});
   for(let i=flights.length-1;i>=0;i--){const f=flights[i],t=Math.min(1,(f.time+=dt)/f.duration);f.m.position.set(...f.from.map((v,j)=>v+(f.to[j]-v)*t+(j===1?4*f.arc*t*(1-t):0)));if(f.arm)f.arm.rotation.x=-.42+1.15*Math.sin(Math.PI*t);if(t===1){f.m.dispose();flights.splice(i,1);f.finish();}}
   // An arcade volley challenges a player who carries equipment into the open approach.
   if((equipped||offhand)&&gateHP&&campHP&&((Math.abs(w.x)<6&&w.z<-7&&w.z>-16)||(!attack&&Math.abs(w.x)<2&&w.z>-3&&w.z<2))){volley+=dt;if(volley>=5&&!warning){warning=true;say('Incoming volley · raise a shield or leave the approach.');}
    if(volley>=7){if(guard)say('Volley blocked.');else{w.x=attack?spawn[0]:0;w.z=attack?spawn[2]:1.7;say('Volley hit · back at your starting point.');}volley=0;warning=false;}}
   else{volley=0;warning=false;}
  }
  return {tick,interact,fire,block,overlay};
 }
 const api={spawn,layout,build,rocks};globalThis.VoidVRCastle=api;if(typeof module==='object')module.exports=api;
})();
