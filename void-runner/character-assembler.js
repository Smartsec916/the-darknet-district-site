/* Builds a player character in the scene from an appearance (character-appearance.js). BROWSER ONLY.
   Street models use Blender polygon selections and the receiving character's skeleton.
   Never loads anything but ids from the catalog; paths are built here from fixed folders.                                                                          */
(function(root){
 'use strict';
 const A=root.VoidCharacterAppearance,F=root.VoidCharacterFit,CAT=A&&A.CATALOG;
 const CROWD='assets/models/crowd/',PARTS='assets/models/parts/',TINT_GAIN=1.5;
 const packedLooks=new Set(Object.values(CAT.looks).filter(look=>look.packed).map(look=>look.model));
 const once=(map,key,make)=>{if(!map.has(key)){const p=make();map.set(key,p);p.catch(()=>map.delete(key));}return map.get(key);};
 const looks=new Map(),hairParts=new Map(),greys=new Map(),fits=new Map(),gearParts=new Map();let bindP=null;
 /* Cyberpunk gear (docs/development/CHARACTER_GEAR.md): optional accessories whose ids start with "gear-". Each part is its own small file, skinned 100% to one joint of the
    shared 52-joint skeleton (so it follows every animation with no extra clips), made separately for each body (m / f). All the parts a character wears are merged into
    two meshes (dark shell, lit details) so the whole set costs two draw calls. */
 // Each piece is authored on a reference body (male district-smuggler, female district-resident) and, when worn, moved from that body's joint to the outfit's own joint and scaled by
 // the outfit's head width (visor, collar) or shoulder span (the rest): the outfit files are built on bodies of different sizes (gear-fit.json, tools/assets/gear/fit_data.py).
 const GEAR_FIT={visor:['Head','headW'],collar:['Neck','headW'],pauldron_L:['LeftArm','span'],pauldron_R:['RightArm','span'],chest_line:['Spine2','span','chestFront']};
 let fitP=null;const gearFit=()=>fitP||(fitP=fetch(new URL('void-runner/assets/models/gear/gear-fit.json',document.baseURI||location.href)).then(r=>{if(!r.ok)throw Error('gear fit HTTP '+r.status);return r.json();}).catch(e=>{fitP=null;throw e;}));
 const GEAR={'gear-visor':['visor'],'gear-collar':['collar'],'gear-shoulders':['pauldron_L','pauldron_R'],'gear-chest':['chest_line']},GEAR_DIR='assets/models/gear/';
 function ensureGearPart(part,base,scene){
  const key=part+'_'+(base==='female'?'f':'m');
  return once(gearParts,key,()=>root.VoidAssets.loadContainer({src:GEAR_DIR+'gear_'+key+'.glb'},scene,null,'gear:'+key).then(c=>{
   const meshes=c.meshes.filter(m=>m.getTotalVertices()>0);if(!meshes.length)throw Error('gear part has no mesh');return {container:c,meshes,part};}));
 }

 function bindData(){return bindP||(bindP=fetch(new URL('void-runner/'+PARTS+'bind-data.json',document.baseURI||location.href)).then(r=>{if(!r.ok)throw Error('bind data HTTP '+r.status);return r.json();}).catch(e=>{bindP=null;throw e;}));}
 function ensureLook(model,scene){
  const id='crowd:'+model;if(root.VoidAssets.container(id))return Promise.resolve(id);
  /* A look loaded earlier and since released with its place (VoidAssets.release on every change of place: the District interior → the street → back in) is loaded again.
     The finished promise used to be kept, so on coming back in every retry "succeeded" with no model: Admin stayed on his creator look, and Iris and Nyx on their
     stand-in figures, until the page was reloaded (the owner, 18 Nov 2026, after Mission 002). */
  if(looks.get(model)?.settled)looks.delete(model);
  const src=CROWD+model+(packedLooks.has(model)?'.vrpak':'.glb');
  return once(looks,model,()=>{const p=root.VoidAssets.load(id,{src,background:true},scene).then(()=>{p.settled=true;if(!root.VoidAssets.container(id))throw Error('look not loaded');return id;});return p;});
 }
 function ensureHairPart(style,scene){
  return once(hairParts,style,()=>root.VoidAssets.loadContainer({src:PARTS+CAT.hair[style].part},scene,null,'hair:'+style).then(c=>{
   const mesh=c.meshes.find(m=>m.name==='hair-'+style&&m.getTotalVertices()>0);if(!mesh)throw Error('hair part has no mesh');return {container:c,mesh};}));
 }
 // A grey, detail-keeping copy of a texture (average brightness = 1/TINT_GAIN) so a colour can be multiplied onto it and still read as that colour.
 function greyOf(tex,scene){
  const made=once(greys,tex.uniqueId,async()=>{
   const size=tex.getSize(),w=size.width,h=size.height,px=new Uint8Array((await tex.readPixels()).buffer.slice(0)),out=new Uint8Array(px.length);
   const lums=[];for(let i=0;i<px.length;i+=4)if(px[i+3]>128)lums.push(.2126*px[i]+.7152*px[i+1]+.0722*px[i+2]);
   lums.sort((x,y)=>x-y);const avg=(lums.length?lums[lums.length>>1]:128)||128;   // the MEDIAN, so a few bright trims do not darken the whole garment
   for(let i=0;i<px.length;i+=4){const l=(.2126*px[i]+.7152*px[i+1]+.0722*px[i+2])/avg*255/TINT_GAIN*.85,g=Math.max(0,Math.min(255,l));out[i]=out[i+1]=out[i+2]=g;out[i+3]=px[i+3];}
   const t=root.BABYLON.RawTexture.CreateRGBATexture(out,w,h,scene,true,false,root.BABYLON.Texture.TRILINEAR_SAMPLINGMODE);
   t.hasAlpha=tex.hasAlpha;t.wrapU=tex.wrapU;t.wrapV=tex.wrapV;t.name='grey:'+tex.name;
   // The copy goes when its source does (a look is unloaded with its place and loaded again on return, with new textures), not only when the game closes: each return used to leave one more behind.
   const drop=()=>{if(greys.get(tex.uniqueId)===made)greys.delete(tex.uniqueId);t.dispose();};tex.onDisposeObservable.addOnce(drop);scene.onDisposeObservable.addOnce(drop);
   return t;
  });
  return made;
 }
 // Fit result per hairstyle and body, cached: {positions, normals} as Float32Array in the body's bind pose.
 function fitted(style,model,part,bind){
  const key=style+'|'+model;if(fits.has(key))return fits.get(key);
  const B=root.BABYLON,m=part.mesh,p=bind.parts[style],body=bind.bodies[model],f=F.headFit(p.headDims,body.headDims);
  if(f.mismatch>F.FIT_LIMIT)throw Error('hairstyle does not fit this body');
  const weights=m.getVerticesData(B.VertexBuffer.MatricesWeightsKind),idx=m.getVerticesData(B.VertexBuffer.MatricesIndicesKind);
  const r=F.refit({positions:Array.from(m.getVerticesData(B.VertexBuffer.PositionKind)),normals:Array.from(m.getVerticesData(B.VertexBuffer.NormalKind)),joints:Array.from(idx),weights:Array.from(weights)},p.ibm,body.ibm,f.scale);
  const out={positions:Float32Array.from(r.positions),normals:Float32Array.from(r.normals)};fits.set(key,out);return out;
 }
 const hexColor=hex=>root.BABYLON.Color3.FromHexString(hex).toLinearSpace().scale(TINT_GAIN);

 /* build(appearance, parent, {scene, clip}) -> Promise<character>. character: {node, appearance, set(a), play(clip), meshes(), dispose(), ready}. */
 async function build(appearance,parent,opts={}){
  const B=root.BABYLON,scene=opts.scene||parent.getScene();let a=A.normalize(appearance),clip=opts.clip||'idle',disposed=false,seq=0;
  let near=true,st=null;   // {look, model, node, made, ctrl, hairMesh, tinted:[{mesh,orig,mat}], key}
  // glTF material ids in the catalog include the model prefix, but the exported
  // mesh names often do not (female_sportsuit01 versus district_resident.female_sportsuit01).
  const meshByName=(s,name)=>{if(!name)return undefined;const prefix='crowd:'+s.model+'-',short=name.split('.').at(-1);return s.node.getChildMeshes().find(m=>m.name===prefix+name||m.name===prefix+short);};
  async function makeLook(){
   const look=CAT.looks[a.look];await ensureLook(look.model,scene);if(disposed)return null;
   const holder=new B.TransformNode('character:'+a.look,scene);holder.parent=parent;
   const made=root.VoidAssets.instance('crowd:'+look.model,holder);if(!made){holder.dispose();throw Error('model not available');}
   const topY=look.street?look.topY:(await bindData()).bodies[look.model].topY;made.scaling.setAll(A.heightScale(look.base,topY));   // ONE uniform scale: standard height, never a stretch (a street figure's own height is in the catalog)
   const s={look:a.look,lookDef:look,model:look.model,holder,node:made,made,ctrl:root.VoidCrowd.animate(made,look.model,clip),hairMesh:null,tinted:new Map(),hair:null};
   return s;
  }
  // A material copy brings its own copies of every texture (Material.clone), and disposing the material does not free them: each tint left several behind (site audit, 9 Dec 2026).
  // They are freed with the copy; the shared grey picture and anything the original material still uses are kept.
  const dropCopy=(t)=>{const keep=new Set(t.orig.getActiveTextures?.()||[]);for(const x of t.mat.getActiveTextures?.()||[])if(x!==t.grey&&!keep.has(x))x.dispose();t.mat.dispose();};
  function untint(s,mesh){const t=s.tinted.get(mesh);if(t){mesh.material=t.orig;dropCopy(t);s.tinted.delete(mesh);}}
  async function tint(s,mesh,hex){
   if(!mesh)return;
   if(!hex){untint(s,mesh);return;}
   let t=s.tinted.get(mesh);
   if(!t){const orig=mesh.material;if(!orig||!orig.albedoTexture)return;const mat=orig.clone(orig.name+'-tint'),copy=mat.albedoTexture,grey=await greyOf(orig.albedoTexture,scene);mat.albedoTexture=grey;if(copy&&copy!==orig.albedoTexture&&copy!==grey)copy.dispose();   // the copy of the colour picture is replaced by the grey one
    t={orig,mat,grey};s.tinted.set(mesh,t);mesh.material=mat;mesh.onDisposeObservable.addOnce(()=>{if(s.tinted.get(mesh)===t){s.tinted.delete(mesh);dropCopy(t);}});}   // a character removed with its place, without dispose(), frees its tint too
   t.mat.albedoColor=hexColor(hex);
  }
  // The gear a character wears is rebuilt only when the chosen set changes.
  async function applyGear(s,my){
   const want=a.accessories.filter(x=>GEAR[x]).sort().join(',');if(s.gearKey===want)return;
   const [loaded,fit]=want?await Promise.all([Promise.all(want.split(',').flatMap(k=>GEAR[k]).map(n=>ensureGearPart(n,s.lookDef.base,scene))),gearFit()]):[[],null];
   if(my!==seq||disposed||st!==s)return;
   for(const m of s.gearMeshes||[])m.dispose();s.gearMeshes=[];s.gearKey=want;if(!loaded.length)return;
   const bodyMesh=meshByName(s,s.lookDef.body)||s.node.getChildMeshes().find(m=>m.skeleton),groups=new Map();
   const ref=fit?.bodies[fit.reference[s.lookDef.base]],tgt=fit?.bodies[s.model];
   for(const part of loaded)for(const m of part.meshes){const key=m.material?.name||'',c=m.clone('gear:'+m.name,null);
    if(ref&&tgt&&ref!==tgt){   // move and scale the piece from the reference body to this outfit's body (a piece never changes shape, only size)
     const [jn,sk,depth]=GEAR_FIT[part.part],sc=tgt[sk]/ref[sk],Jr=ref.joints[jn],Jt=tgt.joints[jn];c.makeGeometryUnique();
     const pos=Float32Array.from(c.getVerticesData(B.VertexBuffer.PositionKind));for(let i=0;i<pos.length;i+=3){pos[i]=Jt[0]+sc*(pos[i]-Jr[0]);pos[i+1]=Jt[1]+sc*(pos[i+1]-Jr[1]);pos[i+2]=depth?tgt[depth]+(pos[i+2]-ref[depth]):Jt[2]+sc*(pos[i+2]-Jr[2]);}   // a piece with a depth anchor (the chest line) keeps its small fixed offset from the outfit's own torso surface
     c.setVerticesData(B.VertexBuffer.PositionKind,pos,false);}
    (groups.get(key)||groups.set(key,[]).get(key)).push(c);}
   for(const list of groups.values()){
    const g=list.length>1?B.Mesh.MergeMeshes(list,true,true):list[0];if(!g)continue;
    g.skeleton=bodyMesh.skeleton;g.parent=bodyMesh.parent;g.isPickable=false;   // normal culling, like the body it sits on: gear is not drawn when its character is off screen
    g.receiveShadows=false;g.setEnabled(true);g.refreshBoundingInfo?.();s.gearMeshes.push(g);
   }
  }
  // Each run stores a count minus one and two bits of Blender membership.
  // Donor geometry and UVs stay in the normal asset container.
  const selections=new Map();
  function selection(mesh,model){
   const [vertices,n,encoded]=root.VoidWardrobeCuts[model];
   if(vertices!==mesh.getTotalVertices()||n*3!==mesh.getTotalIndices())throw Error('Rebuild wardrobe cuts for '+model);
   if(!selections.has(model)){
    const groups=new Uint8Array(n);
    let i=0;
    for(const b of atob(encoded)){
     const v=b.charCodeAt(0),end=i+1+(v>>2);
     groups.fill(v&3,i,end);i=end;
    }
    if(i!==n)throw Error('Invalid wardrobe cut for '+model);
    selections.set(model,groups);
   }
   return selections.get(model);
  }
  const hairLift=model=>/malik|rafael|bouncer/.test(model) ? .033 :
   /dev-arin|solene|samurai|respirator|kenji|casual-m|office-m/.test(model) ? .016 :
   /office-f|cyber-exec|courier|merc|casual-f|cyber-pvc/.test(model) ? .018 : 0;
  const sourceLook=id=>CAT.looks[CAT.accessories[id]?.source];
  function borrow(body,s,id,color){
   const look=sourceLook(id),hair=CAT.accessories[id].slot==='locks';
   const src=root.VoidAssets.container('crowd:'+look.model).meshes.find(m=>m.skeleton&&m.getTotalVertices());
   const groups=selection(src,look.model),indices=src.getIndices();
   const data=new B.VertexData(),pos=[],uv=[],idx=[],bones=[],weights=[];
   const p=src.getVerticesData('position'),tex=src.getVerticesData('uv');
   const joint=src.getVerticesData('matricesIndices'),weight=src.getVerticesData('matricesWeights');
   const bind=b=>b.getAbsoluteInverseBindMatrix().clone().invert().getTranslation();
   const name=b=>b.name.split(':').pop();
   const donor=new Map(src.skeleton.bones.map(b=>[name(b),bind(b)]));
   const target=new Map(body.skeleton.bones.map(b=>[name(b),b]));
   const ratio=s.lookDef.topY/look.topY,head=target.get('Head');
   const refs=src.skeleton.bones.map(b=>{
    const k=name(b),from=donor.get(k),to=bind(target.get(k));
    const next=k.replace(/ForeArm$|UpLeg$|Arm$|Leg$|Foot$/,v=>({ForeArm:'Hand',UpLeg:'Leg',Arm:'ForeArm',Leg:'Foot',Foot:'ToeBase'})[v]);
    const entry={from,to,index:target.get(k).getIndex()};
    if(k!==next){
     const a=donor.get(next).subtract(from),z=bind(target.get(next)).subtract(to);
     entry.stretch=z.length()/a.length()-ratio;
     entry.axis=a.normalize();
     entry.rotation=B.Quaternion.FromUnitVectorsToRef(entry.axis,z.normalize(),new B.Quaternion());
    }
    return entry;
   });
   const center=donor.get('Head'),central=[];
   for(let i=0;i<p.length;i+=3){
    const t=(p[i+1]-center.y)/(look.topY-center.y);
    if(t>.3&&t<.62&&Math.abs(p[i]-center.x)<.041)central.push(p[i+2]);
   }
   central.sort((a,b)=>a-b);
   const cz=central[Math.floor(.986*central.length)]-.116*look.topY/1.8;
   const adjust=hairLift(s.model)-hairLift(look.model);
   const remap=new Int32Array(src.getTotalVertices()).fill(-1);
   const tmp=new B.Vector3(),delta=new B.Vector3(),v=new B.Vector3();
   function vertex(i){
    if(remap[i]>=0)return remap[i];
    const index=remap[i]=pos.length/3;
    B.Vector3.FromArrayToRef(p,i*3,tmp);
    if(hair){
     v.set(s.fit.H.x+(tmp.x-center.x)*ratio*1.035,s.lookDef.topY+(tmp.y-look.topY)*ratio+.003+adjust*Math.max(0,Math.min(1,(tmp.z-cz)*10)),s.fit.cz+(tmp.z-cz)*ratio*1.045);
     bones.push(head.getIndex(),0,0,0);weights.push(1,0,0,0);
    }else{
     v.setAll(0);
     for(let j=i*4;j<i*4+4;j++){
      const w=weight[j],r=refs[joint[j]];
      bones.push(w?r.index:0);weights.push(w);
      if(!w)continue;
      tmp.subtractToRef(r.from,delta);
      const along=r.axis?B.Vector3.Dot(delta,r.axis)*r.stretch:0;
      delta.scaleInPlace(ratio);
      if(r.axis){
       r.axis.scaleAndAddToRef(along,delta);
       delta.rotateByQuaternionToRef(r.rotation,delta);
      }
      delta.addInPlace(r.to).scaleAndAddToRef(w,v);
     }
    }
    pos.push(v.x,v.y,v.z);uv.push(tex[i*2],tex[i*2+1]);return index;
   }
   for(let i=0;i<groups.length;i++)if(groups[i]===(hair?2:1)){
    for(let k=i*3;k<i*3+3;k++)idx.push(vertex(indices[k]));
   }
   data.positions=pos;data.indices=idx;data.uvs=uv;data.matricesIndices=bones;data.matricesWeights=weights;
   data.normals=[];B.VertexData.ComputeNormals(pos,idx,data.normals);
   const m=new B.Mesh('wardrobe:'+id,scene);
   data.applyToMesh(m);m.skeleton=body.skeleton;m.parent=body.parent;m.isPickable=false;m.alwaysSelectAsActiveMesh=true;
   const V=root.VoidNPCVariants,swatch=CAT.clothingColors.find(c=>c.id===color);
   const tint=!hair&&V&&(swatch?V.colour(swatch):V.find(s.model,color));
   m.material=tint&&color!=='orig'&&!tint.albedo?V.variantMaterial(src.material,tint):src.material;
   m.metadata={style:color,borrowed:true};
   return m;
  }
  function dropLayer(m){
   if(m.metadata?.borrowed){
    m.metadata.seal?.dispose(false,true);
    m.dispose(false,false);
   }else m.dispose(false,true);
  }
  // Only touch the player's copy. Keep the shared asset and its original triangle
  // order intact so restoring either slot never changes an NPC or another player.
  function tailor(body,s){
   const joints=new Map(body.skeleton.bones.map(b=>[b.name.split(':').pop(),b]));
   const point=k=>joints.get(k).getAbsoluteInverseBindMatrix().clone().invert().getTranslation();
   const bone=k=>joints.get(k).getIndex(),mix=B.Vector3.Lerp;
   const h=s.lookDef.topY,H=point('Head'),N=point('Neck'),P=point('Hips'),scale=h/1.8;
   const p=body.getVerticesData('position'),original=body.getIndices().slice();
   const width=(point('LeftArm').x-point('RightArm').x)*.5;
   const radius=Math.max(.091,Math.min(.108,width*.53));
   const headHeight=h-H.y,central=[];
   for(let i=0;i<p.length;i+=3){
    const y=(p[i+1]-H.y)/headHeight;
    if(y>.3&&y<.62&&Math.abs(p[i]-H.x)<.041)central.push(p[i+2]);
   }
   central.sort((a,b)=>a-b);
   const front=central[Math.floor(.986*central.length)]??H.z+.125;
   const cz=front-.116*scale;
   const hairline=hairLift(s.model);
   const shape=selection(body,s.model);
   body.makeGeometryUnique();
   // Some exports have centimetre-scale bind bounds outside the portrait camera.
   body.alwaysSelectAsActiveMesh=true;
   function cut(wear,hair){
    const active=[];
    for(let i=0;i<original.length;i+=3){
     const slot=shape[i/3];
     if((slot&1)&&wear||(slot&2)&&hair)continue;
     active.push(original[i],original[i+1],original[i+2]);
    }
    body.setIndices(active);
   }
   // Fit Blender's panel coordinates along the actual bind joints. Blend over
   // elbows, knees and ankles, rather than attaching a rigid part at each joint.
   const axes={};
   for(const side of ['Left','Right']){
    for(const limb of ['arm','leg']){
     const keys=(limb==='arm'?['Arm','ForeArm','Hand']:['UpLeg','Leg','Foot']).map(key=>side+key);
     const [a,b,c]=keys.map(point),u=b.subtract(a).normalize(),v=c.subtract(b).normalize();
     axes[side+limb]={a,b,c,u,v,ids:keys.map(bone)};
    }
   }
   const spine=['Hips','Spine','Spine1','Spine2','Neck','Head'].map(bone);
   function fit(part,x,t,z,side){
    if(part==='hair')return [new B.Vector3(H.x+x*.112*scale,h+(t*.106-.007+hairline*Math.max(0,z))*scale,cz+z*.127*scale),spine[5],0,0];
    if(part==='seal'){
     const v=mix(N,H,Math.min(1,t));
     v.x+=x*scale;v.z+=(cz-H.z)*Math.min(1,t)+z*scale;
     v.y=N.y+(H.y-N.y)*t;
     return [v,spine[4],spine[5],Math.min(1,Math.max(0,t-.3))];
    }
    if(part==='neck'){
     const v=mix(N,H,t);v.x+=x*scale;v.z+=z*scale+(cz-H.z)*Math.min(1,t);
     v.y-=z*Math.max(0,t-1)*.88;
     return [v,spine[4],spine[5],Math.min(1,Math.max(0,t-.15))];
    }
    if(part==='core'){
     const v=mix(P,N,t),f=Math.min(3,Math.max(0,t*3.65)),j=Math.min(2,Math.floor(f));
     v.x+=x*width*(s.lookDef.base==='female' ? .92 : .96);
     v.z+=z*radius*(1.14+.12*Math.sin(t*Math.PI));
     return [v,spine[j],spine[j+1],f-j];
    }
    if(part==='boot'){
     const {c,ids}=axes[side+'leg'],v=c.clone();
     v.y=c.y*t;v.x+=x*scale;v.z+=z*scale;
     return [v,ids[2],0,0];
    }
    const {a,b,c,u,v,ids}=axes[side+part],frac=Math.max(0,Math.min(1,(t-.76)/.48));
    const center=t<1?mix(a,b,t):mix(b,c,t-1);
    const tangent=mix(u,v,frac).normalize(),right=B.Vector3.Cross(B.Axis.Z,tangent).normalize();
    const forward=B.Vector3.Cross(tangent,right);
    center.addInPlace(right.scale(x*scale)).addInPlace(forward.scale(z*scale));
    if(t>1.76)return [center,ids[1],ids[2],Math.min(1,(t-1.76)/.24)];
    return [center,ids[0],ids[1],frac];
   }
   return {fit,cut,H,cz};
  }
  async function wardrobe(s,my){
   const chosen=a.accessories.filter(id=>CAT.accessories[id]?.slot&&sourceLook(id)?.model!==s.model);
   const sources=chosen.map(sourceLook).filter(Boolean);
   if(sources.length){
    await Promise.all(sources.map(l=>ensureLook(l.model,scene)));
    if(disposed||my!==seq)return;
   }
   s.layers??=new Map();
   const wear=chosen.find(id=>CAT.accessories[id].slot==='wear'),locks=chosen.find(id=>CAT.accessories[id].slot==='locks');
   for(const [id,m] of s.layers)if(!chosen.includes(id)){dropLayer(m);s.layers.delete(id);}
   if(!chosen.length&&!s.fit)return;
   const body=s.made.getChildMeshes().find(m=>m.skeleton&&m.getTotalVertices()>0&&!m.name.startsWith('wardrobe:'));
   s.fit??=tailor(body,s);
   const key=(wear?1:0)+(locks?2:0);
   if(key!==s.cut){s.fit.cut(wear,locks);s.cut=key;}
   for(const id of chosen){
    const hair=id===locks;
    const color=hair?(sourceLook(id)&&sourceLook(wear)?'scalp':''):a.clothingColor||s.lookDef.variant;
    if(s.layers.has(id)){
     const current=s.layers.get(id);
     if(current.metadata?.style===color)continue;
     dropLayer(current);s.layers.delete(id);
    }
    const borrowed=sourceLook(id)&&borrow(body,s,id,color);
    if(borrowed)s.layers.set(id,borrowed);
    const data=new B.VertexData(),pos=[],idx=[],weights=[],joints=[],colors=[];
    const palette={cloth:'#363b48',denim:'#20232e',plate:'#515968',metal:'#c0996a',edge:'#5cebd9',trim:'#111721',hair:'#231920',shine:'#422c36'};
    const shade=CAT.clothingColors.find(c=>c.id===color)?.hex||({classic:'#777c82',wine:'#683345',warm:'#80523b',olive:'#4e5a3c',slate:'#505967',dusk:'#503d58'})[color];
    if(shade){palette.cloth=shade;palette.plate=shade;}
    if(borrowed&&hair)palette.hair=/kenji|freya|cyber-exec/.test(id)?'#827c76':'#231f20';
    const panels=borrowed?root.VoidWardrobeLining:root.VoidWardrobeLayers[id];
    for(const [group,[points,faces]] of Object.entries(panels)){
     if(borrowed&&(!hair&&group.startsWith('hair:')||hair&&sourceLook(wear)&&group.startsWith('seal:')))continue;
     const [part,tone]=group.includes(':')?group.split(':'):[hair?'hair':'core',group];
     const c=B.Color3.FromHexString(palette[tone]).toLinearSpace();
     for(const side of ['arm','leg','boot'].includes(part)?['Left','Right']:['']){
      const offset=pos.length/3;
      for(const f of faces)idx.push(f+offset);
      for(let i=0;i<points.length;i+=3){
       const [v,j,k,w]=s.fit.fit(part,points[i]/1000,points[i+1]/1000,points[i+2]/1000,side);
       pos.push(v.x,v.y,v.z);joints.push(j,k,0,0);weights.push(1-w,w,0,0);
       colors.push(c.r,c.g,c.b,1);
      }
     }
    }
    const m=new B.Mesh('wardrobe:'+id,scene),mat=new B.PBRMaterial('wardrobe:'+id,scene);
    mat.metallic=borrowed ? 0 : hair ? .04 : .38;mat.roughness=borrowed ? .91 : hair ? .48 : .57;mat.backFaceCulling=false;mat.twoSidedLighting=true;
    data.positions=pos;data.indices=idx;data.colors=colors;data.normals=[];
    B.VertexData.ComputeNormals(pos,idx,data.normals);
    data.matricesIndices=joints;data.matricesWeights=weights;data.applyToMesh(m);
    m.material=mat;m.skeleton=body.skeleton;m.parent=body.parent;m.isPickable=false;m.alwaysSelectAsActiveMesh=true;
    if(borrowed){m.name+=':seal';borrowed.metadata.seal=m;}
    else{m.metadata={style:color};s.layers.set(id,m);}
   }
  }
  async function apply(){
   const my=++seq;
   // Street colourways share a mesh and rig. Keep the instance and its current animation.
   const next=CAT.looks[a.look];
   if(st?.lookDef.street&&next.street&&st.model===next.model){
    st.look=a.look;st.lookDef=next;
   }else if(!st||st.look!==a.look){
    const old=st;st=null;if(old){destroy(old);}
    const s=await makeLook();if(!s)return;if(my!==seq||disposed){destroy(s);return;}st=s;
   }
   const s=st,look=s.lookDef,CATH=CAT.hair;
   // A street figure (NPC upgrade, 18 Nov 2026) is one mesh: its outfit's colour version, or the chosen clothing colour on its clothes (never the skin), in the shader (npc-variants.js).
   if(look.street){
    const V=root.VoidNPCVariants,cc=a.clothingColor&&CAT.clothingColors.find(c=>c.id===a.clothingColor);
    V?.apply?.(s.made,look.model,cc?V.colour(cc):(look.variant||'orig'),{clothesOnly:true});
    await wardrobe(s,my);return;
   }
   faceDetail(s);
   // accessories (meshes that belong to the look): shown only when chosen
   // the gear visor replaces the outfit's own eyewear, and the gear collar its own collar (they would sit in the same place)
   const covered={eyewear:a.accessories.includes('gear-visor'),collar:a.accessories.includes('gear-collar')};
   for(const [kind,names] of Object.entries(look.accessories))for(const n of names){const m=meshByName(s,n);if(m)m.setEnabled(a.accessories.includes(kind)&&!covered[kind]);}
   await applyGear(s,my);if(my!==seq||disposed)return;
   // hair
   const native=meshByName(s,look.nativeHair);
   if(a.hair==='native'){if(s.hairMesh){untint(s,s.hairMesh);s.hairMesh.dispose();s.hairMesh=null;s.hair=null;}native?.setEnabled(true);}
   else if(a.hair==='none'){if(s.hairMesh){untint(s,s.hairMesh);s.hairMesh.dispose();s.hairMesh=null;s.hair=null;}native?.setEnabled(false);}
   else if(s.hair!==a.hair){
    const [part,bind]=await Promise.all([ensureHairPart(a.hair,scene),bindData()]);if(my!==seq||disposed)return;
    const fit=fitted(a.hair,s.model,part,bind);
    if(s.hairMesh){untint(s,s.hairMesh);s.hairMesh.dispose();}
    const bodyMesh=meshByName(s,s.lookDef.body)||s.node.getChildMeshes().find(m=>m.skeleton),m=part.mesh.clone('hair:'+a.hair,null);
    m.makeGeometryUnique();m.setVerticesData(B.VertexBuffer.PositionKind,fit.positions,true);m.setVerticesData(B.VertexBuffer.NormalKind,fit.normals,true);
    m.skeleton=bodyMesh.skeleton;m.parent=native?native.parent:bodyMesh.parent;m.alwaysSelectAsActiveMesh=true;m.setEnabled(true);m.refreshBoundingInfo?.();
    native?.setEnabled(false);s.hairMesh=m;s.hair=a.hair;
   }
   await tint(s,a.hair==='native'?native:a.hair==='none'?null:s.hairMesh,a.hairColor?CAT.hairColors.find(c=>c.id===a.hairColor).hex:null);
   if(my!==seq||disposed)return;
   await tint(s,meshByName(s,look.outfit),a.clothingColor?CAT.clothingColors.find(c=>c.id===a.clothingColor).hex:null);
  }
  // Eyebrows and eyelashes (2 of about 9 draw calls, a few hundred triangles) cannot be seen from across a room: hidden beyond a distance, shown again when close.
  const faceDetail=s=>{for(const m of s.holder.getChildMeshes())if(/\.(eyebrow001|eyelashes01)$/.test(m.name))m.setEnabled(near);};
  function destroy(s){for(const m of s.layers?.values()||[])dropLayer(m);for(const m of [...s.tinted.keys()])untint(s,m);s.hairMesh?.dispose();for(const m of s.gearMeshes||[])m.dispose();s.ctrl?.dispose?.();s.holder.dispose();}
  const api={
   get appearance(){return a;},get node(){return st?.holder||null;},get ready(){return !!st;},
   async set(next){if(!A.validate(next))return false;a=A.normalize(next);await apply();return true;},
   setDetail(isNear){if(isNear!==near){near=isNear;if(st)faceDetail(st);}},
   get detailNear(){return near;},
   play(c){clip=c;st?.ctrl?.play?.(c);},
   meshes(){return st?st.holder.getChildMeshes():[];},
   dispose(){disposed=true;seq++;if(st){destroy(st);st=null;}}
  };
  await apply();return api;
 }
 root.VoidCharacterAssembler={build,ensureLook,ensureHairPart,ensureGearPart,GEAR,bindData,clearCaches(){hairParts.clear();looks.clear();fits.clear();gearParts.clear();}};
})(globalThis);
