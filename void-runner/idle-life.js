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
 const api={VARIANTS,TIMING,holdFor,life,weights,fader};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.VoidIdleLife=api;
})(typeof globalThis!=='undefined'?globalThis:this);
