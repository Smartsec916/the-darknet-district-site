// Fault injection on the actual robot builder, with a simulated recursive Babylon scene hierarchy.
// The imported model and held weapon use container-owned materials; primitive materials belong to the caller.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../void-runner/corporate-actors.js'),'utf8');
function setup(mode){
 const scene={meshes:[],transformNodes:[]}, own=[], all=[], calls=[];
 const shared={disposed:0,textureDisposals:0,dispose(){this.disposed++;this.textureDisposals++;}};
 const vec=()=>({x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;},scale(){return this;}});
 function item(name,key){const v={name,position:vec(),rotation:vec(),scaling:vec(),parent:null,metadata:{animationGroups:[]},done:false,setEnabled(){},
   getDescendants(){return all.filter(n=>!n.done&&n.parent===this).flatMap(n=>[n,...n.getDescendants()]);},
   getChildMeshes(){return this.getDescendants().filter(n=>scene.meshes.includes(n));},
   dispose(noRecurse=false,materials=false){if(this.done)return;calls.push([name,materials]);if(this.refuse){this.refuse=false;if(mode==='throw')throw Error('first model disposal');return;}
    if(!noRecurse)for(const n of all.filter(n=>!n.done&&n.parent===this))n.dispose(false,materials);
    if(materials&&this.material)this.material.dispose();this.done=true;const i=scene[key].indexOf(this);if(i>=0)scene[key].splice(i,1);
   }};all.push(v);scene[key].push(v);return v;}
 const mesh=name=>item(name,'meshes'), transform=name=>item(name,'transformNodes');
 function obs(){const observers=[];return {observers,add(fn){const o={fn};observers.push(o);return o;},remove(o){const i=observers.indexOf(o);if(i>=0)observers.splice(i,1);}};}
 scene.onBeforeRenderObservable=obs();scene.onAfterAnimationsObservable=obs();
 const B={TransformNode:function(name){return transform(name);},StandardMaterial:function(){return {disposed:0,dispose(){this.disposed++;}};},
  Color3:Object.assign(function(){return vec();},{FromHexString:vec,Black:vec}),Vector3:function(){},Quaternion:class{},
  MeshBuilder:{CreateBox:mesh,CreateCylinder:mesh,CreateSphere:mesh,CreateTube:mesh},Mesh:{MergeMeshes:list=>list[0]}};
 let imported,gun;const A={container:()=>true,instance(id,parent){const n=transform(id);n.parent=parent;const m=mesh(id+'-mesh');m.parent=n;m.material=shared;
   if(id==='model'){imported=n;n.refuse=mode==='silent'||mode==='throw';const hand=transform('mixamorig:RightHand');hand.parent=n;}
   else gun=n;return n;},onLoaded(){return ()=>{};},instanceAnimationCleanupVerified:n=>n.done};
 const C={robotModel:()=>({id:'model',held:{id:'weapon',hand:'RightHand',pos:[],quat:[],scale:[]}}),animate:()=>({dispose(){}})};
 const module={exports:{}};new Function('module','globalThis',source)(module,mode==='fallback'?{}:{VoidAssets:A,VoidCrowd:C});
 const robot=module.exports.buildRobot({B,scene,parent:null,own,id:'fixture'});
 return {robot,own,shared,calls,get imported(){return imported;},get gun(){return gun;}};
}
for(const mode of ['silent','throw'])test('recursive robot cleanup preserves shared model and held material after '+mode+' disposal failure',()=>{
 const s=setup(mode);assert.ok(s.imported&&s.gun);s.robot.dispose();
 assert.equal(s.imported.done,true);assert.equal(s.gun.done,true);assert.equal(s.shared.disposed,0);assert.equal(s.shared.textureDisposals,0);
 assert.ok(s.calls.some(([name,materials])=>name==='robot-fixture'&&materials===false));
});
for(const mode of ['normal','fallback'])test('primitive material disposal stays with explicit owner: '+mode,()=>{
 const s=setup(mode);s.robot.dispose();assert.ok(s.own.length>0);assert.ok(s.own.every(m=>m.disposed===0));
 for(const m of s.own)m.dispose();assert.ok(s.own.every(m=>m.disposed===1));assert.equal(s.shared.disposed,0);
});
