/* Life on the freight causeway (the owner, 7 Dec 2026: "There should [be] other truck[s] on the highway"; "Once the skybox on the highway is visible add far NPC
   space ships flying through the air every so often").
   build({B,scene,parent,paths,quality}) -> {tick(player, skyAlpha), dispose(), trucks, ships}   (called by quay-freight-art.js for an outdoor causeway scene)

   Traffic: freight rigs (the same model the player drives, with its headlights) run both ways along the road drawn in this scene, each in its own lane.
   They are scenery: no collision, no route, nothing saved. A rig slows and stops behind the player's truck or the player on foot, and pulls away again.
   At the end of the drawn road a rig turns round out of sight and comes back the other way.
   Drivers (the owner, 7 Dec 2026: "Have the NPC drivers have different driving styles"): every rig is driven in one of the STYLES below, and changing a
   number there changes how those drivers behave: cruising speed, how hard they pull away and brake, how far back they follow, how early they start to
   slow for something ahead, where they sit in the lane, and (drifters) how their speed and lane wander over time.
   Stops (the owner, 7 Dec 2026: "Some NPCs stop in the solar area parking spaces for a few minutes, then continue"): where the scene has a truck lot
   (build's stops: one drive per bay, from the lane, through the bay and back to the lane), a rig passing its entrance sometimes turns in (STOP.chance),
   eases to a halt in a free bay, waits STOP.wait seconds with its engine idling, pulls through and rejoins the lane once it is clear. Every driver style does it.
   Ships: simple dark hulls with engine glow and blinking lights, far off (700-1500 m) and high (150-420 m), crossing the sky one at a time every 14-40 s.
   They only appear once the sky is showing (skyAlpha, the art's star dome), and fade with it. */
(function(root){
 'use strict';
 const TRAFFIC={count:{low:2,medium:3,high:4,ultra:5},lane:4.6,spawnClear:140};   // speeds, gaps and braking are per driver: STYLES
 /* speed: cruising range (m/s); accel/brake: how quickly speed closes on what they want; gap: following distance to the rig ahead; stopAt: where they
    stop behind something; slowZone: how far before that they start easing off; lane: offset from the lane centre (+ toward the shoulder);
    wander: {speed: +- m/s, lane: +- m, period: seconds}; weight: how common the style is.
    honk (the owner, 7 Dec 2026: "Have the trucks honk at the player when blocked"): after: seconds held up by the player before the first honk; taps: the
    length of each blast (s, with a short gap between); every: seconds before honking again while still blocked. */
 const STYLES={
  steady:{name:'Steady hauler',speed:[13.5,15],accel:.8,brake:2.6,gap:22,stopAt:9,slowZone:25,lane:0,weight:4,honk:{after:3,taps:[.7],every:9}},
  cautious:{name:'Cautious driver',speed:[10.5,12.5],accel:.5,brake:2,gap:32,stopAt:13,slowZone:42,lane:.35,weight:2,honk:{after:6,taps:[.28],every:14}},
  hurried:{name:'In a hurry',speed:[17,19.5],accel:1.35,brake:4.2,gap:13,stopAt:6.5,slowZone:13,lane:-.3,weight:2,honk:{after:1.2,taps:[.22,.22,1.1],every:5}},
  drifter:{name:'Drifter',speed:[12,15.5],accel:.7,brake:2.4,gap:20,stopAt:9,slowZone:22,lane:0,wander:{speed:2.2,lane:.45,period:[18,34]},weight:2,honk:{after:3.5,taps:[.35,.9],every:10}}};
 // A driver for each rig: styles drawn by weight, every style used once before any repeats, so even the smallest highway mixes them.
 function drivers(n,random=Math.random){const ids=Object.keys(STYLES),out=[];let pool=[];
  for(let i=0;i<n;i++){if(!pool.length)pool=ids.slice();let total=pool.reduce((a,k)=>a+STYLES[k].weight,0),r=random()*total,k=pool[0];
   for(const id of pool){r-=STYLES[id].weight;if(r<=0){k=id;break;}}pool.splice(pool.indexOf(k),1);const st=STYLES[k],w=st.wander;
   out.push({style:k,speed:st.speed[0]+random()*(st.speed[1]-st.speed[0]),phase:random()*Math.PI*2,period:w?w.period[0]+random()*(w.period[1]-w.period[0]):0});}
  return out;}
 // What a driver wants: their cruising speed (drifting, for a drifter), eased off over their slow zone before whatever is `room` metres ahead.
 function wanted(t,room,time){const st=STYLES[t.style]||STYLES.steady,w=st.wander,cruise=t.speed+(w?w.speed*Math.sin(time*2*Math.PI/t.period+t.phase):0);
  return room<st.stopAt?0:room<st.stopAt+st.slowZone?cruise*(room-st.stopAt)/st.slowZone:cruise;}
 function laneOffset(t,time){const st=STYLES[t.style]||STYLES.steady,w=st.wander;return st.lane+(w?w.lane*Math.sin(time*2*Math.PI/(t.period*.61)+t.phase*1.7):0);}
 const STOP={chance:.4,wait:[90,240],speed:5,cooldown:240,merge:[45,12],plan:90};   // turn-in odds; minutes parked (s); lot speed (m/s); before trying again; lane gap to merge (behind, ahead); where they decide (m before)
 // How fast a rig rolls through the lot: lot speed, easing off over the last metres before the bay centre so it comes to rest there.
 function lotWant(toPark){return toPark===null?STOP.speed:Math.min(STOP.speed,Math.max(.5,toPark*.5));}
 // Whether a rig leaving the lot can merge: no rig in that lane between `merge` metres behind the exit and a few metres past it.
 function mergeClear(trucks,stop,self){return !trucks.some(o=>o!==self&&!o.lot&&o.dir===stop.dir&&(()=>{const rel=(o.d-stop.dExit)*stop.dir;return rel>-STOP.merge[0]&&rel<STOP.merge[1];})());}
 /* Blocked by the player: held to under half their cruising speed by the player (on foot or in a truck) close in front. honkDue(t, blocked, dt, st)
    keeps the time a driver has been held up and says when to sound the horn: first after honk.after seconds, then every honk.every while it lasts. */
 const BLOCK={near:30,share:.5};
 function honkDue(t,blocked,dt,st){if(!blocked){t.held=0;t.honked=0;return false;}t.held=(t.held||0)+dt;
  const h=st.honk||STYLES.steady.honk,due=t.honked?t.honked+h.every:h.after;if(t.held<due)return false;t.honked=t.held;return true;}
 // when each blast starts and how long it lasts: [[start, length], ...]
 function blasts(taps){let at=0;return taps.map(len=>{const b=[at,len];at+=len+.14;return b;});}
 /* The horn: a freight rig's air horn, three detuned sawtooth tones (a low minor chord) through a lowpass, with a slight scoop at the start of each blast.
    Played from the rig itself (VoidAudio.worldOutput: level and direction from where it is) on the Effects channel, so the volume sliders and mute apply. */
 function horn(node,taps){
  const audio=root.VoidAudio,bus=audio?.bus?.('effects');if(!bus||!node)return false;const ctx=bus.context;if(ctx.state!=='running')return false;
  const out=audio.worldOutput?.(bus.node,node);if(out?.node){out.node.refDistance=9;out.node.maxDistance=160;out.node.rolloffFactor=.9;}
  const dest=out?.node||bus.node,lp=ctx.createBiquadFilter(),body=ctx.createGain();lp.type='lowpass';lp.frequency.value=2100;lp.Q.value=.8;body.gain.value=.22;lp.connect(body);body.connect(dest);
  const t0=ctx.currentTime+.02,parts=[];let end=0;
  for(const [at,len] of blasts(taps)){const env=ctx.createGain(),a=t0+at,z=a+len;env.gain.setValueAtTime(.0001,a);env.gain.exponentialRampToValueAtTime(1,a+.035);env.gain.setValueAtTime(1,z-.06);env.gain.exponentialRampToValueAtTime(.0001,z);env.connect(lp);parts.push(env);
   for(const f of [155,185,233]){const o=ctx.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f*.94,a);o.frequency.exponentialRampToValueAtTime(f*(1+(Math.random()-.5)*.006),a+.07);o.connect(env);o.start(a);o.stop(z+.02);parts.push(o);}
   end=Math.max(end,z);}
  setTimeout(()=>{for(const p of parts)try{p.disconnect();}catch{}try{lp.disconnect();body.disconnect();}catch{}out?.dispose?.();},(end-ctx.currentTime+.4)*1000);
  return true;}
 /* Roadside billboards (the owner, 7 Dec 2026: "Add the Low Quay ads along the highway without their sound. Stagger them"): Low Quay's ad screens
    (ad-screens.js, quarter 'highway': silent) on masts braced to the viaduct's edge. adSpots(pts, {clear}) lays them along one drawn road (stations
    {s, x, z, nx, nz}, 8 m apart): every ADS.step metres or so (the spacing varies), sides taking turns, each turned toward the drivers coming at it on its
    own side and angled in toward the road. Spots sit midway between the road lamps, away from the distance signs, the road's ends and anything
    clear(x, z, s) rejects (gates, rail entrances, lots). */
 const ADS={step:[260,420],first:120,ends:60,side:12.4,edge:9.9,width:6,bottom:2.6,angle:.5,lampEvery:48,signEvery:200,signClear:22};
 const hash01=n=>{const x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x);};
 function adSpots(pts,{clear=()=>true,groundHeight=()=>0}={}){
  const out=[];if(!pts||pts.length<4)return out;const first=pts[0].s,last=pts.at(-1).s,step=pts[1].s-pts[0].s;if(!(step>0))return out;
  let s=first+ADS.first+hash01(first)*120,k=hash01(first+.5)<.5?1:-1;
  while(s<=last-ADS.ends){
   let at=Math.round((s-ADS.lampEvery/2)/ADS.lampEvery)*ADS.lampEvery+ADS.lampEvery/2;   // midway between two lamps
   const sign=Math.abs(((at%ADS.signEvery)+ADS.signEvery)%ADS.signEvery);if(Math.min(sign,ADS.signEvery-sign)<ADS.signClear)at+=ADS.lampEvery;
   const i=Math.round((at-first)/step),p=pts[i],q=pts[Math.min(pts.length-1,i+1)],o=pts[Math.max(0,i-1)];
   if(p&&at>=first+ADS.ends&&at<=last-ADS.ends){
    let dx=q.x-o.x,dz=q.z-o.z;const len=Math.hypot(dx,dz)||1;dx/=len;dz/=len;const rx=dz,rz=-dx;   // along the road (+s) and its right
    const x=p.x+k*rx*ADS.side,z=p.z+k*rz*ADS.side;
    if(clear(x,z,at)){
     const c=Math.cos(ADS.angle),sn=Math.sin(ADS.angle),fx=-k*dx*c-k*rx*sn,fz=-k*dz*c-k*rz*sn;   // faces drivers coming along its side, turned in toward the road
     out.push({s:at,side:k,x,z,face:[fx,fz],ry:Math.atan2(-fx,-fz),edge:{x:p.x+k*rx*ADS.edge,z:p.z+k*rz*ADS.edge},w:ADS.width,h:ADS.width*1.5,y:groundHeight(x,z)+ADS.bottom+ADS.width*.75});
     k=-k;}}
   s=at+ADS.step[0]+hash01(at)*(ADS.step[1]-ADS.step[0]);}
  return out;}
 const SHIPS={every:[14,40],distance:[700,1500],height:[150,420],speed:[55,140],length:[26,70],fade:.35};
 // a path from a list of stations ({x, z}): position and heading at a distance along it
 function track(pts){const P=pts.map(p=>({x:p.x,z:p.z})),cum=[0];for(let i=1;i<P.length;i++)cum.push(cum[i-1]+Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z));
  const length=cum.at(-1);
  function at(d){d=Math.max(0,Math.min(length,d));let lo=0,hi=cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=d)lo=m;else hi=m;}
   const a=P[lo],b=P[Math.min(lo+1,P.length-1)],seg=Math.max(1e-6,cum[lo+1]-cum[lo]||1),t=Math.min(1,(d-cum[lo])/seg),dx=(b.x-a.x)/seg,dz=(b.z-a.z)/seg;
   return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,dx,dz};}
  return {length,at};}
 // a lane position: the right-hand side of the direction of travel
 function lanePose(path,d,dir,lane){const p=path.at(d),fx=p.dx*dir,fz=p.dz*dir;return {x:p.x+fz*lane,z:p.z-fx*lane,yaw:Math.atan2(fx,fz)};}
 // Use the same four tyre contacts as the player, including on the return climb.
 function placeTruck(node,x,z,yaw,rules,groundHeight){
  const pose=groundHeight&&rules.pose({x,z,yaw,spec:rules.RIG_SPEC},groundHeight);
  node.position.set(x,pose?.y??0,z);
  node.rotation.x=pose?.pitch??0;
  node.rotation.y=yaw;
  node.rotation.z=pose?.roll??0;
 }
 function build({B,scene,parent,paths,quality='medium',stops=null,groundHeight}){
  const own=[],nodes=[],trucks=[],ships=[];let disposed=false,last=performance.now(),nextShip=6+Math.random()*10;
  const best=(paths||[]).filter(p=>p&&p.length>=8).map(track).sort((a,b)=>b.length-a.length)[0]||null;
  const R=root.VoidVehicleRules,model=R?.RIG_MODEL,A=root.VoidAssets;
  if(best&&best.length>200&&model&&A){A.requestModel?.(model.id,{src:model.src},scene);
   const n=TRAFFIC.count[quality]??3;
   drivers(n).forEach((driver,i)=>trucks.push({...driver,dir:i%2?-1:1,d:best.length*((i+.5)/n),v:0,node:null,tried:0}));}
  // the lot's bays, placed on this road: where along it a rig turns in and comes back out, and in which direction (the lane nearer the entrance)
  const bays=[];if(best&&stops)for(const b of stops){if(!b?.points||b.points.length<3)continue;
   const near=q=>{let bd=0,bm=Infinity;for(let d=0;d<=best.length;d+=2){const p=best.at(d),m=Math.hypot(p.x-q.x,p.z-q.z);if(m<bm){bm=m;bd=d;}}return {d:bd,m:bm};};
   const a=near(b.points[0]),z=near(b.points.at(-1));if(a.m>8||z.m>8)continue;
   const side=dir=>{const q=lanePose(best,a.d,dir,TRAFFIC.lane);return Math.hypot(q.x-b.points[0].x,q.z-b.points[0].z);};
   const P=track(b.points);let parkU=0;for(let i=1;i<=b.park;i++)parkU+=Math.hypot(b.points[i].x-b.points[i-1].x,b.points[i].z-b.points[i-1].z);
   const n=b.points.length,waitU=P.length-Math.hypot(b.points[n-1].x-b.points[n-2].x,b.points[n-1].z-b.points[n-2].z);   // the shoulder: wait here to merge
   bays.push({id:b.id,path:P,parkU,waitU,d0:a.d,dExit:z.d,dir:side(1)<side(-1)?1:-1,busy:null});}
  // the small jump between the lane and the lot's drawn line (a driver's lane offset), smoothed out over the first metres
  function carried(t,moved){const c=t.carry;if(!c||c.left<=0){t.carry=null;return {x:0,z:0};}const k=c.left/8;c.left-=Math.abs(moved);return {x:c.x*k,z:c.z*k};}
  // a rig in the lot: in to its bay, parked, then out to the lane
  function lotTick(t,dt,who){
   const L=t.lot,b=L.bay,P=b.path,st=STYLES[t.style]||STYLES.steady,here=P.at(L.u),f=P.at(Math.min(P.length,L.u+2)),r=P.at(Math.max(0,L.u-2));
   const yaw=Math.atan2(f.x-r.x,f.z-r.z),fx=Math.sin(yaw),fz=Math.cos(yaw);
   const ahead=q=>{if(!q)return Infinity;const ax=q.x-here.x,az=q.z-here.z,along=ax*fx+az*fz,across=Math.abs(ax*fz-az*fx);return along>0&&across<2.8?along:Infinity;};
   const byPlayer=ahead(who);let room=byPlayer;for(const o of trucks)if(o!==t&&o.node)room=Math.min(room,ahead(o.node.position)-5);
   let want=0;
   if(L.phase==='in'){want=lotWant(b.parkU-L.u);if(b.parkU-L.u<=.15){L.u=b.parkU;L.phase='parked';t.v=0;}}
   else if(L.phase==='parked'){t.v=0;L.wait-=dt;if(L.wait<=0)L.phase='out';}
   else{want=STOP.speed;
    if(!L.merging&&L.u>=b.waitU-.05){if(mergeClear(trucks,b,t))L.merging=true;else{want=0;t.v=0;L.u=b.waitU;}}   // wait on the shoulder for a gap in the lane
    if(L.u>=P.length-.05){t.lot=null;b.busy=null;t.dir=b.dir;t.d=b.dExit;const q=lanePose(best,t.d,t.dir,TRAFFIC.lane+laneOffset(t,performance.now()/1000)),e=P.at(P.length);t.carry={x:e.x-q.x,z:e.z-q.z,left:8};t.v=Math.max(t.v,2);return;}}
   if(L.phase!=='parked'&&honkDue(t,byPlayer<16&&want>0&&t.v<STOP.speed*BLOCK.share,dt,st))api.horn(t.node,st.honk.taps,t);
   if(L.phase!=='parked'){if(room<6)want=0;else if(room<16)want=Math.min(want,want*(room-6)/10);
    t.v+=(want-t.v)*Math.min(1,dt*(want<t.v?st.brake:st.accel));L.u=Math.min(L.phase==='in'?b.parkU:L.merging?P.length:b.waitU,L.u+t.v*dt);}
   if(t.node){const p=P.at(L.u),c=carried(t,t.v*dt);const d=yaw-t.node.rotation.y;
    const turn=t.node.rotation.y+Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,dt*4+(dt?0:1));
    placeTruck(t.node,p.x+c.x,p.z+c.z,turn,R,groundHeight);}}
  // ---- ships: a few shared materials, one hull mesh made per ship from boxes ----
  const C=h=>B.Color3.FromHexString(h);
  const hullM=new B.StandardMaterial('sky-ship-hull',scene);hullM.diffuseColor=C('#14171d');hullM.specularColor=C('#2a2f3a');hullM.emissiveColor=C('#0b0d12');hullM.fogEnabled=false;own.push(hullM);
  const engineM=new B.StandardMaterial('sky-ship-engine',scene);engineM.disableLighting=true;engineM.emissiveColor=C('#7fd6ff');engineM.fogEnabled=false;own.push(engineM);
  const navR=new B.StandardMaterial('sky-ship-nav-r',scene);navR.disableLighting=true;navR.emissiveColor=C('#ff3a2a');navR.fogEnabled=false;own.push(navR);
  const navW=new B.StandardMaterial('sky-ship-nav-w',scene);navW.disableLighting=true;navW.emissiveColor=C('#fff6e0');navW.fogEnabled=false;own.push(navW);
  const glowT=new B.DynamicTexture('sky-ship-glow',{width:64,height:64},scene,true);{const g=glowT.getContext(),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(200,240,255,1)');r.addColorStop(.35,'rgba(110,200,255,.45)');r.addColorStop(1,'rgba(80,160,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);glowT.update();glowT.hasAlpha=true;}own.push(glowT);
  const glowM=new B.StandardMaterial('sky-ship-glow',scene);glowM.disableLighting=true;glowM.emissiveTexture=glowT;glowM.opacityTexture=glowT;glowM.alphaMode=B.Constants.ALPHA_ADD;glowM.disableDepthWrite=true;glowM.fogEnabled=false;own.push(glowM);
  const rnd=(a,b)=>a+Math.random()*(b-a);
  function makeShip(len){const n=new B.TransformNode('sky-ship',scene);n.parent=parent;nodes.push(n);const parts=[],box=(w,h,d,x,y,z,m)=>{const b=B.MeshBuilder.CreateBox('sky-ship-part',{width:w,height:h,depth:d},scene);b.position.set(x,y,z);b.material=m;parts.push(b);return b;};
   const k=Math.floor(Math.random()*3),w=len*(k===1?.55:.32);
   box(len*.16,len*.1,len,0,0,0,hullM);box(len*.1,len*.06,len*.5,0,len*.07,-len*.12,hullM);                  // hull, spine
   box(w,len*.025,len*.3,0,-len*.02,-len*.12,hullM);if(k===2)box(len*.05,len*.18,len*.2,0,len*.11,-len*.36,hullM);   // wings, a fin on some
   const hull=B.Mesh.MergeMeshes(parts,true,true,undefined,false,false);hull.parent=n;hull.isPickable=false;
   const glows=[],navs=[];
   for(const x of k===1?[-len*.18,len*.18]:[0]){const e=B.MeshBuilder.CreateBox('sky-ship-engine',{width:len*.08,height:len*.06,depth:.5},scene);e.material=engineM;e.parent=n;e.position.set(x,0,-len*.5);e.isPickable=false;
    const g=B.MeshBuilder.CreatePlane('sky-ship-glow',{size:len*.45},scene);g.material=glowM;g.parent=n;g.position.set(x,0,-len*.53);g.billboardMode=B.Mesh.BILLBOARDMODE_ALL;g.isPickable=false;glows.push(g);}
   for(const [x,m] of [[-w/2,navR],[w/2,navW]]){const l=B.MeshBuilder.CreateBox('sky-ship-nav',{size:Math.max(.6,len*.03)},scene);l.material=m;l.parent=n;l.position.set(x,-len*.02,-len*.12);l.isPickable=false;navs.push(l);}
   return {n,hull,glows,navs,parts:[hull,...glows,...navs,...n.getChildMeshes()]};}
  function launch(p){const a=Math.random()*Math.PI*2,dist=rnd(...SHIPS.distance),h=rnd(...SHIPS.height),len=rnd(...SHIPS.length),speed=rnd(...SHIPS.speed);
   // a straight crossing: from one side of the player to the other, passing at about `dist`
   const cx=p.x+Math.cos(a)*dist,cz=p.z+Math.sin(a)*dist,heading=a+Math.PI/2+rnd(-.5,.5),dx=Math.sin(heading),dz=Math.cos(heading),half=dist*1.3;
   const s=makeShip(len);s.n.position.set(cx-dx*half,h,cz-dz*half);s.n.rotation.y=heading;s.n.rotation.z=rnd(-.08,.08);
   ships.push({...s,dx,dz,speed,left:half*2/speed,t:0,climb:rnd(-.04,.06)*speed});}
  function dropShip(s){try{s.n.dispose(false,false);}catch{}ships.splice(ships.indexOf(s),1);}
  function blocker(){const V=root.VoidVehicle,v=V?.driving?V.vehicle:null;if(v&&Number.isFinite(v.x))return {x:v.x,z:v.z};const w=typeof walker!=='undefined'?walker:null;return w?{x:w.x,z:w.z}:null;}
  function tick(player,skyAlpha=0){if(disposed)return;const now=performance.now(),dt=Math.min(.1,Math.max(0,(now-last)/1000)),time=now/1000;last=now;
   // ---- traffic ----
   if(best&&trucks.length){const who=blocker();
    for(const t of trucks){
     if(!t.node){if(t.tried>200||!A.container?.(model.id))continue;t.tried++;const n=A.instance(model.id,parent);if(!n)continue;t.node=n;nodes.push(n);
      for(const m of n.getChildMeshes(false))m.isPickable=false;root.VoidVehicleLights?.headlights(B,scene,n,model.headlights);}
     if(t.lot){lotTick(t,dt,who);continue;}
     // slow behind the player or the rig ahead in the same lane
     let room=Infinity;const pose=lanePose(best,t.d,t.dir,TRAFFIC.lane),fx=Math.sin(pose.yaw),fz=Math.cos(pose.yaw);
     const ahead=q=>{const ax=q.x-pose.x,az=q.z-pose.z,along=ax*fx+az*fz,across=Math.abs(ax*fz-az*fx);return along>0&&across<3.4?along:Infinity;};
     const byPlayer=who?ahead(who):Infinity;room=Math.min(room,byPlayer);
     const st=STYLES[t.style]||STYLES.steady;
     for(const o of trucks)if(o!==t&&!o.lot&&o.dir===t.dir){const op=lanePose(best,o.d,o.dir,TRAFFIC.lane);room=Math.min(room,ahead(op)-(st.gap-st.stopAt));}
     let want=wanted(t,room,time);
     // a rig that has chosen to stop slows on the approach, to lot speed at the entrance
     const toLot=t.planned?(t.planned.d0-t.d)*t.dir:Infinity;if(t.planned)want=Math.min(want,STOP.speed+Math.max(0,toLot)*.14);
     if(honkDue(t,byPlayer<BLOCK.near&&t.v<t.speed*BLOCK.share&&want<t.speed*BLOCK.share,dt,st))api.horn(t.node,st.honk.taps,t);
     const was=t.d;t.v+=(want-t.v)*Math.min(1,dt*(want<t.v?st.brake:st.accel));t.d+=t.v*dt*t.dir;
     // STOP.plan metres before the lot's entrance a driver decides whether to stop, and takes a free bay
     const free=bays.filter(b=>!b.busy&&b.dir===t.dir),gate=free.length?free[0].d0-t.dir*STOP.plan:null;
     if(gate!==null&&!t.planned&&now/1000>=(t.nextStop||0)&&(was-gate)*(t.d-gate)<=0&&was!==t.d){t.nextStop=now/1000+STOP.cooldown;
      if(Math.random()<STOP.chance){t.planned=free[Math.floor(Math.random()*free.length)];t.planned.busy=t;}}
     if(t.planned&&(t.planned.d0-t.d)*t.dir<=0){const b=t.planned,q=lanePose(best,t.d,t.dir,TRAFFIC.lane+laneOffset(t,time)),s0=b.path.at(0);t.planned=null;
      t.lot={bay:b,u:0,phase:'in',wait:STOP.wait[0]+Math.random()*(STOP.wait[1]-STOP.wait[0])};t.carry={x:q.x-s0.x,z:q.z-s0.z,left:8};lotTick(t,0,who);continue;}
     // the end of the drawn road: turn round out of sight
     if(t.d>best.length-4||t.d<4){const far=!who||Math.hypot(who.x-best.at(t.d).x,who.z-best.at(t.d).z)>TRAFFIC.spawnClear;if(far){if(t.planned){t.planned.busy=null;t.planned=null;}t.dir=-t.dir;t.d=Math.max(4,Math.min(best.length-4,t.d));}else{t.v=0;t.d=Math.max(4,Math.min(best.length-4,t.d));}}
     if(t.node){const q=lanePose(best,t.d,t.dir,TRAFFIC.lane+laneOffset(t,time)),c=carried(t,t.v*dt);placeTruck(t.node,q.x+c.x,q.z+c.z,q.yaw,R,groundHeight);}}}
   // ---- ships ----
   const p=player||blocker();
   for(const s of ships.slice()){s.t+=dt;s.n.position.x+=s.dx*s.speed*dt;s.n.position.z+=s.dz*s.speed*dt;s.n.position.y+=s.climb*dt;
    const vis=Math.min(1,skyAlpha/SHIPS.fade),edge=Math.min(1,s.t/3,(s.left-s.t)/3),k=Math.max(0,vis*edge);
    s.hull.visibility=k;for(const g of s.glows)g.visibility=k*(.8+.2*Math.sin(s.t*9));const blink=(s.t%1.4)<.12?k:0;for(const l of s.navs)l.visibility=blink;
    if(s.t>=s.left)dropShip(s);}
   if(p&&skyAlpha>=SHIPS.fade){nextShip-=dt;if(nextShip<=0&&ships.length<2){launch(p);nextShip=rnd(...SHIPS.every);}}}
  const me={trucks,ships,bays,tick,launchShip(){const p=blocker();if(p)launch(p);return ships.length;},dispose(){if(disposed)return;disposed=true;for(const s of ships.slice())dropShip(s);for(const n of nodes)try{n.dispose(false,false);}catch{}for(const o of own)try{o.dispose();}catch{}if(api.active===me)api.active=null;}};api.active=me;return me;}
 const api={ADS,adSpots,placeTruck,TRAFFIC,STYLES,STOP,BLOCK,SHIPS,honkDue,blasts,horn,track,lanePose,drivers,wanted,laneOffset,lotWant,mergeClear,build};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.VoidQuayHighwayLife=api;
})(typeof globalThis!=='undefined'?globalThis:this);
