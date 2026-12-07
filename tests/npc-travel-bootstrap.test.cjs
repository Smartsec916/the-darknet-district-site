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
