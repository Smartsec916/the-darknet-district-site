const {test}=require('node:test'),assert=require('node:assert/strict');
const Idle=require('../void-runner/vr-studio-idle.js');
const S=require('../void-runner/vr-studio.js');

function pair(seed=11){return Idle.createPair({seed});}
function snapshotKey(s){return [s.pose,s.look,s.sit?1:0,s.lean?1:0,s.still?1:0,s.react||'-'].join('|');}

test('each actress has an independent controller, timer, rate and personality',()=>{
 const g=pair(3), [a,b]=g.actors;
 assert.notEqual(a.random,b.random);
 assert.notEqual(a.rate,b.rate);
 assert.notEqual(a.phase,b.phase);
 assert.equal(a.personality.name,'confident');
 assert.equal(b.personality.name,'mischievous');
 assert.ok(a.personality.prefer.hip>b.personality.prefer.hip);
 assert.ok(b.personality.prefer.tilt>a.personality.prefer.tilt);
 assert.ok(a.personality.lookPlayer>b.personality.lookPlayer);
 g.tick(.2,{player:{x:0,z:-3.2}});
 assert.notEqual(g.state.one.clock,g.state.two.clock);
});

test('five uninterrupted minutes stay independent and do not resynchronize',()=>{
 const g=pair(21);
 const player={x:-3,z:-3.9};
 let same=0,samples=0,stillSplit=0,poseChanges=[0,0],last=['',''];
 const first=[],late=[];
 for(let t=0;t<360;t+=.1){
  const s=g.tick(.1,{player,speaker:-1,allowWalk:true});
  samples++;
  if(s.one.pose===s.two.pose&&s.one.pose!=='idle'&&s.one.pose!=='still')same++;
  if((s.one.still&&!s.two.still)||(!s.one.still&&s.two.still))stillSplit++;
  if(s.one.pose!==last[0])poseChanges[0]++;
  if(s.two.pose!==last[1])poseChanges[1]++;
  last=[s.one.pose,s.two.pose];
  if(t<120)first.push(snapshotKey(s.one)+'/'+snapshotKey(s.two));
  if(t>240)late.push(snapshotKey(s.one)+'/'+snapshotKey(s.two));
 }
 assert.ok(same/samples<.18,'same gesture ratio '+same/samples);
 assert.ok(stillSplit>80,'one actress should sometimes stay still');
 assert.ok(poseChanges[0]>18&&poseChanges[1]>18);
 const overlap=late.filter(k=>first.includes(k)).length/late.length;
 assert.ok(overlap<.55,'late behaviour should not collapse onto the opening loop: '+overlap);
 assert.ok(Math.abs(g.actors[0].rate-g.actors[1].rate)>.01);
});

test('gestures stay varied and avoid short loops',()=>{
 const g=pair(8);
 const seen=[new Set(),new Set()],repeats=[0,0],prev=['',''],run=[0,0];
 for(let i=0;i<2400;i++){
  const s=g.tick(.1,{player:{x:0,z:-2.8}});
  [s.one,s.two].forEach((a,n)=>{
   seen[n].add(a.pose);
   if(a.pose===prev[n]){run[n]++;repeats[n]=Math.max(repeats[n],run[n]);}
   else run[n]=1;
   prev[n]=a.pose;
  });
 }
 assert.ok(seen[0].size>=6, [...seen[0]]);
 assert.ok(seen[1].size>=6, [...seen[1]]);
 assert.ok(repeats[0]<150&&repeats[1]<150,'a single idle hold should stay under 15s');
 for(const pose of ['cross','hip','tilt','weight','glance','rest','smirk']){
  assert.ok(Idle.gestures.includes(pose),pose);
 }
 for(const pose of ['hair','nails','yawn','clothes','stretch']){
  assert.equal(Idle.gestures.includes(pose),false,pose);
 }
});

test('personality biases show up without locking either actress to one pose',()=>{
 const counts=[{hip:0,tilt:0,still:0,player:0},{hip:0,tilt:0,still:0,player:0}];
 for(let seed=1;seed<=8;seed++){
  const g=pair(seed*13);
  for(let i=0;i<900;i++){
   const s=g.tick(.1,{player:{x:-.2,z:-1.1}});
   [s.one,s.two].forEach((a,n)=>{
    if(a.pose==='hip')counts[n].hip++;
    if(a.pose==='tilt')counts[n].tilt++;
    if(a.still)counts[n].still++;
    if(a.look==='player')counts[n].player++;
   });
  }
 }
 assert.ok(counts[0].hip>counts[1].hip);
 assert.ok(counts[1].tilt>counts[0].tilt);
 assert.ok(counts[1].still>counts[0].still);
 assert.ok(counts[0].player>counts[1].player);
 assert.ok(counts[0].tilt>0&&counts[1].hip>0);
});

test('look tracking stays inside rotation limits and looks away from constant eye contact',()=>{
 const g=pair(5);
 let maxYaw=0,maxPitch=0,playerLooks=0,away=0,partner=0,director=0;
 for(let i=0;i<1800;i++){
  const speaker=i>400&&i<460?0:i>900&&i<960?1:-1;
  const s=g.tick(.1,{player:{x:.2,z:-1.4,y:1.6},speaker,director:{x:2.8,z:-3}});
  for(const a of [s.one,s.two]){
   maxYaw=Math.max(maxYaw,Math.abs(a.lookYaw));
   maxPitch=Math.max(maxPitch,Math.abs(a.lookPitch));
   if(a.look==='player')playerLooks++;
   if(a.look==='away')away++;
   if(a.look==='partner')partner++;
   if(a.look==='director')director++;
  }
 }
 assert.ok(maxYaw<=.66+1e-6);
 assert.ok(maxPitch<=.3+1e-6);
 assert.ok(playerLooks>20);
 assert.ok(away>10);
 assert.ok(partner>5);
 assert.ok(director>5);
});

test('conversational reactions are delayed, probabilistic and not automatic',()=>{
 let reacted=0,immediate=0,trials=0,delays=[];
 for(let seed=1;seed<=40;seed++){
  const g=pair(seed*7);
  g.tick(.2,{speaker:-1});
  let saw=false,when=null;
  for(let t=0;t<2.4;t+=.05){
   const s=g.tick(.05,{speaker:1,player:{x:0,z:-2}});
   if(s.two.react){saw=true;when=t;break;}
  }
  trials++;
  if(saw){reacted++;delays.push(when);if(when<.3)immediate++;}
 }
 assert.ok(reacted>8&&reacted<36,'reaction rate '+reacted+'/'+trials);
 assert.equal(immediate,0);
 assert.ok(delays.every(d=>d>=.3));
});

test('between-filming walks stay in bounds and avoid the player, partner and furniture',()=>{
 const g=pair(19);
 const player={x:0,z:-3.4};
 let walked=0,minSep=Infinity;
 for(let i=0;i<2200;i++){
  const s=g.tick(.1,{player,allowWalk:true});
  for(const a of [s.one,s.two]){
   assert.ok(Math.abs(a.x)<=Idle.bound.x+.001);
   assert.ok(a.z>=Idle.bound.z0-.001&&a.z<=Idle.bound.z1+.001);
   assert.equal(Idle.blocked(a.x,a.z,{player,other:null},a),false);
   assert.ok(Math.hypot(a.x-player.x,a.z-player.z)>.8);
   if(a.walk>.2)walked++;
  }
  minSep=Math.min(minSep,Math.hypot(s.one.x-s.two.x,s.one.z-s.two.z));
 }
 assert.ok(walked>10);
 assert.ok(minSep>.7);
 assert.ok(Idle.spots[1].some(s=>s.id==='couch'&&s.lean));
 assert.ok(Idle.spots[2].some(s=>s.id==='operator'));
});

test('seated idle destinations sit on the rehearsal stools',()=>{
 const env=require('../void-runner/vr-suite-environments.js');
 for(const i of [1,2]){
  const spot=Idle.spots[i].find(s=>s.id==='stool'),stool=env.studioFurniture.stools[i-1];
  assert.equal(spot.sit,true);
  assert.ok(Math.abs(spot.x-stool.x)<1e-9);
  assert.ok(Math.abs(spot.z-stool.z)<1e-9);
  assert.ok(Math.abs(Idle.stools[i].z-stool.z)<1e-9);
  assert.equal(Idle.blocked(spot.x,spot.z,{player:{x:0,z:-3},other:null},{sit:false,target:spot}),false);
  assert.equal(Idle.blocked(spot.x,spot.z,{player:{x:0,z:-3},other:null},{sit:true,x:spot.x,z:spot.z}),false);
 }
});

test('scripted filming pauses idle motion and resume picks a new independent state',()=>{
 const g=pair(4);
 for(let i=0;i<40;i++)g.tick(.1,{player:{x:-2,z:-3}});
 const before={...g.state.one};
 g.tick(.1,{filming:true,player:{x:-2,z:-3}});
 assert.equal(g.state.paused,true);
 const held={x:g.state.one.x,z:g.state.one.z,pose:g.state.one.pose};
 for(let i=0;i<30;i++)g.tick(.1,{filming:true,speaker:1});
 assert.equal(g.state.one.x,held.x);
 assert.equal(g.state.one.z,held.z);
 assert.equal(g.state.one.walk,0);
 g.tick(.1,{filming:false,player:{x:-2,z:-3}});
 assert.equal(g.state.paused,false);
 for(let i=0;i<25;i++)g.tick(.1,{player:{x:-2,z:-3}});
 assert.notEqual(g.state.one.pose+g.state.two.pose, '');
 assert.ok(g.state.one.clock>before.clock);
});

test('idle simulation stays cheap enough for desktop and VR',()=>{
 const g=pair(2);
 const start=process.hrtime.bigint();
 for(let i=0;i<3600;i++)g.tick(1/60,{player:{x:0,z:-2}});
 const ms=Number(process.hrtime.bigint()-start)/1e6;
 assert.ok(ms<80,'60s of idle logic took '+ms.toFixed(1)+'ms');
 assert.equal(Idle.lodInterval(20,false),.25);
 assert.equal(Idle.lodInterval(10,true),.06);
 assert.equal(Idle.lodInterval(3,true),0);
});

test('studio page loads the idle module before the studio runtime',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const html=fs.readFileSync(path.join(__dirname,'../void-runner.html'),'utf8');
 assert.ok(html.includes('void-runner/vr-studio-idle.js'));
 assert.ok(html.indexOf('void-runner/vr-studio-idle.js')<html.indexOf('void-runner/vr-studio.js'));
 assert.equal(fs.readFileSync(path.join(__dirname,'../static/void-runner.html'),'utf8'),html);
 const src=fs.readFileSync(path.join(__dirname,'../void-runner/vr-studio.js'),'utf8');
 assert.match(src,/VoidStudioIdle/);
 assert.match(src,/idlePair/);
 assert.match(src,/Idle wrists stay beside the thighs/);
 assert.match(src,/Contrapposto/);
 assert.equal(S.idle,Idle);
 assert.equal(S.currentIdle().id,'seated-camera');
});

test('discussion marks, listening, seat exits and return to places stay coordinated',()=>{
 const g=pair(33),bed=S.studioFurniture.bed;
 const director={x:1.5,z:-3.46};
 for(const blocking of [...Idle.arrangements,'places']){
  for(let i=0;i<210;i++){
   const {one,two}=g.tick(1/30,{blocking,bed,director,speaker:0,allowWalk:false});
   assert.ok(Math.hypot(one.x-two.x,one.z-two.z)>.9);
   for(const a of [one,two]){
    if(a.sit)assert.ok(a.seat&&a.walk<.25);
    assert.equal(a.look,'director');
    for(const stool of S.studioFurniture.stools)
     assert.ok(Math.hypot(a.x-stool.x,a.z-stool.z)>.32);
   }
  }
  for(const a of g.actors){
   const dest=Idle.destination(a.index,blocking,bed);
   assert.equal(a.target,null);
   assert.equal(a.x,dest.x);
   assert.equal(a.z,dest.z);
   assert.equal(a.sit,!!dest.seat);
  }
  const {two}=g.tick(.04,{blocking,bed,director,speaker:1,allowWalk:false});
  assert.equal(two.look,'partner');
 }
});
test('a player on an acting mark cannot deadlock preparation or get walked through',()=>{
 const g=pair(18),bed=S.studioFurniture.bed;
 for(let i=0;i<180;i++)g.tick(1/30,{blocking:'pair',bed,allowWalk:false});
 const player=Idle.marks[1];
 for(let i=0;i<240;i++){
  const {one}=g.tick(1/30,{blocking:'places',bed,player,allowWalk:false});
  assert.ok(Math.hypot(one.x-player.x,one.z-player.z)>.76);
 }
 assert.ok(g.actors.every(a=>!a.target&&a.walk<.01));
});
test('director collision and interaction start on the filming mark',()=>{
 const env=require('../void-runner/vr-suite-environments.js');
 const [x,,z]=env.operatorMark();
 let room;
 global.VoidVRKit={spot:(id,label,x,z)=>({id:'vr-'+id,position:[x,1.7,z]})};
 global.VoidVR={register:suite=>{room=suite.layout({environment:'studio'});}};
 try{require('../void-runner/vr-suite.js');}finally{delete global.VoidVRKit;delete global.VoidVR;}
 for(const entry of [room.solids.find(o=>o.id==='studio-director'),room.interactions.find(o=>o.id==='vr-studio-director')]){
  assert.equal(entry.position[0],x);
  assert.equal(entry.position[2],z);
 }
});

test('heading changes accelerate, take the short arc and brake across the yaw seam',()=>{
 for(const hz of [30,60,90]){
  const p={},goal=-Math.PI+.76;
  let yaw=Math.PI-.92,peak=0;
  for(let i=0;i<2*hz;i++){
   const next=Idle.steer(p,yaw,goal,1/hz);
   assert.ok(next>=yaw-1e-8&&next-yaw<=2.7/hz+1e-8);
   if(i===0)assert.ok(next-yaw<=10.8/hz**2+1e-8);
   peak=Math.max(peak,p.turnSpeed);yaw=next;
  }
  assert.ok(peak>2&&Math.abs(p.turnSpeed)<.01);
  assert.ok(Math.abs(yaw-goal-Math.PI*2)<.001);
 }
});
