/* Stage local inputs for tests/npc-speech-angles-browser.cjs.
 * Pass an optional hydrated private asset checkout to include the licensed cast. */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),game=path.join(root,'void-runner');
const lip=require('../../void-runner/npc-lip-sync.js'),{apply}=require('../../void-runner/face-patches.js');
const {unscramble}=require('../assets/build-pages.cjs'),{build}=require('./prepare-speech-mesh.cjs');
const privateRecipes=require('./private-speech-recipes.json'),station=require('../../void-runner/station-layouts.js');
const privateRoot=process.argv[2]&&path.resolve(process.argv[2]),out=fs.mkdtempSync(path.join(os.tmpdir(),'void-mouth-'));
const rows=[],missing=[];
function bufferOf(b){return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}
function asset(id,privateOnly){
 const seller=id.startsWith('warflying-'),base=seller?'assets/models/warflying/'+id.slice('warflying-'.length):'assets/models/crowd/'+id;
 const publicFile=path.join(game,base+'.glb');
 if(!privateOnly&&fs.existsSync(publicFile))return fs.readFileSync(publicFile);
 const pack=privateRoot&&path.join(privateRoot,'void-runner',base+'.vrpak');
 if(pack&&fs.existsSync(pack))return unscramble(fs.readFileSync(pack));
 const legacy=path.join(game,base+'.vrpak');
 if(fs.existsSync(legacy))return unscramble(fs.readFileSync(legacy));
 missing.push(id);return null;
}
(async()=>{
 const scripts=path.join(game,'face-patches');
 const publicIds=fs.readdirSync(scripts).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5));
 for(const [isPrivate,ids] of [[false,publicIds],[true,Object.keys(privateRecipes)]])for(const id of ids){
  const name=isPrivate&&publicIds.includes(id)?id+'-sealed':id;
  const recipe=isPrivate?privateRecipes[id]:require('./characters/'+(id==='npc-fish'?'fish':id)+'-speech.json');
  const bytes=asset(id,isPrivate);if(!bytes)continue;
  const patch=isPrivate?await build(bytes,recipe):JSON.parse(fs.readFileSync(path.join(scripts,id+'.json')));
  fs.writeFileSync(path.join(out,name+'.glb'),bytes);fs.writeFileSync(path.join(out,name+'-rig.glb'),Buffer.from(apply(bufferOf(bytes),patch)));
  rows.push({id:name,x:recipe.x,y:recipe.y,z:recipe.z,half:recipe.half});
 }
 const all={...lip.mouthLandmarks(),'npc-cherry-byte':[-.003657,1.6704,.08826]};
 const native=['vr-companion-ava','vr-companion-bf','vr-companion-bm','vr-companion-fc1'];
 for(const id of [...Object.keys(all),...native]){
  const bytes=asset(id,false);if(!bytes)continue;
  fs.writeFileSync(path.join(out,id+'.glb'),bytes);
  const [x,y,z]=all[id]||[0,1.6,.08];
  rows.push({id,x,y,z,half:.026,runtime:true,local:true,native:native.includes(id)});
 }
 for(const [id,person] of Object.entries(station.appearances))rows.push({id:'station-'+id,station:person,x:0,y:1.652,z:.173,half:.043,runtime:true});
 fs.writeFileSync(path.join(out,'models.json'),JSON.stringify(rows,null,2));
 fs.writeFileSync(path.join(out,'missing.json'),JSON.stringify(missing,null,2));
 console.log(out);if(missing.length)console.error('Unstaged models: '+missing.join(', '));if(privateRoot&&missing.length)process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exitCode=1;});
