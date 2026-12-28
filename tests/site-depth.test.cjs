const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {pages} = require('../tools/site-navigation.cjs');

const dir = 'assets/district-depth/';
const script = '<script defer src="/assets/district-depth/depth.js?v=tilt1"></script>';
const read = file => fs.readFileSync(file, 'utf8');

test('site scenery loads once per public page and stays outside private and game pages', () => {
  for (const prefix of ['', 'static/']) {
    for (const name of [...pages, 'access-granted.html']) {
      const file = prefix + name;
      if (!fs.existsSync(file) && prefix && ['404.html','access-granted.html'].includes(name)) continue;
      const expected = ['404.html','sleeping_pod.html'].includes(name) ? 0 : 1;
      assert.equal(read(file).split(script).length - 1, expected, file);
    }
    for (const name of fs.readdirSync(prefix || '.').filter(f => /^(iris-.*|void-runner|sleeping_pod)\.html$/.test(f))) {
      assert(!read(prefix + name).includes('district-depth'), name);
    }
  }
  assert.match(read('404.html'), /script-src 'none'/);
  assert.match(read('404.html'), /perspective: 900px/);
});

test('the site and Flask mirror serve matching backgrounds and complete GLBs', () => {
  for (const file of ['view.css','depth.js','tracking-worker.js','face.tflite','vision_bundle.mjs','vision_wasm_internal.js','vision_wasm_internal.wasm','vision_wasm_nosimd_internal.js','vision_wasm_nosimd_internal.wasm','archive.glb','harbor.glb','brdf.png','industrial.png']) {
    const data = fs.readFileSync(dir + file);
    assert(data.equals(fs.readFileSync('static/' + dir + file)), file);
    if (file.endsWith('.glb')) {
      assert.equal(data.toString('ascii',0,4), 'glTF');
      assert.equal(data.readUInt32LE(8), data.length);
    }
  }
});



test('each interior has its own local texture in both site trees', () => {
  const textures = new Set();
  for (const name of [...pages, 'access-granted.html']) {
    if (['index.html','404.html','sleeping_pod.html'].includes(name)) continue;
    const key = name.slice(0,-5);
    const path = dir + 'room-' + key + '.jpg';
    const bytes = fs.readFileSync(path);
    assert.equal(bytes.readUInt16BE(0),0xffd8,path);
    assert(bytes.equals(fs.readFileSync('static/' + path)),path);
    assert(read(dir + 'depth.js').includes(key),key);
    const hash = require('node:crypto').createHash('sha256').update(bytes).digest('hex');
    assert(!textures.has(hash),path);
    textures.add(hash);
  }
});

test('Pages stages only public scenery binaries and rewrites generated URLs',()=>{
 const {entries,prepare}=require('../tools/assets/district-depth-r2.cjs');
 const path=require('node:path');
 const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'depth-test-'));
 try{
  const out=path.join(tmp,'site'),route=prepare(tmp);
  for(const name of ['depth.js','tracking-worker.js','view.css']){
   assert.equal(typeof route(dir+name,out),'number');
  }
  assert.equal(route('sleeping_pod.html',out),false);
  assert.equal(route(dir+'room-store-books.jpg',out),false);
  for(const entry of entries()){
   assert.equal(route(entry.file,out),true);
   assert(fs.readFileSync(entry.file).equals(fs.readFileSync(path.join(tmp,entry.file))));
   const target=entry.name.endsWith('.wasm')?'tracking-worker.js':entry.name.endsWith('.png')?'view.css':'depth.js';
   assert(read(path.join(out,dir,target)).includes('https://assets.thedarknetdistrict.com/'+entry.key));
  }
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});

test('District scenery routes expanded public game packs without changing legacy companion storage',()=>{
 const {offloadPack}=require('../tools/assets/build-pages.cjs');
 const base='void-runner/assets/models/';
 for(const f of ['apartment-library/770cd4d0afad4e1eb223bec30a6a6738','low-quay/street-tacos/dash','low-quay/visitors/lq-visitor-indie','ncz/building5']){
  assert(offloadPack(base+f+'.vrpak',1048576),f);
 }
 assert(!offloadPack(base+'crowd/vr-companion-ava.vrpak',1048576));
});
