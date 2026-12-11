/* The Communion sanctuary's ceremony (Mission 016, objective 2; layout and notes: high-quay-districts.js ceremony()). PROPOSED, for the owner's review.
   While a running mission step watches the sanctuary keeper (an "observe" step on Lumen-4), and only in High Quay's streets, this puts the congregation
   at the sanctuary, lets the columns' light rise and fall slowly, and holds a low carrier tone at the main column (Effects channel: the volume sliders
   and mute apply). When the step is done, or the player leaves, it all goes away again. Nobody speaks; the player only has to stay and watch.
   Dev Tools: VoidSanctuaryCeremony.preview(true) shows it without a mission. */
(function(root){
 'use strict';
 const Q=root.VoidHighQuayDistricts;if(!Q||!root.document)return;
 const CITY='high-quay-city',SIGNAL='hq-quarter-signal';
 let live=null,preview=false;
 const wl=()=>{try{return typeof walkingLocation!=='undefined'?walkingLocation:null;}catch{return null;}};
 const walkingNow=()=>{try{return typeof mode!=='undefined'&&mode==='walking';}catch{return false;}};
 const here=()=>walkingNow()&&(wl()||{}).id===CITY;
 function watched(){const C=Q.ceremony();try{return root.VoidMissionMechanicsGame.now().some(x=>x.kind==='observe'&&!x.delayed&&C.watch.includes(x.o.npc));}catch{return false;}}
 const wanted=()=>here()&&(preview||watched());
 function toneOn(C,scene,anchor){
  try{const audio=root.VoidAudio,bus=audio?.bus?.('effects');if(!bus)return null;const ctx=bus.context,out=audio.worldOutput?.(bus.node,anchor);
   if(out?.node){out.node.refDistance=5;out.node.maxDistance=38;out.node.rolloffFactor=1.2;}
   const body=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=520;body.gain.value=0;lp.connect(body);body.connect(out?.node||bus.node);
   body.gain.linearRampToValueAtTime(C.tone.gain,ctx.currentTime+4);
   const parts=C.tone.hz.map((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=f;g.gain.value=i?.5:1;o.connect(g);g.connect(lp);o.start();return [o,g];});
   return ()=>{try{body.gain.cancelScheduledValues(ctx.currentTime);body.gain.setTargetAtTime(0,ctx.currentTime,.6);}catch{}
    setTimeout(()=>{for(const [o,g] of parts){try{o.stop();o.disconnect();g.disconnect();}catch{}}try{lp.disconnect();body.disconnect();}catch{}out?.dispose?.();},2600);};
  }catch(e){console.warn('[sanctuary ceremony] tone',e.message);return null;}}
 function start(){
  const scene=root.VoidBabylon?.scene,B=root.BABYLON,A=root.VoidAssets,N=root.VoidMadeNPCs;if(!scene||!B||!A||!N)return;
  const C=Q.ceremony(),holder=new B.TransformNode('sanctuary-ceremony',scene),containers=new Map(),x={holder,containers,gone:false,C,t:0};
  const anchor=new B.TransformNode('sanctuary-ceremony-tone',scene);anchor.parent=holder;anchor.position.set(C.centre[0],2,C.centre[1]);
  for(const p of C.people){
   if(!containers.has(p.model))containers.set(p.model,A.loadContainer({src:N.fileOf(p.model)},scene,undefined,'ceremony-'+p.model));
   containers.get(p.model).then(container=>{if(x.gone||holder.isDisposed())return;
    const node=new B.TransformNode(p.id,scene);node.parent=holder;node.position.set(p.x,0,p.z);node.rotation.y=p.yaw;node.metadata={name:'Congregant'};
    const actor=container.instantiateModelsToScene(n=>p.id+'-'+n,false,{doNotInstantiate:true});for(const r of actor.rootNodes)r.parent=node;
    A.ownInstance(actor,node);
    const find=c=>actor.animationGroups.find(a=>new RegExp('(^|[^a-z])'+c+'$','i').test(a.name));(find(p.clip)||find('idle'))?.start(true);
   }).catch(e=>console.warn('[sanctuary ceremony]',p.model,e.message));}
  const mat=scene.getMaterialByName(SIGNAL);if(mat&&mat.emissiveColor){x.mat=mat;x.base=mat.emissiveColor.clone();}
  x.tick=scene.onBeforeRenderObservable.add(()=>{x.t+=scene.getEngine().getDeltaTime()/1000;if(x.mat){const k=C.pulse.low+(C.pulse.high-C.pulse.low)*(.5-.5*Math.cos(x.t/C.pulse.seconds*Math.PI*2));x.mat.emissiveColor.copyFrom(x.base).scaleInPlace(k);}});
  x.toneOff=toneOn(C,scene,anchor);x.scene=scene;live=x;}
 function stop(){const x=live;if(!x)return;live=null;x.gone=true;
  try{x.scene.onBeforeRenderObservable.remove(x.tick);}catch{}try{if(x.mat&&!x.mat.isDisposed?.())x.mat.emissiveColor.copyFrom(x.base);}catch{}
  try{x.toneOff?.();}catch{}try{x.holder.dispose();}catch{}
  for(const c of x.containers.values())c.then(k=>k.dispose()).catch(()=>{});}
 setInterval(()=>{const want=wanted();if(live&&(live.scene!==root.VoidBabylon?.scene||live.holder.isDisposed()))stop();if(want&&!live)start();else if(!want&&live)stop();},500);
 root.VoidSanctuaryCeremony={preview(on){preview=on!==false;return preview;},get active(){return !!live;},get people(){return live?live.holder.getChildren().filter(n=>/^ceremony-/.test(n.name)).length:0;},watched};
})(globalThis);
