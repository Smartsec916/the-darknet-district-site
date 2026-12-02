const fs=require('fs'),path=require('path'),crypto=require('crypto'),{unpack}=require('../../void-runner/asset-pipeline'),{pack}=require('../assets/pack-model.cjs'),{build}=require('./prepare-speech-mesh.cjs');
async function prepare(base,recipes){
 const out=path.join(base,'void-runner','face-patches-private');fs.mkdirSync(out,{recursive:true});
 for(const [id,r] of Object.entries(recipes)){
  const f=path.join(base,'void-runner','assets','models','crowd',id+'.vrpak');
  if(!fs.existsSync(f)){console.warn('Speech source unavailable:',id);continue;}
  const packed=fs.readFileSync(f),raw=Buffer.from(unpack(packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.length)));
  if(crypto.createHash('sha256').update(raw).digest('hex')!==r.hash){console.warn('Speech rig needs review after model revision:',id);continue;}
  const patch=await build(raw,r),data=Buffer.from(JSON.stringify(patch));
  fs.writeFileSync(path.join(out,id+'.vrpak'),pack(data,crypto.createHash('sha256').update(data).digest().readUInt32LE()));
  console.log('Prepared private facial controls:',id);
 }
}
module.exports={prepare};if(require.main===module)prepare(process.argv[2],require('./private-speech-recipes.json')).catch(e=>{console.error(e);process.exitCode=1;});
