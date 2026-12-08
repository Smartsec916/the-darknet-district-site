/* Kiko Bloom "is still having head issues" (the owner, 8 Dec 2026). Her clips are stepped with goToFrame in her own tick before the frame is drawn. The look-at used
   to take its turn off before the scene's animations by applying the inverse turn, which on top of a clip pose that had already moved left the head off by the
   difference, and when the glance ended it put back an old pose: single-frame head jumps of 20-35 degrees. The turn is now taken off by restoring the saved pose,
   and a figure that poses itself before the frame (posedBefore) takes it off at the start of its own tick. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const B=require('../void-runner/vendor/babylon-8.26.0.js');
const source=fs.readFileSync(require.resolve('../void-runner/npc-look.js'),'utf8');
const D=Math.PI/180;

function run(){
 const engine=new B.NullEngine(),scene=new B.Scene(engine);
 try{
  let now=0;const root={BABYLON:B,performance:{now:()=>now}};vm.runInNewContext(source,root);
  const node=new B.TransformNode('kiko',scene),neck=new B.TransformNode('mixamorig:Neck',scene),head=new B.TransformNode('mixamorig:Head',scene);
  neck.parent=node;head.parent=neck;neck.position.y=1.5;head.position.y=.1;
  neck.rotationQuaternion=B.Quaternion.Identity();head.rotationQuaternion=B.Quaternion.Identity();
  const camera=new B.FreeCamera('eyes',new B.Vector3(0,0,0),scene);scene.activeCamera=camera;
  const eye=new B.Vector3(1.2,1.55,1);let look=true;
  const turn=root.VoidNPCLook.trackEncounter(node,()=>false,{focus:()=>look?'glance':null,target:()=>eye,soft:true,posedBefore:true});
  assert.equal(typeof turn?.undo,'function','the figure gets a handle to take the turn off in its own tick');
  // the "clip": a slow head sway set every frame before render, like goToFrame
  const clip=f=>{head.rotationQuaternion.copyFrom(B.Quaternion.RotationYawPitchRoll(Math.sin(f/40)*12*D,Math.sin(f/55)*6*D,0));neck.rotationQuaternion.copyFrom(B.Quaternion.RotationYawPitchRoll(Math.sin(f/70)*5*D,0,0));};
  const forward=()=>{node.computeWorldMatrix(true);neck.computeWorldMatrix(true);head.computeWorldMatrix(true);return B.Vector3.TransformNormal(new B.Vector3(0,0,1),head.getWorldMatrix()).normalize();};
  let prev=null,worst=0,missAtEnd=0;
  for(let f=0;f<700;f++){
   now=f*1000/60;look=f<400;
   turn.undo();clip(f);
   scene.onBeforeAnimationsObservable.notifyObservers(scene);scene.onAfterAnimationsObservable.notifyObservers(scene);
   const fw=forward();
   if(prev)worst=Math.max(worst,Math.acos(Math.min(1,B.Vector3.Dot(prev,fw)))/D);prev=fw;
   if(f===399){const to=eye.subtract(head.getAbsolutePosition()).normalize();missAtEnd=Math.acos(Math.min(1,B.Vector3.Dot(to,fw)))/D;}
  }
  // after the glance the head is back on its clip exactly
  clip(699);const bare=forward();turn.undo();clip(699);scene.onBeforeAnimationsObservable.notifyObservers(scene);scene.onAfterAnimationsObservable.notifyObservers(scene);
  const after=forward();
  return {worst,missAtEnd,rest:Math.acos(Math.min(1,B.Vector3.Dot(bare,after)))/D};
 }finally{scene.dispose();engine.dispose();}
}

test('a figure whose clips are stepped before the frame turns its head smoothly and lets go cleanly',()=>{
 const {worst,missAtEnd,rest}=run();
 assert.ok(worst<8,`no single-frame head jump (worst ${worst.toFixed(1)} degrees)`);
 assert.ok(missAtEnd<6,`the head finds the player's eyes while glancing (off by ${missAtEnd.toFixed(1)} degrees)`);
 assert.ok(rest<.5,`after the glance the head follows its own clip (off by ${rest.toFixed(2)} degrees)`);
});

test('Kiko Bloom takes the head turn off at the start of her own tick',()=>{
 const kiko=fs.readFileSync(require.resolve('../void-runner/kiko-bloom.js'),'utf8');
 assert.match(kiko,/posedBefore:true/);
 assert.match(kiko,/function apply\(dt\)\{lookTurn\?\.undo\?\.\(\);/);
});
