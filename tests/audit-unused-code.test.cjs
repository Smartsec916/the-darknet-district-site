// Regressions for the unused-code cleanup of 9 Dec 2026 (the owner: "now fix the unused code"). They check what must keep working after the removal:
// every script the game page loads exists, the functions that were emptied are still replaced by the script that owns them, the seeded random
// sequence is unchanged, and what was taken off the published site is still in the repository.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(ROOT,file),'utf8'),has=file=>fs.existsSync(path.join(ROOT,file));
const B=require('../tools/assets/build-pages.cjs');
const page=read('void-runner.html'),order=[...page.matchAll(/<script[^>]*\ssrc="(void-runner\/[^"?]+\.js)[^"]*"/g)].map(m=>m[1]);

test('every script the game page loads exists, and the four removed scripts are gone from the page and the folder',()=>{
 assert(order.length>300,'the page lists its scripts');
 assert.deepEqual(order.filter(f=>!has(f)),[],'a script tag points at a file that is not there');
 for(const f of ['fleet.js','departure-art.js','enemy-views.js','voice-provider.js']){assert(!has('void-runner/'+f),f);assert(!order.includes('void-runner/'+f),f+' is still loaded');}
});

test('the emptied starting functions are replaced by a script that loads after them',()=>{
 // game.js and hangar.js keep an empty draw, aim, hangar and navigation only so the name exists while the page loads. The real one must arrive later.
 const owner={draw:['game.js','babylon-integration.js',/(^|[\s;{}])draw\s*=\s*function/],aim:['game.js','cockpit.js',/(^|[\s;{}])aim\s*=\s*function/],
  hangar:['hangar.js','prologue-integration.js',/(^|[\s;{}])hangar\s*=\s*\(\)\s*=>/],navigation:['hangar.js','world-integration.js',/(^|[\s;{}])navigation\s*=\s*function/]};
 for(const [name,[stub,real,assigns]] of Object.entries(owner)){
  const a=order.indexOf('void-runner/'+stub),b=order.indexOf('void-runner/'+real);
  assert(a>=0&&b>a,`${real} loads after ${stub}`);
  assert.match(read('void-runner/'+stub),new RegExp('function '+name+'\\([^)]*\\)\\s*\\{\\}'),`${stub} keeps an empty ${name}`);
  assert.match(read('void-runner/'+real),assigns,`${real} still replaces ${name}`);
 }
});

test('the seeded random sequence is unchanged: the star dome that was removed still draws its 2,550 numbers',()=>{
 // random() in game.js is seeded, so rock fields and enemy fire depend on how many numbers were drawn before them. The old canvas star dome drew
 // 850 stars x 3 numbers while cockpit.js loaded; the cleanup keeps exactly that many draws.
 assert.match(read('void-runner/cockpit.js'),/for\(let i=0;i<2550;i\+\+\)random\(\);/);
 assert.match(read('void-runner/game.js'),/let seed = 734;/);
});

test('no game script or stylesheet names the 2D art that is no longer published, and the stations no longer preload hangar pictures',()=>{
 const art=['sky-foundry','sky-kepler','sky-meridian','sky-rusthaven','station','station-kepler','station-rusthaven','bar','vesper','cockpit-kestrel','hangar-foundry','hangar-kepler','hangar-meridian','hangar-rusthaven'];
 const sources=fs.readdirSync(path.join(ROOT,'void-runner')).filter(f=>/\.(js|css)$/.test(f)).map(f=>[f,read('void-runner/'+f)]);
 for(const name of art){
  const file='void-runner/art/'+name+'.png';
  assert(has(file),file+' stays in the repository');assert(!B.publishable(file),file+' is not published');
  const named=sources.filter(([,src])=>new RegExp('(?<![\\w-])'+name+'\\.png').test(src)).map(([f])=>f);
  assert.deepEqual(named,[],name+'.png is still named by a game file');
 }
 assert.doesNotMatch(read('void-runner/hangar.js'),/departureImages/);
});

test('the shared site script keeps only what pages use: the Hak5 loader and the glitch effect',()=>{
 const src=read('script.js');
 assert.match(src,/function loadHak5\(/);assert.match(src,/glitch/);
 for(const gone of ['featuredProducts','displayFeaturedProducts','rotateFeaturedProducts','allProducts'])assert(!src.includes(gone),gone);
 assert(src.length<8000,'script.js was 24.8 KB with the dead product rotation in it');
});

test('the homepage no longer carries the never-called sign-in function or the old teaser, and its plaque keeps its width',()=>{
 const home=read('index.html'),css=read('accents.css');
 assert(!home.includes('enterTheDistrict'));assert.match(home,/getRedirectResult\(auth\)/,'a returning Google sign-in is still completed');
 assert(!/\.tdd-vr(?![\w-]*-logo-size)[\w-]*\s*[{,:]/.test(css),'teaser rules');
 assert.match(css,/--tdd-vr-logo-size:\s*clamp\(/);assert.match(css,/var\(--tdd-vr-logo-size\)/);
 for(const f of ['config.js','MANIFEST.json','update-manifest.json','checksums.json','void-runner-backdrop.js'])assert(!has(f),f);
});

test('arcade leftovers are kept in the repository but not published; the games themselves still are',()=>{
 for(const f of ['blackout-protocol/decoders/draco/draco_decoder.js','blackout-protocol/decoders/basis/basis_transcoder.wasm','blackout-protocol/decoders/draco/README.md','metashift/src/main.ts','metashift/package.json']){assert(has(f),f);assert(!B.publishable(f),f);}
 for(const f of ['blackout-protocol/index.html','blackout-protocol/game.css','metashift/index.html','metashift/app/game.js','metashift/app/game.css','metashift/assets/ui/banner.webp'])assert(B.publishable(f),f);
 // Nothing published asks for the decoder folder or the MetaShift source.
 const {execFileSync}=require('node:child_process');
 const shipped=execFileSync('git',['ls-files','-z'],{cwd:ROOT,encoding:'utf8',maxBuffer:1<<27}).split('\0').filter(f=>f&&has(f)&&B.publishable(f)&&/\.(html|js|css|json)$/.test(f)&&!f.startsWith('void-runner/vendor/'));
 const asks=shipped.filter(f=>/blackout-protocol\/decoders|(?<![\w-])decoders\/(draco|basis)|metashift\/src\//.test(read(f)));
 assert.deepEqual(asks,[]);
});
