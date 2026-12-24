(function(root){
 'use strict';
 const D=root.VoidStudioScript||require('./vr-studio-script.js');
 const Idle=root.VoidStudioIdle||(typeof require==='function'?require('./vr-studio-idle.js'):null);
 // TEMPORARY: studio-cover start
 const Cover=root.VoidStudioCover||(typeof require==='function'?require('./vr-studio-cover.js'):null);
 // TEMPORARY: studio-cover end
 const actions=['Follow the script','Improvise','Cheesy pickup line','Dramatic pose','Act nervous','Act overly confident','Flirt with a co-star'];
 const castingLabels=['Watch both actors','Participate in the M role','Select a different performance','Repeat the previous performance','Finish filming'];
 const controls=['Change angle','Close-up','Wide shot','More dramatic','More romantic','More ridiculous','Improvise'];
 const part=['I want the truth.','Back me up here.','Miss me?','I have a few questions.','Who authorized this expense?','I found your fault.','Nothing to see here.'];
 const key='vr-studio-productions-v1',holdKey='vr-studio-discussion-hold';
 function discussionHold(){
  try{return Math.min(90,Math.max(8,Number(localStorage.getItem(holdKey))||17));}catch{return 17;}
 }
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
  box.innerHTML='<summary>Movie studio · productions</summary><p>Edit the title, pitch, player line and recorded scene (0–5). Duplicate a row to add a production. Local to this browser from the next visit.</p><label>Minimum seconds per discussion arrangement <input type="number" min="8" max="90" step="1"></label><textarea style="width:100%" rows="14"></textarea><button type="button">Save productions</button> <button type="button">Restore defaults</button> <output></output>';
  const hold=box.querySelector('input');hold.value=discussionHold();
  const field=box.querySelector('textarea'),out=box.querySelector('output');
  const reset=()=>field.value=JSON.stringify(D.movies.map((m,scene)=>({...m,scene})),null,2);
  reset();field.value=localStorage.getItem(key)||field.value;
  box.querySelector('button').onclick=()=>{try{if(!hold.reportValidity())return;localStorage.setItem(key,JSON.stringify(productions(field.value)));localStorage.setItem(holdKey,hold.value);out.textContent='Saved.';}catch(e){out.textContent=e.message;}};
  box.querySelectorAll('button')[1].onclick=()=>{localStorage.removeItem(key);localStorage.removeItem(holdKey);hold.value=discussionHold();reset();out.textContent='Restored.';};
  panel.prepend(box);
 }
 // Avoid repeating the same introduction on consecutive visits in one session.
 let lastIntro, lastScript;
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
  function idle(){setup=slot=null;rolling=held=false;ui.duo?.stop();clear();phase='idle';auto=false;ui.reset();remaining=6+random()*6;}
  function wrap(){clear();phase='wrap';q.push(cue(cmd[13],'wrap'));cueBanter('The End of Filming','wrap');q.push(idle);}
  const decline=['Leave set',idle,'Exit'];
  function menu(prompt,options){
   paused=true;
   ui.menu(prompt,[...options,decline].map(([s,f,g])=>[s,()=>{if(disposed)return;paused=false;f();},g]));
  }
  function films(){
   ui.duo?.stop();clear();phase='casting';
   const options=movies.map((m,i)=>[m.title,()=>{movie=i;take=0;roles();},'Scripts']);
   if(ui.duo&&movies.length){
    const next=lastScript=pickRow(indices.filter(i=>movies.length===1||i!==lastScript));
    options.unshift(['Roll '+movies[next].title,()=>{movie=next;take=0;roles();},'Today’s shoot']);
   }
   if(ui.duo)options.unshift(['Paired takes',openLibrary,'Stage']);
   if(ui.duo?.install||ui.duo?.list.some(t=>t.label))options.unshift(['Directed takes',()=>openLibrary(true),'Stage']);
   menu('Choose a production · Directed takes to watch or join, Scripts to act',options);
  }
  async function openLibrary(directed=false){
   const duo=ui.duo;
   const show=()=>directed?directMenu():library();
   if(duo.list.length||!duo.install)return show();
   phase='importing';
   ui.pairCaption?.('Paired takes','Loading…');
   try{await duo.install();if(!disposed)show();}
   catch(err){console.warn('[Studio library]',err);if(!disposed)library('Studio library unavailable · retry or import a ZIP',true);}
  }
  function library(message,retry=false){
   const duo=ui.duo;
   phase='casting';
   menu(message||(duo.list.length?'Paired takes · choose a scene':'No takes installed · import an M/F animation ZIP'),[
    ...(retry?[['Retry',openLibrary,'Stage']]:[]),
    ...duo.list.map(t=>[t.title,()=>choose(t),'Scenes']),
    ['Import M/F ZIP',()=>{
     phase='importing';const input=document.createElement('input');
     input.type='file';input.accept='.zip';
     input.oncancel=()=>{if(!disposed)library();};
     input.onchange=async()=>{
      try{await duo.load(input.files[0]);if(!disposed)library();}
      catch(err){if(!disposed)library('Import failed · '+String(err.message).replace(/[<>&]/g,'').slice(0,100));}
     };
     input.click();
    },'Local library'],['Back to scripts',films,'Production']
   ]);
  }
  function choose(t){
   const duo=ui.duo;
   function begin(slot){
    clear();phase='paired';auto=false;
    if(ui.ready&&!ui.ready())q.push(()=>duo.start(t,slot));
    else duo.start(t,slot);
    ui.pairCaption?.(t.title,slot);
   }
   const options=[['Watch',()=>begin('watch'),'View'],['Play M',()=>begin('M'),'View']];
   if(duo.current===t&&t.manual)options.push(['Restart take',()=>{duo.stop();begin('watch');},'Stage']);
   if(duo.current)options.push(['Change scene',()=>library(),'Stage']);
   else options.push(['Back to takes',()=>library(),'Stage']);
   if(t.manual){
    options.push([t.loop?'Cycle · repeat':'Cycle · hold end',()=>{t.loop=!t.loop;choose(t);},'Timing']);
    if(t.mismatch)options.push([t.repeatShort?'Short clip · repeat':'Short clip · hold',()=>{t.repeatShort=!t.repeatShort;choose(t);},'Timing']);
   }
   menu(t.title+' · F opens the set controls',options);
  }
  // One queue owns speech, stage motion and casting for this visit.
  let setup=null,slot=null,previous=null,run=0,rolling=false,held=false,approached=false,rehearseHold=0;
  const previousEvent={},recent=[],said=new Map();
  const book=D.direction;
  const extra=book.expansion||{};
  const recorded=new Map(book.lines.map((line,i)=>[line.text,i]));
  const cameras=['wide','close','angle'];
  function cueExtra(pool,move){
   if(!pool?.length)return;
   const id=pickRow(pool),line=book.lines[id];
   q.push({direction:id,move:line.w===0?move:undefined});
  }
  function cueBanter(scene,move){
   const row=(extra.banter||[]).find(item=>item.scene===scene);
   if(!row)return;
   for(const id of row.ids){
    const line=book.lines[id];
    q.push({direction:id,move:line.w===0?move:undefined});
   }
  }
  function event(name,move,kind){
   let pool=book.events[name].filter(row=>kind==='single'?row.length===1:kind==='exchange'?row.length>1:true);
   if(name==='approach'&&pool.length>1)pool=pool.filter(row=>row!==lastIntro);
   if(name==='introduce'){
    const intro={Bodyguard:0,De:3,Read:2,Slide:1}[setup.title];
    const scene=book.events.introduce[intro];
    pool=scene&&!recent.includes(scene)?[scene]:pool.filter(row=>row.length===1);
   }
   if(name==='direct')pool=pool.filter(row=>book.lines[row[0]].text!=='And... action!');
   const choices=pool.filter(row=>row!==previousEvent[name]&&!recent.includes(row));
   const row=previousEvent[name]=choices.length?pickRow(choices):pool.find(r=>r!==previousEvent[name])||pool[0];
   if(name==='approach')lastIntro=row;
   recent.push(row);if(recent.length>10)recent.shift();
   for(const id of row){
    const line=book.lines[id];
    const direction=name==='angle'&&/close-up/i.test(line.text)?'close':move;
    q.push({direction:id,move:line.w===0?direction:line.tag==='[laughs]'?'laugh':undefined});
   }
  }
  function pickRow(pool){return pool[Math.floor(random()*pool.length)];}
  const sceneName=t=>t.label||t.title;
  function sceneBeat(kind,move){
   const pool=D.performances?.[setup?.title]?.[kind];
   if(!pool?.length)return;
   const key=setup.title+'|'+kind;
   let bag=said.get(key);
   if(!bag?.length){bag=pool.slice();said.set(key,bag);}
   const row=bag.splice(Math.floor(random()*bag.length),1)[0];
   for(const line of row){
    const id=recorded.get(line.text),beat=line.move||(line.w===0?move:undefined);
    if(id!=null)q.push({direction:id,move:beat});
    else q.push({spoken:{w:line.w,text:line.text,tag:line.tag},move:beat});
   }
  }
  function leaveStage(){
   clear();ui.duo.stop();ui.reset();rolling=held=false;slot=null;
  }
  function finishStage(){
   rehearseHold=4;
   leaveStage();setup=null;phase='returning';event('leave','wave');cueBanter('The End of Filming','wave');q.push(idle);
  }
  function stageMenu(prompt,options){
   paused=true;
   ui.menu(prompt,[...options,['Normal studio activities',idle,'Studio'],['Leave session',()=>{idle();ui.exit?.();},'Exit']].map(([label,fn,group])=>[label,()=>{if(!paused||disposed)return;paused=false;fn();},group]));
  }
  function selectScene(t,repeat=false){
   leaveStage();phase='offering';setup=t;if(!repeat)run=0;
   event(repeat?'retake':'introduce','point');
   if(!repeat)cueBanter('The Plot','point');
   sceneBeat('before','places');
   event('offer','welcome',random()<.7?'single':'exchange');
   cueExtra(extra.offer,'welcome');
   q.push(cast);
  }
  function cast(){
   phase='casting-take';
   stageMenu(sceneName(setup)+' · '+setup.pitch+' · Take '+(run+1),[
    [castingLabels[0],()=>shoot('watch'),'Casting'],
    [castingLabels[1],()=>shoot('M'),'Casting'],
    [castingLabels[2],changeScene,'Stage'],
    [castingLabels[3],repeatPrevious,'Stage'],
    [castingLabels[4],finishStage,'Studio'],
    ['Request another take',()=>selectScene(setup,true),'Stage'],
    ['Choose another scene',changeScene,'Stage']
   ]);
  }
  function repeatPrevious(){
   if(!previous?.take||!previous.slot){
    event('retake','shake');
    q.push(cast);
    return;
   }
   const again=previous;
   leaveStage();phase='offering';setup=again.take;
   event('retake','point');
   sceneBeat('before','places');
   q.push(()=>shoot(again.slot));
  }
  function rehearse(list){
   const fresh=list.filter(t=>t!==setup);
   setup=pickRow(fresh.length?fresh:list);
   auto=true;phase='offering';
   event('introduce','point');
   sceneBeat('before','places');
   q.push(()=>shoot('watch',true));
  }
  function changeScene(){
   leaveStage();phase='selecting';event('selection','point');
   q.push(()=>directMenu());
  }
  function directMenu(){
   phase='selecting';
   const list=ui.duo.list.filter(t=>t.label);
   if(!list.length){library('No compatible directed scenes installed');return;}
   const fresh=list.filter(t=>t!==setup);
   stageMenu('Director’s call · choose a scene',[
    ...(fresh.length?[['Surprise me',()=>selectScene(pickRow(fresh)),'Director']]:[]),
    ...list.map(t=>[sceneName(t),()=>selectScene(t),'Scenes'])
   ]);
  }
  function shoot(view,unattended=false){
   clear();auto=false;slot=view;run++;phase='rehearsal';
   previous={take:setup,slot:view};
   if(view==='M')event('change','point');
   event(view==='M'?'join':'watch','welcome');
   sceneBeat(view==='M'?'join':'watch',view==='M'?'wave':'nod');
   cueExtra(extra.tease,'nod');
   if(view==='M')cueBanter('The New Talent','wave');
   event('position','places');event('rehearse','nod');
   cueExtra(extra.direct,'point');
   if(random()<.5){event('angle',pick(cameras),'exchange');cueBanter('The Camera','angle');}
   event('film','point');
   const mistake=random()<.24;
   q.push(()=>{
    phase='filming';rolling=true;ui.duo.start(setup,view);ui.stage?.(true);
    ui.pairCaption?.(sceneName(setup),slot);
   });
   q.push({direction:book.events.direct.at(-1)[0],move:'action'},()=>{remaining=Math.max(1,setup.duration*.28);});
   sceneBeat('during','point');
   if(view==='M')sceneBeat('aside','rest');
   event('direct','point','single');
   cueExtra(extra.direct,'point');
   event('angle',pick(cameras),'single');
   q.push(()=>{remaining=Math.max(2,setup.duration*.55);});
   sceneBeat('during','point');
   q.push(()=>{
    rolling=false;ui.stage?.(false);ui.duo.stop();slot=null;phase='review-take';
    event('cut','cut');
    if(mistake){
     event(random()<.5?'character':'mistake','facepalm');
     event('failed','shake');
    }else event('success','celebrate');
    event('after','nod');
    sceneBeat('after','nod');
    cueExtra(random()<.5?extra.actor1:extra.actor2,'nod');
    q.push(()=>unattended?idle():cast());
   });
  }
  function setControls(){
   stageMenu(sceneName(setup)+' · Take '+run,[
    ['Resume',()=>{},'Set'],
    ...(rolling?[['Change angle',()=>{const rest=q.splice(0);event('angle',pick(cameras),'single');q.push(...rest);},'Camera']]:[]),
    ['Take a break',()=>{
     held=true;ui.stage?.(false);ui.duo.suspend?.(true);
     const rest=q.splice(0);
     event('break','review');
     q.push(()=>stageMenu('On break',[
      ['Resume take',()=>{event('recover','point');q.push(()=>{held=false;if(rolling){ui.duo.suspend?.(false);ui.stage?.(true);}},...rest);},'Set'],
      ['Choose another scene',changeScene,'Stage']
     ]));
    },'Set'],
    ['Request another take',()=>selectScene(setup,true),'Stage'],
    ['Choose another scene',changeScene,'Stage'],
    ['Change cast',()=>{leaveStage();phase='offering';event('change','point');q.push(cast);},'Casting'],
    [castingLabels[3],repeatPrevious,'Stage'],
    [castingLabels[4],finishStage,'Studio']
   ]);
  }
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
   if(disposed||paused||phase==='importing')return;
   if(setup){if(held)return;if(phase==='filming'||phase==='rehearsal')setControls();else{clear();cast();}return;}
   if(ui.duo?.current){choose(ui.duo.current);return;}
   if(phase==='paired'){clear();library();return;}
   if(phase!=='idle'&&!auto){menu('On set · '+movies[movie].title,[['Resume',()=>{},'Take'],...production()]);return;}
   clear();auto=false;phase='casting';q.push(cue(pick(greetings),'welcome'));cueExtra(extra.greet,'welcome');q.push(films);
  }
  function tick(dt){
   if(disposed||paused)return;
   if((ui.duo?.current&&!setup)||phase==='importing')return;
   if(['paired','rolling','rehearsal'].includes(phase)&&ui.ready&&!ui.ready())return;
   remaining-=dt;
   if(remaining>0||busy&&ui.playing()&&remaining>-12)return;
   if(!q.length){
    const performing=!!ui.duo?.current||['filming','rehearsal','paired','review-take','offering','casting-take','importing','returning'].includes(phase);
    if(performing)return;
    const labeled=(ui.duo?.list||[]).filter(t=>t.label&&t.duration>0);
    if(rehearseHold)rehearseHold--;
    else if(phase==='idle'&&labeled.length&&random()<.16)rehearse(labeled);
    else if(ui.duo&&random()<.22){auto=true;event('ambient','nod');cueExtra(random()<.5?extra.actor1:extra.actor2,'nod');q.push(idle);}
    else if(extra.banter?.length&&random()<.34){auto=true;const scene=pickRow(extra.banter);for(const id of scene.ids){const line=book.lines[id];q.push({direction:id,move:line.w===0?'nod':undefined});}q.push(idle);}
    else if(random()<.44){auto=true;role=8;movie=pick(indices);take=0;start();}
    else q.push(...pick(D.banter),...(random()<.35?[pick(notes)]:[]),idle);
   }
   if(!q.length)return;
   let next=q.shift();
   if(typeof next==='function'){next();return;}
   if(typeof next==='number')next=cue(next);
   const l=next.direction!=null?book.lines[next.direction]:next.spoken||(next.text?{w:3,text:next.text}:D.lines[next.id]);
   remaining=Math.max(1.7,l.text.length*.058+.65)+(phase==='idle'?.18+random()*.38:0);busy=l.w!==3;
   ui.line(l,next.move,next.direction!=null?D.lines.length+next.direction:next.id);
  }
  const indices=movies.map((_,i)=>i);
  return {tick,open,approach(){if(!disposed&&!approached&&phase==='idle'&&!auto&&!q.length&&!paused&&!ui.duo?.current){approached=true;auto=true;remaining=0;event('approach','welcome');cueExtra(extra.greet,'welcome');cueBanter('The Player Arrives','welcome');q.push(idle);}},dispose(){disposed=true;ui.duo?.stop();clear();ui.reset();},get state(){return {phase,auto,movie,role,take,paused,held,run,slot,scene:setup?.title,spectator:slot==='M',previous:previous?.slot||null};}};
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
  const sides=['L','R'],origin=node.position.clone(),scale=node.scaling.y,restYaw=node.rotation.y;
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
   return {arm,leg,side,shoulderY:joints[side+'Arm'].position.y,s:i?-1:1,hand:director?arm.rest.clone():v(i?-.305:.305,.092,.065),dir:joints[side+'Index'].position.clone(),pole:v(.115*(i?-1:1),-.45,-.74),orientation:Q.Identity()};
  });
  let lastYaw=restYaw,pivot=0,pivotFoot=1,pivotSide=0,shoulder=0,head=Q.Identity(),seated=0,grip=0,thumb=0,point=0,look=0;

  // Express both performers' targets in their own glTF bind space. This also
  // accounts for Babylon’s handedness conversion above the linked skeleton.
  function perform(p,room,stage){
   // Both actors share one stage anchor and yaw. Root offsets stay in each
   // rig's bind space, so the 0.667 / 0.695 cast scales cannot pull the pair apart.
   if(stage?.anchored){
    node.position.setAll(0);node.rotation.setAll(0);
   }else if(stage){
    node.position.x=stage.x;node.position.z=stage.z;node.position.y=origin.y;
    node.rotation.y=stage.yaw;
   }else node.position.copyFrom(p[0]);
   node.computeWorldMatrix(true);
   const inv=joints.Root.parent.computeWorldMatrix(true).clone().invert();
   const toLocal=room.computeWorldMatrix(true).multiply(inv);
   const local=p.map(pt=>V.TransformCoordinates(pt,toLocal));
   if(stage?.standing){
    // The source has no soles. Hold the two ankles at their own bind clearance.
    for(const j of [9,16]){
     const foot=p[j].clone();
     foot.y=origin.y+limbs[j===9?0:1].leg.rest.y*scale;
     local[j]=V.TransformCoordinates(foot,toLocal);
    }
   }
   const up=local[2].subtract(local[0]).normalize();
   const across=local[4].subtract(local[11]).normalize();
   const front=V.Cross(across,up).normalize();
   const body=Q.RotationQuaternionFromAxis(V.Cross(up,front).normalize(),up,front);
   rotate(joints.Root,body);
   // local[0] is the world pelvis in Root.parent space, so each actor scale is inverted once.
   joints.Root.position.copyFrom(local[0]);
   const undo=B.Matrix.Compose(v(1,1,1),body.conjugate(),v(0,0,0));
   const pt=local.map(a=>V.TransformNormal(a.subtract(local[0]),undo));
   rotate(joints.Head,Q.Slerp(Q.Identity(),between(v(0,1,0),pt[3].subtract(pt[2])),Math.abs(up.y)>.85?.2:.55));
   limbs.forEach(({side,arm,leg,dir,shoulderY},i)=>{
    joints[side+'Arm'].position.y=shoulderY;
    const j=i?11:4;
    const forearm=pt[j+2].subtract(pt[j+1]);
    arm.solve(pt[j+2],pt[j+1].subtract(pt[j]),between(dir,forearm));
    leg.solve(pt[j+5],pt[j+4].subtract(pt[j+3]),stage?.standing?body.conjugate():between(v(0,0,1),pt[j+6].subtract(pt[j+5])));
    for(const name of ['Grip','Index','Thumb'])rotate(joints[side+name],Q.Identity());
   });
   const forward=V.Cross(p[2].subtract(p[0]),p[4].subtract(p[11])).normalize();
   return {eye:p[3].add(forward.scale(.107)),forward};
  }
  const phase=Math.random()*6.28,rate=.86+Math.random()*.26;
  let sway=0,breath=0,balance=0;
  function tick({dt,move,t,walk,step,low,gaze,sit,partner,bed=false,seatY,lookPitch=0,lean=0,weight=0,amp=1,still=false,idle=false,gesture=0,seat,operating=false,style=0}){
   const ease=1-Math.exp(-dt*9),beat=Math.sin(7*t);
   seated+=((sit?1:0)-seated)*(1-Math.exp(-dt*4));
   const quiet=director||partner?0:1-walk;
   const cycle=t*rate+phase;
   const hush=still?.28:1;
   sway+=((.034*Math.sin(cycle*.87)+.014*Math.sin(cycle*1.54))*quiet*hush-sway)*ease;
   breath+=(.014*Math.sin(cycle*1.91)*quiet-breath)*ease;
   const hip=seatY??(bed?.81:.595);
   // Blend out the wide bind stance during forward travel. The scripted
   // sideways celebration still needs its own broad base.
   const walking=director||idle?walk*walk*(3-2*walk):0;
   // A full step passes over the support foot, then lowers into double support.
   const length=director?.51:index===1?.49:.54;
   const delta=Math.atan2(Math.sin(node.rotation.y-lastYaw),Math.cos(node.rotation.y-lastYaw));
   lastYaw=node.rotation.y;
   const canPivot=(!operating||Math.abs(delta)>.001||pivot>0)&&!partner&&seated<.02&&walk<.13;
   const yawRate=delta/Math.max(.001,dt);
   if(!canPivot){pivot=0;pivotSide=0;}
   else{
    for(const limb of limbs)limb.twist=(limb.twist||0)+delta;
    if(!pivot){
     const [left,right]=limbs;
     const lag=Math.max(Math.abs(left.twist),Math.abs(right.twist));
     if(lag>.2||Math.abs(yawRate)>.85){
      // Step into the turn first, then bring the trailing foot around.
      pivotFoot=pivotSide?-pivotSide:Math.sign(delta||left.twist)>0?-1:1;
      pivotSide=pivotFoot;pivot=.001;
      const foot=pivotFoot===1?left:right;
      foot.startTwist=foot.twist;
      foot.endTwist=-Math.max(-.22,Math.min(.22,yawRate*.075));
     }else if(Math.abs(yawRate)<.05)pivotSide=0;
    }
    if(pivot)pivot=Math.min(1,pivot+dt/.235);
   }
   const transfer=-pivotFoot*Math.sin(Math.PI*pivot);
   const support=-Math.cos(step)*walking,reach=Math.sin(step)*walking;
   const rise=.014*Math.cos(step*2)*walking/scale;
   const drop=director?low*.22+walk*.037:seated*(1.265-hip/scale)+walk*(.065-.022*walking);
   const stance=director||partner||!idle?0:quiet*(1-seated);
   balance+=(weight-balance)*(1-Math.exp(-dt*3));
   weight=balance;
   const hipShift=weight*(still?.038:.062)*stance;
   const shift=v(sway+hipShift+(support*.033+transfer*.031)/scale,rise-drop+breath-quiet*.038-stance*.012,director?-low*.068:-seated*.35/scale);
   if(!director&&idle&&(seat||sit)&&seated>.001){
    // Solve the seat in room space. Turning toward a speaker must not move
    // the pelvis off the cushion. Leave the foot targets in their floor space.
    seat=seat||idleSeat(index);
    if(seat){
     const inv=joints.Root.parent.computeWorldMatrix(true).clone().invert();
     const target=V.TransformCoordinates(v(seat.x,seat.hipY,seat.z),node.parent.computeWorldMatrix(true).multiply(inv));
     shift.x=shift.x*(1-seated)+target.x*seated;
     shift.z=target.z*seated;
     shift.y=(-.038+breath)*(1-seated)+target.y*seated;
    }
   }
   joints.Root.position.copyFrom(shift);
   // Contrapposto: pelvis shifts onto one leg, spine and shoulders counter-tilt, torso turns a little off the camera.
   const torso=Q.RotationYawPitchRoll(-.16*look+.086*reach+.085*Math.sin(cycle*.72)*quiet*hush+lean*.11+(index===1?.09:-.07)*stance,.052*walking-.028*quiet-lean*.04-stance*.025,.038*support-sway*.52-weight*.067*stance);
   rotate(joints.Root,torso);
   // The Set_ exports have no clavicle joint. Lower the shoulder pivot
   // slightly at rest and lift it on the shrug. Reset before authored clips.
   shoulder+=((move==='shrug'?.032:-.012)-shoulder)*ease;
   const unturn=B.Matrix.Compose(v(1,1,1),torso.conjugate(),v(0,0,0));
   look+=(Math.min(.66,Math.max(-.66,gaze))-look)*ease;
   const turn=look+.095*quiet*Math.sin(cycle*1.3)*hush;
   const tilt=move==='tilt'||move==='smirk'?.11*amp:move==='eyeroll'?.08:0;
   const headGoal=Q.RotationYawPitchRoll(-turn-.076*reach+(move==='shake'?.21*beat:0),-.045*walking+.03*Math.sin(2*t)+lookPitch+(move==='nod'?.14*beat:move==='review'?.2:move==='yawn'?.08:0), (move==='laugh'?.07*beat:0)+tilt);
   Q.SlerpToRef(head,headGoal,ease,head);rotate(joints.Head,head);
   const clap=move==='clap',salute=move==='approve',finger=move==='point'||move==='places';
   grip+=((finger||salute||move==='proud'?1:move==='cross'?.66:!director&&quiet?.34:0)-grip)*ease;
   point+=((finger?1:0)-point)*ease;thumb+=((salute?1:0)-thumb)*ease;
   for(const limb of limbs){
    const {side,s,arm,leg,dir}=limb;
    if(!director)joints[side+'Arm'].position.y=limb.shoulderY+shoulder;
    const foot=leg.rest.subtract(shift);
    if(!director){
     foot.x-=s*.204;foot.z+=s*(index===1?.105:-.105)*(1-seated)*(1-walking);
     // Let the lower legs hang past the edge, with knees forward of the hips.
     if(!bed)foot.z+=seated*.088/scale;
     if(bed){
      foot.y+=seated*(.29+.025*s*Math.sin(cycle*1.8))/scale;
      foot.z+=seated*(.095+.012*s*Math.cos(cycle*1.8))/scale;
     }
    }
    // Keep each foot on its own track in metres, independent of rig scale.
    const halfTrack=director?.074:index===1?.064:.068;
    const narrow=director?Math.min(1,walk*5):walking;
    foot.x+=(s*halfTrack/scale-shift.x-foot.x)*narrow;
    const stride=step+(s<0?Math.PI:0);
    // During stance subtract the exact distance travelled. Swing the other
    // foot between those two floor contacts with zero end velocity.
    const u=((stride/Math.PI+.5)%2+2)%2;
    const swing=Math.min(1,u),lift=Math.sin(Math.PI*swing)**2;
    const travel=length*(2*swing*swing*(3-2*swing)-u-.5);
    // Preserve stride length as the operator brakes. Shrinking the stride
    // while advancing its phase makes both feet slide through the turn.
    const strideBlend=director?Math.min(1,walk*3.8):walk;
    foot.z+=strideBlend*(travel-.018)/scale;
    foot.y+=walk*lift*(.055+.017*Math.cos(Math.PI*swing))/scale;
    const toe=walking*lift*(.18+.37*Math.cos(Math.PI*swing));
    // Keep the supporting ankle fixed in room space during the planted
    // part of a step. Release at toe-off, especially on a curved route.
    const plant=u>1&&(director?strideBlend>.97:walking>.94);
    const cx=Math.cos(node.rotation.y),sz=Math.sin(node.rotation.y);
    const x=(foot.x+shift.x)*scale,z=(foot.z+shift.z)*scale;
    if(plant&&limb.planted){
     const dx=limb.px-node.position.x,dz=limb.pz-node.position.z;
     const driftX=-dx*cx+dz*sz-x,driftZ=dx*sz+dz*cx-z;
     const lateral=director?.023:.012;
     foot.x+=Math.max(-lateral,Math.min(lateral,driftX))/scale;
     const limit=director?.078:.04;
     foot.z+=Math.max(-limit,Math.min(limit,driftZ))/scale;
    }else if(plant){
     limb.px=node.position.x-x*cx+z*sz;
     limb.pz=node.position.z+x*sz+z*cx;
    }
    limb.planted=plant;
    if(!canPivot)limb.twist=0;
    else if(pivot&&pivotFoot===s){
     const blend=pivot*pivot*(3-2*pivot);
     limb.twist=limb.startTwist*(1-blend)+limb.endTwist*blend*Math.min(1,Math.abs(yawRate));
     foot.y+=.044*Math.sin(Math.PI*pivot)**2/scale;
    }
    foot.x-=s*seated*.105;
    if(!director&&seated<.001&&walk<.01){
     const free=weight*s<0;
     foot.x+=weight*.04*s;foot.z+=(move==='weight'?.035:0)*s*weight+(free?.028:0);
     foot.y+=free?.006:0;
    }
    if(canPivot&&limb.twist){
     // Apply the inverse heading change to the complete support target,
     // including its stance offsets, so the ankle stays in room space.
     const angle=Math.max(-.88,Math.min(.88,limb.twist)),c=Math.cos(angle),b=Math.sin(angle);
     const fx=foot.x+shift.x,fz=foot.z+shift.z;
     foot.x=c*fx+b*fz-shift.x;foot.z=c*fz-b*fx-shift.z;
    }
    leg.solve(V.TransformNormal(foot,unturn),v(.09*s*(1-walking),0,1),torso.conjugate().multiply(Q.RotationYawPitchRoll(canPivot?limb.twist:0,toe,0)));
    // Targets are wrist centres. Forward is the positive Z axis in the asset.
    const sign=s>0,meeting=partner&&sign===(index===1);
    let p=director?v(.23*s,.94,.105):v(.305*s,.092,.065),aim=v(-.05*s,-1,.06);
    if(!director){
     p.y+=seated*.16+breath+.018*Math.sin(cycle*1.4+s);p.z+=seated*.24+.02*Math.cos(cycle+s);
     p.x+=weight*.012*s;p.y-=stance*.01*(sign=== (weight>0));
     if(move==='rest'&&sign){p=v(.33,.22,.08);aim=v(-.1,-1,.1);}
     if(move==='hip'&&sign){p=v(.275,.35,.093);aim=v(-.22,-.92,.25);}
     if(move==='hip'&&!sign&&index===2){p=v(-.275,.35,.093);aim=v(.22,-.92,.25);}
     if(seated>.4){
      p=v(.20*s,.14+.016*Math.sin(cycle+s),.30+.015*s);
      aim=v(-.28*s,-.55,.55);
     }
    }
    if(walk>.05){
     // The opposite hand leads the leg. Allow the elbow to extend at
     // mid-swing and compensate for the hand solver's smoothing delay.
     const swing=-Math.sin(stride+.53);
     const forward=Math.max(0,swing);
     p=V.Lerp(p,v(s*(director?.205:.31), (director?.924:.085)+(.042*swing*swing+.036*forward)/scale,
      (.048+(director?.15:.166)*swing)/scale),walk);
     aim=v(-.08*s,-1,.17+.32*swing);
    }else if(partner){
     if(meeting){p=v(.061*s/scale,1.376/scale-1.25,.375/scale);aim=v(0,1,0);}
    }else if(clap){
     p=v(s*(.062+.065*(1+beat)),1.26,.32);aim=v(-.22*s,.84,.5);
    }else if(move==='cross'){
     // Stagger the forearms vertically and keep both palms forward of the chest.
     p=director?v(-.116*s,1.145+s*.06,.19):v(-.122*s,.54+s*.067,.29+s*.026);
     aim=v(-s,.18,-.22);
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
     p=arm.rest.clone();p.y+=.036*beat;p.z+=.022;aim=v(-.22,-.31,1);
    }
    // Idle wrists stay beside the thighs except during a deliberate gesture.
    if(!director&&!partner&&walk<.05&&gesture*s>0){
     const emphasis=Math.abs(gesture);
     const mark=style===1?v(.19*s,.48,.32):style===2?v(.49*s,.42,.36):v(.34*s,.54+.06*amp,.41);
     p=V.Lerp(p,mark,emphasis);
     aim=V.Lerp(aim,style===1?v(-s,.24,.3):v(-.18*s,.15,.85),emphasis);
    }
    if(operating){
     // Index bases on the sides of the rear control housing, in operator
     // bind space (mirrored X). The hand joint is one finger offset behind.
     p=v(s*.088,sign?1.321:1.23,.416).subtract(dir);aim=dir;
    }
    V.LerpToRef(limb.hand,p,ease,limb.hand);
    // Align the palm plane as well as the fingers at the shared contact mark.
    const wrist=meeting?Q.RotationYawPitchRoll(.94*s,0,0).multiply(between(v(.105*s,-.083,-.009),aim)):between(dir,aim);
    Q.SlerpToRef(limb.orientation,wrist,ease,limb.orientation);
    const fold=move==='cross'||move==='hip';
    V.LerpToRef(limb.pole,walking>.1?v(.08*s,-.35,-.85):director||fold?v(.42*s,-.55,-.28):v(.115*s,-.45,-.74),ease,limb.pole);
    arm.solve(limb.hand,limb.pole,limb.orientation);
    const curl=(amount)=>Q.RotationAxis(v(.65,s*.7,0).normalize(),s*amount);
    rotate(joints[side+'Grip'],curl(grip*1.03));
    rotate(joints[side+'Index'],curl((grip-point)*.9+(move==='welcome'?.28*(1+beat):0)));
    rotate(joints[side+'Thumb'],Q.RotationYawPitchRoll(0,-.74*thumb,0));
   }
   if(pivot>=1)pivot=0;
  }
  return {tick,perform,origin,restYaw,scale,get seated(){return seated;}};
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
   if(!director){
    poses.push('blink');
    // One export shares the eye material with the entire face and mouth.
    // Only compact eye surfaces inside the sockets can follow a fixation.
    const box=mesh.getBoundingInfo().boundingBox;
    const center=B.Vector3.TransformCoordinates(box.center,toLocal);
    const eye=/eyeballs|_eyes_/i.test(mesh.material?.name)&&center.y>1&&center.y<1.09&&center.z>.065&&box.extendSize.length()<.095;
    if(eye)poses.push('gazeX','gazeY');
    else if(/face|head_eyeballs|skin/i.test(mesh.material?.name))poses.push('smile','brow');
   }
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
     // Additive expression channels on the existing face. No base buffer edits.
     if(pose==='gazeX')dx=.0035;
     if(pose==='gazeY')dy=.0026;
     if(pose==='smile'){
      const corner=ramp(1-Math.abs(h-1.51)/.025)*ramp(1-Math.abs(Math.abs(x)-.042)/.03)*ramp((z-.025)*22);
      dy=.007*corner*(x>0?1:.6);dx=.003*Math.sign(x)*corner;
     }
     if(pose==='brow')dy=.005*ramp(1-Math.abs(h-1.574)/.022)*ramp(1-Math.abs(x-.036)/.04)*ramp((z-.02)*18);
     if(pose==='blink'){
      const lid=ramp(1-Math.abs(h-1.545)/.028)*ramp(1-Math.abs(Math.abs(x)-.032)/.028)*ramp((z-.02)*18);
      dy=-.011*lid;dz=-.004*lid;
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
 // Local motion archives contain joint transforms only. Never load external GLB resources.
 // Every hash-matched pair in the installed archive is a directed scene.
 // The first four keep their recorded scene titles. The rest use the archive stem.
 const rolesByClip=new Map([
  ['Arch',['Arch','Paired studio performance.']],
  ['Atten',['Atten','Paired studio performance.']],
  ['Bodyguard',['Double agents','Two lookouts hear the same alarm.']],
  ['Bridge',['Bridge','Paired studio performance.']],
  ['Cowgirl',['Cowgirl','Paired studio performance.']],
  ['De',['The last train','Two strangers share a quiet moment.']],
  ['Drill',['Drill','Paired studio performance.']],
  ['Manpump',['Manpump','Paired studio performance.']],
  ['Oyster',['Oyster','Paired studio performance.']],
  ['Peepshow',['Peepshow','Paired studio performance.']],
  ['Read',['The alibi','Compare notes without looking suspicious.']],
  ['Rear',['Rear','Paired studio performance.']],
  ['Ride',['Ride','Paired studio performance.']],
  ['Rodeo',['Rodeo','Paired studio performance.']],
  ['Roughbj',['Roughbj','Paired studio performance.']],
  ['Screw',['Screw','Paired studio performance.']],
  ['Sky',['Sky','Paired studio performance.']],
  ['Slide',['The argument','Two rivals pretend to ignore each other.']],
  ['Therapy',['Therapy','Paired studio performance.']],
  ['Victory',['Victory','Paired studio performance.']]
 ]);
 // Timing mismatches stay playable. Hold or repeat is chosen on the take.
 const excludedTakes=[];
 function pairName(filename){
  const match=/^([\w -]+)([MF])\.glb$/.exec(String(filename).split('/').pop());
  if(!match)return null;
  return {stem:match[1],role:match[2],reviewed:rolesByClip.has(match[1])};
 }
 function performanceCast(role){
  if(role!=='watch'&&role!=='M')throw Error('Unknown casting');
  return {male:role==='M'?'spectator':'actor',female:'actor',camera:role==='M'?'m-role':'stage'};
 }
 function spectatorMark(){
  const x=-2.62,z=0.62;
  return {x,z,yaw:Math.atan2(2.75-x,-2.25-z),sit:false,floor:0};
 }
 const castScale={m:.667,f:.695};
 const sharedFit=.81;
 const furniture=root.VoidVRSuiteEnvironments||(typeof require==='function'?require('./vr-suite-environments.js'):{});
 const studioFurniture=furniture.studioFurniture||{
  camera:{x:2.75,y:1.49,z:-2.25},
  stools:[{name:'studio-cast-1',x:-1.76,z:1.72,seatY:.51,hipY:.595,furniture:'stool'},{name:'studio-cast-2',x:1.76,z:1.72,seatY:.51,hipY:.595,furniture:'stool'}],
  bed:{x:0,z:3.2,mattressZ:3.42,edgeZ:2.29,seatY:.81,hipY:.81,furniture:'bed'},
  couch:{x:-4.72,z:-.64,seatY:.58,hipY:.66,furniture:'couch'}
 };
 function cameraYaw(x,z,camera=studioFurniture.camera){
  return Math.atan2(camera.x-x,camera.z-z);
 }
 // Idle presets stay data-only so later seated or standing variations can be added
 // without rewriting the studio state machine.
 const idlePresets={
  'seated-camera':{
   id:'seated-camera',sit:true,look:'camera',
   seats:{
    1:{...studioFurniture.stools[0],yaw:cameraYaw(studioFurniture.stools[0].x,studioFurniture.stools[0].z)},
    2:{...studioFurniture.stools[1],yaw:cameraYaw(studioFurniture.stools[1].x,studioFurniture.stools[1].z)}
   }
  }
 };
 let idlePreset='seated-camera';
 function currentIdle(){return idlePresets[idlePreset]||idlePresets['seated-camera'];}
 function idleSeat(index){return currentIdle().seats[index];}
 function setIdlePreset(id){
  if(!idlePresets[id])throw Error('Unknown idle preset');
  idlePreset=id;return currentIdle();
 }
 function scaleNormalizedRoot(pelvis,anchor,scale,yaw=0,floorY=0){
  const dx=pelvis.x-anchor.x,dy=pelvis.y-(anchor.floor??floorY),dz=pelvis.z-anchor.z;
  const c=Math.cos(-yaw),s=Math.sin(-yaw),inv=1/(scale||1);
  return {x:(dx*c-dz*s)*inv,y:dy*inv,z:(dx*s+dz*c)*inv};
 }
 function pairFacing(B,frame){
  const up=frame[2].subtract(frame[0]).add(frame[20].subtract(frame[18]));
  const across=frame[4].subtract(frame[11]).add(frame[22].subtract(frame[29]));
  const front=B.Vector3.Cross(across,up);
  if(front.lengthSquared()<1e-10)front.copyFrom(B.Vector3.Forward());
  else front.normalize();
  return front;
 }
 function alignPairedSamples(B,samples,opt={}){
  if(!samples?.length)throw Error('Empty take');
  let arm=opt.arm;
  if(!(arm>0)){
   arm=0;
   for(const frame of samples)arm+=(B.Vector3.Distance(frame[4],frame[5])+B.Vector3.Distance(frame[22],frame[23]))/2;
   arm/=samples.length;
  }
  const unit=opt.unit??(.31/arm);
  if(!Number.isFinite(unit)||!(unit>0))throw Error('Invalid arm span');
  for(const frame of samples)for(const v of frame)v.scaleInPlace(unit);
  let minFoot=Infinity,minAll=Infinity,maxHead=-Infinity;
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const frame of samples){
   for(const v of frame){
    minAll=Math.min(minAll,v.y);
    v.asArray().forEach((n,j)=>{lo[j]=Math.min(lo[j],n);hi[j]=Math.max(hi[j],n);});
   }
   minFoot=Math.min(minFoot,frame[9].y,frame[16].y,frame[27].y,frame[34].y);
   maxHead=Math.max(maxHead,frame[3].y,frame[21].y);
  }
  const standing=opt.standing??(opt.title==='Bodyguard'||maxHead-minFoot>1.35&&minFoot<minAll+.12);
  const fit=opt.fit??sharedFit;
  const floor=standing?0:.81;
  // Lowest joint of either performer, including inverted or kneeling imports.
  const support=minAll;
  const cx=(lo[0]+hi[0])/2,cz=(lo[2]+hi[2])/2;
  const anchorZ=opt.anchorZ??(standing?1.24:3.10);
  // One transform for the pair: shared scale, origin, floor and facing.
  // Source clips already share a centimetre origin, so M/F stay locked together.
  for(const frame of samples)for(const v of frame){
   v.set((v.x-cx)*fit,floor+(v.y-support)*fit,anchorZ+(v.z-cz)*fit);
  }
  for(const frame of samples)for(const v of frame){
   if(!Number.isFinite(v.length())||Math.abs(v.x)>2.6||v.z<-.2||v.z>5.2||v.y>3.4||v.y<-.02)
    throw Error((opt.title||'Take')+' exceeds the stage area');
  }
  const face=pairFacing(B,samples[0]);
  return {stage:{x:0,z:anchorZ,yaw:0,floor},standing,fit,unit,floor,facing:face};
 }
 // mf-placement.json v1. Bind timing to exact bytes, never to a guessed filename.
 // M seconds, F seconds, M SHA-256, F SHA-256, proposed sync rule.
 const references={
  Arch:[13.3333,13.3333,"df911419d9935bdc31f8ea3cd4b37a0c5b2d26fe1c52aed7ac3c52e88ce54d32","2414c54c01f258a4e28b3f1da3294990d5be4c25bdcc60ad04cd68acca9d1839","loop both on the shared clock"],
  Atten:[4.4667,4.4667,"a94c7a082cde9561796c9961c139ee778d1b5156a8e1cbd31897f64f910bba72","ea3a4be7dbbbb71a9a02752adcefec226c30b9e459de6175e8268c86f09eb4bd","loop both on the shared clock"],
  Bodyguard:[13.3333,13.3333,"3a952436e1f6d7d2bb473a137787dd5e5a260c45a1ad2277c1351ea5345ac160","a271c55a61a85de69c132c930c1d0accaa0364b3ffc9b6b533f3a36bea80d1b7","loop both on the shared clock"],
  Bridge:[16,16,"5f334bd01822c7bffc7fe55ee7b431af2d373e63d6ea05f2efdce60da44b226f","1f597f69534d96a4f0912152de9402a803d12b6e48d42ba083b209d54b5b17cb","loop both on the shared clock"],
  Cowgirl:[30,30,"8d0d2ada64e1a1b037b768117f2d32c492aefbe255cd15641522d47c39267de2","8a6d25cdebe967c06ede88579995741cdd3f6ae893cd2366c181c86f7c0778f9","loop both on the shared clock"],
  De:[4.2333,4.2333,"8f490484c5d014b0ba6207e80cc23c153ff75d39a91f6a4905eea7e20fb541f2","ba6ffb9914cc0c7802e557b6d989312f48f31d62ba3e4bf364fd64a00c08666e","play once and hold the last frame"],
  Drill:[13.3333,13.3333,"0756478f507306c81600a50dcc10c34949ab7411adb7bd41900a62a958b1e08c","5e9bbd06fd121bd9bf00be1230c04d392a8707d1fe8ba977700c87751e3b69ef","loop both on the shared clock"],
  Manpump:[8.9,8.9,"8563215ca83d8786fe984adaf1ec04a54b8df7cdf6ab8170519403ff531fe29d","a55f891ae670a38f599d0499a4d456f9f66c889c289a08cc4d0901bd51f53f22","loop both on the shared clock"],
  Oyster:[16,16,"4276b41c014df304ca5ba1da35588400a7b59e4425acf5f4ad84f9b371dc835f","18a7d0241aa5c03536344f48b6173b86a18e5e6312d471cc1547d02ea7638922","loop both on the shared clock"],
  Peepshow:[4.4667,1.4667,"80c0b9f25baf418b4404a614c43a9111033511e1b1ff1a9b820788e9b6599e03","daae429bb6d3b2f640178a14b1ef1acd7f0ad3772df7f1e20f4328f11a6e0053","shorter clip repeats on the shared clock"],
  Read:[10,10,"d02f706c763e3a1a0cbaf64f6c49f3d9df587d4fae4dbb68ad92f855c5e520fd","eb28d5cfb02ab0eb48d646d71619f28da1ef463ec415c2cd829b45bfbc3ef0bb","loop both on the shared clock"],
  Rear:[13.3333,13.3333,"c5cb0bda43c127552ec441e8f13b319ae03bba5731df26b7d05444441ca5d7a3","9c0b2dd3696875cb5c262312c7ec38d8f702b39fc52d496741498849e7060f08","loop both on the shared clock"],
  Ride:[1.3,13.3333,"381deac2f6507cc6d79221810eb7b05c0faa99d2733a9dd07aeefae50a80a81e","dd3897c52bd8bb7067ad586ea6e0582ebc7a2a2f5b90a3866923abcb3359a739","shorter clip repeats on the shared clock"],
  Rodeo:[13.3333,20,"4195d6271c5e3d5e90c425fb732f79617fc39b04aa06bb3ac460e05d0d16c607","aa730ea9ddb960f01989278980d0be5803cf689356ef94b46cbf39c59a9b024d","shorter clip repeats on the shared clock"],
  Roughbj:[2.6667,3,"140117617f1ac13bb20b32e7edf2cc1c1e2bebde73786d1e66f856d30edac1bb","d9a4712658e5aeeef6995eddf516c6a2bb982614b7c54a1250f9748286b6b718","shorter clip repeats on the shared clock"],
  Screw:[13.3333,13.3333,"ae20865f623082e72ab7e7ca456bb0679d98feb915b4f330fa3fa8ce5451c996","ec8642e4b2ef64add4d5bc7ff750f86d4627e1e4ea4bc0140bd9e256a8e4cbc9","loop both on the shared clock"],
  Sky:[1.9667,1.9667,"07bdd09f45c83c0d521dc20b9f87b20193a2285c42f5b16e3244443caeba871e","049bcdd65d882284e122e824ae340cd771492895f551c5ef5c6f409e1cc090e1","loop both on the shared clock"],
  Slide:[10,10,"218857af200735d1393024641a619451cc110925024c831a35808651bf04902b","fc26f7e1f5b78ea89cf76fff014f3b7899fb49a4ad2542c69f59214ea090df5f","loop both on the shared clock"],
  Therapy:[7.4667,10.4667,"f8038e3a8dc337a802c974db35d3d27949eb4eec10ee1fc8548f79f55b37087b","708f0f166abbc084c6c939751280ba713c837ce00f4e738f8d4d15cbc29b27c4","shorter clip repeats on the shared clock"],
  Victory:[13.3333,13.3333,"54c5b612561345bd35b13130420a7a237feb63626ad4a27029c668d361c36c7c","abd08938ddfbec0236026d9d431f8a8477ad331c924d905d40d8deeffa5cedba","loop both on the shared clock"],
 };
 const restHeight=133.44;
 async function matches(data,hash){
  const digest=await crypto.subtle.digest('SHA-256',data);
  return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')===hash;
 }
 function preparePair(B,title,M,F,ref){
  const [m,f,,,rule]=ref,duration=Math.max(m,f),mismatch=m!==f;
  const unit=(castScale.m+castScale.f)*1.25/2/restHeight;
  const count=Math.ceil(duration*60);
  const samples=[];
  let bottom=Infinity;
  for(let i=0;i<=count;i++){
   const t=duration*i/count;
   const frame=[...M.at(Math.min(1,t/m)),...F.at(Math.min(1,t/f))];
   for(const v of frame){
    v.set(-v.x*unit,v.y*unit,v.z*unit);
    bottom=Math.min(bottom,v.y);
   }
   samples.push(frame);
  }
  // Support is a common translation. Never normalize the two pelvis paths separately.
  const standing=title==='Bodyguard'||title==='Atten',floor=standing?0:studioFurniture.bed.seatY;
  // Bed takes sit on the mattress (3.42). The older 3.2 mark is the sheet, which parks the pair toward the foot.
  // 3.55 is the geometric mattress centre, but that parks reclining takes into the pillows.
  const stage={x:0,y:floor-bottom,z:standing?1.24:(studioFurniture.bed.mattressZ??studioFurniture.bed.z),yaw:0,floor};
  // Center the whole travel envelope, not either performer's first frame.
  let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity;
  for(const frame of samples)for(const v of frame){
   left=Math.min(left,v.x);right=Math.max(right,v.x);near=Math.min(near,v.z);far=Math.max(far,v.z);
  }
  const yaw=title==='Bodyguard'?cameraYaw(0,stage.z):title==='Atten'||far-near>right-left?Math.PI/2:0;
  const cx=(left+right)/2,cz=(near+far)/2;
  const mark={x:stage.x-cx*Math.cos(yaw)-cz*Math.sin(yaw),z:stage.z+cx*Math.sin(yaw)-cz*Math.cos(yaw),yaw};
  const support=new B.Vector3(stage.x,stage.y,stage.z);
  for(const frame of samples)for(const v of frame)v.addInPlace(support);
  const take={title,mark,stage,standing,unit,fit:1,samples,duration,installedCast:true,manual:true,
   mismatch,rule,loop:!mismatch&&rule.startsWith('loop'),repeatShort:false};
  // Sample both independently from one elapsed time. Never interpolate across a short wrap.
  const wrap=(t,d)=>{const r=t%d;return d-r<1e-9?0:r;};
  take.poseAt=seconds=>{
   const t=take.loop?wrap(seconds,duration):Math.min(duration,seconds);
   return [m,f].flatMap((length,k)=>{
    const local=take.repeatShort&&length<duration?wrap(t,length):Math.min(t,length);
    const frame=local/duration*count,i=Math.min(count-1,Math.floor(frame));
    return samples[i].slice(k*18,k*18+18).map((v,j)=>B.Vector3.Lerp(v,samples[i+1][k*18+j],frame-i).subtractInPlace(support));
   });
  };
  return take;
 }
 async function pairedTakes(B,file,reviewedOnly=false){
  if(file.size>16e6)throw Error('Archive exceeds 16 MB');
  const bytes=new Uint8Array(await file.arrayBuffer()),zip=new DataView(bytes.buffer);
  const u16=i=>zip.getUint16(i,true),u32=i=>zip.getUint32(i,true),decode=b=>new TextDecoder().decode(b);
  let end=bytes.length-22;
  while(end>=0&&u32(end)!==0x06054b50)end--;
  if(end<0||u16(end+10)>128)throw Error('Invalid ZIP directory');
  const pairs=new Map();
  let total=0,frames=0;
  for(let i=0,pos=u32(end+16);i<u16(end+10);i++){
   if(u32(pos)!==0x02014b50)throw Error('Incomplete ZIP');
   const name=decode(bytes.subarray(pos+46,pos+46+u16(pos+28))).split('/').pop();
   const parsed=pairName(name);
   const local=u32(pos+42),method=u16(pos+10),size=u32(pos+24),packed=u32(pos+20);
   pos+=46+u16(pos+28)+u16(pos+30)+u16(pos+32);
   if(!parsed||reviewedOnly&&!parsed.reviewed)continue;
   if((total+=size)>32e6||![0,8].includes(method)||u32(local)!==0x04034b50)throw Error('Unsupported ZIP entry');
   const offset=local+30+u16(local+26)+u16(local+28),src=bytes.subarray(offset,offset+packed);
   let data=src;
   if(method===8){
    const reader=new Blob([src]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    data=new Uint8Array(size);
    let n=0;
    for(;;){
     const {value,done}=await reader.read();
     if(done)break;
     if(n+value.length>size){await reader.cancel();throw Error('Bad entry size');}
     data.set(value,n);n+=value.length;
    }
    if(n!==size)throw Error('Short ZIP entry');
   }
   const {stem:title,role:slot}=parsed,pair=pairs.get(title)||{title};
   if(pair[slot])throw Error('Duplicate '+name);
   const ref=Object.hasOwn(references,title)&&references[title];
   if(ref&&!await matches(data,ref[slot==='M'?2:3]))throw Error('Unrecognized revision of '+name);
   pair[slot]=motionTrack(B,data.slice().buffer);
   pairs.set(title,pair);
  }
  if(!pairs.size)throw Error('No M/F tracks found');
  const library=[];
  for(const {title,M,F} of pairs.values()){
   if(!M||!F)throw Error('Missing partner for '+title);
   if(Object.hasOwn(references,title)){
    const [label,pitch]=rolesByClip.get(title)||[];
    library.push(Object.assign(preparePair(B,title,M,F,references[title]),{label,pitch}));
    continue;
   }
   const duration=Math.max(M.duration,F.duration),count=Math.ceil(duration*30);
   if(!Number.isFinite(count)||count<1||(frames+=count)>18000)throw Error('Invalid take length');
   const samples=[];
   let arm=0;
   for(let i=0;i<=count;i++){
    const p=[...M.at(i/count),...F.at(i/count)];
    arm+=(B.Vector3.Distance(p[4],p[5])+B.Vector3.Distance(p[22],p[23]))/2;
    samples.push(p);
   }
   const aligned=alignPairedSamples(B,samples,{title,reviewed:reviewedOnly,arm:arm/(count+1)});
   const [label,pitch]=rolesByClip.get(title)||[];
   library.push({title,label,pitch,duration,samples,installedCast:reviewedOnly&&!!label,stage:aligned.stage,standing:aligned.standing,fit:aligned.fit});
  }
  return library.sort((a,b)=>a.title.localeCompare(b.title));
 }

 function motionTrack(B,buffer){
  const header=new DataView(buffer),len=header.getUint32(12,true);
  if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2)throw Error('Expected GLB 2');
  const g=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,len)));
  if(g.nodes.length>256||g.animations.length!==1||g.buffers.length!==1||g.buffers[0].uri)throw Error('Expected one embedded animation');
  const nodes=g.nodes.map((n,i)=>({i,name:n.name,p:B.Vector3.FromArray(n.translation||[0,0,0]),q:B.Quaternion.FromArray(n.rotation||[0,0,0,1]),s:B.Vector3.FromArray(n.scale||[1,1,1]),fixed:n.matrix&&B.Matrix.FromArray(n.matrix)}));
  g.nodes.forEach((n,i)=>n.children?.forEach(j=>nodes[j].parent=nodes[i]));
  const joints=['root.x','spine_02.x','neck.x','head.x'];
  for(const side of ['l','r'])for(const key of ['arm_stretch','forearm_stretch','hand','thigh_stretch','leg_stretch','foot','toes_01'])joints.push(key+'.'+side);
  const needed=new Set(),order=[];
  function visit(n){
   if(needed.has(n))return;
   if(n.visiting)throw Error('Cyclic skeleton');
   n.visiting=true;
   if(n.parent)visit(n.parent);
   needed.add(n);order.push(n);
  }
  const points=joints.map(name=>{
   const n=nodes.find(x=>x.name===name)||nodes.find(x=>x.name===name.replace('leg_stretch','shin_stretch').replace('toes_01','toes'));
   if(!n&&name.startsWith('toes_01')){const foot=nodes.find(x=>x.name==='foot.'+name.at(-1));if(foot){visit(foot);return foot;}}
   if(!n)throw Error('Missing bone '+name);
   visit(n);return n;
  });
  function read(index,width){
   const a=g.accessors[index],v=g.bufferViews[a.bufferView];
   if(a.componentType!==5126||a.count>20000||!a.count||a.sparse||v.byteStride&&v.byteStride!==width*4)throw Error('Expected packed float tracks');
   return new Float32Array(buffer,28+len+(v.byteOffset||0)+(a.byteOffset||0),a.count*width);
  }
  const anim=g.animations[0],tracks=[];
  let duration=0;
  for(const {sampler,target} of anim.channels){
   const n=nodes[target.node],s=anim.samplers[sampler];
   if(!needed.has(n))continue;
   const key={translation:'p',rotation:'q',scale:'s'}[target.path],width=key==='q'?4:3;
   if(!['p','q','s'].includes(key)||!['LINEAR','STEP'].includes(s.interpolation||'LINEAR'))throw Error('Unsupported GLB channel');
   const times=read(s.input,1),values=read(s.output,width);
   if(times.length*width!==values.length)throw Error('Incomplete keyframes');
   duration=Math.max(duration,times.at(-1));
   const data=Array.from(times,(_,i)=>key==='q'?B.Quaternion.FromArray(values,i*4):B.Vector3.FromArray(values,i*3));
   let j=0;
   tracks.push(t=>{
    while(j+1<times.length&&times[j+1]<=t)j++;
    const f=j+1===times.length||s.interpolation==='STEP'?0:Math.max(0,(t-times[j])/(times[j+1]-times[j]));
    n[key]=!f?data[j]:key==='q'?B.Quaternion.Slerp(data[j],data[j+1],f):B.Vector3.Lerp(data[j],data[j+1],f);
   });
  }
  return {duration,at(phase){
   for(const set of tracks)set(phase*duration);
   for(const n of order){
    const local=n.fixed||B.Matrix.Compose(n.s,n.q,n.p);
    n.world=n.parent?local.multiply(n.parent.world):local;
   }
   return points.map(n=>n.world.getTranslation());
  }};
 }

 // Stylized adult stage doubles. Each link follows its two sampled joints.
 function stageDouble(k,stage,slot){
  const {B,scene}=k,V=B.Vector3,Q=B.Quaternion;
  const part=name=>slot+'-'+name;
  const group=new B.TransformNode(part('performer'),scene);group.parent=stage;
  function paint(hex){
   const m=k.own(new B.PBRMaterial(part(hex),scene));
   m.albedoColor=B.Color3.FromHexString('#'+hex).toLinearSpace();m.metallic=0;m.roughness=.8;m.directIntensity=.77;
   return m;
  }
  const second=slot==='F',skin=paint(second?'ae7054':'d59778'),hair=paint(second?'50302c':'a7a1a5'),
   fabric=paint(second?'176366':'782f55'),ink=paint('261b26'),lip=paint('8f3042'),gold=paint('e4bc70'),ivory=paint('f2e5d9');
  function oval(parent,mat,x,y,z,w,h,d){
   const m=B.MeshBuilder.CreateSphere(part('detail'),{segments:16,diameter:1},scene);
   m.parent=parent;m.position.set(x,y,z);m.scaling.set(w,h,d);m.material=mat;m.isPickable=false;
   return m;
  }
  function pivot(name){
   const n=new B.TransformNode(part(name),scene);n.parent=group;return n;
  }
  // Closed cross-sections share vertices all the way around, including the seam.
  // Each profile is sampled once. Only the moving rings and normals change per pose.
  function surface(parent,name,material,profile,frame,segments=24){
   const mesh=new B.Mesh(part(name),scene),indices=[],rings=[];
   mesh.parent=parent;mesh.material=material;mesh.isPickable=false;
   for(let i=0;i<profile.length-1;i++){
    const a=profile[Math.max(0,i-1)],b=profile[i],c=profile[i+1],d=profile[Math.min(profile.length-1,i+2)];
    for(const t of [0,.333333,.666667]){
     rings.push(b.map((v,j)=>v+.5*t*(c[j]-a[j]+t*(2*a[j]-5*v+4*c[j]-d[j]+t*(3*(v-c[j])+d[j]-a[j])))));
    }
   }
   rings.push(profile.at(-1));
   const circle=Array.from({length:segments},(_,i)=>[Math.cos(i*2*Math.PI/segments),Math.sin(i*2*Math.PI/segments)]);
   const positions=new Float32Array(3*rings.length*segments),normals=new Float32Array(positions.length);
   for(let row=0;row<rings.length-1;row++)for(let i=0;i<segments;i++){
    const a=row*segments+i,b=row*segments+(i+1)%segments;
    indices.push(a,b,a+segments,b,b+segments,a+segments);
   }
   let built=false;
   return pose=>{
    let index=0;
    for(const [t,width,depth=width,offset=0] of rings){
     const [center,right,front]=frame(t,pose);
     for(const [cos,sin] of circle){
      const x=cos*width;
      const fold=name==='blouse'?Math.exp(-(((t-.715)/.105)**2))*Math.max(0,sin)*(.029*Math.sin(cos*3.1)**2-.009):0;
      const z=sin*depth+offset+fold;
      positions[index++]=center.x+right.x*x+front.x*z;
      positions[index++]=center.y+right.y*x+front.y*z;
      positions[index++]=center.z+right.z*x+front.z*z;
     }
    }
    B.VertexData.ComputeNormals(positions,indices,normals);
    if(!built){
     const data=new B.VertexData();
     Object.assign(data,{positions,indices,normals});data.applyToMesh(mesh,true);built=true;
    }else{
     mesh.updateVerticesData('position',positions,true);
     mesh.updateVerticesData('normal',normals);
    }
   };
  }
  const head=pivot('head'),hips=pivot('hips');
  const horizontal=y=>[new V(0,y,0),V.Right(),V.Forward()];
  surface(head,'face',skin,[
   [-.082,.002,.002,.049],[-.078,.026,.033,.043],[-.06,.049,.056,.031],
   [-.029,.067,.078,.018],[.007,.078,.087,.009],[.03,.079,.082,.006],
   [.063,.081,.086,0],[.095,.074,.08,-.005],[.128,.045,.054,-.011],[.14,.002,.002,-.012]
  ],horizontal,36)();
  oval(head,skin,0,.013,.094,.021,.048,.025);
  oval(head,skin,0,-.004,.102,.028,.017,.02);
  oval(head,lip,0,-.028,.096,.048,.009,.008);
  oval(head,lip,0,-.034,.095,.037,.008,.009);
  oval(head,hair,0,.084,-.026,.188,.15,.184);
  oval(head,hair,0,.04,-.071,.182,.207,.112);
  oval(head,hair,0,second?.048:.134,-.116,.126,.122,.128);
  for(const s of [-1,1]){
   oval(head,hair,s*.079,.051,-.014,.034,.155,.111).rotation.x=.19;
   oval(head,skin,s*.079,.007,0,.025,.05,.031);
   oval(head,gold,s*.085,-.025,.005,.018,.034,.017);
   oval(head,ivory,s*.033,.028,.083,.034,.013,.011).rotation.y=s*.33;
   oval(head,ink,s*.032,.028,.088,.012,.013,.006);
   oval(head,ink,s*.034,.048,.081,.041,.006,.008).rotation.z=-s*.15;
   oval(head,ink,s*.033,.034,.085,.036,.003,.009).rotation.z=s*.08;
   for(let i=0;i<4;i++){
    const lock=oval(head,hair,s*(.038+.01*i),.12-.012*i,.052-.009*i,.116-.012*i,.053,.065);
    lock.rotation.z=-s*(.42+.15*i);
   }
  }
  surface(hips,'waistband',ink,[
   [-.114,.04,.06,0],[-.085,.158,.111,-.008],[-.015,.191,.135,-.007],
   [.055,.176,.124,0],[.094,.154,.112,0],[.1,.13,.09,0]
  ],horizontal)();
  surface(hips,'trim',gold,[[.069,.163,.115],[.073,.17,.122],[.084,.164,.119],[.088,.156,.109]],horizontal)();
  const links=[];
  // Use a common frame through each bend to avoid twisting a limb at the joint.
  function bend(a,b,c,name,mat,profile){
   const draw=surface(group,name,mat,profile,(t,{p,right,u,v})=>{
    const f=Math.min(1,Math.max(0,(t-.77)/.46));
    const axis=V.Lerp(u,v,f*f*(3-2*f)).normalize();
    const center=t<1?V.Lerp(p[a],p[b],t):V.Lerp(p[b],p[c],t-1);
    return [center,right,V.Cross(right,axis).normalize()];
   },20);
   links.push(p=>{
    const u=p[b].subtract(p[a]).normalize(),v=p[c].subtract(p[b]).normalize();
    let right=V.Cross(u,v);
    if(right.lengthSquared()<1e-6)right=V.Cross(u,Math.abs(u.x)<.9?V.Right():V.Up());
    draw({p,right:right.normalize(),u,v});
   });
  }
  const coat=surface(group,'blouse',fabric,[
   [.11,.135,.093,0],[.14,.162,.119,0],[.24,.149,.11,0],[.37,.134,.104,0],
   [.5,.142,.112,.006],[.62,.166,.129,.014],[.72,.181,.14,.017],
   [.81,.188,.13,.012],[.9,.202,.105,0],[.951,.207,.085,0],
   [.992,.161,.073,0],[1.04,.087,.059,0],[1.06,.047,.048,0]
  ],(t,{p,low,high,up})=>{
   const center=t<.43?V.Lerp(p[0],p[1],t/.43):V.Lerp(p[1],p[2],(t-.43)/.57);
   const front=V.Cross(V.Lerp(low,high,t),up).normalize();
   return [center,V.Cross(up,front).normalize(),front];
  },36);
  links.push(p=>coat({p,low:p[7].subtract(p[14]).normalize(),high:p[4].subtract(p[11]).normalize(),up:p[2].subtract(p[0]).normalize()}));
  function link(a,b,width,mat,extra){
   const m=oval(group,mat,0,0,0,width,1,width);
   links.push(p=>{
    const axis=p[b].subtract(p[a]);
    m.position.copyFrom(p[a]).addInPlace(p[b]).scaleInPlace(.5);
    m.scaling.y=axis.length()+extra;
    if(axis.lengthSquared()>1e-9)m.rotationQuaternion=Q.FromUnitVectorsToRef(V.Up(),axis.normalize(),m.rotationQuaternion||Q.Identity());
   });
  }
  link(2,3,.105,skin,.098);
  const collar=pivot('collar');
  surface(collar,'neckline',gold,[[-.009,.085,.062],[-.005,.084,.062],[.001,.079,.058]],horizontal,36)();
  links.push(p=>orient(collar,V.Lerp(p[1],p[2],1.08),p[4].subtract(p[11]),p[2].subtract(p[1])));
  for(const i of [4,11]){
   bend(i,i+1,i+2,'sleeve',fabric,[
    [-.155,.004],[-.115,.04],[-.035,.059],[.09,.061],[.31,.057],[.61,.053],
    [.86,.045],[1,.044],[1.21,.046],[1.44,.042],[1.72,.033],[1.87,.031],[1.9,.026]
   ]);
   link(i+1,i+2,.057,skin,.067);
   bend(i+3,i+4,i+5,'trousers',ink,[
    [-.17,.011],[-.095,.08],[.025,.105],[.21,.103],[.45,.092],[.72,.073],
    [.91,.062],[1,.06],[1.09,.057],[1.31,.067],[1.48,.062],[1.77,.045],
    [1.96,.039],[2.04,.034],[2.08,.008]
   ]);
   const shoe=pivot('shoe');
   // Heel, instep, toe box and outsole follow the foot instead of a single ellipsoid.
   surface(shoe,'flat',ink,[
    [-.064,.026,.012,0],[-.055,.042,.039,.012],[-.032,.046,.056,.012],[.01,.043,.058,.018],
    [.068,.043,.047,.009],[.125,.05,.033,0],[.159,.047,.028,0],[.181,.03,.021,0],[.19,.003,.003,0]
   ],z=>[new V(0,0,z),V.Right(),new V(0,-1,0)])();
   oval(shoe,ink,0,-.028,.065,.101,.023,.266);
   oval(shoe,gold,0,.032,.13,.062,.009,.014);
   links.push(p=>{
    const forward=p[i+6].subtract(p[i+5]),shin=p[i+4].subtract(p[i+5]).normalize();
    if(forward.lengthSquared()<1e-8)forward.copyFrom(p[4].subtract(p[11]).cross(shin));
    const right=V.Cross(shin,forward).normalize(),up=V.Cross(forward,right).normalize();
    shoe.position.copyFrom(p[i+5]).subtractInPlace(up.scale(.046));
    shoe.rotationQuaternion=Q.RotationQuaternionFromAxis(right,up,forward.normalize());
   });
   const cuff=pivot('cuff');
   surface(cuff,'binding',gold,[[-.005,.031],[0,.032],[.005,.031]],horizontal)();
   links.push(p=>{
    cuff.position.copyFrom(V.Lerp(p[i+1],p[i+2],.865));
    cuff.rotationQuaternion=Q.FromUnitVectorsToRef(V.Up(),p[i+2].subtract(p[i+1]).normalize(),cuff.rotationQuaternion||Q.Identity());
   });



   const palm=pivot('hand');
   oval(palm,skin,0,.031,0,.076,.112,.045);
   for(let j=0;j<4;j++){
    const x=(j-1.5)*.017,len=[.074,.083,.078,.064][j];
    oval(palm,skin,x,.069,0,.021,.048,.024);
    oval(palm,skin,x*1.04,.072+len*.38,.006,.017,len,.018).rotation.x=.19;
   }
   oval(palm,skin,i===4?-.039:.039,.046,.018,.028,.071,.03).rotation.z=i===4?.45:-.45;
   links.push(p=>{
    palm.position.copyFrom(p[i+2]);
    const axis=p[i+2].subtract(p[i+1]).normalize();
    palm.rotationQuaternion=Q.FromUnitVectorsToRef(V.Up(),axis,palm.rotationQuaternion||Q.Identity());
   });
  }
  function orient(n,origin,across,up){
   const z=V.Cross(across,up).normalize(),x=V.Cross(up,z).normalize();
   n.position.copyFrom(origin);
   n.rotationQuaternion=Q.RotationQuaternionFromAxis(x,up.normalize(),z);
   return z;
  }
  return (p,first)=>{
   // Shoulder joints sit under the sleeve caps, inset from the sampled arm pivots.
   for(const i of [4,11]){
    p[i]=V.Lerp(p[i],p[2],.115).add(p[1].subtract(p[2]).scale(.071));
    p[i+3]=V.Lerp(p[i+3],p[0],.1);
   }
   for(const draw of links)draw(p);
   const shoulders=p[4].subtract(p[11]);
   orient(hips,p[0],p[7].subtract(p[14]),p[1].subtract(p[0]));
   const forward=orient(head,p[3],shoulders,p[3].subtract(p[2]));
   head.setEnabled(!first);
   return {eye:p[3].add(forward.scale(.107)),forward};
  };
 }

 const installed=/* studio takes */false;
 let localTakes=[];
 async function installTakes(B){
  const {assetUrl}=await import('./asset-url.js');
  const url=await assetUrl('void-runner/assets/models/studio/paired-takes.vrpak');
  const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error('Studio archive HTTP '+response.status);
  const archive=await root.VoidAssets.open(await response.arrayBuffer());
  const takes=await pairedTakes(B,new Blob([archive]),false);
  if(!localTakes.length)localTakes=takes;
 }
 // Build a height field from the actual batched linen, pillows and folded sheet.
 // The room batches are in suite-local metres, even when the whole suite moves.
 function bedSurface(room){
  const step=.01,width=301,depth=271,top=new Float32Array(width*depth);
  let found=false;
  for(const mesh of room.getChildMeshes()){
   if(!['suite-linen','suite-ivory'].includes(mesh.material?.name))continue;
   const p=mesh.getVerticesData('position'),indices=mesh.getIndices();
   for(let i=0;i<indices.length;i+=3){
    const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
    if(p[a+1]>.92||p[a+1]<.4||Math.abs(p[a])>1.6||p[a+2]<2.1)continue;
    const x0=p[a],z0=p[a+2],dx=p[b]-x0,dz=p[b+2]-z0,ex=p[c]-x0,ez=p[c+2]-z0;
    const det=dx*ez-dz*ex;
    if(Math.abs(det)<1e-9)continue;
    const endX=Math.min(width-1,Math.floor((Math.max(x0,p[b],p[c])+1.5)/step));
    const endZ=Math.min(depth-1,Math.floor((Math.max(z0,p[b+2],p[c+2])-2.2)/step));
    for(let j=Math.max(0,Math.ceil((Math.min(z0,p[b+2],p[c+2])-2.2)/step));j<=endZ;j++){
     for(let k=Math.max(0,Math.ceil((Math.min(x0,p[b],p[c])+1.5)/step));k<=endX;k++){
      const x=k*step-1.5-x0,z=j*step+2.2-z0,u=(x*ez-z*ex)/det,v=(z*dx-x*dz)/det;
      if(u<0||v<0||u+v>1)continue;
      const index=j*width+k;
      top[index]=Math.max(top[index],p[a+1]*(1-u-v)+p[b+1]*u+p[c+1]*v);
      found=true;
     }
    }
   }
  }
  return found?(x,z)=>{
   const i=Math.round((x+1.5)/step),j=Math.round((z-2.2)/step);
   return i<0||i>=width||j<0||j>=depth?0:top[j*width+i];
  }:null;
 }

 // Sample the real bind meshes once per visit. Skin only the retained points
 // against Babylon's current palette. No GPU readback or vertex-buffer edits.
 function contactProbe(B,node){
  const parts=[],skins=new Set(),point=B.Vector3.Zero();
  for(const mesh of node.getChildMeshes()){
   const skin=mesh.skeleton;
   if(!skin||mesh.name.includes("-cover-"))continue;
   const p=mesh.getVerticesData('position'),bones=mesh.getVerticesData('matricesIndices'),weights=mesh.getVerticesData('matricesWeights');
   if(!p||!bones||!weights)continue;
   const seen=new Set(),ids=[],effector=[];
   const ends=[];
   for(const bone of skin.bones){
    const m=/Set_([LR])(Hand|Index|Grip|Thumb|Foot)$/.exec(bone.name);
    if(m)ends[bone.getIndex()]=(m[1]==='L'?0:7)+(m[2]==='Foot'?9:6);
   }
   for(let j=0;j<p.length;j+=3){
    let best=j/3*4;
    for(let i=best+1;i<j/3*4+4;i++)if(weights[i]>weights[best])best=i;
    const end=ends[bones[best]];
    const rate=end?105:40;
    const cell=Math.round(p[j]*rate)*1048576+Math.round(p[j+1]*rate)*1024+Math.round(p[j+2]*rate);
    if(seen.has(cell))continue;
    seen.add(cell);ids.push(j/3);effector.push(end||0);
   }
   parts.push({mesh,p,bones,weights,ids,effector});skins.add(skin);
  }
  return (inverse,height,contacts)=>{
   let lift=-Infinity;
   for(const skin of skins)skin.prepare(true);
   for(const {mesh,p,bones,weights,ids,effector} of parts){
    const world=mesh.computeWorldMatrix(true).multiply(inverse);
    const palette=mesh.skeleton.getTransformMatrices(mesh);
    for(let row=0;row<ids.length;row++){
     const id=ids[row];
     const x=p[id*3],y=p[id*3+1],z=p[id*3+2];
     let X=0,Y=0,Z=0;
     for(let i=id*4;i<id*4+4;i++){
      const w=weights[i];if(!w)continue;
      const k=bones[i]*16;
      X+=w*(x*palette[k]+y*palette[k+4]+z*palette[k+8]+palette[k+12]);
      Y+=w*(x*palette[k+1]+y*palette[k+5]+z*palette[k+9]+palette[k+13]);
      Z+=w*(x*palette[k+2]+y*palette[k+6]+z*palette[k+10]+palette[k+14]);
     }
     B.Vector3.TransformCoordinatesFromFloatsToRef(X,Y,Z,world,point);
     if(point.y<1.2){
      const offset=height(point.x,point.z)-point.y;
      lift=Math.max(lift,offset);
      if(contacts&&effector[row])contacts[effector[row]]=Math.max(contacts[effector[row]],offset);
     }
    }
   }
   // The owner's detachable cover is rigid and follows the joints. Include it
   // while present, without keeping disposed pieces alive across toggles.
   for(const mesh of node.getChildMeshes(false,m=>m.name.includes('-cover-'))){
    const world=mesh.computeWorldMatrix(true).multiply(inverse);
    const p=mesh.getVerticesData('position');
    for(let j=0;p&&j<p.length;j+=3){
     B.Vector3.TransformCoordinatesFromFloatsToRef(p[j],p[j+1],p[j+2],world,point);
     lift=Math.max(lift,height(point.x,point.z)-point.y);
    }
   }
   return lift;
  };
 }
 function stagePlayer(k,nodes,bodies){
  const {B,scene}=k,V=B.Vector3;
  let anchor,surface,probes;
  const contacts=[new Float32Array(18),new Float32Array(18)];
  const ground=()=>0;
  let stage,actors,active,native,suspended,role,time,previous,pose,blend,saved,hidden,priorLook;
  const blendPos=(a,b,f)=>a.map((v,i)=>V.Lerp(v,b[i],f));
  function showCast(paused){
   stage?.setEnabled(!paused&&!native);
   hidden.forEach(({n,on,position,rotation,wall,x,z,parent},i)=>{
    n.parent=parent;
    const aside=native&&role==='M'&&i===0;
    n.setEnabled(on&&(paused||native));
    if(aside&&!paused){
     const mark=spectatorMark();
     n.position.x=mark.x;n.position.z=mark.z;n.position.y=position.y;n.rotation.y=mark.yaw;
     if(wall){wall.position[0]=mark.x;wall.position[2]=mark.z;}
    }else if(!paused&&native&&active?.stage){
     n.parent=anchor;n.position.setAll(0);n.rotation.setAll(0);
     if(wall){wall.position[0]=active.stage.x;wall.position[2]=active.stage.z;}
    }else{
     n.position.copyFrom(position);n.rotation.y=rotation;
     if(wall){wall.position[0]=paused?x:position.x;wall.position[2]=paused?z:position.z;}
    }
   });
  }
  function stop(){
   if(!active)return;
   active=null;showCast(true);anchor?.dispose();anchor=null;
   if(saved)Object.assign(walker,saved);
   Object.assign(walker,priorLook);
   saved=null;pose=previous=null;
  }
  function start(take,slot){
   native=take.installedCast===true&&bodies.slice(1).every(Boolean);
   suspended=false;
   if(!stage&&!native){
    stage=new B.TransformNode('paired-stage',scene);stage.parent=k.parent;
    actors=['M','F'].map(s=>stageDouble(k,stage,s));
   }
   if(!active){
    priorLook={yaw:walker.yaw,pitch:walker.pitch};
    walker.yaw=Math.atan2(-walker.x,3.26-walker.z);
    walker.pitch=Math.atan2(walker.y-1.45,Math.hypot(walker.x,3.26-walker.z));
    hidden=nodes.slice(1).filter(Boolean).map(n=>{
     const wall=walkingLocation.solids.find(w=>w.id===n.name);
     return {n,parent:n.parent,on:n.isEnabled(),position:n.position.clone(),rotation:n.rotation.y,wall,x:wall?.position[0],z:wall?.position[2]};
    });
   }
   const switchView=role!==slot||active!==take;
   if(active!==take){
    // A change of blocking cannot be interpolated through the furniture.
    previous=take.manual?null:pose;time=blend=0;
    // Enter on the closest shared pose, keeping both performers on one phase.
    if(previous&&!take.manual){
     let best=Infinity;
     take.samples.forEach((sample,i)=>{
      const cost=sample.reduce((sum,v,j)=>sum+V.DistanceSquared(v,previous[j]),0);
      if(cost<best){best=cost;time=take.duration*i/(take.samples.length-1);}
     });
    }
   }
   if(native||take.poseAt){
    if(!anchor){anchor=new B.TransformNode('cast-pair',scene);anchor.parent=k.parent;}
    const mark=take.mark||take.stage;
    anchor.position.set(mark.x,take.stage.y||0,mark.z);
    anchor.rotation.y=mark.yaw;
    if(native&&take.manual&&surface===undefined){
     surface=bedSurface(k.parent);
     if(surface)probes=nodes.slice(1).map(n=>contactProbe(B,n));
    }
   }
   active=take;role=slot;showCast(false);
   if(slot==='M'&&!saved)saved={x:walker.x,y:walker.y,z:walker.z,yaw:walker.yaw,pitch:walker.pitch};
   if(slot!=='M'&&saved){Object.assign(walker,saved);saved=null;}
   tick(0,switchView);
  }
  function tick(dt,reset=false){
   if(!active||suspended)return;
   if(!reset&&dt===0&&pose&&active.manual)return;
   const {duration,samples}=active,last=samples.length-1;
   time+=dt;
   if(active.poseAt){
    // The blend and participant camera use room coordinates. Only the shared
    // parent defines the transform from source space to the room.
    anchor.position.y=active.stage.y;
    const transform=anchor.computeWorldMatrix(true).multiply(k.parent.computeWorldMatrix(true).clone().invert());
    pose=active.poseAt(time);
    for(const v of pose)V.TransformCoordinatesToRef(v,transform,v);
   }else{
    time%=duration;
    const frame=time/duration*last,i=Math.min(last-1,Math.floor(frame));
    pose=blendPos(samples[i],samples[i+1],frame-i);
    // Ease through the wrap on non-cyclic exports without separating the partners.
    const tail=Math.min(.16,duration*.17),u=Math.max(0,1-(duration-time)/tail);
    if(u)pose=blendPos(pose,samples[0],u*u*(3-2*u));
   }
   if(previous){
    blend=Math.min(1,blend+dt/1.1);
    const f=blend*blend*(3-2*blend),target=pose;
    pose=blendPos(previous,target,f);
    // Keep links from shrinking when two poses bend in opposite directions.
    for(const offset of [0,18])for(const [parent,child] of [[0,1],[1,2],[2,3],[2,4],[4,5],[5,6],[0,7],[7,8],[8,9],[9,10],[2,11],[11,12],[12,13],[0,14],[14,15],[15,16],[16,17]]){
     const a=offset+parent,b=offset+child;
     const length=(1-f)*V.Distance(previous[a],previous[b])+f*V.Distance(target[a],target[b]);
     const dir=pose[b].subtract(pose[a]);
     if(dir.lengthSquared()>.000001)pose[b]=pose[a].add(dir.normalize().scale(length));
    }
    if(blend===1)previous=null;
   }
   const aside=performanceCast(role).male==='spectator'&&native;
   const viewFrom=p=>{
    const forward=V.Cross(p[2].subtract(p[0]),p[4].subtract(p[11]));
    if(forward.lengthSquared()<1e-8)forward.copyFrom(V.Forward());
    else forward.normalize();
    return {eye:p[3].add(forward.scale(.107)),forward};
   };
   const drive=i=>{
    const slice=pose.slice(i*18,i*18+18);
    if(aside&&i===0)return viewFrom(slice);
    return native?bodies[i+1].perform(slice,k.parent,{anchored:true,standing:active.standing&&(active.title!=='Atten'||i===0)}):actors[i](slice,!i&&role==='M');
   };
   const {eye,forward}=drive(0);
   drive(1);
   if(native&&surface&&active.manual&&active.title!=='Bodyguard'&&!previous){
    const inv=k.parent.computeWorldMatrix(true).clone().invert();
    const height=active.standing?ground:surface;
    for(const c of contacts)c.fill(-Infinity);
    const lifts=[aside?-Infinity:probes[0](inv,height,contacts[0]),probes[1](inv,height,contacts[1])];
    let lift=Math.max(...lifts);
    if(!active.standing&&Number.isFinite(lift)){
     // Settle a nearby support hand or foot using the existing length-limited
     // limb solver. A raised gesture falls outside this band. Keep hips fixed.
     // Read and Slide have low, extended supports. Allow a longer reach on
     // those two takes while retaining the authored hand and foot angles.
     const low=active.title==='Read'||active.title==='Slide';
     const band=low?.34:.18;
     for(let i=aside?1:0;i<2;i++){
      let settle=false;
      for(const j of [6,9,13,16]){
       const gap=lift-contacts[i][j];
       if(gap<.004||gap>=band)continue;
       const u=Math.min(1,(band-gap)/(low?.105:.075));
       const drop=(gap-.003)*u*u*(3-2*u);
       pose[i*18+j].y-=drop;
       if(low&&(j===6||j===13))pose[i*18+j-1].y-=drop;
       if(j===9||j===16)pose[i*18+j+1].y-=drop;
       settle=true;
      }
      if(settle){drive(i);lifts[i]=probes[i](inv,height);}
     }
     lift=Math.max(...lifts);
    }
    if(Number.isFinite(lift)){
     anchor.position.y+=lift;
     eye.y+=lift;
     for(const v of pose)v.y+=lift;
     if(active.standing&&!aside)drive(0);
    }
   }
   if(aside){
    const mark=spectatorMark(),male=nodes[1];
    if(male){
     male.position.x=mark.x;male.position.z=mark.z;male.rotation.y=mark.yaw;
     const wall=walkingLocation.solids.find(w=>w.id===male.name);
     if(wall){wall.position[0]=mark.x;wall.position[2]=mark.z;}
    }
   }else if(native&&active.stage){
    for(const n of nodes.slice(1)){
     if(!n)continue;
     const wall=walkingLocation.solids.find(w=>w.id===n.name);
     if(wall){const hip=pose[n===nodes[1]?0:18];wall.position[0]=hip.x;wall.position[2]=hip.z;}
    }
   }
   if(role==='M'){
    walker.x=eye.x;walker.y=eye.y;walker.z=eye.z;
    if(reset){walker.yaw=Math.atan2(forward.x,forward.z);walker.pitch=-Math.asin(Math.min(.9,Math.max(-.9,forward.y)));}
   }
  }
  return {start,stop,tick,suspend(on){if(active){suspended=on;showCast(on);if(!on)tick(0,true);}},get meshes(){return stage?.getChildMeshes()||[];},get suspended(){return suspended;},get list(){return localTakes;},get current(){return active;},get role(){return role;},get spectating(){return !!(active&&role==='M'&&native&&!suspended);},
   install:installed?()=>installTakes(B):null,
   async load(file){localTakes=await pairedTakes(B,file);}
  };
 }

 function mount(k,ask,caption,hide){
  root.VoidVoiceClips?.registerStudio?.(D.lines.concat(D.direction.lines));
  const B=k.B,find=name=>k.scene.getTransformNodeByName(name);
  const nodes=['studio-camera-operator','studio-cast-1','studio-cast-2'].map(find);
  // TEMPORARY: studio-cover start
  const cover=Cover?Cover.attach(k,nodes.slice(1)):null;
  // TEMPORARY: studio-cover end
  const bodies=nodes.map((n,i)=>skeleton(B,n,i));
  const tracks=nodes.map((n,i)=>rig(B,n,!i,bodies[i])),base=nodes.map(n=>n?.rotation.y);
  const camera=find('studio-tripod'),home=camera?.rotation.y;
  const names=['Director','Actor 1','Actor 2','You'],voices=['studio-director','studio-one','studio-two'];
  const tally=B.MeshBuilder.CreateSphere('studio-tally',{diameter:.042},k.scene);
  tally.parent=camera||k.parent;tally.position.set(0,1.54/(camera?.scaling.y||1),0);
  const red=k.own(new B.StandardMaterial('studio-rec',k.scene));red.emissiveColor=new B.Color3(1,.025,.01);tally.material=red;
  // Feed the desk monitor from a second lens without moving the player's head.
  const lens=k.own(new B.FreeCamera('studio-lens',new B.Vector3(2.75,1.49,-2.25),k.scene));
  lens.parent=k.parent;lens.rotation.y=home??-.68;lens.minZ=.55;lens.maxZ=20;
  const monitor=B.MeshBuilder.CreatePlane('studio-playback',{width:.91,height:.48,sideOrientation:B.Mesh.DOUBLESIDE},k.scene);
  monitor.parent=k.parent;monitor.position.set(-4.85,1.28,-4.612);monitor.rotation.y=Math.PI;
  const feed=k.own(new B.RenderTargetTexture('studio-feed',{width:480,height:256},k.scene,false));
  feed.activeCamera=lens;feed.refreshRate=4;
  feed.renderList=k.parent.getChildMeshes().filter(m=>m!==monitor&&m!==tally);
  const screen=k.own(new B.StandardMaterial('studio-feed',k.scene));
  screen.disableLighting=true;screen.emissiveTexture=feed;monitor.material=screen;
  const lamp=k.own(new B.PointLight('studio-fill',new B.Vector3(0,2.8,.6),k.scene));
  lamp.parent=k.parent;lamp.range=5;lamp.intensity=0;
  let fov=.76,low=false,recording=false,stageAdded=false;
  function roll(on){
   recording=on;tally.setEnabled(on&&!!camera);
   if(on&&!k.scene.customRenderTargets.includes(feed))k.scene.customRenderTargets.push(feed);
   if(!on){const i=k.scene.customRenderTargets.indexOf(feed);if(i>=0)k.scene.customRenderTargets.splice(i,1);}
  }
  let pair=0,pairTime=0,gait=0;
  const idlePair=Idle?Idle.createPair({seed:(Math.random()*1e9)|0}):null;
  const cast=nodes.map(()=>({offset:Math.random()*7,walk:0,distance:0}));
  const holdSeconds=discussionHold();
  let arrival=true,invited=false,arrangement=0,changeAt=holdSeconds,settle=0,preparing=false;
  let voiceTime=0,style=0,hand=1,discussion='bed-left',linePose='';
  const ready=()=>!preparing&&settle>=.8;
  const stagePhases=['paired','rolling','rehearsal','filming','cue'];
  const onStage=()=>!!duo.current||recording||stagePhases.includes(game.state.phase);
  const contact=()=>Math.hypot(walker.x-nodes[0].position.x,walker.z-nodes[0].position.z);
  function placeCast(i,x,z){
   const n=nodes[i];if(!n)return;
   n.position.x=x;n.position.z=z;
   const wall=walkingLocation.solids.find(o=>o.id===n.name);
   if(wall){wall.position[0]=x;wall.position[2]=z;}
  }
  function blocking(dt){
   const actors=bodies.slice(1);
   if(!actors.every(Boolean))return 0;
   const busy=pairTime>0||pair>0;
   if(!busy)return 0;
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
    n.position.z=home.z;
    const obstacle=walkingLocation.solids.find(o=>o.id===n.name);
    if(obstacle){obstacle.position[0]=n.position.x;obstacle.position[2]=n.position.z;}
   }
   return Math.sign(pair-previous);
  }
  const mark=nodes[0]?.position.clone();
  if(mark&&furniture.operatorMark)mark.set(...furniture.operatorMark());
  // Rehearsal dolly lane behind the tripod. Reverse along the same path if the player joins.
  let distance=0,step=0,pace=0,patrol=false,speed=0;
  function block(dt){
   const op=nodes[0];if(!op)return;
   // Walk behind the tripod, then along the clear aisle toward the entrance.
   const dest=onStage()?0:arrival?Math.min(5.7,Math.max(1.3,mark.x-walker.x-.62)):patrol?2.5:0;
   const left=dest-distance,sign=Math.sign(left);
   // Round the corner behind the tripod instead of making a right-angle
   // change of direction on a planted foot.
   const lane=d=>{
    const bend=Math.min(1,Math.max(0,(d-.3)/.7));
    const side=Math.max(0,d-1)+.35*bend*bend;
    return {x:mark.x-side,z:mark.z-d+side};
   };
   const ahead=lane(distance+sign*Math.min(.25,Math.abs(left)));
   const heading=Math.atan2(ahead.x-op.position.x,ahead.z-op.position.z);
   const facing=Math.max(0,(Math.cos(heading-op.rotation.y)-.64)/.36);
   const corner=Math.max(0,1-Math.abs(distance-.65)/.48);
   const desired=Math.min((arrival?1.26:1.12)-corner*.34,Math.sqrt(4*Math.abs(left)))*facing;
   speed+=Math.max(-3*dt,Math.min(2.7*dt,desired-speed));
   const next=distance+sign*Math.min(Math.abs(left),speed*dt);
   const {x,z}=lane(next),travel=Math.hypot(x-op.position.x,z-op.position.z);
   const clear=onStage()||Math.hypot(x-walker.x,z-walker.z)>.85;
   const moving=travel>1e-6&&clear;
   pace+=((moving?Math.min(1,speed*1.12):0)-pace)*(1-Math.exp(-14*dt));
   if(!moving){speed=0;return clear&&Math.abs(left)>.001?heading:undefined;}
   step+=travel*Math.PI/.51;
   op.position.x=x;op.position.z=z;distance=next;
   const wall=walkingLocation.solids.find(s=>s.id==='studio-director');
   const spot=walkingLocation.interactions.find(s=>s.id==='vr-studio-director');
   for(const item of [wall,spot])if(item){item.position[0]=x;item.position[2]=z;}
   return heading;
  }
  let yaw=home,who=-1,move='',age=0,elapsed=0,focus=false,owned=false;
  const stop=()=>{if(owned&&voices.includes(root.VoidAudio?.voiceStatus?.id))root.VoidAudio.cancel();owned=false;hide();};
  function reset(){pairTime=0;patrol=false;yaw=home;move='';who=-1;focus=false;roll(false);low=false;fov=.76;lamp.intensity=0;}
  reset();
  let movies=D.movies;
  try{movies=productions(localStorage.getItem(key));}catch{}
  const duo=stagePlayer(k,nodes,bodies);
  // A short dip between incompatible marks keeps the whole camera and cast
  // together, including in the headset. Never change an actor's opacity.
  let curtain,cutTime=0,cut;
  const startTake=duo.start,stopTake=duo.stop;
  duo.start=(take,slot)=>{
   if(!take.manual||!duo.current||duo.current===take||!B.Layer||!B.RawTexture)return startTake(take,slot);
   if(!curtain){
    curtain=k.own(new B.Layer('studio-cut',null,k.scene,false,new B.Color4(0,0,0,0)));
    curtain.texture=B.RawTexture.CreateRGBATexture(new Uint8Array([255,255,255,255]),1,1,k.scene,false,false);
    curtain.renderOnlyInRenderTargetTextures=false;
   }
   curtain.isEnabled=true;cutTime=0;cut=()=>startTake(take,slot);
  };
  duo.stop=()=>{cut=null;cutTime=0;if(curtain)curtain.isEnabled=false;stopTake();};
  let xrMenu=null;
  function offer(prompt,options){
   if(!root.VoidHeadset?.immersive)return ask(prompt,options);
   xrMenu={prompt,options,index:0};
  }
  const game=create({
   duo,ready,stage:roll,exit:()=>root.VoidVR.exit(),pairCaption:(title,slot)=>caption(title,slot==='M'?'Play M':slot==='watch'?'Watch':slot),
   menu:offer,stop,reset,playing:()=>owned&&root.VoidAudio?.voiceStatus?.active,
   line(l,action){
    voiceTime=Math.max(1.5,l.text.length*.058+.45);
    style=(style+1+Math.floor(Math.random()*2))%3;
    hand=Math.random()<.5?-1:1;
    linePose=/laugh|funny|joke|haha/i.test(l.text)?'laugh':/maybe|guess|sure|why|what/i.test(l.text)?'shrug':
     l.w===0&&/bed|mark|position|scene|frame|over there/i.test(l.text)?'point':'';
    if(!action&&Math.random()<.28)linePose='nod';
    if(action==='celebrate'&&bodies.slice(1).every((b,j)=>b&&B.Vector3.Distance(nodes[j+1].position,b.origin)<.02))pairTime=2.75;
    who=l.w;age=0;move=action||linePose||'listen';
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
    caption(names[who]+(arrival&&!root.VoidHeadset?.immersive?' · [F] Choose a production':''),l.text);
    owned=who<3&&!!root.VoidVoiceClips?.has(voices[who],l.text);
    if(owned)root.VoidAudio?.speakNearby(voices[who],l.text,nodes[who]);
   }
  },Math.random,movies);
  const open=game.open;
  game.open=()=>{if(cut)return;arrival=false;open();};
  k.every(dt=>{
   // TEMPORARY: studio-cover start
   cover?.update();
   // TEMPORARY: studio-cover end
   if(arrival&&mode==='walking'&&nodes[0]){
    if(!invited&&(contact()<1.95||elapsed>6)){
     invited=true;game.approach();
    }
    if(!owned||!root.VoidAudio?.voiceStatus?.active){
     if(root.VoidHeadset?.immersive)caption('Director','Use the set controls to watch or join a take');
     else caption('Director',invited?'[F] Choose a production · Watch or join a take':'Coming over · [F] Choose a production');
    }
    if(elapsed>14){arrival=false;}
   }else if(!nodes[0]||mode==='vr-seated'){arrival=false;}
   if((mode==='walking'||mode==='vr-seated')&&(!arrival||invited))game.tick(dt);
   if(curtain?.isEnabled){
    cutTime+=dt;
    if(cut&&cutTime>=.16){cut();cut=null;cutTime=.16;}
    curtain.color.a=Math.max(0,1-Math.abs(cutTime/.16-1));
    if(cutTime>=.32)curtain.isEnabled=false;
   }
   if(duo.current){
    duo.tick((mode==='walking'||mode==='vr-seated')&&!game.state.paused&&!game.state.held?dt:0);
    if(!stageAdded&&duo.meshes.length){feed.renderList.push(...duo.meshes);stageAdded=true;}
   }
   elapsed+=dt;age+=dt;
   const ease=1-Math.exp(-dt*7),beat=Math.sin(age*7),pulse=.5+.5*beat;
   // Pan the feed, keeping the physical grip and viewfinder fixed.
   if(recording){
    lens.rotation.y+=((yaw??-.68)-lens.rotation.y)*ease;
    lens.position.y+=((low?.73:1.49)-lens.position.y)*ease;
    lens.rotation.x+=((low?-.16:fov<.4?0:.1)-lens.rotation.x)*ease;
    lens.fov+=(fov-lens.fov)*ease;
   }
   const staged=onStage(),activeTake=recording||!!duo.current;
   const speaker=age<voiceTime||owned&&root.VoidAudio?.voiceStatus?.active?who:-1;
   const busy=activeTake||pair>0||pairTime>0;
   if(staged||busy){changeAt=elapsed+1;discussion='places';}
   else if(elapsed>=changeAt&&(!game.state.paused||discussion==='places')){
    arrangement=(arrangement+1)%Idle.arrangements.length;
    discussion=Idle.arrangements[arrangement];changeAt=elapsed+holdSeconds+Math.random()*11;
   }
   patrol=!staged&&discussion==='group';
   const heading=block(dt),crossing=busy&&!duo.current?blocking(dt):0;
   gait+=((crossing?.85:0)-gait)*ease;
   // Resume from the last displayed heading, including after a paired
   // celebration. Restoring the pre-take yaw here causes a one-frame snap.
   if(!busy&&idlePair?.actors[0].paused){
    for(const a of idlePair.actors){
     const n=nodes[a.index];if(!n)continue;
     a.yaw=n.rotation.y;a.turnSpeed=0;
    }
   }
   const livePair=idlePair?.tick(dt,{player:walker,director:nodes[0]?.position,speaker,
    blocking:discussion,bed:studioFurniture.bed,filming:busy,allowWalk:false});
   if(livePair&&!busy){
    for(const i of [1,2]){
     const s=i===1?livePair.one:livePair.two,actor=cast[i];
     placeCast(i,s.x,s.z);
     actor.walk=s.walk;actor.distance=s.distance;
    }
   }
   if(busy)for(const actor of cast)actor.walk=0;
   const returned=!nodes[0]||distance<.001;
   if(!staged){settle=0;preparing=false;}
   else if(!activeTake){
    const walking=idlePair?.actors.some(a=>a.target||a.walk>.04||Math.abs(a.turnSpeed)>.15);
    const aligning=nodes[0]&&Math.cos(nodes[0].rotation.y-(home??base[0]))<.998;
    preparing=!returned||walking||aligning;
    settle=preparing?0:settle+dt;
   }
   const operating=staged&&returned;
   const talking=speaker>=0&&!staged;
   game.blocking={discussion,operator:operating?(activeTake?'filming':'preparing'):heading!==undefined?(pace>.15?'walking':'turning'):
    patrol?'group discussion':'between takes',recording:activeTake,speaker};
   nodes.forEach((n,i)=>{
    if(!n||i&&duo.current&&!duo.suspended&&!(duo.spectating&&i===1))return;
    let target=base[i];
    if(focus&&Math.hypot(walker.x-n.position.x,walker.z-n.position.z)>.6)target=Math.atan2(walker.x-n.position.x,walker.z-n.position.z);
    else if(i&&who>=0&&who<3&&nodes[who]&&who!==i)target=Math.atan2(nodes[who].position.x-n.position.x,nodes[who].position.z-n.position.z);
    if(!i&&arrival&&heading===undefined)target=Math.atan2(walker.x-n.position.x,walker.z-n.position.z);
    const actor=cast[i];
    const live=!busy&&livePair&&i? (i===1?livePair.one:livePair.two):null;
    let gaze=live?live.yaw+live.lookYaw:duo.spectating&&i===1?spectatorMark().yaw:target;
    if(bodies[i]&&i){
     target=live?live.yaw:base[i];
     if(pair>0)target=(i===1?1:-1)*Math.PI/2;
    }
    if(duo.spectating&&i===1){
     const mark=spectatorMark();
     target=mark.yaw;n.position.x=mark.x;n.position.z=mark.z;n.position.y=bodies[i].origin.y;
     const wall=walkingLocation.solids.find(o=>o.id===n.name);
     if(wall){wall.position[0]=mark.x;wall.position[2]=mark.z;}
    }
    if(!i&&heading!==undefined)target=gaze=heading;
    if(!i&&!arrival&&!staged&&heading===undefined&&!talking&&patrol){
     // During a pause stay engaged with the group instead of snapping back to the lens.
     target=gaze=Math.atan2(1.18-n.position.x,-1.4-n.position.z);
    }
    if(!i&&operating)target=gaze=home??base[i];
    else if(!i&&heading===undefined&&!arrival&&talking){
     const toward=speaker===0?(linePose==='point'||move==='places'?studioFurniture.bed:nodes[style===1?1:2]?.position):nodes[speaker]?.position;
     if(toward)target=gaze=Math.atan2(toward.x-n.position.x,toward.z-n.position.z);
    }
    // The idle controller already steers each actor. A second interpolation
    // here used to make feet travel sideways before the hips caught up.
    if(live){n.rotation.y=target;actor.turnSpeed=0;}
    else if(!i&&operating&&activeTake){n.rotation.y=target;actor.turnSpeed=0;}
    else{
     if(!i&&talking&&heading===undefined&&Math.cos(target-n.rotation.y)>.9)target=n.rotation.y;
     n.rotation.y=Idle.steer(actor,n.rotation.y,target,dt,heading!==undefined||operating?3.3:2.5);
    }
    const reaction=age-.35-actor.offset*.13;
    const scripted=i===who?age<2.3:i&&reaction>0&&reaction<1.4&&['celebrate','drama','romance','dance','improv','places'].includes(move);
    const active=scripted&&!(operating&&!i);
    if(bodies[i]){
     let pose=scripted?(i&&i!==who?(i===1?'nod':'rest'):move):'idle';
     if(!i){
      if(move==='celebrate')pose=age<1.25?'clap':'approve';
      if(move==='shake')pose=age<1.2?'facepalm':'shake';
      if(move==='cut')pose='review';
      if(move==='recover')pose='point';
      if(move==='reset')pose='cross';
      if(!recording&&who!==0&&!patrol&&pace<.02)pose=arrival&&elapsed<5?'welcome':'proud';
      if(move==='review')pose='review';
     }
     if(live){
      pose=staged||live.walk>.05?'idle':live.pose;
      if((!staged||ready())&&live.walk<.05){
       if(speaker===i)pose=age<1.55?(linePose||(['wave','shrug','laugh','nod','point'].includes(move)?move:'listen')):'listen';
       else if(['nod','laugh','shrug','shake','tilt'].includes(live.react))pose=live.react;
      }
     }
     if(!i&&speaker===0&&linePose&&age<1.7)pose=linePose;
     if(!i&&pace>.05)pose='idle';
     if(!i&&operating)pose='operate';
     if(i&&pose==='drama')pose='point';
     if(i&&pose==='romance')pose='wave';
     if(duo.spectating&&i===1)pose='idle';
     const speaking=live&&speaker===i&&pose==='listen';
     const accent=speaking&&age<1.85?Math.sin(Math.PI*age/1.85)**2*hand*(.65+.1*style):0;
     const gesture=staged||speaker>=0?accent:live?.gesture||0;
     const look=gaze-n.rotation.y;
     bodies[i].tick({dt,gesture,style,operating:!i&&operating,move:pose,t:live?live.clock:elapsed+actor.offset,walk:i?Math.max(gait,actor.walk):pace,step:i?pair*13+(actor.distance||0)*Math.PI/(i===1?.49:.54)+(i===2?Math.PI:0):step,low:0,
      gaze:Math.atan2(Math.sin(look),Math.cos(look)),bed:!!live?.seat?.bed,seat:live?.seat,seatY:live?.seat?.hipY,sit:duo.spectating&&i===1?false:!!live?.sit,partner:!!i&&pair>.91&&!(duo.spectating&&i===1),
      lookPitch:live?live.lookPitch:0,lean:live?.lean?1:0,weight:live?live.weight:0,amp:live?live.amp:1,still:!!live?.still,idle:!!live});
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
     }else if(t.name==='nod')weight=live?.react==='smile'||live?.pose==='listen'?.12:.04*Math.sin((live?live.clock:elapsed)*1.6+i);
     if(live&&t.name==='laugh'&&(live.react==='laugh'||live.react==='amused'))weight=.35+.25*pulse;
     if(live&&t.name==='shake'&&(live.react==='shake'||live.pose==='tilt'))weight=.28;
     if(live&&t.name==='shrug'&&(live.react==='shrug'||live.pose==='shrug'))weight=.55;
     if(t.name==='blink')weight=idlePair?.actors[i-1]?.blink||0;
     if(t.name==='gazeX')weight=live?.eyeX||0;
     if(t.name==='gazeY')weight=live?.eyeY||0;
     if(t.name==='smile')weight=(speaker===i&&linePose==='laugh')||live?.pose==='smirk'||['smile','laugh','amused','knowing','smirk'].includes(live?.react)?.76:0;
     if(t.name==='brow')weight=['brow','knowing','eyeroll'].includes(live?.react)?.85:0;
     if(t.name==='stride')weight=Math.sin(step)*pace;
     if(t.name==='liftLeft')weight=Math.max(0,Math.cos(step))*pace;
     if(t.name==='liftRight')weight=Math.max(0,-Math.cos(step))*pace;
     if(t.name==='crouch')weight=0;
     t.influence+=(weight-t.influence)*(t.name==='blink'||t.name.startsWith('gaze')?1-Math.exp(-dt*28):ease);
    }
   });
  });
  game.headset={
   get choice(){return xrMenu&&[xrMenu.prompt,xrMenu.options[xrMenu.index][0],xrMenu.index+1,xrMenu.options.length];},
   close(){if(xrMenu){const m=xrMenu;xrMenu=null;ask(m.prompt,m.options);}},
   handle(a){
    const m=xrMenu;
    if(!m){
     if(a.draw&&!game.state.paused){game.open();return true;}
     return false;
    }
    if(a.interact){xrMenu=null;m.options[m.index][1]();}
    else if(a.jump||a.reload)m.index=(m.index+(a.jump?-1:1)+m.options.length)%m.options.length;
    return true;
   }
  };
  game.idle=idlePair;
  // TEMPORARY: studio-cover start
  if(cover){const disposeGame=game.dispose.bind(game);game.dispose=()=>{cover.dispose();disposeGame();};}
  // TEMPORARY: studio-cover end
  return game;
 }
 const api={bedSurface,pairedTakes,create,mount,editor,productions,pairName,performanceCast,spectatorMark,castingLabels,reviewedStems:[...rolesByClip.keys()],excludedTakes,alignPairedSamples,scaleNormalizedRoot,castScale,idlePresets,currentIdle,setIdlePreset,idleSeat,cameraYaw,studioFurniture,idle:Idle};
 if(typeof module==='object')module.exports={...api,skeleton,rig,stagePlayer};else root.VoidMovieStudio=api;
})(globalThis);
