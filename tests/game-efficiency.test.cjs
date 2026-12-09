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
