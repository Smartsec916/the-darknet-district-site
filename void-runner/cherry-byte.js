/* Cherry's route uses the court's actual dancer slots and food counters. */
(function(root){
 'use strict';
 const defaults={chance:37.5,distance:20,timeout:18,interest:20,observeMin:6,observeMax:12,followDistance:6,followSeconds:45,cooldown:600,gesture:35,gestureCooldown:12};
 const cfg=name=>root.VoidBalance?.values?.['cherry'+name[0].toUpperCase()+name.slice(1)]??defaults[name];
 const pairs={'street-tacos':['sugar','spice'],'street-meat':['sterling','dash']};
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function stops(court){
  const slots=new Set(court.WINDOW_DANCERS.map(d=>d.slot));
  const windows=court.WINDOWS.filter(w=>slots.has(w.slot)).map(w=>({x:w.x-w.into*1.8,z:w.z,face:w,id:w.slot}));
  const counters=court.STANDS.map(s=>({x:s.x+Math.sin(s.yaw)*1.85,z:s.z+Math.cos(s.yaw)*1.85,face:s,id:s.id,dish:s.dish}));
  const mid=Math.ceil(windows.length/2);
  return [counters[0],...windows.slice(0,mid),counters[1],...windows.slice(mid)];
 }
 let published;
 function configure(graph){published=graph;}
 function roll(id,range,random=Math.random){
  return published!==null&&published?.enabled!==false&&!!pairs[id]&&(!published||published.parents.includes(id))&&
   range<=(published?.conditions.radius??defaults.distance)&&random()*100<(published?.conditions.chance??defaults.chance);
 }
 function apartmentOptions(graph){return root.VoidChanceEncounter.cherryApartmentOptions(graph);}
 function apartmentLine(groups,stage,graph,history,returning,random=Math.random){
  const pool=groups?.find(g=>g.stage==='apartment-'+stage)?.lines||[];
  const allowed=pool.filter(l=>!graph?.mutedLines?.includes(l.id)&&(!l.firstMeeting||!returning));
  if(!allowed.length)return;
  const oldest=Math.min(...allowed.map(l=>history.lastIndexOf(l.id)));
  const choices=allowed.filter(l=>history.lastIndexOf(l.id)===oldest);
  const l=choices[Math.floor(random()*choices.length)];history.push(l.id);if(history.length>8)history.shift();return l;
 }
 function nextGreeting(previous,random=Math.random){
  const choices=['Wave','Beckon','Blow Kiss','pose'].filter(name=>name!==previous);
  return choices[Math.floor(random()*choices.length)];
 }
 const api={nextGreeting,defaults,stops,roll,configure,apartmentOptions,apartmentLine};
 if(typeof module==='object'&&module.exports){module.exports=api;return;}
 root.VoidCherryByte=api;
 const id='cherry-byte',asset='crowd:npc-cherry-byte',model={src:'assets/models/crowd/npc-cherry-byte.vrpak'};
 // Cache the container under the same key used by the proximity-triggered actor.
 const walkId='vr-companion-f/walk-f',sources=new WeakMap();
 api.prepareArrival=(scene,task)=>root.VoidPreparation.prepareModel(asset,{...model,onSource:bytes=>sources.set(scene,new Blob([bytes]))},scene,task);
 async function bindWalk(node){
  const scene=node.getScene(),file=sources.get(scene);
  try{return await root.VoidAnimLibrary.apply(node,'npc-cherry-byte',{library:'crowd:vr-companion-f',only:[walkId,...(root.VoidIdleLife?.VARIANTS||[])],targetFile:file,catalog:false});}
  finally{if(sources.get(scene)===file)sources.delete(scene);}
 }
 let groups=null;
 const choose=(stage,settings=published)=>{const rows=(groups?.find(g=>g.stage===stage)?.lines||[]).filter(l=>!settings?.mutedLines?.includes(l.id)),line=rows[Math.floor(Math.random()*rows.length)];return line&&{...line,text:root.VoidMissionContent?.mapLine(root.VoidLiveContent?.env,{who:line.speaker,text:line.text})?.text||line.text};};
 function create(c,court){
  const stopsList=stops(court),start=stopsList[0],pos={x:start.x+2,z:start.z},apiState={node:null,orders:[],windows:new Set()};
  let reserved=root.VoidAssets.instance(asset,c.parent);reserved?.setEnabled(false);
  let frameSeconds=0,route=[],index=0,ready=0,previous=null,pause=0,walking=null,animation=null,subject=null,interestUntil=0,nextInterest=0,lookAt=null,nextGesture=0,interaction=null;
  // Blending (idle-life.js): walking, standing and gestures crossfade instead of cutting, and while she stands she drifts through the shared idle set.
  // handedOff: an encounter is driving her clips itself; the fader steps aside and picks up from whatever she is doing when she is handed back.
  let fade=null,life=null,gesturing=0,handedOff=false,now=0;
  const length=g=>{const a=g?.targetedAnimations?.[0]?.animation;return a?(g.to-g.from)/(a.framePerSecond||30):0;};
  function go(target){const path=root.VoidNPCEscort.gridRoute(pos,target,walkingLocation.solids,{radius:.38,grid:.5,pad:14,indexObstacles:true});
   if(!path?.length||distance(path.at(-1),target)>.8)return false;route=path.slice();return true;}
  function turn(target,dt){const n=apiState.node;if(!n||!target)return;const diff=Math.atan2(target.x-pos.x,target.z-pos.z)-n.rotation.y;n.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*6);}
  function clip(name){return apiState.node.metadata.animationGroups.find(g=>g.name===name||g.name.endsWith('-'+name));}
  function motion(on){if(walking===on)return;walking=on;gesturing=0;animation=on?(clip(walkId)||clip('Walking')):clip('Idle');if(!animation)return;if(fade)fade.to(animation,{fade:on?.4:.55});else{for(const g of apiState.node.metadata.animationGroups)if(g!==animation)g.stop();animation.start(true);}}
  // A gesture fades in, plays once through and fades back to her idle just before it ends (it never holds or snaps on its last frame).
  let greeting=null,lastGreeting=null;
  function gesture(silent=false){
   const name=silent?nextGreeting(lastGreeting):nextGreeting('pose');
   if(silent)lastGreeting=name;
   if(name==='pose')return;
   const g=clip(name);if(!g||!fade)return;
   animation=g;walking=false;fade.to(g,{fade:.35});g.goToFrame(g.from);gesturing=now+Math.max(.8,length(g)-.5);}
  function step(dt,speed,elapsed=frameSeconds){while(route.length&&distance(pos,route[0])<.09)route.shift();if(!route.length){motion(false);return false;}
   const to=route[0],d=distance(pos,to),m=Math.min(d,speed*dt);turn(to,dt);pos.x+=(to.x-pos.x)*m/d;pos.z+=(to.z-pos.z)*m/d;
   apiState.node.position.set(pos.x,c.Y+(root.VoidLowQuayClub?.heightAt(pos.x,pos.z)||court.heightAt(pos.x,pos.z)),pos.z);motion(true);if(animation&&elapsed>0)animation.speedRatio=m/(elapsed*1.55);return true;}
  function tell(line){if(!line)return;announce('Cherry Byte · '+line.text);root.VoidAudio?.speakNearby(id,line.text,apiState.node,walker);}
  function near(){return mode==='walking'&&!speech&&!root.VoidEncounterGame?.active&&!root.VoidPersonalDevice?.isOpen&&!root.VoidAudio?.voiceStatus?.active;}
  function releaseGreeting(){
   if(!greeting)return;
   greeting=null;lookAt=null;walking=null;motion(false);
  }
  function talk(){if(!near())return;releaseGreeting();if(!state.story.flags.cherryMetPlayer){state.story.flags.cherryMetPlayer=true;save();}interestUntil=0;nextInterest=(previous||0)+cfg('cooldown');motion(false);const menu=stage=>{const line=choose(stage);if(!line)return;
   talkChoice([{who:id,text:line.text,actor:apiState.node}],[{label:'Why were you looking at me?',run:()=>menu('social-looking')},{label:'Tell me about Low Quay',run:()=>menu('social-chat')},{label:'Goodbye',leave:true,run:resumeWalking}],'Cherry Byte',{menu:true,cancel:resumeWalking});};menu('social-greeting');}
  apiState.tick=function(time,me){
   if(!me||typeof walkingLocation==='undefined'||!walkingLocation)return;
   frameSeconds=previous===null?0:Math.max(0,time-previous);const dt=Math.min(.12,frameSeconds);previous=time;
   if(!apiState.node){if(distance(pos,me)>70&&!root.VoidLowQuayClub?.inside(me.x,me.z)||time<ready)return;ready=time+2;const n=reserved||root.VoidAssets.instance(asset,c.parent);reserved=null;n?.setEnabled(true);
    if(!n)return;   // An unavailable model is retried on the next loading screen.
    apiState.node=n;fade=root.VoidIdleLife?.fader(n.getScene(),n,{paused:()=>handedOff});motion(false);
    life=root.VoidIdleLife?.life({variants:()=>root.VoidIdleLife.VARIANTS.filter(v=>clip(v)),resting:()=>walking===false&&!greeting&&!gesturing&&!subject&&!interestUntil&&mode==='walking'&&!speech,
     seconds:v=>length(clip(v)),show:v=>{const g=v?clip(v):clip('Idle');if(!g||!fade)return false;animation=g;fade.to(g,{fade:v?1.1:1.3});}});
    bindWalk(n).then(()=>{if(!n.isDisposed()&&walking===true){walking=null;motion(true);}}).catch(e=>console.warn('[Cherry Byte] Female Walk unavailable',e.message));
    n.position.set(pos.x,c.Y,pos.z);n.metadata.character=id;n.metadata.displayName='Cherry Byte';root.VoidLipSync?.bind(n,id);
    root.VoidTeaDuo?.attachGaze(n,()=>lookAt?new root.BABYLON.Vector3(lookAt.x,n.getAbsolutePosition().y+1.6,lookAt.z):null);
    interaction={id,action:id,label:'SPEAK WITH CHERRY BYTE',range:2.7,position:[pos.x,1.65,pos.z]};walkingLocation.interactions.push(interaction);
   }
   interaction.position[0]=pos.x;interaction.position[2]=pos.z;now=time;
   if(gesturing&&time>=gesturing){gesturing=0;walking=null;motion(false);}
   life?.tick(dt);
   if(subject){subject.clubStep?.(dt,me);return;}
   if(mode!=='walking'||speech||root.VoidEncounterGame?.active||root.VoidCinematicPresentation?.active){
    releaseGreeting();interestUntil=0;lookAt=null;
    if(gesturing)walking=null;
    motion(false);return;
   }
   const d=distance(pos,me);
   if(time>=nextInterest&&Date.now()/1000>=(state.story.flags.cherryInterestAfter||0)&&near()&&d>=cfg('observeMin')&&d<=cfg('observeMax')){
    nextInterest=time+cfg('cooldown');if(Math.random()*100<cfg('interest')){state.story.flags.cherryInterestAfter=Math.ceil(Date.now()/1000+cfg('cooldown'));save();interestUntil=time+cfg('followSeconds');route=[];}}
   if(time<interestUntil&&near()&&d<cfg('observeMax')+4){lookAt=me;
    if(d>cfg('followDistance')+1&&time>=ready){ready=time+2;go({x:me.x+(pos.x-me.x)*cfg('followDistance')/d,z:me.z+(pos.z-me.z)*cfg('followDistance')/d});}
    if(d<=cfg('followDistance'))route=[];if(!step(dt,1.35))turn(me,dt);
    if(time>=nextGesture&&d<8){nextGesture=time+cfg('gestureCooldown');if(Math.random()*100<cfg('gesture')){gesture();tell(choose('social-flirt'));}}return;}
   if(interestUntil){interestUntil=0;route=[];lookAt=null;}
   // Brief silent greeting, without rolling the invitation or changing her destination.
   if(greeting&&(time>=greeting.until||d>8||!near()))releaseGreeting();
   if(!greeting&&time>=nextGesture&&d>1.25&&d<6&&near()&&!root.VoidLiveContent?.nearBlocked?.()){
    nextGesture=time+Math.max(5,cfg('gestureCooldown'))*(1+.45*Math.random());
    if(Math.random()*100<cfg('gesture')){
     motion(false);gesture(true);
     greeting={until:Math.max(gesturing+.4,time+2.2+Math.random())};
    }
   }
   if(greeting){
    lookAt=me;
    const side=lastGreeting==='pose'?.48*Math.sin(Math.min(1,greeting.until-time)*Math.PI/2):0;
    const dx=me.x-pos.x,dz=me.z-pos.z;
    turn({x:me.x+side*dz,z:me.z-side*dx},dt);return;
   }
   if(time<pause){turn(lookAt,dt);return;}if(route.length&&step(dt,1.35))return;
   const goal=stopsList[index];if(distance(pos,goal)<.85){lookAt=goal.face;pause=time+(goal.dish?7:3.5);
    if(goal.dish){apiState.orders.push(goal.id);if(d<7&&near())tell({text:'One '+goal.dish+', please.'});}else apiState.windows.add(goal.id);
    index=(index+1)%stopsList.length;return;}
   lookAt=null;if(time>=ready){ready=time+2;if(!go(goal))index=(index+1)%stopsList.length;}
  };
  // Lend the existing resident to the graph. Keep her position and route in one controller.
  apiState.available=()=>!!apiState.node&&!subject;
  apiState.club=function(run){
   if(!apiState.available())throw Error('Cherry is unavailable.');
   const settings=run.graph.conditions,venue=root.VoidLowQuayClub[settings.club];
   const entry=run.graph.cast.find(a=>a.id===id);
   let phase='enter',aim,refresh=0;
   releaseGreeting();interestUntil=pause=gesturing=0;lookAt=null;route=[];walking=null;
   // Stage around the corner only when both positions are occluded by a solid wall.
   function hidden(p){
    const door=venue.DOOR;
    if((p.x-door.x)*(walker.x-door.x)>=0)return false;
    const crossing=walker.z+(p.z-walker.z)*(door.x-walker.x)/(p.x-walker.x);
    return Math.abs(crossing-door.z)>door.half+.85;
   }
   if(distance(pos,walker)>20&&hidden(entry)&&hidden(pos)){
    pos.x=entry.x;pos.z=entry.z;apiState.node.position.set(pos.x,c.Y,pos.z);
    apiState.node.rotation.y=entry.yaw;
   }
   const oldRange=interaction.range;interaction.range=-1;
   const session=subject={get phase(){return phase;},leave(){
    handedOff=false;walking=null;lookAt=null;phase='exit';route=[];if(!go(entry))phase='done';
   },stop(){
    if(subject!==session)return;
    subject=null;interaction.range=oldRange;handedOff=false;lookAt=null;route=[];walking=null;motion(false);
    nextInterest=now+cfg('cooldown');nextGesture=now+cfg('gestureCooldown');
    ready=0;run.signal.removeEventListener('abort',session.stop);
   },clubStep(dt,me){
    if(phase==='done')return;
    if(phase==='exit'){if(!step(dt,settings.walkSpeed))phase='done';return;}
    if(phase==='talk'){turn(me,dt);return;}
    if(!venue.inside(me.x,me.z)){phase='lost';return;}
    if(phase==='lost')return;
    if(now>=refresh&&(!aim||distance(aim,me)>.6)){
     aim={x:me.x,z:me.z};refresh=now+.65;
     if(!go(aim)){phase='lost';return;}
    }
    if(distance(pos,me)>settings.stopDistance&&step(dt,settings.walkSpeed))return;
    if(distance(pos,me)>2.75){phase='lost';return;}
    route=[];motion(false);lookAt=me;turn(me,dt);
    const angle=Math.atan2(me.x-pos.x,me.z-pos.z)-apiState.node.rotation.y;
    if(Math.cos(angle)>.97){phase='talk';handedOff=true;}
   }};
   run.signal.addEventListener('abort',session.stop,{once:true});
   return session;
  };
  apiState.canJoin=function(run,settings){
   if(run.graph.id==='street-tacos'){
    const opts=apartmentOptions(settings),met=!!state.story.flags.cherryMetPlayer;
    if(!opts.enabled||opts.familiarity==='new'&&met||opts.familiarity==='returning'&&!met)return false;
   }
   const first=run.cast.get(pairs[run.graph.id]?.[0]);
   return !!(groups&&first&&apiState.node&&settings?.enabled&&settings.parents.includes(run.graph.id)&&distance(pos,first.parent.position)<=settings.conditions.radius);
  };
  apiState.begin=function(run,settings,preview,opening){
   const ids=pairs[run.graph.id],first=ids&&run.cast.get(ids[0]);
   if(!groups||!first||!apiState.node||!settings)return;
   // Hosted previews use the same walk-up as regular encounters.
   if(!go(first.parent.position))return;let age=0,next=0,arrived=false,joined=false;
   const group=run.graph.id==='street-tacos'?'tacos':'buns';
   const session={get invited(){return joined;},get approaching(){return !arrived&&subject===session;},async tick(dt,ask,say,pauseSteps,elapsed=dt){if(subject!==session)return;
    age+=dt;const target=first.parent.position,d=distance(pos,target);
    if(!preview&&(!arrived&&(age>settings.approachSeconds||d>settings.conditions.radius))){session.stop();return;}
    if(d>2.1){if(age>=next){next=age+.8;if(!go(target)){if(!joined)session.stop();else{route=[];motion(false);turn(target,dt);}return;}}step(dt,joined?1.9:2.3,elapsed);return;}
    motion(false);lookAt=target;turn(target,dt);if(arrived)return;arrived=true;pauseSteps?.();
    const speak=async(stage,actor)=>{const l=choose(stage,settings);if(l)await say(l,actor);};
    const returning=!!state.story.flags.cherryMetPlayer;
    handedOff=true;await opening(apiState.node);
    if(!run.private){state.story.flags.cherryMetPlayer=true;save();}
    run.signal.throwIfAborted();
    for(const [i,who] of ids.entries()){const label=group==='tacos'?who:(i?'second':'first')+'-male-npc',accept=Math.random()<.75;
     await speak(group+'-cherry-byte-speaking-to-'+(group==='tacos'?label:'the-'+label),apiState.node);
     await speak(group+'-'+label+'-responds-'+(accept?'positively':'negatively'),run.cast.get(who).parent);if(!accept){await speak('social-player-or-another-npc-declines',apiState.node);session.stop();return;}}
    await speak('social-cherry-byte-asks-the-player',apiState.node);
    joined=await ask();await speak(joined?'social-player-accepts':'social-player-or-another-npc-declines',apiState.node);
    if(!joined){session.stop();return;}
    if(group==='tacos'&&apartmentOptions(settings).enabled)run.cherryInvite={settings,returning,history:[]};
    await speak('social-group-walk',apiState.node);
   },waitHere(){if(subject===session){route=[];motion(false);}},stop(){if(subject===session){subject=null;handedOff=false;route=[];lookAt=null;walking=null;motion(false);}run.signal.removeEventListener('abort',session.stop);}};
   releaseGreeting();interestUntil=0;lookAt=null;
   if(gesturing){walking=null;motion(false);}
   nextGesture=now+cfg('gestureCooldown');
   subject=session;run.signal.addEventListener('abort',session.stop,{once:true});return session;};
  apiState.ready=()=>!!groups&&!!apiState.node;
  apiState.talk=talk;apiState.dispose=()=>{reserved?.dispose();reserved=null;subject?.stop();apiState.node?.dispose();if(api.live===apiState)api.live=null;};return api.live=apiState;
 }
 api.create=create;
 api.roomLine=(visit,stage)=>apartmentLine(groups,stage,visit.settings,visit.history,visit.returning);
 const init=setInterval(()=>{if(!root.VoidInteractions||!root.VoidVoiceClips?.cherryLines)return;clearInterval(init);root.VoidInteractions.register(id,()=>api.live?.talk());root.VoidVoiceClips.cherryLines.then(v=>{groups=v;});},150);
})(globalThis);
