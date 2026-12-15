/* Idle life for standing characters (the owner, 7 Dec 2026: "Cherry looks a little stiff. And Sugar and Spice do the same idle animation over and over.
   Can you give them more life"). While a character stands waiting, she now drifts between her own idle and the shared female idle set (shifting her
   weight, a hand on her hip, a head tilt, a glance back), crossfading each way, then settles back into her idle for a while. Two people standing together
   never change at the same moment.
   - VARIANTS: the shared clips (the vr-companion-f motion library, the same one their walk comes from). A character without one of them just skips it.
   - life({variants, resting, show, seconds, random}): the scheduler. tick(dt) each frame. resting() says she is standing idle (or in one of our variants);
     show(name) starts a variant, show(null) returns to her idle. Anything else she is told to do (walk, talk, a gesture) stops it and restarts the wait.
   - fader(scene, node): crossfades animation groups by weight (weights always add up to one), for characters whose code starts and stops clips directly.
   Pure parts run in Node (tests/idle-life.test.cjs). */
(function(root){
 'use strict';
 const VARIANTS=['vr-companion-f/idle-f2','vr-companion-f/hips','vr-companion-f/head-tilt','vr-companion-f/glance-back','vr-companion-f/coy'];
 const TIMING={rest:[7,16],first:[2,9],hold:[3.5,9],fade:.9};
 const between=([a,b],random)=>a+(b-a)*random();
 // How long a variant plays: one full cycle of a long clip, two of a short one, within TIMING.hold.
 function holdFor(seconds){if(!(seconds>0))return TIMING.hold[0];const n=seconds<TIMING.hold[0]?Math.ceil(TIMING.hold[0]/seconds):1;return Math.min(TIMING.hold[1],Math.max(TIMING.hold[0],seconds*n));}
 function life({variants,resting,show,seconds=()=>0,random=Math.random}){
  let wait=between(TIMING.first,random),current=null,until=0,last=null,t=0;
  function reset(){current=null;t=0;wait=between(TIMING.rest,random);}
  return {
   tick(dt){
    if(!resting()){if(current||t)reset();return;}
    t+=dt;
    if(current){if(t>=until){current=null;show(null);t=0;wait=between(TIMING.rest,random);}return;}
    if(t<wait)return;
    const list=variants().filter(v=>v!==last);
    if(!list.length){t=0;wait=between(TIMING.rest,random);return;}
    current=last=list[Math.floor(random()*list.length)];until=t+holdFor(seconds(current));
    if(show(current)===false){current=null;t=0;wait=between(TIMING.rest,random);}
   },
   get current(){return current;},
   stop(){if(current)show(null);reset();}
  };
 }
 /* Weight crossfade. to(group, {loop, fade, speed}) makes group the one that plays: it fades in while every other group this fader started fades out
    in proportion, and a group that reaches zero is stopped. */
 function weights(map,target,dt,fade){
  const rate=fade>0?dt/fade:1,w=map.get(target)||0,next=Math.min(1,w+rate);map.set(target,next);
  let others=0;for(const [g,v] of map)if(g!==target)others+=v;
  const room=1-next;for(const [g,v] of map)if(g!==target){const nv=others>0?v*room/others:0;if(nv<1e-3)map.delete(g);else map.set(g,nv);}
  return map;
 }
 function fader(scene,node,{paused=()=>false}={}){
  const live=new Map();let target=null,fade=TIMING.fade,last=null;
  const groups=()=>node.metadata?.animationGroups||[];
  const obs=scene.onBeforeAnimationsObservable.add(()=>{
   if(paused()){live.clear();target=null;return;}   // someone else is driving the clips; take them over again on the next to()
   const t=performance.now()/1000,dt=Math.min(.1,Math.max(0,t-(last??t)));last=t;   // the game drives its own frames, so the engine's frame time can read zero
   if(!target)return;
   const before=[...live.keys()];weights(live,target,dt,fade);
   for(const g of before)if(!live.has(g))g.stop();
   for(const [g,v] of live)g.weight=v;
  });
  node.onDisposeObservable.addOnce(()=>scene.onBeforeAnimationsObservable.remove(obs));
  return {
   to(group,{loop=true,fade:f=TIMING.fade,speed=1}={}){
    if(!group||paused())return null;fade=f;
    if(!live.size)for(const g of groups())if(g.isPlaying)live.set(g,g.weight<0?1:g.weight);   // start from what is already playing
    if(!group.isPlaying){group.start(loop,speed);group.weight=0;live.set(group,0);}
    else if(!live.has(group))live.set(group,group.weight<0?1:group.weight);
    if([...live.values()].every(v=>v<=0)){live.clear();live.set(group,1);group.weight=1;}
    target=group;return group;},
   get target(){return target;},
   get live(){return live;},
   stopAll(){for(const g of live.keys())g.stop();live.clear();target=null;}
  };
 }
 // A small additive layer for ordinary standing loops. Never key the root, legs,
 // jaw or eye targets. A scene has one pair of observers, even in a dense crowd.
 const STANDING=['glance','listen','settle','look-up','exhale','loosen-wrist'];
 const scenes=new WeakMap();
 // Some imported "idle" clips include a full room scan, even at the counter.
 // Find a coherent forward pose from that same take. Never change shared keys.
 function quietPose(group){
  const tracks=group?.targetedAnimations?.filter(t=>t.animation?.targetProperty==='rotationQuaternion'&&t.target?.rotationQuaternion&&t.animation.evaluate)||[];
  const body=tracks.filter(t=>/[:_-](Hips|Head|Neck)$/.test(t.target.name));
  if(body.length<3)return [];
  let frame=0,best=Infinity,max=0;
  for(let i=0;i<32;i++){
   const f=group.from+(group.to-group.from)*i/32;
   let yaw=0;
   for(const t of body)yaw+=Math.abs(t.animation.evaluate(f).toEulerAngles().y);
   if(yaw<best){frame=f;best=yaw;}
   max=Math.max(max,yaw);
  }
  if(max<.72||best>.42)return [];
  return tracks.filter(t=>!/(finger|thumb|eye|jaw|lip)/i.test(t.target.name)).map(t=>({
   n:t.target,neutral:t.animation.evaluate(frame).clone(),base:t.target.rotationQuaternion.clone(),out:t.target.rotationQuaternion.clone()
  }));
 }
 function standing(node,resting,{random=Math.random,group}={}){
  const scene=node.getScene?.(),B=root.BABYLON;
  if(!scene?.onBeforeAnimationsObservable||!scene.onAfterAnimationsObservable||!B?.Quaternion)return null;
  const joints={};
  for(const n of node.getDescendants(false)){
   const m=/(?:^|[:_-])(Spine2?|Chest|Neck|Head|(?:Left|Right)(?:ForeArm|Hand))$/.exec(n.name);
   if(m&&n.rotationQuaternion&&!joints[m[1]])joints[m[1]]={n,base:n.rotationQuaternion.clone(),out:n.rotationQuaternion.clone()};
  }
  if(!joints.Head||!joints.Spine)return null;
  const moves=joints.LeftHand&&joints.RightHand?STANDING:STANDING.slice(0,-1);
  const delta=new B.Quaternion(),rad=Math.PI/180,dirty=[];
  function turn(key,x,y,z){
   const b=joints[key];if(!b)return;
   const q=b.n.rotationQuaternion;b.base.copyFrom(q);
   B.Quaternion.RotationYawPitchRollToRef(y*rad,x*rad,z*rad,delta);
   q.multiplyToRef(delta,b.out);q.copyFrom(b.out);dirty.push(b);
  }
  function restore(){
   // Another animation or IK may already have replaced our result.
   for(let i=dirty.length-1;i>=0;i--){const b=dirty[i];if(b.n.rotationQuaternion?.equals(b.out))b.n.rotationQuaternion.copyFrom(b.base);}
   dirty.length=0;
  }
  let time=0,duration=0,side=1,scale=1,eligible=false,hold=0,lastGroup,quiet=[];
  const lifeCycle=life({random,variants:()=>moves,resting:()=>eligible,
   seconds:()=>duration=3.6+random()*1.65,
   show:move=>{if(move){time=0;side=random()<.5?-1:1;scale=.76+.28*random();}}});
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  function tick(dt){
   const available=resting()&&node.isEnabled();
   if(available&&(root.VoidNPCLook?.focused?.(node)||root.VoidLipSync?.isSpeaking?.(node)||root.VoidLipSync?.isSpeaking?.(node.parent)))hold=1.2;
   else hold=Math.max(0,hold-dt);
   eligible=available&&!hold;
   if(available&&group){
    const g=group();
    if(lastGroup!==g){lastGroup=g;quiet=quietPose(g);}
    for(const b of quiet){
     const q=b.n.rotationQuaternion;b.base.copyFrom(q);
     B.Quaternion.SlerpToRef(b.neutral,q,.115,b.out);q.copyFrom(b.out);dirty.push(b);
    }
   }
   lifeCycle.tick(dt);
   const move=lifeCycle.current;if(!move)return;
   time+=dt;
   const u=time/duration,lead=scale*ease(u*5)*ease((1-u)*3.3),follow=scale*ease((u-.08)*3.8)*ease((1-u)*4.4);
   const torso=joints.Chest?'Chest':'Spine2';
   switch(move){
    case 'glance':
     turn('Head',-2*lead,side*23*lead,0);turn('Neck',0,side*8*follow,0);turn(torso,0,side*6*follow,0);break;
    case 'listen':
     turn('Head',4*lead,side*10*lead,-side*9*lead);turn('Spine',3*follow,0,side*1.6*follow);break;
    case 'settle':
     turn('Spine',.9*follow,0,side*4.4*follow);turn(torso,0,side*5*lead,-side*2.3*follow);turn('Head',2*lead,-side*7*lead,-side*2*follow);break;
    case 'look-up':
     turn('Head',-12*lead,side*16*lead,0);turn('Neck',-3*follow,0,side*3*follow);break;
    case 'exhale':
     turn('Spine',-2*lead+4*follow,0,0);turn(torso,-3*lead+5*follow,0,0);turn('Head',7*follow,0,side*3*lead);break;
    case 'loosen-wrist': {
     const arm=side===1?'Right':'Left';
     turn('Head',8*lead,side*9*lead,0);turn(arm+'ForeArm',-6*follow,side*12*follow,0);
     turn(arm+'Hand',9*Math.sin(time*4.4)*follow,0,side*8*follow);break;
    }
   }
  }
  let pool=scenes.get(scene);
  if(!pool){
   const actors=new Set();let previous=performance.now();
   const before=scene.onBeforeAnimationsObservable.add(()=>{for(const a of actors)a.restore();});
   const after=scene.onAfterAnimationsObservable.add(()=>{
    const now=performance.now(),dt=Math.min(.1,Math.max(0,(now-previous)/1000));previous=now;
    for(const a of actors)a.tick(dt);
   },-1,true); // apply before dialogue gaze and facial controls
   scenes.set(scene,pool={actors,before,after});
  }
  const actor={restore,tick,get current(){return lifeCycle.current;},dispose(){
   if(!pool.actors.delete(actor))return;
   restore();if(pool.actors.size)return;
   scene.onBeforeAnimationsObservable.remove(pool.before);scene.onAfterAnimationsObservable.remove(pool.after);scenes.delete(scene);
  }};
  pool.actors.add(actor);return actor;
 }
 // Fixed service desks and residents use imported groups directly, without a crowd controller.
 function direct(node,group){
  if(!group)return null;
  const scene=node.getScene();
  const layer=standing(node,()=>{
   if(!group.isPlaying||!scene.activeCamera)return false;
   const p=node.getAbsolutePosition(),eye=scene.activeCamera.globalPosition;
   return (p.x-eye.x)**2+(p.z-eye.z)**2<144;
  },{group:()=>group});
  if(layer)node.onDisposeObservable.addOnce(()=>layer.dispose());
  return layer;
 }
 const api={VARIANTS,TIMING,holdFor,life,weights,fader,standing,direct,STANDING};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.VoidIdleLife=api;
})(typeof globalThis!=='undefined'?globalThis:this);
