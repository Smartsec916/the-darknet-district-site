const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../void-runner/crowd.js');
function fixture(){
 const groups=['idle','watch'].map(name=>({name,from:0,to:30,start(){},goToFrame(){},stop(){this.stops=(this.stops||0)+1;if(this.fail)throw new Error('stop refused');}}));
 const node={name:'gate-human',metadata:{animationGroups:groups},getDescendants:()=>[],onDisposeObservable:{addOnce(fn){node.onDispose=fn;}}};
 return {node,groups};
}
test('crowd teardown clears exact controller lookup and live membership',()=>{
 const {node}=fixture(),c=C.animate(node,'npc-security','idle');
 assert.equal(C.controller(node),c);assert.equal(C.figures().has(c),true);
 assert.equal(c.controllerCleanupVerified(),false);c.dispose();
 assert.equal(C.controller(node),null);assert.equal(C.figures().has(c),false);
 assert.equal(c.controllerCleanupVerified(),true);c.dispose();assert.equal(c.controllerCleanupVerified(),true);
});
test('old controller teardown does not erase a replacement lookup',()=>{
 const {node}=fixture(),a=C.animate(node,'npc-security','idle'),b=C.animate(node,'npc-security','idle');
 a.dispose();assert.equal(C.controller(node),b);assert.equal(C.figures().has(b),true);assert.equal(a.controllerCleanupVerified(),true);
 b.dispose();assert.equal(C.controller(node),null);assert.equal(b.controllerCleanupVerified(),true);
});
test('throwing stop still attempts remaining groups and removes controller without certifying cleanup',()=>{
 const {node,groups}=fixture(),c=C.animate(node,'npc-security','idle'),prior=groups[1].stops;
 groups[0].fail=true;assert.throws(()=>c.dispose(),/stop refused/);
 assert.equal(groups[1].stops,prior+1);assert.equal(C.controller(node),null);assert.equal(C.figures().has(c),false);
 assert.equal(c.controllerCleanupVerified(),false);c.dispose();assert.equal(c.controllerCleanupVerified(),false);
});
test('node disposal callback removes its controller',()=>{
 const {node}=fixture(),c=C.animate(node,'npc-security','idle');node.onDispose();
 assert.equal(C.controller(node),null);assert.equal(C.figures().has(c),false);assert.equal(c.controllerCleanupVerified(),true);
});
