const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');

test('Babylon clones clothing grain as raw data, including a second generation',()=>{
 const B=globalThis.BABYLON=require('../void-runner/vendor/babylon-8.26.0.js');
 const finish=require('../void-runner/character-finish.js');
 const engine=new B.NullEngine();
 try{
  const scene=new B.Scene(engine),original=new B.PBRMaterial('suit',scene);
  const urls=[],load=engine.createTexture;
  engine.createTexture=function(url,...args){urls.push(url);return load.call(this,url,...args)};
  finish.refine(original,'crowd:jack');
  const grain=original.detailMap.texture,one=original.clone('one'),two=one.clone('two');
  for(const material of [one,two]){
   const t=material.detailMap.texture;
   assert.equal(t.name,'character-grain');
   assert.ok(t.getInternalTexture()===grain.getInternalTexture());
   assert.equal(t.uScale,20);assert.equal(t.vScale,20);
  }
  assert.deepEqual(urls.filter(url=>String(url).includes('character-grain')),[]);
 }finally{engine.dispose();delete globalThis.BABYLON;}
});

test('NULL pack discovery never probes an absent URL, even with a saved production toggle',()=>{
 const code=fs.readFileSync('void-runner/ncz-nightclub.js','utf8');
 function available(hostname,search,published=false){
  const context={location:{hostname,search},URLSearchParams,module:{exports:{}}};
  vm.runInNewContext(published?code.replace('/* nightclub pack */false','true'):code,context);
  return context.module.exports.hasPack();
 }
 assert.equal(available('example.com','?nightclub=1'),false);
 assert.equal(available('localhost',''),false);
 assert.equal(available('127.0.0.1','?nightclub=1'),true);
 assert.equal(available('example.com','',true),true);
});

test('each pavement starter contains a full 64 square indexed albedo',()=>{
 const code=fs.readFileSync('void-runner/neochinatown.js','utf8');
 const mips=JSON.parse(code.split('const streetMips=')[1].split(';')[0]);
 for(const id of ['road','road-cracked','concrete-old','sidewalk','brick']){
  const data=Buffer.from(mips[id],'base64');
  assert.equal(data.length,48+64*64/2);
  assert.ok(new Set(data.subarray(48)).size>16);
 }
});
