/* Dax's licensed District actor. Its only movement source is the published NPC
   editor plan, or an isolated developer draft. Other clients use the same UTC
   clock and content, with a stationary hallway default when the plan is clear. */
(function(root){
 'use strict';
 const MODEL='npc-dax',FILE='assets/models/crowd/npc-dax.vrpak';
 const EYE=[.0294,1.5846,.0844,.0129]; // The V3 // Shadow camera in her left eye.
 function interest(save,settings,minutes){
  const flags=save?.story?.flags;
  if(!flags||!settings||!Number.isFinite(minutes))return null;
  const reputation=save.progression?.reputation?.civilian||0,missions=save.universe?.missions||{};
  const eligible=limit=>Number.isFinite(limit)&&limit>=0&&minutes>=limit;
  if(!flags.daxBountyContact&&eligible(settings.daxBountyPlayMinutes)&&reputation<=settings.daxBountyCivilianReputation&&
    (missions['illegal-run']?.completed||save.contract?.legal===false))return 'bounty';
  if(!flags.daxRecruitContact&&eligible(settings.daxRecruitPlayMinutes)&&reputation>=settings.daxRecruitCivilianReputation&&
    (missions['legal-run']?.completed||save.contract?.legal===true))return 'recruit';
  return null;
 }
 const socialLines={
  "greeting": [
    "Well, you look relatively intact. That's a promising start.",
    "Something you need, or am I suddenly the entertainment?",
    "Relax. I'm not here for you. At least, not today.",
    "You've got my attention. Let's see if that was a good investment.",
    "You don't look like a bounty. That's probably a compliment.",
    "Make yourself interesting. I've got a little time.",
    "I was enjoying the silence, but go ahead.",
    "You're either curious or looking for work. Which is it?",
    "You can stop staring. I charge extra for intimidation.",
    "Don't worry. I'm technically off the clock."
  ],
  "district": [
    "Good gear, decent intel, and fewer idiots than most establishments. Usually.",
    "Admin knows what I need, and Iris knows better than to ask why.",
    "I'm shopping for equipment and information. Both tend to keep me alive.",
    "You'd be surprised what people let slip when they think nobody's listening.",
    "This place has a habit of attracting people who know things they shouldn't.",
    "Admin's inventory is worth checking. His prices, occasionally less so.",
    "I like to know what's happening before everyone else starts panicking.",
    "I'm not here for the atmosphere, although I've certainly worked in worse places.",
    "A little maintenance, a little intelligence gathering. The glamorous life of a bounty hunter.",
    "Information gets stale faster than ammunition."
  ],
  "bounty": [
    "People call it bounty hunting. I prefer professionally resolving someone else's problems.",
    "Everyone thinks they're difficult to find until someone competent starts looking.",
    "The trick isn't finding people. It's understanding where they'll go when they're scared.",
    "I get paid to be right. Being charming is entirely optional.",
    "Some people collect credits. Some collect enemies. My clients tend to have both.",
    "It's a respectable profession, provided you don't ask too many moral questions.",
    "I don't need to be the toughest person in the room. Just the most prepared.",
    "People underestimate me. It's practically a supplemental income.",
    "The universe is a big place. Unfortunately for some people, it's not big enough.",
    "I don't particularly enjoy violence. I do appreciate efficiency."
  ],
  "equipment": [
    "Buy equipment you can trust. Looking expensive isn't the same as being useful.",
    "Cheap gear has a wonderful way of becoming expensive at the worst possible moment.",
    "If your equipment needs to impress someone, you've bought it for the wrong reason.",
    "I've seen people spend more on their jacket than their personal protection. Natural selection is fascinating.",
    "Admin understands quality. That's becoming an increasingly rare personality trait.",
    "Iris has an excellent eye for equipment. Probably several advantages over mine.",
    "I'd rather carry something reliable than something fashionable. Fortunately, I can manage both.",
    "Never fall in love with your equipment. It won't return the favor."
  ],
  "warflying": [
    "WarFlying? Thousands of people gathering intelligence for free because someone gave them a leaderboard. Brilliant, really.",
    "Every aspiring celebrity with a scanning app makes my job a little easier.",
    "They get credits and bragging rights. I get useful information. Everyone's happy. Well, almost everyone.",
    "Admin doesn't approve of WarFlying. I understand his reasons. I also have bills.",
    "People voluntarily upload information they don't fully understand. I simply make use of it.",
    "Funny how quickly people forget about privacy when there's a leaderboard involved.",
    "Some of my targets have been located thanks to enthusiastic amateurs. I should probably send them thank-you cards.",
    "The best intelligence network is one that doesn't realize it's an intelligence network."
  ],
  "theFunction": [
    "The Function likes control. I like getting paid. Occasionally, our interests overlap.",
    "A uniform doesn't automatically make someone competent. A lesson The Function seems determined to ignore.",
    "Corporations, governments, criminals. Different logos, remarkably similar behavior.",
    "I don't pledge allegiance to organizations. They tend to change their minds about loyalty.",
    "The Function knows a lot. Not nearly as much as it thinks it does.",
    "I prefer staying useful enough to be tolerated and independent enough to be inconvenient."
  ],
  "smallTalk": [
    "You seem curious. Try not to let that become a medical condition.",
    "You've got potential. Don't make me regret saying that.",
    "Confidence is attractive. Competence is considerably more useful.",
    "I actually don't mind talking to you. Don't let it go to your head.",
    "You ask better questions than most people. Admittedly, the competition isn't impressive.",
    "I like people who can think for themselves. Makes a refreshing change.",
    "You're growing on me. In a reasonably non-concerning way.",
    "You might actually survive out there.",
    "I could tell you a few stories, but some of the people involved are still alive.",
    "I've had worse company. Consider that high praise."
  ],
  "goodbye": [
    "Try to stay alive. I'd hate for this conversation to become sentimental.",
    "I've got things to do and people to disappoint.",
    "If you hear anything interesting, you know where to find me. Occasionally.",
    "Take care of yourself. It's cheaper than hiring someone else to.",
    "Stay interesting.",
    "I'll see you around. Preferably under friendly circumstances.",
    "Don't become a contract. I rather like you.",
    "Well, that was surprisingly tolerable.",
    "Good luck out there. Competence would be better, but luck will do.",
    "Until next time. Assuming neither of us makes any particularly unfortunate decisions."
  ]
 };
 const socialTopics={
  district:'Why come to the District?',
  bounty:'What’s bounty hunting like?',
  equipment:'What do you look for in gear?',
  warflying:'What do you think of WarFlying?',
  theFunction:'What do you make of The Function?',
  smallTalk:'Just making conversation.'
 };
 // Small talk and goodbyes grow warmer on the third and sixth visits. Every subject is open from the start.
 const rapportLines={
  smallTalk:[[0,2,8],[4,7,1,5,9],[3,6,9,1,5,4,7]],
  goodbye:[[1,3,5,2],[4,7,8,9],[6,0,7,4,2,9]]
 };
 function socialLine(flags,topic){
  const lines=socialLines[topic],tier=flags.daxEncounters>=6?2:flags.daxEncounters>=3?1:0;
  const indices=rapportLines[topic]?.[tier],key='daxDialogue_'+topic+(indices?tier:'');
  const next=Number.isSafeInteger(flags[key])&&flags[key]>=0?flags[key]:0;
  const length=indices?.length||lines.length,index=next%length;
  flags[key]=(index+1)%length;
  return lines[indices?indices[index]:index];
 }
 const pure={MODEL,FILE,EYE,interest,socialLines,socialTopics,socialLine};
 if(typeof module==='object'&&module.exports){module.exports=pure;return;}
 if(typeof document==='undefined')return;
 let fig=null,loading=null,missing=false,told=false,shownClip=null,eyeOn=false,sceneRef=null,observer=null;
 let encounter=null,seenVisit=false,nextLook=0,geometry=null,nextLoad=0;
 let clockOffset=0,previousPlan,readRoutine=null;
 const now=()=>Date.now()/1000+(root.VoidLiveContent?.draft&&root.VoidDevTest?.active?clockOffset:0);
 function previewAt(minute){
  const time=Date.now()/1000;
  clockOffset=Number.isFinite(minute)?Math.floor(time/86400)*86400+minute*60-time:0;
 }

 const interior=()=>{try{return typeof walkingLocation!=='undefined'&&walkingLocation?.id==='neochinatown'&&walkingLocation.area==='interior'&&typeof mode!=='undefined'&&['walking','dialogue','mission-log','pod-waking'].includes(mode);}catch{return false;}};
 function drop(){updateTalk(null);encounter=null;seenVisit=false;geometry=null;nextLook=0;if(observer&&sceneRef)try{sceneRef.onBeforeRenderObservable.remove(observer);}catch{}observer=null;if(fig){try{fig.ctrl?.dispose?.();fig.node.dispose();}catch{}}fig=null;shownClip=null;eyeOn=false;sceneRef=null;}
 async function ensure(scene){
  if(missing||loading||fig||Date.now()<nextLoad)return;const A=root.VoidAssets,C=root.VoidCrowd;if(!A||!C)return;
  loading=(async()=>{try{if(!A.container('crowd:'+MODEL))await A.load('crowd:'+MODEL,{src:FILE,background:true},scene);}catch(e){if(scene.isDisposed||root.VoidBabylon?.scene!==scene)return;
    if(!/HTTP (404|410)\b/.test(String(e))){nextLoad=Date.now()+15000;return;}missing=true;if(!told){told=true;console.info('[VOID//RUNNER] Dax is not on this machine: her licensed model (void-runner/'+FILE+') is published with the live site only. Nobody stands in for her.');}return;}
   if(scene.isDisposed||!interior()||root.VoidBabylon?.scene!==scene)return;
   const parent=new root.BABYLON.TransformNode('npc-dax',scene),made=A.instance('crowd:'+MODEL,parent);if(!made){parent.dispose();return;}
   parent.metadata={character:'dax',npc:true};made.metadata={...made.metadata,character:'dax',crowd:MODEL};
   fig={node:parent,made,ctrl:C.animate(made,MODEL,'idle')};sceneRef=scene;observer=scene.onBeforeRenderObservable.add(step);})().finally(()=>{loading=null;});}
 function transition(a,b){
  const N=root.VoidNeoChinatown,E=root.VoidNPCEscort;
  const world=p=>{const [x,z]=N.toWorld(p.x,p.z);return {x,z};};
  const start=world(a),end=world(b),solids=N.layout('interior').solids.filter(s=>s.position[1]-s.size[1]/2<1.6&&s.position[1]+s.size[1]/2>.1);
  const path=E.gridRoute(start,end,solids,{grid:.25,radius:.25});
  if(!path?.length||Math.hypot(path.at(-1).x-end.x,path.at(-1).z-end.z)>.02)return null;
  const {x,z}=N.door;
  return path.map(p=>({x:x-p.x,z:z+20-p.z}));
 }
 function editorState(){
  const R=root.VoidDaxEditorRoutine,X=root.VoidNPCPaths,N=root.VoidNeoChinatown;
  const raw=root.VoidLiveContent?.env?.npcPlans?.dax||null;
  if(!X||!N)return R.DEFAULT;
  if(!readRoutine||previousPlan!==raw){previousPlan=raw;readRoutine=R.timeline(raw,X,N.door,transition);}
  return readRoutine(now());
 }
 function surroundings(){
  if(!geometry){
   const solids=(walkingLocation.solids||[]).filter(s=>s.position&&s.size&&!s.open&&s.position[1]-s.size[1]/2<1.6&&s.position[1]+s.size[1]/2>.1);
   geometry={solids,rects:solids.map(s=>[s.position[0]-s.size[0]/2,s.position[0]+s.size[0]/2,s.position[2]-s.size[2]/2,s.position[2]+s.size[2]/2])};
  }
  return geometry;
 }
 const talkItem={id:'district-dax',character:'dax',action:'district-dax',label:'TALK TO DAX',position:[0,1.6,0],range:2.2,talk:true};
 let items=null;
 function updateTalk(list,p){
  if(items!==list){
   const i=items?.indexOf(talkItem)??-1;if(i>=0)items.splice(i,1);
   items=list;if(list&&!list.includes(talkItem))list.push(talkItem);
  }
  if(p){talkItem.position[0]=p.x;talkItem.position[2]=p.z;}
 }
 function rememberVisit(flags){
  if(seenVisit)return;
  seenVisit=true;
  flags.daxEncounters=Math.min(1000000,(Number(flags.daxEncounters)||0)+1);
  if(flags.daxEncounters>1)flags.daxRecognized=true;
 }
 function socialize(){
  const flags=state.story.flags;
  rememberVisit(flags);
  const line=topic=>{
   const original={who:'Dax',text:socialLine(flags,topic)};
   const edited=root.VoidMissionContent?.mapLine(root.VoidLiveContent?.env,original)||original;
   if(!root.VoidDevTest?.active)save();
   return {...edited,ambient:true,unvoiced:!root.VoidVoiceClips?.has('Dax',edited.text,true)};
  };
  const choices=Object.entries(socialTopics).map(([topic,label])=>({label,run:()=>menu(topic)}));
  choices.push({label:'Say goodbye.',leave:true,run:()=>talk('',[line('goodbye')],resumeWalking,'LEAVE','Dax')});
  function menu(topic){return root.talkChoice([line(topic)],choices,'Dax',{menu:true,cancel:resumeWalking});}
  return menu('greeting');
 }
 root.VoidInteractions?.register('district-dax',arg=>{if(!arg?.automatic)return socialize();});
 function contact(kind){
  const flags=state.story.flags;
  const key=kind==='bounty'?'daxBountyContact':'daxRecruitContact';
  flags[key]=true;
  // An authored meeting uses the Mission Editor's ordinary offer, costs, and accept/deny rules.
  const live=root.VoidLiveContent,mc=root.VoidMissionContent;
  if(live?.treesOn()&&mc?.treeWants(state,live.env,['dax'])){
   root.VoidInteractions?.handlers.get(talkItem.action)?.({item:talkItem,automatic:true});
  }
  try{announce(kind==='bounty'?'Dax checks your record on her V3.':'Dax signals you about a job.');if(!root.VoidDevTest?.active)save();}catch{}
 }
 function encounterPose(home){
  if(typeof walker==='undefined'||!walker||typeof state==='undefined'||!interior())return null;
  const time=performance.now(),p=fig.node.position,dist=Math.hypot(walker.x-p.x,walker.z-p.z);
  if(time>=nextLook&&mode==='walking'&&!document.hidden){
   nextLook=time+500;
   const awareness=root.VoidLiveContent?.env?.npcPlans?.dax?.awareness;
   const seen=root.VoidNPCAwareness?.notice({x:p.x,z:p.z,yaw:fig.node.rotation.y,tier:3,awareness},walker,surroundings().rects).seen;
   if(seen&&!seenVisit&&state.story?.flags){
    const flags=state.story.flags;rememberVisit(flags);
    if(flags.daxRecognized)announce('Dax gives you a nod of recognition.');
   }
   if(seen&&!encounter){
    const C=root.VoidClock;
    const settings=(typeof VoidDevTools!=='undefined'&&VoidDevTools.pending)||root.VoidBalance?.values;
    const kind=interest(state,settings,C.realMinutes(C.minutes(state)));
    if(kind)encounter={kind,returning:false,route:[],last:time,planAt:0};
   }
   if(encounter&&!encounter.returning&&(!seen&&dist>4||state.story?.flags?.podWakePending))encounter.returning=true;
  }
  const e=encounter;if(!e)return null;
  const dt=Math.min(.25,(time-e.last)/1000);e.last=time;
  if(mode!=='walking'||document.hidden)return {clip:'watch',yaw:fig.node.rotation.y,device:e.kind==='bounty'};
  if(!e.returning&&dist<=1.8&&!root.VoidNPCAwareness.blocked(p,walker,surroundings().rects)){
   contact(e.kind);e.returning=true;e.planAt=time+1800;e.route=[];
  }
  const target=e.returning?home:walker;
  if(e.returning&&Math.hypot(home.x-p.x,home.z-p.z)<.12){encounter=null;return null;}
  if(time>=e.planAt){
   e.planAt=time+900;
   e.route=root.VoidNPCEscort.gridRoute(p,target,surroundings().solids,{grid:.25,radius:.25})||[];
  }
  const leg=e.route[0];
  if(!leg)return {clip:'watch',yaw:Math.atan2(walker.x-p.x,walker.z-p.z),device:e.kind==='bounty'};
  const dx=leg.x-p.x,dz=leg.z-p.z,length=Math.hypot(dx,dz),k=length?Math.min(1,dt*1.3/length):1;
  p.x+=k*dx;p.z+=k*dz;if(k===1)e.route.shift();
  return {clip:'walk',yaw:Math.atan2(dx,dz),device:false};
 }
 function step(){
  if(!fig||fig.node.isDisposed()){drop();return;}const N=root.VoidNeoChinatown,s=editorState();
  fig.node.setEnabled(!!s.inside);if(!s.inside)return;
  const w=N.toWorld(s.x,s.z),f=N.toWorld(s.x+Math.sin(s.yaw),s.z+Math.cos(s.yaw));if(!fig.placed){fig.node.position.set(w[0],0,w[1]);fig.placed=true;}
  const pose=encounterPose({x:w[0],z:w[1]});
  if(!pose)fig.node.position.set(w[0],0,w[1]);
  updateTalk(interior()?walkingLocation.interactions:null,fig.node.position);
  // turn smoothly toward where the schedule faces her
  const want=pose?.yaw??Math.atan2(f[0]-w[0],f[1]-w[1]);let d=want-fig.node.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));fig.node.rotation.y+=d*Math.min(1,.12);
  const clip=pose?.clip||s.clip,device=pose?.device??s.device;
  if(clip!==shownClip){shownClip=clip;try{fig.ctrl.play(clip);}catch{}}
  if(device!==eyeOn){eyeOn=device;root.VoidStreetGear?.eye?.(fig.node,eyeOn,EYE);}}
 setInterval(()=>{const scene=root.VoidBabylon?.scene;if(fig&&(fig.node.isDisposed()||scene!==sceneRef||typeof walkingLocation!=='undefined'&&(walkingLocation?.id!=='neochinatown'||walkingLocation?.area!=='interior'))){drop();}
  if(!fig&&scene&&interior())ensure(scene);},1000);
 root.VoidDax={...pure,socialize,previewAt,get encounter(){return encounter?.kind||null;},get shown(){return !!fig&&fig.node.isEnabled();},get available(){return !missing;},get where(){return editorState();}};
})(typeof globalThis!=='undefined'?globalThis:this);
