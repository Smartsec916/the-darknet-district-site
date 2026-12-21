/* Equipment and temporary objectives for the castle simulation. All state belongs to this visit. */
(function(){
// Castle patrols run locally for solo visits and on the hub for shared visits.
// Keep this pure simulation in sync across the two independently deployed roots.
const treasure=[0,4.19];
// Tower meshes can be batched after construction. Keep their local timber
// dimensions and test each short arc segment in the moving tower's frame.
function towerSegment(parts,from,to,cx,cz,bridgeAngle){
 return parts.some(({p,size,rot,bridge})=>{
  const angle=bridge?bridgeAngle:rot[0]||rot[2],c=Math.cos(angle),s=Math.sin(angle);
  function local([x,y,z]){
   x-=cx;y-=bridge?3.59:0;z-=cz+(bridge ? .86:0);
   if(!bridge){x-=p[0];y-=p[1];z-=p[2];}
   if(!bridge&&rot[2])return [c*x+s*y,c*y-s*x,z];
   return [x,c*y+s*z,c*z-s*y-(bridge?p[2]:0)];
  }
  const a=local(from),b=local(to);
  let lo=0,hi=1;
  for(let j=0;j<3;j++){
   const half=size[j]/2,d=b[j]-a[j];
   if(Math.abs(d)<1e-8){if(Math.abs(a[j])>half)return false;continue;}
   const u=(-half-a[j])/d,v=(half-a[j])/d;
   lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
   if(hi<lo)return false;
  }
  return true;
 });
}
// Sample the same parabola used by flight. Tower movement hulls include air,
// so only a segment crossing an actual piece of the tower stops an arrow.
function traceArrow(w,strength,team,targets,solids,towerHit,campStanding){
 const speed=26+24*strength,dx=Math.sin(w.yaw)*Math.cos(w.pitch),dy=-Math.sin(w.pitch),dz=Math.cos(w.yaw)*Math.cos(w.pitch);
 let from=[w.x,w.y,w.z];
 for(let n=1;n<=432;n++){
  const d=n/8,seconds=d/speed,x=w.x+dx*d,y=w.y+dy*d-4.905*seconds*seconds,z=w.z+dz*d;
  const end=[x,y,z],shot={end,seconds,victim:-1};
  if(y<0)return shot;
  for(const s of solids){
   if(s.open)continue;
   const [cx,cy,cz]=s.position;
   if(s.id?.startsWith('castle-tower-')){
    if(Math.abs(x-cx)<1.2&&Math.abs(z-cz)<3&&towerHit(Number(s.id.slice(-1)),from,end))
     return {...shot,cover:'tower'};
   }else if(Math.abs(x-cx)<s.size[0]/2&&Math.abs(y-cy)<s.size[1]/2&&Math.abs(z-cz)<s.size[2]/2){
    return s.id==='castle-gate'&&!team?{...shot,hit:true}:{...shot,cover:'cover'};
   }
  }
  const victim=targets.findIndex((p,i)=>p&&(i>>1)!==team&&Math.hypot(x-p.x,z-p.z)<.46&&y>=(p.footY||0)&&y<(p.footY||0)+2);
  if(victim>=0)return {...shot,victim};
  if(team&&campStanding&&Math.abs(z+18.5)<.08&&x>=4.96&&x<=5.9&&y>=1.22&&y<=2.28)return {...shot,hit:true};
  if(n===432)return shot;
  from=end;
 }
}
function loseLife(a,i){
 if(a.down[i]||a.winner)return;
 a.down[i]=true;
 a.lives[i]--;
 if(!a.lives[i]&&!a.lives[i^1])a.winner=i<2?'defend':'attack';
}
function patrol(i){
 const [x,z]=[[-10.5,-41.75],[-13.55,-43.2],[-2.15,-1.05],[2.25,.4]][i];
 return {x,z,y:0,next:0,swing:0,enemy:-1};
}
function duel(b,i,dt,guards,slots,down,hurt){
 let enemy=-1,best=1.63;
 for(let j=0;j<4;j++){
  if((j>>1)===(i>>1)||slots[j]||down[j])continue;
  const p=guards[j],d=Math.hypot(b.x-p.x,b.z-p.z,b.y-p.y);
  if(d<best){enemy=j;best=d;}
 }
 b.enemy=enemy;
 if(enemy<0){b.strike=0;return false;}
 b.strike=(b.strike||0)+dt;
 if(b.strike>=1.65){b.strike-=1.65;b.swing++;hurt(enemy,false);}
 return true;
}
function moveGuard(b,x,z,y,speed,dt){
 const dx=x-b.x,dz=z-b.z,dy=y-b.y,d=Math.hypot(dx,dz,dy);
 const f=d?Math.min(1,dt*speed/d):1;
 b.x+=dx*f;b.y+=dy*f;b.z+=dz*f;
 return f===1;
}
// [x,z,width,depth,height]. Leave the ram lane and both tower tracks open.
const rocks=[
 [-10,-20,12,8,5.8],[-15,-17,6,7,4.2],[-4,-19,4,4,3.3],
 // Keep the new cover at the camp outcrop, clear of the exposed approach.
 [-2.85,-21.55,1.94,2.32,2.46],[7.24,-17.56,1.93,2.21,2.31],
 [-2.52,-22.63,1.54,1.36,1.13],[7.83,-16.92,1.5,1.45,.98],
 // Extend the western ridge behind the left catapult's line of fire.
 [-16.7,-20.52,3.54,2.85,3.22],[-18.17,-19.86,1.92,1.83,1.38],
 [-17.17,-23.17,3.46,3.85,2.69],
 // The eastern cluster leaves a corridor to the original catapult.
 [8.65,-19.4,3.95,3.05,3.65],[10.63,-20.37,2.46,2.15,1.62],
 [7.98,-23.54,2.98,2.34,2.85],[12.58,-18.48,4.28,3.13,3.14],
 [11.21,-17.11,2.45,2.65,1.64],[9.42,-22.25,2.26,1.96,2.1],
 // Screen the rear camp while leaving a clear path around either end.
 [-10,-35.5,10.4,6.1,4.9],[-15.2,-36.3,4.9,4.4,3.5],[-5.7,-34.7,3.8,4.2,3.25]
];
function rockCover(b,p){
 // Sample the NPC bow arc against the same inset hulls as player arrows.
 const steps=Math.ceil(Math.hypot(p.x-b.x,p.z-b.z)*8);
 for(let i=1;i<steps;i++){
  const t=i/steps,x=b.x+(p.x-b.x)*t,z=b.z+(p.z-b.z)*t;
  const y=(1.4+b.y)*(1-t)+(1+p.y)*t+1.04*t*(1-t);
  if(rocks.some(([cx,cz,w,d,h])=>y<h&&Math.abs(x-cx)<w*.42&&Math.abs(z-cz)<d*.4))return true;
 }
 return false;
}
// A moving tower is visible from the front of the keep. Cover both bridges
// when both are active, keeping the swordsman on the player-led assault.
function wallPost(a,i,archer){
 const left=a.towers[0]>-14,right=a.towers[1]>-17;
 if(!left&&!right)return 0;
 if(!left||!right)return left?-1:1;
 const alone=a.slots[i^1]||a.down[i^1];
 if(!alone&&a.lead==null)return i===2?-1:1;
 const lead=a.lead??(a.towers[0]>=a.towers[1]?0:1);
 return (lead?1:-1)*(alone||!archer?1:-1);
}
// Commit to a staircase until clear of the rails. Reassignments on the
// rampart use the wall walk rather than cutting across open space.
function wallRoute(b,post,dt,side){
 const speed=post?3.6:2.15;
 if(!b.stair)b.stair=post||side;
 const x=b.stair*3.65;
 if(!b.leg)b.leg=1;
 if(b.leg===1){
  if(moveGuard(b,Math.max(-2.38,Math.min(2.38,b.x)),1.06,0,speed,dt))b.leg=2;
 }else if(b.leg===2){
  if(moveGuard(b,x,1.06,0,speed,dt))b.leg=3;
 }else if(b.leg===3){
  if(moveGuard(b,x,.52,0,speed,dt))b.leg=4;
 }else if(b.leg===4){
  if(moveGuard(b,x,-3.54,2.45,speed,dt))b.leg=5;
 }else{
  const mark=post?post*(b.bow?2.64:5.16):x;
  if(b.z> -4.23){moveGuard(b,x,-4.23,2.45,speed,dt);return;}
  moveGuard(b,mark,-4.23,2.45,speed,dt);
  return true;
 }
}
function advanceGuard(b,i,dt,a,hurt){
 const side=i%2?1:-1;
 if(i>=2){
  const assigned=!a.bows.some((on,j)=>on&&j>=2&&!a.down[j])&&i===a.slots.findIndex((id,j)=>j>=2&&!id&&!a.down[j]);
  const post=wallPost(a,i,assigned);
  // A relief guard already covering a bridge keeps it covered. A human bow
  // pickup frees the NPC to defend the same landing with sword and shield.
  if(!assigned)b.bow=false;
  if(assigned&&!b.bow&&!b.leg){
   if(moveGuard(b,-.7,1.74,0,2.25,dt))b.bow=true;
   return;
  }
  if(post||b.bow){
   const ready=wallRoute(b,post,dt,side);
   if(!ready||!b.bow)return;
   b.reload=Math.max(0,(b.reload||0)-dt);
   for(let j=0;j<2;j++){
    const p=a.guards[j];
    if(a.slots[j]||a.down[j]||p.z< -19||p.z> -5.4||rockCover(b,p))continue;
    b.enemy=j;
    if(!b.reload){b.reload=5;b.swing++;hurt(j,true);}
    break;
   }
   return;
  }
  if(b.leg){
   const x=b.stair*3.65;
   if(b.leg===5&&moveGuard(b,x,-3.54,2.45,2.5,dt))b.leg=4;
   else if(b.leg===4&&moveGuard(b,x,.52,0,2.5,dt))b.leg=3;
   else if(b.leg===3&&moveGuard(b,x,1.06,0,2.5,dt))b.leg=2;
   else if(b.leg<=2&&moveGuard(b,side*2,1.06,0,2.5,dt)){b.stair=b.leg=b.next=0;}
   return;
  }
  const intruder=a.guards.find((p,j)=>j<2&&!a.slots[j]&&!a.down[j]&&p.next>=8&&p.z<1.8);
  if(intruder){
   moveGuard(b,Math.min(2.44,Math.max(-2.44,intruder.x)),1,0,1.9,dt);
   return;
  }
  const route=[[side*2.1,-1.03],[side*.39,-1.02],[side*.39,-3.71],[side*.39,-.42],[side*1.97,.52]];
  const [x,z]=route[b.next%route.length];
  if(moveGuard(b,x,z,0,1.25,dt))b.next++;
  return;
 }
 const x=side*4,stair=side*3.65;
 const approach=[[.32+side*.77,i?-41.7:-40.45],[.46+side*.8,-21.7],[1.35+side*.8,i?-18.6:-15.6]];
 if(b.next<3){
  if(moveGuard(b,...approach[b.next],0,2.24,dt))b.next++;
  return;
 }
 if(b.next===3){
  // Give a human time to finish a push sequence before resuming NPC duty.
  if(b.yieldPush>0)return;
  // Catch up to a player-pushed tower. Only push while physically behind it.
  const z=a.towers[i];
  if(moveGuard(b,x,z-1.48,0,2.24,dt)){
   if(z>=-6.65)b.next++;
   else{
    a.towers[i]=Math.min(-6.65,z+dt*.94);
    b.z=a.towers[i]-1.48;
   }
  }
  return;
 }
 const route=[[x,-8.13,3.7],[x,-5.75,3.7],[stair,-4.23,2.45],[stair,-3.54,2.45],
  [stair,.52,0],[stair,1.02,0],[2.28,1.14,0],[2.28,3.72,0],[1.17,4.05,0]];
 const target=route[b.next-4];
 if(target){
  if(moveGuard(b,...target,b.next===4?1.48:1.9,dt))b.next++;
 }else{
  b.opening=(b.opening||0)+dt;
  if(b.opening>=1){a.chest=true;a.winner='attack';}
 }
}
function march(a,i,dt,hurt){
 const b=a.guards[i];
 if(a.winner||a.slots[i]||a.down[i])return;
 if(b.yieldPush>0)b.yieldPush-=dt;
 if(!duel(b,i,dt,a.guards,a.slots,a.down,hurt))advanceGuard(b,i,dt,a,hurt);
}
 const teamColors=['#b0412b','#285e9a'];
 const attacker='siege-attacker';
 const spawn=[-12,1.7,-43];
 const towers=[[-4,-14],[4,-17]];
 const battery={attack:[5,-22],defend:[3.9,2.6],west:[-22,-15.4]};
 const guns=['attack','defend','west'];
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
  const attack=role===attacker,x=attack?-12:-4.4,z=attack?spawn[2]-3:2.55;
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
   solids.push(hull('catapult-'+side,x,z,1.5,2.1,1.5));if((side!=='defend')===attack)add(side==='west'?'catapult-west':'catapult','AIM CATAPULT · 3/3',x,z,3).targetSolid='castle-catapult-'+side;
  }
  solids.push(hull('treasure',...treasure,1.32,.72,.93));
  if(attack)add('treasure','OPEN TREASURE CHEST',...treasure,1.95).targetSolid='castle-treasure';
  if(attack)add('ram','PICK UP RAM',-5,spawn[2]);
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
 async function build(k,role,stone,defenderCloth){
  const B=k.B,attack=role===attacker,root=new B.TransformNode('castle-field',k.scene);root.parent=k.parent;
  const wood=k.material('siege-oak',{color:'wood-floor-color',hex:'#946648'}),iron=k.material('siege-iron',{hex:'#616768',spec:.42}),
   brass=k.material('siege-brass',{hex:'#d49c52',spec:.35}),cloth=k.material('siege-standard',{color:'fabric-color',hex:teamColors[0]});
  const node=(name,x,y,z,parent=root)=>{const n=new B.TransformNode('siege-'+name,k.scene);n.parent=parent;n.position.set(x,y,z);return n;};
  const towerParts=[];
  function part(parent,shape,size,p,m,rot=[0,0,0]){
   if(parent.towerCover)towerParts.push({p,size:shape==='box'?size:[size[0],size[1],size[0]],rot,bridge:parent.towerCover==='bridge'});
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
   const sink=i<3?0:h*.16;
   const fit=node('rock-cover',x,-sink,z);rock.parent=fit;
   rock.position.set(-center.x,-min.y,-center.z);fit.scaling.set(w*1.14/size.x,(h+sink)/size.y,d*1.14/size.z);
  }
  // A dark bedrock ridge fills seams between the overlapping scans at eye height.
  const core=node('rock-cover',-10,0,-20);
  const ridge=B.MeshBuilder.CreateIcoSphere('bedrock',{radius:1,subdivisions:2,flat:true},k.scene);
  ridge.parent=core;ridge.position.y=.4;ridge.scaling.set(5.3,3.6,2.8);
  ridge.material=k.material('granite',{color:'bark-color',normal:'bark-normal',scale:3,hex:'#716f65',spec:0});
  let seed=851;const random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  const border=[],plants=[],tufts=[];
  for(let i=0;i<210;i++){const a=random()*Math.PI*2,r=1+random()*.21,x=Math.sin(a)*53*r,z=Math.cos(a)*60*r;
   if(i<38&&Math.sin(a*3+.4)>.2)border.push({p:[x,-.36,z],s:1.3+random()*3.4,r:a});}
  for(let i=0;i<3450;i++){const x=(random()-.5)*110,z=(random()-.5)*122;
   if(Math.abs(x)<8&&z>-43&&z<7||x>-17&&x<-4&&z<-38&&z>-48)continue;
   const item={p:[x,0,z],r:random()*6.28,s:.4+random()*.7};(i%8===0?plants:tufts).push(item);}
  // Broken verges leave the centre of the approach clear for the ram.
  for(let i=0;i<1220;i++){
   const z=-39+random()*32,x=(z<-23?0:2*Math.sin(Math.PI*(-z-7)/16))+(random()<.5?-1:1)*(1.19+random()**2*6);
   if(Math.abs(x)>3&&Math.abs(x)<5&&z<-12)continue;
   (i%13?tufts:plants).push({p:[x,0,z],s:.55+random()*1.14,r:random()*6.28});
  }
  k.scatter(boulder,border);k.scatter(fern,plants);k.scatter(grass,tufts);
  const path=k.material('siege-track',{color:'forest-floor-color',normal:'forest-floor-normal',hex:'#9f9076'});
  const points=[[-13,-44],[-9,-43],[-5,-41],[-1,-39],[0,-35],[.55,-31],[.12,-26],[0,-22],[2,-18],[2,-13],[.2,-9],[0,-5.6]];
  const banks=[-1,1].map(sign=>points.map(([x,z],i)=>{const [ax,az]=points[Math.max(0,i-1)],[bx,bz]=points[Math.min(points.length-1,i+1)],len=Math.hypot(bx-ax,bz-az);
   return new B.Vector3(x+sign*(1.6+random()*.52)*(bz-az)/len,.035,z-sign*(1.6+random()*.52)*(bx-ax)/len);}));
  const track=B.MeshBuilder.CreateRibbon('castle-approach',{pathArray:banks,sideOrientation:B.Mesh.DOUBLESIDE},k.scene);
  const uv=[];for(let face=0;face<2;face++)for(let side=0;side<2;side++)for(let i=0;i<points.length;i++)uv.push(side,i);
  track.setVerticesData(B.VertexBuffer.UVKind,uv);k.mesh(track,path);
  path.specularColor=B.Color3.Black();path.opacityTexture=k.paint('trail-edges',128,16,(g,w,h)=>{const fade=g.createLinearGradient(0,0,w,0);fade.addColorStop(0,'black');fade.addColorStop(.28,'white');fade.addColorStop(.72,'white');fade.addColorStop(1,'black');g.fillStyle=fade;g.fillRect(0,0,w,h);});path.opacityTexture.getAlphaFromRGB=true;
  // The attacker camp and siege towers carry the attacking team's red.
  const camp=node('camp-awning',-9,0,spawn[2]-3.4);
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
  const chest=node('treasure',treasure[0],.03,treasure[1]);
  const lid=node('lid',0,.59,.34,chest);
  box(chest,[1.28,.56,.68],[0,.29,0]);
  box(lid,[1.32,.17,.72],[0,.085,-.34]);
  box(lid,[1.32,.11,.57],[0,.22,-.34]);
  box(lid,[1.32,.06,.36],[0,.3,-.34]);
  for(const side of [-1,1]){
   box(chest,[.092,.59,.7],[side*.46,.3,0],iron);
   box(lid,[.096,.2,.74],[side*.46,.085,-.34],iron);
   for(const h of [.12,.45])round(chest,[.05,.03,.05],[side*.46,h,-.356],brass,[Math.PI/2,0,0]);
  }
  for(const h of [.05,.555])box(chest,[1.31,.06,.71],[0,h,0],brass);
  box(lid,[.18,.28,.05],[0,-.023,-.72],brass);
  box(lid,[.045,.09,.014],[0,-.068,-.751],iron);
  for(let j=-4;j<=4;j++)round(chest,[.14,.06+(j*j%5)*.025,.14],[j*.12,.61,Math.sin(j)*.18],brass);
  const gate=node('gate',0,0,-5.45);for(let i=-4;i<=4;i++)box(gate,[.3,2.53,.17],[i*.315,1.265,0]);for(const y of [.4,1.85])box(gate,[2.82,.12,.24],[0,y,0],iron);
  for(const x of [-1.28,-.94,-.61,-.26,.26,.61,.94,1.28])for(const y of [.4,1.85])
   round(gate,[.064,.294,.064],[x,y,0],brass,[Math.PI/2,0,0]);
  for(const side of [-1,1])for(const z of [-.1,.1])box(gate,[.12,1.81,.066],[side*.7,1.125,z],wood,[0,0,-side*.73]);
  const ramStand=node('field-ram',-5,.65,spawn[2]);model('ram',ramStand);
  const keepFlag=node('keep-standard',-2.25,0,-6.36),campFlag=node('camp-standard',5,0,-18.5);
  for(const flag of [keepFlag,campFlag]){round(flag,[.08,2.4,.08],[0,1.2,0],wood);box(flag,[.89,1.05,.045],[.45,1.75,0],flag===keepFlag?defenderCloth:cloth);}
  function wheels(n){for(const x of [-.82,.82])for(const z of [-.68,.68]){
   const side=Math.sign(x),axis=[0,0,Math.PI/2];
   round(n,[.7,.17,.7],[x,.35,z],iron,axis);
   round(n,[.61,.184,.61],[x,.35,z],wood,axis);
   for(let i=0;i<4;i++)box(n,[.05,.064,.59],[x+side*.1,.35,z],iron,[i*Math.PI/4,0,0]);
   round(n,[.18,.32,.18],[x,.35,z],brass,axis);
  }}
  const bridges=[];
  const engines=towers.map(([x,z],index)=>{const n=node('tower',x,0,z);n.towerCover=index===0;wheels(n);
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
   const bridge=node('drawbridge',0,3.59,.86,n);bridge.towerCover=index===0?'bridge':null;box(bridge,[1.45,.11,1.95],[0,0,.95]);bridge.rotation.x=-Math.PI/2;bridges.push(bridge);

   return n;});
  function towerHit(i,from,to){
   const {x,z}=engines[i].position;
   return towerSegment(towerParts,from,to,x,z,bridges[i].rotation.x);
  }
  const arms={};
  for(const [side,[x,z]] of Object.entries(battery)){const n=node('catapult',x,0,z);n.rotation.y=Math.atan2(-x,(side==='defend'?-18.5:-5.56)-z);wheels(n);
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
  const flights=[],travel=[0,0],reload=[0,0,0];
  const rp=globalThis.VoidRemotePlayers;
  const shared=!!rp?.vrSession?.siege;
  const team=attack?0:1;
  const solo={lives:[3,3,3,3],bows:[false,false,false,false],winner:null,chest:false,health:[100,100,100,100],slots:[null,null,null,null],hp:[3,3,3,3],hits:[0,0,0,0],down:[false,false,false,false],towers:[-14,-17],ammo:[3,3,3],shots:[null,null,null]};
  solo.slots[team*2]='you';
  const match=()=>shared?rp.vrSession?.siege:solo;
  let aiming=false,climb=null,gun=team,lastEnemy=-1,lastMelee=false,scan=0,aimPoint=null;
  const hp=[3,3,3,3],lastShot=[0,0,0],falling=[];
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
  const colors=teamColors.map((hex,i)=>k.material('tabard-'+i,{hex}));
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
   const bow=i>=2?model('bow',n):null;
   if(bow){bow.setEnabled(false);bow.position.set(-.23,1.29,.49);bow.rotation.y=Math.PI/2;}
   return {n,route,bow,joints,stain,shadow,x:route.x,z:route.z,phase:i,wait:0,fall:0,swing:0,lastSwing:0,hit:0};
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
   if(!shared){
    solo.guards=guardsNow;
    march(solo,i,dt,(j,arrow)=>hurtBot(j,arrow?25:35));
   }
   const path=guardsNow[i];
   b.footY=path.y||0;n.position.y=b.footY;
   b.archer=!!path.bow;
   b.bow?.setEnabled(b.archer&&!died);j.Blade.setEnabled(!b.archer);j.Kite.setEnabled(!b.archer);
   if(path.swing!==b.lastSwing){
    b.lastSwing=path.swing;b.swing=.61;
    const victim=guardsNow[path.enemy];
    if(b.archer&&victim){
     sound('bow');flight([b.x,1.4+b.footY,b.z],[victim.x,1+victim.y,victim.z],.26,.48,true,()=>{});
    }else sound('strike');
   }
   if(died){
    if(!b.fall){
     b.side=i%2?1:-1;
     b.swing=0;stain.setEnabled(true);
    }
    b.fall+=dt;
   }
   const dx=path.x-b.x,dz=path.z-b.z,d=Math.hypot(dx,dz);
   const step=fresh||d>2?d:Math.min(d,dt*(i>=2&&path.leg?3.9:2.75));
   if(!died&&d>.0001){
    b.x+=dx*step/d;b.z+=dz*step/d;
    n.position.set(b.x,b.footY,b.z);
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
   if(b.archer&&!died){
    j.UpperL.rotation.x=-1.34;j.ForeL.rotation.x=-.29;
    j.UpperR.rotation.x=-.85;j.ForeR.rotation.x=-1.4+.45*hit;
    b.bow.draw(hit);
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
   if(!shared)loseLife(solo,team*2);
   sound('death');dead=3;climb=null;aiming=false;drawTime=null;lower();aim(walker);
   walker.siegeAim=false;volley=0;warning=false;
  }
  function incoming(i,arrow){
   if(match()?.winner||dead||safe||!sentries[i].n.isEnabled()||match()?.down[i])return;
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
    if(state.lives?.[me]!==0&&!state.winner&&(shared?state.health?.[me]>0:dead<=.01)){
     if(!shared)solo.down[me]=false;respawn();
    }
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
    if(!shared&&!state.winner&&b.wait>0&&(b.wait-=dt)<=1e-8){solo.down[i]=false;solo.health[i]=100;}
    animateGuard(b,i,state,Math.min(.15,dt));
    const peer=players[i],badge=badges[i];
    badge.setEnabled(!!state.slots[i]&&!!peer&&i!==me);
    if(badge.isEnabled())badge.position.set(peer.x,2.28+(peer.footY||0),peer.z);
    if(!state.slots[i]&&!state.down[i]&&(i>>1)!==team&&Math.hypot(w.x-b.x,w.z-b.z,w.y-1.5-b.footY)<2.3)b.n.rotation.y=Math.atan2(w.x-b.x,w.z-b.z);
   });
  }
  const badges=sentries.map((_,i)=>round(root,[.23,.25,0],[0,0,0],colors[i>>1],[Math.PI,0,0]));
  const dots=Array.from({length:19},(_,j)=>{
   const d=j===18 ? .32:.104,m=round(root,[d,d,d],[0,0,0],brass);
   m.setEnabled(false);return m;
  });
  const ammo=i=>match()?.ammo?.[i]??(shared?0:3);
  function labelGuns(){
   for(const i of attack?[0,2]:[1]){
    const prompt=walkingLocation.interactions.find(p=>p.id===(i===2?'vr-castle-catapult-west':'vr-castle-catapult'));
    if(prompt)prompt.label=ammo(i)?((aiming&&gun===i?'FIRE':'AIM')+' CATAPULT · '+ammo(i)+'/3'):'CATAPULT EMPTY · 0/3';
   }
  }
  function aim(w){
   const side=guns[gun];
   const [x,z]=battery[side];
   if(Math.hypot(w.x-x,w.z-z)>3.5||!ammo(gun)||Math.cos(w.yaw)*(attack?1:-1)<(gun===2 ? .3:.45))aiming=false;
   labelGuns();
   for(const d of dots)d.setEnabled(aiming);
   if(!aiming)return;
   const dx=Math.sin(w.yaw)*Math.abs((attack?-5.56:-18.5)-z)/Math.abs(Math.cos(w.yaw));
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
   const name=guns[which],[ax,az]=battery[name],z=which===1?-18.5:-5.56;
   arms[name].parent.rotation.y=Math.atan2(x-ax,z-az);
   flight([ax,1.65,az],[x,y,z],5,1.25,false,()=>{
    sound('rubble');
    if(shared)return;
    const hit=impact(which===1?1:0,x,y);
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
   const me=a?.slots.indexOf(shared?rp.me:'you');
   const out=a?.lives?.[me]===0;
   const result=a?.winner&&(a.winner==='attack'?'Attackers win':'Defenders win')+(a.chest?' · Treasure claimed':' · Team eliminated');
   const text=result?result+' · Backspace to exit':out?'Out of lives · Watching the battle':dead?'Defeated · Respawning in '+Math.ceil(dead):feedbackTime?feedback:drawTime!==null?'Draw '+Math.round(drawTime/1.15*100)+'%   ·   Release to shoot':aiming?ammo(gun)+'/3 · '+(['Gate','Camp','Left wall','Right wall'][hit]||'Miss')+' · Fire to launch · Guard to cancel':
    climb?'Climbing siege tower':('Attack '+count(0)+'/2   ·   Defend '+count(2)+'/2   ·   Vacancies filled by NPCs');
   g.fillStyle='#091018dd';g.fillRect(w/2-220,h-129,440,29);g.fillStyle='#ffe2a6';g.fillText(text,w/2,h-109);g.restore();

   if(a?.lives){
    g.save();g.textAlign='left';g.font='bold 14px monospace';
    g.shadowColor='#000';g.shadowBlur=3;g.shadowOffsetY=1;
    for(const start of [0,2]){
     const top=132+start*40;
     g.fillStyle=start?'#94ceff':'#ffab86';
     g.fillText((start?'DEFENDERS':'ATTACKERS')+'   '+(a.lives[start]+a.lives[start+1])+'/6',30,top+20);
     for(let i=start;i<start+2;i++){
      const id=a.slots[i],name=i===me?'YOU':id?rp?.peers?.find(p=>p.id===id)?.name||'Player '+(i+1):'NPC 0'+(i+1);
      g.fillStyle=!a.lives[i]?'#9a9fa6':i===me?'#ffe09b':'#f3f6ff';
      const row=top+42+(i-start)*21;
      g.fillText(name.slice(0,14)+' : '+a.lives[i]+'/3',30,row,167);
      const life=i===me?health:a.health[i];
      g.fillStyle=life<=30?'#ff9386':'#bfe9ef';
      g.textAlign='right';g.fillText(life+' HP',265,row);g.textAlign='left';
     }
    }
    g.restore();
   }
   if(result||out)return;
   g.save();g.translate(0,-84);g.font='14px sans-serif';g.fillStyle='rgba(12,16,20,.82)';g.fillRect(16,h-99,Math.min(382,w-32),54);
   g.fillStyle='#f0e4c9';g.fillText((attack?'Attacker':'Defender')+'   ·   '+([equipped,offhand&&'shield'].filter(Boolean).join(' + ')||'Press E at your equipment rack')+(equipped==='bow'?'   ·   '+arrows+' arrows':''),27,h-77);
   const objective=attack?'Open the rear chest':'Protect the rear chest';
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
   if(!attack){
    if(shared)rp.siege('bow',equipped==='bow'?1:0);
    else solo.bows[team*2]=equipped==='bow';
   }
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
   if(!offhand||!active()||match()?.winner||dead||guardReady)return;
   if(shared)rp.siege('guard');
   guard=1.8;guardReady=3;say('Shield raised.');
  }
  function hurtBot(i,damage){
   const remaining=solo.health[i]=Math.max(0,solo.health[i]-damage);
   if(!remaining&&!solo.down[i]){loseLife(solo,i);sentries[i].wait=solo.lives[i]?8:0;}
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
  const target=()=>attack?[0,1.6,-5.56]:[5.4,1.7,-18.5];
  function release(shoot){
   if(drawTime===null)return;
   const strength=Math.min(1,drawTime/1.15);
   drawTime=null;
   if(shoot&&equipped==='bow'&&!aiming&&!climb)fire(strength);
  }
  function fire(strength){
   const w=active();if(!w||dead||match()?.winner||cooldown>0||climb)return;
   if(aiming){
    aim(w);if(!aiming)return;
    if(reload[gun]>0){say('Reloading catapult.');return;}
    const [x,y]=aimPoint;
    if(shared)rp.siege('launch',x,y);else{solo.ammo[gun]--;launch(gun,x,y);}
    reload[gun]=4.5;aiming=false;aim(w);return;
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
   let seconds=0,cover;
   const dir=[Math.sin(w.yaw)*Math.cos(w.pitch),-Math.sin(w.pitch),Math.cos(w.yaw)*Math.cos(w.pitch)],t=target();
   // Resolve against simulation props only. Stop the trace at intervening castle walls and rocks.
   const targets=match()?fighters(match()):[];
   let victim=-1,hit=false,end=[w.x,w.y,w.z];const range=equipped==='ram'?3:2.6;
   if(bow){
    ({victim,end,seconds,hit,cover}=traceArrow(w,strength,team,targets,walkingLocation.solids,towerHit,hp[1]>0));
   }else for(let d=.25;d<=range;d+=.25){end=[w.x+dir[0]*d,w.y+dir[1]*d,w.z+dir[2]*d];
    victim=targets.findIndex((p,i)=>p&&(i>>1)!==team&&Math.hypot(end[0]-p.x,end[2]-p.z)<.43&&end[1]>=(p.footY||0)&&end[1]<(p.footY||0)+2);
    if(victim>=0)break;
    if(Math.hypot(end[0]-t[0],end[2]-t[2])<1.2&&Math.abs(end[1]-t[1])<1.35){hit=true;break;}
    if(end[1]<0||walkingLocation.solids.some(s=>!s.open&&Math.abs(end[0]-s.position[0])<s.size[0]/2&&Math.abs(end[2]-s.position[2])<s.size[2]/2&&Math.abs(end[1]-s.position[1])<s.size[1]/2))break;
   }
   const resolve=()=>{
    if(match()?.winner||dead)return;
    if(victim>=0){
     if(shared)rp.siege('hit',victim,bow?1:0);
     else if(!solo.down[victim]){
      const remaining=hurtBot(victim,bow?25:35);
      sound('strike');note(remaining?'Hit · '+remaining+' HP left':'Enemy defeated');
     }
    }else if(hit){sound('strike');damage(bow?0:equipped==='ram'?2:1);if(bow)note(attack?'Arrow hit the gate':'Arrow hit the standard');}
    else if(bow)note(cover==='tower'?'Arrow struck the siege tower':cover?'Arrow stopped by cover':'Arrow missed');
   };
   if(bow)flight([w.x,w.y,w.z],end,9.81*seconds*seconds/8,seconds,true,resolve);else resolve();
  }
  function interact(id){
   if(!id.startsWith('castle-'))return false;
   if(climb||dead||match()?.winner)return true;
   drawTime=null;
   const tool=id.slice(7);
   if(tool==='treasure'){
    if(attack&&!walker.rampart&&walker.y<2.25&&Math.hypot(walker.x-treasure[0],walker.z-treasure[1])<=1.95){
     if(shared)rp.siege('chest');
     else{solo.chest=true;solo.winner='attack';}
    }
    return true;
   }
   if(tool==='arrows'){if(equipped!=='bow')equip('bow');arrows=8;say('Quiver refilled · 8 arrows.');}
   else if(tool==='ram'&&equipped==='ram'){ramStand.position.set(walker.x,.65,walker.z);ramStand.setEnabled(true);hand.dispose();hand=null;equipped='';say('Ram set down.');}
   else if(['sword','shield','bow','ram'].includes(tool))equip(tool);
   else if(tool==='catapult'||(attack&&tool==='catapult-west')){
    const selected=tool==='catapult-west'?2:team;
    if(!ammo(selected)){say('This catapult is out of ammunition.');return true;}
    if(aiming&&selected===gun)fire();
    else{
     gun=selected;
     const [x,z]=battery[guns[gun]],t=target();
     walker.yaw=Math.atan2(t[0]-x,t[2]-z);walker.pitch=.18;
     aiming=true;aim(walker);say('Look to aim. Fire to launch. Guard to cancel.');
    }
   }else if(tool.startsWith('tower-')&&!climb){
    const i=Number(tool.slice(-1)),e=engines[i];
    if(e.position.z>=-6.651){
     if(!shared)solo.lead=i;
     climb={x:e.position.x,time:0};walker.yaw=0;walker.pitch=.23;
    }else{
     if(shared)rp.siege('push',i);else{
      solo.lead=i;sentries[i].route.yieldPush=4;
      solo.towers[i]=Math.min(-6.65,solo.towers[i]+2.8);
     }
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
   if(state.winner){
    walkingLocation.siegeDown=true;w.siegeAim=false;
    for(const point of walkingLocation.interactions)if(point.id.startsWith('vr-castle-'))point.hidden=true;
    if(state.chest)lid.rotation.x=Math.min(1.82,lid.rotation.x+dt*3);
    return;
   }
   syncDamage(state);debris(dt);updateSlots(state,w,elapsed);
   for(let i=0;i<3;i++)reload[i]=Math.max(0,reload[i]-elapsed);
   if(aiming)aim(w);else labelGuns();
   w.siegeAim=aiming;
   if(aiming)w.y=attack?4.7:6;
   if(climb)ascend(w,dt);
   for(let i=0;i<2;i++){
    travel[i]=Math.max(0,state.towers[i]-engines[i].position.z);
   }
   for(let i=0;i<3;i++){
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
     const f=j/steps,x=b.x+dx*f,y=1.5+b.footY+(w.y-1.5-b.footY)*f,z=b.z+dz*f;
     if(walkingLocation.solids.some(s=>!s.open&&Math.abs(x-s.position[0])<s.size[0]/2&&Math.abs(z-s.position[2])<s.size[2]/2&&Math.abs(y-s.position[1])<s.size[1]/2))return false;
    }
    return true;
   };
   // Trace cover at 10 Hz and again at contact instead of marching rays every frame.
   scan-=dt;
   let nearest=22,enemy=-1;
   if(!state.winner&&!dead&&!safe&&!climb&&!aiming&&(equipped||attack&&w.rampart))for(let i=0;i<4;i++){
    const b=sentries[i],distance=Math.hypot(w.x-b.x,w.z-b.z,w.y-1.5-b.footY);
    if((i>>1)!==team&&!state.down[i]&&b.n.isEnabled()&&(distance<2.25||b.archer)&&distance<nearest&&(scan<=0?visible(b):i===lastEnemy)){enemy=i;nearest=distance;}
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
     flight([b.x,1.5+b.footY,b.z],[x,y,z],.18,.55,true,()=>{
      if(!climb&&Math.hypot(w.x-x,w.z-z,w.y-y)<1.3&&visible(b))incoming(enemy,true);
     });
    }
   }
  }
  return {
   openingMessage:attack
    ? 'ATTACK · Open the treasure chest at the back of the castle to win.'
    : 'DEFEND · Protect the treasure chest at the back of the castle. If attackers open it, they win.',
   get healthLabel(){return 'SIEGE HP '+health+(safe?' · PROTECTED':'');},tick,interact,fire,release,block,overlay,drawBow(){if(equipped==='bow'&&!aiming)fire();}};
 }
 const api={teamColors,rockCover,towerSegment,traceArrow,march,loseLife,duel,patrol,advanceGuard,spawn,start,layout,build,rocks,impact};globalThis.VoidVRCastle=api;if(typeof module==='object')module.exports=api;
})();
