// The two Meshy characters have the same Mixamo joint semantics and different bind transforms.
// Drive their own local walking keys at the same phase. Never copy joint positions between rigs.
(function(root){
 const palette={cyan:[.12,.8,1],violet:[.68,.4,1],blue:[.24,.46,1]};
 function spillLight(k){
  const {B,scene}=k;
  const light=k.own(new B.PointLight('luma-spill',B.Vector3.Zero(),scene));
  light.intensity=0;light.range=1.75;light.radius=.34;
  return {update(position,level,color){
   const tint=B.Color3.FromArray(palette[color]);
   light.diffuse=tint;light.intensity=1.4*level;light.position.copyFrom(position);light.position.y+=.79;
  }};
 }
 function projection(B,m){
  const fx={t:0,level:0,color:'cyan',glitch:0};
  m.transparencyMode=B.PBRMaterial.PBRMATERIAL_ALPHABLEND;
  m.alpha=.78;m.needDepthPrePass=true;m.backFaceCulling=true;
  // World-height bands and a view-dependent edge, with identical timing in both eyes.
  class Prism extends B.MaterialPluginBase{
   constructor(){super(m,'LumaPrism',180,{});this._enable(true);}
   getClassName(){return 'LumaPrism';}
   getUniforms(){return {ubo:[{name:'projectionTint',size:3,type:'vec3'},{name:'projectionTime',size:3,type:'vec3'}],
    fragment:'uniform vec3 projectionTint;\nuniform vec3 projectionTime;'};}
   bindForSubMesh(buffer){
    buffer.updateFloat3('projectionTint',...palette[fx.color]);
    buffer.updateFloat3('projectionTime',fx.t,fx.level,fx.glitch);
   }
   getCustomCode(stage){if(stage!=='fragment')return null;
    return {CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR:`
     float ht=vPositionW.y;
     float phase=projectionTime.x;
     float edge=pow(max(0.,1.0-abs(dot(normalize(normalW),normalize(viewDirectionW)))),2.6);
     float scan=.5+.5*sin(ht*426.0-phase*4.8);
     float sweep=pow(max(0.,cos(ht*4.7-phase*1.7)),16.);
     float pulse=projectionTime.z*step(.38,sin(ht*37.+phase*17.));
     float reveal=smoothstep(-.12,.02,projectionTime.y*1.95-ht);
     finalColor.rgb=mix(finalColor.rgb,projectionTint,.12+.068*scan+.09*sweep+.22*pulse)+projectionTint*(.28*edge+.045*scan);
     finalColor.a*=reveal*(.94+.06*scan-.28*pulse);
     if(reveal<.01)discard;`};
   }
  }
  new Prism();return fx;
 }
 function face(B,mesh,guest){
  // Local soft masks only. The two original GLBs have no eye, jaw or expression tracks.
  const pos=mesh.getVerticesData('position'),manager=mesh.morphTargetManager=new B.MorphTargetManager(mesh.getScene());
  manager.optimizeInfluencers=false;
  const mouthY=guest?1.517:1.486,eyesY=guest?1.562:1.532;
  const target=(name,apply)=>{
   const p=pos.slice();
   for(let i=0;i<p.length;i+=3){
    const x=p[i]-.004,y=p[i+1],z=p[i+2];
    if(z<(guest?.069:.054)||Math.abs(x)>.075||y<1.44||y>1.61)continue;
    const mask=(dx,dy,w,h)=>Math.exp(-((dx/w)**2+(dy/h)**2));
    const lip=mask(x,y-mouthY,.023,.014),eye=mask(Math.abs(x)-.029,y-eyesY,.016,.009);
    apply(p,i,x,y,lip,eye);
   }
   const t=new B.MorphTarget(name,0,mesh.getScene());t.setPositions(p);manager.addTarget(t);return t;
  };
  return {jaw:target('speech',(p,i,x,y,l)=>{p[i+1]-=l*(y<mouthY?.007:.001);p[i+2]+=l*.001;}),
   smile:target('smirk',(p,i,x,y,l)=>p[i+1]+=l*Math.abs(x)*.43*(x<0?.7:1)),
   lids:target('blink',(p,i,x,y,l,e)=>p[i+1]-=e*(y-eyesY)*1.5),
   eyes:target('glance',(p,i,x,y,l,e)=>p[i]+=e*.002)};
 }
 async function actor(k,ctx,guest){
  const {B,scene}=k,id=guest?'future-nyx':'future-luma',speaker=guest?'future-cleo':'future-luma';
  const pack=await VoidAssets.loadContainer({src:'assets/models/crowd/'+id+'.vrpak'},scene,ctx.task,'vr:'+id);
  if(scene.isDisposed||k.parent.isDisposed()){pack.dispose();throw Error('Suite closed');}
  const node=new B.TransformNode(speaker,scene);node.parent=k.parent;node.setEnabled(false);
  try{
   pack.addAllToScene();for(const r of pack.rootNodes)r.parent=node;
   const mesh=pack.meshes.find(m=>m.getTotalVertices()>0),material=mesh.material;
   mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;
   for(const g of pack.animationGroups)g.stop();
   const walk=pack.animationGroups.find(g=>/walking/i.test(g.name)),bare=n=>n.name.split(':').pop();
   const joints=Object.fromEntries(pack.transformNodes.map(n=>[bare(n),n]));
   const tracks=walk.targetedAnimations.filter(a=>a.animation.targetProperty==='rotationQuaternion'||
    (a.animation.targetProperty==='position'&&bare(a.target)==='Hips')).map(({animation:a,target:n})=>{
     const prop=a.targetProperty,rest=n[prop].clone(),name=bare(n),upper=/Arm|Hand|Shoulder/.test(name);
     const idle=upper?B.Quaternion.Slerp(a.evaluate(walk.from),a.evaluate((walk.from+walk.to)/2),.5):rest;
     // Reduce the stock clip's reach without changing the bind pose.
     const trim=upper ? .55 : /Spine|Neck|Head/.test(name) ? .43 : name==='Hips' ? .12 : .24;
     return {a,n,prop,rest,idle,trim};
    });
   const fx=guest?null:projection(B,material);
   if(guest){
    material.transparencyMode=B.PBRMaterial.PBRMATERIAL_OPAQUE;material.alpha=1;
    const copper=new B.PBRMaterial('cleo-rose-gold',scene);
    copper.albedoColor=B.Color3.FromHexString('#e99a68');copper.metallic=.72;copper.roughness=.28;
    for(const offset of [.019,.035]){
     const cuff=B.MeshBuilder.CreateTorus('cleo-cuff',{diameter:.064,thickness:.007,tessellation:24},scene);
     cuff.parent=joints.LeftHand;cuff.position.y=-offset;cuff.material=copper;cuff.isPickable=false;
    }
    node.onDisposeObservable.addOnce(()=>copper.dispose());
   }
   const f=face(B,mesh,guest),phase=guest?2.4:.32;
   node.metadata={setMouth:v=>f.jaw.influence=v,companion:speaker};
   root.VoidLipSync?.bind(node,speaker);
   let blink=1+Math.random()*3,eye=0,gaze=0,head=0,nod=0,talk=0,smile=0;
   const rot=(name,yaw,pitch,roll)=>joints[name].rotationQuaternion.multiplyInPlace(B.Quaternion.RotationYawPitchRoll(yaw,pitch,roll));
   function pose(dt,t,step,moving,dance,focus,speaking,listening,happy,sync){
    // Cleo leads during overlay. Keep the same footfall phase on both skeletons.
    const cycle=step%1,frame=walk.from+(walk.to-walk.from)*cycle;
    const style=guest?1:sync,walkWeight=style*moving*(1-dance);
    const transfer=Math.cos(cycle*Math.PI*2),reach=Math.sin(cycle*Math.PI*2);
    for(const {n,a,rest,idle,prop,trim} of tracks){
     const sample=a.evaluate(frame);
     if(prop==='position'){
      n.position.copyFrom(rest);n.position.y+=(sample.y-rest.y)*moving*(1-.44*style);
      n.position.x+=(sample.x-rest.x)*moving*.5;
      // Measured sole height through the support phase of the shortened stride.
      n.position.y-=walkWeight*(.015+.005*reach**8);
      n.position.x-=walkWeight*(.012+.016*transfer);
     }else{
      // Shorter steps in boots, quiet shoulders and a smaller arm arc.
      B.Quaternion.SlerpToRef(idle,sample,moving*(1-style*trim),n.rotationQuaternion);
     }
    }
    if(walkWeight>0){
     // Roll toward the supporting leg without pulling the planted ankle sideways.
     const roll=.042*transfer*walkWeight;
     rot('Hips',-.028*reach*walkWeight,0,roll);
     rot('Spine',.036*reach*walkWeight,0,-roll*.88);
     for(const side of ['Left','Right']){
      const thigh=joints[side+'UpLeg'].rotationQuaternion;
      // Narrow the landing but let the moving boot clear the planted one.
      const sign=side==='Left'?1:-1;
      const clearance=.045*Math.max(0,transfer*sign)**4;
      const correction=B.Quaternion.RotationAxis(B.Axis.Z,-roll+walkWeight*(.018*transfer+sign*(clearance-.011)));
      correction.multiplyToRef(thigh,thigh);
     }
    }
    const personal=t+phase,beat=t*3.75,breath=Math.sin(personal*2.2),sway=Math.sin(beat),blend=Math.min(1,dt*6);
    const shared=guest?t:t+(1-sync)*phase;
    const shift=Math.sin(shared*1.4)*.015*(1-moving);
    joints.Hips.position.x+=shift+dance*.075*sway;
    joints.Hips.position.y-=dance*.055*Math.abs(Math.sin(beat));
    rot('Hips',.21*dance*sway,0,shift);
    for(const s of ['Left','Right']){
     const sign=s==='Left'?1:-1;
     rot(s+'UpLeg',0,dance*(-.23+.1*sway*sign),sign*dance*.09);
     rot(s+'Leg',0,dance*.4,0);
    }
    talk+=(speaking-talk)*blend;smile+=(+happy-smile)*blend;
    rot('Spine',.03*Math.sin(shared)+dance*.19*Math.sin(beat+.6),.013*breath,.027*Math.sin(shared*.95)+dance*.13*sway);
    rot('Spine2',.035*talk*Math.sin(t*3),-.011*breath,0);
    for(const side of ['Left','Right']){
     const sign=side==='Left'?1:-1;
     const lift=.5+.5*Math.sin(shared*3.4+sign*1.4);
     rot(side+'Arm',0,.04*breath+.18*talk*lift+.28*dance,sign*(.08-.038*walkWeight+.32*dance+.11*talk));
     rot(side+'ForeArm',0,.07+.08*walkWeight+talk*(.23+.69*lift)+dance*(.6+.47*Math.sin(beat+sign)),sign*.08*talk);
     rot(side+'Hand',0,.18*talk*Math.sin(shared*4)+.06*walkWeight*Math.sin(cycle*2*Math.PI-.6)*sign,.15*dance*sway-.075*sign*walkWeight);
    }
    const desired=root.VoidVRCompanions.wrap(Math.atan2(focus.x-node.position.x,focus.z-node.position.z)-node.rotation.y);
    head+=(Math.min(.64,Math.max(-.64,-desired))-head)*blend;
    nod+=((listening?.084*Math.sin(personal*4):.035*Math.sin(personal*2.2))-nod)*blend;
    rot('Neck',head*.33,nod*.35,0);rot('Head',head*.67,nod+.023*talk*Math.sin(personal*6),.052*Math.sin(personal*1.4));
    blink-=dt;if(blink<-.09)blink=2.1+Math.random()*3.6;
    f.lids.influence=Math.max(0,1-Math.abs(blink)/.09);
    eye-=dt;if(eye<=0){eye=.38+Math.random()*1.6;gaze=Math.random()*1.3-.65;}
    f.eyes.influence+=(gaze-f.eyes.influence)*Math.min(1,dt*16);f.smile.influence=smile;
   }
   return {node,mesh,speaker,fx,pose,dispose(){node.dispose();pack.dispose();}};
  }catch(e){node.dispose();pack.dispose();throw e;}
 }
 root.VoidFutureRig={actor,spillLight,palette};
})(globalThis);
