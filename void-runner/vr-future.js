// Private local performance. Network room options still carry only the suite destination.
(function(root){
 const data=typeof module==='object'?require('./vr-future-lines.js'):root.VoidFutureLines;
 const lines=new Map(data.records.map(r=>[r.id,{...r,text:r.prompt.replace(/^\[[^\]]+\]\s*/,'')}]));
 function deck(random=Math.random){
  const bags={},last={};
  return key=>{
   const source=data.pools[key]||data[key];
   if(!bags[key]?.length){
    const bag=bags[key]=source.slice();
    for(let i=bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
    if(last[key]===bag.at(-1))bag.reverse();
   }
   return last[key]=bags[key].pop();
  };
 }
 const labels={l:'LUMA',n:'Cleo'},speaker=w=>w==='l'?'future-luma':'future-cleo';
 async function mount(k,ctx,room,menu,show,blocked,spot,mood){
  const R=root.VoidFutureRig,C=root.VoidVRCompanions,draw=deck(),spill=R.spillLight(k);
  const l=await R.actor(k,ctx,false),p=l.node.position;
  p.set(-.55,0,-.6);l.node.rotation.y=-2.5;
  root.VoidVoiceClips?.registerFuture(lines);
  const state={time:0,active:true,color:'cyan',level:0,guest:'away',overlay:false,mix:0,quiet:false,offer:false,line:null};
  const home=[-.55,-.6],door=[8.28,-.59],guestSpot=[1.12,-.5];
  let n=null,dead=false,loading=null,arrival=0,queue=[],wait=0,cue=null,offAfter=false;
  let next=12+Math.random()*10,invite=22+Math.random()*25,nextGlitch=10+Math.random()*19,glitch=0;
  let dance=0,beat=0,patrol=9,showcase=0,lag=0,menuOpen=false;
  const actors={l,n:null},positions={l:p},moving={l:0,n:0},steps={l:0,n:.47},routes={l:[],n:[]};
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const available=()=>state.guest==='here';
  const talking=()=>cue||queue.length;
  function updateSpot(id,where,label,visible){
   const list=walkingLocation?.interactions;if(!list)return;
   const i=list.findIndex(s=>s.id==='vr-'+id);
   if(!visible){if(i>=0)list.splice(i,1);return;}
   const item=i<0?spot(id,label,where.x,where.z,3.1):list[i];
   if(i<0)list.push(item);
   item.position[0]=where.x;item.position[2]=where.z;item.label=label;
  }
  function walk(w,to){
   const a=positions[w];routes[w]=C.path([a.x,a.z],to,blocked)||[];
  }
  function advance(w,dt){
   const a=positions[w],r=routes[w],target=r[0];
   if(!target)return 0;
   const dx=target[0]-a.x,dz=target[1]-a.z,d=Math.hypot(dx,dz);
   if(d<.035){r.shift();return 0;}
   const stride=Math.min(dt*(w==='n'?1.14:1.08),d);
   a.x+=stride*dx/d;a.z+=stride*dz/d;steps[w]+=stride/(w==='n'?1.16:1.21);
   return stride;
  }
  function silence(){
   if(['future-luma','future-cleo'].includes(root.VoidAudio?.voiceStatus?.id))root.VoidAudio.cancel();
   show('','',false);queue=[];cue=null;wait=0;state.line=null;offAfter=false;
  }
  function say(...keys){
   silence();
   queue=keys.flatMap(key=>[draw(key)].flat()).map(id=>lines.get(id));
   next=10+Math.random()*13;
  }
  function speech(dt){
   const voice=root.VoidAudio?.voiceStatus;
   if(cue){
    if((wait-=dt)>0||voice?.active&&voice.id===speaker(cue.who)){
     if(voice?.active&&voice.id===speaker(cue.who))show('','',true);
     return;
    }
    cue=null;state.line=null;wait=.28;
    if(!queue.length&&offAfter){state.active=false;offAfter=false;}
    return;
   }
   if(menuOpen||!queue.length||(wait-=dt)>0||voice?.active)return;
   cue=queue.shift();state.line=cue.id;wait=Math.max(1.35,Math.min(7,cue.text.length*.052+.8));
   if(data.pools.glitch.includes(cue.id))glitch=1.12;
   show(labels[cue.who],cue.text);
   root.VoidAudio?.speakNearby(speaker(cue.who),cue.text,actors[cue.who].node);
  }
  function hideOffer(){state.offer=false;invite=40+Math.random()*55;}
  function inviteGuest(){
   if(state.guest!=='away'||!state.active)return;
   state.guest='invited';walk('l',home);hideOffer();say('sent');arrival=4+Math.random()*5;
   if(!loading)loading=R.actor(k,ctx,true).then(actor=>{
    if(dead){actor.dispose();return;}
    n=actors.n=actor;positions.n=n.node.position;room.follow(n.node);
   }).catch(e=>{
    loading=null;
    if(!dead){state.guest='away';show('Guest','Cleo could not connect. Try inviting her again.');console.warn('[Future guest]',e);}
   });
  }
  function separate(){
   state.overlay=false;showcase=0;
   if(available()){walk('l',home);walk('n',guestSpot);}
   else walk('l',home);
  }
  function dismiss(){
   silence();hideOffer();dance=0;separate();
   if(state.guest==='invited'){state.guest='away';return;}
   if(!n||state.guest==='away')return;
   state.guest='leaving';say('leave');walk('n',door);
  }
  function act(key){
   next=15+Math.random()*12;
   if(key==='close')return;
   if(key==='dismiss')return dismiss();
   if(key==='quiet'){silence();state.quiet=true;dance=showcase=0;routes.l=[];if(available())routes.n=[];hideOffer();return;}
   state.quiet=false;
   if(key==='resume')return;
   if(key==='on'){if(!state.level)p.set(home[0],0,home[1]);state.active=true;glitch=.35;return say('greet');}
   if(key==='off'||key==='bye'){
    silence();hideOffer();separate();dance=0;
    if(key==='bye'){say('bye');offAfter=true;}else state.active=false;
    return;
   }
   if(key==='accept')return inviteGuest();
   if(key==='decline'){hideOffer();return say('decline');}
   if(key==='color'){
    const colors=Object.keys(R.palette);state.color=colors[(colors.indexOf(state.color)+1)%colors.length];glitch=.44;return;
   }
   if(key==='light'){
    const order=['rose','warm','night','candle'],v=order[(order.indexOf(k.mood)+1)%order.length];
    mood(v);if(ctx.api.session?.settings)ctx.api.session.settings.mood=v;return;
   }
   if(key==='dance'){showcase=0;dance=dance>0?0:22;routes.l=[];if(available())routes.n=[];return;}
   if(key==='topic')key=['lore','ads','glitch','body','feelings'][Math.floor(Math.random()*5)];
   if(key==='offer'&&state.guest==='away'){state.offer=true;return say('offer');}
   if(key==='overlay'&&available()&&state.active){
    state.overlay=true;routes.l=[];routes.n=[];glitch=.5;return say('activate','consent');
   }
   if(key==='apart'&&available()){separate();return say('apart');}
   if(key==='tune'&&state.overlay){glitch=1;lag=.38;return say('tune');}
   if(key==='watch'&&state.overlay){showcase=17;dance=0;walk('n',[2.56,-2.33]);return say('sync');}
   if(data.pools[key]||key==='banter'||key==='sync')say(key);
  }
  function open(w='l'){
   menuOpen=true;
   const choices=[],add=(label,key,group='Conversation')=>choices.push([label,()=>{menuOpen=false;act(key);},group]);
   if(state.offer&&state.guest==='away'){
    add('Invite Cleo','accept','Invitation');add('Just us','decline','Invitation');
   }
   if(w==='n'&&available()){
    add('Talk with Cleo','chat');if(state.active)add('Tease LUMA','tease');
   }else if(!state.active)add('Reactivate LUMA','on');
   else{
    add('Talk with LUMA','lore');add('Flirt','flirt');add('Being a hologram','body');add('Artificial intelligence','ai');
    add('Do you feel emotions?','feelings');add('Offer a hug','touch');add('Change topic','topic');
   }
   if(state.active&&state.guest==='away'&&!state.offer)add('Invite a friend','offer','Together');
   if(available()&&state.active){
    if(w==='l')add('Talk with Cleo','chat','Together');else add('Talk with LUMA','lore','Together');
    add('Spend time together',state.overlay?'sync':'banter','Together');
    if(state.overlay){
     add('Watch synchronized movement','watch','Together');add('Recalibrate','tune','Together');add('End overlay','apart','Together');
    }else add('Holographic overlay','overlay','Together');
   }
   if(state.active||available())add(dance?'Stop dancing':'Dance together','dance','Together');
   add(state.quiet?'Resume conversation':'Quiet evening',state.quiet?'resume':'quiet','Together');
   if(state.guest!=='away'&&state.guest!=='leaving')add(available()?'Dismiss Cleo':'Cancel visit','dismiss','Together');
   if(w==='l'&&state.active){
    add('Room lighting','light','Projection');add('Projection color','color','Projection');add('Deactivate','off','Projection');add('Say goodbye','bye','Projection');
   }
   add('Never mind','close','Leave');
   menu(state.offer?'Invite Cleo over?':labels[w],choices);
  }
  function tick(dt){
   if(dead||dt<=0)return;
   const t=state.time+=dt,free=mode==='walking'||mode==='vr-seated';
   if(menuOpen&&free)menuOpen=false;
   speech(dt);
   if(state.guest==='invited'&&(arrival-=dt)<=0&&n&&free&&!talking()){
    state.guest='entering';positions.n.set(door[0],0,door[1]);n.node.rotation.y=-Math.PI/2;n.node.setEnabled(true);
    walk('n',guestSpot);
    if(!state.quiet){if(state.active)say('arrival','guestArrival');else say('guestArrival');}
   }
   if(state.guest==='entering'&&!routes.n.length){state.guest='here';next=5+Math.random()*6;}
   if(state.guest==='leaving'&&!routes.n.length&&!talking()){n.node.setEnabled(false);state.guest='away';}
   if(!talking()&&free&&!menuOpen&&!state.quiet&&state.active){
    next-=dt;invite-=dt;
    if(state.guest==='away'&&invite<=0&&!state.offer){state.offer=true;say('offer');}
    else if(next<=0){
     if(available())say(state.overlay?'sync':Math.random()<.7?'banter':Math.random()<.5?'tease':'jealous');
     else if(state.guest==='away'){
      if(state.offer)hideOffer();
      say(Math.random()<.065?'rare':distance(walker,p)>3?'ignore':['feelings','flirt','body','ads','glitch'][Math.floor(Math.random()*5)]);
     }
    }
   }
   if((nextGlitch-=dt)<0){glitch=.23;nextGlitch=14+Math.random()*23;}
   glitch=Math.max(0,glitch-dt);
   const ease=Math.min(1,dt*5);
   state.level=Math.max(0,Math.min(1,state.level+(state.active?1:-1)*dt*1.05));
   l.node.setEnabled(state.level>0);
   const fx=l.fx;fx.t=t;fx.color=state.color;fx.level=state.level;
   fx.glitch=glitch>0?Math.min(1,glitch*6):0;
   if(state.overlay&&available()&&state.active){
    if((lag-=dt)<-8){lag=.21;glitch=.35;}
    state.mix+=(1-state.mix)*ease;
    if(showcase>0){
     showcase-=dt;
     if(showcase>0&&!routes.n.length)walk('n',positions.n.x>1?[.1,-.6]:[2.56,-2.33]);
    }
   }else state.mix*=1-ease;
   l.mesh.material.alpha=state.level*(.79-.28*state.mix);
   if((patrol-=dt)<0&&free&&!dance&&!state.overlay&&!talking()&&state.active){
    patrol=8+Math.random()*10;
    if(!state.quiet)walk('l',Math.random()<.5?home:[-1.82,-1.55+Math.random()*2]);
    if(available()&&!state.quiet)walk('n',Math.random()<.5?guestSpot:[2.32,-2+Math.random()*3]);
   }
   dance=Math.max(0,dance-dt);beat+=((dance>0?1:0)-beat)*ease;
   for(const w of ['n','l']){
    const actor=actors[w];if(!actor?.node.isEnabled())continue;
    const pos=positions[w],route=routes[w],sync=w==='l'&&state.overlay&&available();
    // Cleo has already moved and turned this frame. Follow in her local axes
    // so a turn or low frame rate cannot add a full stride of trailing error.
    if(sync){
     const q=positions.n,a=n.node.rotation.y;
     const side=.009+.003*Math.sin(t*2),forward=-.010+.002*Math.cos(t*2.5);
     const dx=q.x+side*Math.cos(a)+forward*Math.sin(a)-p.x;
     const dz=q.z-side*Math.sin(a)+forward*Math.cos(a)-p.z;
     const gap=Math.hypot(dx,dz);
     const follow=Math.min(1,dt*Math.max(2.2,1.8/Math.max(.001,gap)));
     const delay=lag>0 ? .005*moving.n*Math.min(1,lag*12) : 0;
     p.x+=dx*follow-delay*Math.sin(a);
     p.z+=dz*follow-delay*Math.cos(a);
    }
    const stride=sync?0:advance(w,dt);
    if(w==='n')pos.y=.024*Math.min(1,Math.max(0,(pos.x-6.04)*5));
    moving[w]+=((stride>0?1:0)-moving[w])*ease;
    const pair=available()&&state.active&&cue&&!state.overlay&&
     (data.banter.some(group=>group.includes(cue.id))||data.pools.tease.includes(cue.id)||data.pools.jealous.includes(cue.id));
    const focus=pair?positions[w==='l'?'n':'l']:walker;
    const target=route[0],yaw=sync?n.node.rotation.y+.012*Math.cos(t*1.68):
     target?Math.atan2(target[0]-pos.x,target[1]-pos.z):Math.atan2(focus.x-pos.x,focus.z-pos.z);
    actor.node.rotation.y+=C.wrap(yaw-actor.node.rotation.y)*(sync?ease+(1-ease)*state.mix:ease);
    const speaking=cue?.who===w;
    actor.pose(dt,t,sync?steps.n:steps[w],sync?moving.n:moving[w],beat,focus,
     sync||state.overlay?+(!!cue):+speaking,!!cue&&!speaking,!!cue&&/laugh|chuckl|warmly|giggles|cute|playful|gorgeous|smile/i.test(cue.prompt),state.mix);
   }
   spill.update(p,state.level,state.color);
   if(n?.node.isEnabled()&&mode==='walking'){
    const q=positions.n,d=distance(walker,q);
    if(d<.5&&d>.001){const x=q.x+(walker.x-q.x)*.5/d,z=q.z+(walker.z-q.z)*.5/d;if(!blocked(x,z)){walker.x=x;walker.z=z;}}
   }
   updateSpot('luma',state.active?p:{x:home[0],z:home[1]},state.offer?'LUMA · INVITE CLEO?':state.active?'TALK TO LUMA':'REACTIVATE LUMA',true);
   updateSpot('cleo',positions.n,'TALK TO CLEO',available());
  }
  k.every(tick);
  return {state,actors,open,act,enter(){say('greet');},dispose(){dead=true;silence();l.dispose();n?.dispose();}};
 }
 const api={mount,deck,lines};
 if(typeof module==='object')module.exports=api;else root.VoidFuture=api;
})(globalThis);
