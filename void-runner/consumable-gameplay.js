// The authoritative inventory and timestamps belong to the existing shop API.
(function(root){
 'use strict';
 let uid=null,active=[],data=null,offset=0,scene=null,audio=null,retryAt=0,revision=0,lastPoll=0,pending=null;
 let clockSession=null;
 const inCampaign=()=>!root.VoidDevTest?.active&&typeof mode!=='undefined'&&['walking','walking-info','play','dock','preparing-flight','preparing'].includes(mode);
 const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
 const settingsKey='void-runner-consumable-accessibility';
 const defaults=()=>({motion:!reduced(),distortion:!reduced(),flashing:false,visual:reduced()?0.35:1,audio:1});
 function preferences(){try{return {...defaults(),...JSON.parse(localStorage.getItem(settingsKey)||'{}')};}catch{return defaults();}}
 let prefs=preferences();
 function setPreference(key,value){if(!Object.hasOwn(defaults(),key))return;prefs[key]=['visual','audio'].includes(key)?([0,.35,.65,1].includes(Number(value))?Number(value):1):!!value;sampledRows=null;try{localStorage.setItem(settingsKey,JSON.stringify(prefs));}catch{}}
 function now(){return Date.now()/1000+offset;}
 async function request(path,body){
  const user=root.VoidAccount?.user;
  const encounterAccess=root.VoidAccount?.handle&&(path.startsWith('chance-encounters/')||['residency','keycards/access','shop/state','keycards/move'].includes(path));
  if(!user||(user.isAnonymous&&!encounterAccess))throw Error('Sign in with a District account.');
  if(!root.VoidDevTest?.active && typeof state!=='undefined' && root.VoidClock &&
     ['shop/state','shop/purchase','keycards/access','keycards/move','keycards/reward'].includes(path)){
   const pulse=path==='shop/state'&&inCampaign()&&!document.hidden;
   path+=(pulse?'?connectedSession='+(clockSession??=crypto.randomUUID())+'&':'?')+'gameMinute='+root.VoidClock.minutes(state);
  }
  const id=user.uid;let token=await user.getIdToken();
  const call=()=>{if(root.VoidAccount?.user?.uid!==id)throw Error('Account changed.');return root.VoidNetwork.request(path,{token,body,scope:id+':shop'});};
  try{return await call();}catch(e){if(e.status!==401)throw e;token=await user.getIdToken(true);return call();}
 }
 let tutorialFor=null;
 function notify(text){if(typeof announce==='function')announce(text);}
 function checkTutorial(bag,who){
  if(!bag.needsInventoryTutorial||tutorialFor===who||document.hidden)return;
  tutorialFor=who;
  request('shop/inventory-tutorial',{}).then(result=>{
   if(result.show&&root.VoidAccount?.user?.uid===who)notify('ITEM ADDED TO INVENTORY · Your item has been placed in your inventory. Press L and open the Inventory App to view or use it.');
  }).catch(()=>{}).finally(()=>{if(tutorialFor===who)tutorialFor=null;});
 }
 function refresh(){
  const who=root.VoidAccount?.user?.uid;if(!who)return Promise.resolve(null);
  if(pending?.uid===who)return pending.work;
  const v=++revision;
  const work=request('shop/state').then(d=>{if(who===root.VoidAccount?.user?.uid&&v===revision){uid=who;active=d.active||[];data=d;offset=d.now-Date.now()/1000;lastPoll=Date.now();checkTutorial(d,who);}return d;}).finally(()=>{if(pending?.work===work)pending=null;});
  pending={work,uid:who};return work;
 }
 const expirations=new Map();
 let sounds;
 let sampledRows,sampledTick,sampledFrame;
 function currentFrame(){
  const t=now(),tick=Math.floor(t*60);
  if(sampledRows!==active||sampledTick!==tick){sampledRows=active;sampledTick=tick;sampledFrame=root.VoidConsumableRenderer.sample(active,t,prefs);}
  return sampledFrame;
 }
 function loop(){
  const who=root.VoidAccount?.user?.uid;
  if(who!==uid){expirations.clear();sounds?.stopAll();uid=who;active=[];data=null;lastPoll=0;retryAt=0;revision++;pending=null;}
  if(!inCampaign()||document.hidden)clockSession=null;
  const interval=data?.connectedClockActive&&inCampaign()?15000:60000;
  if(who&&root.VoidAccount.profileReady&&!document.hidden&&Date.now()>retryAt&&Date.now()-lastPoll>interval){
   retryAt=Date.now()+15000;refresh().catch(()=>{});
  }
  const time=now();
  for(const row of active)if(row.until>time)expirations.set(row.item,{until:row.until,name:row.definition.name});
  for(const [id,end] of expirations)if(time>=end.until){expirations.delete(id);notify(end.name.toUpperCase()+' — Effect expired.');}
  if(root.VoidAudio?.ready&&prefs.audio>0){sounds??=root.VoidConsumableAudio.cues((src,loop)=>{const player=root.VoidConsumableAudio.playAsset(src,loop);if(player)player.volume=.45*prefs.audio;return player;});sounds.tick(active,now());}
  else sounds?.stopAll();
  const world=root.VoidBabylon?.scene;
  if(active.length&&world&&world!==scene){scene=world;root.VoidConsumableRenderer.attach(scene,()=>{
    if(!active.length)return null;return {frame:currentFrame(),limits:prefs,time:now()%8192};
   });}
  const frame=currentFrame(),audible=[...frame.effects.keys()].some(k=>k.startsWith('audio'));
  if(audible&&root.VoidAudio?.ready){
   if(!audio)audio=root.VoidConsumableAudio.attachWorld(root.VoidAudio);
   audio?.apply(frame);
  }else if(audio){audio.dispose();audio=null;}
 }
 const api={request,refresh,now,get data(){return uid===root.VoidAccount?.user?.uid?data:null;},get preferences(){return {...prefs};},setPreference,
  modifier(stat){if(!active.length||uid!==root.VoidAccount?.user?.uid)return 0;const rule=root.VoidConsumableSpec.modifiers[stat];return rule?Math.max(rule.min,Math.min(rule.max,currentFrame().modifiers[stat]||0)):0;}};
 root.VoidConsumableGame=api;
 if(root.document){setInterval(loop,350);root.addEventListener('focus',()=>{lastPoll=0;});}
})(globalThis);
