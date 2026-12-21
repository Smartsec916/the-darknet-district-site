(function(root){
 'use strict';
 const D=root.VoidStudioScript||require('./vr-studio-script.js');
 const actions=['Follow the script','Improvise','Cheesy pickup line','Dramatic pose','Act nervous','Act overly confident','Flirt with a co-star'];
 const controls=['Change angle','Close-up','Wide shot','More dramatic','More romantic','More ridiculous','Improvise'];
 const part=['I want the truth.','Back me up here.','Miss me?','I have a few questions.','Who authorized this expense?','I found your fault.','Nothing to see here.'];
 const key='vr-studio-productions-v1';
 function productions(raw){
  if(!raw)return D.movies;
  const list=JSON.parse(raw);
  if(!Array.isArray(list)||!list.length||list.length>24)throw Error('Use 1–24 productions.');
  return list.map(({title,pitch,line,scene})=>{
   if(![title,pitch,line].every(s=>typeof s==='string'&&s.trim()&&s.length<=140&&!/[<>]/.test(s))||
     !Number.isInteger(scene)||!D.scenes[scene])throw Error('Check title, pitch, player line and scene index (0–5).');
   return {title,pitch,line,scene};
  });
 }
 function editor(panel){
  const box=document.createElement('details');
  box.innerHTML='<summary>Movie studio · productions</summary><p>Edit the title, pitch, player line and recorded scene (0–5). Duplicate a row to add a production. Local to this browser from the next visit.</p><textarea style="width:100%" rows="14"></textarea><button type="button">Save productions</button> <button type="button">Restore defaults</button> <output></output>';
  const field=box.querySelector('textarea'),out=box.querySelector('output');
  const reset=()=>field.value=JSON.stringify(D.movies.map((m,scene)=>({...m,scene})),null,2);
  reset();field.value=localStorage.getItem(key)||field.value;
  box.querySelector('button').onclick=()=>{try{localStorage.setItem(key,JSON.stringify(productions(field.value)));out.textContent='Saved.';}catch(e){out.textContent=e.message;}};
  box.querySelectorAll('button')[1].onclick=()=>{localStorage.removeItem(key);reset();out.textContent='Restored.';};
  panel.prepend(box);
 }
 function create(ui,random=Math.random,movies=D.movies){
  const bags=new Map(),q=[],cmd=D.commands;
  let movie=0,role=0,take=0,remaining=3,phase='idle',busy=false,auto=false,disposed=false,scene,paused=false;
  function pick(pool){
   let b=bags.get(pool);
   if(!b?.length){b=pool.slice();bags.set(pool,b);}
   return b.splice(Math.floor(random()*b.length),1)[0];
  }
  const cue=(id,move)=>({id,move});
  function clear(){q.length=0;remaining=0;busy=false;ui.stop();}
  function idle(){clear();phase='idle';auto=false;ui.reset();remaining=6+random()*6;}
  function wrap(){clear();phase='wrap';q.push(cue(cmd[13],'wrap'),idle);}
  const decline=['Leave set',idle,'Exit'];
  function menu(prompt,options){
   paused=true;
   ui.menu(prompt,[...options,decline].map(([s,f,g])=>[s,()=>{if(disposed)return;paused=false;f();},g]));
  }
  function films(){clear();phase='casting';menu('Choose a production',movies.map((m,i)=>[m.title,()=>{movie=i;take=0;roles();},'Scripts']));}
  function roles(){clear();phase='casting';menu(movies[movie].title+'  /  '+movies[movie].pitch,[...D.roles.map((s,i)=>[s,()=>{role=i;start();},'Casting']),['Change movie',films,'Production']]);}
  function start(){
   clear();phase='rolling';take++;scene=D.scenes[movies[movie].scene??movie];
   if(!auto)q.push(cue(D.cues[role],'point'));
   if(take>1)q.push(cue(cmd[3],'reset'));
   q.push(cue(pick(places),'places'),cue(cmd[1],'action'),scene[0],scene[1]);
   if(random()<.28){
    const event=pick(D.events),n=D.events.indexOf(event)>>1;
    q.push(cue(event[0],['forget','laugh','fault','message','pay','script','light','wrong','early','robot'][n]),cue(event[1],'recover'));
   }
   q.push(()=>role===8?finish(false):perform());
  }
  const places=[cmd[0],cmd[16]],greetings=[cmd[14],cmd[15],cmd[20]],notes=[cmd[17],cmd[18],cmd[19],cmd[21],cmd[22]];
  const production=()=>[['Another take',()=>{clear();q.push(cue(cmd[12],'reset'),start);},'Production'],
   ['Switch roles',()=>{clear();q.push(cue(cmd[4],'reset'),roles);},'Production'],['Change movie',films,'Production'],["That's a wrap",wrap,'Production']];
  function perform(){
   phase='cue';
   const directing=role===7;
   menu(movies[movie].title+'  /  '+D.roles[role]+'  /  Take '+take,[...(directing?controls:actions).map((s,i)=>[i===0&&!directing?s+' · '+movies[movie].line:s,()=>{
    phase='rolling';
    if(directing)q.push(cue(cmd[5+i],['angle','close','wide','drama','romance','dance','improv'][i]));
    else q.push({text:[part[role]+' '+movies[movie].line,'Plot twist. I own this building.','Are you neon? You light up my district.','*Strikes a dramatic pose*','Is this thing live?','You can thank me at the premiere.','Dinner after the credits?'][i],move:'player'});
    const reaction=pick(reactions[i]);
    q.push(cue(reaction[0],['nod','shrug','laugh','point','nervous','proud','wave'][i]),reaction[1]);
    finish(!directing&&i!==0&&random()<(i===4?.65:.24));
   },directing?'Direct':'Your cue']),...production()]);
  }
  const reactions=actions.map((_,i)=>D.reactions.slice(i*3,i*3+3));
  function finish(fail){
   if(!fail)q.push(scene[2],scene[3]);
   q.push(cue(cmd[2],'cut'),cue(pick(fail?D.failed:D.success),fail?'shake':'celebrate'),()=>{
    if(auto)return idle();
    phase='review';menu((fail?'Outtake':'Print it')+'  /  '+movies[movie].title+'  /  Take '+take,production());
   });
  }
  function open(){
   if(disposed||paused)return;
   if(phase!=='idle'&&!auto){menu('On set · '+movies[movie].title,[['Resume',()=>{},'Take'],...production()]);return;}
   clear();auto=false;phase='casting';q.push(cue(pick(greetings),'welcome'),films);
  }
  function tick(dt){
   if(disposed||paused)return;
   remaining-=dt;
   if(remaining>0||busy&&ui.playing()&&remaining>-12)return;
   if(!q.length){
    if(random()<.44){auto=true;role=8;movie=pick(indices);take=0;start();}
    else q.push(...pick(D.banter),...(random()<.35?[pick(notes)]:[]),idle);
   }
   let next=q.shift();
   if(typeof next==='function'){next();return;}
   if(typeof next==='number')next=cue(next);
   const l=next.text?{w:3,text:next.text}:D.lines[next.id];
   remaining=Math.max(1.7,l.text.length*.058+.65);busy=l.w!==3;
   ui.line(l,next.move,next.id);
  }
  const indices=movies.map((_,i)=>i);
  return {tick,open,dispose(){disposed=true;clear();ui.reset();},get state(){return {phase,auto,movie,role,take,paused};}};
 }

 // Native glTF bind space. Bone translations are retained so neither reach nor
 // a shortened step can change limb length. Rotations flow through linked nodes.
 function skeleton(B,node,index){
  const joints={};
  for(const n of node?.getDescendants()||[]){
   const key=n.name.split('Set_')[1];if(key)joints[key]=n;
  }
  if(!joints.Root||!joints.RGrip)return null;
  const V=B.Vector3,Q=B.Quaternion,v=(...a)=>new V(...a),director=index===0;
  const sides=['L','R'],origin=node.position.clone(),scale=node.scaling.y;
  const between=(a,b)=>{
   const u=a.normalizeToNew(),w=b.normalizeToNew(),cross=V.Cross(u,w);
   if(V.Dot(u,w)<-.99999)return Q.RotationAxis(V.Cross(u,Math.abs(u.x)<.9?v(1,0,0):v(0,1,0)).normalize(),Math.PI);
   return new Q(cross.x,cross.y,cross.z,1+V.Dot(u,w)).normalize();
  };
  const rotate=(joint,q)=>{joint.rotationQuaternion=q;};
  function chain(side,keys){
   const [upper,lower,end]=keys.map(k=>joints[side+k]);
   const a=upper.position.clone(),u=lower.position.clone(),l=end.position.clone();
   const len=u.length(),tip=l.length(),rest=a.add(u).add(l);
   return {rest,solve(target,pole,orientation){
    const d=target.subtract(a),r=Math.min(len+tip-.00001,Math.max(Math.abs(len-tip)+.00001,d.length()));
    d.normalize();
    const x=(r*r+len*len-tip*tip)/(2*r);
    const perp=pole.subtract(d.scale(V.Dot(d,pole))).normalize();
    const upperVec=d.scale(x).add(perp.scale(Math.sqrt(Math.max(0,len*len-x*x))));
    const lowerVec=d.scale(r).subtract(upperVec);
    const q=between(u,upperVec),p=between(l,lowerVec);
    rotate(upper,q);rotate(lower,q.conjugate().multiply(p));
    rotate(end,p.conjugate().multiply(orientation));
   }};
  }
  const limbs=sides.map((side,i)=>{
   const arm=chain(side,['Arm','Elbow','Hand']),leg=chain(side,['Hip','Knee','Foot']);
   return {arm,leg,side,s:i?-1:1,hand:arm.rest.clone(),dir:joints[side+'Index'].position.clone(),orientation:Q.Identity()};
  });
  let seated=0,grip=0,thumb=0,point=0,look=0;
  function tick({dt,move,t,walk,step,low,gaze,sit,partner}){
   const ease=1-Math.exp(-dt*9),beat=Math.sin(7*t);
   seated+=((sit?1:0)-seated)*(1-Math.exp(-dt*4));
   const drop=director?low*.22+walk*.035:seated*(1.265-.595/scale)+walk*.065;
   const shift=v(0,-drop,director?-low*.068:-seated*.35/scale);
   joints.Root.position.copyFrom(shift);
   look+=(Math.min(.66,Math.max(-.66,gaze))-look)*ease;
   const turn=look;
   rotate(joints.Head,Q.RotationYawPitchRoll(-turn+(move==='shake'?.21*beat:0),.03*Math.sin(2*t)+(move==='nod'?.14*beat:move==='review'?.2:0),move==='laugh'?.07*beat:0));
   const clap=move==='clap',salute=move==='approve',finger=move==='point'||move==='places';
   grip+=((finger||salute||move==='proud'?1:0)-grip)*ease;
   point+=((finger?1:0)-point)*ease;thumb+=((salute?1:0)-thumb)*ease;
   for(const limb of limbs){
    const {side,s,arm,leg,dir}=limb;
    const foot=leg.rest.subtract(shift);
    const stride=step+(s<0?Math.PI:0);
    foot.z+=walk*Math.sin(stride)*.15/scale;
    foot.y+=walk*Math.max(0,Math.cos(stride))*.085/scale;
    foot.x-=s*seated*.18;
    leg.solve(foot,v(.09*s,0,1),Q.Identity());
    // Targets are wrist centres. Forward is the positive Z axis in the asset.
    const sign=s>0,meeting=partner&&sign===(index===1);
    let p=director?arm.rest.clone():v(.34*s,.15,.09),aim=director?dir:v(.02*s,-1,.16);
    if(!director){
     p.y+=seated*.16;p.z+=seated*.24;
     if(seated>.4)aim=v(-.3*s,-.18,1);
    }
    if(walk>.05){
     p=V.Lerp(p,v(.27*s,director?.98:.19,-.16*Math.sin(stride)),walk);aim=v(0,-1,0);
    }else if(partner){
     if(meeting){p=v(.061*s/scale,1.376/scale-1.25,.375/scale);aim=v(0,1,0);}
    }else if(clap){
     p=v(s*(.062+.065*(1+beat)),1.26,.32);aim=v(-.22*s,.84,.5);
    }else if(move==='cross'){
     p=v(-.116*s,1.145+s*.06,.19);aim=v(-s,0,.08);
    }else if(move==='facepalm'&&sign){
     p=v(.035,1.45,.165);aim=v(-.15,1,-.12);
    }else if(salute&&sign){
     p=v(.24,1.32,.31);aim=v(-.46,.7,.42);
    }else if(finger&&!sign){
     p=director?v(-.31,1.34,.34):v(-.43,.71,.53);aim=v(-.31,.05,1);
    }else if(['welcome','wave','celebrate','dance'].includes(move)&&(sign||move==='celebrate'||move==='dance')){
     p=director?v(.32,1.48,.22):v(s*(.54+.09*beat),.96+.06*s*beat,.29);
     aim=v(.48*beat,1,move==='welcome'?-.45*beat:.18);
    }else if(move==='shrug'||move==='improv'||move==='script'){
     p=director?v(.34*s,1.24,.27):v(.61*s,.64,.33);aim=v(s,.28,.42);
    }else if(move==='proud'||move==='pay'){
     p=director?v(.196*s,1.08,.055):v(.28*s,.32,.08);aim=v(-.22*s,-1,.18);
    }else if(move==='nervous'||move==='forget'){
     p=v(s*(.09+.025*beat),.39,.295);aim=v(-s,-.2,.38);
    }else if(director&&['review','fault','message'].includes(move)&&sign){
     p.y+=.036*beat;p.z+=.022;aim=v(-.22,-.31,1);
    }
    V.LerpToRef(limb.hand,p,ease,limb.hand);
    // Align the palm plane as well as the fingers at the shared contact mark.
    const wrist=meeting?Q.RotationYawPitchRoll(.94*s,0,0).multiply(between(v(.105*s,-.083,-.009),aim)):between(dir,aim);
    Q.SlerpToRef(limb.orientation,wrist,ease,limb.orientation);
    arm.solve(limb.hand,v(.65*s,-1,-.52),limb.orientation);
    const curl=(amount)=>Q.RotationAxis(v(.65,s*.7,0).normalize(),s*amount);
    rotate(joints[side+'Grip'],curl(grip*1.03));
    rotate(joints[side+'Index'],curl((grip-point)*.9+(move==='welcome'?.28*(1+beat):0)));
    rotate(joints[side+'Thumb'],Q.RotationYawPitchRoll(0,-.74*thumb,0));
   }
  }
  return {tick,origin,get seated(){return seated;}};
 }


 // Build small additive poses in model space once. Keep original skin and materials intact.
 function rig(B,node,director,articulated){
  const tracks=[];
  if(!node)return tracks;
  const inv=node.computeWorldMatrix(true).clone().invert();
  const ramp=x=>Math.min(1,Math.max(0,x));
  for(const mesh of node.getChildMeshes()){
   if(mesh.morphTargetManager||!mesh.getTotalVertices())continue;
   const rest=mesh.getVerticesData('position');if(!rest)continue;
   const toLocal=mesh.computeWorldMatrix(true).multiply(inv),back=toLocal.clone().invert();
   const manager=new B.MorphTargetManager(node.getScene());
   manager.freezeUpdates=true;
   const p=new B.Vector3(),v=new B.Vector3();
   const poses=director?['jawOpen','nod','shake','laugh','stride','liftLeft','liftRight','crouch']:['jawOpen','nod','shake','laugh','wave','point','shrug'];
   const lips={jawOpen:1,visemeE:.52,visemeO:.55,visemeU:.32};
   if(articulated)poses.length=1;
   poses.push('visemeE','visemeO','visemeU');
   for(const pose of poses){
    const a=new Float32Array(rest);let changed=false;
    for(let i=0;i<a.length;i+=3){
     B.Vector3.TransformCoordinatesFromFloatsToRef(rest[i],rest[i+1],rest[i+2],toLocal,p);
     const {x,y,z}=p,h=director?y: (y+1.25)*.68;
     const head=ramp((h-1.37)/.1),arm=director?0:ramp((Math.abs(x)-.29)/.38)*ramp((y+.05)/.25);
     let dx=0,dy=0,dz=0;
     if(director){
      const leg=ramp((.83-y)/.55),left=ramp(.5-x*16);
      if(pose==='stride')dz=.16*leg*(2*left-1);
      if(pose==='liftLeft')dy=.06*leg*left;
      if(pose==='liftRight')dy=.06*leg*(1-left);
      if(pose==='crouch'){
       dy=-.24*ramp(y/.83);
       dz=.15*ramp(1-Math.abs(y-.44)/.36)-.08*ramp(1-Math.abs(y-.86)/.38);
      }
     }
     if(lips[pose]){
      const lip=ramp(1-Math.abs(h-(director?1.47:1.51))/.043)*ramp(1-Math.abs(x)/.067)*ramp((z-.025)*22);
      dy=-.014*lip*lips[pose];
      if(pose==='visemeE')dx=x*.18*lip;
      if(pose==='visemeO'||pose==='visemeU'){dx=-x*.26*lip;dz=.008*lip;}
     }
     if(pose==='nod'){dy=-z*.2*head;dz=(h-1.4)*.22*head;}
     if(pose==='shake'){dx=z*.23*head;dz=-x*.23*head;}
     if(pose==='laugh'){dy=.025*ramp((h-.9)*2);dz=-.04*head;}
     if(pose==='wave'&&x>0){dy=.46*arm;dx=-.09*arm;dz=.16*arm;}
     if(pose==='point'&&x<0){dz=.34*arm;dy=.3*arm;dx=.15*arm;}
     if(pose==='shrug'){dy=.115*arm;dz=.13*arm;}
     if(!(dx||dy||dz))continue;
     B.Vector3.TransformNormalFromFloatsToRef(dx,dy,dz,back,v);changed=true;
     a[i]+=v.x;a[i+1]+=v.y;a[i+2]+=v.z;
    }
    if(!changed)continue;
    const t=new B.MorphTarget(pose,0,node.getScene());t.setPositions(a);manager.addTarget(t);
    if(!lips[pose])tracks.push(t);
   }
   manager.freezeUpdates=false;
   if(manager.numTargets)mesh.morphTargetManager=manager;else manager.dispose();
  }
  return tracks;
 }
 function mount(k,ask,caption,hide){
  root.VoidVoiceClips?.registerStudio?.(D.lines);
  const B=k.B,find=name=>k.scene.getTransformNodeByName(name);
  const nodes=['studio-camera-operator','studio-cast-1','studio-cast-2'].map(find);
  const bodies=nodes.map((n,i)=>skeleton(B,n,i));
  const tracks=nodes.map((n,i)=>rig(B,n,!i,bodies[i])),base=nodes.map(n=>n?.rotation.y);
  const camera=find('studio-tripod'),home=camera?.rotation.y;
  const names=['Director','Actor 1','Actor 2','You'],voices=['studio-director','studio-one','studio-two'];
  const tally=B.MeshBuilder.CreateSphere('studio-tally',{diameter:.042},k.scene);
  tally.parent=camera||k.parent;tally.position.set(0,1.54/(camera?.scaling.y||1),0);
  const red=k.own(new B.StandardMaterial('studio-rec',k.scene));red.emissiveColor=new B.Color3(1,.025,.01);tally.material=red;
  // Feed the desk monitor from a second lens without moving the player's head.
  const lens=k.own(new B.FreeCamera('studio-lens',new B.Vector3(2.75,1.49,-2.25),k.scene));
  lens.parent=k.parent;lens.minZ=.55;lens.maxZ=20;
  const monitor=B.MeshBuilder.CreatePlane('studio-playback',{width:.91,height:.48,sideOrientation:B.Mesh.DOUBLESIDE},k.scene);
  monitor.parent=k.parent;monitor.position.set(-4.85,1.28,-4.612);monitor.rotation.y=Math.PI;
  const feed=k.own(new B.RenderTargetTexture('studio-feed',{width:480,height:256},k.scene,false));
  feed.activeCamera=lens;feed.refreshRate=4;
  feed.renderList=k.parent.getChildMeshes().filter(m=>m!==monitor&&m!==tally);
  const screen=k.own(new B.StandardMaterial('studio-feed',k.scene));
  screen.disableLighting=true;screen.emissiveTexture=feed;monitor.material=screen;
  const lamp=k.own(new B.PointLight('studio-fill',new B.Vector3(0,2.8,.6),k.scene));
  lamp.parent=k.parent;lamp.range=5;lamp.intensity=0;
  let fov=.76,low=false,recording=false;
  function roll(on){
   recording=on;tally.setEnabled(on&&!!camera);
   if(on&&!k.scene.customRenderTargets.includes(feed))k.scene.customRenderTargets.push(feed);
   if(!on){const i=k.scene.customRenderTargets.indexOf(feed);if(i>=0)k.scene.customRenderTargets.splice(i,1);}
  }
  let pair=0,pairTime=0,seat=false,crouch=0,gait=0;
  function blocking(dt){
   const actors=bodies.slice(1);
   if(!actors.every(Boolean))return;
   const free=Math.abs(walker.z-1.37)>.9||Math.abs(walker.x)>2.52;
   const goal=pairTime>0&&free?1:0;
   const previous=pair;
   if(!free)pairTime=0;
   pairTime=Math.max(0,pairTime-dt);
   pair+=Math.sign(goal-pair)*Math.min(Math.abs(goal-pair),dt*.85);
   for(let i=1;i<=2;i++){
    const home=bodies[i].origin,side=Math.sign(home.x);
    const x=home.x*(1-pair)+side*.405*pair;
    if(Math.hypot(x-walker.x,home.z-walker.z)<.76){pair=previous;break;}
   }
   for(let i=1;i<=2;i++){
    const n=nodes[i],home=bodies[i].origin;
    n.position.x=home.x*(1-pair)+Math.sign(home.x)*.405*pair;
    const obstacle=walkingLocation.solids.find(o=>o.id===n.name);
    if(obstacle)obstacle.position[0]=n.position.x;
   }
   return Math.sign(pair-previous);
  }
  const mark=nodes[0]?.position.clone();
  // Rehearsal dolly lane behind the tripod. Reverse along the same path if the player joins.
  let distance=0,step=0,pace=0,patrol=false;
  function block(dt){
   const op=nodes[0];if(!op)return;
   const dest=patrol?2.5:0;
   const next=distance+Math.sign(dest-distance)*Math.min(Math.abs(dest-distance),dt*.77);
   const x=mark.x-Math.max(0,next-.65),z=mark.z-Math.min(.65,next);
   const moving=Math.abs(next-distance)>1e-5&&Math.hypot(x-walker.x,z-walker.z)>.85;
   pace+=((moving?1:0)-pace)*(1-Math.exp(-12*dt));
   if(!moving)return;
   step+=Math.abs(next-distance)*Math.PI/.32;
   const heading=Math.atan2(x-op.position.x,z-op.position.z);
   op.position.x=x;op.position.z=z;distance=next;
   const wall=walkingLocation.solids.find(s=>s.id==='studio-director');
   const spot=walkingLocation.interactions.find(s=>s.id==='vr-studio-director');
   for(const item of [wall,spot])if(item){item.position[0]=x;item.position[2]=z;}
   return heading;
  }
  let yaw=home,who=-1,move='',age=0,elapsed=0,focus=false,owned=false;
  const stop=()=>{if(owned&&voices.includes(root.VoidAudio?.voiceStatus?.id))root.VoidAudio.cancel();owned=false;hide();};
  function reset(){pairTime=0;seat=false;patrol=false;yaw=home;move='';who=-1;focus=false;roll(false);low=false;fov=.76;lamp.intensity=0;}
  reset();
  let movies=D.movies;
  try{movies=productions(localStorage.getItem(key));}catch{}
  const game=create({
   menu:ask,stop,reset,playing:()=>owned&&root.VoidAudio?.voiceStatus?.active,
   line(l,action){
    patrol=game.state.phase==='idle'&&l.w!==0;
    if(action==='celebrate'&&bodies.slice(1).every(Boolean))pairTime=2.75;
    seat=game.state.phase==='idle'&&l.w!==0;
    who=l.w;age=0;move=action||(['nod','shrug','point','laugh'][Math.floor(Math.random()*4)]);
    if(['places','wide','reset','wrap','recover'].includes(move))yaw=home;
    if(move==='action')roll(true);
    if(move==='places'||move==='reset'){low=false;fov=.76;}
    if(move==='light'||move==='romance'||move==='drama'){
     lamp.diffuse=B.Color3.FromHexString(move==='drama'?'#568aff':'#ff69af');lamp.intensity=4;
    }
    if(move==='recover'||move==='cut')lamp.intensity=0;
    if(move==='angle')low=true;
    if(move==='close')fov=.29;
    if(move==='wide'){low=false;fov=.94;}
    if(['cut','fault','wrap','reset'].includes(move))roll(false);
    if(move==='recover')roll(true);
    if(move==='close'||move==='angle')yaw=move==='close'?-.27:-.895;
    focus=move==='welcome'||move==='point'||who===3;
    caption(names[who],l.text);
    owned=who<3&&!!root.VoidVoiceClips?.has(voices[who],l.text);
    if(owned)root.VoidAudio?.speakNearby(voices[who],l.text,nodes[who]);
   }
  },Math.random,movies);
  k.every(dt=>{
   if(mode==='walking'||mode==='vr-seated')game.tick(dt);
   elapsed+=dt;age+=dt;
   const ease=1-Math.exp(-dt*7),beat=Math.sin(age*7),pulse=.5+.5*beat;
   if(camera)camera.rotation.y+=(yaw-camera.rotation.y)*ease;
   if(recording){
    lens.rotation.y=camera?.rotation.y??-.68;
    lens.position.y+=((low?.73:1.49)-lens.position.y)*ease;
    lens.rotation.x+=((low?-.16:fov<.4?0:.1)-lens.rotation.x)*ease;
    lens.fov+=(fov-lens.fov)*ease;
   }
   const heading=block(dt),crossing=blocking(dt);
   gait+=((crossing ? .85 : 0)-gait)*ease;
   crouch+=((low&&recording?1:0)-crouch)*ease;
   nodes.forEach((n,i)=>{
    if(!n)return;
    let target=base[i];
    if(focus&&Math.hypot(walker.x-n.position.x,walker.z-n.position.z)>.6)target=Math.atan2(walker.x-n.position.x,walker.z-n.position.z);
    else if(i&&who>=0&&who<3&&nodes[who]&&who!==i)target=Math.atan2(nodes[who].position.x-n.position.x,nodes[who].position.z-n.position.z);
    const gaze=target;
    if(bodies[i]&&i){
     target=seat||bodies[i].seated>.06?Math.PI:base[i];
     if(pair>0)target=(i===1?1:-1)*Math.PI/2;
    }
    if(!i&&heading!==undefined)target=heading;
    if(!i&&recording&&heading===undefined)target=base[i];
    const angle=target-n.rotation.y;
    n.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*ease*.5;
    const active=age<2.3&&(i===who||i&&['celebrate','drama','romance','dance','improv','places'].includes(move));
    if(bodies[i]){
     let pose=active?move:'idle';
     if(!i){
      if(move==='celebrate')pose=age<1.25?'clap':'approve';
      if(move==='shake')pose=age<1.2?'facepalm':'shake';
      if(move==='cut')pose='review';
      if(move==='recover')pose='point';
      if(move==='reset')pose='cross';
      if(!recording&&who!==0&&!patrol&&pace<.02)pose='proud';
     }
     if(i&&pose==='drama')pose='point';
     if(i&&pose==='romance')pose='wave';
     const look=gaze-n.rotation.y;
     bodies[i].tick({dt,move:pose,t:elapsed,walk:i?gait:pace,step:i?pair*13:step,low:i?0:crouch,
      gaze:Math.atan2(Math.sin(look),Math.cos(look)),sit:!!i&&seat&&!pair,partner:!!i&&pair>.91});
    }
    for(const t of tracks[i]){
     let weight=0;
     if(active){
      if(t.name==='nod')weight=.25+.35*pulse;
      if(t.name==='shake'&&['shake','forget','nervous','wrong','robot','fault'].includes(move))weight=beat;
      if(t.name==='laugh'&&['laugh','dance','celebrate','proud'].includes(move))weight=pulse;
      if(t.name==='wave'&&['wave','dance','celebrate','early'].includes(move))weight=.7+.3*beat;
      if(t.name==='point'&&['point','drama','pay'].includes(move))weight=.95;
      if(t.name==='shrug'&&['shrug','script','nervous','light','improv','romance'].includes(move))weight=.6+.4*pulse;
     }else if(t.name==='nod')weight=.06*Math.sin(elapsed*1.6+i);
     if(t.name==='stride')weight=Math.sin(step)*pace;
     if(t.name==='liftLeft')weight=Math.max(0,Math.cos(step))*pace;
     if(t.name==='liftRight')weight=Math.max(0,-Math.cos(step))*pace;
     if(t.name==='crouch')weight=low&&recording?1:0;
     t.influence+=(weight-t.influence)*ease;
    }
   });
  });
  return game;
 }
 const api={create,mount,editor,productions};
 if(typeof module==='object')module.exports=api;else root.VoidMovieStudio=api;
})(globalThis);
