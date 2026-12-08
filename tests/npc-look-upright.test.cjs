/* Kiko Bloom's head "gets all weird" (the owner, 8 Dec 2026): standing close beside a figure, the look-at turned the head in one diagonal swing, which tipped it
   onto one ear. The turn is now a turn about the vertical followed by a nod, so a head that starts upright stays upright while it still finds the player's eyes. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const B=require('../void-runner/vendor/babylon-8.26.0.js');
const source=fs.readFileSync(require.resolve('../void-runner/npc-look.js'),'utf8');

test('a glancing head stays upright when the player is close, to one side and above or below',()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine);
 try{
  let now=0;
  const root={BABYLON:B,performance:{now:()=>now}};
  vm.runInNewContext(source,root);
  const node=new B.TransformNode('kiko',scene),neck=new B.TransformNode('mixamorig:Neck',scene),head=new B.TransformNode('mixamorig:Head',scene);
  neck.parent=node;head.parent=neck;neck.position.y=1.5;head.position.y=.1;node.rotation.y=Math.PI/2;
  neck.rotationQuaternion=B.Quaternion.Identity();head.rotationQuaternion=B.Quaternion.Identity();
  const camera=new B.FreeCamera('eyes',new B.Vector3(0,0,0),scene);scene.activeCamera=camera;let eye=null;
  root.VoidNPCLook.trackEncounter(node,()=>false,{focus:()=>'glance',target:()=>eye,soft:true});
  const frame=()=>{scene.onBeforeAnimationsObservable.notifyObservers(scene);neck.rotationQuaternion.copyFrom(B.Quaternion.Identity());head.rotationQuaternion.copyFrom(B.Quaternion.Identity());
   now+=1000/60;scene.onAfterAnimationsObservable.notifyObservers(scene);head.computeWorldMatrix(true);};
  for(const [x,y,z] of [[1.2,1.65,.9],[.8,1.1,-1],[1.4,2.1,-.6],[.6,1.2,.9]]){
   eye=new B.Vector3(x,y,z);camera.position.copyFrom(eye);
   for(let i=0;i<180;i++)frame();
   const m=head.getWorldMatrix(),face=B.Vector3.TransformNormal(B.Axis.Z,m).normalize(),up=B.Vector3.TransformNormal(B.Axis.Y,m).normalize();
   const side=B.Vector3.Cross(B.Axis.Y,face).normalize(),roll=Math.asin(Math.abs(B.Vector3.Dot(up,side)))*180/Math.PI;
   const want=eye.subtract(head.getAbsolutePosition()).normalize(),miss=Math.acos(Math.min(1,B.Vector3.Dot(face,want)))*180/Math.PI;
   assert(roll<1,`head tipped ${roll.toFixed(1)}° onto one ear for eyes at ${[x,y,z]}`);
   assert(miss<35,`still turns toward eyes at ${[x,y,z]} (off by ${miss.toFixed(1)}°)`);
  }
 }finally{scene.dispose();engine.dispose();}
});
