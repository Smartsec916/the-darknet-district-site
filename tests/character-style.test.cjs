const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../void-runner/character-appearance.js'),V=require('../void-runner/npc-variants.js');

test('each selectable model has one original and changes style without replacing the rig',async()=>{
 const groups=new Map();
 for(const [id,l] of Object.entries(A.CATALOG.looks)){
  if(l.retired||!l.street)continue;
  if(!groups.has(l.model))groups.set(l.model,[]);
  groups.get(l.model).push(id);
 }
 let animations=0,paint;
 globalThis.VoidCharacterAppearance=A;
 globalThis.BABYLON={TransformNode:class{dispose(){this.disposed=true;}}};
 globalThis.VoidAssets={container:()=>true,instance:()=>({scaling:{setAll(){}}})};
 globalThis.VoidCrowd={animate(){animations++;}};
 globalThis.VoidNPCVariants={colour:V.colour,apply(node,model,v){paint=[model,v.id||v];}};
 require('../void-runner/character-assembler.js');
 for(const [model,ids] of groups){
  const originals=ids.filter(id=>A.CATALOG.looks[id].variant==='orig');
  assert.equal(originals.length,1,model);
  const actor=await VoidCharacterAssembler.build(A.defaults(originals[0]),null,{scene:{}});
  const node=actor.node,count=animations;
  for(const id of ids){
   const next=A.defaults(id);
   await actor.set({...next,clothingColor:'crimson'});
   assert.deepEqual(paint,[model,'cc-crimson']);
   await actor.set(next);
   assert.deepEqual(paint,[model,A.CATALOG.looks[id].variant]);
   assert.equal(actor.appearance.look,id);
   assert.equal(actor.node,node);
   assert.equal(animations,count);
   assert.ok(!node.disposed);
  }
  actor.dispose();
 }
});
