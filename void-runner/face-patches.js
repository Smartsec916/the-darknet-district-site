/* Preserve downloaded GLBs byte-for-byte. Apply reviewed face geometry to a
 * matching revision in memory before Babylon imports the actor. */
(function(root){
 const base=typeof document==='undefined'?null:new URL('face-patches/',document.currentScript.src);
 const recipes=new Map();const privateModels=new Set(["npc-riva-lux.vrpak","npc-se7en.vrpak","npc-nomi.vrpak","npc-sterling.vrpak","npc-dash.vrpak","npc-upload-362b715d3dd4e0a4bfc454fe9bee3b64.vrpak","npc-upload-de5b081bd1b27ba3a6b88bd99d44d0aa.vrpak","npc-upload-e8cb7dd3557be035cc730336fedb22c4.vrpak","npc-lib-eb1d6cc8.vrpak","npc-patch.vrpak","npc-tacta.vrpak"]);
 // The painted mouth shares the body skin and must stay attached in every seated pose.
 const paintedLips={
  de5b081bd1b27ba3a6b88bd99d44d0aa3484a7eeff9e8546f248cdf69252d35b:[0,1.48350,.08133,.0215],
  e8cb7dd3557be035cc730336fedb22c49231a35b63467a5043d7e6f9ef997678:[.002,1.446,.08699,.0205]
 };
 const lipShapes={visemePP:[0,-.001,.0007],visemeSS:[.06,.001,0],visemeE:[.13,.0035,0],
  visemeaa:[.025,.008,-.001],visemeO:[-.17,.006,.002],visemeU:[-.24,.003,.0035],visemeFF:[.03,.0015,-.001],visemeL:[.045,.003,.0005]};
 function paintedSpeech(doc,bin,fit){
  const mesh=doc.meshes[0],prim=mesh.primitives[0],pos=doc.accessors[prim.attributes.POSITION],v=doc.bufferViews[pos.bufferView];
  const data=new DataView(bin.buffer,bin.byteOffset,bin.byteLength),verts=[],indices=[],chunks=[];
  let length=0;
  function append(bytes){
   const offset=(length+3)&~3;length=offset+bytes.byteLength;chunks.push({offset,bytes:new Uint8Array(bytes.buffer)});
   return doc.bufferViews.push({buffer:0,byteOffset:bin.byteLength+offset,byteLength:bytes.byteLength})-1;
  }
  const [cx,cy,front,width]=fit;
  for(let i=0;i<pos.count;i++){
   const off=(v.byteOffset||0)+(pos.byteOffset||0)+i*(v.byteStride||12);
   const x=data.getFloat32(off,true)-cx,y=data.getFloat32(off+4,true)-cy,z=data.getFloat32(off+8,true)-front;
   const falloff=1-(x/(width*1.5))**2-(y/.03)**2;
   if(falloff<=0||z<=0)continue;
   const weight=falloff**2*Math.min(1,z/.005);
   indices.push(i);verts.push({x,weight,lower:Math.max(0,Math.min(1,(.005-y)/.010))});
  }
  if(!verts.length)throw Error('Missing painted lip vertices');
  const ix=append(new Uint32Array(indices));
  prim.targets=Object.values(lipShapes).map(([spread,opening,depth])=>{
   const values=new Float32Array(verts.length*3),min=[0,0,0],max=[0,0,0];
   verts.forEach(({x,weight,lower},i)=>{
    values.set([weight*x*spread,weight*opening*(.16-lower),weight*depth],i*3);
    for(let k=0;k<3;k++){const n=values[i*3+k];min[k]=Math.min(min[k],n);max[k]=Math.max(max[k],n);}
   });
   const sparse={count:indices.length,indices:{bufferView:ix,componentType:5125},values:{bufferView:append(values)}};
   return {POSITION:doc.accessors.push({componentType:5126,type:'VEC3',count:pos.count,min,max,sparse})-1};
  });
  mesh.extras={...mesh.extras,targetNames:Object.keys(lipShapes)};mesh.weights=prim.targets.map(()=>0);
  const extra=new Uint8Array(length);for(const {offset,bytes} of chunks)extra.set(bytes,offset);
  return pack(doc,bin,extra);
 }
 function apply(buffer,p){
  const header=new DataView(buffer),size=header.getUint32(12,true),offset=20+size+8;
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,size)));
  const bin=new Uint8Array(buffer,offset);
  if(paintedLips[p.hash])return paintedSpeech(doc,bin,paintedLips[p.hash]);
  const extra=Uint8Array.from(atob(p.bytes),c=>c.charCodeAt(0));
  const primitive=doc.meshes[p.mesh].primitives[p.primitive??0],src=doc.nodes.findIndex(n=>n.mesh===p.mesh);
  if(src<0||doc.accessors[primitive.indices].sparse)throw Error('Unsupported face patch layout');
  const remaining={...doc.accessors[primitive.indices],sparse:p.sparse};
  doc.bufferViews.push(...p.views);doc.accessors.push(...p.accessors);primitive.indices=doc.accessors.push(remaining)-1;
  doc.materials.push({name:'Mouth interior',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[.055,.011,.015,1],metallicFactor:0,roughnessFactor:1}});
  const mesh=doc.meshes.length;
  doc.meshes.push({name:'Speech',primitives:p.added,extras:{targetNames:p.names},weights:p.names.map(()=>0)});
  const node=doc.nodes.length;doc.nodes.push({...doc.nodes[src],children:undefined,mesh,name:'Speech surface'});
  const siblings=doc.nodes.find(n=>n.children?.includes(src))?.children||doc.scenes.find(s=>s.nodes?.includes(src))?.nodes;
  if(!siblings)throw Error('Missing face parent');siblings.push(node);
  return pack(doc,bin,extra);
 }
 function pack(doc,bin,extra){
  doc.buffers[0].byteLength=bin.byteLength+extra.byteLength;
  const json=new TextEncoder().encode(JSON.stringify(doc)),padded=n=>Math.ceil(n/4)*4,jlen=padded(json.length),blen=padded(doc.buffers[0].byteLength);
  const out=new Uint8Array(28+jlen+blen),view=new DataView(out.buffer);
  for(const [i,n] of [[0,0x46546c67],[4,2],[8,out.length],[12,jlen],[16,0x4e4f534a],[20+jlen,blen],[24+jlen,0x004e4942]])view.setUint32(i,n,true);
  out.fill(32,20,20+jlen);out.set(json,20);out.set(bin,28+jlen);out.set(extra,28+jlen+bin.length);return out.buffer;
 }
 async function prepare(buffer,url){
  const key=url.pathname.split('/').pop();const sealed=privateModels.has(key);if(!sealed&&/^npc-upload-[a-f0-9]+\.(glb|vrpak)$/.test(key))return prepareImport(buffer);if(!sealed&&!/^npc-(fish|hacker|admin|iris|kai|zane|luna|office-m|executive|cyber-exec|fixer|club-m|merc|casual-f|riva-lux|milked-auburn)\.glb$/.test(key))return buffer;
  try{
   const known=Object.keys(paintedLips).find(hash=>imports[hash]===key);
   if(known){
    const digest=await crypto.subtle.digest('SHA-256',buffer);
    return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')===known?apply(buffer,{hash:known}):buffer;
   }
   if(!recipes.has(key))recipes.set(key,fetch(new URL(sealed?'../face-patches-private/'+key:key.replace(/\.glb$/,'.json'),base)).then(async r=>{if(!r.ok)throw Error('HTTP '+r.status);return sealed?JSON.parse(new TextDecoder().decode(await root.VoidAssets.open(await r.arrayBuffer()))):r.json();}).catch(e=>{recipes.delete(key);throw e;}));
   const [p,digest]=await Promise.all([recipes.get(key),crypto.subtle.digest('SHA-256',buffer)]);
   if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==p.hash)return buffer;
   return apply(buffer,p);
  }catch(e){console.warn('[NPC face]',e.message);return buffer;}
 }
 const imports={
 "2975d9d2824ad160b3dd33d4f8f9b0e7f0bef08cf08d510544c5f523c764ea3d": "npc-se7en.vrpak",
 "378bf8ddf3afa53e156b26bdc9db3e907adea3bd73965a320052584c47581d1e": "npc-nomi.vrpak",
 "a276be3a475a69d1c56e102fc63aa39b316315d35529c2e538bb24a46e3ae987": "npc-admin.glb",
 "248682d5db53d1b9ce6df92d92d09bea2475eaa13db901a53f8a480957e4844c": "npc-casual-f.glb",
 "4974a0cb8897d03fafd719fac4b6354666ffec32db7a64bc7bb71137ee337a80": "npc-club-m.glb",
 "ac6353cc817641d7a76140aeb06811ea8ec984136d9c5140a82ac34bb40309ec": "npc-cyber-exec.glb",
 "c8ced4973cc059e1bb542de505943f00909039ddb096a732ee4ba14d09758bef": "npc-executive.glb",
 "76526498ecc64204ae6ce7314a730fdee6a4f38dde117cf5e4a7ae6fb2a2b3fc": "npc-fish.glb",
 "3a302e924c12c2204bd507b28b83c4aab8f64f018cd733e08f170bd1c4139884": "npc-fixer.glb",
 "767155aaad6f37b0e0e6b2245c9a0321c32659b59eed177160ea48e5b1759843": "npc-hacker.glb",
 "0020301f80e86a24de5268d8db664d1c758cf3e872898dbaadd5dafea18b0641": "npc-iris.glb",
 "91a069f4fbdca7a61f19ac265b857590efd14684fb790d693eb8f3536dc3a183": "npc-kai.glb",
 "796c14c65b9c45a412efd559b91391c2adbe3e1d17792001ecdd918aec77386a": "npc-luna.glb",
 "02126731d6f7e2ab22b4fe76d6321d71380b8b25cf04964662b0b41778fcf263": "npc-merc.glb",
 "3e3b81a0e185651067e61052209cfd098617f64c21c79ab2afbdcf48834fc73b": "npc-milked-auburn.glb",
 "10b4c0533346ecc09b3dd4213fdc04ceb9ab6243afa25f56c086ac0b384d8aee": "npc-office-m.glb",
 "4bfc0aee76eca669b47e5833c0cd2c0e8bfe58a134770391c44ee4c2010bef00": "npc-riva-lux.glb",
 "20154f1833d2a78a8d4838b33578b6c2fbf63ced50d918fd188a83e1396b71c0": "npc-zane.glb",
 "4b1aca3d670da4fd8f25885da670106f4fdaa401cfc9987378779c873b2753d1": "npc-riva-lux.vrpak",
 "3ac14ab729b26c7976d1cdf09c501b5b56bd5eaf0170eb3c979669060ee25394": "npc-sterling.vrpak",
 "ee22d8a6409f2f1761e1435d61d40ad6b94db9376e99243d0af8778921c4ce2e": "npc-dash.vrpak",
 "362b715d3dd4e0a4bfc454fe9bee3b646f6ab82eb50e62ef9c8d5a5b54938a38": "npc-upload-362b715d3dd4e0a4bfc454fe9bee3b64.vrpak",
 "de5b081bd1b27ba3a6b88bd99d44d0aa3484a7eeff9e8546f248cdf69252d35b": "npc-upload-de5b081bd1b27ba3a6b88bd99d44d0aa.vrpak",
 "e8cb7dd3557be035cc730336fedb22c49231a35b63467a5043d7e6f9ef997678": "npc-upload-e8cb7dd3557be035cc730336fedb22c4.vrpak",
 "628a3e53483a8bd33092cf77884b8e68c550477c6e541ec27e212e2a146e2f94": "npc-lib-eb1d6cc8.vrpak",
 "ddc76061e8c89a26774300dd010650fc3fc4409ebb94be4753c1cff6cff0f32b": "npc-patch.vrpak",
 "bc662798775ba7bc16cfda6f8b4dc0812947be79ca3062586384f7e82717467c": "npc-tacta.vrpak"
};
 async function prepareImport(buffer){
  const digest=await crypto.subtle.digest('SHA-256',buffer);
  const key=imports[Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')];
  return key?prepare(buffer,new URL(key,base)):buffer;
 }
 if(typeof module==='object'&&module.exports)module.exports={apply};else root.VoidFacePatches={prepare,prepareImport,assetFile(model){const f=Object.values(imports).find(name=>name===model+'.glb'||name===model+'.vrpak');return f?'assets/models/crowd/'+f:null;}};
})(globalThis);
