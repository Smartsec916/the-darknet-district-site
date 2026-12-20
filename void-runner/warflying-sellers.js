/* Street and station offers for the optional device app. Bracketed directions are for voice production. */
(function(root){
 'use strict';
 const PRICE=25,APP='warflying';
 // The Low Quay seller waits at the foot of the stairs out of the station (the owner, 8 Dec 2026: "I want them at the bottom of those stairs"; the stairs: x -14..-3,
 // z 300..318). FIRST: his first pitch is certain and needs no walking time, and he steps up from further away ("100% ... the first time, and increase the distance").
 // After that first pitch (story.flags.warflyingQuayOffered) the ordinary rules apply: the approach clock and NEAR.
 const STATION=[-9,296],NEAR=6,FIRST=12;
 const pitch=[
  "[casually] Hey, runner. You ever look up at those advertising screens and wonder what it'd be like to see your own name up there?",
  "[enthusiastically] The WarFlying Leadership Board. Five names. Five of the coolest runners out there. And there's absolutely no reason one of them couldn't be yours.",
  "[confidently] All you need is the WarFlying Scanning Unit app. Install it on your device, activate it while you're flying, and start collecting signals. Every new discovery earns you a point.",
  "[chuckles] Imagine walking through NeoChinatown and seeing your handle up on those big screens. Hearing people talk about you on the radio.",
  "[excited] And the best part? Reach number one and you'll earn credits. That's right. Get paid for being cool.",
  "[playfully] Anyone can buy a fancy ship. But recognition? You've gotta earn that.",
  "[persuasively] So, what do you say? Ready to make a name for yourself?"
 ];
 const decline="[teasing] What, afraid of a little competition? No worries. Somebody else will take that number one spot.";
 const bought="[excited] Now we're talking! Get out there, collect those signals, and knock that smug bastard off the top of the board. I'll be looking for your name up there!";
 const installed=s=>String(s.story.flags.deviceApps||'').split(',').includes(APP);
 function completedMain(s,numbers){
  return Object.keys(numbers).map(Number).filter(n=>s.universe?.missions?.[numbers[n]]?.completed||s.story.flags['br_'+numbers[n]]===true);
 }
 function milestone(s,numbers){
  const done=completedMain(s,numbers);
  return done.includes(2)?Math.max(...done):0;
 }
 function lookoutDue(s,numbers){
  const flags=s.story.flags;
  if(flags.rangeLookout)return false;
  const done=completedMain(s,numbers);
  if(!done.includes(2))return false;
  const first=flags.warflyingCityFirstOfferCount;
  if(Number.isInteger(first))return done.length>first&&(done.length-first)%2===1;
  // Existing saves can predate the first-offer marker.
  if(Number.isInteger(flags.warflyingSellerDeclinedCount))return done.length>flags.warflyingSellerDeclinedCount;
  return done.includes(3)&&(installed(s)||!!flags.adminWarFlyingKnown||!!flags.warflyingSellerMission);
 }
 function cityOfferDue(s,numbers){
  const done=completedMain(s,numbers),flags=s.story.flags;
  if(!done.includes(2)||lookoutDue(s,numbers)||flags.rangeLookoutCityCount===done.length)return false;
  if(Number.isInteger(flags.warflyingSellerDeclinedCount))return done.length>flags.warflyingSellerDeclinedCount;
  return Math.max(...done)>(Number(flags.warflyingSellerMission)||0);
 }
 function purchase(s,D){
  if(installed(s))return 'owned';
  if(!Number.isFinite(s.credits)||s.credits<PRICE)return 'credits';
  const device=D.restore(s.story.flags),apps=D.install(device,APP);
  if(!apps)return 'storage';
  device.apps=apps;D.write(s.story.flags,device);s.credits-=PRICE;return 'purchased';
 }
 function approachClock(){
  let previousLocation=null,previousCount=-1,walkingSeconds=0,origin=null,last=null;
  return function update(location,count,blocked,player,dt){
   const distance=player&&last?Math.hypot(player.x-last[0],player.z-last[1]):0;
   if(blocked||!player||distance>4||previousLocation!==location||previousCount!==count){
    walkingSeconds=0;origin=player&&[player.x,player.z];
   }else if(distance>.001)walkingSeconds+=Math.min(.25,Math.max(0,dt));
   last=player&&[player.x,player.z];
   previousLocation=location;previousCount=count;
   return walkingSeconds>=45&&origin&&Math.hypot(player.x-origin[0],player.z-origin[1])>=15;
  };
 }
 const api={PRICE,STATION,NEAR,FIRST,pitch,decline,bought,milestone,purchase,cityOfferDue,lookoutDue,completedMain,approachClock};
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
 root.VoidWarFlyingSellers=api;
 const updateClock=approachClock();
 let ready=false;
 api.canApproach=()=>ready&&!root.VoidEncounterGame?.active&&!(typeof speech!=='undefined'&&speech);
 root.addEventListener?.('void-encounter-journal',()=>{ready=false;updateClock(null,-1,true,null,0);});
 let cast=null;
 api.approaching=()=>!!cast?.armed&&(cast.id==='city'||cast.approaching)||api.canApproach()&&typeof walkingLocation!=='undefined'&&walkingLocation?.area==='street'&&!installed(state)&&cityOfferDue(state,root.VoidMainStory.NUMBERS);
 function remove(){if(!cast)return;cast.disposed=true;cast.node?.dispose();cast.model?.dispose();cast=null;}
 function begin(id,scene,location,point){
  const a={id,scene,location,x:point[0],z:point[1],armed:true,disposed:false,retry:0};cast=a;return a;
 }
 async function load(a){
  a.loading=true;
  try{
   const model=await root.VoidAssets.loadContainer({src:'assets/models/warflying/'+a.id+'.vrpak'},a.scene);
   if(a.disposed){model.dispose();return;}
   a.model=model;a.node=new BABYLON.TransformNode('warflying-seller-'+a.id,a.scene);
   const instance=model.instantiateModelsToScene(n=>'warflying-'+a.id+'-'+n,false);
   instance.rootNodes.forEach(n=>n.parent=a.node);root.VoidAssets.ownInstance(instance,a.node);
   a.walk=instance.animationGroups.find(g=>g.name.endsWith('Walking'));
   // Both sellers have only running and walking clips. Keep their rig's planted
   // lower body for conversation and use the relaxed arms from the walk.
   a.stance=(a.node.getChildTransformNodes?.()||[]).filter(n=>n.rotationQuaternion&&
    /:(Hips|(Left|Right)(UpLeg|Leg|Foot|ToeBase))$/.test(n.name))
    .map(n=>({n,q:n.rotationQuaternion.clone(),p:n.position.clone()}));
   a.walk?.start(true);stand(a);
   a.node.metadata={npc:true,character:'warflying-seller-'+a.id};
   a.node.position.set(a.x,0,a.z);
  }catch(e){a.node?.dispose();a.model?.dispose();a.node=null;a.model=null;a.retry=performance.now()+15000;}
  finally{a.loading=false;}
 }
 function stand(a){
  if(!a?.walk?.isPlaying)return;
  a.walk.goToFrame(a.walk.from);a.walk.pause();
  for(const {n,q,p} of a.stance){n.rotationQuaternion.copyFrom(q);n.position.copyFrom(p);}
 }
 function offer(a){
  stand(a);
  const who='warflying-seller-'+a.id;
  characters[who]={name:'WarFlying salesperson',role:'WARFLYING SCANNING UNIT'};
  const line=s=>({who,actor:a.node,text:s.replace(/^\[[^\]]+\]\s*/,'')});
  const flags=state.story.flags;
  if(a.id==='city'&&!Number.isInteger(flags.warflyingCityFirstOfferCount)){flags.warflyingCityFirstOfferCount=completedMain(state,root.VoidMainStory.NUMBERS).length;save();}
  if(a.id==='quay'&&!flags.warflyingQuayOffered){flags.warflyingQuayOffered=true;save();}
  if(!flags.adminWarFlyingKnown){flags.adminWarFlyingKnown=true;save();}
  const finish=s=>talk('',[line(s)],()=>{
   resumeWalking();
   root.VoidAdminWarFlying?.finishSeller(flags);
  },'CONTINUE','WarFlying');
  a.armed=false;
  root.VoidFactionAsk(pitch.map(line),[
   {label:'BUY APP · 25 CREDITS',run(){
    const result=purchase(state,root.VoidDeviceV1);
    if(result==='purchased'){
     const cached=root.VoidPersonalDevice?.device;if(cached)cached.apps=root.VoidDeviceV1.restore(state.story.flags).apps;
    }
    save();finish(({purchased:bought,credits:'You need 25 credits.',storage:'Your device needs more free storage.',owned:'You already have the app.'})[result]);
   }},
   {label:'NO THANKS',quiet:true,run(){
    if(a.id==='city')state.story.flags.warflyingSellerDeclinedCount=completedMain(state,root.VoidMainStory.NUMBERS).length;
    save();finish(decline);
   }}
  ],'WarFlying Scanning Unit · 25 credits');
 }
 function approachPoint(location){
  for(const [dx,dz] of [[5,0],[-5,0],[0,5],[0,-5],[3,3],[-3,-3]]){
   if([1,.75,.5,.25].every(k=>!VoidExplorer.blocked(walker.x+dx*k,walker.z+dz*k,location)))return [walker.x+dx,walker.z+dz];
  }
  return null;
 }
 api.tick=function(dt){
  const loc=typeof walkingLocation==='undefined'?null:walkingLocation;
  const player=typeof walker==='undefined'?null:walker;
  const count=typeof state!=='undefined'&&state?.story?.flags&&root.VoidMainStory?completedMain(state,root.VoidMainStory.NUMBERS).length:-1;
  const blocked=!loc||mode!=='walking'||document.hidden||root.VoidEncounterGame?.active||
   root.VoidDistrict?.busy||root.VoidGateTransit?.busy||root.VoidMilkedGate?.busy||root.VoidGraphics?.busy||
   root.VoidPersonalDevice?.isOpen||(typeof speech!=='undefined'&&speech)||document.querySelector('dialog[open]');
  const alley=root.VoidAlley?.ALLEY;
  const districtAlley=loc?.id==='neochinatown'&&alley&&player&&player.x>=alley.x0&&player.x<=alley.x1&&player.z>=alley.south-1&&player.z<=alley.north+1;
  ready=updateClock(loc,count,blocked||districtAlley||(loc?.id==='neochinatown'&&loc.area!=='street'),player,dt);
  if(typeof state!=='undefined'&&state?.story?.flags?.adminWarFlyingKnown)root.VoidAdminWarFlying?.sync(state.story.flags);
  if(typeof walkingLocation==='undefined'||!walkingLocation||!root.VoidBabylon?.scene){remove();return;}
  if(typeof state==='undefined'||!state?.story?.flags){remove();return;}
  const location=walkingLocation,scene=root.VoidBabylon.scene;
  if(cast&&(cast.location!==location||cast.scene!==scene||scene.isDisposed))remove();
  // Keep the same actor through the menu and the final line, even after purchase.
  if(cast?.node&&typeof speech!=='undefined'&&speech?.lines?.some(line=>line.actor===cast.node)){stand(cast);return;}
  if(installed(state)){remove();return;}
  if(blocked){stand(cast);return;}
  if(!walker)return;
  if(location.id!=='neochinatown'&&location.id!=='planet-low-quay'){remove();return;}
  const quay=location.id==='planet-low-quay';
  const quayFirst=quay&&!state.story.flags.warflyingQuayOffered;
  if(!quayFirst&&!api.canApproach()){if(cast?.armed)remove();return;}
  if(!quay&&(location.area!=='street'||!cityOfferDue(state,root.VoidMainStory.NUMBERS))){remove();return;}
  if(!cast){
   const start=quay?STATION:approachPoint(location);
   if(!start)return;
   begin(quay?'quay':'city',scene,location,start);
  }
  const a=cast,d=Math.hypot(walker.x-a.x,walker.z-a.z);
  if(!a.node){if(d<45&&!a.loading&&performance.now()>=a.retry)load(a);return;}
  if(d>7)a.armed=true;
  const inStation=walker.x>=-15&&walker.x<=3&&walker.z>249&&walker.z<299;
  const approach=a.armed&&(!quay||inStation&&d<(quayFirst?FIRST:NEAR));
  a.approaching=approach;
  if(approach&&root.VoidMonkInvitations?.firstApproach(state,root.VoidMainStory.NUMBERS))save();
  const home=quay?STATION:[a.x,a.z];
  const tx=approach?walker.x:home[0],tz=approach?walker.z:home[1];
  const dx=tx-a.x,dz=tz-a.z,dist=Math.hypot(dx,dz);
  const step=Math.min(Math.max(0,dt)*1.45,Math.max(0,dist-(approach?1.8:0)));
  let moving=false;
  if(step>.001){
   const x=a.x+step*dx/dist,z=a.z+step*dz/dist;
   if(!VoidExplorer.blocked(x,z,location)&&(!quay||(x>=-15&&x<=3&&z>249&&z<299))){
    a.x=x;a.z=z;a.node.position.set(x,0,z);moving=true;
   }
  }
  if(moving||approach)a.node.rotation.y=Math.atan2(dx,dz);
  if(moving&&!a.walk?.isPlaying)a.walk?.play(true);else if(!moving)stand(a);
  if(approach&&d<2.4&&root.VoidFactionAsk&&!root.VoidExplorer.blocked((walker.x+a.x)/2,(walker.z+a.z)/2,location))offer(a);
 };
})(globalThis);
