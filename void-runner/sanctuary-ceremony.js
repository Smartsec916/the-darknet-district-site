/* The Communion sanctuary, always in use (rules, people and timing: high-quay-districts.js sanctuary(); owner's decision "Finalize Mission 016").
   In High Quay's streets this keeps the sanctuary's worshippers where the shared real-time schedule puts them (walking in, at their place, walking out),
   lets the columns' light rise and fall slowly and holds a quiet carrier tone at the main column (Effects channel: the volume sliders and mute apply).
   Nothing here belongs to a mission or to one player: Mission 016's "stay and watch" step watches the same scene everyone else sees.
   Nobody speaks. The west bench is the player's: [E] SIT, then E / Space / Escape to stand (the same seated mode the food counters use).
   Dev Tools: VoidSanctuaryCeremony.at(ms) pins the clock for a look at another time of day; .at(null) lets it run again. */
(function(root){
 'use strict';
 const Q=root.VoidHighQuayDistricts;if(!Q||!Q.sanctuary||!root.document)return;
 const CITY='high-quay-city',SIGNAL='hq-quarter-signal',SIT_BACK=.36;
 let live=null,pinned=null,seated=null;
 const wl=()=>{try{return typeof walkingLocation!=='undefined'?walkingLocation:null;}catch{return null;}};
 const walkingNow=()=>{try{return typeof mode!=='undefined'&&(mode==='walking'||mode==='food-seated');}catch{return false;}};
 const here=()=>walkingNow()&&(wl()||{}).id===CITY;
 const clock=()=>pinned===null?Date.now():pinned;
 function watched(){try{return root.VoidMissionMechanicsGame.now().some(x=>x.kind==='observe'&&!x.delayed&&Q.sanctuary(clock()).watch.includes(x.o.npc));}catch{return false;}}
 function toneOn(S,anchor){
  try{const audio=root.VoidAudio,bus=audio?.bus?.('effects');if(!bus)return null;const ctx=bus.context,out=audio.worldOutput?.(bus.node,anchor);
   if(out?.node){out.node.refDistance=4;out.node.maxDistance=30;out.node.rolloffFactor=1.4;}
   const body=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=520;body.gain.value=0;lp.connect(body);body.connect(out?.node||bus.node);
   body.gain.linearRampToValueAtTime(S.tone.gain,ctx.currentTime+4);
   const parts=S.tone.hz.map((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=f;g.gain.value=i?.5:1;o.connect(g);g.connect(lp);o.start();return [o,g];});
   return {level(v){try{body.gain.setTargetAtTime(v,ctx.currentTime,3);}catch{}},off(){try{body.gain.cancelScheduledValues(ctx.currentTime);body.gain.setTargetAtTime(0,ctx.currentTime,.6);}catch{}
    setTimeout(()=>{for(const [o,g] of parts){try{o.stop();o.disconnect();g.disconnect();}catch{}}try{lp.disconnect();body.disconnect();}catch{}out?.dispose?.();},2600);}};
  }catch(e){console.warn('[sanctuary] tone',e.message);return null;}}
 function seatsIn(){const L=wl();if(!L||!Array.isArray(L.interactions))return;const S=Q.sanctuary(clock());
  // position is [x, y, z] and range is in metres, as every interaction's: the prompt code (exploration-controller.js select) reads position[0] / [2] and range. An object
  // {x,y,z} and a `radius` gave it no distance at all, so "SIT" was the prompt everywhere in High Quay and hid every door, desk and notice (mission audit, 12 Dec 2026).
  for(const s of S.seats)if(!L.interactions.some(i=>i.id===s.id))L.interactions.push({id:s.id,label:'SIT',name:'Sanctuary bench',action:'sanctuary-seat',position:[s.x,1,s.z-.5],range:1.5,seat:s.id});}
 function start(){
  const scene=root.VoidBabylon?.scene,B=root.BABYLON,A=root.VoidAssets,CR=root.VoidCrowd;if(!scene||!B||!A||!CR)return;
  const S=Q.sanctuary(clock()),holder=new B.TransformNode('sanctuary-life',scene),x={holder,scene,gone:false,t:0,people:new Map(),retry:0};
  const anchor=new B.TransformNode('sanctuary-tone',scene);anchor.parent=holder;anchor.position.set(S.centre[0],2,S.centre[1]);
  const mat=scene.getMaterialByName(SIGNAL);if(mat&&mat.emissiveColor){x.mat=mat;x.base=mat.emissiveColor.clone();}
  x.tone=toneOn(S,anchor);x.gain=S.tone.gain;seatsIn();
  x.tick=scene.onBeforeRenderObservable.add(()=>{const dt=scene.getEngine().getDeltaTime()/1000,now=performance.now()/1000,S=Q.sanctuary(clock());x.t+=dt;
   if(x.mat){const k=S.pulse.low+(S.pulse.high-S.pulse.low)*(.5-.5*Math.cos(x.t/S.pulse.seconds*Math.PI*2));x.mat.emissiveColor.copyFrom(x.base).scaleInPlace(k);}
   if(x.tone&&S.tone.gain!==x.gain){x.gain=S.tone.gain;x.tone.level(x.gain);}
   const want=new Map(S.people.map(p=>[p.id,p]));
   for(const [id,m] of x.people)if(!want.has(id)){try{m.anim?.dispose();m.node.dispose(false,false);}catch{}x.people.delete(id);}
   let waiting=false;
   for(const p of S.people){let m=x.people.get(p.id);
    if(!m){if(now<x.retry)continue;const key='crowd:'+p.model,n=A.instance(key,holder);
     if(!n){A.requestModel(key,{src:'assets/models/crowd/'+p.model+'.glb'},scene);waiting=true;continue;}
     n.name=p.id;n.metadata={...n.metadata,name:'Worshipper',sanctuary:p.id};n.getChildMeshes().forEach(k=>{k.isPickable=false;});
     m={node:n,anim:CR.animate(n,p.model,'idle'),clip:''};x.people.set(p.id,m);}
    const sit=p.clip==='sit',back=sit?SIT_BACK:0;m.node.position.set(p.x+Math.sin(p.yaw)*back,0,p.z+Math.cos(p.yaw)*back);m.node.rotation.y=p.yaw;
    if(p.clip==='walk'){if(m.clip!=='walk'){m.clip='walk';try{m.anim?.play('walk');}catch{}}try{m.anim?.walk(now);}catch{}}
    else if(m.clip!==p.clip){const was=m.clip;m.clip=p.clip;try{if(sit&&was==='walk'&&m.anim?.has('sit-enter'))m.anim.playOnce('sit-enter','sit');else m.anim?.play(m.anim.has(p.clip)?p.clip:'idle');}catch{}}}
   if(waiting)x.retry=now+1.5;});
  live=x;}
 function stop(){const x=live;if(!x)return;live=null;x.gone=true;
  try{x.scene.onBeforeRenderObservable.remove(x.tick);}catch{}try{if(x.mat&&!x.mat.isDisposed?.())x.mat.emissiveColor.copyFrom(x.base);}catch{}
  try{x.tone?.off();}catch{}for(const m of x.people.values()){try{m.anim?.dispose();m.node.dispose(false,false);}catch{}}try{x.holder.dispose();}catch{}}
 setInterval(()=>{const want=here();if(live&&(live.scene!==root.VoidBabylon?.scene||live.holder.isDisposed()))stop();if(want&&!live)start();else if(!want&&live)stop();if(want)seatsIn();},500);
 /* The player's seat. */
 function stand(){if(!seated||!walker)return;const b=seated.before;walker.x=b.x;walker.z=b.z;walker.y=b.y;walker.yaw=b.yaw;walker.pitch=b.pitch;seated=null;resumeWalking();}
 if(typeof VoidInteractions!=='undefined'&&typeof update==='function'){
  VoidInteractions.register('sanctuary-seat',({item})=>{const seat=Q.sanctuary(clock()).seats.find(s=>s.id===item.seat);if(!seat||!walker)return;
   seated={before:{x:walker.x,z:walker.z,y:walker.y,yaw:walker.yaw,pitch:walker.pitch}};
   walkingKeys.clear();clearInput();document.exitPointerLock?.();walker.x=seat.x;walker.z=seat.z;walker.y=1.55;walker.yaw=seat.yaw;walker.pitch=0;mode='food-seated';
   announce('You sit in the sanctuary. E or Space to stand.');});
  const previousUpdate=update;
  update=function(dt){if(mode!=='food-seated'||!seated)return previousUpdate(dt);time+=dt;VoidAudio.tick(dt);walkingCaption='COMMUNION SANCTUARY';const prompt=$('walking-interact');setHudText(prompt,'[E] STAND UP');if(prompt.disabled)prompt.disabled=false;};
  addEventListener('keydown',e=>{if(mode!=='food-seated'||!seated||!['KeyE','Space','Escape'].includes(e.code))return;e.preventDefault();e.stopImmediatePropagation();stand();},true);
  /* Looking around while seated is the food counters' own handler (ncz-food-interactions.js): it serves anyone in the seated mode. */
  $('walking-interact').addEventListener('click',e=>{if(mode!=='food-seated'||!seated)return;e.preventDefault();e.stopImmediatePropagation();stand();},true);}
 root.VoidSanctuaryCeremony={at(ms){pinned=ms===null||ms===undefined?null:Number(ms);return pinned;},get active(){return !!live;},get people(){return live?live.people.size:0;},get seated(){return !!seated;},stand,watched,now:()=>Q.sanctuary(clock())};
})(globalThis);
