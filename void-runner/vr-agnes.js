// Direct chamber visits only. Explicit parties are still handled by the suite.
(function(root){
 const lines=typeof module==='object'?require('./vr-agnes-lines.js'):VoidAgnesLines;
 const name='Agnes of Southwark',speaker='agnes-southwark';
 const strip=s=>s.replace(/^\[[^\]]+\]\s*/,'');
 function deck(random=Math.random){
  const bags={},last={};
  return key=>{
   if(!bags[key]?.length){
    const a=bags[key]=lines[key].map((_,i)=>i);
    for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    if(a.at(-1)===last[key])a.reverse();
   }
   const index=last[key]=bags[key].pop(),raw=lines[key][index];
   return {text:strip(raw),raw,id:key+'-'+index};
  };
 }
 function gesture(raw,key){
  if(/chuckles|giggles|gasps/.test(raw))return 'laugh';
  if(/priest|confess|scripture|curate/i.test(raw))return 'nervous';
  if(/rats|scratching|fleas/i.test(raw))return 'rats';
  if(/heart|devotion|love|dream/i.test(raw)||key==='compliment')return 'heart';
  return key;
 }
 async function mount(k,ctx,room,menu,subtitle,blocked,seat){
  const {B,scene}=k,C=root.VoidVRCompanions,R=root.VoidAgnesRig;
  const container=await VoidAssets.loadContainer({src:'assets/models/crowd/npc-agnes.vrpak'},scene,ctx.task,'vr:agnes');
  const node=new B.TransformNode('vr-agnes',scene),asset=new B.TransformNode('agnes-bind',scene);
  try{
   node.parent=k.parent;asset.parent=node;asset.scaling.setAll(R.unit);asset.position.y=1.25*R.unit;
   const instance=container.instantiateModelsToScene(n=>'agnes-'+n,false,{doNotInstantiate:true});
   for(const m of instance.rootNodes)m.parent=asset;
   for(const m of node.getChildMeshes())m.isPickable=false;
   const pose=R.bind(B,asset),next=deck(),p=node.position;
   p.set(-.65,0,-.6);node.rotation.y=-2.55;room.follow(node);
   const state={time:0,walk:0,step:0,sit:0,dance:0,bow:0,look:0,tilt:0,blink:0,smile:0,mouth:0,gesture:'',beat:0};
   node.metadata={companion:'agnes',setMouth:v=>state.mouth=v};
   root.VoidLipSync?.bind(node,speaker);
   root.VoidVoiceClips?.registerAgnes(lines,strip);
   let activity='wait',goal=null,after=null,idle=0,blink=2,remaining=0,elapsed=0,key='',quiet=false,scan=0,attention=0;
   function say(topic){
    const line=next(topic);key=topic;idle=elapsed=0;remaining=2.5+line.text.length*.055;
    state.gesture=gesture(line.raw,key);state.line=line.id;
    subtitle(name,topic==='hum'?'♪':line.text);
    root.VoidAudio?.speakNearby(speaker,line.text,node);
   }
   function go(x,z,done){
    const route=C.path([p.x,p.z],[x,z],blocked);
    if(!route?.length){activity='idle';return;}
    function leg(){
     const [a,b]=route.shift();
     goal={x:a,z:b};after=route.length?leg:done;
    }
    leg();
   }
   function arrive(){const fn=after;goal=after=null;fn?.();}
   function approach(){
    const dx=walker.x-p.x,dz=walker.z-p.z,d=Math.hypot(dx,dz);
    const f=Math.max(0,1-1.45/Math.max(.01,d));
    go(p.x+dx*f,p.z+dz*f,()=>{activity='idle';say('greet');});
   }
   function act(topic){
    idle=0;quiet=false;goal=after=null;
    if(topic==='sit'){
     activity='bench';ctx.api.sit({...seat,yaw:.05,text:'You make room for Agnes.'});
     go(-3.56,.08,()=>{activity='sitting';say('sit');});
    }else if(topic==='dance'){
     activity='dance';say(topic);
    }else{
     activity='idle';quiet=topic==='bye';say(topic);
    }
   }
   function open(){
    if(activity==='rise')return;
    idle=0;
    const choice=(label,id,section='Talk')=>[label,()=>act(id),section];
    menu(name,[choice('Talk with Agnes','talk'),choice('Compliment her','compliment'),choice('Village life','village'),
     choice('Medieval courtship','court'),choice('The plague','plague'),choice('A scandalous story',Math.random()<.5?'story':'gossip'),
     choice('Show an ankle','ankle'),choice('Sit together','sit','Together'),choice('Dance together','dance','Together'),
     choice('Say goodbye','bye','Leave'),['Never mind',()=>{},'Leave']]);
   }
   function stand(){if(activity==='sitting'||activity==='bench'){activity=activity==='sitting'?'rise':'idle';goal=after=null;idle=0;}}
   function tick(dt){
    if(!dt)return;
    const t=state.time+=dt,dx=walker.x-p.x,dz=walker.z-p.z,dist=Math.hypot(dx,dz),free=mode==='walking';
    const spot=walkingLocation?.interactions.find(i=>i.id==='vr-agnes');
    if(spot){spot.position[0]=p.x;spot.position[2]=p.z;}
    if(free&&dist<.61&&dist>0&&!blocked(p.x+.61*dx/dist,p.z+.61*dz/dist)){
     walker.x=p.x+.61*dx/dist;walker.z=p.z+.61*dz/dist;
    }
    const voice=root.VoidAudio?.voiceStatus;
    const speaking=voice?.id===speaker&&voice.active;
    elapsed+=dt;remaining=Math.max(0,remaining-dt);
    if(speaking){remaining=Math.max(remaining,.25);subtitle(name,key==='hum'?'♪':voice.text,true);}
    if(free&&!remaining)idle+=dt;
    if(activity==='bench'&&free)stand();
    if(activity==='dance'){
     if(idle>13||dist>3.5)activity='idle';
     else if(free&&dist>.01){
      // Small partnering steps around the player. Never rotate the headset.
      const side=.32*Math.cos(2.9*t),toward=Math.max(-.48,Math.min(.48,(dist-1.35)*2));
      const x=p.x+dt*(toward*dx+side*dz)/dist,z=p.z+dt*(toward*dz-side*dx)/dist;
      if(!blocked(x,z)){p.x=x;p.z=z;}
     }
    }
    if(activity==='idle'&&free&&!goal&&!quiet){
     if(idle>32&&dist<3&&!voice?.active){say('ignore');quiet=true;}
     else if(idle>17&&attention<=0){attention=24;scan=2.4;
      if(dist>2.8&&!voice?.active)say('hum');
      const x=p.x<0?1.35:-1.7;go(x,-.9+Math.random()*1.8);
     }
    }
    attention-=dt;scan-=dt;
    const blend=(field,to,rate=6)=>state[field]+=(to-state[field])*(1-Math.exp(-dt*rate));
    let yaw=Math.atan2(dx,dz),moving=false;
    if(goal&&(free||activity==='bench')){
     const x=goal.x-p.x,z=goal.z-p.z,d=Math.hypot(x,z),step=Math.min(d,.81*dt);
     if(d<.04||activity!=='bench'&&dist<1&&x*dx+z*dz>0)arrive();
     else{
      yaw=Math.atan2(x,z);
      if(Math.abs(C.wrap(yaw-node.rotation.y))<.85){
       const nx=p.x+step*x/d,nz=p.z+step*z/d;
       if(blocked(nx,nz)){activity='idle';goal=after=null;}else{p.x=nx;p.z=nz;state.step+=step*8.3;moving=true;}
      }
     }
    }
    if(activity==='sitting'||activity==='rise'){
     yaw=1.63;
     const seated=activity==='sitting'&&Math.abs(C.wrap(yaw-node.rotation.y))<.35;
     blend('sit',seated?1:0,3.4);
     const f=C.glideAt(0,1,state.sit);
     p.x=-3.56-.99*f;p.z=.08;
     if(activity==='rise'&&state.sit<.005){activity='idle';state.sit=0;}
    }
    blend('walk',+moving);blend('dance',+(activity==='dance'),3);
    node.rotation.y+=C.wrap(yaw+state.dance*.63*Math.sin(t*2.9)-node.rotation.y)*Math.min(1,dt*4);
    const g=state.gesture,beat=remaining?Math.min(1,elapsed*3,remaining*3):0;
    blend('beat',g==='laugh'||g==='heart'?beat*Math.min(1,Math.max(0,(2.15-elapsed)*2)):beat*(.8+.2*Math.sin(elapsed*4)));
    blend('bow',key==='greet'||key==='bye'||key==='ankle'?beat*Math.max(0,Math.sin(Math.min(Math.PI,elapsed*2.7))):0);
    blend('look',g==='nervous'&&beat ? .52*Math.sin(elapsed*4) : scan>0||g==='rats'&&beat ? .45*Math.sin(t*3) : .09*Math.sin(t*1.7));
    blend('tilt',.045*Math.cos(t*1.5)+beat*(key==='ankle' ? .21 : -.09));
    blend('smile',g==='laugh'||key==='compliment'?beat:.18+.14*Math.sin(t*1.2));
    blink-=dt;state.blink=Math.max(0,1-Math.abs(blink)/.095);if(blink<-.1)blink=2+Math.random()*4;
    pose(state);
   }
   pose(state);k.every(tick);
   return {node,state,act,open,stand,enter:approach,get activity(){return activity;},
    dispose(){if(root.VoidAudio?.voiceStatus?.id===speaker)root.VoidAudio.cancel();node.dispose();container.dispose();}};
  }catch(e){node.dispose();container.dispose();throw e;}
 }
 const api={mount,deck,gesture,lines};
 if(typeof module==='object')module.exports=api;else root.VoidAgnes=api;
})(globalThis);
