const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const B=require('../void-runner/vendor/babylon-8.26.0.js');

function setup(t){
 const engine=new B.NullEngine(),scene=new B.Scene(engine);
 t.after(()=>{scene.dispose();engine.dispose();});
 scene.activeCamera=new B.FreeCamera('eye',new B.Vector3(.2,1.7,3),scene);
 scene.activeCamera.getViewMatrix(true);
 let now=0;
 const env={BABYLON:B,performance:{now:()=>now},VoidBabylon:{scene},update(){},walkingLocation:{},walker:{},speech:null};
 for(const file of ['npc-look','idle-life'])vm.runInNewContext(fs.readFileSync(require.resolve('../void-runner/'+file+'.js'),'utf8'),env);
 function actor(id){
  const node=new B.TransformNode(id,scene);node.metadata={character:id};
  const parts={};let parent=node;
  for(const name of ['Hips','Spine','Neck','Head']){
   const part=parts[name]=new B.TransformNode('mixamorig:'+name,scene);
   part.parent=parent;parent=part;part.rotationQuaternion=B.Quaternion.Identity();
  }
  parts.Head.position.y=1.54;node.computeWorldMatrix(true);
  return {node,parts};
 }
 function frames(n){for(let i=0;i<n;i++){
  now+=1000/60;env.update();
  scene.onBeforeAnimationsObservable.notifyObservers(scene);
  scene.onAfterAnimationsObservable.notifyObservers(scene);
 }}
 return {env,actor,frames};
}

test('a new speaker gets eye contact immediately, including quick replies and player turns',t=>{
 const {env,actor,frames}=setup(t);
 const a=actor('admin'),b=actor('iris');
 const say=(who,n)=>{env.speech={lines:[{who}],index:0};frames(n);};
 say('admin',120);assert.ok(env.VoidNPCLook.current.miss<1);
 say('iris',1);assert.equal(env.VoidNPCLook.current.character,'iris');
 assert.ok(env.VoidNPCLook.focused(a.node)&&env.VoidNPCLook.focused(b.node));
 say('admin',5);say('you',60);assert.equal(env.VoidNPCLook.current.character,'admin');
 assert.ok(env.VoidNPCLook.current.miss<1);
 env.speech=null;frames(150);assert.equal(env.VoidNPCLook.current,null);
 assert.ok(!env.VoidNPCLook.focused(a.node)&&!env.VoidNPCLook.focused(b.node));
});

test('a wide idle settles on a sampled pose without editing the shared Babylon animation',t=>{
 const {env,actor,frames}=setup(t),{node,parts}=actor('merchant');
 const group={from:0,to:32,targetedAnimations:['Hips','Neck','Head'].map(name=>{
  const animation=new B.Animation(name,'rotationQuaternion',30,B.Animation.ANIMATIONTYPE_QUATERNION);
  animation.setKeys([0,.85,0].map((v,i)=>({frame:i*16,value:B.Quaternion.RotationYawPitchRoll(v,0,0)})));
  parts[name].rotationQuaternion.copyFrom(animation.evaluate(16));return {animation,target:parts[name]};
 })};
 const layer=env.VoidIdleLife.standing(node,()=>true,{group:()=>group});
 frames(50);assert.ok(Math.abs(parts.Neck.rotationQuaternion.toEulerAngles().y-.85*.115)<.001);
 layer.dispose();assert.ok(Math.abs(parts.Neck.rotationQuaternion.toEulerAngles().y-.85)<.001);
 assert.ok(Math.abs(group.targetedAnimations[1].animation.evaluate(16).toEulerAngles().y-.85)<.001);
});
