/* Kiko Bloom, a regular at Low Quay's high-speed rail stations (the owner, 7 Dec 2026: "Here is a new NPC for in the Low Quay high speed rail station. You can also
   place her on the rail interior... add benches in the stations for NPCs to sit on... Give her a cute name. Make her animations life-like. No jumping to the next
   animations. Also give her head tracking. She will sometimes glance over to the nearest players"). The name is this build's choice; the owner can rename her (NAME).
   Her model is the owner's Meshy character with his four ActorCore motions (a wandering walk, a standing pose, a side lean against a wall and sitting on a bench)
   retargeted onto her own skeleton (tools/animation-pipeline/prepare_station_npc.py, retarget_library.py). It is a licensed model: it lives in the private asset
   repository (void-runner/assets/models/crowd/npc-kiko-bloom.vrpak) and joins the site at the Pages build. Without it she is simply not there.
   What she does: in the city station under the quay (where she starts) or on the landing-pad platform she walks between benches (station-benches.js), pillars to lean
   on and spots by the platform edge, and stays a while at each. Every change of motion is a crossfade: her walk speeds up and slows down with her stride, she turns
   on the spot with small steps, sits down and stands up with the recorded sit (played backwards to stand), and nothing snaps. Her head turns toward the nearest
   player (you or anyone else in your instance) now and then for a moment, and stays on you while you stand close in front of her (npc-look.js).
   On the shuttle between the pad and the city (low-quay.js) she is sometimes already aboard when you board, standing in the aisle ahead of you, and gets off with
   you at the other end. She never vanishes or appears where you are looking: she only boards while you cannot see her.
   Pure parts (plans, spots, the crossfade mixer) run in Node for tests; create() is the browser figure. */
(function(root){
 'use strict';
 const ID='kiko-bloom',NAME='Kiko Bloom',ASSET='crowd:npc-kiko-bloom',SRC='assets/models/crowd/npc-kiko-bloom.vrpak',SCALE=.9;
 const CLIPS={walk:'kiko-walk',pose:'kiko-pose',lean:'kiko-lean',sitDown:'kiko-sit-down',sit:'kiko-sit'},FPS=30;
 // walk: metres a second at the clip's own pace (2.46 m per 3.33 s recorded, times her size); turn: radians a second; accel: m/s each second
 const WALK={speed:.85,turn:2.2,accel:1.3,turnSteps:.6};
 // sit: the clip's sit lowers her hips onto a seat this far behind where she stood, and this high (her scale included)
 const SIT={back:.5,height:.5,downSeconds:2.6,speed:.95};
 // crossfade lengths, seconds
 const FADE={walk:.6,pose:.8,lean:1.0,sitDown:.45,sit:.7,stand:.7,board:0};
 const STAY={sit:[40,100],lean:[25,60],pose:[14,32]};
 const ODDS={sit:.42,lean:.3,pose:.28};
 const GLANCE={every:[5,12],chance:.5,hold:[1.4,3.2],range:10,close:3.2,cone:100};
 // lean: she stands `gap` metres off the wall; `side`: the wall is at her left (-1) or right (+1) in the recorded lean
 const LEAN={gap:.3,side:-1};
 const RIDE={chance:.6,unseen:24};
 const range=([a,b],r)=>a+(b-a)*r;
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 // facing yaw 0 = +z, PI/2 = +x (the game's convention); her right hand is then toward (cos yaw, -sin yaw)
 const forward=yaw=>({x:Math.sin(yaw),z:Math.cos(yaw)});
 // leaning beside a wall face whose outward normal is n (+1: the face looks toward +x, -1 toward -x): the yaw that puts the wall on her `side`
 const leanYaw=(n,side=LEAN.side)=>side<0?(n>0?0:Math.PI):(n>0?Math.PI:0);
 const benchesApi=()=>root.VoidStationBenches||(typeof require==='function'?require('./station-benches.js'):null);
 // the spots in each station: seats come from the benches; leans are pillar faces (x of the face, z, outward normal); poses look over the platform
 const SPOTS={
  'low-quay-city':{area:[-15.6,2.6,250,298],arrive:{x:1.3,face:Math.PI/2},
   leans:[254,262,270,278,286,294].flatMap(z=>[[-5.55,z,1],[-6.45,z,-1]]),
   poses:[[.6,258,Math.PI/2],[.6,272,Math.PI/2],[.6,289,Math.PI/2],[-10,282,Math.PI/2+.45],[-9,261,Math.PI/2-.35],[-2.5,268,.3]]},
  'low-quay-pad':{area:[-4.9,2.6,-374,-332],arrive:{x:1.3,face:Math.PI/2},
   leans:[[-4.97,-370,1],[-4.97,-360.5,1],[-4.97,-350.5,1],[-4.97,-341,1],...[-365,-356,-347].map(z=>[2.75,z,-1])],
   poses:[[.8,-368,Math.PI/2],[.8,-352,Math.PI/2],[-1.2,-340,Math.PI/2+.5],[-.8,-361,Math.PI/2-.3]]}};
 const TRAIN={z:{pad:-353,city:275},x:6,car:9};
 // Where she stands to do each thing, and the yaw she faces there.
 function spots(station){const S=SPOTS[station];if(!S)return [];const B=benchesApi();const out=[];
  for(const s of B?.seats(station)||[]){const f=forward(s.yaw);out.push({kind:'sit',id:s.id,x:s.x+f.x*SIT.back,z:s.z+f.z*SIT.back,yaw:s.yaw,seat:s});}
  S.leans.forEach(([x,z,n],i)=>out.push({kind:'lean',id:station+'-lean-'+i,x:x+n*LEAN.gap,z,yaw:leanYaw(n)}));
  S.poses.forEach(([x,z,yaw],i)=>out.push({kind:'pose',id:station+'-pose-'+i,x,z,yaw}));
  return out;}
 // The point she walks to before the last few steps (clear of the bench or pillar, so the route finder never needs to squeeze in).
 function approach(spot){const f=forward(spot.yaw);return spot.kind==='sit'?{x:spot.x+f.x*.7,z:spot.z+f.z*.7}:spot.kind==='lean'?{x:spot.x+f.x*.6,z:spot.z+f.z*.6}:{x:spot.x,z:spot.z};}
 // The next thing to do: never the same spot twice running, and seats someone else holds are skipped.
 function choose(list,{random=Math.random,last=null,taken=new Set(),from=null}={}){
  const free=list.filter(s=>s.id!==last&&!taken.has(s.id));if(!free.length)return null;
  let r=random(),kind='pose';for(const [k,p] of Object.entries(ODDS)){if(r<p&&free.some(s=>s.kind===k)){kind=k;break;}r-=p;}
  let pool=free.filter(s=>s.kind===kind);if(!pool.length)pool=free;
  // a nearer spot is a little likelier (she does not cross the whole station every time)
  if(from){const w=pool.map(s=>1/(4+Math.hypot(s.x-from.x,s.z-from.z)));let t=random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<pool.length;i++){t-=w[i];if(t<=0)return pool[i];}return pool.at(-1);}
  return pool[Math.floor(random()*pool.length)];}
 // The crossfade: the clip being faded in rises from its weight to 1 over the fade, the others share what remains in their current proportions,
 // so the weights always add up to 1 and nothing is ever dropped or added in a single frame.
 function mixer(){const w=new Map();let target=null,rate=Infinity;
  return {weights:w,get target(){return target;},
   play(name,fade){if(name===target)return;target=name;if(!w.has(name))w.set(name,0);rate=fade>0?1/fade:Infinity;if(rate===Infinity){for(const k of w.keys())w.set(k,k===name?1:0);}},
   set(name){target=name;for(const k of w.keys())w.set(k,0);w.set(name,1);},
   tick(dt){if(!target)return w;const now=w.get(target)||0,next=Math.min(1,now+(rate===Infinity?1:dt*rate)),rest=1-next;let others=0;for(const [k,v] of w)if(k!==target)others+=v;
    for(const [k,v] of w)w.set(k,k===target?next:others>1e-6?v/others*rest:0);for(const [k,v] of w)if(k!==target&&v<1e-4)w.delete(k);return w;}};}
 // Where she stands during a ride: in the aisle a few metres ahead of the player (who rides at the car's doors facing the way the train goes), facing him
 // (dir: +1 riding toward the city, -1 toward the pad). The aisle is clear there: the seats are either side of it (low-quay.js makeTrain).
 function trainSpot(dir){return {x:.18,z:dir*(TRAIN.car+3.3),yaw:dir>0?Math.PI:0};}
 // Add a small acknowledgment over the authored clip. Both ends ease to zero.
 function acknowledgment(t,variant){
  if(t<=0||t>=1)return [0,0,0];
  const envelope=Math.sin(Math.PI*t)**2;
  const nod=variant===0?Math.sin(2*Math.PI*t):variant===1?-.42:.32;
  const side=[.2,1,-1][variant];
  return [envelope*nod*.115,envelope*side*.085,envelope*side*.052];
 }
 const api={acknowledgment,ID,NAME,ASSET,SRC,SCALE,CLIPS,WALK,SIT,FADE,STAY,ODDS,GLANCE,LEAN,RIDE,SPOTS,TRAIN,spots,approach,choose,mixer,leanYaw,forward,trainSpot,wrap};
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
 root.VoidKikoBloom=api;
 api.models=()=>({[ASSET]:{src:SRC,scale:SCALE}});
 api.prepareArrival=(scene,task)=>root.VoidPreparation?.prepareModel(ASSET,{src:SRC,scale:SCALE},scene,task);
 /* create({B,scene,parent,station}) -> {tick(time,walker,{ride}), dispose(), state()}. parent: the location's root (low-quay.js: it moves with the player's climb). */
 api.create=function({B,scene,parent,station='low-quay-city',train=null}){
  let node=null,groups={},retry=0,previous=null,now=0,disposed=false,where=station,list=spots(where),plan=null,phase='idle',until=0,last=null,aboard=null,rideSeen=null;
  const mix=mixer(),clock={},pos={x:0,z:0},state={speed:0,yaw:0};let route=[],look={until:0,next:0,on:false,eye:null},lookTurn=null;
  // start: already doing something, somewhere in her station (nobody sees her appear: the player arrives elsewhere and she is drawn only once he is near)
  const first=choose(list,{random:Math.random});if(first){pos.x=first.x;pos.z=first.z;state.yaw=first.yaw;plan=first;}
  const C=k=>groups[k];
  function play(k,fade){mix.play(k,fade);if(!(k in clock))clock[k]=0;}
  function begin(spot){plan=spot;const a=approach(spot);route=[];
   const path=root.VoidNPCEscort?.gridRoute?.(pos,a,(typeof walkingLocation!=='undefined'&&walkingLocation?.solids)||[],{radius:.34,grid:.5,pad:10,indexObstacles:true});
   route=path?.length?path.slice():[a];if(Math.hypot(route.at(-1).x-a.x,route.at(-1).z-a.z)>.6)route.push(a);route.push({x:spot.x,z:spot.z,final:true});
   phase='walk';play('walk',FADE.walk);}
  function settle(spot,time){   // arrived and turned: start the activity
   if(spot.kind==='sit'){phase='sitting-down';clock.sitDown=0;play('sitDown',FADE.sitDown);}
   else{phase=spot.kind;play(spot.kind,FADE[spot.kind]);until=time+range(STAY[spot.kind],Math.random());}}
  function next(time){const taken=new Set();last=plan?.id;const s=choose(list,{last,taken,from:pos});if(!s){phase='pose';play('pose',FADE.pose);until=time+10;return;}begin(s);}
  // ---- the figure ----
  function spawn(){const n=root.VoidAssets?.instance?.(ASSET,parent);if(!n)return null;n.metadata.character=ID;n.metadata.displayName=NAME;n.metadata.npc=NAME;
   for(const g of n.metadata.animationGroups||[]){const k=Object.keys(CLIPS).find(c=>CLIPS[c]===g.name||g.name.endsWith('-'+CLIPS[c]));if(!k)continue;groups[k]=g;g.stop();g.start(true,1,g.from,g.to);g.pause();g.weight=0;}
   if(!groups.walk||!groups.sit){console.warn('[Kiko Bloom] clips missing');n.dispose();groups={};return null;}
   n.position.set(pos.x,0,pos.z);n.rotation.y=state.yaw;
   if(plan&&plan.kind==='sit'){phase='seated';mix.set('sit');clock.sit=Math.random()*20;until=now+range(STAY.sit,Math.random());}
   else if(plan){phase=plan.kind;mix.set(plan.kind);clock[plan.kind]=Math.random()*8;until=now+range(STAY[plan.kind]||[10,20],Math.random());}
   // her clips are stepped here before the frame (apply), so the head turn is taken off at the start of apply, not by npc-look before the animations
   lookTurn=root.VoidNPCLook?.trackEncounter?.(n,()=>false,{focus:()=>look.on?'glance':null,target:()=>look.eye,soft:true,posedBefore:true})||null;
   return n;}
  let joints,ack=null,nextAck=0,variant=-1;
  const undo=[];
  function apply(dt){
   lookTurn?.undo?.();
   for(const [q,base] of undo)q.copyFrom(base);
   undo.length=0;
   const w=mix.tick(dt);
   for(const [k,g] of Object.entries(groups)){const wt=w.get(k)||0;g.weight=wt;if(wt<=0)continue;
    if(k==='sitDown'){const f=Math.max(0,Math.min(g.to,g.from+clock.sitDown*FPS));g.goToFrame(f);continue;}
    const len=(g.to-g.from)/FPS;g.goToFrame(g.from+((clock[k]%len)+len)%len*FPS);}
   if(aboard||!['seated','pose','lean'].includes(phase)||root.VoidEncounterGame?.active||
      root.VoidConversationUI?.isOpen||root.VoidCinematicPresentation?.active){ack=null;return;}
   if(look.on&&!ack&&now>=nextAck){
    nextAck=now+11+Math.random()*17;
    variant=(variant+1+Math.floor(Math.random()*2))%3;
    ack={start:now,duration:variant===0?1.25:2.1};
   }
   if(!ack)return;
   const t=(now-ack.start)/ack.duration;
   if(t>=1){ack=null;return;}
   if(!joints){
    const nodes=node.getChildTransformNodes?.(false)||[];
    joints=['Neck','Spine2','RightShoulder'].map(name=>nodes.find(n=>n.name.endsWith(':'+name)));
   }
   const [pitch,roll,yaw]=acknowledgment(t,variant);
   function offset(j,p,r,y){
    const q=j?.rotationQuaternion;if(!q)return;
    undo.push([q,q.clone()]);q.multiplyInPlace(B.Quaternion.RotationYawPitchRoll(y,p,r));
   }
   offset(joints[0],pitch,roll,yaw);
   offset(joints[1],pitch*.22,-roll*.3,yaw*.8);
   if(phase==='pose')offset(joints[2],0,roll*.65,0);
  }
  // ---- who she glances at: the nearest player, you or anyone in your instance ----
  function nearest(me,at){const cand=[];if(me)cand.push({x:me.x,z:me.z,local:true});
   for(const p of root.VoidRemotePlayers?.peers||[])if(p.drawn&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&!p.under)cand.push({x:p.x,z:p.z});
   let best=null,bd=Infinity;for(const c of cand){const d=Math.hypot(c.x-at.x,c.z-at.z);if(d<bd){bd=d;best=c;}}return best&&{...best,d:bd};}
  function attend(time,me){
   // The stairs and underpass cross the same XZ as passengers on the platform.
   if(!aboard&&me&&Math.abs(root.VoidLowQuay?.groundHeight?.(me.z,me.x)||0)>1.45)me=null;
   const at=aboard&&train?{x:train.position.x+pos.x,z:train.position.z+pos.z}:pos,p=nearest(me,at);look.on=false;if(!p||p.d>GLANCE.range||!node)return;
   const off=Math.abs(wrap(Math.atan2(p.x-at.x,p.z-at.z)-state.yaw))*180/Math.PI;if(off>GLANCE.cone)return;
   const close=p.d<GLANCE.close&&off<75;
   if(!close&&time>=look.next){look.next=time+range(GLANCE.every,Math.random());if(Math.random()<GLANCE.chance)look.until=time+range(GLANCE.hold,Math.random());}
   if(!close&&time>=look.until)return;
   const cam=scene.activeCamera,base=node.getAbsolutePosition();
   look.eye=p.local&&cam?cam.globalPosition.clone():new B.Vector3(base.x+(p.x-at.x),base.y+1.6,base.z+(p.z-at.z));look.on=true;}
  // ---- the shuttle ----
  function seenBy(me){if(!node||!me)return false;const d=Math.hypot(me.x-pos.x,me.z-pos.z);if(d>RIDE.unseen)return false;const cam=scene.activeCamera;if(!cam)return d<8;
   try{return node.getChildMeshes(false).some(m=>m.isEnabled()&&cam.isInFrustum(m));}catch{return true;}}
  // During a ride she is placed from the player's own eye: he rides at a fixed seat in the car (low-quay.js: the car's middle, eye 1.01 m above its floor),
  // and placed in the station's space she was drawn well away from where the carriage is drawn (checked in the browser, 7 Dec 2026).
  // Placed again just before each frame is drawn, after the ride has moved the player: at full speed the train covers over a metre a frame.
  function follow(){const cam=scene.activeCamera;if(!node||!cam||!aboard)return;if(node.parent)node.parent=null;const e=cam.globalPosition;
   node.position.set(e.x+pos.x,e.y-1.01,e.z+pos.z-aboard.dir*TRAIN.car);}
  const placing=scene.onBeforeRenderObservable?.add(()=>{if(aboard)follow();});
  function board(ride){const spot=trainSpot(ride.dir);aboard={dir:ride.dir,to:ride.from==='pad'?'city':'pad'};plan={kind:'pose',id:'train',...spot};
   // she rides in the carriage's own space (pos is relative to the train) but stays a child of the station: each frame follows the train (it only moves along z)
   node.rotation.y=spot.yaw;state.yaw=spot.yaw;pos.x=spot.x;pos.z=spot.z;route=[];state.speed=0;follow();
   phase='aboard';mix.set('pose');clock.pose=Math.random()*8;}
  function alight(ride){const to=aboard.to;aboard=null;where=to==='city'?'low-quay-city':'low-quay-pad';list=spots(where);const S=SPOTS[where];
   node.parent=parent;pos.x=S.arrive.x;pos.z=TRAIN.z[to]+ride.dir*TRAIN.car+.8;state.yaw=S.arrive.face+Math.PI;node.position.set(pos.x,0,pos.z);node.rotation.y=state.yaw;
   plan={kind:'pose',id:'arrival'};phase='pose';mix.set('pose');clock.pose=0;until=now+2+Math.random()*3;}
  function tick(time,me,{ride=null}={}){
   if(disposed)return;const dt=(previous===null?0:Math.min(.1,Math.max(0,time-previous)));previous=time;step(dt,me,{ride},time);}
  function step(dt,me,{ride=null}={},real=now){now=(now||real)+dt;const time=now;
   // the ride first: a new ride from her station may take her along; the end of one sets her down at the other end
   if(ride&&ride!==rideSeen){rideSeen=ride;if(node&&!aboard&&train&&where===(ride.from==='pad'?'low-quay-pad':'low-quay-city')&&!seenBy(me)&&Math.random()<RIDE.chance)board(ride);}
   if(!ride&&rideSeen){const r=rideSeen;rideSeen=null;if(aboard&&node)alight(r);}
   if(!node){if(time<retry||!me)return;const d=Math.hypot(me.x-pos.x,me.z-pos.z);if(d>90&&!ride)return;retry=time+2;node=spawn();if(!node)return;}
   if(phase==='aboard'){clock.pose+=dt;follow();attend(time,me);apply(dt);return;}
   for(const k of Object.keys(clock))if(k!=='sitDown'&&k!=='walk')clock[k]+=dt;
   if(phase==='walk'){
    const to=route[0];if(!to){phase='turn';}else{const dx=to.x-pos.x,dz=to.z-pos.z,d=Math.hypot(dx,dz);
     let left=d;for(let i=1;i<route.length;i++)left+=Math.hypot(route[i].x-route[i-1].x,route[i].z-route[i-1].z);
     const want=Math.min(WALK.speed,Math.sqrt(2*WALK.accel*Math.max(0,left-.05))+.12);state.speed+=Math.max(-WALK.accel*dt*1.6,Math.min(WALK.accel*dt,want-state.speed));
     const goal=Math.atan2(dx,dz),turn=wrap(goal-state.yaw),bend=Math.min(1,Math.abs(turn)/1.2);   // a sharp bend slows her a little while she turns into it
     state.yaw+=Math.sign(turn)*Math.min(Math.abs(turn),WALK.turn*dt);const v=state.speed*(1-.45*bend),m=Math.min(d,v*dt);
     pos.x+=dx/(d||1)*m;pos.z+=dz/(d||1)*m;clock.walk=(clock.walk||0)+dt*v/WALK.speed;
     if(d<(to.final?.04:.35))route.shift();if(!route.length){phase='turn';}}}
   if(phase==='turn'){const turn=wrap(plan.yaw-state.yaw);state.speed=Math.max(0,state.speed-WALK.accel*dt*2);
    state.yaw+=Math.sign(turn)*Math.min(Math.abs(turn),WALK.turn*.7*dt);clock.walk=(clock.walk||0)+dt*Math.max(WALK.turnSteps*Math.min(1,Math.abs(turn)*2),state.speed/WALK.speed);
    if(Math.abs(turn)<.04){state.yaw=plan.yaw;settle(plan,time);}}
   else if(phase==='sitting-down'){clock.sitDown+=dt*SIT.speed;if(clock.sitDown>=SIT.downSeconds){phase='seated';clock.sit=0;play('sit',FADE.sit);until=time+range(STAY.sit,Math.random());}}
   else if(phase==='seated'){if(time>=until){phase='standing-up';clock.sitDown=SIT.downSeconds;play('sitDown',FADE.stand);}}
   else if(phase==='standing-up'){clock.sitDown-=dt*SIT.speed;if(clock.sitDown<=0){clock.sitDown=0;next(time);}}
   else if(phase==='pose'||phase==='lean'){if(time>=until)next(time);}
   else if(phase==='idle')next(time);
   // on a seat higher or lower than the recorded one she settles onto it: the difference is blended in with the sitting clips' weight
   const seated=(mix.weights.get('sit')||0)+(mix.weights.get('sitDown')||0)*Math.min(1,(clock.sitDown||0)/SIT.downSeconds*1.6);
   node.position.set(pos.x,plan?.seat?(plan.seat.height-SIT.height)*Math.min(1,seated):0,pos.z);node.rotation.y=state.yaw;
   attend(time,me);apply(dt);}
  return {tick,advance(seconds,me=null){   // tests: run her routine forward without waiting
   for(let t=0;t<seconds;t+=1/30)step(1/30,me);},get node(){return node;},state:()=>({station:where,phase,plan:plan&&{kind:plan.kind,id:plan.id},aboard:!!aboard,x:pos.x,z:pos.z,yaw:state.yaw,speed:state.speed,weights:Object.fromEntries(mix.weights),looking:look.on,acknowledging:!!ack,posedJoints:undo.length}),
   place(kind,id){const s=list.find(x=>x.kind===kind&&(!id||x.id===id));if(!s)return false;plan=s;pos.x=s.x;pos.z=s.z;state.yaw=s.yaw;state.speed=0;route=[];   // tests and Dev Tools: put her straight into an activity (no transition)
    phase=kind==='sit'?'seated':kind;mix.set(kind);clock[kind]=0;until=now+120;return true;},
   go(kind,id){const s=list.find(x=>x.kind===kind&&x.id!==plan?.id&&(!id||x.id===id));if(s)begin(s);return !!s;},   // tests and Dev Tools: send her to a spot of that kind now
   dispose(){disposed=true;if(placing)scene.onBeforeRenderObservable.remove(placing);try{node?.dispose(false,false);}catch{}node=null;}};};
})(typeof globalThis!=='undefined'?globalThis:this);
