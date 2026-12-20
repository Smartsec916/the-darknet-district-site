'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const club=require('../void-runner/low-quay-club.js');
const B=require('../void-runner/vendor/babylon-8.26.0.js');

test('Plug & Play serves three booths, greets once per visit and keeps TALK on Nia',async t=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),owned=[],parent=new B.TransformNode('club',scene);
 const item={id:club.NIA.action,position:[0,1.7,0]};
 global.walkingLocation={interactions:[item]};
 global.VoidQuayStoryFreight=require('../void-runner/quay-story-freight.js');
 const requests=[];
 global.VoidAssets={ownInstance(){},async loadContainer({src}){
  requests.push(src);
  const clips=src.endsWith('-nia.vrpak')?['Waiting','Walking']:['Waiting','Walking','Serving','CarryWalk','Greeting'];
  return {dispose(){},instantiateModelsToScene(prefix){
   return {rootNodes:[new B.TransformNode(prefix('mixamorig:LeftHand'),scene)],
    animationGroups:clips.map(name=>({name:prefix(name),start(){},stop(){},from:0,to:120,targetedAnimations:[]}))};
  }};
 }};
 t.after(()=>{
  for(const resource of owned)resource.dispose();
  engine.dispose();delete global.speech;delete global.walkingLocation;delete global.VoidAssets;delete global.VoidQuayStoryFreight;
 });
 const staff=club.local.diningStaff({B,scene,owned,parent,Y:0,mat:()=>new B.StandardMaterial('tray',scene)},false);
 let time=0;
 function tick(x,seconds){
  const [wx,wz]=club.east.toWorld(x,371);
  for(let i=0;i<seconds*20;i++)staff.tick(time+=.05,{x:wx,z:wz});
 }
 tick(25,1);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(requests.length,3);
 assert.ok(requests.every(src=>/^assets\/models\/crowd\/plugplay-(nia|lyra|raze)\.vrpak$/.test(src)));
 const {hosts,givers,dishes}=staff.state,[nia]=givers;
 assert.equal(hosts.length,2);
 const distance=()=>Math.hypot(nia.holder.position.x-27,nia.holder.position.z-371);
 tick(27,.3);
 const at=nia.holder.position.clone();
 global.speech={lines:[{who:'nia'}]};
 tick(27,12);
 assert.equal(nia.clip,nia.clips.get('Waiting'));
 assert.ok(nia.holder.position.equals(at));
 global.speech=null;
 tick(27,6);
 assert.ok(distance()>1.4&&distance()<1.7);
 assert.deepEqual([item.position[0],item.position[2]],club.east.toWorld(nia.holder.position.x,nia.holder.position.z));
 const walls=club.local.solids(),visits=new Map();
 for(let sec=0;sec<240;sec++){
  tick(27,1);
  for(const actor of [nia,...hosts]){
   const {x,z}=actor.holder.position;
   assert.ok(!walls.some(b=>Math.abs(x-b.position[0])<b.size[0]/2+.2&&Math.abs(z-b.position[2])<b.size[2]/2+.2),actor.id);
   if(actor.carrying)visits.set(actor.id,sec);
  }
 }
 assert.deepEqual([...dishes.keys()].sort(),[0,1,2]);
 for(const actor of [nia,...hosts])assert.ok(visits.get(actor.id)>180,actor.id+' keeps serving');
 assert.equal(nia.greeting,false);
 tick(25,1);tick(27,1);for(let i=0;i<14&&!nia.wait;i++)tick(27,1);
 assert.ok(distance()<1.7);
 assert.equal(requests.length,3);
});
