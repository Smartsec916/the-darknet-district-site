// The GitHub Pages build (tools/assets/build-pages.cjs): what is published, and that an encrypted model opens in the
// game's loader once the deploy has written the key into it.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const B=require('../tools/assets/build-pages.cjs'),{pack}=require('../tools/assets/pack-model.cjs');
const asArrayBuffer=buf=>buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length);

test('the site publishes what the branch deployment did, without dot or underscore paths, exports/, docs/, tests/, tools/ (but the voice registry a page reads) and static/',()=>{
 // every tools/ path a page or game script fetches stays published
 {const fs=require('node:fs'),path=require('node:path'),R=path.join(__dirname,'..');for(const f of [...fs.readdirSync(path.join(R,'void-runner')).filter(x=>x.endsWith('.js')).map(x=>'void-runner/'+x),...fs.readdirSync(R).filter(x=>x.endsWith('.html'))]){const src=fs.readFileSync(path.join(R,f),'utf8');for(const m of src.matchAll(/['"](tools\/[^'"]+)['"]/g))assert.ok(B.publishable(m[1]),f+' loads '+m[1]);for(const m of src.matchAll(/['"]\/?(static|docs|tests)\/[^'"]+['"]/g))assert.fail(f+' links '+m[0]);}}
 for(const f of ['void-runner.html','CNAME','void-runner/asset-pipeline.js','tools/audio/npc-voice-registry.json'])assert.ok(B.publishable(f),f);
 for(const f of ['.github/workflows/pages.yml','.gitignore','.agents/memory/MEMORY.md','_licensed/void-runner/x.vrpak','exports/blackout-protocol-primary.zip','docs/VOID_RUNNER_VR_ARCADE.md','docs/development/mission-001/notification-1920.png','tests/smoke.cjs','tools/assets/build-pages.cjs','tools/animation-pipeline/clips.json','static/void-runner.html','static/attached_assets/x.png'])assert.ok(!B.publishable(f),f);
 // the Render services' source and the working notes are not served (live-site audit, 3 Dec 2026); asset licence and credit files still are
 for(const f of ['server.py','void_runner_api.py','identity_api.py','blackout_api.py','CLAUDE.md','AGENTS.md','VOID_RUNNER_HANDOFF.md','replit.md','package.json','package-lock.json','requirements-void-runner.txt','PACKAGE.txt','scripts/post-merge.sh','blackout-protocol/firestore.rules','blackout-protocol/FIREBASE-SETUP.md','void-runner/art/PROMPTS.md'])assert.ok(!B.publishable(f),f);
 for(const f of ['robots.txt','sitemap.xml','void-runner/assets/audio/score/LICENSES.md','void-runner/assets/models/CREDITS.md','blackout-protocol/decoders/draco/README.md','void-runner/save-manifest.json','hak5_products.json'])assert.ok(B.publishable(f),f);
});

test('unreferenced originals are not shipped: each exists in the repository and no shipped page, script, stylesheet or manifest names it',()=>{
 const {execFileSync}=require('node:child_process'),R=path.join(__dirname,'..'),tracked=execFileSync('git',['ls-files','-z'],{cwd:R,encoding:'utf8'}).split('\0').filter(Boolean);
 const shipped=tracked.filter(f=>B.publishable(f)&&/\.(html?|js|cjs|mjs|css|json|xml|webmanifest|svg)$/i.test(f)),text=shipped.map(f=>{try{return fs.readFileSync(path.join(R,f),'utf8').toLowerCase();}catch{return '';}});
 for(const f of B.UNSHIPPED){assert.ok(tracked.includes(f),f+' is still in the repository');assert.ok(!B.publishable(f),f);
  const name=f.split('/').pop().toLowerCase(),forms=[name,encodeURIComponent(name).toLowerCase(),name.replace(/ /g,'%20')];
  shipped.forEach((g,i)=>{for(const x of forms)assert.ok(!text[i].includes(x)||(name.startsWith('01_bg_')&&g.startsWith('blackout-protocol/')),g+' names '+f);});}
 assert.ok(!tracked.some(f=>f.startsWith('iris-service/')&&B.publishable(f)),'iris-service/ is not shipped');
 for(const f of ['attached_assets/top.webp','attached_assets/Iris 01.webp','blackout-protocol/assets/01_bg_far.webp','blackout-protocol/assets/platform_railing.png'])assert.ok(B.publishable(f),f);
});

test('Blackout Protocol ships its textures as lossless WebP: each PNG it replaces is kept in the repository, its WebP is published, and no published Blackout file loads the PNG',async()=>{
 const {execFileSync}=require('node:child_process'),R=path.join(__dirname,'..'),tracked=new Set(execFileSync('git',['ls-files','-z'],{cwd:R,encoding:'utf8'}).split('\0').filter(Boolean));
 assert.ok(B.BLACKOUT_WEBP.size>=70);
 const src=[...tracked].filter(f=>f.startsWith('blackout-protocol/')&&B.publishable(f)&&/\.(html|js|css)$/.test(f)&&!f.includes('/decoders/')&&!f.endsWith('make_seamless.js')).map(f=>fs.readFileSync(path.join(R,f),'utf8')).join('\n');
 for(const f of B.BLACKOUT_WEBP){const w=f.replace(/\.png$/,'.webp'),name=f.split('/').pop();assert.ok(tracked.has(f),f+' stays in the repository');assert.ok(!B.publishable(f),f);assert.ok((tracked.has(w)||Object.hasOwn(require('../void-runner/asset-manifest.json'),w))&&B.publishable(w),w+' is published');
  const b=await require('./published-asset-fixture.cjs').readAsset(path.join(R,w));assert.equal(b.toString('latin1',0,4)+b.toString('latin1',8,12),'RIFFWEBP',w);assert.equal(b.toString('latin1',12,16),'VP8L',w+' is lossless');
  assert.ok(!src.includes('assets/'+name),'a Blackout page or script still loads '+name);}
});

test('a packed model is encrypted, and the deployed loader decrypts it with the injected key',async()=>{
 const glb=Buffer.from('glTF stand-in model bytes, long enough to span several cipher blocks and keystream words.');
 const key=B.keyFrom(Buffer.alloc(32,7).toString('base64'));
 assert.deepEqual(B.unscramble(pack(glb,99)),glb);
 const sealed=B.seal(B.unscramble(pack(glb,99)),key);
 assert.equal(sealed.readUInt32LE(0),0x45505256);assert.ok(!sealed.includes(glb.subarray(0,16)),'ciphertext must not contain the model');
 assert.notDeepEqual(B.seal(glb,key).subarray(4,16),B.seal(glb,key).subarray(4,16),'a fresh IV each time');
 // The loader as deployed: the placeholder replaced by the key.
 const src=fs.readFileSync(path.join(__dirname,'../void-runner/asset-pipeline.js'),'utf8');
 assert.equal(src.split("'__VOID_ASSET_KEY__'").length,2,'one key placeholder');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vr-pages-')),file=path.join(dir,'asset-pipeline.js');
 fs.writeFileSync(file,src.replace("'__VOID_ASSET_KEY__'","'"+key.toString('base64')+"'"));
 const deployed=require(file);
 assert.deepEqual(Buffer.from(await deployed.open(asArrayBuffer(sealed))),glb);
 assert.deepEqual(Buffer.from(await deployed.open(asArrayBuffer(pack(glb,5)))),glb,'scrambled files still open');
 const tampered=Buffer.from(sealed);tampered[40]^=1;
 await assert.rejects(deployed.open(asArrayBuffer(tampered)),'a changed file is refused');
 // A local build has no key: encrypted files are refused with a clear message.
 const local=require('../void-runner/asset-pipeline.js');
 await assert.rejects(local.open(asArrayBuffer(sealed)),/no asset key/);
 assert.throws(()=>B.keyFrom('c2hvcnQ='),/32 bytes/);
});
