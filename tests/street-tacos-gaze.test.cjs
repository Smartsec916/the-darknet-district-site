const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const B=require('../void-runner/vendor/babylon-8.26.0.js');
const source=fs.readFileSync(require.resolve('../void-runner/npc-look.js'),'utf8');

test('dialogue gaze corrects an animated head sweep and releases it for walking',()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine);
 try{
  let now=0,focus='standing';
  const root={BABYLON:B,performance:{now:()=>now}};
  vm.runInNewContext(source,root);
  const node=new B.TransformNode('host',scene),neck=new B.TransformNode('mixamorig:Neck',scene);
  const head=new B.TransformNode('mixamorig:Head',scene),front=new B.TransformNode('headfront',scene);
  neck.parent=node;head.parent=neck;front.parent=head;head.position.y=1.6;front.position.set(.02,.01,.13);
  const camera=new B.FreeCamera('eyes',new B.Vector3(.65,1.85,1.8),scene);scene.activeCamera=camera;
  camera.getViewMatrix(true);
  root.VoidNPCLook.trackEncounter(node,()=>true,{focus:()=>focus});
  const raw=B.Quaternion.RotationYawPitchRoll(-.45,.12,0);
  function frame(){
   scene.onBeforeAnimationsObservable.notifyObservers(scene);
   head.rotationQuaternion.copyFrom(raw);now+=1000/60;
   scene.onAfterAnimationsObservable.notifyObservers(scene);
   head.computeWorldMatrix(true);front.computeWorldMatrix(true);
  }
  function miss(){
   const h=head.getAbsolutePosition(),face=front.getAbsolutePosition().subtract(h).normalize();
   return Math.acos(Math.min(1,B.Vector3.Dot(face,camera.globalPosition.subtract(h).normalize())));
  }
  for(let i=0;i<120;i++)frame();assert(miss()<.025,'faces the player during an assigned gesture');
  camera.position.set(-1,1.35,1.5);camera.getViewMatrix(true);
  for(let i=0;i<120;i++)frame();assert(miss()<.025,'follows the player sideways and down');
  focus=null;frame();
  assert(Math.abs(B.Quaternion.Dot(head.rotationQuaternion,raw))>.999999,'the walking clip owns the head');
  assert(Math.abs(neck.rotationQuaternion.w)>.999999,'the walking clip owns the neck');
  focus='standing';for(let i=0;i<120;i++)frame();assert(miss()<.025,'resumes on stopping');
 }finally{scene.dispose();engine.dispose();}
});
