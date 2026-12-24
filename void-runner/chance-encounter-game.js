(function(root){
 'use strict';
 const B=()=>root.BABYLON;
 const laceFile='assets/models/crowd/npc-lib-eb1d6cc8.vrpak';
 const keyModel='assets/models/keycards/kade-lace-key.glb';
 const kadeLook='npc-hacker',laceLook='npc-lib-eb1d6cc8';
 const CLIP_BLEND_MS=240;
 let running=null,soundTail=null,clubDancer=null;
 function delay(ms,signal){
  return new Promise((resolve,reject)=>{
   if(signal.aborted){reject(signal.reason);return;}
   const stop=()=>{clearTimeout(timer);reject(signal.reason);};
   const timer=setTimeout(()=>{signal.removeEventListener('abort',stop);resolve();},ms);
   signal.addEventListener('abort',stop,{once:true});
  });
 }
 async function until(check,signal,timeout=0){
  const start=performance.now();
  while(!check()){
   if(timeout&&performance.now()-start>timeout)throw Error('The encounter could not prepare the location in time.');
   await delay(80,signal);
  }
 }
 async function model(run,id,src,height,localBuffer){
  const scene=root.VoidBabylon.scene,assets=root.VoidAssets;
  if(!assets.container(id)){
   const def={src,background:true,localBuffer};try{await assets.load(id,def,scene);}finally{delete def.localBuffer;}
  }
  run.signal.throwIfAborted();
  if(scene!==root.VoidBabylon.scene||scene.isDisposed)throw Error('The location changed during loading.');
  const parent=new (B().TransformNode)('encounter-'+id,scene);
  run.owned.add(parent);
  const made=assets.instance(id,parent);
  if(!made)throw Error('Could not load '+id+'.');
  if(height){
   const box=made.getHierarchyBoundingVectors(true),scale=height/(box.max.y-box.min.y);
   made.scaling.scaleInPlace(scale);made.position.y=-box.min.y*scale;
  }
  return {parent,made};
 }
 function playSelected(figure,...args){
  const clip=play(figure,...args);
  figure.selectedClips?.add(clip);
  return clip;
 }
 function play(figure,name,loop=true,speed=1,blendMs=CLIP_BLEND_MS){
  const all=figure.made.metadata.animationGroups||[];
  const key=name.toLowerCase();
  const clip=all.find(g=>g.name.toLowerCase()===key||g.name.toLowerCase()==='cast-'+figure.parent?.metadata?.character+'-'+key)||
   all.find(g=>g.name.toLowerCase().endsWith('-'+key));
  if(!clip)throw Error('The assigned animation is unavailable: '+name);
  figure.motion=key;
  figure.selectedClips?.delete(clip);
  if(figure.returnToPose){
   const {group,observer}=figure.returnToPose;
   group.onAnimationGroupEndObservable.remove(observer);figure.returnToPose=null;
  }
  figure.cancelBlend?.();
  if(blendMs===0)for(const group of all)if(group!==clip&&group.isPlaying)group.stop();
  const outgoing=all.filter(group=>group!==clip&&group.isPlaying);
  const alreadyPlaying=clip.isPlaying&&clip.loopAnimation&&loop;
  if(!alreadyPlaying){
   if(clip.isStarted)clip.stop();
   // If the previous one-shot already ended, blend from the pose it left behind.
   clip.enableBlending=blendMs>0&&!outgoing.length;
   if(clip.enableBlending)clip.blendingSpeed=1/Math.ceil(blendMs/(1000/60));
   const idle=loop&&name===figure.idle&&figure.waitingIdle;
   clip.start(loop,idle?speed*idle.speed:speed);
   if(idle)clip.goToFrame(clip.from+(clip.to-clip.from)*idle.phase);
  }
  if(outgoing.length){
   const scene=figure.parent.getScene();
   const incomingWeight=alreadyPlaying?(clip.weight<0?1:clip.weight):0;
   const weights=outgoing.map(group=>group.weight<0?1:group.weight);
   clip.weight=incomingWeight;
   const started=performance.now();
   let frame,dispose;
   const cancel=()=>{
    scene.onBeforeAnimationsObservable.remove(frame);
    figure.parent.onDisposeObservable.remove(dispose);
    figure.cancelBlend=null;
   };
   frame=scene.onBeforeAnimationsObservable.add(()=>{
    if(!clip.isPlaying){cancel();for(const group of outgoing)group.stop();return;}
    const t=Math.min(1,(performance.now()-started)/blendMs),mix=t*t*(3-2*t);
    clip.weight=incomingWeight+(1-incomingWeight)*mix;
    outgoing.forEach((group,i)=>{group.weight=weights[i]*(1-mix);});
    if(t===1){cancel();for(const group of outgoing)group.stop();}
   });
   dispose=figure.parent.onDisposeObservable.addOnce(cancel);
   figure.cancelBlend=cancel;
  }else clip.weight=1;
  if(!loop&&name==='sz-tiedbf-look-back-return'){
   const observer=clip.onAnimationGroupEndObservable.addOnce(()=>{
    figure.returnToPose=null;
    if(!figure.parent.isDisposed())play(figure,'sz-tiedbf');
   });
   figure.returnToPose={group:clip,observer};
  }
  return clip;
 }
 async function loadAssignedClip(figure,look,name){
  if(!figure.made.metadata.animationGroups.some(g=>g.name.toLowerCase().endsWith('-'+name))){
   await root.VoidAnimLibrary.apply(figure.made,look,{only:[name],catalog:false});
  }
 }
 async function assignedClip(figure,look,name,signal,loop=true,speed=1){
  await loadAssignedClip(figure,look,name);
  signal?.throwIfAborted();return play(figure,name,loop,speed);
 }
 async function encounterVoice(options,signal){
  try{await root.VoidVoiceClips.speak(options);}
  catch(error){
   signal.throwIfAborted();if(error.name==='AbortError')throw error;
   console.warn('[encounter voice]',options.characterId,error.message);
   await delay(Math.max(1500,options.text.length*55),signal);
  }
 }
 async function lines(run,prefix,section,signal=run.signal,caption=announce,selection){
  if(run.graph.id==='street-tacos')run.tacoConversation=true;
  const api=root.VoidChanceEncounter,sections=api.dialogueSections(run.graph);
  const byId=new Map(run.graph.dialogue.map(row=>[row.id,row])),controls=[];

  async function action(line,signal,replay){
   signal.throwIfAborted();
   const text=replay&&!line.repeatSpeech?'':api.spokenText(line.text);
   const animation=replay&&!line.repeatAnimation?'':line.animation;
   if(text||animation||line.soundCues?.length){
    if(line.delay)await delay(line.delay*1000,signal);
    const speed=api.validAnimationSpeed(line.animationSpeed)?line.animationSpeed:1;
    const cast=run.cast?.get(line.speaker);
    const clip=animation&&(cast?playSelected(cast,animation,false,speed):run.lace?await assignedClip(run.lace,laceLook,animation,signal,false,speed):null);
    try{
     if(text){
      const clearCaption=caption((cast?.name||line.speaker)+' · '+text);
      try{
       const recording=line.recording&&{...line.recording,src:run.private&&!run.adminHistory?'draft':'live'};
       const bus=root.VoidAudio?.bus('voice');
       if(bus&&(recording||root.VoidVoiceClips?.has(line.speaker,line.text))){
        const silence=()=>root.VoidVoiceClips.cancel();
        signal.addEventListener('abort',silence,{once:true});
        const source=cast?.parent||(line.speaker==='lace'?run.lace?.parent:line.speaker==='kade'?run.actor?.parent:null);
        const output=root.VoidAudio?.worldOutput?.(bus.node,voicePosition(source));
        try{await encounterVoice({characterId:line.speaker,text:line.text,bus:output?.node||bus.node,actor:source,recording},signal);}
        finally{output?.dispose();signal.removeEventListener('abort',silence);}
       }else await delay(Math.max(1500,text.length*55),signal);
      }finally{if(typeof clearCaption==='function')clearCaption();}
     }
     if(clip)await until(()=>!clip.isPlaying,signal);
    }finally{if(clip&&signal.aborted)clip.stop();}
    if(clip&&cast?.idle&&!signal.aborted)play(cast,cast.idle);
   }
   signal.throwIfAborted();
  }
  async function repeat(parentSignal,{child,show},run){
   const controller=new AbortController(),signal=controller.signal,cancel=()=>controller.abort();
   const key=e=>{if(e.code==='Backspace'&&!e.repeat&&controls.at(-1)===button){e.preventDefault();cancel();}};
   let button;
   parentSignal.throwIfAborted();parentSignal.addEventListener('abort',cancel,{once:true});
   if(show){
    button=document.createElement('button');button.type='button';
    button.textContent=child?'Return to parent playlist':'Stop playlist · Backspace';
    Object.assign(button.style,{position:'fixed',right:'2vw',top:'calc(25vh + '+controls.length*3.1+'rem)',zIndex:76});
    controls.push(button);button.onclick=cancel;document.body.append(button);document.addEventListener('keydown',key,true);
   }
   try{await run(signal);}
   catch(error){if(!signal.aborted)throw error;}
   finally{
    parentSignal.removeEventListener('abort',cancel);
    if(button){controls.splice(controls.indexOf(button),1);button.remove();document.removeEventListener('keydown',key,true);}
   }
   parentSignal.throwIfAborted();
   return !signal.aborted;
  }
  const key=section||prefix;
  const startTarget=run.startPoint?.section===key?run.startPoint.target:undefined;
  if(run.startPoint?.section===key)run.startPoint=null;
  await api.withSounds(run.sounds,startTarget||prefix==='pose-lines'?undefined:run.graph.sectionSounds?.[key],signal,()=>api.runPlaylist(selection||sections[key]||[],byId,{
   signal,play:action,pause:delay,repeat,startTarget,
   scope:(kind,item,local,work)=>api.withSounds(run.sounds,api.soundsFor(run.graph,key,kind,item),local,work,run.cast?.get(item.speaker)?.parent)
  }));
 }
 function standing(figure,pose){
  figure.parent.position.set(pose.x,pose.y||0,pose.z);
  figure.parent.rotation.y=pose.yaw||0;
 }
 function address(run){
  const live=root.VoidLiveContent?.current?.content?.characters?.[run.graph.residence?.character]?.residence;
  const home=live||(run.private&&!run.adminHistory?{door:'apt-road-n-27',slot:0}:null);
  const door=home&&root.VoidApartments.door(home.door);
  if(!door||!Number.isInteger(home.slot))throw Error('Kade needs a registered apartment.');
  return {door,slot:home.slot,number:root.VoidApartments.slotNumber(home.slot,door.style),
   target:root.VoidApartments.residenceKey(door.id,home.slot)};
 }
 // One foreground visit per tab. The server arbitrates campaign tabs and
 // devices. Editor previews and temporary Admin histories never write a lease.
 const clientId=root.crypto?.randomUUID?.()||'';
 let quietUntil=0,roomRun=null,roomPending=null;
 function occupied(){
  return !!(running||roomRun||roomPending||Date.now()<quietUntil);
 }
 function blocked(){
  return !!root.VoidVR?.session?.world?.lesson||occupied()||typeof mode==='undefined'||mode!=='walking'||typeof speech!=='undefined'&&!!speech||
   root.VoidLiveContent?.nearBlocked?.()||root.VoidConversationUI?.isOpen||root.VoidPersonalDevice?.isOpen||
   root.VoidGraphics?.busy||root.VoidCinematicPresentation?.active||root.VoidZoneRun?.alarmed?.()||
   root.VoidLowQuay?.live?.riding?.()||root.document?.hidden||root.document?.querySelector?.('dialog[open]');
 }
 function clearPulses(){startEvents.clear();nearEvents.clear();}
 function schedule(action,run){
  return root.VoidConsumableGame.request('chance-encounters/schedule',{action,id:run.graph.id,run:run.token,clientId});
 }
 function startLease(run){
  clearPulses();
  run.uid=root.VoidAccount?.user?.uid;
  if(!run.private)run.validUntil=Date.now()+110000;
 }
 function endLease(run){
  if(!run||run.private&&!run.adminHistory)return;
  clearPulses();
  quietUntil=Date.now()+(run.graph.conditions.betweenSeconds??90)*1000;
  if(!run.private&&run.token&&run.uid===root.VoidAccount?.user?.uid)
   schedule('release',run).catch(()=>{}); // Server expiry also handles closing a tab.
 }
 function leaveRoom(){
  roomPending=null;
  if(roomRun){const old=roomRun;roomRun=null;endLease(old);}
 }
 function enterRoom(graph,admit){
  if(blocked()||checking)return false;
  const user=root.VoidAccount?.user,session=encounterSession();
  const run={graph,private:!!root.VoidDevTest?.active||!hasCampaignAccount(user),adminHistory:session||null,uid:user?.uid};
  const start=()=>{roomRun=run;startLease(run);admit();};
  if(run.private){start();return true;}
  roomPending=run;
  schedule('tea',run).then(event=>{
   const waiting=roomPending===run;
   if(waiting)roomPending=null;
   if(!event.active)return;
   run.token=event.run;
   if(!waiting||user.uid!==root.VoidAccount?.user?.uid||session!==encounterSession()||blocked()||!root.VoidTeaDuo?.canAdmit?.(graph))endLease(run);
   else start();
  }).catch(()=>{if(roomPending===run)roomPending=null;});
  return true;
 }
 setInterval(async()=>{
  const run=roomRun||running;
  if(!run||run.private||!run.validUntil)return;
  const current=()=>roomRun===run||running===run;
  function lost(){
   if(!current())return;
   if(roomRun===run){leaveRoom();root.VoidTeaDuo?.cancelVisit?.();}
   else stop();
  }
  const now=Date.now();
  if(run.uid!==root.VoidAccount?.user?.uid||now>=run.validUntil)return lost();
  if(run.renewing||now<run.validUntil-80000)return;
  run.renewing=true;
  try{
   const result=await schedule('renew',run);
   if(result.active)run.validUntil=now+110000;
   else lost();
  }catch{/* Retry on the next tick, never beyond the lease. */}
  finally{run.renewing=false;}
 },5000);
 function stop(ending=false){
  if(!running)return;
  endLease(running);
  if(ending===true){
   running.endSounds?.();
   running.sounds?.finish();
   soundTail=running.sounds;
  }else running.sounds?.dispose();
  const view=running.castView;
  if(view&&typeof walker!=='undefined'&&walker===view.w&&walkingLocation===view.scene)Object.assign(walker,view.anchor);
  running.controller.abort(new DOMException('Encounter stopped','AbortError'));
  for(const obj of running.owned)obj.dispose?.();
  running.panel?.remove();running=null;root.dispatchEvent?.(new Event('void-encounter-journal'));
 }
 function panel(run){
  if(!run.panel){
   run.panel=document.createElement('aside');run.panel.id='chance-interaction';
   Object.assign(run.panel.style,{position:'fixed',right:'2vw',bottom:'10vh',zIndex:'75',padding:'14px',color:'#e1eeec'});
   document.body.append(run.panel);
  }
  return run.panel;
 }
 function prompt(run,text,choices,onLeave,waiting=false){
  const host=panel(run);host.hidden=false;host.replaceChildren();
  const line=document.createElement('p');line.textContent=text;host.append(line);
  return new Promise((resolve,reject)=>{
   let locationTimer,waitController;
   const cleanup=()=>{waitController?.abort();clearInterval(locationTimer);document.removeEventListener('keydown',keys,true);run.signal.removeEventListener('abort',cancel);};
   const select=label=>{cleanup();host.hidden=true;resolve(label);};
   const keys=e=>{
    if(e.repeat||e.target?.matches?.('input,textarea,select')||document.querySelector('dialog[open]')||root.VoidPersonalDevice?.isOpen)return;
    let label=choices[Number(e.key)-1];
    if(e.key==='Escape')label=choices.find(c=>c.startsWith('Cancel'));
    if(label){e.preventDefault();e.stopImmediatePropagation();select(label);}
   };
   const cancel=()=>{cleanup();reject(run.signal.reason);};
   run.signal.addEventListener('abort',cancel,{once:true});
   document.addEventListener('keydown',keys,true);
   if(onLeave){
    const apartment=walkingLocation?.inst;
    locationTimer=setInterval(()=>{if(walkingLocation?.inst!==apartment||walkingLocation?.part!=='flat')select(onLeave);},100);
   }
   if(waiting){
    waitController=new AbortController();
    const subtitle=document.createElement('p');subtitle.setAttribute('role','status');subtitle.hidden=true;host.append(subtitle);
    lines(run,'wait',null,waitController.signal,text=>{subtitle.textContent=text;subtitle.hidden=false;return ()=>{subtitle.textContent='';subtitle.hidden=true;};})
     .catch(error=>{if(!waitController.signal.aborted)console.warn('Encounter waiting dialogue:',error);});
   }
   for(const label of choices){
    const b=document.createElement('button');b.type='button';b.textContent=(choices.indexOf(label)+1)+' · '+label;host.append(b);
    b.onclick=()=>select(label);
   }
  });
 }
 async function walk(run){
  await until(()=>root.VoidRoadTaxi?.world?.quarter==='oldtown',run.signal,30000);
  if(run.graph.item&&run.graph.dropPosition)preloadCard(run);
  run.actor=await model(run,'crowd:'+kadeLook,'assets/models/crowd/'+kadeLook+'.glb',1.78);
  run.impactVoice=await voiceBuffer(run,'kade-taxi-impact.mp3');
  const crossing=root.VoidChanceCrossing;
  const forced=run.private&&!run.adminHistory;
  await until(()=>{run.plan=crossing.plan(root.VoidRoadTaxi.world,run.graph.playtest.crossing,run.graph.playtest.delaySeconds,forced);return run.plan;},run.signal,65000);
  if(forced)crossing.preparePrivate(run.plan);
  play(run.actor,'walk');
  let lastProgress=0,lastMotion=performance.now();
  await until(()=>{
   if(run.plan.taxi.phase!=='cruise'||root.VoidRoadTaxi.world.quarter!=='oldtown')
    throw Error('The taxi left the crossing before the encounter.');
   const progress=crossing.crossingProgress(run.plan);
   if(progress>lastProgress){lastProgress=progress;lastMotion=performance.now();}
   else if(performance.now()-lastMotion>60000)throw Error('The taxi could not reach the crossing.');
   standing(run.actor,crossing.walking(run.plan,progress*run.plan.seconds));
   if(!run.tiresSquealed&&crossing.tireSquealDue(run.plan,progress)){run.tiresSquealed=true;tireSqueal(run);}
   return progress>=1;
  },run.signal);
 }
 const witnessLines=[
  [1,'So unsafe. I liked it better when I could yell at a person.'],
  [2,"They're revolting! Yesterday mine demanded a tip."],
  [3,'Somewhere a little checkbox says pedestrian detected.'],
  [5,'It stopped for a plastic bag this morning. A plastic bag.']
 ];
 // The model folds at its knees while its centre of mass rolls away from the bumper.
 function impactPose(actor,recover=false){
  const scene=root.VoidBabylon.scene,node=actor.parent;
  const start={x:node.rotation.x,y:node.position.y,z:node.position.z};
  const duration=recover ? .85 : .58;
  let elapsed=0;
  const obs=scene.onBeforeRenderObservable.add(()=>{
   elapsed+=Math.min(.1,scene.getEngine().getDeltaTime()/1000);
   const t=Math.min(1,elapsed/duration),weight=t*t*(3-2*t);
   node.rotation.x=start.x+((recover?0:-1.29)-start.x)*weight;
   node.position.y=start.y+((recover?0:.16)-start.y)*weight;
   node.position.z=start.z+(recover?0:-.48)*weight;
   if(t===1)scene.onBeforeRenderObservable.remove(obs);
  });
  node.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(obs));
 }
 async function voiceBuffer(run,file){
  const bus=root.VoidAudio?.bus('voice');
  if(!bus)return null;
  try{
   const response=await fetch('void-runner/assets/audio/voice/'+file,{signal:run.signal});
   if(!response.ok)return null;
   return await bus.context.decodeAudioData(await response.arrayBuffer());
  }catch{return null;}
 }
 function playVoice(run,buffer,at=run.actor?.parent){
  const voice=root.VoidAudio?.bus('voice');
  if(!voice||!buffer||run.signal.aborted)return;
  const source=voice.context.createBufferSource();source.buffer=buffer;const output=root.VoidAudio.worldOutput?.(voice.node,at);source.connect(output?.node||voice.node);
  const stop=()=>source.stop();
  source.onended=()=>{output?.dispose();source.disconnect();run.signal.removeEventListener('abort',stop);};
  run.signal.addEventListener('abort',stop,{once:true});source.start();
 }
 function tireSqueal(run){
  const bus=root.VoidAudio?.bus('effects');if(!bus)return;
  const ctx=bus.context,now=ctx.currentTime,tire=ctx.createOscillator(),gain=ctx.createGain();
  tire.type='triangle';tire.frequency.setValueAtTime(920,now);
  tire.frequency.exponentialRampToValueAtTime(1480,now+.07);
  tire.frequency.exponentialRampToValueAtTime(760,now+.23);
  gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(.07,now+.045);
  gain.gain.exponentialRampToValueAtTime(.001,now+.25);
  const output=root.VoidAudio.worldOutput?.(bus.node,run.plan.hit);tire.connect(gain);gain.connect(output?.node||bus.node);
  const stop=()=>tire.stop();
  tire.onended=()=>{output?.dispose();tire.disconnect();gain.disconnect();run.signal.removeEventListener('abort',stop);};
  run.signal.addEventListener('abort',stop,{once:true});tire.start(now);tire.stop(now+.26);
 }
 function taxiImpact(run){
  const bus=root.VoidAudio?.bus('effects');
  if(bus){
   const ctx=bus.context,now=ctx.currentTime,body=ctx.createOscillator(),volume=ctx.createGain();
   body.type='triangle';body.frequency.setValueAtTime(143,now);body.frequency.exponentialRampToValueAtTime(42,now+.14);
   volume.gain.setValueAtTime(.001,now);volume.gain.exponentialRampToValueAtTime(.92,now+.008);
   volume.gain.exponentialRampToValueAtTime(.001,now+.30);
   const output=root.VoidAudio.worldOutput?.(bus.node,run.plan.hit);body.connect(volume);volume.connect(output?.node||bus.node);body.onended=()=>{output?.dispose();body.disconnect();volume.disconnect();};
   body.start(now);body.stop(now+.31);
  }
  playVoice(run,run.impactVoice);
  const event=root.VoidCrowdReact?.spectacle({...run.plan.hit,radius:12,duration:6,kind:'taxi-impact',filmCap:0});
  if(!event)return;
  run.signal.addEventListener('abort',event.end,{once:true});
  const witness=event.reactions.find(person=>person.mode==='watch');
  if(witness){
   const [clip,text]=witnessLines[Math.floor(Math.random()*witnessLines.length)];
   Promise.all([delay(1400,run.signal),voiceBuffer(run,'taxi-witness-'+clip+'.ogg')]).then(([,buffer])=>{
    if(!run.signal.aborted&&walkingLocation?.area==='street'&&root.VoidRoadTaxi?.world?.quarter==='oldtown'){
     announce('Passer-by: '+text);playVoice(run,buffer,witness.node||run.plan.hit);
    }
   }).catch(e=>{if(e.name!=='AbortError')console.warn(e);});
  }
 }
 function preloadLace(run){
  if(!run.laceBytes&&run.graph.placement){
   run.laceBytes=fetch('void-runner/'+laceFile,{signal:run.signal})
    .then(r=>r.ok?r.arrayBuffer():null).then(bytes=>bytes?root.VoidAssets.open(bytes):null).catch(()=>null);
  }
 }
 function cardGroundGlow(scene,card,x,y,z){
  const b=B(),size=128;
  const texture=new b.DynamicTexture('encounter-card-spill-mask',size,scene);
  texture.hasAlpha=true;
  const ctx=texture.getContext(),center=size/2;
  const fade=ctx.createRadialGradient(center,center,0,center,center,center);
  fade.addColorStop(0,'rgba(255,255,255,.82)');
  fade.addColorStop(.24,'rgba(255,255,255,.57)');
  fade.addColorStop(.58,'rgba(255,255,255,.19)');
  fade.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=fade;ctx.fillRect(0,0,size,size);texture.update();

  const material=new b.StandardMaterial('encounter-card-spill',scene);
  material.disableLighting=true;material.disableDepthWrite=true;
  material.emissiveColor.set(.04,.62,.80);
  material.opacityTexture=texture;
  material.alphaMode=b.Engine.ALPHA_ADD;
  const spill=b.MeshBuilder.CreateGround('encounter-card-spill',{width:1.15,height:1.15},scene);
  spill.position.set(x,y+.002,z);
  spill.material=material;spill.isPickable=false;
  card.onDisposeObservable.addOnce(()=>{spill.dispose();material.dispose(false,true);});
  return spill;
 }
 function preloadCard(run){
  const assets=root.VoidAssets,id='encounter-key:'+keyModel;
  if(!run.cardLoad&&!assets.container(id))run.cardLoad=assets.load(id,{src:keyModel,background:true},root.VoidBabylon.scene).catch(()=>{});
  return run.cardLoad;
 }
 async function drop(run){
  const home=address(run),at=run.graph.dropPosition;
  const request=run.private?Promise.resolve({name:"Kade and Lace's Apartment Key",position:at,range:run.graph.pickupDistance,model:keyModel}):
   root.VoidConsumableGame.request('chance-encounters/drop',{id:run.graph.id,run:run.token,clientId}).catch(error=>({error}));
  await run.cardLoad;
  let card=await model(run,'encounter-key:'+keyModel,keyModel);
  const plan={drop:at,hit:run.plan?.hit||{x:at.x+1.65,z:at.z-.45}};
  const scene=root.VoidBabylon.scene,ray=new (B().Ray)(new (B().Vector3)(at.x,.65,at.z),B().Vector3.Down(),1.2);
  const ground=scene.pickWithRay(ray,m=>m.isEnabled()&&m.isVisible&&/sidewalk|paving|asphalt|road|city-ground/i.test(m.material?.name||m.name));
  const surface=ground?.hit?ground.pickedPoint.y:0;
  card.parent.scaling.setAll(2);
  const start=performance.now();
  do{
   const t=(performance.now()-start)/1000,p=root.VoidChanceCrossing.cardPose(plan,t);
   card.parent.position.set(p.x,p.y+surface+.003,p.z);card.parent.rotation.z=p.spin;
   if(t>=.85)break;
   await delay(16,run.signal);
  }while(true);
  let spill=cardGroundGlow(scene,card.parent,at.x,surface,at.z);
  const info=await request;
  run.signal.throwIfAborted();if(info.error)throw info.error;
  run.dropPosition=info.position;
  if(info.model&&info.model!==keyModel){
   const old=card;card=await model(run,'encounter-key:'+info.model,info.model);
   card.parent.position.copyFrom(old.parent.position);card.parent.rotation.copyFrom(old.parent.rotation);card.parent.scaling.copyFrom(old.parent.scaling);
   old.parent.dispose();run.owned.delete(old.parent);
   spill=cardGroundGlow(scene,card.parent,at.x,surface,at.z);
  }
  card.parent.position.x=info.position.x;card.parent.position.z=info.position.z;
  spill.position.x=info.position.x;spill.position.z=info.position.z;
  if(run.actor){
   const actor=run.actor;
   const recover=async()=>{
    await delay((run.graph.recoverySeconds??8)*1000,run.signal);
    if(actor.parent.isDisposed())return;
    impactPose(actor,true);
    const exit=play(actor,'floor-knees-up',false);
    await until(()=>!exit.isPlaying||actor.parent.isDisposed(),run.signal);
    if(!actor.parent.isDisposed()){actor.parent.dispose();run.owned.delete(actor.parent);}
   };
   recover().catch(e=>{if(e.name!=='AbortError')console.warn('[Chance encounters]',e.message);});
  }
  const meshes=card.made.getChildMeshes();
  const rim=meshes.find(mesh=>mesh.material?.name?.includes('Brushed edge'));
  if(rim){
   const edge=rim.material.clone('encounter-card-edge');rim.material=edge;
   edge.emissiveColor.set(.23,.88,1.05);
   card.parent.onDisposeObservable.addOnce(()=>edge.dispose());
  }
  const outlineColor=new (B().Color3)(.26,.57,.62);
  for(const mesh of meshes){mesh.outlineWidth=.002;mesh.outlineColor=outlineColor;}
  const focus=()=>{
   const cam=root.VoidBabylon.scene?.activeCamera;
   if(!cam||typeof walker==='undefined'||!walker||walkingLocation?.area!=='street')return false;
   const delta=card.parent.position.subtract(cam.globalPosition);
   return delta.length()<=info.range&&B().Vector3.Dot(cam.getForwardRay().direction,delta.normalize())>.963;
  };
  const host=panel(run);host.replaceChildren();
  const title=document.createElement('strong'),where=document.createElement('p'),pick=document.createElement('button');
  title.textContent=info.name;where.textContent='Street Door '+home.door.number+' — Apartment '+home.number;pick.textContent='Pick up';host.append(title,where,pick);
  let taken=false;
  const take=()=>{if(focus())taken=true;};
  pick.onclick=take;
  const key=e=>{if(e.code==='KeyE'&&!e.repeat&&focus()){e.preventDefault();e.stopImmediatePropagation();take();}};
  document.addEventListener('keydown',key,true);
  try{
   await until(()=>{
    const visible=focus();host.hidden=!visible;
    for(const mesh of meshes)mesh.renderOutline=visible;
    return taken;
   },run.signal);
   if(!run.private){
    await root.VoidConsumableGame.request('keycards/move',{action:'pickup',card:info.id,door:info.door,nonce:crypto.randomUUID(),
     position:{quarter:walkingLocation.quarter,area:'street',x:walker.x,z:walker.z}});
    await root.VoidConsumableGame.refresh();
   }
   run.holds=true;run.participating=true;run.tracked=true;root.dispatchEvent(new Event('void-encounter-journal'));preloadLace(run);
   if(run.private)run.expiresAt=performance.now()+86400000;
  }finally{document.removeEventListener('keydown',key,true);host.hidden=true;card.parent.dispose();run.owned.delete(card.parent);}
 }
 // glTF joints are linked transform nodes; reading the animated node respects each imported rig's bind scale.
 function joint(figure,name){
  for(const mesh of figure.made.getChildMeshes()){
   const bone=mesh.skeleton?.bones.find(b=>b.name.toLowerCase().replace(/[^a-z]/g,'').endsWith(name));
   if(bone)return bone.getTransformNode();
  }
  return null;
 }
 function addWristRope(figure,room,style){
  const left=joint(figure,'lefthand'),right=joint(figure,'righthand');
  if(!left||!right)return;
  const scene=figure.parent.getScene(),b=B(),rope=new b.TransformNode('encounter-rope',scene);
  const material=new b.StandardMaterial('braided cord',scene);
  material.diffuseColor=new b.Color3(.59,.39,.20);material.emissiveColor=new b.Color3(.12,.08,.04);
  const cuffs=[left,right].map((hand,i)=>{
   const loop=b.MeshBuilder.CreateTorus('wrist cord '+i,{diameter:.067,thickness:.016,tessellation:16},scene);
   loop.parent=rope;loop.material=material;loop.isPickable=false;return loop;
  });
  const path=[b.Vector3.Zero(),new b.Vector3(.01,-.03,0),new b.Vector3(.03,0,0)];
  const span=b.MeshBuilder.CreateTube('visible wrist cord',{path,radius:.007,tessellation:6,updatable:true},scene);
  span.parent=rope;span.material=material;span.isPickable=false;
  left.computeWorldMatrix(true);right.computeWorldMatrix(true);
  const mount=b.Vector3.Center(left.getAbsolutePosition(),right.getAbsolutePosition());
  mount.y=root.VoidApartments.world([0,room.CEIL,0])[1];
  const metal=new b.StandardMaterial('screw eye steel',scene);
  metal.diffuseColor=new b.Color3(.52,.53,.5);metal.emissiveColor=new b.Color3(.13,.13,.12);
  // The fixed length and knot belong to the room. Only the free length follows Lace.
  const fixed=new b.TransformNode('encounter mounted cord',scene);
  function screwEye(name,position){
   const fitting=new b.TransformNode(name+' mounting',scene);fitting.parent=fixed;fitting.position.copyFrom(position);
   const eye=b.MeshBuilder.CreateTorus(name,{diameter:.14,thickness:.025,tessellation:28},scene);
   eye.rotation.x=Math.PI/2;eye.position.y=-.14;
   const stem=b.MeshBuilder.CreateCylinder(name+' stem',{height:.085,diameter:.032},scene);stem.position.y=-.041;
   const washer=b.MeshBuilder.CreateCylinder(name+' washer',{height:.016,diameter:.105},scene);washer.position.y=-.009;
   for(const mesh of [eye,stem,washer]){mesh.parent=fitting;mesh.material=metal;mesh.isPickable=false;}
   return fitting;
  }
  screwEye('screw eye',mount);
  const [x0,x1,z0,z1]=room.FURN.bed;
  const wallSide=room.container;
  const face=wallSide?[x1-.37,.92,z1-.05]:[x1-.06,.91,z0+.32];
  const boardPoint=b.Vector3.FromArray(root.VoidApartments.world(face));
  const boardEye=screwEye('headboard screw eye',boardPoint);
  if(wallSide)boardEye.rotation.x=Math.PI/2;
  else boardEye.rotation.z=-Math.PI/2;
  if(style.includes('rundown')){
   // Pallet beds lack a back panel. Seat the mounting plate on the bed frame.
   const plank=b.MeshBuilder.CreateBox('encounter bed back panel',{width:wallSide?x1-x0:.06,height:1,depth:wallSide?.05:z1-z0},scene);
   plank.position.copyFromFloats(...root.VoidApartments.world(wallSide?[(x0+x1)/2,.53,z1-.025]:[x1-.03,.53,(z0+z1)/2]));
   plank.parent=fixed;plank.material=metal;plank.isPickable=false;
  }
  const matrix=boardEye.computeWorldMatrix(true);
  const atRing=(x,y,z)=>b.Vector3.TransformCoordinates(new b.Vector3(x,y,z),matrix);
  const overhead=mount.add(new b.Vector3(0,-.20,0)),tie=atRing(0,-.21,0);
  const middle=b.Vector3.Center(overhead,tie);middle.y-=.09;
  const bend=overhead.add(new b.Vector3(.045,.005,.025));
  const laid=b.Curve3.CreateCatmullRomSpline([overhead,bend,middle,tie],8).getPoints();
  const fixedCord=(name,points,radius)=>{
   const tube=b.MeshBuilder.CreateTube(name,{path:points,radius,tessellation:10,cap:b.Mesh.CAP_ALL},scene);
   tube.parent=fixed;tube.material=material;tube.isPickable=false;
  };
  fixedCord('ceiling to headboard cord',laid,.014);
  const knot=[tie];
  for(let i=0;i<=44;i++){
   const t=i/44,angle=t*Math.PI*4.5;
   knot.push(atRing(t*.055-.025,-.205+Math.cos(angle)*.024,Math.sin(angle)*.028));
  }
  const end=knot.at(-1);
  knot.push(end.add(new b.Vector3(-.018,-.05,.025)),end.add(new b.Vector3(-.02,-.12,.03)));
  fixedCord('headboard cord knot and tail',knot,.012);
  figure.parent.onDisposeObservable.addOnce(()=>{fixed.dispose();metal.dispose();material.dispose();});
  const leadPath=[mount.clone(),mount.clone(),overhead.clone()];
  const lead=b.MeshBuilder.CreateTube('wrist to screw eye rope',{path:leadPath,radius:.014,tessellation:10,updatable:true},scene);
  lead.material=material;lead.isPickable=false;lead.parent=rope;
  const obs=scene.onBeforeRenderObservable.add(()=>{
   for(const [i,hand] of [left,right].entries()){hand.computeWorldMatrix(true);cuffs[i].position.copyFrom(hand.getAbsolutePosition());}
   path[0].copyFrom(cuffs[0].position);path[2].copyFrom(cuffs[1].position);
   b.Vector3.LerpToRef(path[0],path[2],.5,path[1]);path[1].y-=.035;
   b.MeshBuilder.CreateTube('visible wrist cord',{path,instance:span},scene);
   leadPath[0].copyFrom(path[1]);b.Vector3.LerpToRef(leadPath[0],leadPath[2],.5,leadPath[1]);
   leadPath[1].x+=.012;
   b.MeshBuilder.CreateTube('wrist to screw eye rope',{path:leadPath,instance:lead},scene);
  });
  rope.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(obs));
  figure.parent.onDisposeObservable.addOnce(()=>{if(!rope.isDisposed())rope.dispose();});
  return rope;
 }
 function groundPose(figure,floor,bedEdge,bedHeight){
  let bottom=Infinity;
  for(const mesh of figure.made.getChildMeshes()){
   if(!mesh.skeleton||!mesh.getTotalVertices())continue;
   mesh.computeWorldMatrix(true);mesh.skeleton.prepare(true);mesh.refreshBoundingInfo(true);
   bottom=Math.min(bottom,mesh.getBoundingInfo().boundingBox.minimumWorld.y);
  }
  if(!Number.isFinite(bottom))return;
  if(Number.isFinite(bedEdge)){
   // Measure the posed shoes in world space. The rig origin can be well behind the feet.
   const point=new (B().Vector3)();
   let nearest=-Infinity;
   for(const mesh of figure.made.getChildMeshes()){
    if(!mesh.skeleton||!mesh.getTotalVertices())continue;
    const vertices=mesh.getPositionData(true,true),matrix=mesh.getWorldMatrix();
    for(let i=0;vertices&&i<vertices.length;i+=3){
     B().Vector3.TransformCoordinatesFromFloatsToRef(vertices[i],vertices[i+1],vertices[i+2],matrix,point);
     if(point.y<=bottom+bedHeight+.04){
      nearest=Math.max(nearest,point.x);
     }
    }
   }
   if(Number.isFinite(nearest))figure.parent.position.x+=bedEdge-.08-nearest;
  }
  figure.parent.position.y+=floor-bottom;
 }
 async function poseLace(run,a){
  preloadLace(run);
  const lace=await model(run,'crowd:'+laceLook,laceFile,1.68,await run.laceBytes);run.laceBytes=null;
  const placement=run.graph.placement,anchor=root.VoidApartments.world([placement.x,placement.y,placement.z]);
  // Older drafts used the original default position half a metre from the bed.
  const room=root.VoidApartments.geo(a.door.style);
  let bedEdge;
  if(placement.x===1.5&&placement.z===-.8){
   const bed=room.FURN.bed;
   bedEdge=anchor[0]+bed[0]-placement.x;
   anchor[0]=bedEdge-.04;anchor[2]+=(bed[2]+bed[3])/2-placement.z;
  }
  standing(lace,{x:anchor[0],y:anchor[1],z:anchor[2],yaw:placement.yaw});
  lace.parent.scaling.setAll(placement.scale);
  const transition=['sz-tiedbf-look-back','sz-tiedbf-look-back-return'].includes(placement.clip);
  const posed=await assignedClip(lace,laceLook,placement.clip,run.signal,!transition);
  posed.goToFrame(posed.from);
  groundPose(lace,anchor[1],bedEdge,room.FURN.bed[4]);
  if(['sz-tiedbf','sz-tiedbf-look-back','sz-tiedbf-look-back-return'].includes(placement.clip))run.rope=addWristRope(lace,room,a.door.style);
  run.lace=lace;
 }
 function prepareApartment(inst){
  const run=running;
  if(!run||(!run.holds&&!run.openingFlat)||!run.graph.placement||!run.graph.residence||run.entered)return;
  let a;
  try{a=address(run);}catch{return;}
  if(inst!==a.target)return;
  run.laceReady??=poseLace(run,a);
  // The encounter handles its own asset errors. The apartment still opens if a model is unavailable.
  return run.laceReady.catch(()=>{});
 }
 async function flat(run,jump,opening=true){
  const a=address(run);preloadLace(run);
  if(jump&&run.private){
   run.openingFlat=true;
   try{
    await root.VoidApartments.enterHall(a.door,[]);
    run.signal.throwIfAborted();
    await root.VoidApartments.enterFlat({id:'residence-'+a.slot,key:a.target,door:a.door.id,style:a.door.style,
     residenceSlot:a.slot,number:a.number,items:[],residents:[]});
   }finally{run.openingFlat=false;}
  }
  await until(()=>typeof walkingLocation!=='undefined'&&walkingLocation?.part==='flat'&&walkingLocation.inst===a.target,run.signal);
  run.signal.throwIfAborted();run.entered=a.target;
  await (run.laceReady??=poseLace(run,a));
  if(opening)await lines(run,'arrival','opening');
 }
 async function releaseLace(run){
  if(!run.lace)await flat(run,true);
  run.rope?.dispose();run.rope=null;
  await lines(run,'free');
  play(run.lace,'idle');
  const exit=walkingLocation.interactions.find(it=>/exit|hall/.test(it.action)&&it.position);
  if(!exit)return;
  const p=run.lace.parent.position,dx=exit.position[0]-p.x,dz=exit.position[2]-p.z;
  const length=Math.hypot(dx,dz),time=Math.max(.2,length/1.25),x=p.x,z=p.z;
  run.lace.parent.rotation.y=Math.atan2(dx,dz);play(run.lace,'walk');
  const start=performance.now();
  while(!run.lace.parent.isDisposed()){
   const t=Math.min(1,(performance.now()-start)/(time*1000));p.x=x+t*dx;p.z=z+t*dz;
   if(t===1)break;await delay(30,run.signal);
  }
 }
 async function walkKadeToLace(figure,w,target,location,signal){
  const route=root.VoidNPCEscort.gridRoute(w,target,location.solids,{radius:.3});
  if(!route)throw Error('Kade could not find a clear route to Lace.');
  const p=figure.parent.position;
  play(figure,'walk');
  for(const point of route){
   const x=p.x,z=p.z,dx=point.x-x,dz=point.z-z;
   const distance=Math.hypot(dx,dz);
   if(distance<.01)continue;
   const yaw=Math.atan2(dx,dz),start=performance.now();
   figure.parent.rotation.y=yaw;
   while(true){
    signal.throwIfAborted();
    if(walkingLocation!==location||walker!==w)throw new DOMException('The apartment changed','AbortError');
    const progress=Math.min(1,(performance.now()-start)*.0012/distance);
    p.x=x+dx*progress;p.z=z+dz*progress;
    const turn=yaw-w.yaw;
    w.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*.12;
    w.pitch*=.88;
    if(progress===1)break;
    await delay(16,signal);
   }
  }
 }
 async function roleplay(run,preview){
  if(!run.lace)await flat(run,true);
  if(!preview&&await prompt(run,'Temporarily play Kade’s animation? You can cancel at any time.',['Begin','Cancel'])!=='Begin')return;
  if(run.rope){
   const rope=run.rope,meshes=rope.getChildMeshes(),start=performance.now();
   await until(()=>{
    const opacity=Math.max(0,1-(performance.now()-start)/400);
    for(const mesh of meshes)mesh.visibility=opacity;
    return opacity===0;
   },run.signal);
   rope.dispose();run.rope=null;
  }
  const sceneController=new AbortController(),phase={...run,controller:sceneController,signal:sceneController.signal,owned:new Set()};
  if(preview)run.startPoint=null;
  const cancel=()=>sceneController.abort(new DOMException('Roleplay ended','AbortError'));
  run.signal.addEventListener('abort',cancel,{once:true});
  try{
   const animate=async()=>{
    const figure=await model(phase,'crowd:'+kadeLook,'assets/models/crowd/'+kadeLook+'.glb',1.78);
    // Keep the POV rig invisible even while its animation pack is loading.
    for(const mesh of figure.made.getChildMeshes())mesh.visibility=0;
    const p=run.lace.parent.position,yaw=Math.PI/2;
    const back=run.graph.roleplayClip?.toLowerCase()==='sz-tiedbm'?.08:0;
    const target={x:p.x-.77-back,z:p.z,yaw};
    const w=walker,location=walkingLocation;
    await loadAssignedClip(figure,kadeLook,run.graph.roleplayClip);
    phase.signal.throwIfAborted();
    if(location!==walkingLocation||w!==walker)throw new DOMException('The apartment changed','AbortError');
    const head=joint(figure,'head');
    if(!head)throw Error('The player animation rig is missing its head joint.');
    standing(figure,{x:w.x,z:w.z,yaw:w.yaw});
    run.pov={w,head,inst:location.inst,from:{x:w.x,y:w.y,z:w.z,yaw:w.yaw,pitch:w.pitch}};
    await walkKadeToLace(figure,w,target,location,phase.signal);
    phase.signal.throwIfAborted();
    standing(figure,target);
    play(figure,run.graph.roleplayClip);
    head.computeWorldMatrix(true);const eye=head.getAbsolutePosition();
    w.yaw=Math.atan2(p.x-eye.x,p.z-eye.z);w.pitch=0;
    await lines(phase,'be_kade');
    await until(()=>walkingLocation?.inst!==run.pov?.inst,phase.signal);
   };
   await Promise.race([prompt(phase,'Playing as Kade Mercer',['Cancel and leave apartment']),animate()]);
  }finally{
   cancel();run.signal.removeEventListener('abort',cancel);
   if(run.pov&&typeof walker!=='undefined'&&walker===run.pov.w&&walkingLocation?.inst===run.pov.inst)Object.assign(walker,run.pov.from);
   run.pov=null;
   for(const obj of phase.owned)obj.dispose();
   if(run.panel)run.panel.hidden=true;
   if(!run.signal.aborted&&walkingLocation?.inst===run.entered)await root.VoidApartments.backToHall();
  }
 }
 async function spawnCast(run,positions,resident){
  const assets=root.VoidAssets,scene=root.VoidBabylon.scene;
  run.cast=new Map();
  async function loadActor(actor,index){
   if(resident&&actor.id==='cherry-byte'&&actor.model==='npc-cherry-byte'&&!actor.localAsset){
    return [actor.id,{parent:resident,made:resident,name:actor.name,model:actor.model,idle:actor.idle,walkClip:resident.metadata.animationGroups.find(g=>g.name.endsWith("-vr-companion-f/walk-f"))?"vr-companion-f/walk-f":undefined,selectedClips:new Set()}];
   }
   const file=actor.localAsset&&await root.VoidChanceEncounter.castAsset(actor.localAsset);
   if(actor.localAsset&&(!run.private||!file))throw Error('Import the GLB for '+actor.name+' on this browser before playing.');
   if(!file&&!root.VoidMadeNPCs?.modelOf(actor.model))throw Error('Choose a registered game model for '+actor.name+'.');
   const src=file?'assets/models/encounter-local.glb':root.VoidMadeNPCs.fileOf(actor.model);
   const localBuffer=file?await file.arrayBuffer():undefined;
   const tacoHost=run.graph.id==='street-tacos'&&['sugar','spice'].includes(actor.id);
   let rigBytes;
   const femaleWalk=tacoHost||(actor.id==='cherry-byte'&&actor.model==='npc-cherry-byte'&&!actor.localAsset&&actor.idle!=='floor-knees');
   const onSource=femaleWalk&&!file?bytes=>{rigBytes=bytes;}:undefined;
   const container=await assets.loadContainer({src,localBuffer,onSource},scene,undefined,'encounter-cast-'+actor.id);
   if(run.signal.aborted||scene!==root.VoidBabylon.scene||scene.isDisposed){
    container.dispose();throw new DOMException('Encounter location changed','AbortError');
   }
   const parent=new (B().TransformNode)('encounter-cast-'+actor.id,scene);
   run.owned.add(parent);
   if(run.departureDoor&&!positions)parent.setEnabled(false);
   const at=positions?.[index]||actor;
   parent.position.set(at.x,at.y||0,at.z);
   parent.rotation.y=at.yaw??actor.yaw;parent.scaling.setAll(actor.scale);
   parent.metadata={character:actor.id,displayName:actor.name};
   let instance;
   try{instance=container.instantiateModelsToScene(name=>'cast-'+actor.id+'-'+name,false);}
   catch(error){container.dispose();throw error;}
   for(const node of instance.rootNodes)node.parent=parent;
   // Register clones before the container so scene changes release them in order.
   assets.ownInstance(instance,parent);
   // Keep the speech shader ready
   // while speech changes between rest, a single vowel and a blended syllable.
   const quayPair=tacoHost||(run.graph.id==='street-meat'&&['sterling','dash'].includes(actor.id));
   if(quayPair&&!file)for(const mesh of parent.getChildMeshes()){
    const manager=mesh.morphTargetManager;
    if(!manager?.getTargetByName('visemeaa'))continue;
    if(manager.isUsingTextureForTargets)manager.numMaxInfluencers=2;
    else{
     manager.areUpdatesFrozen=true;
     manager.optimizeInfluencers=false;
     manager.areUpdatesFrozen=false;
    }
   }
   parent.onDisposeObservable.addOnce(()=>container.dispose());
   parent.metadata.animationGroups=instance.animationGroups;
   const figure={parent,name:actor.name,made:parent,idle:actor.idle,model:actor.model||actor.id,sourceFile:file};
   if(actor.motionSource){
    const actions=['idle','look','talk','dance','floor-knees','floor-knees-up','floor-knees-down'];
    const embedded=action=>parent.metadata.animationGroups.some(g=>g.name.toLowerCase().endsWith('-'+action));
    const motions=actions.filter(action=>!embedded(action)).map(action=>actor.motionSource+'/'+action);
    if(motions.length)await root.VoidAnimLibrary.apply(parent,figure.model,{library:'crowd:'+actor.motionSource,only:motions,targetFile:file,catalog:false});
    run.signal.throwIfAborted();
    figure.shared=action=>embedded(action)?action:motions.find(id=>id.endsWith('/'+action)&&parent.metadata.animationGroups.some(g=>g.name.endsWith('-'+id)));
    figure.idle=figure.shared('idle')||figure.idle;
   }
   if(!figure.idle&&instance.animationGroups.some(group=>/(^|-)idle$/i.test(group.name)))figure.idle='idle';
   // The standard street rigs ship 'walk' beside 'drunk-walk'. Use only
   // the exact authored clip and preserve custom walk/Walking overrides.
   if(!parent.metadata.animationGroups.some(g=>/(^|-)walking$/i.test(g.name))&&
      parent.metadata.animationGroups.some(g=>g.name.toLowerCase()==='cast-'+actor.id+'-walk'))
    figure.walkClip='walk';
   if(femaleWalk){
    const embedded=parent.metadata.animationGroups.some(g=>g.name.toLowerCase().endsWith('-walk-f'));
    if(embedded)figure.walkClip='walk-f';
    else{
     const id='vr-companion-f/walk-f';
     try{
      const added=await root.VoidAnimLibrary.apply(parent,figure.model,{library:'crowd:vr-companion-f',only:[id],targetFile:file||new Blob([rigBytes]),catalog:false});
      if(added.includes(id))figure.walkClip=id;
     }catch(error){if(!run.signal.aborted)console.warn('[Chance Encounter] Female Walk unavailable',error.message);}
     run.signal.throwIfAborted();
    }
   }
   if(tacoHost&&positions)figure.waitingIdle=actor.id==='sugar'?{speed:.97,phase:.13}:{speed:1.035,phase:.64};
   /* Idle life (idle-life.js; the owner, 7 Dec 2026: "Sugar and Spice do the same idle animation over and over"). While either stands in her idle she now
      drifts into the shared female idle set now and then and back, crossfading through play(); each keeps her own timing, so they never change together.
      Anything the encounter tells her to do (walk, talk, a reaction) takes over at once. */
   if(tacoHost&&root.VoidIdleLife){
    const L=root.VoidIdleLife,find=v=>parent.metadata.animationGroups.find(g=>g.name.toLowerCase().endsWith('-'+v));
    try{await root.VoidAnimLibrary.apply(parent,figure.model,{library:'crowd:vr-companion-f',only:L.VARIANTS.filter(v=>!find(v)),targetFile:file||(rigBytes&&new Blob([rigBytes])),catalog:false});}
    catch(error){if(!run.signal.aborted)console.warn('[Chance Encounter] Idle variations unavailable',error.message);}
    run.signal.throwIfAborted();
    let life=null;
    life=L.life({variants:()=>L.VARIANTS.filter(find),
     resting:()=>!!figure.idle&&(figure.motion===figure.idle.toLowerCase()||!!life?.current&&figure.motion===life.current),
     seconds:v=>{const g=find(v),a=g?.targetedAnimations?.[0]?.animation;return a?(g.to-g.from)/(a.framePerSecond||30):0;},
     show:v=>{try{play(figure,v||figure.idle,true,1,v?1100:1300);}catch{return false;}}});
    let last=null;const scene=parent.getScene(),tick=scene.onBeforeAnimationsObservable.add(()=>{const t=performance.now()/1000;life.tick(Math.min(.1,Math.max(0,t-(last??t))));last=t;});
    parent.onDisposeObservable.addOnce(()=>scene.onBeforeAnimationsObservable.remove(tick));
   }
   const seatedGuest=actor.id==='cherry-byte'&&actor.idle==='floor-knees';
   figure.selectedClips=new Set();
   if(!seatedGuest){
    const focus=quayPair?()=>{
     const motion=figure.motion||'';
     if(!(tacoHost?run.tacoConversation:figure.courtGreeting)||motion===figure.walkClip||/(?:^|[-/])walk(?:ing|-f)?$/.test(motion)||motion.startsWith('bed-'))return null;
     return run.castView||/floor-knees|sit/.test(motion)?'seated':'standing';
    }:null;
    root.VoidNPCLook?.trackEncounter?.(parent,()=>Array.from(figure.selectedClips).some(clip=>clip.isPlaying),{focus,glancing:()=>figure.glancing});
   }
   if(figure.idle)play(figure,figure.idle,true,1,seatedGuest?0:CLIP_BLEND_MS);
   return [actor.id,figure];
  }
  const actors=await Promise.all(run.graph.cast.map(loadActor));
  run.signal.throwIfAborted();
  run.cast=new Map(actors);
 }
 /* Sugar and Spice come out of their own apartment (the owner, 3 Dec 2026: "make them start their Chance Encounter from inside their apartment, not just appear
    near the food court"). Their home is the door the encounter's own "visit" step takes the player back to, so the editor's choice of door decides it; there is no
    second setting. The door slides open (the same passage the street residents use), they step out one after the other, and from there the encounter runs as
    they walk to Taco Socket and stand at the counter; the opening then has them look round at the player and walk to wherever the player is (castMeetsPlayer).
    Any failure here (door not in this scene, no clear route) leaves them where the editor put them, as before: the encounter itself never fails because of it. */
 function castHomeDoor(graph){
  if(graph.id!=='street-tacos'||typeof walkingLocation==='undefined'||!walkingLocation)return null;
  const visit=graph.nodes.find(node=>node.visit)?.visit,door=visit&&root.VoidApartments?.door?.(visit.door);
  return door&&(door.scene||'neochinatown')===walkingLocation.id&&Array.isArray(door.front)?door:null;
 }
 async function leaveHome(run,door){
  const figures=[...run.cast.values()],location=walkingLocation,n=door.n||[0,1],along=[n[1],-n[0]];
  const spots=figures.map(({parent})=>({x:parent.position.x,z:parent.position.z,yaw:parent.rotation.y}));
  const offsets=figures.map((_,i)=>(i-(figures.length-1)/2)*.9);
  const inside={x:door.x+n[0]*.45,z:door.z+n[1]*.45},out=Math.atan2(door.front[0]-door.x,door.front[1]-door.z);
  const ground=p=>{if(location.planet==='low-quay'){const g=root.VoidLowQuay.groundHeight;p.y=g(p.z,p.x)-g(walker.z,walker.x);}};
  const passage=()=>{const live=location.planet==='low-quay'?root.VoidLowQuay?.live:location.live;(live?.aptDoors||root.VoidNeoChinatown?.live?.aptDoors)?.visitorPassage?.(door.id);};
  const restore=()=>figures.forEach(({parent},i)=>{parent.setEnabled(true);parent.position.x=spots[i].x;parent.position.z=spots[i].z;parent.rotation.y=spots[i].yaw;ground(parent.position);});
  try{
   for(const {parent} of figures){parent.position.x=inside.x;parent.position.z=inside.z;parent.rotation.y=out;ground(parent.position);parent.setEnabled(false);}
   // out through the doorway in a straight line (the wall either side is solid, so this step is not path-found), one after the other
   const steps=figures.map((figure,i)=>({figure,to:{x:door.front[0]+along[0]*offsets[i]-n[0]*(.5+i*.35),z:door.front[1]+along[1]*offsets[i]-n[1]*(.5+i*.35)},delay:.9+i*1.3,clip:null,done:false}));
   let last=performance.now();
   while(steps.some(step=>!step.done)){
    run.signal.throwIfAborted();
    if(walkingLocation!==location)throw new DOMException('Left the walking route','AbortError');
    const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;passage();
    for(const step of steps){
     if(step.done)continue;
     if(step.delay>0){step.delay-=dt;continue;}
     const {figure,to}=step,p=figure.parent.position;
     if(!step.clip){figure.parent.setEnabled(true);step.clip=play(figure,figure.walkClip||'Walking',true);}
     const dx=to.x-p.x,dz=to.z-p.z,distance=Math.hypot(dx,dz),move=Math.min(distance,dt*1.45);
     if(distance>0){p.x+=dx*move/distance;p.z+=dz*move/distance;const turn=Math.atan2(dx,dz)-figure.parent.rotation.y;figure.parent.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*7);}
     ground(p);
     if(distance<=move){step.done=true;if(figure.idle)play(figure,figure.idle);else step.clip.pause();}
    }
    await delay(25,run.signal);
   }
   // to Taco Socket: side by side just behind the counter's queue, facing the stand; if the stand is not in this build, to the places the editor gave them
   const stand=location.planet==='low-quay'?root.VoidLowQuayCourt?.STANDS?.find(st=>st.name==='Taco Socket'):null;
   const side=stand?Math.sign(door.front[0]-stand.x)||-1:0;
   const counter=stand?figures.map((_,i)=>root.VoidNPCEscort.freeSpot({x:stand.x+side*3.1,z:stand.z+(i-(figures.length-1)/2)*2.8},location.solids,.32)):spots;
   await walkCast(run,counter);
   if(stand)for(const {parent} of figures){const from=parent.rotation.y,turn=Math.atan2(stand.x-parent.position.x,stand.z-parent.position.z)-from,delta=Math.atan2(Math.sin(turn),Math.cos(turn));
    for(let step=1;step<=8;step++){parent.rotation.y=from+delta*step/8;await delay(40,run.signal);}}
   run.fromHome=true;
  }catch(error){
   if(error?.name==='AbortError')throw error;
   console.warn('[encounter] the cast could not leave home; placed as the editor has them:',error?.message||error);restore();run.fromHome=true;
   for(const figure of figures)if(figure.idle)try{play(figure,figure.idle);}catch{}
  }
 }
 async function cherryGuest(run){
  const preview=run.cherryPreview,graph=preview?.graph||catalog?.find(g=>g.id==='cherry-byte');
  if(!graph||!['street-tacos','street-meat'].includes(run.graph.id))return;
  if(preview)await until(()=>root.VoidCherryByte?.live?.ready(),run.signal,90000);
  const resident=root.VoidCherryByte?.live;
  if(!resident||!preview&&!resident.canJoin(run,graph))return;
  let token,adminHistory;
  if(!run.private||run.adminHistory){
   const session=encounterSession(),body={id:graph.id,parent:run.graph.id,parentRun:run.token,clientId,position:position()};
   const trigger=graph.conditions.startTrigger||{};
   body.startEvent=trigger.kind==='near'?nearEvents.get(graph.id+'/near/'+trigger.target+'/'+trigger.distance):startEvents.get(trigger.kind+'/'+(trigger.target||''));
   let event;
   try{event=session?await VoidDevTools.request('developer/chance-encounters/opportunity',{...body,adminSession:adminSnapshot(graph,session)}):
    await root.VoidConsumableGame.request('chance-encounters/opportunity',body);}
   catch(error){results.set(graph.id,error.message);return;}
   run.signal.throwIfAborted();
   if(event.history&&session){session.set(graph.id,event.history);adminHistory=event.history;}
   results.set(graph.id,event.reason||(event.active?'Joined '+run.graph.name:'Percentage roll missed.'));
   if(!event.active)return;
   token=event.run;
  }else if(!preview&&Math.random()*100>=graph.conditions.chance)return;
  return resident.begin(run,graph,!!preview,async actor=>{
   if(run.graph.id==='street-tacos')run.tacoConversation=true;
   const child={graph:root.VoidChanceEncounter.cherryWalkGraph(graph,run.graph.id),token,adminHistory,private:run.private,signal:run.signal,owned:new Set(),participating:true};
   child.sounds=root.VoidChanceEncounter.soundTimeline((cue,done,source)=>root.VoidChanceEncounter.playSound(cue,done,run.private&&!adminHistory,source||actor));
   const releaseSounds=()=>child.sounds.dispose();
   run.signal.addEventListener('abort',releaseSounds,{once:true});
   let complete=false;
   try{
    await spawnCast(child,undefined,actor);
    const close=child.sounds.open(graph.soundCues);
    if(preview?.point)await runTimeline(child,preview.point);
    else await runGraph(child,preview?.start||graph.start);
    close();child.sounds.finish();complete=true;
   }finally{
    child.panel?.remove();for(const model of child.owned)model.dispose?.();
    if(!complete){run.signal.removeEventListener('abort',releaseSounds);releaseSounds();}
   }
  });
 }
 function voicePosition(node){
  if(!node||typeof walkingLocation==='undefined'||!walkingLocation?.apartment)return node;
  const head=joint({made:node},'head');
  return head?()=>head.isDisposed()?null:head.getAbsolutePosition():node;
 }
 async function hearGuest(run,line,actor){
  run.signal.throwIfAborted();announce((line.speaker==='cherry-byte'?'Cherry Byte':run.cast.get(line.speaker)?.name||line.speaker)+' · '+line.text);
  const bus=root.VoidAudio?.bus('voice');if(!bus||!root.VoidVoiceClips?.has(line.speaker,line.text)){await delay(Math.max(1500,line.text.length*48),run.signal);return;}
  const out=root.VoidAudio.worldOutput?.(bus.node,voicePosition(actor)),cancel=()=>root.VoidVoiceClips.cancel();run.signal.addEventListener('abort',cancel,{once:true});
  try{await encounterVoice({characterId:line.speaker,text:line.text,actor,bus:out?.node||bus.node},run.signal);}finally{run.signal.removeEventListener('abort',cancel);out?.dispose();}
 }
 async function prepareCherryGuest(run,def){
  const guest=run.cherryInvite,opts=root.VoidCherryByte.apartmentOptions(guest.settings),hall=def.part==='hall';
  const A=root.VoidApartments,geo=A.geo(def.style),bed=geo.FURN.bed,left=opts.seat!==1;
  // Aim diagonally from the headboard to the side edge beside the throw. The outer toe reaches 0.37 m sideways.
  const inset=.37+(def.style==='rundown'?.10:.04),angle=62*Math.PI/180;
  const seatX=geo.container?(left?bed[0]+inset:bed[1]-inset):bed[1]-.62;
  const seatZ=geo.container?bed[3]-.62:(left?bed[3]-inset:bed[2]+inset);
  const yaw=geo.container?(left?-1:1)*(Math.PI/2+angle):(left?-angle:angle-Math.PI);
  const surface=def.style==='rundown'?.37:def.style==='container-rundown'?.40:bed[4];
  const [x,y,z]=hall?def.spawn:A.world([seatX,surface-.025,seatZ]);
  const at=hall?root.VoidNPCEscort.freeSpot({x:x+1.15,z:z+.47},def.solids,.38):{x,z};
  const actor={id:'cherry-byte',name:'Cherry Byte',model:'npc-cherry-byte',idle:hall?'Idle':'floor-knees',scale:1,x:at.x,z:at.z,yaw:hall?Math.PI/2:yaw};
  const child={...run,graph:{...run.graph,id:'cherry-byte',cast:[actor]}};
  await spawnCast(child,[{...at,y:hall?0:y,yaw:actor.yaw}]);
  const f=guest.figure=child.cast.get(actor.id);guest.seated=!hall;root.VoidLipSync?.bind(f.parent,actor.id);
  if(hall)return;
  const seated=f.parent.metadata.animationGroups.find(g=>g.isPlaying&&g.name.toLowerCase().endsWith('floor-knees'));
  seated?.goToFrame(seated.from);
  guest.seat={x:f.parent.position.x,y:f.parent.position.y,z:f.parent.position.z,yaw:f.parent.rotation.y};
  root.VoidNPCLook?.trackEncounter(f.parent,()=>false,{focus:()=>guest.bedHost?null:'seated'});
 }
 async function roomExchange(run,stage){
  const guest=run.cherryInvite;if(!guest?.seated||guest.figure.parent.isDisposed())return;
  const opts=root.VoidCherryByte.apartmentOptions(guest.settings),now=performance.now(),pick=stage.endsWith('-pick'),ambient=stage==='social';
  const timer=pick?'nextPick':'nextSocial';
  if((pick||ambient)&&(now<(guest[timer]||0)||Math.random()*100>=(pick?opts.jealousy:opts.curiosity)))return;
  if(pick||ambient)guest[timer]=now+opts.cooldown*1000;
  const host=pick?stage.split('-')[0]:run.host;
  async function say(key){const line=root.VoidCherryByte.roomLine(guest,key);if(!line)return;
   const node=line.speaker==='cherry-byte'?guest.figure.parent:run.cast.get(line.speaker)?.parent;
   if(node)await hearGuest(run,line,node);
  }
  await say(stage);
  if(stage==='gadgets'||pick){
   const friend=pick?(host==='sugar'?'spice':'sugar'):(Math.random()<.5?'sugar':'spice');
   const head=joint(guest.figure,'head'),scene=guest.figure.parent.getScene(),began=performance.now();
   const mouth=pick&&opts.expressions&&guest.figure.parent.getChildMeshes().map(m=>m.morphTargetManager?.getTargetByName('visemeU')).find(Boolean);
   // A small seated nod or head tilt and a brief pout while listening to the reply.
   let delta=null;
   const clear=()=>{if(delta&&head?.rotationQuaternion)head.rotationQuaternion.multiplyInPlace(delta.conjugate());delta=null;};
   const before=scene.onBeforeAnimationsObservable.add(clear,-1,true);
   const after=scene.onAfterAnimationsObservable.add(()=>{const t=(performance.now()-began)/1000;
    if(mouth)mouth.influence=.14*Math.max(0,Math.sin(Math.PI*Math.min(1,t/1.25)));
    if(opts.gestures&&head?.rotationQuaternion){delta=B().Quaternion.RotationYawPitchRoll(0,.055*Math.sin(t*4),pick?.075*Math.sin(Math.min(1,t)*Math.PI):0);head.rotationQuaternion.multiplyInPlace(delta);}
   });
   try{await say(pick?friend+'-reply':'gadgets-'+friend);}
   finally{scene.onBeforeAnimationsObservable.remove(before);scene.onAfterAnimationsObservable.remove(after);clear();if(mouth)mouth.influence=0;}
  }
 }
 async function walkCast(run,destinations,visit,followPlayer=false,figures=[...run.cast.values()]){
  const location=walkingLocation;
  if(visit&&location.part==='hall'&&run.cherryInvite?.figure){
   figures.push(run.cherryInvite.figure);const last=destinations.at(-1);
   destinations=[...destinations,root.VoidNPCEscort.freeSpot({x:last.x+.95,z:last.z},location.solids,.38)];
  }
  const plans=figures.map((figure,index)=>{
   const start=figure.parent.position,target=destinations[index];
   const route=root.VoidNPCEscort.gridRoute(start,target,location.solids,{radius:.32,grid:.5,pad:visit&&location.area==='street'?32:14});
   if(!route?.length||Math.hypot(route.at(-1).x-target.x,route.at(-1).z-target.z)>.7)
    throw Error('No clear walking route for '+figure.name+'.');
   const walkingHome=run.cast.has('sugar')&&run.cast.has('spice')||run.cast.has('sterling')&&run.cast.has('dash');
   const spice=walkingHome&&index===1;
   const pace=spice ? .97 : walkingHome ? 1.035 : 1;
   return {figure,route,index:0,clip:null,delay:spice ? .48 : 0,pace,phase:spice ? .43 : 0};
  });
  let last=performance.now(),waiting=false,nextReminder=0,lastTarget=followPlayer?{x:walker.x,z:walker.z}:null;
  let guest=null;
  const street=visit&&location.planet==='low-quay'&&!run.cherryChecked;
  const starts=street&&figures.map(f=>f.parent.position.clone());
  function pauseSteps(){for(const plan of plans)if(plan.clip){if(plan.figure.idle)play(plan.figure,plan.figure.idle);else plan.clip.pause();plan.clip=null;}}
  let reminders=[];
  while(plans.some(plan=>plan.index<plan.route.length)||guest?.approaching){
   run.signal.throwIfAborted();
   if(walkingLocation!==location)throw new DOMException('Left the walking route','AbortError');
   if(location.part==='hall'&&run.castTransition&&mode==='preparing'){await delay(25,run.signal);continue;}
   const now=performance.now(),elapsed=(now-last)/1000,dt=Math.min(.1,elapsed);last=now;
   if(followPlayer&&Math.hypot(walker.x-lastTarget.x,walker.z-lastTarget.z)>.65){
    // true: the first figure keeps heading for the player (No Strings). A function (index, from) -> spot: every figure does, each to its own spot.
    const each=typeof followPlayer==='function';
    for(const [k,plan] of (each?plans:[plans[0]]).entries()){
     const start=plan.figure.parent.position,target=each?followPlayer(k,start):meetingSpot(start);
     const route=root.VoidNPCEscort.gridRoute(start,target,location.solids,{radius:.32,grid:.5,pad:14});
     if(route?.length){plan.route=route;plan.index=0;}
    }
    lastTarget={x:walker.x,z:walker.z};
   }
   try{
    if(street&&!run.cherryChecked&&(run.cherryPreview||root.VoidCherryByte?.live?.ready())&&(run.graph.id!=='street-tacos'||figures.every((f,i)=>Math.hypot(f.parent.position.x-starts[i].x,f.parent.position.z-starts[i].z)>=.6))){
     run.cherryChecked=true;guest=await cherryGuest(run);
    }
    if(guest)await guest.tick(dt,async()=>await prompt(run,'Invite Cherry Byte along?',['Invite Cherry','Maybe another time'])==='Invite Cherry',(line,actor)=>hearGuest(run,line,actor),pauseSteps,elapsed);
   }catch(error){
    run.signal.throwIfAborted();if(error.name==='AbortError')throw error;
    guest?.stop();guest=null;results.set('cherry-byte',error.message);
    console.warn('[Cherry Byte invitation]',error.message);
   }
   if(visit){
    const gap=Math.max(...figures.map(({parent})=>Math.hypot(parent.position.x-walker.x,parent.position.z-walker.z)));
    waiting=gap>(waiting?visit.resumeDistance:visit.waitDistance);
   }
   for(const plan of plans){
    const {figure,route}=plan;
    if(waiting||guest?.approaching||plan.index===route.length){
     if(plan.clip){if(figure.idle)play(figure,figure.idle);else plan.clip.pause();plan.clip=null;}
     continue;
    }
    if(plan.delay>0){plan.delay-=dt;continue;}
    if(!plan.clip){
     plan.clip=play(figure,figure.walkClip||(figure.model==='npc-riva-lux'&&!figure.sourceFile?'walk-f':'Walking'),true,plan.pace);
     if(plan.phase)plan.clip.goToFrame(plan.clip.from+(plan.clip.to-plan.clip.from)*plan.phase);
    }
    const p=figure.parent.position,point=route[plan.index],dx=point.x-p.x,dz=point.z-p.z;
    const distance=Math.hypot(dx,dz),step=Math.min(distance,dt*1.55*plan.pace);
    if(distance>0){
     plan.clip.speedRatio=elapsed>0?step/(elapsed*1.55):0;
     p.x+=dx*step/distance;p.z+=dz*step/distance;
     const turn=Math.atan2(dx,dz)-figure.parent.rotation.y;
     figure.parent.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*7);
    }
    if(location.planet==='low-quay'){
     const ground=root.VoidLowQuay.groundHeight;
     p.y=ground(p.z,p.x)-ground(walker.z,walker.x);
    }
    if(distance<=step)plan.index++;
   }
   if(waiting&&!guest?.approaching&&now>=nextReminder&&visit.waitExchanges?.length){
    if(!reminders.length)reminders=visit.waitExchanges.slice();
    const pick=reminders.splice(Math.floor(Math.random()*reminders.length),1);
    pauseSteps();await lines(run,'escort-wait','escort-wait',run.signal,announce,
     root.VoidChanceEncounter.castExchange(run.graph,{exchanges:pick}));
    nextReminder=performance.now()+visit.reminderSeconds*1000;
   }
   await delay(25,run.signal);
  }
  if(guest?.invited){guest.waitHere();run.streetGuest=guest;}else guest?.stop();
  for(const {figure,clip} of plans)if(clip){if(figure.idle)play(figure,figure.idle);else clip.pause();}
 }
 async function visitCastHome(run,visit){
  const A=root.VoidApartments,door=A.door(visit.door);
  if(!door||(door.scene||'neochinatown')!==walkingLocation.id)throw Error('The assigned apartment entrance is unavailable in this build.');
  const rows=A.addressRegistry([...(root.VoidMainStory?.trees?.()||[]),...(root.VoidLiveContent?.env?.trees||[])],
   {...A.districtPair,'sable-volt':A.sable,...root.VoidLiveContent?.env?.characters});
  const occupied=A.open().filter(home=>home.door===door.id);
  const record=A.propertyRecord(door,rows.get(door.id));
  const unit=record.units.find(unit=>unit.slot===visit.slot);
  if(!unit||record.reserved||unit.residents.length||unit.players.length||occupied.some(home=>home.mission||home.number===unit.number))
   throw Error('This apartment is already assigned. Choose a vacant unit in the encounter editor.');
  const instanceKey=run.private?'preview/'+run.graph.id:'encounter/'+run.token;
  const inst={id:run.graph.id,key:instanceKey+'/'+unit.id,door:door.id,style:door.style,number:unit.number,
   residenceSlot:unit.slot,locked:false,items:[],residents:[]};
  const offsets=[...run.cast.keys()].map((_,i)=>(i-(run.cast.size-1)/2)*1.1);
  await walkCast(run,offsets.map(offset=>({x:door.front[0]+offset,z:door.front[1]})),visit);
  await until(()=>Math.hypot(walker.x-door.front[0],walker.z-door.front[1])<3,run.signal);
  const enter='Enter '+door.name+' · Apartment '+unit.number;
  if(await prompt(run,door.name,[enter,'Cancel visit'])!==enter){
   const ending=run.graph.nodes.find(node=>node.kind==='end');
   await finishOutcome(run,ending.id);
   stop(true);run.signal.throwIfAborted();
  }
  run.castTransition=true;
  function clearCast(){for(const {parent} of run.cast.values()){run.owned.delete(parent);parent.dispose();}
   const guest=run.cherryInvite;if(guest?.figure){run.owned.delete(guest.figure.parent);guest.figure.parent.dispose();guest.figure=null;}
  }
  let preparing,preparation;
  async function prepareRoom(def){
   clearCast();
   const spawn=def.spawn;
   const positions=def.part==='hall'?offsets.map((_,i)=>({x:spawn[0]+1.3+i*.95,z:spawn[2]-.35,yaw:Math.PI/2})):
    offsets.map(offset=>{
     const p=root.VoidNPCEscort.freeSpot({x:spawn[0]+offset,z:spawn[2]+2.8},def.solids,.4);
     return {...p,yaw:Math.atan2(spawn[0]-p.x,spawn[2]-p.z)};
    });
   await spawnCast(run,positions);
   if(run.cherryInvite)await prepareCherryGuest(run,def);
  }
  run.prepareVisitRoom=def=>{
   if(def.part==='hall'?def.street!==door.id:def.part!=='flat'||def.inst!==inst.key)return;
   if(preparing!==def){preparing=def;preparation=prepareRoom(def);}
   return preparation;
  };
  await A.enterHall(door,[...occupied,inst]);
  run.streetGuest?.stop();run.streetGuest=null;
  run.signal.throwIfAborted();
  const hall=walkingLocation;
  if(hall.part!=='hall'||hall.street!==door.id)throw Error('The apartment hallway could not be entered.');
  const front=A.hallFront(unit.slot,door.style).spawn;
  const doorGoal='Enter apartment '+unit.number;
  run.node={...run.node,name:doorGoal};
  announce(doorGoal+'.');
  await run.prepareVisitRoom(hall);
  try{
   // Flank the invited door on its own side of the hall, leaving its interaction point clear.
   await walkCast(run,offsets.map((offset,i)=>({x:front[0]+(i%2?1:-1)*(1+Math.floor(i/2)*.65),z:front[2]})),visit);
   announce(doorGoal+'.');
   await until(()=>walkingLocation!==hall,run.signal);
  }catch(error){
   if(error.name!=='AbortError'||run.signal.aborted||walkingLocation?.inst!==inst.key)throw error;
  }
  if(walkingLocation?.inst!==inst.key)throw new DOMException('Left the apartment visit','AbortError');
  run.castRoom=walkingLocation;run.castTransition=false;
  await run.prepareVisitRoom(walkingLocation);
  run.prepareVisitRoom=null;
  if(run.cherryInvite){await roomExchange(run,'arrival');await roomExchange(run,'gadgets');}
 }
 async function attachBedMotions(run,figure,role){
  if(figure.bedMotions)return;
  const scene=figure.parent.getScene(),src='assets/models/low-quay/street-tacos/'+role+'.vrpak';
  const bundle=await root.VoidAssets.loadContainer({src},scene,undefined,'street-tacos-'+role);
  try{
   run.signal.throwIfAborted();
   const bones=new Map();
   for(const mesh of figure.made.getChildMeshes())for(const bone of mesh.skeleton?.bones||[]){
    const target=bone.getTransformNode();
    if(target)bones.set(bone.name.split('mixamorig:').pop(),target);
   }
   const groups=figure.made.metadata.animationGroups;
   for(const source of bundle.animationGroups){
    const group=new (B().AnimationGroup)('bed-'+role+'-'+source.name,scene);
    for(const track of source.targetedAnimations){
     const target=bones.get(track.target.name.split('mixamorig:').pop());
     if(!target)throw Error('Missing paired animation joint: '+track.target.name);
     group.addTargetedAnimation(track.animation.clone(),target);
    }
    run.owned.add(group);groups.push(group);
   }
   figure.bedMotions=true;
  }finally{bundle.dispose();}
 }
 async function bedGathering(run,settings,entry){
  const guest=run.cherryInvite,withCherry=!!guest?.seated;
  const figureFor=id=>id==='cherry-byte'?guest.figure:run.cast.get(id);
  const hostName=id=>figureFor(id).name;
  const hosts=Object.keys(settings.hosts);
  if(withCherry)hosts.push('cherry-byte');
  let seatOccupant='cherry-byte';
  const choices=settings.positions.map(p=>p.name);
  const say=async exchanges=>{
   if(exchanges?.length)await lines(run,'apartment-exchange','apartment-exchange',run.signal,announce,root.VoidChanceEncounter.castExchange(run.graph,{exchanges}));
  };
  let answer,position=entry?.index;
  if(position===undefined){
   await say(settings.introExchanges);
   answer=await prompt(run,'Top or Bottom?',choices.concat('Leave'));
   if(answer==='Leave')return settings.introExchanges?false:undefined;
   position=choices.indexOf(answer);
   await say(settings.positions[position].reactions);
  }
  const player=await model(run,'crowd:npc-hacker','assets/models/crowd/npc-hacker.glb',1.78);
  for(const mesh of player.made.getChildMeshes())mesh.visibility=0;
  const view={w:walker,scene:walkingLocation,anchor:{x:walker.x,y:walker.y,z:walker.z},head:joint(player,'head'),followBed:true};
  const room=root.VoidApartments,bed=room.geo(walkingLocation.style).FURN.bed;
  const [x,y,z]=room.world([(bed[0]+bed[1])/2,bed[4],(bed[2]+bed[3])/2]);
  const edge=room.world([bed[0]-.65,0,(bed[2]+bed[3])/2]);
  const start={x:walker.x,z:walker.z,yaw:walker.yaw};
  standing(player,start);play(player,'idle');
  await attachBedMotions(run,player,'player');
  run.castView=view;
  const yaw=Math.PI/2;
  async function move(figures,targets,ms){
   const starts=figures.map(f=>({p:f.parent.position.clone(),a:f.parent.rotation.y})),clock=performance.now();
   await until(()=>{
    const t=Math.min(1,(performance.now()-clock)/ms),v=t*t*(3-2*t);
    figures.forEach((f,i)=>{
     const {p,a}=starts[i],to=targets[i];
     f.parent.position.set(p.x+(to.x-p.x)*v,p.y+(to.y-p.y)*v,p.z+(to.z-p.z)*v);
     f.parent.rotation.y=a+Math.atan2(Math.sin(to.yaw-a),Math.cos(to.yaw-a))*v;
    });
    return t===1;
   },run.signal);
  }
  async function approach(){
   const side=root.VoidNPCEscort.freeSpot({x:edge[0],z:edge[2]-1.7},walkingLocation.solids,.35);
   if(withCherry){
    const next=run.host==='cherry-byte'?(guest.displaced||'sugar'):'cherry-byte';
    if(next!==seatOccupant){
     const away=figureFor(seatOccupant),replacement=figureFor(next),p=replacement.parent.position.clone();
     away.parent.position.copyFrom(p);away.parent.rotation.y=replacement.parent.rotation.y;
     if(away===guest.figure)away.idle='Idle';
     play(away,away.idle,true,1,0);
     const seat=guest.seat;
     replacement.parent.position.set(seat.x,seat.y,seat.z);replacement.parent.rotation.y=seat.yaw;
     play(replacement,replacement.shared?.('floor-knees')||'floor-knees',true,1,0);
     replacement.kneeling=false;seatOccupant=next;
    }
    guest.bedHost=run.host==='cherry-byte';
   }
   const walking=hosts.filter(id=>!withCherry||id!==seatOccupant);
   const marks=walking.map(id=>id===run.host?{x:edge[0],z:edge[2]-.4}:side);
   await walkCast(run,marks,undefined,false,walking.map(figureFor));
   const dest={x:edge[0],z:edge[2]+.42};
   const route=root.VoidNPCEscort.gridRoute(player.parent.position,dest,walkingLocation.solids,{radius:.30,grid:.5,pad:14});
   if(!route?.length)throw Error('No clear route to the bed.');
   const walk=player.made.metadata.animationGroups.find(g=>/(?:^|-)walk(?:ing)?$/i.test(g.name));
   if(walk)play(player,walk.name);
   for(const p of route){
    const dx=p.x-player.parent.position.x,dz=p.z-player.parent.position.z;
    await move([player],[{...p,y:0,yaw:Math.atan2(dx,dz)}],Math.max(100,Math.hypot(dx,dz)*630));
   }
  }
  const heard=new Map();
  async function spectator(id,signal){
   const config=settings.spectator,pools=config?.playlists?.[id];
   if(!pools)return;
   const seen=heard.get(id)||new Set();heard.set(id,seen);

   while(!signal.aborted){
    await delay((config.minSeconds+Math.random()*(config.maxSeconds-config.minSeconds))*1000,signal);
    if(root.VoidAudio?.voiceStatus?.active)continue;
    if(root.VoidMarketSocial?.reaction(id,true))continue;
    const eligible=key=>(pools[key]||[]).filter(r=>r.speaker===id&&!seen.has(r.id));
    let flirt=eligible('flirt'),comedy=eligible('comedy');
    if(!flirt.length&&!comedy.length){seen.clear();flirt=eligible('flirt');comedy=eligible('comedy');}
    const pool=!comedy.length||flirt.length&&Math.random()*100<config.flirtPercent?flirt:comedy;
    if(!pool.length)return;
    const row=pool[Math.floor(Math.random()*pool.length)];seen.add(row.id);
    await lines(run,'spectator','spectator',signal,announce,[row]);
   }
  }
  let onBed=false;
  for(;;){
   const host=figureFor(run.host),routine=settings.positions[position];
   const role=run.host==='cherry-byte'?'sugar':run.host;
   await attachBedMotions(run,host,role);
   if(!onBed){await approach();if(!entry&&settings.introExchanges)await say(settings.positionExchanges);}
   const blend=onBed?950:1250;
   const other=hosts.find(id=>id!==run.host&&id!==seatOccupant),observer=figureFor(other);
   const listening=new AbortController(),cancel=()=>listening.abort();
   run.signal.addEventListener('abort',cancel,{once:true});
   const section=root.VoidChanceEncounter.positionSection(run.host,position);
   const sectionSounds=run.sounds.open(run.graph.sectionSounds?.[section]);
   let chatter;
   try{
    playSelected(host,'bed-'+role+'-'+routine.hostMotion,true,1,blend);
    play(player,'bed-player-'+routine.playerMotion,true,1,blend);
    // Start the authored clock with the paired clips. The observer moves on her own clock.
    const selected=root.VoidChanceEncounter.dialogueSections(run.graph)[section];
    chatter=(async()=>{
     if(selected?.length)await lines(run,'pose-lines',section,listening.signal,announce,selected);
     if(!listening.signal.aborted)root.VoidMarketSocial?.reaction(run.host,true);
     await spectator(other,listening.signal);
    })().catch(error=>{if(!listening.signal.aborted)console.warn('Apartment dialogue:',error);});
    const origin=routine.hostMotion==='PgF'?{x:edge[0],y:edge[1],z:edge[2],yaw}:{x,y,z,yaw};
    // Each authored pair shares its origin. Its hip tracks supply the relative placement.
    const figures=[host,player],targets=[origin,origin];
    if(observer){
     const p=observer.parent.position;figures.push(observer);
     targets.push({x:p.x,y:p.y,z:p.z,yaw:Math.atan2(origin.x-p.x,origin.z-p.z)});
    }
    await move(figures,targets,blend);
    if(routine.hostMotion==='PgF'){
     // Align the posed rigs in world space. Their scaled skeletons can put the heads
     // off the centreline even when their root transforms coincide.
     const head=joint(host,'head'),foot=joint(host,'leftfoot'),toe=joint(host,'lefttoebase');
     if(head&&view.head){
      for(const node of [head,view.head,foot,toe])node?.computeWorldMatrix(true);
      const target=head.getAbsolutePosition(),eye=view.head.getAbsolutePosition();
      const forward=toe&&foot?toe.getAbsolutePosition().subtract(foot.getAbsolutePosition()):null;
      const facing=forward&&Math.hypot(forward.x,forward.z)>.02?Math.atan2(forward.x,forward.z):yaw;
      const at=player.parent.position;
      await move([player],[{x:at.x+target.x-eye.x-.52*Math.sin(facing),y:at.y,
       z:at.z+target.z-eye.z-.52*Math.cos(facing),yaw}],360);
      walker.yaw=facing;
     }
    }
    onBed=true;
    const switches=hosts.filter(id=>id!==run.host).map(id=>'Switch to '+hostName(id));
    if(settings.spectator?.playlists?.[other]&&observer&&!observer.kneeling){
     const down=observer?.shared?.('floor-knees-down'),knees=observer?.shared?.('floor-knees');
     if(down){const clip=play(observer,down,false);await until(()=>!clip.isPlaying,run.signal);}
     if(knees){play(observer,knees);observer.kneeling=true;}
    }
    answer=await prompt(run,hostName(run.host)+' · '+routine.name,[...switches,'Switch position','Leave'],'Leave');
   }finally{cancel();run.signal.removeEventListener('abort',cancel);await chatter;sectionSounds(!run.signal.aborted);}
   if(answer==='Switch position'){
    position=1-position;
    if(routine.reactions){
     play(host,host.idle||'idle');play(player,'idle');
     await move([host,player],[{x:edge[0],y:0,z:edge[2]-.4,yaw},{x:edge[0],y:0,z:edge[2]+.42,yaw}],750);
     await say(settings.positionExchanges);
     await say(settings.positions[position].reactions);
    }else await say(settings.positionExchanges);
    continue;
   }
   play(host,host.idle||'idle',true,1,1000);play(player,'idle',true,1,1000);
   await move([host,player],[{x:edge[0],y:0,z:edge[2]-.4,yaw},{x:edge[0],y:0,z:edge[2]+.42,yaw}],1100);
   if(answer==='Leave'){
    // Release the first-person camera on walkable ground beside the bed.
    Object.assign(walker,{x:edge[0],y:view.anchor.y,z:edge[2]+.42});
    run.castView=null;return;
   }
   if(observer.kneeling){
    const up=observer.shared?.('floor-knees-up');
    if(up){const clip=play(observer,up,false);await until(()=>!clip.isPlaying,run.signal);}
    observer.kneeling=false;
   }
   const away=root.VoidNPCEscort.freeSpot({x:edge[0]-1,z:edge[2]-1},walkingLocation.solids,.35);
   await walkCast(run,[away],undefined,false,[host]);
   const next=hosts.find(id=>answer==='Switch to '+hostName(id));
   if(next==='cherry-byte')guest.displaced=run.host;
   run.host=next;onBed=false;
   if(next!=='cherry-byte'){
    await roomExchange(run,next+'-pick');
    await lines(run,'visit-switch','visit-switch',run.signal,announce,root.VoidChanceEncounter.castExchange(run.graph,{exchanges:settings.hosts[next]}));
   }
  }
 }
 async function castGathering(run,settings,entry){
  const hosts=Object.keys(settings.hosts);
  if(!(run.host==='cherry-byte'&&run.cherryInvite?.seated)&&(!hosts.includes(run.host)||!run.cast.has(run.host)))throw Error('Choose a host before starting the apartment activity.');
  if(hosts.length===2&&hosts.includes('sugar')&&hosts.includes('spice')){
   // Saved copies of the original shipped encounter still carry its placeholder motions.
   const [a,b]=settings.positions;
   if(a?.name==='Face to face'&&a.hostMotion==='talk'&&a.playerMotion==='look'&&
      b?.name==='Side by side'&&b.hostMotion==='dance'&&b.playerMotion==='dance'){
    settings={...settings,positions:[{name:'Top',hostMotion:'PgF',playerMotion:'PgM'},
     {name:'Bottom',hostMotion:'CowgirlF',playerMotion:'CowgirlM'}]};
   }
  }
  if(settings.positions.every(p=>(p.hostMotion==='PgF'&&['PgF','PgM'].includes(p.playerMotion))||
     (p.hostMotion==='CowgirlF'&&p.playerMotion==='CowgirlM'))){
   return bedGathering(run,{...settings,positions:settings.positions.map(p=>p.hostMotion==='PgF'?{...p,playerMotion:'PgM'}:p)},entry);
  }
  let position=entry?.index??0;
  const positions=settings.positions.map(p=>p.name);
  const first=await prompt(run,'Choose a position',positions.concat('Leave'));
  if(first==='Leave')return;
  position=positions.indexOf(first);
  const player=await model(run,'crowd:npc-hacker','assets/models/crowd/npc-hacker.glb',1.78);
  for(const mesh of player.made.getChildMeshes())mesh.visibility=0;
  const head=joint(player,'head');
  if(!head)throw Error('The paired animation needs a mapped head joint.');
  standing(player,{x:walker.x,z:walker.z,yaw:walker.yaw});
  play(player,'idle');
  const view={w:walker,scene:walkingLocation,head,anchor:{x:walker.x,y:walker.y,z:walker.z},reference:null};
  run.castView=view;
  async function arrange(){
   // A standing-up transition completes before either host starts walking to a new mark.
   for(const f of run.cast.values())if(f.kneeling){
    const up=f.shared?.('floor-knees-up');
    if(up){const clip=play(f,up,false);await until(()=>!clip.isPlaying,run.signal);}
    f.kneeling=false;
   }
   const origin={x:walker.x,z:walker.z},yaw=walker.yaw||0;
   const targets=[...run.cast.keys()].map(id=>{
    const selected=id===run.host;
    const side=selected?(position?1.25:0):-1.55;
    const forward=selected?(position ? 0.45 : 1.65):1.8;
    return root.VoidNPCEscort.freeSpot({x:origin.x+Math.sin(yaw)*forward+Math.cos(yaw)*side,
     z:origin.z+Math.cos(yaw)*forward-Math.sin(yaw)*side},walkingLocation.solids,.4);
   });
   if(targets.some((p,i)=>Math.hypot(p.x-origin.x,p.z-origin.z)<.8||
    targets.slice(i+1).some(q=>Math.hypot(p.x-q.x,p.z-q.z)<.85)))throw Error('Move into a clear part of the room to make space for both hosts.');
   await walkCast(run,targets);
   const starts=[...run.cast.values()].map(f=>f.parent.rotation.y),start=performance.now();
   await until(()=>{
    const t=Math.min(1,(performance.now()-start)/400),blend=t*t*(3-2*t);
    [...run.cast].forEach(([id,f],i)=>{
     const p=f.parent.position,goal=position&&id===run.host?yaw:Math.atan2(walker.x-p.x,walker.z-p.z);
     f.parent.rotation.y=starts[i]+Math.atan2(Math.sin(goal-starts[i]),Math.cos(goal-starts[i]))*blend;
    });
    return t===1;
   },run.signal);
  }
  for(;;){
   await arrange();
   const routine=settings.positions[position];
   const host=run.cast.get(run.host),observer=[...run.cast.values()].find(f=>f!==host);
   const action=host.shared?.(routine.hostMotion);
   if(!action)throw Error('The selected host is missing the '+routine.hostMotion+' animation.');
   playSelected(host,action);play(player,routine.playerMotion);
   const down=observer?.shared?.('floor-knees-down'),knees=observer?.shared?.('floor-knees');
   if(down&&knees){
    const transition=play(observer,down,false);await until(()=>!transition.isPlaying,run.signal);
    play(observer,knees);observer.kneeling=true;
   }
   const other=hosts.find(id=>id!==run.host);
   const change=other?'Switch to '+run.cast.get(other).name:null;
   root.VoidMarketSocial?.reaction(run.host,true);
   const answer=await prompt(run,run.cast.get(run.host).name+' · '+positions[position],[change,'Switch position','Leave'].filter(Boolean));
   if(answer==='Leave'){
    play(player,'idle');
    if(host.idle)play(host,host.idle);
    await delay(CLIP_BLEND_MS,run.signal);
    Object.assign(view.w,view.anchor);run.castView=null;
    return;
   }
   let exchanges=settings.positionExchanges;
   if(answer===change){run.host=other;exchanges=settings.hosts[other];}
   else position=1-position;
   await lines(run,'visit-switch','visit-switch',run.signal,announce,root.VoidChanceEncounter.castExchange(run.graph,{exchanges}));
  }
 }
 function meetingSpot(from){
  const dx=from.x-walker.x,dz=from.z-walker.z,d=Math.hypot(dx,dz)||1;
  return root.VoidNPCEscort.freeSpot({x:walker.x+1.35*dx/d,z:walker.z+1.35*dz/d},walkingLocation.solids,.32);
 }
 async function meetPlayer(run,actor){
  const p=actor.parent.position;
  while(Math.hypot(p.x-walker.x,p.z-walker.z)>2){
   await walkCast(run,[meetingSpot(p)],null,true);
   await delay(25,run.signal);
  }
  actor.parent.rotation.y=Math.atan2(walker.x-p.x,walker.z-p.z);
 }
 async function keepConversationNear(run,actor,signal){
  const follow={...run,signal};
  try{
   while(!signal.aborted){
    if(Math.hypot(actor.parent.position.x-walker.x,actor.parent.position.z-walker.z)>2.4)await meetPlayer(follow,actor);
    else actor.parent.rotation.y=Math.atan2(walker.x-actor.parent.position.x,walker.z-actor.parent.position.z);
    await delay(180,signal);
   }
  }catch(error){if(!signal.aborted)throw error;}
 }
 /* After arriving at Taco Socket (leaveHome): a moment at the counter, both turn to look at the player who set the encounter off, and then they walk to that
    player wherever the player has gone in the meantime, re-planning as the player moves (the owner, 3 Dec 2026: "like No Strings ... regardless of where that
    player walked to"). Each has a spot of her own in front of the player, side by side, so they never end up in one place. */
 async function castMeetsPlayer(run){
  const figures=[...run.cast.values()];
  await delay(1600,run.signal);
  for(const {parent} of figures){
   const from=parent.rotation.y,turn=Math.atan2(walker.x-parent.position.x,walker.z-parent.position.z)-from,delta=Math.atan2(Math.sin(turn),Math.cos(turn));
   for(let step=1;step<=8;step++){parent.rotation.y=from+delta*step/8;await delay(50,run.signal);}
  }
  await delay(700,run.signal);
  const centre=()=>{let x=0,z=0;for(const {parent} of figures){x+=parent.position.x/figures.length;z+=parent.position.z/figures.length;}return {x,z};};
  let order=null;
  const spot=k=>{   // 1.6 m from the player on the side they come from, 1.15 m apart
   const c=centre(),dx=c.x-walker.x,dz=c.z-walker.z,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d,offset=((order?order[k]:k)-(figures.length-1)/2)*1.15;
   return root.VoidNPCEscort.freeSpot({x:walker.x+ux*1.6+uz*offset,z:walker.z+uz*1.6-ux*offset},walkingLocation.solids,.32);
  };
  const far=()=>figures.some(({parent},k)=>{const t=spot(k);return Math.hypot(parent.position.x-t.x,parent.position.z-t.z)>.45;})||
   figures.some(({parent})=>Math.hypot(parent.position.x-walker.x,parent.position.z-walker.z)>3.2);
  if(figures.length===2){   // whoever is on the left stays on the left: they do not cross each other on the way
   order=[0,1];const [a,b]=figures.map(f=>f.parent.position),t0=spot(0),t1=spot(1),dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
   if(dist(a,t1)+dist(b,t0)<dist(a,t0)+dist(b,t1))order=[1,0];
  }
  while(far()){
   await walkCast(run,figures.map((_,k)=>spot(k)),null,k=>spot(k));
   await delay(25,run.signal);
  }
  for(const {parent} of figures)parent.rotation.y=Math.atan2(walker.x-parent.position.x,walker.z-parent.position.z);
 }
 async function rivaClubIntro(run,actor){
  for(const [x,z,clip,ms] of [[41,-57,'idle',800],[35,-60,'dance-egocentric',4200],[32,-57,'dance-egocentric',3200]]){
   await walkCast(run,[{x,z}]);play(actor,clip);await delay(ms,run.signal);
   const p=actor.parent.position,yaw=actor.parent.rotation.y;
   const angle=Math.atan2(walker.x-p.x,walker.z-p.z)-yaw,delta=Math.atan2(Math.sin(angle),Math.cos(angle));
   for(let step=1;step<=8;step++){actor.parent.rotation.y=yaw+delta*step/8;await delay(50,run.signal);}
   await delay(500,run.signal);
  }
  // Break eye contact before the final glance so it reads even when the player stands still.
  const yaw=actor.parent.rotation.y;
  for(let i=1;i<=8;i++){actor.parent.rotation.y=yaw+i*Math.PI/32;await delay(50,run.signal);}
  await delay(450,run.signal);
  play(actor,'idle');
  const p=actor.parent.position,from=actor.parent.rotation.y,turn=Math.atan2(walker.x-p.x,walker.z-p.z)-from;
  actor.glancing=true;
  try{
   for(let i=1;i<=8;i++){actor.parent.rotation.y=from+Math.atan2(Math.sin(turn),Math.cos(turn))*i/8;await delay(50,run.signal);}
   await delay(700,run.signal);
  }finally{actor.glancing=false;}
  await meetPlayer(run,actor);
 }
 async function returnToDance(run,riva){
  await walkCast({...run,cast:new Map([['riva-lux',riva]])},[{x:35,z:-60}]);
  play(riva,'dance-egocentric');
  run.dancing=riva.parent;run.danceLocation=walkingLocation;
 }
 function keepClubDancer(run){
  const node=run.dancing;
  if(!node||node.isDisposed()||run.danceLocation!==walkingLocation||!run.owned.delete(node))return;
  const scene=node.getScene(),location=walkingLocation;
  clubDancer=node;
  const observer=scene.onBeforeRenderObservable.add(()=>{
   if(walkingLocation!==location||root.VoidBabylon.scene!==scene)node.dispose();
  });
  node.onDisposeObservable.addOnce(()=>{
   scene.onBeforeRenderObservable.remove(observer);
   if(clubDancer===node)clubDancer=null;
  });
 }
 async function castConversation(run,node){
  const actor=(node.speaker&&run.cast.get(node.speaker))||run.cast.values().next().value;
  if(!actor)throw Error('Add a cast member in the editor.');
  if(node.exchanges){
   if(node.approach&&!run.club){
    const meeting=run.graph.playtest;
    // a cast that walked in from home goes to the player wherever they are now: it does not wait for the player to come back
    if(!run.fromHome)await until(()=>typeof walker!=='undefined'&&walker&&
     (Math.hypot(actor.parent.position.x-walker.x,actor.parent.position.z-walker.z)<7||
      meeting&&Math.hypot(meeting.x-walker.x,meeting.z-walker.z)<run.graph.conditions.radius),run.signal);
    if(run.graph.id==='no-strings'&&actor.model==='npc-riva-lux'&&!actor.sourceFile&&run.cast.size===1){
     await rivaClubIntro(run,actor);
    }else if(run.fromHome){
     await castMeetsPlayer(run);
    }else{
    const aim={x:walker.x,z:walker.z};
    // If the ordering player faces the counter, a target behind the grill
    // snaps back onto the player's shoulders. Approach from the clear aisle.
    const buns=run.graph.id==='street-meat'&&walkingLocation.id==='planet-low-quay'&&
     root.VoidLowQuayCourt?.STANDS?.find(s=>s.side==='west');
    const angle=(buns&&root.VoidLowQuayCourt.greetingYaw)?root.VoidLowQuayCourt.greetingYaw(buns,walker):walker.yaw||0;
    const targets=[...run.cast.keys()].map((_,i)=>{
     const offset=(i-(run.cast.size-1)/2)*1.15;
     return root.VoidNPCEscort.freeSpot({x:aim.x+Math.sin(angle)*1.8+Math.cos(angle)*offset,
      z:aim.z+Math.cos(angle)*1.8-Math.sin(angle)*offset},walkingLocation.solids,.32);
    });
    if(targets.length===2){
     const [a,b]=[...run.cast.values()].map(f=>f.parent.position);
     const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
     if(dist(a,targets[1])+dist(b,targets[0])<dist(a,targets[0])+dist(b,targets[1]))targets.reverse();
    }
    await walkCast(run,targets);
    if(buns)for(const figure of run.cast.values()){
     const p=figure.parent.position;
     figure.parent.rotation.y=Math.atan2(walker.x-p.x,walker.z-p.z);
     figure.courtGreeting=true;
    }
    }
   }else if(node.waitForPlayer!==false)await until(()=>typeof walker!=='undefined'&&walker&&Math.hypot(actor.parent.position.x-walker.x,actor.parent.position.z-walker.z)<=2.75,run.signal);
   if(run.graph.id==='no-strings'&&node.id==='invite')await meetPlayer(run,actor);
   if(node.host)run.host=node.host;
   if(node.visit){
    if(run.graph.id==='street-meat')for(const figure of run.cast.values())figure.courtGreeting=false;
    await visitCastHome(run,node.visit);
   }
   if(node.gathering&&await castGathering(run,node.gathering)===false)return;
   const rows=root.VoidChanceEncounter.castExchange(run.graph,node);
   await lines(run,node.id,node.id,run.signal,announce,rows);
   // Used up only once the lines of the approach have been spoken (the owner, 8 Dec 2026: "she has to speak her lines"). Cut off before or during them
   // (a door, leaving the area): the run stays unfinished on the server, so the encounter comes back for certain next time.
   if(node.approach&&run.graph.conditions.consumeOnApproach&&!run.consumed){const end=run.graph.nodes.find(n=>n.kind==='end');await finishOutcome(run,end.id);run.consumed=true;}
   if(run.graph.id==='no-strings'&&['arrival','banter','linger'].includes(node.id))root.VoidMarketSocial?.reaction('riva-lux',true);
   if(run.cherryInvite?.seated){
    if(node.host)await roomExchange(run,node.host+'-pick');
    else if(!node.visit&&!node.gathering)await roomExchange(run,'social');
   }
   return;
  }
  const nearby=()=>typeof walker!=='undefined'&&walker&&Math.hypot(actor.parent.position.x-walker.x,actor.parent.position.z-walker.z)<=2.75;
  if(!run.startPoint)await until(nearby,run.signal);
  const answer=run.startPoint?'Talk':await prompt(run,node.name==='Talk to the cast'?'Talk to '+actor.name:node.name,['Talk','Cancel encounter']);
  if(answer!=='Talk'){
   if(!run.private||run.adminHistory){
    const ending=run.graph.nodes.find(n=>n.kind==='end');
    await finishOutcome(run,ending.id);
   }
   stop(true);return;
  }
  const sections=['opening','remaining','wait','free','be_kade'];
  for(const section of run.startPoint?sections.slice(sections.indexOf(run.startPoint.section)):sections)await lines(run,section,section);
 }
 async function finishOutcome(run,outcome){
  if(run.consumed)return;
  if(run.adminHistory)Object.assign(run.adminHistory,{finished:true,stage:'finished',outcome});
  else if(!run.private)await root.VoidConsumableGame.request('chance-encounters/outcome',{id:run.graph.id,run:run.token,clientId,outcome});
 }
 async function runGraph(run,start){
  const sequence=root.VoidChanceEncounter.createRun(run.graph,start);
  let first=true,endNodeSounds;
  while(sequence.node){
   endNodeSounds?.();
   endNodeSounds=run.sounds?.open(sequence.node.soundCues);
   run.signal.throwIfAborted();
   const node=run.node=sequence.node;root.dispatchEvent?.(new Event('void-encounter-journal'));let choice;
   if(node.kind==='cast'){await castConversation(run,node);run.signal.throwIfAborted();}
   if(node.kind==='move')await walk(run);
   if(node.kind==='item')await drop(run);
   if(node.kind==='location'){if(first)run.holds=true;await flat(run,first);}
   if(node.kind==='choice'){
    if(!run.lace&&node.speaker==='lace'&&run.graph.residence){run.holds=true;await flat(run,true);}
    const exit=run.lace&&node.edges.find(e=>run.graph.nodes.some(n=>n.id===e.to&&n.kind==='end'&&n.id==='leave'));
    const riva=run.graph.id==='no-strings'&&node.id==='answer'&&run.cast.get('riva-lux');
    if(riva)await meetPlayer(run,riva);
    const follow=new AbortController();
    try{
     const choices=node.edges.map(e=>e.label);
     const gather=node.id==='pick'&&run.graph.id==='street-tacos'&&run.cherryInvite?.seated&&run.graph.nodes.find(n=>n.gathering);
     if(gather)choices.push('Cherry Byte');
     const answer=prompt(run,node.name,choices,exit?.label,!!run.lace&&node.speaker==='lace');
     choice=riva?await Promise.race([answer,keepConversationNear(run,riva,AbortSignal.any([follow.signal,run.signal]))]):await answer;
     if(gather&&choice==='Cherry Byte'){run.host='cherry-byte';endNodeSounds?.();return runGraph(run,gather.id);}
    }finally{follow.abort();}
    const declined=riva&&node.edges.find(e=>e.label===choice);
    if(declined&&run.graph.nodes.some(n=>n.id===declined.to&&n.kind==='end')){
     if(run.adminHistory){
      if(!run.adminHistory.declineRun){
       Object.assign(run.adminHistory,{declineRun:run.token,retryPending:true,finished:true,stage:'finished',outcome:declined.to});
       nearby.delete(run.graph.id+'/inside');
      }
     }else if(!run.private){
      const result=await root.VoidConsumableGame.request('chance-encounters/outcome',{
       id:run.graph.id,run:run.token,clientId,outcome:declined.to,declinedAt:node.id
      });
      if(result.retryPending)nearby.delete(run.graph.id+'/inside');
     }
     if(riva.parent.metadata.animationGroups.some(g=>g.name.endsWith('-dance-egocentric')))await returnToDance(run,riva);
     if(run.private&&!run.adminHistory&&!run.previewRetryUsed){
      run.previewRetryUsed=true;
      const c=run.graph.conditions,p=run.graph.playtest;
      await delay(Math.max(run.dancing?5:0,c.intervalSeconds,c.cooldownSeconds||0)*1000,run.signal);
      if(root.VoidChanceEncounter.matchesScene(p,walkingLocation)&&Math.hypot(walker.x-p.x,walker.z-p.z)<=c.radius&&
       !(c.blockedMissions||[]).some(id=>state.universe?.missions?.[id]?.acquired&&!state.universe.missions[id].completed)&&
       Math.random()*100<c.chance){run.dancing=null;endNodeSounds?.();return runGraph(run,run.graph.start);}
     }
    }
    if(run.lace&&node.speaker==='lace'&&choice!==exit?.label&&!run.alreadyPlayedRemaining)await lines(run,'arrival','remaining');
    run.alreadyPlayedRemaining=false;
   }
   if(node.kind==='animation'){
    if(node.action==='release')await releaseLace(run);
    else if(node.action==='roleplay')await roleplay(run,run.startPoint?.section==='be_kade');
    else if(node.action==='stumble'){
     if(!run.actor)await walk(run);
     impactPose(run.actor);taxiImpact(run);
     play(run.actor,'floor-knees-down',false);
    }else throw Error('Choose a supported animation action for '+node.name+'.');
   }
   if(node.kind==='end'){
    if(run.cherryInvite?.seated)await roomExchange(run,'farewell');
    if(run.graph.id==='dropped-cardkey'&&run.entered){
     run.ending=node.id;run.node={...node,name:'Leave the apartment'};
     root.dispatchEvent(new Event('void-encounter-journal'));
     await until(()=>false,run.signal);
    }
    if(run.club){
     run.club.leave();
     await until(()=>run.club.phase==='done',run.signal,60000);
    }
    await finishOutcome(run,node.id);
    break;
   }
   sequence.step(choice);first=false;
  }
  endNodeSounds?.();
 }
 async function watchApartment(run){
  let nextPoll=0,left=false;
  while(!run.signal.aborted){
   await delay(200,run.signal);
   if(!run.holds)continue;
   if(run.private&&performance.now()>=run.expiresAt){await finishOutcome(run,'expired');return;}
   left=left||run.entered&&(typeof walkingLocation==='undefined'||walkingLocation?.inst!==run.entered);
   if(run.private&&left){await finishOutcome(run,run.ending||'leave');return;}
   if(run.private||Date.now()<nextPoll)continue;
   if(!left&&Date.now()<(run.nextExpiryCheck||0))continue;
   try{
    if(left){
     const ending=run.ending||run.graph.nodes.find(n=>n.id==='leave'&&n.kind==='end')?.id||run.graph.nodes.find(n=>n.kind==='end')?.id;
     await root.VoidConsumableGame.request('chance-encounters/outcome',{id:run.graph.id,run:run.token,clientId,outcome:ending});
     return;
    }
    const state=await root.VoidConsumableGame.request('chance-encounters/resume',{id:run.graph.id,clientId});
    if(state.expired&&state.run===run.token)return;
    run.nextExpiryCheck=Date.now()+15000;
   }catch(e){nextPoll=Date.now()+3000;console.warn('[Chance encounters]',e.message);}
  }
 }
 async function runTimeline(run,preview){
  const {section}=preview,nodes=run.graph.nodes;
  run.startPoint=preview;
  const pose=root.VoidChanceEncounter.positionForSection(run.graph,section);
  if(pose){run.host=pose.host;await castGathering(run,pose.node.gathering,pose);return;}
  let node;
  if(run.graph.residence&&!run.graph.cast){
   if(section==='opening')node=nodes.find(n=>n.kind==='location');
   else{
    run.holds=true;await flat(run,true,false);
    if(section==='remaining'){await lines(run,'arrival','remaining');run.alreadyPlayedRemaining=true;}
    node=section==='free'||section==='be_kade'
     ?nodes.find(n=>n.kind==='animation'&&n.action===(section==='free'?'release':'roleplay'))
     :nodes.find(n=>n.kind==='choice'&&n.speaker==='lace');
   }
  }
  else if(run.graph.cast){
   // An editor section can contain actions from multiple random exchanges. Preview precisely the
   // selected playlist on the spawned cast, without rolling an unrelated opening exchange.
   await lines(run,'cast-preview',section);
   return;
  }
  if(!node)throw Error('Connect this section to an encounter node before starting the playtest.');
  await runGraph(run,node.id);
 }
 async function begin(graph,start,privateTest,token,preview,adminHistory,cherryPreview){
  if((!privateTest||adminHistory)&&occupied())return;
  stop();if(graph.id==='no-strings')clubDancer?.dispose();soundTail?.dispose();soundTail=null;const controller=new AbortController();
  const run={graph:root.VoidChanceEncounter.withWaitingDialogue(graph),private:privateTest,adminHistory,cherryPreview,token,controller,signal:controller.signal,owned:new Set(),holds:false,expiresAt:Infinity};
  run.participating=!!preview||graph.id!=='dropped-cardkey'||graph.nodes.some(node=>node.id===start&&node.kind==='location');
  run.tracked=run.participating;running=run;startLease(run);
  const encounters=root.VoidChanceEncounter;
  run.sounds=encounters.soundTimeline((cue,done,source)=>encounters.playSound(cue,done,privateTest&&!adminHistory,
   source||run.cast?.get(run.host)?.parent||run.cast?.values().next().value?.parent||run.lace?.parent||run.actor?.parent||graph.playtest));
  if(!preview)run.endSounds=run.sounds.open(graph.soundCues);
  let completed=false;
  try{
   const location=graph.cast&&typeof walkingLocation!=='undefined'?walkingLocation:null;
   run.departureDoor=graph.cast?.length&&!preview&&!cherryPreview?castHomeDoor(graph):null;
   if(graph.cast?.length){
    const spots=location?.part==='flat'&&preview?graph.cast.map((_,i)=>{
     const s=location.spawn,p=root.VoidNPCEscort.freeSpot({x:s[0]+(i-(graph.cast.length-1)/2)*1.1,z:s[2]+2.8},location.solids,.4);
     return {...p,yaw:Math.atan2(s[0]-p.x,s[2]-p.z)};
    }):undefined;
    if(graph.conditions.club){
     await until(()=>root.VoidCherryByte?.live?.available(),run.signal,15000);
     const resident=root.VoidCherryByte.live;
     run.club=resident.club(run);
     await spawnCast(run,spots,resident.node);
     await until(()=>['talk','lost'].includes(run.club.phase)||walkingLocation!==location,run.signal,95000);
     if(run.club.phase!=='talk'||walkingLocation!==location||speech||mode!=='walking'||root.VoidCinematicPresentation?.active||
        root.VoidConversationUI?.isOpen||root.VoidPersonalDevice?.isOpen||niaPending(graph.conditions)){
      if(walkingLocation===location){run.club.leave();await until(()=>run.club.phase==='done',run.signal,60000);}
      return;
     }
     play(run.cast.get('cherry-byte'),graph.cast.find(a=>a.id==='cherry-byte').idle||'Idle');
    }else await spawnCast(run,spots);
   }
   if(run.departureDoor)await leaveHome(run,run.departureDoor);
   const playback=preview?runTimeline(run,preview):runGraph(run,start);
   if(graph.id==='dropped-cardkey')await Promise.race([playback,watchApartment(run)]);
   else if(location)await Promise.race([playback,until(()=>!run.castTransition&&walkingLocation!==(run.castRoom||location),run.signal)]);
   else await playback;
   completed=true;
  }finally{if(running===run){if(completed)keepClubDancer(run);stop(completed);}}
 }
 async function playtest(graph,start,preview,parent){
  const api=root.VoidChanceEncounter;
  const errors=api.validate(graph,{sounds:!preview});
  if(!errors.length&&preview){
   const rows=api.dialogueSections(graph)[preview.section];
   if(!rows?.length&&!api.positionForSection(graph,preview.section))throw Error('Choose a section with at least one action.');
   errors.push(...api.previewSoundProblems(graph,preview.section,rows,new Map(graph.dialogue.map(row=>[row.id,row])),preview.target));
  }
  if(errors.length)throw Error(errors.join(' '));
  if(!graph.nodes.some(n=>n.id===start))throw Error('Choose a starting node.');
  let visit;
  if(parent){
   visit=parent.nodes?.find(n=>n.kind==='cast'&&n.visit);
   if(graph.id!=='cherry-byte'||!['street-tacos','street-meat'].includes(parent.id)||parent.playtest.scene!=='planet-low-quay'||!visit)throw Error('The selected host needs a Low Quay group walk.');
   const issues=api.validate(parent);if(issues.length)throw Error(issues.join(' '));
  }
  const at=(parent||graph).playtest,scene=at.scene||root.VoidDistrictArea.KEY.street;
  const location=(scene==='planet-low-quay'||root.VoidQuayLocationMaps?.names[scene])?'low-quay':'earth';
  sessionStorage.setItem('chance-editor-return',graph.id);
  const result=await root.VoidDevTest.session({kind:'encounter',banner:graph.name,leave:'Return to Editor',
   build(){const s=C.startDistrictCampaign(C.fresh());s.story.flags.podWakePending=false;s.story.flags.districtBadge=true;s.location=location;if(location==='low-quay'){s.universe.freeTravel=true;s.universe.currentSystem='stale';}return s;},
   async enter(){
    const pose=api.positionForSection(graph,preview?.section);
    if(pose&&!parent){
     const visit=graph.nodes.find(n=>n.visit)?.visit,door=visit&&root.VoidApartments.door(visit.door);
     if(!door)throw Error('Choose the apartment entrance for this position preview.');
     await root.VoidApartments.enterFlat({id:graph.id,key:'preview/'+graph.id+'/positions',door:door.id,style:door.style,
      number:root.VoidApartments.slotNumber(visit.slot,door.style),residenceSlot:visit.slot,locked:false,items:[],residents:[]});
     begin(graph,start,true,undefined,preview).catch(e=>{if(e.name!=='AbortError')announce(e.message);});
     return;
    }
    await enterWalking(scene,{quarter:at.quarter,spawn:[at.x,1.7,at.z],yaw:at.yaw,onEntered(){
     walker.pitch=at.pitch||0;
     (parent?begin(parent,visit.id,true,undefined,undefined,undefined,{graph,start,point:preview}):begin(graph,start,true,undefined,preview)).catch(e=>{if(e.name!=='AbortError')announce(e.message);});
    }});
   }});
  if(result.error||result.problem)throw Error(result.error||result.problem);
  const bar=document.getElementById('dev-test-banner');
  for(const old of bar.querySelectorAll('[data-chance-control]'))old.remove();
  const controls=[['Restart Encounter',()=>playtest(graph,start,preview,parent)],['Stop Playtest',()=>{stop(true);root.VoidDevTest.exit();}]];
  if(graph.item)controls.push(['Expire test keycard',()=>{
   if(!running?.private||!running.holds){announce('Collect the test keycard first.');return;}
   running.expiresAt=0;announce('Test keycard expired.');
  }]);
  for(const [name,action] of controls){
   const b=document.createElement('button');b.type='button';b.dataset.chanceControl='';b.textContent=name;b.onclick=action;bar.append(b);
  }
 }
 let catalog=null,refreshAt=0,checking=false,lastUser;
 const nextCheck=new Map(),startEvents=new Map(),nearby=new Set(),nearEvents=new Map();
 const results=new Map();
 let catalogError='';
 function hasCampaignAccount(user){return !!user&&(!user.isAnonymous||!!root.VoidAccount.handle);}
 // null is campaign play, false is a forced test, and a Map belongs to one Play As Admin run.
 function encounterSession(){return root.VoidDevTest?.active?(root.VoidDevTest.adminEncounters||false):null;}
 function adminSnapshot(graph,session){
  const c=graph.conditions,t=c.startTrigger||{},flags={},missions={};
  const story=state.story?.flags||{};
  for(const key of ['gameMin',...(c.requiredFlags||[]),t.target,t.target&&'gc_'+t.target.slice(0,60)])if(key&&Object.hasOwn(story,key))flags[key]=story[key];
  for(const id of c.blockedMissions||[]){const m=state.universe?.missions?.[id];if(m)missions[id]={acquired:!!m.acquired,completed:!!m.completed};}
  if(c.blockNia&&state.universe?.missions?.['m014-two-deliveries'])missions['m014-two-deliveries']=state.universe.missions['m014-two-deliveries'];
  if(t.target&&state.universe?.missions?.[t.target])missions[t.target]={completed:state.universe.missions[t.target].completed===true};
  const completed=(c.excludedEncounters||[]).filter(id=>session.get(id)?.finished);
  return {history:session.get(graph.id)||{},flags,missions,completed};
 }
 function position(){
  if(typeof walker==='undefined'||!walker||typeof walkingLocation==='undefined'||!walkingLocation)return null;
  const loc=walkingLocation;
  const scene=loc.id==='planet-low-quay'?loc.id:loc.id==='neochinatown'&&loc.area==='interior'?'darknet-district':loc.area==='street'?'sacramento':loc.id;
  return {scene,quarter:loc.quarter,area:loc.area,x:walker.x,z:walker.z};
 }
 // Sample every walking frame, even while another interaction suppresses network polling.
 let clubStay=null;
 function trackClub(w){
  const venue=typeof walkingLocation!=='undefined'&&walkingLocation?.id==='planet-low-quay'&&w&&root.VoidLowQuayClub?.venueAt(w.x,w.z);
  if(!venue){clubStay=null;return;}
  if(clubStay?.venue!==venue||clubStay.location!==walkingLocation)
   clubStay={venue,location:walkingLocation,since:performance.now(),id:crypto.randomUUID(),rolled:new Set()};
 }
 function niaPending(c){
  const m=c.blockNia&&state.universe?.missions?.['m014-two-deliveries'];
  return m?.acquired&&!m.completed&&!m.objectives?.nia;
 }
 function clubStatus(graph){
  const c=graph.conditions;
  if(!c.club)return '';
  if(clubStay?.venue.key!==c.club)return 'Outside the nightclub.';
  if(niaPending(c))return 'Visit Nia first.';
  if(c.oncePerEntry&&clubStay.rolled.has(graph.id))return 'Already rolled on this visit.';
  if(performance.now()-clubStay.since<c.dwellSeconds*1000)return 'Waiting for continuous time inside the nightclub.';
  if(!root.VoidCherryByte?.live?.available()||root.VoidAudio?.voiceStatus?.active)return 'Waiting for Cherry or another conversation.';
  return '';
 }
 function clubVisit(c){
  if(c.club&&clubStay)return {id:clubStay.id,seconds:(performance.now()-clubStay.since)/1000};
 }
 function diagnostic(graph){
  const p=position(),c=graph.conditions,at=graph.playtest,user=root.VoidAccount?.user;
  const distance=p?Math.hypot(p.x-at.x,p.z-at.z):null;
  const reason=!hasCampaignAccount(user)?'Sign in or register a District handle for published encounters.':
   encounterSession()===false?'Private developer session. Published campaign checks are paused.':
   running?(running.graph.id===graph.id?(running.cast?.size?'Encounter running.':'Encounter accepted. Loading the cast.'):'Another encounter is running.'):
   typeof mode==='undefined'||mode!=='walking'||!p?'Waiting for on-foot campaign play.':
   !graph.enabled?'Encounter disabled.':
   (c.blockedMissions||[]).some(id=>{const m=state.universe?.missions?.[id];return m?.acquired&&!m.completed;})?'A blocking mission is active.':
   !root.VoidChanceEncounter.matchesScene(graph.cast?at:{quarter:c.quarter},walkingLocation)?'Outside the published scene or quarter.':
   clubStatus(graph)?clubStatus(graph):
   distance>c.radius?'Outside the activation radius.':catalogError||(!catalog?'Waiting for the published catalog.':!catalog.some(g=>g.id===graph.id)?'Waiting for this publication in the game catalog.':'Inside the published activation area.');
  const trigger=c.startTrigger||{},key=graph.id+'/near/'+trigger.target+'/'+trigger.distance;
  const pulse=trigger.kind==='near'?nearEvents.get(key):startEvents.get(trigger.kind+'/'+(trigger.target||''));
  const session=encounterSession();
  return {position:p,distance,reason,clubVisit:clubVisit(c),adminSession:session?adminSnapshot(graph,session):undefined,ready:reason==='Inside the published activation area.',last:results.get(graph.id)||'',next:Math.max(nextCheck.get(graph.id)||0,nextCheck.get(graph.id+'/retry')||0),
   startEvent:pulse?.token!==nextCheck.get(graph.id+'/event/'+trigger.kind+'/'+(trigger.target||''))?pulse:undefined};
 }
 function refreshPublication(){refreshAt=0;roomRefreshAt=0;}
 root.addEventListener('storage',event=>{if(event.key==='chance-publication-updated')refreshPublication();});
 root.addEventListener('focus',refreshPublication);
 let eventUser,eventSession,lastSession;
 function recordStartEvent(kind,target){
  const user=root.VoidAccount?.user;
  const session=encounterSession();
  if(!hasCampaignAccount(user)||session===false||occupied())return;
  if(eventUser!==user.uid||eventSession!==session){startEvents.clear();eventUser=user.uid;eventSession=session;}
  startEvents.set(kind+'/'+(target||''),{kind,target,token:crypto.randomUUID()});
 }
 root.addEventListener('void-place',({detail})=>{
  for(const id of detail.entered)recordStartEvent('place',id);
  for(const id of detail.left)recordStartEvent('leave',id);
 });
 async function opportunities(){
  const user=root.VoidAccount?.user;
  const session=encounterSession(),current=()=>root.VoidAccount?.user?.uid===user?.uid&&encounterSession()===session;
  if(lastUser!==user?.uid||lastSession!==session){
   if(running&&(!running.private||running.adminHistory))stop();
   if(lastUser!==user?.uid&&lastSession===session&&session)session.clear();
   if(roomRun||roomPending){leaveRoom();root.VoidTeaDuo?.cancelVisit?.();}
   clubStay=null;quietUntil=0;catalog=null;nextCheck.clear();results.clear();nearby.clear();nearEvents.clear();refreshAt=0;catalogError='';
   if(eventUser!==user?.uid||eventSession!==session){startEvents.clear();eventUser=user?.uid;eventSession=session;}
   lastUser=user?.uid;lastSession=session;
  }
  trackClub(typeof walker==='undefined'?null:walker);
  if(checking||blocked()||session===false||!hasCampaignAccount(user)||typeof mode==='undefined'||mode!=='walking')return;
  const inside=walkingLocation?.part==='flat';

  checking=true;
  try{
   const now=Date.now();
   if(now>=refreshAt){
    refreshAt=now+60000;
    const previous=new Map((catalog||[]).map(g=>[g.id,JSON.stringify([g.conditions,g.playtest,g.enabled])]));
    try{
     const incoming=(await root.VoidNetwork.request('chance-encounters')).encounters;
     if(!current())return;
     for(const g of incoming)if(previous.get(g.id)!==JSON.stringify([g.conditions,g.playtest,g.enabled])){
      nextCheck.delete(g.id);nextCheck.delete(g.id+'/retry');results.delete(g.id);
      nearby.delete(g.id+'/inside');
     }
     catalog=incoming;catalogError='';root.VoidCherryByte?.configure(incoming.find(g=>g.id==='cherry-byte')||null);if(root.VoidTeaDuo?.nearby)applyRoom(incoming);
    }catch(e){refreshAt=now+5000;catalogError='Catalog refresh failed: '+e.message;throw e;}
    if(catalog.some(g=>g.id==='street-tacos'&&g.nodes.some(n=>n.gathering&&!n.gathering.spectator))){
     const response=await fetch('void-runner/chance-encounter-street-tacos.json');
     if(response.ok){const seed=await response.json();catalog=catalog.map(g=>root.VoidChanceEncounter.upgradeStreetTacos(g,seed));}
    }
   }
   for(const graph of catalog||[]){
    if(graph.id==='tea-duo'||graph.id==='cherry-byte'&&!graph.independent)continue; // Resident controllers own these actors and triggers.
    if(!current()||blocked())return;
    const c=graph.conditions,p=graph.playtest;
    const trigger=c.startTrigger||{},visit=root.VoidChanceEncounter.isVisitTrigger(trigger.kind);
    // Poll the same moving TALK point as the Mission Editor, including visits outside the staging area.
    const nearKey=graph.id+'/near/'+trigger.target+'/'+trigger.distance;
    if(graph.enabled&&trigger.kind==='near'&&root.VoidLiveContent?.nearBlocked()===false){
     const distance=root.VoidLiveContent.giverDistance(trigger.target,walkingLocation,walker.x,walker.z);
     if(distance>trigger.distance)nearby.delete(nearKey);
     else if(!nearby.has(nearKey)){
      nearby.add(nearKey);nearEvents.set(nearKey,{kind:'near',target:trigger.target,token:crypto.randomUUID()});
     }
    }
    const stay=c.club&&clubStay;
    if(c.club&&clubStatus(graph))continue;
    const entryKey=graph.id+'/inside';
    if(c.oncePerEntry&&(!walker||!root.VoidChanceEncounter.matchesScene(p,walkingLocation)||Math.hypot(walker.x-p.x,walker.z-p.z)>c.radius))nearby.delete(entryKey);
    if((c.blockedMissions||[]).some(id=>{const m=state.universe?.missions?.[id];return m?.acquired&&!m.completed;})){results.set(graph.id,'A blocking mission is active.');continue;}
    if(!c.club&&c.oncePerEntry&&nearby.has(entryKey))continue;
    if(inside){
     if(session)continue;
     const home=root.VoidLiveContent?.current?.content?.characters?.[graph.residence?.character]?.residence;
     const target=home&&root.VoidApartments.residenceKey(home.door,home.slot);
     const location=graph.nodes.find(n=>n.kind==='location'),key=graph.id+'/resume';
     if(!location||!target||target!==walkingLocation.inst||now<(nextCheck.get(key)||0))continue;
     nextCheck.set(key,now+30000);
     const saved=await root.VoidConsumableGame.request('chance-encounters/resume',{id:graph.id,clientId});
     if(saved.active&&(!current()||blocked()||saved.target!==walkingLocation?.inst)){
      if(current())endLease({graph,token:saved.run,uid:user.uid});return;
     }
     if(saved.active&&saved.target===walkingLocation?.inst&&root.VoidAccount?.user?.uid===user.uid&&!root.VoidDevTest?.active)
      begin(graph,location.id,false,saved.run).catch(e=>{if(e.name!=='AbortError')console.warn('[Chance encounters]',e.message);});
     break;
    }
    if(!root.VoidChanceEncounter.matchesScene(graph.cast?p:{quarter:c.quarter},walkingLocation))continue;
    const pulse=trigger.kind==='near'?nearEvents.get(nearKey):visit&&startEvents.get(trigger.kind+'/'+(trigger.target||''));
    const usedKey=graph.id+'/event/'+trigger.kind+'/'+(trigger.target||''),pending=pulse&&pulse.token!==nextCheck.get(usedKey);
    if(!graph.enabled||!walker||Math.hypot(walker.x-p.x,walker.z-p.z)>c.radius||(!pending&&now<(nextCheck.get(graph.id)||0))||now<(nextCheck.get(graph.id+'/retry')||0))continue;
    let event;
    const body={id:graph.id,clientId,clubVisit:clubVisit(c),...(pending?{startEvent:pulse}:{}),position:position()};
    try{event=session?await VoidDevTools.request('developer/chance-encounters/opportunity',{...body,adminSession:{...adminSnapshot(graph,session),previous:c.afterEncounter?session.get(c.afterEncounter):undefined}}):
     await root.VoidConsumableGame.request('chance-encounters/opportunity',body);}
    catch(e){if(!current())return;results.set(graph.id,'Opportunity request failed: '+e.message);nextCheck.set(graph.id+'/retry',Date.now()+5000);continue;}
    if(!current())return;
    if(event.busy){quietUntil=Math.max(quietUntil,Math.min(Date.now()+15000,event.next*1000));clearPulses();return;}
    const stale=c.club&&(clubStay!==stay||clubStatus(graph));
    if(c.oncePerEntry&&event.rolled){
     if(c.club)stay.rolled.add(graph.id);else nearby.add(entryKey);
    }
    if(session&&event.history)session.set(graph.id,event.history);
    nextCheck.set(graph.id,event.next?event.next*1000:now+c.intervalSeconds*1000);
    results.set(graph.id,event.reason||(event.active?'Server accepted the encounter.':event.rolled?'Percentage roll missed.':'Server rejected the opportunity.'));
    if(pending&&user.uid===root.VoidAccount?.user?.uid){
     if(event.rolled)nextCheck.set(usedKey,pulse.token);
     else nextCheck.set(graph.id+'/retry',event.next?event.next*1000:now+5000);
    }
    if(!event.active)continue;
    if(stale||blocked()||!position()||!root.VoidChanceEncounter.matchesScene(graph.cast?p:{quarter:c.quarter},walkingLocation)||
       Math.hypot(walker.x-p.x,walker.z-p.z)>c.radius||
       (c.blockedMissions||[]).some(id=>{const m=state.universe?.missions?.[id];return m?.acquired&&!m.completed;})){
     if(!session)endLease({graph,token:event.run,uid:user.uid});
     return;
    }
    const start=event.stage==='collected'?'flat':event.stage==='dropped'?'drop':graph.start;
    begin(graph,start,!!session,event.run,undefined,session?.get?.(graph.id)).catch(e=>{if(e.name!=='AbortError'){results.set(graph.id,'Cast or encounter failed: '+e.message);console.warn('[Chance encounters]',e.message);}});break;
   }
  }catch(e){console.warn('[Chance encounters]',e.message);}finally{checking=false;}
 }
 setInterval(opportunities,2000);
 // This encounter uses two resident actors. The generic cast runner would spawn duplicates.
 let roomRefreshAt=0,roomRequest=null;
 function applyRoom(entries){root.VoidTeaDuo?.configure(entries.find(g=>g.id==='tea-duo'&&g.enabled)||null);roomRefreshAt=Date.now()+60000;}
 setInterval(()=>{
  const duo=root.VoidTeaDuo;if(!duo)return;
  if(duo.nearby&&Date.now()>=roomRefreshAt&&!roomRequest&&root.VoidNetwork){
   roomRefreshAt=Date.now()+5000;
   roomRequest=root.VoidNetwork.request('chance-encounters').then(data=>applyRoom(data.encounters)).catch(()=>{}).finally(()=>{roomRequest=null;});
  }
  duo.tick();
 },250);
 function journal(){
  if(!running?.node||!running.participating)return null;
  return {id:'encounter:'+running.graph.id,title:running.graph.name,type:'encounter',objective:running.node.name,objectives:[],completed:false,tracked:running.tracked};
 }
 function waypoint(){
  const run=running,loc=typeof walkingLocation!=='undefined'&&walkingLocation;
  if(!run?.tracked||!run.node||!loc)return null;
  if(run.graph.id==='no-strings'&&['walk','arrival'].includes(run.node?.id)){
   const guide=run.cast?.get('riva-lux')?.parent;
   if(guide&&!guide.isDisposed()&&guide.getScene()===root.VoidBabylon.scene)return {position:guide.position.asArray(),quarter:loc.quarter,key:'encounter:no-strings|riva',label:'Follow Riva',encounter:true};
   return null;
  }
  if(loc.id!=='neochinatown')return null;
  let position,quarter=run.graph.playtest.quarter;
  if(run.holds&&run.graph.residence){
   const a=address(run);
   if(loc.part==='hall'||loc.part==='flat'){
    const exit=loc.interactions.find(i=>i.id===(loc.part==='hall'?(loc.street===a.door.id?'hall-door-'+a.slot:'hall-exit'):'apt-exit'))?.position;
    position=loc.inst===a.target&&run.lace&&!run.ending?run.lace.parent.position.asArray():exit;
   }else{position=[a.door.x,1,a.door.z];quarter=a.door.quarter;}
  }else if(run.node?.kind==='item'){
   const drop=run.dropPosition||run.graph.dropPosition;if(drop)position=[drop.x,.1,drop.z];
  }else if(run.actor)position=run.actor.parent.position.asArray();
  else position=[run.graph.playtest.x,1,run.graph.playtest.z];
  return position?{position,quarter,key:'encounter:'+run.graph.id+'|'+run.node.id,label:run.node.name,encounter:true}:null;
 }
  root.VoidEncounterGame={enterRoom,leaveRoom,marketHosts:()=>running?.participating&&typeof walker!=='undefined'&&walker?[...running.cast].filter(([,f])=>f.parent&&Math.hypot(f.parent.position.x-walker.x,f.parent.position.z-walker.z)<4).map(([id])=>id):[],get active(){return !!running||!!roomRun||!!roomPending;},get tacoDialogue(){return running?.graph?.id==='street-tacos'&&!!(running.tacoConversation||running.castTransition||running.castRoom);},diagnostic,refreshPublication,recordStartEvent,playtest,stop,journal,waypoint,prepareApartment,prepareVisitRoom:def=>running?.graph.id==='no-strings'?undefined:running?.prepareVisitRoom?.(def),setTracked(value){if(running?.participating)running.tracked=value;},playerStep(w){
   trackClub(w);
   const view=running?.castView;
   if(view&&view.w===w&&walkingLocation===view.scene&&!view.head.isDisposed()){
    view.head.computeWorldMatrix(true);
    const eye=view.head.getAbsolutePosition();
    if(view.followBed){w.x=eye.x;w.y=eye.y+.06;w.z=eye.z;return true;}
    view.reference??=eye.clone();
    for(const axis of ['x','y','z'])w[axis]=view.anchor[axis]+Math.max(-.18,Math.min(.18,eye[axis]-view.reference[axis]));
    return true;
   }
   const pov=running?.pov;if(!pov||pov.w!==w||walkingLocation?.inst!==pov.inst||pov.head.isDisposed())return false;
   pov.head.computeWorldMatrix(true);const eye=pov.head.getAbsolutePosition();w.x=eye.x;w.y=eye.y+.06;w.z=eye.z;return true;
  },hidesResident:id=>running?.graph.residence?.character===id,get privateSession(){return document.getElementById('dev-test-banner')?.dataset.kind==='encounter';},
  testAccess(target){if(!running?.private||!root.VoidDevTest.active||!running.holds||performance.now()>=running.expiresAt)return false;const a=address(running);return target===a.target||target===a.door.id;}};
})(globalThis);
