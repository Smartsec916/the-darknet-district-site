'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const modules=['ncz-npc-ownership.js','ncz-npc-destination.js'];
test('game bootstrap loads each NPC travel foundation once before gate transit',()=>{
 const html=read('void-runner.html');
 assert.equal(read('static/void-runner.html'),html,'both checked-in game entrypoints must match');
 const scripts=[...html.matchAll(/<script type="text\/tdd-game" src="([^"]+)"><\/script>/g)].map(m=>m[1]);
 const transit=scripts.indexOf('void-runner/ncz-gate-transit.js');
 assert.ok(transit>=2);
 assert.deepEqual(scripts.slice(transit-2,transit),modules.map(n=>'void-runner/'+n));
 for(const n of modules)assert.equal(scripts.filter(s=>s==='void-runner/'+n).length,1);
});
test('browser-loaded travel foundations only expose factories; loading does not mount or move actors',()=>{
 const context=vm.createContext({});
 for(const n of modules)vm.runInContext(read('void-runner/'+n),context,{filename:n});
 assert.deepEqual(Object.keys(context).sort(),['VoidNpcDestination','VoidNpcOwnership']);
 assert.equal(typeof context.VoidNpcDestination.createDestinationMount,'function');
 assert.equal(typeof context.VoidNpcOwnership.createOwnershipLedger,'function');
 const ledger=context.VoidNpcOwnership.createOwnershipLedger();
 assert.equal(ledger.read('test','test'),null);
});

const gatePolicyKeys=['actorHandoffContext','actorEntryAllowed','actorScanAllowed','onActorSourceScanComplete','actorSettlementVerified','actorRetiredSettlementAllowed'];
function gateFixture(){
 const calls=[],policy=Object.fromEntries(gatePolicyKeys.map(key=>[key,function(request){calls.push([key,request,this]);return request;}]));
 let mount={gateSourcePolicy:()=>policy};
 const bridge=require('../void-runner/ncz-gate-transit.js').createMountedGatePolicyBridge(()=>mount);
 return {policy,bridge,calls,get mount(){return mount;},set mount(v){mount=v;}};
}
test('browser gate bridge is absent by default and rejects incomplete driver bundles',()=>{
 const f=gateFixture();f.mount=null;
 for(const key of gatePolicyKeys)assert.equal(f.bridge[key],undefined);
 f.mount={gateSourcePolicy:()=>({actorHandoffContext:()=>({})})};
 for(const key of gatePolicyKeys)assert.equal(f.bridge[key],undefined);
});
test('browser gate bridge dispatches all six trusted callbacks without copying or replacing evidence',()=>{
 const f=gateFixture(),proof=Object.freeze({});
 for(const key of gatePolicyKeys){assert.equal(f.bridge[key](proof),proof);assert.deepEqual(f.calls.at(-1),[key,proof,f.policy]);}
 const deps=Object.defineProperties({},Object.getOwnPropertyDescriptors(f.bridge));
 f.mount=null;
 for(const key of gatePolicyKeys)assert.equal(deps[key],undefined);
});
test('captured gate callback denies mount replacement, callback replacement and in-call invalidation',()=>{
 for(const key of gatePolicyKeys){
  const f=gateFixture(),request={},saved=f.bridge[key];f.mount={gateSourcePolicy:()=>f.policy};assert.equal(saved(request),false);assert.equal(f.calls.length,0);
  const g=gateFixture(),previous=g.bridge[key];g.policy[key]=()=>true;assert.equal(previous(request),false);
  const h=gateFixture();h.policy[key]=()=>{h.mount=null;return true;};assert.equal(h.bridge[key](request),false);
 }
});
test('mounted scheduler exposes its driver only in the exact authenticated street scope',()=>{
 const source=read('void-runner/npc-made.js'),a=source.indexOf('  function gateSourcePolicy(){'),b=source.indexOf('  function sourceSuppressed(id){',a);
 assert.ok(a>=0&&b>a);
 const self={},user={uid:'pilot'},where={scene:'street',quarter:'avenue'},district={quarter:'avenue',gates:{quarter:'avenue'},streetPair:{made:self}};
 const root={VoidBabylon:{district}},location={id:'neochinatown',area:'street',quarter:'avenue'},policy={};
 let current=true;
 const get=new Function('root','where','self','mountedUser','mountedAccount','sourceOwnership','retirementScopeCurrent','wl',source.slice(a,b)+'return gateSourcePolicy;');
 const fn=get(root,where,self,user,'pilot',policy,()=>current,()=>location);
 assert.equal(fn(),policy);current=false;assert.equal(fn(),null);current=true;
 user.uid='other';assert.equal(fn(),null);user.uid='pilot';district.streetPair.made={};assert.equal(fn(),null);
 district.streetPair.made=self;location.quarter='port';assert.equal(fn(),null);location.quarter='avenue';district.gates.quarter='port';assert.equal(fn(),null);
 assert.equal(get(root,where,self,user,'pilot',null,()=>true,()=>location)(),null);
});
test('game browser wiring keeps dynamic policy getters and does not create an autonomous driver',()=>{
 const gate=read('void-runner/ncz-gate-transit.js'),made=read('void-runner/npc-made.js');
 assert.ok(gate.includes('const mountedPolicies=createMountedGatePolicyBridge('));
 assert.ok(gate.includes('Object.getOwnPropertyDescriptors(mountedPolicies)'));
 assert.ok(made.includes('restoreSource,gateSourcePolicy,dispose()'));
 assert.ok(made.includes('sourceOwnership=null'));
});

function streetPairMountFixture({missing=false,failMade=false,failDispose=false}={}){
 const source=read('void-runner/npc-made.js'),a=source.indexOf('(function wrap(){'),b=source.indexOf(' // the inside of Milked',a);
 assert.ok(a>=0&&b>a);
 const calls=[],options={where:{scene:'street',quarter:'avenue'},sourceLedger:{},sourceGeneration:3};
 const pair={tick(dt){calls.push(['pair tick',dt]);},dispose(){calls.push(['pair dispose']);}};
 const made={tick(dt){calls.push(['made tick',dt]);},dispose(){calls.push(['made dispose']);if(failDispose)throw Error('made disposal');}};
 const root={VoidStreetPair:{start(o){calls.push(['pair start',o]);return missing?null:pair;}}};
 const start=o=>{calls.push(['made start',o]);if(failMade)throw Error('made mount');return made;};
 const install=new Function('root','start',source.slice(a,b));
 install(root,start);install(root,start);
 return {calls,options,pair,made,root};
}
test('failed street pair construction must not start an orphaned made-NPC scheduler',()=>{
 const f=streetPairMountFixture({missing:true});
 assert.equal(f.root.VoidStreetPair.start(f.options),null);
 assert.deepEqual(f.calls,[['pair start',f.options]]);
});
test('trusted mount options reach the exact scheduler once and disposal precedes the base pair',()=>{
 const f=streetPairMountFixture(),p=f.root.VoidStreetPair.start(f.options);
 assert.equal(p,f.pair);assert.equal(p.made,f.made);
 assert.equal(f.calls[0][1],f.options);assert.equal(f.calls[1][1],f.options);
 p.tick(.08);p.dispose();
 assert.deepEqual(f.calls,[['pair start',f.options],['made start',f.options],['pair tick',.08],['made tick',.08],['made dispose'],['pair dispose']]);
});
test('failed made mount leaves original pair usable and failed made disposal still cleans base pair',()=>{
 const f=streetPairMountFixture({failMade:true}),p=f.root.VoidStreetPair.start(f.options);
 assert.equal(p,f.pair);assert.equal(p.made,undefined);p.tick(.08);p.dispose();
 assert.deepEqual(f.calls.map(x=>x[0]),['pair start','made start','pair tick','pair dispose']);
 const g=streetPairMountFixture({failDispose:true}),q=g.root.VoidStreetPair.start(g.options);
 q.dispose();assert.deepEqual(g.calls.map(x=>x[0]),['pair start','made start','made dispose','pair dispose']);
});

function interiorMountFixture(source,{missing=false,failMade=false,failDispose=false}={}){
 const a=source.indexOf('(function wrapMilked(){'),b=source.indexOf(' // TALK TO <NAME>',a);
 assert.ok(a>=0&&b>a);
 const calls=[],options={scene:{},parent:{},where:{scene:'ignored'}};
 const root={VoidMadeNPCs:{}};
 for(const key of ['VoidMilked','VoidCorporate','VoidTemple']){
  root[key]={build(o){calls.push(['base build',key,o]);return missing?null:{
   tick(t){calls.push(['base tick',key,t]);return key;},
   dispose(){calls.push(['base dispose',key]);return key;}
  };}};
 }
 const start=o=>{calls.push(['made start',o]);if(failMade)throw Error('made mount');return {
  tick(dt){calls.push(['made tick',dt]);},
  dispose(){calls.push(['made dispose']);if(failDispose)throw Error('made disposal');}
 };};
 const install=new Function('root','start','performance',source.slice(a,b));
 install(root,start,{now:()=>1000});install(root,start,{now:()=>1000});
 return {root,calls,options};
}
for(const [key,sceneId] of [['VoidMilked','milked'],['VoidCorporate','corporate'],['VoidTemple','temple']]){
 test(sceneId+' failed base mount cannot start an orphaned made-NPC scheduler',()=>{
  const f=interiorMountFixture(read('void-runner/npc-made.js'),{missing:true});
  assert.equal(f.root[key].build(f.options),null);
  assert.deepEqual(f.calls,[['base build',key,f.options]]);
 });
 test(sceneId+' preserves exact scene options, tick order and cleanup after made disposal failure',()=>{
  const f=interiorMountFixture(read('void-runner/npc-made.js'),{failDispose:true});
  const h=f.root[key].build(f.options);assert.ok(h.made);
  assert.deepEqual(f.calls[1],['made start',{...f.options,where:{scene:sceneId}}]);
  assert.equal(h.tick(2),key);assert.equal(h.dispose(),key);
  assert.deepEqual(f.calls.map(x=>x[0]),['base build','made start','base tick','made tick','made dispose','base dispose']);
  const g=interiorMountFixture(read('void-runner/npc-made.js'),{failMade:true});
  const q=g.root[key].build(g.options);assert.equal(q.made,undefined);
  assert.equal(q.tick(2),key);assert.equal(q.dispose(),key);
  assert.deepEqual(g.calls.map(x=>x[0]),['base build','made start','base tick','base dispose']);
 });
}
