/* The person speaking to you looks at you (the owner, 17 Nov 2026: "if a mission giver is speaking their mission lines to the player engage head tracking on the
   mission giver NPC"). While a walking conversation is open, its speaker's head (and a little of the neck) turns toward the player's eyes, eased in and out,
   within about 70 degrees to either side and 30 up or down; past about 60 degrees the whole figure turns a little too (at most 25 degrees). Applied after the
   clip has posed the figure each frame and taken off again before the next frame's animation, so idle clips keep playing and nothing accumulates.
   Follow the physical dialogue actor and live editor aliases. Avatars and dedicated encounter rigs stay separate. */
(function(root){
 const DEG=Math.PI/180,LIMITS={yaw:70*DEG,pitch:30*DEG,bodyAt:60*DEG,body:25*DEG};
 const PARTS=['Neck','Head','Chest','Spine','Spine2','LeftForeArm','RightForeArm','LeftHand','RightHand'];
 const patterns=PARTS.map(name=>[name,new RegExp('(^|mixamorig|[-:_ .|])'+name+'$','i')]);
 const CHAIN=[['Neck',.35],['Head',.65]];
 const wrap=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
 // The turn wanted, relative to where the body faces: head yaw / pitch clamped to a natural range, and how far the body itself turns (only past bodyAt).
 function aim(bodyYaw,head,target,l=LIMITS){const dx=target.x-head.x,dz=target.z-head.z,dy=target.y-head.y,off=wrap(Math.atan2(dx,dz)-bodyYaw),flat=Math.hypot(dx,dz)||1e-6;
  const body=Math.abs(off)>l.bodyAt?Math.sign(off)*Math.min(l.body,Math.abs(off)-l.bodyAt):0,rest=off-body;
  return {yaw:Math.max(-l.yaw,Math.min(l.yaw,rest)),pitch:Math.max(-l.pitch,Math.min(l.pitch,Math.atan2(dy,flat))),body,offset:off};}
 const ease=(from,to,rate,dt)=>from+(to-from)*Math.min(1,Math.max(0,dt*rate));
 const api={aim,ease,wrap,LIMITS,CHAIN};
 if(typeof module!=='undefined'){module.exports=api;return;}
 root.VoidNPCLook=api;
 let B=null,M=null,qT=null,ID=null;   // Babylon is loaded after the game scripts: taken when the first 3D scene appears
 let scene=null,before=null,after=null,current=null,lastLine=null,retry=0,lastPlace=null,missed=null,last=performance.now();
 const encounterFigures=new WeakSet();
 // Let the previous speaker settle independently while the next one engages.
 const leaving=new Map();
 const isPlayer=n=>/^remote-player:|^player|avatar|walker/i.test(n?.name||'');
 function bonesOf(node){const found={};for(const t of node.getDescendants(false)){if(!t.rotationQuaternion&&!(t instanceof B.TransformNode))continue;for(const [b,pattern] of patterns)if(!found[b]&&pattern.test(t.name))found[b]=t;}
  if(!found.Head)for(const m of node.getChildMeshes(false)){const sk=m.skeleton;if(!sk)continue;for(const [b] of CHAIN){const bone=!found[b]&&sk.bones.find(x=>new RegExp('(^|mixamorig|[-:_ .|])'+b+'$','i').test(x.name)),tn=bone?.getTransformNode?.();if(tn)found[b]=tn;}if(found.Head)break;}
  if(node.metadata?.headPivot){
   const pivot=node.getDescendants(false).find(n=>n.name===node.metadata.headPivot);
   if(pivot){found.Head=pivot;delete found.Neck;}
  }
  for(const b of Object.keys(found))if(!found[b].rotationQuaternion&&(b==='Head'||b==='Neck'))found[b].rotationQuaternion=B.Quaternion.FromEulerVector(found[b].rotation);
  return found.Head?found:null;}
 // Resolve the same physical person as the voice, including editor aliases and named holders.
 const key=id=>String(id||'').trim().toLowerCase();
 // Owner exception. Keep Zen's original seated gaze and the temple's own animation timing.
 const zen=id=>/^zen[- ]zephyr$/i.test(id||'');
 function eligible(n,sc){
  if(!n?.getScene||n.getScene()!==sc||n.isDisposed()||!n.isEnabled())return false;
  for(let p=n;p;p=p.parent)if(encounterFigures.has(p)||isPlayer(p)||p.metadata?.companion||p.metadata?.remoteDevice)return false;
  return true;
 }
 function speaker(sc,line){
  const {who,npc,actor}=line;
  const explicit=actor?.getScene?actor:null;
  if(explicit&&!explicit.isDisposed())return eligible(explicit,sc)?explicit:null;
  if(!who||/^(you|player|pilot|landing terminal|landing-terminal|street-cat)$/i.test(who))return null;
  const ids=new Set([key(npc),key(who)].filter(Boolean));
  const givers=(root.VoidLiveContent?.env?.givers||[]).filter(g=>[g.id,g.say,g.name].some(v=>v&&ids.has(key(v))));
  for(const g of givers){
   ids.add(key(g.id));
   for(const t of g.targets||[])if(t.character)ids.add(key(t.character));
  }
  for(const id of ids){
   const bound=root.VoidLipSync?.bound?.(id);
   if(eligible(bound,sc))return bound;
  }
  const eye=sc.activeCamera?.globalPosition;
  let best=null,bestRank=Infinity,nearest=Infinity;
  for(const nodes of [sc.transformNodes,sc.meshes])for(const n of nodes){
   const m=n.metadata;if(!m?.character&&!m?.made||!eligible(n,sc))continue;
   const id=key(m.made||m.character),rank=npc&&id===key(npc)?0:ids.has(id)?1:ids.has(key(m.displayName||m.name))?2:3;
   const p=n.getAbsolutePosition();
   // Only trust a nearby prompt when it belongs to this giver. A radio voice must never borrow a bystander's face.
   if(rank===3&&(!lastPlace||!givers.some(g=>g.targets?.some(t=>t.action===lastPlace.action&&(!t.character||t.character===lastPlace.character)))||
    Math.hypot(p.x-lastPlace.x,p.z-lastPlace.z)>2))continue;
   const d=eye?Math.hypot(p.x-eye.x,p.z-eye.z):0;
   if(rank<bestRank||rank===bestRank&&d<nearest){best=n;bestRank=rank;nearest=d;}
  }
  while(best?.parent?.metadata?.character&&best.parent.metadata.character===best.metadata.character)best=best.parent;
  return best;
 }
 api.dialogueActor=line=>{
  if(zen(line.who)||zen(line.npc))return null; // retain the existing lip-sync lookup
  const sc=root.VoidBabylon?.scene;
  if(sc&&!sc.isDisposed)return speaker(sc,line);
 };
 // Short, asymmetric conversational gestures. Keep the last two choices on the actor, across conversations.
 const recent=new WeakMap();
 const speaking=['explain','lean','emphasize','open','consider','incline'],listening=['acknowledge','attend','reflect','double-nod'];
 const headOnly=['emphasize','consider','incline','double-nod'];
 function beat(c,dt,phase,line){
  if(c.temple)return 0;
  if((!phase&&!c.beat)||line?.anim||root.reducedMotion||typeof reducedMotion!=='undefined'&&reducedMotion||
     c.ctrl?.busy||c.ctrl?.held||c.ctrl?.clip&&!/^(idle.*|talk.*|sit|sit-talk|watch|look|floor-knees|floor-cross)$/i.test(c.ctrl.clip)){
   c.beat=null;c.phase=null;return 0;
  }
  if(!phase){c.beat.ending=true;c.phase=null;}
  else if(c.phase!==phase||c.line!==line){
   c.phase=phase;c.line=line;c.wait=.16+Math.random()*.42;
   if(c.beat)c.beat.ending=true;
  }
  let b=c.beat;
  if(!b){
   c.wait-=dt;if(c.wait>0)return 0;
   const choices=phase==='listening'?listening:c.bones.Spine||c.bones.Spine2||c.bones.Chest?speaking:headOnly;
   const history=recent.get(c.node)||[];
   const pool=choices.filter(v=>!history.includes(v)),move=pool[Math.floor(Math.random()*pool.length)];
   recent.set(c.node,[move,...history.slice(0,1)]);
   b=c.beat={move,t:0,side:Math.random()<.5?-1:1,scale:.75+.25*Math.random(),length:(move==='acknowledge' ? .85 : 1.45)+Math.random()*.75};
   c.wait=phase==='speaking' ? .75+Math.random()*1.9:2.7+Math.random()*3.4;
  }
  b.t+=dt*(b.ending?3:1)/b.length;
  if(b.t>=1){c.beat=null;return 0;}
  const wave=t=>t<=0||t>=1?0:Math.sin(Math.PI*t)**2;
  const k=b.scale*c.weight,a=k*wave(b.t),follow=k*wave((b.t-.16)/.84),side=b.side;
  const torso=c.bones.Spine2||c.bones.Chest||c.bones.Spine;
  const turn=(bone,x,y,z)=>{
   if(!bone?.rotationQuaternion)return;
   const q=bone.rotationQuaternion;c.applied.set(bone,q.clone());
   q.multiplyInPlace(B.Quaternion.RotationYawPitchRoll(y*DEG,x*DEG,z*DEG));
  };
  const arm=side<0?'Left':'Right';
  let tilt=0,nod=0;
  switch(b.move){
   case 'explain':
    turn(torso,1.3*a,side*4*a,0);turn(c.bones[arm+'ForeArm'],-8*follow,side*9*follow,0);
    turn(c.bones[arm+'Hand'],4*follow,0,side*7*follow);break;
   case 'open':
    turn(torso,-2*a,0,side*a);for(const [limb,s] of [['Left',-1],['Right',1]])turn(c.bones[limb+'ForeArm'],-4*a,s*7*follow,0);break;
   case 'lean':case 'attend':
    turn(torso,3*a,side*1.6*a,0);tilt=side*2*follow;break;
   case 'emphasize':case 'acknowledge':
    turn(torso,1.8*a,0,0);nod=-.85*follow;break;
   case 'double-nod':
    nod=-k*(1.8*wave(b.t/.52)+wave((b.t-.48)/.45));tilt=side*1.4*a;break;
   case 'incline':
    turn(torso,-1.5*a,side*2.5*follow,side*1.5*a);tilt=-side*3*follow;break;
   case 'consider':case 'reflect':
    turn(torso,0,side*2.5*a,-side*1.4*a);tilt=side*4*follow;nod=.5*a;break;
  }
  if(tilt&&c.axis)turn(c.bones.Head,c.axis.x*tilt,c.axis.y*tilt,c.axis.z*tilt);
  return nod*DEG;
 }
 function bodyYawOf(node){const f=B.Vector3.TransformNormal(new B.Vector3(0,0,1),node.getWorldMatrix());return Math.atan2(f.x,f.z)+(node.metadata?.contact?.offset||0);}
 const refresh=b=>{const chain=[];for(let n=b;n;n=n.parent)chain.unshift(n);for(const n of chain)n.computeWorldMatrix(true);};
 // Imported rigs may supply anatomical markers even when their bone axes are tilted.
 function marker(head,pattern){const p=head.getChildren().find(n=>pattern.test(n.name))?.position;return p?.lengthSquared()>1e-8?p.normalizeToNew():null;}
 function faceFrame(head){return {front:marker(head,/(^|[-:_])headfront$/i),up:marker(head,/(^|[-:_])(?:headtop[_-]?end|head[_-]end)$/i)};}
 api.faceFrame=faceFrame;
 // Matching just a direction leaves roll unconstrained, especially when the animated
 // face starts nearly opposite its target. Build both frames in the parent's space,
 // including its handedness, so the brow stays level as the speaker turns.
 function orientation(f,up){
  const right=B.Vector3.Cross(up,f);if(right.lengthSquared()<1e-8)return null;
  return B.Quaternion.RotationQuaternionFromAxis(right.normalize(),B.Vector3.Cross(f,right).normalize(),f);
 }
 function turnBetween(fp,wp,up,vertical){
  const from=orientation(fp,up||vertical),to=orientation(wp,vertical);
  if(from&&to)return to.multiply(from.conjugate()).normalize();
  const q=new B.Quaternion();B.Quaternion.FromUnitVectorsToRef(fp,wp,q);return q;
 }
 function gazeDelta(head,bone,axis,want,upAxis){
  initialize();refresh(head);const world=head.getWorldMatrix();
  bone.parent.getWorldMatrix().invertToRef(M);
  const inParent=v=>B.Vector3.TransformNormal(v,M).normalize();
  const fp=inParent(B.Vector3.TransformNormal(axis,world)),wp=inParent(want);
  return turnBetween(fp,wp,upAxis&&inParent(B.Vector3.TransformNormal(upAxis,world)),inParent(B.Axis.Y));
 }
 api.gazeDelta=gazeDelta;
 function start(node){
  const bones=bonesOf(node);if(!bones)return null;
  let ctrl;
  for(let n=bones.Head;n&&!ctrl;n=n.parent){
   ctrl=root.VoidCrowd?.controller?.(n);
   if(n===node)break;
  }
  return {node,bones,ctrl,temple:zen(node.metadata?.character),weight:0,yaw:0,pitch:0,body:0,frame:faceFrame(bones.Head),axis:null,applied:new Map(),bodySet:null};
 }
 // Puts each bone back exactly as the clip left it before the look turned it (the pose saved in pose()). Taking the turn off again by its inverse went wrong when
 // something posed the bone in between: Kiko Bloom's clips are stepped by her own code before the frame (goToFrame), and the inverse then bent her fresh pose,
 // so her head jumped by up to 35 degrees in a frame while she looked at you (the owner, 8 Dec 2026: "still having head issues").
 function undo(c=current){if(!c)return;for(const [b,q] of c.applied)b.rotationQuaternion.copyFrom(q);c.applied.clear();
  const n=c.node;if(c.bodySet&&!n.rotationQuaternion&&Math.abs(n.rotation.y-c.bodySet.to)<1e-6)n.rotation.y=c.bodySet.from;c.bodySet=null;}
 function apply(dt){
  const line=wanted(),cam=scene.activeCamera,who=line?.who;
  if(!line){missed=null;retry=0;}
  if(current&&(current.node.isDisposed()||current.bones.Head.isDisposed?.()||!current.node.isEnabled())){
   current=null;missed=null;
  }
  if(line&&current?.source!==line&&(line!==missed||(retry-=dt)<=0)){
   const voiced=typeof speech!=='undefined'&&speech?.voice?.actor;
   const node=voiced&&speech.lines[speech.index]===line&&eligible(voiced,scene)?voiced:speaker(scene,line);
   if(node&&node!==current?.node){
    const next=leaving.get(node)||start(node);
    if(next){
     if(current&&current.weight>.02)leaving.set(current.node,current);
     current=next;leaving.delete(node);
    }
   }
   if(current&&node===current.node){
    current.source=line;current.who=who;current.temple=zen(who)||zen(line.npc)||zen(node.metadata?.character);missed=null;
   }
   else{missed=line;retry=.45;}
  }
  for(const [node,c] of leaving){
   if(!cam||c.weight<.01||node.isDisposed()||c.bones.Head.isDisposed?.()||!node.isEnabled())leaving.delete(node);
   else pose(c,cam,false,dt,true,cam.globalPosition,beat(c,dt,null,null));
  }
  if(!current||!cam)return;
  const c=current,active=!!line&&c.source===line;
  if(!active&&c.weight<.01){current=null;return;}
  const turn=active&&typeof speech!=='undefined'&&speech?.lines?.[speech.index];
  const voice=turn&&speech.voice;
  const read=voice&&!voice.started&&!voice.clip&&performance.now()-voice.at>Math.max(1400,(turn.text?.length||0)*60);
  const phase=!active?null:turn===line&&!voice?.ended&&!read?'speaking':'listening';
  const nod=beat(c,dt,phase,turn||line);
  pose(c,cam,active,dt,true,cam.globalPosition,nod);
 }
 function pose(c,cam,active,dt,turnBody,eye=cam.globalPosition,nod=0){
  const head=c.bones.Head;refresh(head);const hp=head.getAbsolutePosition(),bodyYaw=bodyYawOf(c.node);
  if(c.node.metadata?.contact)turnBody=false; // The station renderer already turns the entire actor.
  const a=aim(bodyYaw,hp,eye),rate=active&&!c.temple?9:6;
  c.weight=ease(c.weight,active?1:0,active?(c.temple?3.5:5):2.5,dt);
  c.yaw=ease(c.yaw,active?a.yaw:0,rate,dt);c.pitch=ease(c.pitch,active?a.pitch:0,rate,dt);c.body=ease(c.body,active?a.body:0,2.5,dt);
  // The figure turns a little toward you when you are well round to one side.
  if(turnBody&&!c.node.rotationQuaternion&&Math.abs(c.body)>1e-4){const from=c.node.rotation.y,to=from+c.body*c.weight;c.node.rotation.y=to;c.bodySet={from,to};c.node.computeWorldMatrix(true);}
  const yawNow=bodyYawOf(c.node);
  // The head's own forward axis: of its six local axes, the one that points most nearly where the body faces (found once, in the clip's pose).
  // A Mixamo rig (Admin, the crowd and assembler figures) faces along the head bone's own +Z. Measuring it from the pose picked an ear when the idle clip had the head turned.
  c.axis??=c.frame.front;
  if(!c.axis&&/mixamorig/i.test(head.name))c.axis=new B.Vector3(0,0,1);
  if(!c.axis){refresh(head);const m=head.getWorldMatrix(),f=new B.Vector3(Math.sin(yawNow),0,Math.cos(yawNow));let best=-2;for(const v of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const ax=new B.Vector3(...v),w=B.Vector3.TransformNormal(ax,m).normalize(),d=B.Vector3.Dot(w,f);if(d>best){best=d;c.axis=ax;}}}
  const forward=()=>{refresh(head);return B.Vector3.TransformNormal(c.axis,head.getWorldMatrix()).normalize();};
  const yw=yawNow+c.yaw,pitch=c.pitch+nod,want=new B.Vector3(Math.sin(yw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yw)*Math.cos(pitch)).normalize();
  // Each bone takes its share of the remaining turn, in its parent's own space (a mirrored glTF root would flip a world-space rotation).
  let done=0,acc=0;
  for(const [name,share] of CHAIN){const b=c.bones[name];acc+=share;if(!b?.rotationQuaternion||!b.parent)continue;const goal=acc*c.weight,frac=done>=1?0:Math.max(0,Math.min(1,(goal-done)/(1-done)));done=goal;if(!frac)continue;
   let d;
   if(c.frame.up)d=B.Quaternion.Slerp(ID,gazeDelta(head,b,c.axis,want,c.frame.up),frac);
   else{
    const now=forward();refresh(b);b.parent.getWorldMatrix().invertToRef(M);
    d=level(B.Vector3.TransformNormal(now,M).normalize(),B.Vector3.TransformNormal(want,M).normalize(),frac);
   }
   if(!c.applied.has(b))c.applied.set(b,b.rotationQuaternion.clone());
   d.multiplyToRef(b.rotationQuaternion,qT);b.rotationQuaternion.copyFrom(qT);b.computeWorldMatrix(true);
  }
  // how far the face points from the player's eyes after the turn, in degrees (read by the browser test; 0 when looking straight at you)
  const f2=forward(),to=eye.subtract(head.getAbsolutePosition()).normalize();
  c.debug={phase:c.phase,gesture:c.beat?.move,axis:c.axis.asArray(),yaw:c.yaw,pitch:c.pitch,weight:c.weight,body:c.body,offset:a.offset,miss:Math.acos(Math.max(-1,Math.min(1,B.Vector3.Dot(f2,to))))/DEG};
 }
 // The turn from the face's direction to the wanted one, split into a turn about the vertical and then a nod, both in the bone's parent space.
 // One shortest-arc swing between two directions that differ in both heading and height tips the head onto one ear (the owner, 8 Dec 2026: Kiko Bloom's
 // "head gets all weird" when you stand close beside her), so the head stays as upright as its own clip holds it.
 function level(fp,wp,frac){const up=B.Vector3.TransformNormal(B.Axis.Y,M).normalize(),flat=v=>v.subtract(up.scale(B.Vector3.Dot(v,up))),hf=flat(fp),hw=flat(wp),yaw=new B.Quaternion();
  if(hf.lengthSquared()>1e-6&&hw.lengthSquared()>1e-6){B.Quaternion.FromUnitVectorsToRef(hf.normalize(),hw.normalize(),yaw);B.Quaternion.SlerpToRef(ID,yaw,frac,yaw);}
  const turned=fp.applyRotationQuaternion(yaw).normalize(),h=flat(turned),rise=v=>Math.asin(Math.max(-1,Math.min(1,B.Vector3.Dot(v,up)))),nod=new B.Quaternion();
  if(h.lengthSquared()>1e-6){const e=rise(turned)+frac*(rise(wp)-rise(turned));B.Quaternion.FromUnitVectorsToRef(turned,h.normalize().scale(Math.cos(e)).add(up.scale(Math.sin(e))),nod);}
  return nod.multiply(yaw);}
 // Encounter hosts share the speaker rig solver, without turning their body off its walking path.
 // posedBefore: the figure's own code sets its clip pose before the frame is drawn (Kiko Bloom steps her clips with goToFrame in her tick). Then the turn is
 // taken off by the handle's undo() at the start of that code, not before the scene's animations (which would put back last frame's pose over the new one).
 api.trackEncounter=function(node,usingSelectedAnimation,{focus,glancing,target,soft,posedBefore}={}){
  initialize();
  if(!B||node.isDisposed())return;
  const c=start(node);if(!c)return;
  // Sugar and Spice have a forward marker on the head. Imported replacements can use their standing pose.
  if(focus){
   const head=c.bones.Head;
   if(c.frame.front)c.axis=c.frame.front;
   else{
    refresh(head);head.getWorldMatrix().invertToRef(M);
    const forward=B.Vector3.TransformNormal(B.Axis.Z,node.getWorldMatrix());
    c.axis=B.Vector3.TransformNormal(forward,M).normalize();
   }
  }
  const sc=node.getScene();encounterFigures.add(node);
  const before=posedBefore?null:sc.onBeforeAnimationsObservable.add(()=>undo(c));
  let previous=performance.now();
  const after=sc.onAfterAnimationsObservable.add(()=>{
   const now=performance.now(),dt=Math.min(.1,(now-previous)/1000);previous=now;
   const cam=sc.activeCamera;
   const attention=focus?.();
   if(!cam||!node.isEnabled()||(focus?!attention:usingSelectedAnimation())){
    c.beat=null;c.phase=null;
    // soft: the head eases back to the clip's own pose instead of snapping (Kiko Bloom's glances, kiko-bloom.js)
    if(soft&&cam&&node.isEnabled()&&c.weight>.01){pose(c,cam,false,dt,false,c.eye||cam.globalPosition);return;}
    c.weight=c.yaw=c.pitch=c.body=0;
    return;
   }
   const eye=cam.globalPosition,at=node.getAbsolutePosition();
   const dx=eye.x-at.x,dz=eye.z-at.z;
   if(attention){
    // When the player circles a standing host, let her follow with her body before her neck reaches its limit.
    if(attention==='standing'&&Math.hypot(dx,dz)>.1){
     const offset=wrap(Math.atan2(dx,dz)-bodyYawOf(node));
     node.rotation.y+=Math.sign(offset)*Math.min(dt*2.4,Math.max(0,Math.abs(offset)-Math.PI/4));
     node.computeWorldMatrix(true);
    }
    c.eye=target?.()||eye;
    // Keep the encounter's own focus and clips in charge. Only accent a voiced, stationary rest.
    const talking=(attention==='standing'||attention==='seated')&&root.VoidLipSync?.isSpeaking?.(node)&&!usingSelectedAnimation();
    const nod=beat(c,dt,talking?'speaking':null,null);
    pose(c,cam,true,dt,false,c.eye,nod);return;
   }
   const near=glancing?.()||Math.hypot(dx,dz)<7&&Math.abs(wrap(Math.atan2(dx,dz)-bodyYawOf(node)))<Math.PI*.7;
   if(near||c.weight>.01)pose(c,cam,near,dt,false);
  });
  node.onDisposeObservable.addOnce(()=>{
   if(before)sc.onBeforeAnimationsObservable.remove(before);sc.onAfterAnimationsObservable.remove(after);
   encounterFigures.delete(node);
  });
  return {undo:()=>undo(c)};
 };
 // Who should be looking: the current line's speaker in a walking conversation (and while its choice is on screen).
 const player=who=>/^(you|player|pilot)$/i.test(who);
 function wanted(){
  if(typeof walkingLocation==='undefined'||!walkingLocation||typeof walker==='undefined'||!walker||
     typeof speech!=='undefined'&&speech?.scene==='transmission'){lastLine=null;return null;}
  if(typeof speech!=='undefined'&&speech?.lines?.[speech.index]){
   const line=speech.lines[speech.index];
   if(!line.player&&!player(line.who))lastLine=line;
   else if(!lastLine)lastLine=speech.lines.find(l=>l.who&&!l.player&&!player(l.who));
   return lastLine;
  }
  if(!root.VoidConversationUI?.isOpen)lastLine=null;
  return lastLine;
 }
 function initialize(){if(!B&&root.BABYLON){B=root.BABYLON;M=new B.Matrix();qT=new B.Quaternion();ID=B.Quaternion.Identity();}}
 function attach(sc){if(scene===sc)return;try{if(scene&&!scene.isDisposed){scene.onBeforeAnimationsObservable.remove(before);scene.onAfterAnimationsObservable.remove(after);}}catch{}
  scene=sc;current=null;missed=null;lastLine=null;lastPlace=null;leaving.clear();if(!sc)return;
  before=sc.onBeforeAnimationsObservable.add(()=>{try{undo();for(const c of leaving.values())undo(c);}catch(e){current=null;leaving.clear();}},-1,true);
  after=sc.onAfterAnimationsObservable.add(()=>{const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;try{apply(dt);}catch(e){console.warn('[VOID npc look]',e);current=null;}});}
 // The interaction the player used last: finds a speaker whose line name is not its figure's id (Bartender).
 if(typeof talk==='function'){const prior=talk;talk=function(...args){try{const t=typeof walkTarget!=='undefined'&&walkTarget;lastPlace=t?{action:t.action,character:t.character,x:t.position[0],z:t.position[2]}:null;}catch{lastPlace=null;}return prior.apply(this,args);};}
 if(typeof update==='function'){const prior=update;update=function(...args){const r=prior(...args);try{const sc=root.VoidBabylon?.scene||null;if(sc)initialize();if(sc!==scene&&B)attach(sc&&!sc.isDisposed?sc:null);}catch{}return r;};}
 Object.defineProperty(api,'current',{get(){return current?{who:current.who,character:current.node.metadata?.character||current.source?.npc||current.who,...current.debug}:null;}});
 api.focused=node=>leaving.has(node)||leaving.has(node.parent)||!!current&&(current.node===node||node.parent===current.node||node.isDescendantOf?.(current.node));
})(globalThis);
