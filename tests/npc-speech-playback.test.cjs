const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const file=name=>fs.readFileSync(path.join(__dirname,'../void-runner',name+'.js'),'utf8');
function setup(){
 const observers=()=>{const callbacks=new Set();return {add(fn){callbacks.add(fn);return fn;},remove:fn=>callbacks.delete(fn),emit(){for(const fn of callbacks)fn();},get size(){return callbacks.size;}};};
 const scene={activeCamera:{globalPosition:{}},onBeforeAnimationsObservable:observers(),onAfterAnimationsObservable:observers()};
 const shapes=Object.fromEntries(['visemeaa','visemeO','visemeU','visemeE'].map(name=>[name,{name,influence:0}]));
 const mesh={name:'face',getTotalVertices:()=>100,isInFrustum:()=>true,morphTargetManager:{numTargets:4,getTarget:i=>Object.values(shapes)[i]}};
 const actor={getChildMeshes:()=>[mesh],getScene:()=>scene,isEnabled:()=>true,isDisposed:()=>false,getAbsolutePosition:()=>({})};
 let time=0,bakes=0;const context=vm.createContext({document:{currentScript:{src:'https://test.invalid/npc-lip-sync.js'}},fetch:async()=>({ok:true,json:async()=>({})}),URL,performance:{now:()=>time},BABYLON:{Quaternion:{Identity:()=>({})},Vector3:{DistanceSquared:()=>0}},VoidVoiceImports:{isTranslation:async id=>id==='translated'}});
 vm.runInContext(file('imported-speech'),context);const bake=context.VoidImportedSpeech.bake;context.VoidImportedSpeech.bake=b=>{bakes++;return bake(b);};
 vm.runInContext(file('npc-lip-sync'),context);
 const samples=Float32Array.from({length:8000},(_,i)=>Math.sin(2*Math.PI*180*i/8000)*.5),buffer={sampleRate:8000,duration:1,getChannelData:()=>samples};
 const source=()=>Object.assign(new EventTarget(),{context:{currentTime:.27},buffer});
 return {lip:context.VoidLipSync,actor,scene,shapes,source,bakes:()=>bakes,clock:t=>{time=t;},frame(){scene.onBeforeAnimationsObservable.emit();scene.onAfterAnimationsObservable.emit();},active:()=>Object.values(shapes).some(t=>t.influence>.25)};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('missing hash or authored timing follows decoded original audio and restores the actor at end',async()=>{
 const t=setup();for(const hash of [null,'missing']){
  const source=t.source();t.lip.start({node:t.actor,speaker:'nyx',source,at:0,hash});await flush();t.frame();assert(t.active());
  source.dispatchEvent(new Event('ended'));assert(!t.active());assert.equal(t.scene.onAfterAnimationsObservable.size,0);
 }assert.equal(t.bakes(),1);
});
test('cancelled audio, translations and radio without a local actor leave faces at rest',async()=>{
 const t=setup(),source=t.source();
 t.lip.start({node:t.actor,speaker:'nyx',source,at:0,hash:'cancelled'})();
 t.lip.start({node:t.actor,speaker:'milked-fish',source,at:0,hash:'dub',original:false});
 t.lip.start({node:t.actor,speaker:'milked-fish',source,at:0,hash:'translated',imported:true});
 t.lip.start({speaker:'radio',source,at:0});await flush();t.frame();
 assert.equal(t.bakes(),0);assert(!t.active());assert.equal(t.scene.onAfterAnimationsObservable.size,0);
});
test('system voice moves the chosen actor and cancels cleanly',()=>{
 const t=setup(),utterance=Object.assign(new EventTarget(),{rate:1,text:'aaa'});
 const stop=t.lip.systemVoice(t.actor,'nyx',utterance);t.clock(90);t.frame();assert(t.active());stop();assert(!t.active());
});
test('a costume morph cannot substitute for the mouth when testing visibility',()=>{
 const t=setup(),face=t.actor.getChildMeshes()[0],dress={...face,name:'dress',morphTargetManager:{numTargets:1,getTarget:()=>({name:'fabric fold',influence:0})}};
 assert.equal(t.lip.inspect({getChildMeshes:()=>[dress,face]}).face,face);
});
