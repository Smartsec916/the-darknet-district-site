/* Optional street invitations. Campaign flags travel with the player's saved campaign. */
(function(root){
 'use strict';
 const defaults={range:2.5,first:60,repeat:25,individual:300,shared:120,stop:1,gesture:0,returning:1,weary:1,marker:1};
 function progress(s,numbers){return Object.keys(numbers).filter(n=>{const id=numbers[n];return s.universe?.missions?.[id]?.acquired||s.universe?.missions?.[id]?.completed||s.story.flags['br_'+id]===true;});}
 function firstApproach(s,numbers){const f=s.story.flags;if(f.monkSellerMissions!==undefined||Number.isInteger(f.warflyingCityFirstOfferCount))return false;
  f.monkSellerMissions=JSON.stringify(progress(s,numbers));return true;}
 function suppressed(s,numbers){const marker=s.story.flags.monkSellerMissions;if(typeof marker!=='string'){const count=s.story.flags.warflyingCityFirstOfferCount;if(!Number.isInteger(count))return false;return root.VoidWarFlyingSellers?.completedMain(s,numbers).length===count;}
  let seen;try{seen=JSON.parse(marker);}catch{return true;}
  return !progress(s,numbers).some(id=>!seen.includes(id));}
 const settings={};for(const [key,value] of Object.entries(defaults))Object.defineProperty(settings,key,{enumerable:true,get:()=>root.VoidBalance?.values?.['monkInvite'+key[0].toUpperCase()+key.slice(1)]??value});
 const api={settings,progress,firstApproach,suppressed};
 if(typeof module==='object'&&module.exports){module.exports=api;return;}
 root.VoidMonkInvitations=api;
 const promptActors=new WeakMap();let banks=null,active=null;
 const wait=setInterval(()=>{if(!root.VoidVoiceClips?.monkLines)return;clearInterval(wait);root.VoidVoiceClips.monkLines.then(groups=>{banks=Object.fromEntries(groups.map(g=>[g.stage,g.lines.map(l=>l.text)]));});},100);
 const choices=['Where is Zen Zephyr?','What does Zen Zephyr teach?','What is the Sanctum of the Circuit?','Thank you for your wisdom','Goodbye'];
 const speaker='wandering-monk',pick=rows=>{const text=rows[Math.floor(Math.random()*rows.length)];return root.VoidMissionContent?.mapLine(root.VoidLiveContent?.env,{who:speaker,text})?.text||text;};
 function blocked(){return typeof mode==='undefined'||mode!=='walking'||speech||root.VoidEncounterGame?.active||root.VoidPersonalDevice?.isOpen||root.VoidGraphics?.busy||root.VoidZoneRun?.alarmed?.()||root.VoidCinematicPresentation?.active||document.hidden||document.querySelector('dialog[open]');}
 function talkTo({item}={}){if(!banks)return;const actor=promptActors.get(item);const menu=line=>talkChoice([{who:speaker,text:line,actor}],choices.map(label=>({label,leave:label==='Goodbye',run:()=>{const text=pick(banks[label]);if(label==='Where is Zen Zephyr?'&&settings.marker){talkChoice([{who:speaker,text,actor}],[{label:'Mark the East Gate taxi stop',run:()=>{root.VoidDistrictMap?.setWaypoint('taxi-east-gate');save();resumeWalking();}},{label:'Keep talking',run:()=>menu(pick(banks.passing))}],'Wandering monk',{menu:true,cancel:resumeWalking});}else if(label==='Goodbye')talk('',[{who:speaker,text,actor}],resumeWalking,'CONTINUE','Wandering monk');else menu(text);}})),'Wandering monk',{menu:true,cancel:resumeWalking});menu(pick(banks.passing));}
 api.tick=function(p,me,dt){
  if(!banks||!me||!p.monk||!p.node||!walkingLocation||!state?.story?.flags)return false;
  const pos=p.node.position,flags=state.story.flags,now=Date.now()/1000,d=Math.hypot(pos.x-me.x,pos.z-me.z),near=d<=settings.range;
  if(d<=4&&!p.monkPrompt){p.monkPrompt={action:'monk-invitation',id:'monk-invitation-'+p.id,label:'SPEAK WITH MONK',position:[pos.x,1.6,pos.z],range:settings.range};promptActors.set(p.monkPrompt,p.node);walkingLocation.interactions.push(p.monkPrompt);}
  if(p.monkPrompt){p.monkPrompt.position=[pos.x,1.6,pos.z];if(d>4){const i=walkingLocation.interactions.indexOf(p.monkPrompt);if(i>=0)walkingLocation.interactions.splice(i,1);p.monkPrompt=null;}}
  // The monks share a voice. Only hold the one whose prompt opened this menu.
  if(typeof speech!=='undefined'&&speech?.lines?.some(line=>line.actor===p.node&&line.who===speaker))return true;
  const seller=root.VoidWarFlyingSellers?.approaching?.();
  if(active?.p===p){if((now>active.until&&!(root.VoidAudio?.voiceStatus?.id===speaker&&root.VoidAudio.voiceStatus.active))||!near||seller||blocked()){active=null;return false;}return true;}
  if(!near){p.monkNear=false;return false;}
  if(p.monkNear||blocked()||seller||root.VoidAudio?.voiceStatus?.active||suppressed(state,root.VoidMainStory.NUMBERS))return false;
  p.monkNear=true;
  if(active&&now<active.until||now<(flags.monkSharedUntil||0))return false;
  const key='monkCooldown_'+walkingLocation.quarter+'_'+p.id;
  if(now<(flags[key]||0)||Math.random()*100>=(flags.monkSharedUntil?settings.repeat:settings.first))return false;
  const contexts=['passing','invitation','wisdom','society','cyberpunk'];if(settings.returning&&flags.monkVisitedTeacher)contexts.push('returning');
  if(settings.weary&&typeof groundState!=='undefined'&&groundState.health>0&&groundState.health<groundState.healthMax*.4)contexts.push('weary');
  const added=root.VoidLiveContent?.env?.interactions?.[speaker]?.near;
  const custom=typeof added==='string'?added.split(/\r?\n/).map(line=>line.trim()).filter(Boolean):[];
  if(custom.length)contexts.push('custom');const group=pick(contexts),text=pick(group==='custom'?custom:banks[group]);for(const [k,v] of Object.entries(flags))if(k.startsWith('monkCooldown_')&&v<=now)delete flags[k];
  flags[key]=Math.ceil(now+settings.individual);flags.monkSharedUntil=Math.ceil(now+settings.shared);save();
  if(settings.stop&&!p.monkGaze){p.monkGaze=true;root.VoidTeaDuo?.attachGaze?.(p.node,()=>active?.p===p?p.node.getScene().activeCamera?.globalPosition:null);}
  announce('Wandering monk · '+text);root.VoidAudio?.speakNearby(speaker,text,p.node,me);active={p,until:now+Math.max(2.5,text.length/13)};return true;
 };
 const ready=setInterval(()=>{if(!root.VoidInteractions?.register)return;clearInterval(ready);root.VoidInteractions.register('monk-invitation',talkTo);},250);
})(globalThis);
