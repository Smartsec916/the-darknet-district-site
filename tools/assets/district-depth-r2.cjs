/* Public scenery only. The private game manifest and sealed packs are separate. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {assetOrigin}=require('./game-asset-policy.cjs');
const dir='assets/district-depth/';
const types={'harbor.glb':'model/gltf-binary','industrial.png':'image/png',
 'vision_wasm_internal.wasm':'application/wasm','vision_wasm_nosimd_internal.wasm':'application/wasm'};
function entries(){
 return Object.entries(types).map(([name,mime])=>{
  const file=dir+name, data=fs.readFileSync(file);
  const sha256=crypto.createHash('sha256').update(data).digest('hex');
  return {file,name,mime,size:data.length,sha256,key:'sha256/'+sha256+'/'+name};
 });
}
function prepare(stage){
 const urls={};
 for(const {file,key,name} of entries()){
  const dest=path.join(stage,file);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.copyFileSync(file,dest);
  urls[name]=assetOrigin+'/'+key;
 }
 return function route(file,out){
  if(!file.startsWith(dir))return false;
  const name=file.slice(dir.length);
  if(name==='archive.glb'||Object.hasOwn(types,name))return true;
  if(!['depth.js','tracking-worker.js','view.css'].includes(name))return false;
  const src=fs.readFileSync(file,'utf8');
  const output=name==='view.css'?src.replaceAll('url(industrial.png)','url('+urls['industrial.png']+')'):
   src.replace('/* publish:depth */{}',JSON.stringify(urls));
  if(output===src)throw Error('Missing District asset references in '+file);
  const dest=path.join(out,file);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,output);
  return Buffer.byteLength(output);
 };
}
module.exports={entries,prepare};
