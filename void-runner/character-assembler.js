/* Builds a player character in the scene from an appearance (character-appearance.js). BROWSER ONLY.
   What is really swapped at runtime, and what is not (see docs/development/CHARACTER_CREATOR.md):
     - REAL: hairstyle (any of nine, re-fitted onto the body's head), hair colour, outfit colour, accessories on/off, standard height.
     - NOT SWAPPABLE: outfit and shoes. They are part of each complete character file (the body under them is cut away), so a "look" is a whole file.
   Every character uses the same 52-joint skeleton and clips, so the existing animation code (VoidCrowd.animate) drives them unchanged.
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
  function wardrobe(s){
   const chosen=a.accessories.filter(id=>CAT.accessories[id]?.slot);
   s.layers??=new Map();
   for(const [id,m] of s.layers)if(!chosen.includes(id)){m.dispose(false,true);s.layers.delete(id);}
   if(!chosen.length)return;
   const body=s.made.getChildMeshes().find(m=>m.skeleton&&m.getTotalVertices()>0);
   const bones=body.skeleton.bones;
   const joint=name=>bones.find(b=>b.name.split(':').pop()===name)?.getIndex();
   const head=joint('Head'),spine=['Hips','Spine','Spine1','Spine2'].map(joint);
   if(!s.fit){
    // Sample the original bind mesh, never the animated bounding box or another layer.
    const p=body.getVerticesData('position'),h=s.lookDef.topY;
    const rows=Array.from({length:11},()=>[]),crown=[];
    for(let i=0;i<p.length;i+=3){
     const x=p[i],y=p[i+1]/h,z=p[i+2];
     if(y>.955&&Math.abs(x)<.09*h)crown.push(z);
     const k=Math.round((y-.555)/.028);
     if(k>=0&&k<=10&&Math.abs(x)<.107*h)rows[k].push([Math.abs(x),z]);
    }
    const median=arr=>arr.sort((a,b)=>a-b)[arr.length>>1]||0;
    const sections=rows.map(row=>{
     const width=Math.max(h*.084,...row.map(v=>v[0]))+.012;
     const front=Math.max(h*.052,...row.map(v=>v[1]))+.018;
     const back=Math.min(-h*.05,...row.map(v=>v[1]))-.018;
     return [width,(front-back)/2,(front+back)/2];
    });
    s.fit={sections,h,z:median(crown)};
   }
   const {sections,h,z:cz}=s.fit;
   for(const id of chosen){
    if(s.layers.has(id))continue;
    const hair=CAT.accessories[id].slot==='locks';
    const data=new B.VertexData(),pos=[],idx=[],weights=[],joints=[],colors=[];
    const palette={cloth:'#242730',plate:'#454958',metal:'#be9564',edge:'#5cebd9',trim:'#10141c',hair:'#211820',shine:'#412b31'};
    for(const [tone,[points,faces]] of Object.entries(root.VoidWardrobeLayers[id])){
     const c=B.Color3.FromHexString(palette[tone]).toLinearSpace(),offset=pos.length/3;
     for(const f of faces)idx.push(f+offset);
     for(let i=0;i<points.length;i+=3){
      const x=points[i]/1000,y=points[i+1]/1000,z=points[i+2]/1000;
      if(hair){
       pos.push(x*h*.063,h*(.993+y*.063),cz+z*h*.063);
       joints.push(head,0,0,0);weights.push(1,0,0,0);
      }else{
       const t=Math.min(10,y*10),k=Math.min(9,Math.floor(t));
       const [w,d,mid]=sections[k].map((v,j)=>v+(sections[k+1][j]-v)*(t-k));
       pos.push(x*w,h*(.555+y*.28),mid+z*d);
       const u=Math.min(3,y*3.55),j=Math.min(2,Math.floor(u));
       joints.push(spine[j],spine[j+1],0,0);weights.push(1-(u-j),u-j,0,0);
      }
      colors.push(c.r,c.g,c.b,1);
     }
    }
    const m=new B.Mesh('wardrobe:'+id,scene),mat=new B.PBRMaterial('wardrobe:'+id,scene);
    mat.metallic=hair ? .04 : .38;mat.roughness=hair ? .48 : .57;mat.backFaceCulling=false;mat.twoSidedLighting=true;
    data.positions=pos;data.indices=idx;data.colors=colors;data.normals=[];
    B.VertexData.ComputeNormals(pos,idx,data.normals);
    data.matricesIndices=joints;data.matricesWeights=weights;data.applyToMesh(m);
    m.material=mat;m.skeleton=body.skeleton;m.parent=body.parent;m.isPickable=false;
    s.layers.set(id,m);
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
    wardrobe(s);return;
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
  function destroy(s){for(const m of s.layers?.values()||[])m.dispose(false,true);for(const m of [...s.tinted.keys()])untint(s,m);s.hairMesh?.dispose();for(const m of s.gearMeshes||[])m.dispose();s.ctrl?.dispose?.();s.holder.dispose();}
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
