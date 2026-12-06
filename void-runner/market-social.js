/* Patch's sidewalk pitch and optional observations of the player's active consumables. */
(function(root){
 'use strict';
 let banks=[],trip=null,nextCheck=0,nextTalk=0,account=null;
 const witness=new Map(),recent=new Map();
 const cfg=()=>root.VoidBalance?.values||{};
 const now=()=>Date.now()/1000;
 const busy=()=>typeof mode==='undefined'||mode!=='walking'||typeof speech!=='undefined'&&!!speech||
  !!root.VoidEncounterGame?.active||!!root.VoidCinematicPresentation?.active||!!root.VoidPersonalDevice?.isOpen||
  !!document.querySelector('dialog[open],#personal-device.open');
 function choose(speaker,stage,eligible=()=>true){
  const lines=banks.find(b=>b.speaker===speaker&&b.stage===stage)?.lines.filter(eligible)||[];
  if(!lines.length)return null;
  const key=speaker+'/'+stage,other=lines.filter(l=>l.id!==recent.get(key)),pool=other.length?other:lines;
  const line=pool[Math.floor(Math.random()*pool.length)];recent.set(key,line.id);
  const original={who:speaker,text:line.text};
  const edited=root.VoidMissionContent?.mapLine(root.VoidLiveContent?.env,original)||original;
  return {...edited,ambient:true,unvoiced:!root.VoidVoiceClips?.has(speaker,edited.text,true)};
 }
 function install(rows){banks=rows||[];}
 function nearby(){
  if(typeof walkingLocation==='undefined'||typeof walker==='undefined'||!walker)return [];
  return (walkingLocation?.interactions||[]).filter(i=>i.character&&i.position&&Math.hypot(i.position[0]-walker.x,i.position[2]-walker.z)<4).map(i=>{
   if(i.character==='tea-host')return i;
   const name=root.VoidLiveContent?.env?.characters?.[i.character]?.name||root.VoidVRCompanions?.get?.(i.character)?.name;
   return name==='Tao'||i.character==='Tao'?{...i,character:'tao'}:i;
  });
 }
 function consumed(id){
  witness.clear();for(const n of nearby())witness.set(n.character,{id,at:now()});
  if(root.VoidEncounterGame?.active)for(const who of root.VoidEncounterGame.marketHosts?.()||[])witness.set(who,{id,at:now()});
 }
 function reaction(speaker,encounter=false){
  const t=now();if(t<nextTalk||root.VoidAudio?.voiceStatus?.active)return false;
  const rows=(root.VoidConsumableGame?.data?.active||[]).filter(a=>a.until>root.VoidConsumableGame.now()&&a.definition.reaction&&(!encounter||a.definition.encounterAware));
  if(!rows.length)return false;
  const a=rows.at(-1),d=a.definition,observation=witness.get(speaker),seen=observation?.id===a.item&&Math.abs(observation.at-a.startedAt)<10;
  const familiar=typeof state!=='undefined'&&((speaker==='dax'&&state.story.flags.daxEncounters>=3)||(speaker==='sable-volt'&&state.story.flags.sableConversations>=3));
  if(Math.random()*100>=(encounter?cfg().marketEncounterChance??45:familiar?cfg().marketFamiliarChance??30:cfg().marketReactionChance??15))return false;
  let stage=encounter?'encounter':'social';
  if(speaker==='riva-lux')stage=seen&&['epic','legendary'].includes(d.rarity)?'premium':['energy','endurance'].includes(d.reaction)?'energy':'sensory';
  const line=choose(speaker,stage,l=>{
   if(/Ghost Grade/i.test(l.text)&&(!seen||d.rarity!=='legendary'))return false;
   if(/Black Label/i.test(l.text)&&(!seen||d.rarity!=='rare'))return false;
   if(/Patch|premium|expensive|merchandise|vending|black.market|Grid Fuel|cheap stuff|budget|corporate-approved/i.test(l.text)&&(!seen||!['rare','epic','legendary'].includes(d.rarity)))return false;
   if(/stamina|extra energy|energetic|endurance|enthusias|overclocked|upgraded hardware/i.test(l.text)&&!['energy','endurance'].includes(d.reaction))return false;
   if(/ambient lighting|atmosphere|music|arcade looks/i.test(l.text)&&!['sensory','relaxed','focus'].includes(d.reaction))return false;
   return true;
  });
  if(!line)return false;
  nextTalk=t+(encounter?cfg().marketEncounterCooldown??60:cfg().marketReactionCooldown??120);
  if(typeof announce==='function')announce((root.VoidStoryContent?.characters?.[speaker]?.name||speaker)+' · '+line.text);
  if(!line.unvoiced){
   const actor=root.VoidLipSync?.resolve?.(speaker),point=nearby().find(n=>n.character===speaker)?.position;
   const source=actor||root.VoidLiveContent?.speakerSource?.(speaker)||(point?{x:point[0],y:point[1],z:point[2]}:null);
   root.VoidAudio?.speakNearby(speaker,line.text,source,typeof walker!=='undefined'?walker:null);
  }
  return true;
 }
 function check(){
  const id=root.VoidAccount?.user?.uid||'guest';
  if(id!==account){account=id;witness.clear();nextTalk=0;trip=null;}
  if(now()<nextCheck||busy()||document.hidden)return;
  nextCheck=now()+12;if(!root.VoidConsumableGame?.data?.active?.length)return;
  for(const n of nearby())if(banks.some(g=>g.speaker===n.character&&g.stage==='social')){reaction(n.character);break;}
 }
 function route(from,to){const points=root.VoidNPCEscort?.walkRoute(from,to,'oldtown');return points?.length&&Math.hypot(points.at(-1).x-to.x,points.at(-1).z-to.z)<.25?points:null;}
 function returnHome(){
  if(!trip||trip.phase==='return')return;
  trip.route=trip.trace.slice().reverse();trip.phase='return';
 }
 function pitch(){
  if(!trip||busy()){returnHome();return;}
  const row=choose('patch',root.VoidNPCServices?.isCustomer?.()?'returning':'approach');
  if(!row){returnHome();return;}
  trip.phase='pitch';
  const leave=()=>{returnHome();if(typeof resumeWalking==='function')resumeWalking();};
  const decline=()=>{const bye=choose('patch','decline');returnHome();if(bye)talk('',[bye],leave,'LEAVE','Patch');else leave();};
  const browse=()=>{const sale=trip;if(sale)sale.phase='shop';resumeWalking();root.VoidCatalogShop.open('npc-patch');};
  root.talkChoice([row],[{label:'Show me what you have.',run:browse},{label:'What do you sell?',run:()=>root.talkChoice([choose('patch','explain')||row],[{label:'Browse products.',run:browse},{label:'Another time.',leave:true,run:decline}],'Patch',{menu:true,cancel:leave})},{label:'Another time.',leave:true,run:decline}],'Patch',{menu:true,cancel:leave});
 }
 function step(post,w,dt){
  if(!w||post.phase!=='sell'){trip=null;return post;}
  if(!trip){
   if(typeof state==='undefined'||!root.VoidNPCServices?.stocked?.('patch')||busy()||!banks.length)return post;
   const flags=state.story.flags,t=now(),dx=w.x-post.x,dz=w.z-post.z;
   // The alley opens east onto the west sidewalk. The opposite sidewalk lies beyond this strip.
   if(dx<1.6||dx>5||Math.abs(dz)>4.5||t<(flags.patchOfferAfter||0))return post;
   const norm=Math.hypot(dx,dz),goal={x:w.x-dx/norm*1.1,z:w.z-dz/norm*1.1},path=route(post,goal);
   if(!path)return post;
   flags.patchOfferAfter=Math.ceil(t+(cfg().marketPatchCooldown??300));if(!root.VoidDevTest?.active)save();
   trip={phase:'walk',x:post.x,z:post.z,yaw:post.yaw,trace:[{x:post.x,z:post.z}],route:[...path]};
  }
  const s=trip;
  if(s.phase==='walk'&&(busy()||Math.hypot(w.x-post.x,w.z-post.z)>8))returnHome();
  if(s.phase==='pitch'&&!speech||s.phase==='shop'&&!document.querySelector('dialog[open]'))returnHome();
  if(s.phase==='walk'||s.phase==='return'){
   const dest=s.route[0];
   if(dest){const dx=dest.x-s.x,dz=dest.z-s.z,len=Math.hypot(dx,dz),step=Math.min(len,Math.max(0,dt)*1.35);
    if(len>.001){s.x+=dx/len*step;s.z+=dz/len*step;s.yaw=Math.atan2(dx,dz);}
    if(len<=step+.001){s.route.shift();if(s.phase==='walk')s.trace.push({x:s.x,z:s.z});}
   }
   if(!s.route.length){if(s.phase==='return'){trip=null;return post;}if(Math.hypot(s.x-w.x,s.z-w.z)<2.5)pitch();else returnHome();}
  }
  return {...post,x:s.x,z:s.z,yaw:s.yaw,phase:s.phase==='walk'||s.phase==='return'?'walk':'sell'};
 }
 root.VoidMarketSocial={step,choose,consumed,reaction,returnHome,install,get position(){return trip;}};
 if(typeof document!=='undefined')setInterval(check,1500);
})(globalThis);
