/* Life on the freight causeway (the owner, 7 Dec 2026: "There should [be] other truck[s] on the highway"; "Once the skybox on the highway is visible add far NPC
   space ships flying through the air every so often").
   build({B,scene,parent,paths,quality}) -> {tick(player, skyAlpha), dispose(), trucks, ships}   (called by quay-freight-art.js for an outdoor causeway scene)

   Traffic: freight rigs (the same model the player drives, with its headlights) run both ways along the road drawn in this scene, each in its own lane.
   They are scenery: no collision, no route, nothing saved. A rig slows and stops behind the player's truck or the player on foot, and pulls away again.
   At the end of the drawn road a rig turns round out of sight and comes back the other way.
   Drivers (the owner, 7 Dec 2026: "Have the NPC drivers have different driving styles"): every rig is driven in one of the STYLES below, and changing a
   number there changes how those drivers behave: cruising speed, how hard they pull away and brake, how far back they follow, how early they start to
   slow for something ahead, where they sit in the lane, and (drifters) how their speed and lane wander over time.
   Ships: simple dark hulls with engine glow and blinking lights, far off (700-1500 m) and high (150-420 m), crossing the sky one at a time every 14-40 s.
   They only appear once the sky is showing (skyAlpha, the art's star dome), and fade with it. */
(function(root){
 'use strict';
 const TRAFFIC={count:{low:2,medium:3,high:4,ultra:5},lane:4.6,spawnClear:140};   // speeds, gaps and braking are per driver: STYLES
 /* speed: cruising range (m/s); accel/brake: how quickly speed closes on what they want; gap: following distance to the rig ahead; stopAt: where they
    stop behind something; slowZone: how far before that they start easing off; lane: offset from the lane centre (+ toward the shoulder);
    wander: {speed: +- m/s, lane: +- m, period: seconds}; weight: how common the style is. */
 const STYLES={
  steady:{name:'Steady hauler',speed:[13.5,15],accel:.8,brake:2.6,gap:22,stopAt:9,slowZone:25,lane:0,weight:4},
  cautious:{name:'Cautious driver',speed:[10.5,12.5],accel:.5,brake:2,gap:32,stopAt:13,slowZone:42,lane:.35,weight:2},
  hurried:{name:'In a hurry',speed:[17,19.5],accel:1.35,brake:4.2,gap:13,stopAt:6.5,slowZone:13,lane:-.3,weight:2},
  drifter:{name:'Drifter',speed:[12,15.5],accel:.7,brake:2.4,gap:20,stopAt:9,slowZone:22,lane:0,wander:{speed:2.2,lane:.45,period:[18,34]},weight:2}};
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
 function build({B,scene,parent,paths,quality='medium'}){
  const own=[],nodes=[],trucks=[],ships=[];let disposed=false,last=performance.now(),nextShip=6+Math.random()*10;
  const best=(paths||[]).filter(p=>p&&p.length>=8).map(track).sort((a,b)=>b.length-a.length)[0]||null;
  const R=root.VoidVehicleRules,model=R?.RIG_MODEL,A=root.VoidAssets;
  if(best&&best.length>200&&model&&A){A.requestModel?.(model.id,{src:model.src},scene);
   const n=TRAFFIC.count[quality]??3;
   drivers(n).forEach((driver,i)=>trucks.push({...driver,dir:i%2?-1:1,d:best.length*((i+.5)/n),v:0,node:null,tried:0}));}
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
     // slow behind the player or the rig ahead in the same lane
     let room=Infinity;const pose=lanePose(best,t.d,t.dir,TRAFFIC.lane),fx=Math.sin(pose.yaw),fz=Math.cos(pose.yaw);
     const ahead=q=>{const ax=q.x-pose.x,az=q.z-pose.z,along=ax*fx+az*fz,across=Math.abs(ax*fz-az*fx);return along>0&&across<3.4?along:Infinity;};
     if(who)room=Math.min(room,ahead(who));
     const st=STYLES[t.style]||STYLES.steady;
     for(const o of trucks)if(o!==t&&o.dir===t.dir){const op=lanePose(best,o.d,o.dir,TRAFFIC.lane);room=Math.min(room,ahead(op)-(st.gap-st.stopAt));}
     const want=wanted(t,room,time);
     t.v+=(want-t.v)*Math.min(1,dt*(want<t.v?st.brake:st.accel));t.d+=t.v*dt*t.dir;
     // the end of the drawn road: turn round out of sight
     if(t.d>best.length-4||t.d<4){const far=!who||Math.hypot(who.x-best.at(t.d).x,who.z-best.at(t.d).z)>TRAFFIC.spawnClear;if(far){t.dir=-t.dir;t.d=Math.max(4,Math.min(best.length-4,t.d));}else{t.v=0;t.d=Math.max(4,Math.min(best.length-4,t.d));}}
     if(t.node){const q=lanePose(best,t.d,t.dir,TRAFFIC.lane+laneOffset(t,time));t.node.position.set(q.x,0,q.z);t.node.rotation.y=q.yaw;}}}
   // ---- ships ----
   const p=player||blocker();
   for(const s of ships.slice()){s.t+=dt;s.n.position.x+=s.dx*s.speed*dt;s.n.position.z+=s.dz*s.speed*dt;s.n.position.y+=s.climb*dt;
    const vis=Math.min(1,skyAlpha/SHIPS.fade),edge=Math.min(1,s.t/3,(s.left-s.t)/3),k=Math.max(0,vis*edge);
    s.hull.visibility=k;for(const g of s.glows)g.visibility=k*(.8+.2*Math.sin(s.t*9));const blink=(s.t%1.4)<.12?k:0;for(const l of s.navs)l.visibility=blink;
    if(s.t>=s.left)dropShip(s);}
   if(p&&skyAlpha>=SHIPS.fade){nextShip-=dt;if(nextShip<=0&&ships.length<2){launch(p);nextShip=rnd(...SHIPS.every);}}}
  const me={trucks,ships,tick,launchShip(){const p=blocker();if(p)launch(p);return ships.length;},dispose(){if(disposed)return;disposed=true;for(const s of ships.slice())dropShip(s);for(const n of nodes)try{n.dispose(false,false);}catch{}for(const o of own)try{o.dispose();}catch{}if(api.active===me)api.active=null;}};api.active=me;return me;}
 const api={TRAFFIC,STYLES,SHIPS,track,lanePose,drivers,wanted,laneOffset,build};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.VoidQuayHighwayLife=api;
})(typeof globalThis!=='undefined'?globalThis:this);
