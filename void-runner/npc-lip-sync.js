/* Local, actor-bound facial animation. Only a playing voice installs frame observers. */
(function(root){
'use strict';
const presets={
 A:['visemePP','vrcvpp','mouthClose'],B:['visemeSS','vrcvss'],C:['visemeE','vrcve','mouthSmile'],
 D:['visemeaa','vrcvaa','jawOpen','mouthOpen'],E:['visemeO','vrcvo','mouthFunnel'],
 F:['visemeU','vrcvu','mouthPucker'],G:['visemeFF','vrcvff'],H:['visemeL','vrcvnn']
};
const open={X:0,A:0,B:.16,C:.48,D:.9,E:.46,F:.27,G:.13,H:.3};
const fold=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
function channels(t){
 const name=fold(t.name);
 return Object.entries(presets).filter(([,aliases])=>aliases.some(s=>name===fold(s))).map(([id])=>id);
}
// Rest-pose lip centres on the three street meshes, in mesh-local metres.
// Each speaker owns its targets. Silent clones continue sharing their base geometry.
const monkMouths={grey:[0,1.556,.114],tech:[.006,1.581,.125],elder:[-.010,1.515,.140]};
function prepareMonkFace(node){
 const B=root.BABYLON;
 for(const mesh of node.getChildMeshes()){
  const fit=monkMouths[/npc-monk-(grey|tech|elder)_char1/.exec(mesh.name)?.[1]];
  if(!fit||mesh.morphTargetManager)continue;
  const rest=mesh.getVerticesData(B.VertexBuffer.PositionKind);
  if(!rest)continue;
  const [cx,cy,cz]=fit,vertices=[];
  for(let i=0;i<rest.length;i+=3){
   const x=rest[i]-cx,y=rest[i+1]-cy,z=rest[i+2]-cz;
   const radial=1-(x/.044)**2-((y+.008)/.040)**2;
   if(radial<=0||z<-.029)continue;
   const weight=radial*radial*Math.min(1,(z+.029)/.012);
   vertices.push({i,x,y,weight,lower:Math.max(0,Math.min(1,(.004-y)/.011))});
  }
  if(!vertices.length)continue;
  const scene=mesh.getScene(),manager=new B.MorphTargetManager(scene);
  const shapes={visemePP:[0,-.002,0],visemeSS:[.10,.003,0],visemeE:[.18,.007,0],
   visemeaa:[.04,.018,-.002],visemeO:[-.24,.012,.005],visemeU:[-.35,.006,.009],
   visemeFF:[.05,.002,.003],visemeL:[.07,.009,.001]};
  for(const [name,[spread,gap,depth]] of Object.entries(shapes)){
   const points=new Float32Array(rest);
   for(const {i,x,weight,lower} of vertices){
    points[i]+=weight*x*spread;
    points[i+1]+=weight*gap*(.15-1.15*lower);
    points[i+2]+=weight*depth;
   }
   const target=new B.MorphTarget(name,0,scene);target.setPositions(points);manager.addTarget(target);
  }
  mesh.morphTargetManager=manager;
  mesh.onDisposeObservable.addOnce(()=>manager.dispose());
 }
}
function inspect(node){
 const meshes=node?.getChildMeshes?.()||[],targets=[],blinks=[],bones=new Map(),seen=new Set();
 for(const m of meshes){
  for(const b of m.skeleton?.bones||[])if(!bones.has(b.name))bones.set(b.name,b.getTransformNode?.());
  const manager=m.morphTargetManager;
  for(let i=0;i<(manager?.numTargets||0);i++){
   const t=manager.getTarget(i),ids=channels(t);
   if(/^(eye)?blink(left|right|l|r)?$/.test(fold(t.name))&&!seen.has(t)){blinks.push(t);seen.add(t);}
   if(ids.length&&!seen.has(t)){targets.push({t,ids});seen.add(t);}
  }
 }
 const find=(pattern)=>[...bones].find(([name,n])=>n&&pattern.test(name))?.[1];
 const jaw=find(/^(JawRoot|jaw|c_jawbone\.x)$/i);
 return {targets,blinks,jaw,bones,face:meshes.find(m=>m.morphTargetManager&&m.getTotalVertices?.())||meshes.find(m=>m.skeleton&&m.getTotalVertices?.()),kind:targets.length?'visemes':jaw?'jaw':'unrigged'};
}
function pose(cues,time){
 const stamp=time*100;let lo=0,hi=cues.length;
 while(lo<hi){const mid=(lo+hi)>>>1;if(cues[mid][0]<=stamp)lo=mid+1;else hi=mid;}
 const i=lo-1;if(i<0)return ['X','X',0];
 const [start,id]=cues[i],span=(cues[i+1]?.[0]??(start+8))-start;
 const t=Math.min(1,(stamp-start)/Math.max(.1,Math.min(4,span*.5)));
 return [cues[i-1]?.[1]||'X',id,t*t*(3-2*t)];
}
const prefs=new Map();
function preferences(id){
 if(!prefs.has(id)){let saved={};try{saved=JSON.parse(localStorage.getItem('vr-lip-settings:'+id))||{};}catch{}
  prefs.set(id,{enabled:saved.enabled!==false,intensity:Math.max(0,Math.min(1.5,Number(saved.intensity??1))),offsetMs:Math.max(-300,Math.min(300,Number(saved.offsetMs||0)))});}
 return prefs.get(id);
}
function configure(id,values){const p=preferences(id);Object.assign(p,values);try{localStorage.setItem('vr-lip-settings:'+id,JSON.stringify(p));}catch{}}
const registrations=new Map(),sessions=new WeakMap(),banks=new Map();
const base=typeof document==='undefined'?null:new URL('assets/audio/voice/lip-sync/',document.currentScript.src);
function bind(node,id){
 if(!node||!id)return;
 let nodes=registrations.get(id);if(!nodes)registrations.set(id,nodes=new Set());
 if(nodes.has(node))return;nodes.add(node);
 node.onDisposeObservable?.addOnce(()=>{nodes.delete(node);if(!nodes.size)registrations.delete(id);sessions.get(node)?.();});
}
function resolve(id,explicit){if(explicit?.getScene)return explicit;const nodes=registrations.get(id);
 if(nodes?.size===1)return [...nodes][0];if(nodes?.size)return null;
 const scene=root.VoidBabylon?.scene;if(!scene)return null;
 const exact=n=>String(n.metadata?.character||'').toLowerCase()===String(id).toLowerCase()&&n.isEnabled()&&!n.isDisposed();
 const candidates=[...scene.transformNodes,...scene.meshes].filter(exact);
 const distinct=candidates.filter(n=>!candidates.some(p=>p!==n&&n.isDescendantOf(p)));
 return distinct.length===1?distinct[0]:null;}
function bank(id){
 if(!/^[a-z0-9-]+$/.test(id))return Promise.resolve({});
 if(!banks.has(id)){
  const entry=fetch(new URL(id+'.json',base)).then(r=>r.ok?r.json():{}).catch(()=>{banks.delete(id);return {};});
  banks.set(id,entry);if(banks.size>24)banks.delete(banks.keys().next().value);
 }
 return banks.get(id);
}
function animate(node,track,elapsed,settings={}){
 const r=inspect(node),scene=node.getScene(),B=root.BABYLON;
 if(!r.face||r.kind==='unrigged')return ()=>{};
 const jaw=r.jaw,rest=B.Quaternion.Identity(),delta=B.Quaternion.Identity();
 let axis=null;
 if(jaw?.rotationQuaternion){
  const lip=['Teeth02','DEF-lip_lower','c_lips_smile_l'].map(n=>r.bones.get(n)).find(Boolean);
  if(lip){const inv=jaw.computeWorldMatrix(true).clone().invert();
   const f=B.Vector3.TransformCoordinates(lip.computeWorldMatrix(true).getTranslation(),inv);
   axis=B.Vector3.Cross(f,B.Vector3.TransformNormal(B.Vector3.Down(),inv)).normalize();}
 }
 const lipNodes=['DEF-corner_out_lip.L','DEF-corner_out_lip.R','DEF-lip_upper','DEF-lip_lower'].map(n=>r.bones.get(n));
 const lips=[];
 if(jaw&&lipNodes.every(Boolean)){
  const pos=n=>n.computeWorldMatrix(true).getTranslation(),lateral=pos(lipNodes[0]).subtract(pos(lipNodes[1]));
  const outward=pos(lipNodes[3]).subtract(pos(jaw));outward.y=0;outward.normalize().scaleInPlace(lateral.length()*.12);
  lipNodes.forEach((n,i)=>{const inv=n.parent.computeWorldMatrix(true).clone().invert();
   lips.push({n,rest:n.position.clone(),side:B.Vector3.TransformNormal(lateral.scale(i===0?.1:i===1?-.1:0),inv),out:B.Vector3.TransformNormal(outward,inv)});});
 }
 const blinkRest=r.blinks.map(()=>0);let nextBlink=2+Math.random()*2;
 let applied=false;
 const restore=()=>{if(!applied)return;for(const x of r.targets)x.t.influence=x.base;if(axis)jaw.rotationQuaternion.copyFrom(rest);for(const l of lips)l.n.position.copyFrom(l.rest);r.blinks.forEach((target,i)=>target.influence=blinkRest[i]);applied=false;};
 const before=scene.onBeforeAnimationsObservable.add(restore);
 const after=scene.onAfterAnimationsObservable.add(()=>{
  const t=elapsed(),cam=scene.activeCamera;
  if(!cam||settings.enabled===false||t<0||t>=track.duration||!node.isEnabled()||
    B.Vector3.DistanceSquared(cam.globalPosition,node.getAbsolutePosition())>49||!r.face.isInFrustum(scene.frustumPlanes))return;
  const [a,b,m]=pose(track.cues,t+Math.max(-.3,Math.min(.3,(settings.offsetMs||0)/1000)));
  const gain=Math.min(1.5,Math.max(0,settings.intensity??1));
  for(const x of r.targets){x.base=x.t.influence;const v=(x.ids.includes(a)?1-m:0)+(x.ids.includes(b)?m:0);x.t.influence=Math.min(1,x.base+v*gain);}
  if(axis){rest.copyFrom(jaw.rotationQuaternion);B.Quaternion.RotationAxisToRef(axis,((open[a]||0)*(1-m)+(open[b]||0)*m)*gain*.28,delta);rest.multiplyToRef(delta,jaw.rotationQuaternion);}
  const spread=id=>({B:.3,C:.7,E:-.8,F:-1,G:.18,H:.2}[id]||0),round=id=>id==='F'?1:id==='E'?.65:0;
  const width=gain*((1-m)*spread(a)+m*spread(b)),depth=gain*((1-m)*round(a)+m*round(b));
  for(const l of lips){l.rest.copyFrom(l.n.position);l.n.position.addInPlaceFromFloats(l.side.x*width+l.out.x*depth,l.side.y*width+l.out.y*depth,l.side.z*width+l.out.z*depth);}
  const phase=t-nextBlink;if(phase>.18)nextBlink=t+2.5+Math.random()*3;
  const blink=phase>=0&&phase<=.18?Math.sin(Math.PI*phase/.18)**2:0;
  r.blinks.forEach((target,i)=>{blinkRest[i]=target.influence;target.influence=Math.max(blinkRest[i],blink);});
  applied=true;
 });
 return ()=>{restore();scene.onBeforeAnimationsObservable.remove(before);scene.onAfterAnimationsObservable.remove(after);};
}
function start({node,speaker,hash,source,at,original=true,imported=false}){
 if(!original||!hash||!source)return;
 node=resolve(speaker,node);if(!node)return;
 sessions.get(node)?.();
 let stopped=false,release;
 function stop(){if(stopped)return;stopped=true;release?.();source.removeEventListener('ended',stop);if(sessions.get(node)===stop)sessions.delete(node);}
 sessions.set(node,stop);source.addEventListener('ended',stop,{once:true});
 Promise.all([hash,bank(speaker)]).then(async([key,tracks])=>{
  let prepared=tracks[key];if(!prepared&&imported&&!stopped&&!await root.VoidVoiceImports?.isTranslation?.(key)){
   const sequence=root.VoidImportedSpeech?.sequence(key)||await root.VoidVoiceImports?.publishedTiming?.(key);
   if(sequence)prepared=root.VoidImportedSpeech?.track(sequence,source.buffer.duration);
  }
  if(!stopped&&prepared&&!node.isDisposed()){
   if(speaker==='wandering-monk')prepareMonkFace(node);
   release=animate(node,prepared,()=>source.context.currentTime-at,preferences(speaker));
  }
 }).catch(()=>{stop();});
 return stop;
}
function cinematic(node,model,el,clip){
 const speaker=({'npc-fish':'milked-fish','npc-milked-auburn':'milked-eva','npc-sterling':'sterling','npc-dash':'dash'})[model]||model.replace(/^npc-/,'');
 let stopped=false,release;const controller=new AbortController();
 async function attach(){
  if(clip){
   const s=clip.speech?.actor===model&&clip.speech.src===clip.src?clip.speech:await root.VoidVoiceImports.cinemaSpeech(clip,model);
   if(stopped||!s||s.dub||node.isDisposed())return;
   const track=root.VoidImportedSpeech.track(s.sequence,s.sequence.length*.05);
   release=animate(node,track,()=>el.paused?-1:el.currentTime,preferences(speaker));return;
  }
  const cues=await bank(speaker);if(stopped||!Object.keys(cues).length)return;
  const response=await fetch(el.src,{signal:controller.signal,cache:'force-cache'});if(!response.ok)return;
  const hash=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
  const track=cues[Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')];
  if(!stopped&&track&&!node.isDisposed())release=animate(node,track,()=>el.paused?-1:el.currentTime,preferences(speaker));
 }
 attach().catch(()=>{});
 return ()=>{stopped=true;controller.abort();release?.();};
}
function assignedModels(content={}){
 const characters=new Map((root.VoidDistrictPeople?.npcs?.()||[]).map(c=>[c.id,c.model]));
 for(const c of root.VoidVRCompanions?.list?.()||[]){characters.set(c.id,c.model);if(c.voice?.characterId)characters.set(c.voice.characterId,c.model);}
 for(const c of Object.values(root.VoidMilked?.MODELS||{}))if(c.look)characters.set(c.id,c.look);
 for(const [id,c] of Object.entries({...root.VoidLiveContent?.env?.characters,...content.characters}))if(c?.model)characters.set(id,c.model);
 const result=new Map();
 function include(id,model){if(typeof id!=='string')return;model=model||characters.get(id);
  if(typeof model==='string'&&model!=='marker')result.set(id,model);}
 function scene(value){
  if(!value||typeof value!=='object')return;
  for(const member of Array.isArray(value.cast)?value.cast:[])include(member.id,member.model);
  for(const key of ['who','speaker','npc','giver'])include(value[key]);
  for(const child of Object.values(value))if(typeof child==='object')scene(child);
 }
 scene(content.trees);scene(content.encounters);scene(content.interactions);scene(content.clips);
 for(const [id,c] of Object.entries(content.characters||{}))if(c?.companionProfile)include(id,c.model);
 return result;
}
async function checkAssignments(content,previous){
 const existing=assignedModels(previous||{}),next=assignedModels(content),checked=new Set();
 const files=root.VoidVoiceImports?.recordings,oldFiles=new Set((files?.(previous)||[]).map(r=>r.who+'|'+r.hash));
 const changed=new Set((files?.(content)||[]).filter(r=>!oldFiles.has(r.who+'|'+r.hash)).map(r=>r.who));
 const pending=[...next].filter(([id,model])=>existing.get(id)!==model||changed.has(id));
 if(!pending.length)return;
 const B=root.BABYLON,engine=new B.NullEngine(),scene=new B.Scene(engine);
 try{for(const [id,model] of pending){
  if(checked.has(model))continue;
  const file=root.VoidFacePatches?.assetFile(model)||root.VoidPixelNeon?.modelFile?.(model)||root.VoidMadeNPCs?.fileOf(model)||'assets/models/crowd/'+model+'.glb';
  const container=await root.VoidAssets.loadContainer({src:file},scene,null,'speech-check:'+model);
  try{const rig=inspect({getChildMeshes:()=>container.meshes});
   if(rig.kind==='unrigged')throw Error('Facial Rig Incompatible · '+id+' ('+model+') needs facial controls before publication. Open the NPC Importer to prepare or replace its speech rig.');
  }finally{container.dispose();}
  checked.add(model);
 }}finally{scene.dispose();engine.dispose();}
}
const api={assignedModels,checkAssignments,cinematic,start,bind,resolve,inspect,pose,preferences,configure,animate};
if(typeof module==='object'&&module.exports)module.exports=api;else root.VoidLipSync=api;
})(globalThis);
