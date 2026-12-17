const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const B=require('../void-runner/vendor/babylon-8.26.0.js');
const source=fs.readFileSync(require.resolve('../void-runner/npc-look.js'),'utf8');

test('speakers with tilted or mirrored rigs keep their brow level while facing the player',()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine);
 try{
  let now=0;
  const root={BABYLON:B,performance:{now:()=>now},VoidBabylon:{scene},walkingLocation:{},walker:{},update(){}};
  vm.runInNewContext(source,root);
  const actor=new B.TransformNode('resident',scene);actor.metadata={character:'resident'};
  const neck=new B.TransformNode('mixamorig:Neck',scene),head=new B.TransformNode('mixamorig:Head',scene);
  const front=new B.TransformNode('mixamorig:headfront',scene),top=new B.TransformNode('mixamorig:HeadTop_End',scene);
  neck.parent=actor;head.parent=neck;front.parent=top.parent=head;
  neck.position.y=1.45;head.position.y=.05;front.position.set(-.0074,-.0349,.0724);top.position.y=.24;
  const cam=new B.FreeCamera('eyes',new B.Vector3(0,1.6,2),scene);scene.activeCamera=cam;
  root.speech={lines:[{who:'resident'}],index:0};root.update();
  const raw=B.Quaternion.RotationYawPitchRoll(-.9,.25,-.8);
  for(const scale of [1,-1])for(const x of [-1.2,0,1.2]){
   actor.scaling.z=scale;cam.position.x=x;cam.position.z=scale*2;cam.getViewMatrix(true);
   for(let i=0;i<150;i++){
    scene.onBeforeAnimationsObservable.notifyObservers(scene);
    head.rotationQuaternion??=B.Quaternion.Identity();head.rotationQuaternion.copyFrom(raw);
    now+=1000/60;scene.onAfterAnimationsObservable.notifyObservers(scene);
   }
   const m=head.computeWorldMatrix(true),face=B.Vector3.TransformNormal(front.position,m).normalize();
   const up=B.Vector3.TransformNormal(top.position,m).normalize(),right=B.Vector3.Cross(B.Axis.Y,face).normalize();
   assert(B.Vector3.Dot(face,cam.position.subtract(head.getAbsolutePosition()).normalize())>.998,JSON.stringify({scale,x,gaze:root.VoidNPCLook.current,face:face.asArray()}));
   assert(Math.abs(B.Vector3.Dot(right,up))<.025,'head rolled sideways');
   assert(up.y>.75,'head upside down');
  }
  scene.onBeforeAnimationsObservable.notifyObservers(scene);
  assert(Math.abs(B.Quaternion.Dot(raw,head.rotationQuaternion))>.99999,'remove the gaze before the next animation');
 }finally{scene.dispose();engine.dispose();}
});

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
