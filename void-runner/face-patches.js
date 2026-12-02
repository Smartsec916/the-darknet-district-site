/* Preserve downloaded GLBs byte-for-byte. Apply reviewed face geometry to a
 * matching revision in memory before Babylon imports the actor. */
(function(root){
 const base=typeof document==='undefined'?null:new URL('face-patches/',document.currentScript.src);
 const recipes=new Map();
 function apply(buffer,p){
  const header=new DataView(buffer),size=header.getUint32(12,true),offset=20+size+8;
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,size)));
  const bin=new Uint8Array(buffer,offset),extra=Uint8Array.from(atob(p.bytes),c=>c.charCodeAt(0));
  const primitive=doc.meshes[p.mesh].primitives[0],src=doc.nodes.findIndex(n=>n.mesh===p.mesh);
  if(src<0||doc.accessors[primitive.indices].sparse)throw Error('Unsupported face patch layout');
  doc.accessors[primitive.indices].sparse=p.sparse;
  doc.bufferViews.push(...p.views);doc.accessors.push(...p.accessors);
  doc.materials.push({name:'Mouth interior',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[.055,.011,.015,1],metallicFactor:0,roughnessFactor:1}});
  const mesh=doc.meshes.length;
  doc.meshes.push({name:'Speech',primitives:p.added,extras:{targetNames:p.names},weights:p.names.map(()=>0)});
  const node=doc.nodes.length;doc.nodes.push({...doc.nodes[src],children:undefined,mesh,name:'Speech surface'});
  const siblings=doc.nodes.find(n=>n.children?.includes(src))?.children||doc.scenes.find(s=>s.nodes?.includes(src))?.nodes;
  if(!siblings)throw Error('Missing face parent');siblings.push(node);
  doc.buffers[0].byteLength=bin.byteLength+extra.byteLength;
  const json=new TextEncoder().encode(JSON.stringify(doc)),padded=n=>Math.ceil(n/4)*4,jlen=padded(json.length),blen=padded(doc.buffers[0].byteLength);
  const out=new Uint8Array(28+jlen+blen),view=new DataView(out.buffer);
  for(const [i,n] of [[0,0x46546c67],[4,2],[8,out.length],[12,jlen],[16,0x4e4f534a],[20+jlen,blen],[24+jlen,0x004e4942]])view.setUint32(i,n,true);
  out.fill(32,20,20+jlen);out.set(json,20);out.set(bin,28+jlen);out.set(extra,28+jlen+bin.length);return out.buffer;
 }
 async function prepare(buffer,url){
  const key=url.pathname.split('/').pop();if(!/^npc-(fish|admin|iris|kai|zane|luna|riva-lux|milked-auburn)\.glb$/.test(key))return buffer;
  try{
   if(!recipes.has(key))recipes.set(key,fetch(new URL(key.replace(/\.glb$/,'.json'),base)).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).catch(e=>{recipes.delete(key);throw e;}));
   const [p,digest]=await Promise.all([recipes.get(key),crypto.subtle.digest('SHA-256',buffer)]);
   if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==p.hash)return buffer;
   return apply(buffer,p);
  }catch(e){console.warn('[NPC face]',e.message);return buffer;}
 }
 if(typeof module==='object'&&module.exports)module.exports={apply};else root.VoidFacePatches={prepare};
})(globalThis);
