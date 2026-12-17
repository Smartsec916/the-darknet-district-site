const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../void-runner/crowd.js');
function fixture(name){
 const callbacks=[],group={name:'idle',from:0,to:10,playing:false,stops:0,
  start(){this.playing=true;},stop(){this.playing=false;this.stops++;},pause(){this.playing=false;},play(){this.playing=true;},goToFrame(){}};
 const node={name,metadata:{animationGroups:[group]},getDescendants:()=>[],onDisposeObservable:{addOnce:f=>callbacks.push(f)},dispose(){for(const f of callbacks)f();}};
 return {node,group};
}
test('player crowd release and lookup exclude isolated guard animations',()=>{
 const a=fixture('player'),b=fixture('private');
 const player=C.animate(a.node,'npc-security','idle'),guard=C.animate(b.node,'npc-security','idle',{isolated:true});
 try{
  assert.equal(C.controller(a.node),player);assert.equal(C.controller(b.node),null);
  assert.equal(C.figures().has(player),true);assert.equal(C.figures().has(guard),false);
  assert.equal(a.group.playing,true);assert.equal(b.group.playing,true);
  const before=b.group.stops;C.release();
  assert.equal(player.controllerCleanupVerified(),true);assert.equal(a.group.playing,false);
  assert.equal(guard.controllerCleanupVerified(),false);assert.equal(b.group.playing,true);assert.equal(b.group.stops,before);
  C.release();assert.equal(b.group.stops,before);
  b.node.dispose();assert.equal(guard.controllerCleanupVerified(),true);assert.equal(b.group.playing,false);
  const after=b.group.stops;guard.dispose();assert.equal(b.group.stops,after);
 }finally{player.dispose();guard.dispose();C.release();}
});
test('independently owned guard controllers do not release each other or an ordinary actor',()=>{
 const a=fixture('private-a'),b=fixture('private-b'),c=fixture('ordinary');
 const x=C.animate(a.node,'npc-security','idle',{isolated:true}),y=C.animate(b.node,'npc-security','idle',{isolated:true}),z=C.animate(c.node,'npc-security','idle');
 try{
  x.dispose();assert.equal(x.controllerCleanupVerified(),true);
  assert.equal(y.controllerCleanupVerified(),false);assert.equal(b.group.playing,true);
  assert.equal(z.controllerCleanupVerified(),false);assert.equal(c.group.playing,true);
  assert.equal(C.controller(c.node),z);
  y.dispose();assert.equal(y.controllerCleanupVerified(),true);assert.equal(c.group.playing,true);
 }finally{x.dispose();y.dispose();z.dispose();C.release();}
});
test('isolated guard clips never start shared animation imports',()=>{
 const a=fixture('private'),saved=globalThis.VoidAnimLibrary,paths=globalThis.VoidNPCPaths;let requested=0;
 globalThis.VoidAnimLibrary={clip(){requested++;return {library:'shared'};}};
 globalThis.VoidNPCPaths={applyAnims(){requested++;throw Error('unexpected shared animation import');}};
 let guard;
 try{
  guard=C.animate(a.node,'npc-security','idle',{isolated:true});guard.play('external/action');
  assert.equal(requested,0);assert.equal(a.group.playing,true);assert.equal(guard.clip,'idle');
 }finally{guard?.dispose();if(saved===undefined)delete globalThis.VoidAnimLibrary;else globalThis.VoidAnimLibrary=saved;if(paths===undefined)delete globalThis.VoidNPCPaths;else globalThis.VoidNPCPaths=paths;C.release();}
});
