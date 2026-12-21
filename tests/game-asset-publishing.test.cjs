const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {describe,publish,register,unwrap} = require('../tools/assets/publish-game-asset.cjs');
const {wrap,endpoint} = require('../tools/assets/authorize-game-upload.cjs');
const {publicType,threshold,isGameAsset,cherryVoice} = require('../tools/assets/game-asset-policy.cjs');
const {offloadPack} = require('../tools/assets/build-pages.cjs');
const {check,adoption} = require('../tools/assets/check-game-assets.cjs');

test('policy keeps old licensed packs on their present route and offloads new large packs',()=>{
  assert.equal(offloadPack('void-runner/assets/models/crowd/vr-companion-ava.vrpak',threshold),false);
  for(const ext of ['vrpak','vrtex']){
    const file='void-runner/assets/models/crowd/new/'+ext+'.'+ext;
    assert.equal(offloadPack(file,threshold-1),false);
    assert.equal(offloadPack(file,threshold),true);
    assert.throws(()=>publicType(file));
  }
  assert(isGameAsset('hotel-headshots/assets/test.webp'));
  assert(!isGameAsset('docs/preview.webp'));
  assert.throws(()=>publicType('void-runner/../secrets.glb'));
});
test('the release mirror recognizes every supported public game media format',()=>{
  const {assetType}=require('../tools/assets/mirror-pages-r2.cjs');
  for(const ext of 'glb gltf bin ktx2 png jpeg jpg webp gif avif svg mp3 ogg wav m4a flac mp4 webm woff woff2 ttf wasm'.split(' ')){
    const file='void-runner/assets/sample.'+ext;
    assert(isGameAsset(file));assert.ok(assetType(file));assert.equal(publicType(file),assetType(file));
  }
});
test('unchanged sealed models reuse their R2 object across releases',()=>{
  const {sealForR2}=require('../tools/assets/build-pages.cjs'),key=crypto.randomBytes(32),data=Buffer.from('fixture');
  const sealed=sealForR2(data,key);
  assert.equal(sealed.toString('ascii',0,4),'VRPE');assert.deepEqual(sealForR2(data,key),sealed);
  assert.notDeepEqual(sealForR2(Buffer.from('updated'),key).subarray(4,16),sealed.subarray(4,16));
  assert.notDeepEqual(sealForR2(data,crypto.randomBytes(32)),sealed);
});
test('Cherry recordings use the R2 audio route and her released model uses the sealed route',()=>{
  const clips=require('../void-runner/cherry-dialogue.json').filter(group=>group.recorded!==false).flatMap(group=>group.lines);
  assert(clips.length>0);
  for(const line of clips){
    const file='void-runner/assets/audio/voice/extra/cherry/'+line.id+'.mp3';
    assert(cherryVoice.test(file));assert.equal(publicType(file),'audio/mpeg');
  }
  assert(!cherryVoice.test('void-runner/assets/audio/voice/extra/cherry/../secret.mp3'));
  assert(offloadPack('void-runner/assets/models/crowd/npc-cherry-byte.vrpak',threshold));
  for(const npc of ['sterling','dash','neon','pixel','tacta','patch','nomi'])assert(offloadPack('void-runner/assets/models/crowd/npc-'+npc+'.vrpak',threshold),npc+' goes to R2, keeping Pages under 1 GB');
});
test('only the requesting client can decrypt an upload ticket',()=>{
  const keys=crypto.generateKeyPairSync('rsa',{modulusLength:2048});
  const ticket={url:endpoint+'/private-signature',headers:{'content-type':'audio/ogg'}};
  const encrypted=wrap(ticket,keys.publicKey);
  assert(!JSON.stringify(encrypted).includes(ticket.url));
  assert.deepEqual(unwrap(encrypted,keys.privateKey),ticket);
});
test('direct transfer verifies before registration, supports reuse, and rejects corrupt or unavailable public bytes',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'r2-game-asset-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const source=path.join(dir,'music.ogg'),file='void-runner/assets/audio/music.ogg';
  const bytes=Buffer.from('test recording'),manifest=path.join(dir,'manifest.json');
  fs.writeFileSync(source,bytes);fs.writeFileSync(manifest,'{"another":{}}');
  const {entry}=await describe(source,file);
  const save=(f,e)=>register(f,e,manifest);
  let uploads=0;
  const options={ticket:async()=>({url:endpoint+'/darknet-district-assets/'+entry.key,headers:{}}),save,
    request:async(url,opts)=>{
      if(opts.method==='PUT'){const chunks=[];for await(const c of opts.body)chunks.push(c);assert.deepEqual(Buffer.concat(chunks),bytes);uploads++;return new Response(null,{status:200});}
      return new Response(bytes,{headers:{'access-control-allow-origin':'https://thedarknetdistrict.com'}});
    }};
  await publish(source,file,options);
  await publish(source,file,{...options,ticket:async()=>({exists:true})});
  assert.equal(uploads,1);
  assert.deepEqual(JSON.parse(fs.readFileSync(manifest)),{another:{},[file]:entry});
  for(const response of [new Response('different',{headers:{'access-control-allow-origin':'*'}}),new Response(bytes),new Response(null,{status:404})]){
    await assert.rejects(publish(source,file,{verifyOnly:true,request:async()=>response,save:()=>assert.fail('unverified mapping')}));
  }
});
test('the tree check rejects oversized game blobs and verifies only changed mappings',async()=>{
  const file='void-runner/assets/example.glb',entry={sha256:'a'.repeat(64),size:21,key:'sha256/'+'a'.repeat(64)+'/example.glb'};
  function git(size){return args=>{
    if(args[0]==='diff')return file+'\0';
    if(args[0]==='cat-file')return String(size);
    return args[1].startsWith('HEAD:')?JSON.stringify({[file]:entry}):'{}';
  };}
  await assert.rejects(check(adoption,git(threshold)),/belongs on R2/);
  const seen=[];await check(adoption,git(threshold-1),async(f,e)=>seen.push([f,e]));
  assert.deepEqual(seen,[[file,entry]]);
});

test('directed studio voices use R2 while legacy studio URLs stay on Pages',()=>{
  const {stageVoice}=require('../tools/assets/game-asset-policy.cjs');
  const file='void-runner/assets/audio/voice/extra/studio/';
  for(const [name,expected] of [['287.mp3',false],['288.mp3',true],['623.mp3',true],['288.zip',false],['../288.mp3',false]]) require('node:assert/strict').equal(stageVoice(file+name),expected);
});
