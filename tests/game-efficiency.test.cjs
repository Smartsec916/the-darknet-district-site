// Regressions for the game efficiency work of 9 Dec 2026 (site audit): scripts download side by side but still run in page order, and a character
// copy frees its face-shape (morph target) data when it is removed. The offline cache has its own file (service-worker-cache.test.cjs).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');

function gatePage(tags){
 const el=tag=>({tagName:String(tag).toUpperCase(),children:[],attrs:{},style:{},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return k in this.attrs?this.attrs[k]:null;},appendChild(c){this.children.push(c);return c;},addEventListener(){},getContext:()=>({getExtension:()=>null})});
 const head=el('head'),written=[],listeners=[],nodes=tags.map(([type,src])=>{const t=el('script');t.setAttribute('type',type);t.setAttribute('src',src);return t;});
 const win={navigator:{userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36',platform:'Win32',maxTouchPoints:0,hardwareConcurrency:8},matchMedia:q=>({matches:q==='(any-pointer: fine)'}),
  screen:{width:1920,height:1080},sessionStorage:{getItem:()=>null,setItem(){}},location:{reload(){}},addEventListener:(type,fn)=>listeners.push(type),
  document:{readyState:'loading',documentElement:{classList:{add(){}}},head,body:el('body'),createElement:el,write:html=>written.push(html),querySelectorAll:sel=>sel.startsWith('script')?nodes:[],getElementById:()=>null}};
 win.window=win;vm.runInNewContext(read('void-runner/device-gate.js'),win);
 return {gate:win.VoidDeviceGate,head,written};
}

test('game scripts are downloaded side by side: one preload hint per classic script, and the tags are still written in page order',()=>{
 const tags=[['text/tdd-game','void-runner/loading.js'],['text/tdd-game','void-runner/game.js'],['text/tdd-game-module','void-runner/account.js'],['text/tdd-game','void-runner/cockpit.js']];
 const p=gatePage(tags);assert.equal(p.gate.release(),true);
 const hints=p.head.children.filter(c=>c.tagName==='LINK');
 assert.deepEqual(hints.map(h=>[h.rel,h.as,h.href]),[['preload','script','void-runner/loading.js'],['preload','script','void-runner/game.js'],['preload','script','void-runner/cockpit.js']],'classic scripts only: the account module loads as a module');
 assert.deepEqual(p.written.map(w=>/src="([^"]+)"/.exec(w)[1]),tags.map(t=>t[1]),'every tag is written, in page order, so the run order cannot change');
 assert(p.written.every(w=>!/\b(async|defer)\b/.test(w)),'the written tags stay parser-blocking');
});

test('the hints are optional: a page without a usable head still releases its scripts',()=>{
 const p=gatePage([['text/tdd-game','void-runner/game.js']]);p.head.appendChild=()=>{throw new Error('no head');};
 assert.equal(p.gate.release(),true);assert.equal(p.written.length,1);
});

test('the real page: the gate releases a few hundred classic scripts, so the hints matter',()=>{
 const page=read('void-runner.html');assert((page.match(/<script type="text\/tdd-game" src=/g)||[]).length>300);
 assert.match(page,/VoidDeviceGate\.release\(\);<\/script>/);
});

test('a character copy frees its own face-shape data when it is removed, and never data another mesh still uses',()=>{
 const {ownInstance}=require('../void-runner/asset-pipeline.js');
 const scene={meshes:[]},freed=[];
 const manager=name=>({name,getScene:()=>scene,dispose(){freed.push(name);}});
 const mesh=(name,morph,extra={})=>{const m={name,morphTargetManager:morph,isAnInstance:false,isDisposed:()=>false,getChildMeshes:()=>[],...extra};scene.meshes.push(m);return m;};
 const face=manager('copy-face'),body=manager('copy-body'),shared=manager('shared-with-source'),sourceOnly=manager('source');
 const head=mesh('head',face),torso=mesh('torso',body),hat=mesh('hat',shared),thin=mesh('instance',sourceOnly,{isAnInstance:true}),plain=mesh('plain',null);
 const rootNode={name:'root',getChildMeshes:()=>[head,torso,hat,thin,plain]};
 mesh('source-hat',shared);mesh('source-instance-owner',sourceOnly);
 let skeletons=0,groups=0,onDispose;
 const dispose=ownInstance({rootNodes:[rootNode],skeletons:[{dispose(){skeletons++;}}],animationGroups:[{stop(){},dispose(){groups++;}}]},{onDisposeObservable:{addOnce(fn){onDispose=fn;}}});
 assert.equal(typeof onDispose,'function','the cleanup runs when the owner is disposed');
 onDispose();
 assert.deepEqual(freed.sort(),['copy-body','copy-face'],'only managers no other mesh uses; an instance has no manager of its own');
 assert.equal(skeletons,1);assert.equal(groups,1);
 dispose();assert.equal(freed.length,2,'a second call frees nothing twice');
});

test('older callers that pass a bare result still work',()=>{
 const {ownInstance}=require('../void-runner/asset-pipeline.js');
 const dispose=ownInstance({animationGroups:[],skeletons:[]},{onDisposeObservable:{addOnce(){}}});assert.doesNotThrow(dispose);
 assert.doesNotThrow(ownInstance({rootNodes:[{}],animationGroups:[]},{onDisposeObservable:{addOnce(){}}}));
});

// A stand-in 3D world for the character builder: it counts textures the way the scene does, and its material copy behaves like Babylon's Material.clone,
// which copies every texture (checked against the real engine, 9 Dec 2026) and does not free the copies when the material is disposed.
function tintWorld(){
 const live=new Set(),mats=new Set();let uid=1;
 const observable=()=>{const fns=[];return {addOnce(fn){fns.push(fn);},fire(){for(const fn of fns.splice(0))fn();}};};
 const texture=name=>{const t={name,uniqueId:uid++,hasAlpha:false,wrapU:1,wrapV:1,onDisposeObservable:observable(),getSize:()=>({width:2,height:2}),readPixels:async()=>new Uint8Array(16).fill(200),clone(){return texture(name);},dispose(){if(!live.delete(t))return;t.onDisposeObservable.fire();}};live.add(t);return t;};
 const material=(name,slots)=>{const m={name,...slots,albedoColor:null,getActiveTextures(){return ['albedoTexture','emissiveTexture','detail'].map(k=>m[k]).filter(Boolean);},clone(n){const c=material(n,{});for(const k of ['albedoTexture','emissiveTexture','detail'])if(m[k])c[k]=m[k].clone();return c;},dispose(){mats.delete(m);}};mats.add(m);return m;};
 const node=name=>({name,parent:null,scaling:{setAll(){}},kids:[],onDisposeObservable:observable(),getChildMeshes(){return this.kids;},getScene:()=>scene,dispose(){for(const k of this.kids)k.dispose?.();this.onDisposeObservable.fire();}});
 const scene={onDisposeObservable:observable()};
 return {live,mats,texture,material,node,scene};
}
async function tintedCharacter(w){
 const base=w.texture('suit (Base Color)'),emissive=w.texture('suit (Emissive)'),grain=w.texture('character-grain');
 const suit=w.material('suit',{albedoTexture:base,emissiveTexture:emissive,detail:grain});
 const outfit=Object.assign(w.node('crowd:npc-fixer-fixer.suit'),{material:suit,dispose(){this.onDisposeObservable.fire();}});
 globalThis.BABYLON={TransformNode:function(name){return w.node(name);},RawTexture:{CreateRGBATexture:()=>w.texture('')},Texture:{TRILINEAR_SAMPLINGMODE:3},Color3:{FromHexString:()=>({toLinearSpace(){return this;},scale(){return this;}})}};
 globalThis.VoidCharacterAppearance={CATALOG:{looks:{fixer:{model:'npc-fixer',base:'female',body:'fixer.body',outfit:'fixer.suit',nativeHair:null,accessories:{},topY:1.7,street:false}},hair:{},hairColors:[],clothingColors:[{id:'red',hex:'#aa0000'},{id:'blue',hex:'#0000aa'}]},
  normalize:a=>({look:'fixer',hair:'native',hairColor:null,clothingColor:null,accessories:[],...a}),validate:()=>true,heightScale:()=>1};
 globalThis.VoidCharacterFit={};globalThis.document={baseURI:'http://local/'};globalThis.fetch=async()=>({ok:true,json:async()=>({bodies:{'npc-fixer':{topY:1.7}}})});
 globalThis.VoidCrowd={animate:()=>({dispose(){},play(){}})};
 globalThis.VoidAssets={container:()=>({}),instance:(id,holder)=>{const made=w.node(id+'-model');made.kids=[outfit];holder.kids=[outfit];return made;}};
 delete require.cache[require.resolve('../void-runner/character-assembler.js')];require('../void-runner/character-assembler.js');
 const parent=w.node('parent');
 return {base,emissive,grain,suit,outfit,character:await globalThis.VoidCharacterAssembler.build({clothingColor:'red'},parent,{scene:w.scene})};
}

test('tinting a character\'s clothes leaves no texture copies behind: not on untint, not on dispose, not when the place is unloaded',async()=>{
 const w=tintWorld(),c=await tintedCharacter(w);
 const names=()=>[...w.live].map(t=>t.name).sort();
 assert.notEqual(c.outfit.material,c.suit,'the outfit wears a tinted copy');
 assert.deepEqual(names(),['character-grain','character-grain','grey:suit (Base Color)','suit (Base Color)','suit (Emissive)','suit (Emissive)'],'while tinted: the originals, the grey picture, and the copy\'s own emissive and grain; no stray copy of the colour picture');
 await c.character.set({clothingColor:'blue'});assert.equal(w.live.size,6,'a new colour reuses the same copy');
 await c.character.set({clothingColor:null});
 assert.equal(c.outfit.material,c.suit);assert.deepEqual(names(),['character-grain','grey:suit (Base Color)','suit (Base Color)','suit (Emissive)'],'untinted: only the originals and the shared grey picture remain');
 await c.character.set({clothingColor:'red'});c.character.dispose();
 assert.equal(w.live.size,4,'disposed: the same');assert.equal(w.mats.size,1,'and the material copy is gone');
 // The place is unloaded: the model's textures are disposed, and the grey picture made from one goes with it.
 c.base.dispose();c.emissive.dispose();c.grain.dispose();assert.deepEqual(names(),[],'nothing of this look is left in the scene');
});

test('a tinted character removed with its place, without dispose(), frees its tint as well',async()=>{
 const w=tintWorld(),c=await tintedCharacter(w);
 c.outfit.dispose();   // the place's node tree is disposed; nobody calls character.dispose()
 assert.equal(w.mats.size,1,'the tint material is gone');assert.equal(w.live.size,4,'and so are its texture copies');
});
