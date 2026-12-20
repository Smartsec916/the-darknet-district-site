/* The salvage lookout meets the player in the city and again on their first subsequent Outskirts visit. */
(function(root){
 'use strict';
 const look='npc-lookout', who='os-salvage-lookout';
 const script=root.VoidRangeLines;
 const pick=stage=>script[stage][Math.floor(Math.random()*script[stage].length)].replace(/^\[[^\]]+\]\s*/,'');
 function say(stage,done){talk('',[{who,text:pick(stage)}],done,'CONTINUE','');}
 function remember(stage){state.story.flags.rangeLookout=stage;save();}
 function route(from,loc){
  const dest=[102.4,-244], queue=[[from.x,from.z,-1]], seen=new Set();
  for(let i=0;i<queue.length&&i<6000;i++){
   const [x,z]=queue[i];
   if(Math.hypot(x-dest[0],z-dest[1])<.8){const path=[dest];for(let j=i;j>0;j=queue[j][2])path.push(queue[j].slice(0,2));return path.reverse();}
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz,key=Math.round(nx)+','+Math.round(nz);
    if(seen.has(key)||nx<20||nx>108||nz< -260||nz> -218||VoidExplorer.blocked(nx,nz,loc)||VoidExplorer.blocked(x+dx*.5,z+dz*.5,loc))continue;
    seen.add(key);queue.push([nx,nz,i]);}
  }
  return [];
 }
 const checkpoint={key:'outskirts/range-security',id:'range-security',name:'Range security vestibule',modular:true,
  loc:{entry:'gate.s0',modules:[{id:'gate',type:'gang-vestibule',x:0,z:0},{id:'gallery',type:'outskirts-range',x:0,z:3}]}};
 function start({scene,parent,quarter,instance,residents}){
  let actor=null,animation=null,owned=false,requested=false,time=0;
  let path=null,waiting=false,banter=false;
  function escort(dt){
   const p=actor.position,gap=Math.hypot(walker.x-p.x,walker.z-p.z);
   function comment(stage){const text=pick(stage);announce('Salvage lookout · '+text);root.VoidAudio?.speak(who,text,false,false,true,undefined,p);}
   if(gap>8&&!waiting){waiting=true;comment('behind');}
   if(waiting&&gap>4){animation?.play('idle');return;}waiting=false;
   if(!path)path=route(p,walkingLocation);if(!path.length){animation?.play('idle');return;}
   const [x,z]=path[0],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),step=Math.min(dt*1.45,d);
   if(d>.001){p.x+=dx*step/d;p.z+=dz*step/d;p.y=root.VoidContainers.rangeFloor(p.x,p.z);actor.rotation.y=Math.atan2(dx,dz);time+=dt;animation?.walk(time);}
   if(step>=d)path.shift();if(!banter&&p.y<-.3){banter=true;comment('leading');}
  }
  function clear(){if(owned){animation?.dispose();actor?.dispose();}actor=null;animation=null;owned=false;}
  function tick(dt){
   if(typeof speech!=='undefined'&&speech){
    if(actor&&!speech.lines?.some(line=>line.who===who))animation?.play('idle');
    return;
   }
   if(typeof mode==='undefined'||mode!=='walking'||!walker||walkingLocation?.quarter!==quarter||!state?.story?.flags||root.VoidPersonalDevice?.isOpen||document.querySelector('dialog[open]'))return;
   const flags=state.story.flags,second=quarter==='outskirts';
   const leading=second&&flags.rangeLookout==='leading';
   if(root.VoidEncounterGame?.active||(!leading&&!root.VoidWarFlyingSellers?.canApproach()))return;
   if(second?!leading&&!['met','invited'].includes(flags.rangeLookout):!root.VoidWarFlyingSellers?.lookoutDue(state,root.VoidMainStory.NUMBERS)||!['avenue','oldtown','main','far-south'].includes(quarter))return;
   if(!actor){
    const points=[0,.45,-.45,.85,-.85].map(offset=>{const angle=walker.yaw+offset;return [4*Math.sin(angle),4*Math.cos(angle)];});
    const free=points.find(([dx,dz])=>[.25,.5,.75,1].every(k=>!VoidExplorer.blocked(walker.x+k*dx,walker.z+k*dz,walkingLocation)));
    if(!free)return;
    if(second){const p=residents?.people.find(p=>p.id===who);if(!p?.node)return;actor=p.node;animation=p.anim;}
    else{if(!requested){requested=true;Promise.resolve(root.VoidCharacterAssembler?.ensureLook(look,scene)).catch(()=>{requested=false;});}
     actor=instance('crowd:'+look,parent);if(!actor)return;owned=true;root.VoidCrowd.dress(actor,look,who,'worn');animation=root.VoidCrowd.animate(actor,look,'walk');}
    actor.metadata={...actor.metadata,character:who};actor.position.set(walker.x+free[0],(walker.y??1.68)-(walker.eye??1.68),walker.z+free[1]);actor.setEnabled(true);
   }
   if(leading){escort(dt);return;}
   const p=actor.position,dx=walker.x-p.x,dz=walker.z-p.z,d=Math.hypot(dx,dz);actor.rotation.y=Math.atan2(dx,dz);
   if(d>2){const s=Math.min(d-1.9,dt*1.45),x=p.x+s*dx/d,z=p.z+s*dz/d;
    if(!VoidExplorer.blocked(x,z,walkingLocation)){p.x=x;p.z=z;time+=dt;animation?.walk(time);}else animation?.play('idle');return;}
   animation?.play('idle');
   // Let the player see the speaker before opening the conversation.
   if(!actor.isEnabled()||!actor.getChildMeshes().some(m=>m.isEnabled()&&m.isVisible&&m.getTotalVertices()>0&&scene.activeCamera?.isInFrustum(m)))return;
   if(d>.01&&(-(dx*Math.sin(walker.yaw)+dz*Math.cos(walker.yaw))/d<.75||VoidExplorer.blocked((p.x+walker.x)/2,(p.z+walker.z)/2,walkingLocation)))return;
   characters[who]={name:'Salvage lookout',role:'THE OUTSKIRTS'};animation?.play('talk');
   const finish=()=>{animation?.play('idle');resumeWalking();};
   if(!second){say('city',()=>{flags.rangeLookoutCityCount=root.VoidWarFlyingSellers.completedMain(state,root.VoidMainStory.NUMBERS).length;remember('met');finish();if(typeof announce==='function')announce('Shooting range · Reach the Outskirts through Far South Gate.');});return;}
   const respond=(pool,stage)=>say(pool,()=>{remember(stage);finish();});
   root.VoidFactionAsk([{who,text:pick('outskirts')}],[
    {label:'Follow the lookout',run:()=>respond('accept','leading')},
    {label:'Decline',quiet:true,run:()=>respond('decline','declined')}
   ],'Outskirts shooting range');
  }
  return {tick,dispose:clear};
 }
 const door={id:'outskirts-range',quarter:'outskirts',front:[102.3,-244],n:[1,0]};
 function inside(wl){
  if((typeof speech!=='undefined'&&speech)||state.story.flags.rangeLookout!=='leading'||root.VoidModules.visit?.inst?.key!==checkpoint.key)return;
  const scene=root.VoidBabylon.scene,parent=scene.getTransformNodeByName('module-gallery');if(!parent)return;
  let guide=parent.getChildTransformNodes(true).find(n=>n.metadata?.rangeGuide);
  if(!guide){if(!parent.metadata?.guideRequested){parent.metadata={...parent.metadata,guideRequested:true};Promise.resolve(root.VoidCharacterAssembler.ensureLook(look,scene)).catch(()=>{parent.metadata.guideRequested=false;});}
   guide=root.VoidAssets.instance('crowd:'+look,parent);if(!guide)return;
   guide.metadata={...guide.metadata,rangeGuide:true};guide.position.set(-1.9,0,-2);guide.rotation.y=Math.PI;
   root.VoidCrowd.dress(guide,look,who,'worn');const anim=root.VoidCrowd.animate(guide,look,'idle');guide.onDisposeObservable.addOnce(()=>anim?.dispose());}
  if(root.VoidModules.moduleAt(wl,walker.x,walker.z)==='gallery'){characters[who]={name:'Salvage lookout',role:'THE OUTSKIRTS'};say('arrival',()=>{remember('arrived');resumeWalking();});}
 }
 root.VoidRangeLookout={start,script,inside};
 const timer=setInterval(()=>{if(!root.VoidInteractions?.register||!root.VoidModules?.enter)return;clearInterval(timer);
  root.VoidInteractions.register('outskirts-range-security',()=>{if(walkingLocation?.quarter==='outskirts'&&walker.y<0)return root.VoidModules.enter(door,checkpoint);});
 },250);
})(globalThis);
