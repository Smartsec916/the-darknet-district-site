const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const B=require('../void-runner/vendor/babylon-8.26.0.js');

function setup(t){
 const engine=new B.NullEngine(),scene=new B.Scene(engine);
 t.after(()=>{scene.dispose();engine.dispose();});
 scene.activeCamera=new B.FreeCamera('eye',new B.Vector3(.2,1.7,3),scene);
 scene.activeCamera.getViewMatrix(true);
 let now=0;
 const env={BABYLON:B,performance:{now:()=>now},VoidBabylon:{scene},update(){},walkingLocation:{},walker:{},speech:null};
 let seed=10;env.Math=Object.create(Math);env.Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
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

test('every talkable humanoid in the shipped mission roster resolves by the name used in lines',t=>{
 const {env,actor,frames}=setup(t);
 const givers=require('../void-runner/mission-givers.js').roster({people:[],story:{}});
 env.VoidLiveContent={env:{givers}};
 for(const g of givers.filter(g=>g.canTalk)){
  const {node}=actor(g.id);
  env.speech={lines:[{who:g.say}],index:0};frames(2);
  if(['street-cat','landing-terminal'].includes(g.id))assert.ok(!env.VoidNPCLook.focused(node));
  else assert.ok(env.VoidNPCLook.focused(node),g.id+' via '+g.say);
  node.dispose();env.speech=null;frames(1);
 }
});

test('a named visitor, a bound freight actor and a selected duplicate get their own gaze',t=>{
 const {env,actor,frames}=setup(t),api=env.VoidNPCLook;
 const a=actor('same'),b=actor('same'),p=actor('visitor-3'),f=actor('receiver'),avatar=actor('player-avatar');
 p.node.metadata.name='Vale';f.node.metadata=null;
 env.VoidLipSync={bound:id=>id==='warehouse-receiver'?f.node:null};
 const say=line=>{env.speech={lines:[line],index:0};frames(2);};
 say({who:'Vale'});assert.ok(api.focused(p.node));
 say({who:'warehouse-receiver'});assert.ok(api.focused(f.node));
 say({who:'same',actor:b.node});assert.ok(api.focused(b.node));assert.ok(!api.focused(a.node));
 say({who:'Someone else',actor:avatar.node});frames(160);assert.equal(api.current,null);
 env.speech={scene:'transmission',lines:[{who:'Vale'}],index:0};frames(60);assert.equal(api.current,null);
});

test('a rig arriving late acquires and then reacquires the current line without restarting speech',t=>{
 const {env,actor,frames}=setup(t);
 env.speech={lines:[{who:'Guide'}],index:0};frames(15);
 const a=actor('guide');frames(40);assert.ok(env.VoidNPCLook.focused(a.node));
 a.node.dispose();frames(5);const b=actor('guide');frames(45);assert.ok(env.VoidNPCLook.focused(b.node));
});

test('conversation movements vary, listen during replies and leave the original pose intact',t=>{
 const {env,actor,frames}=setup(t),a=actor('speaker'),api=env.VoidNPCLook;
 const line={who:'speaker',text:'A long line.'};
 env.speech={lines:[line,{who:'You'}],index:0};
 const seen=[];
 function collect(phase){
  let prev;
  for(let i=0;i<1800;i++){
   frames(1);
   const c=api.current;
   assert.equal(c.phase,phase);
   if(c.gesture&&c.gesture!==prev){
    assert.ok(!seen.slice(-2).includes(c.gesture),'recent repeat '+c.gesture);
    seen.push(c.gesture);
   }
   prev=c.gesture;
  }
 }
 collect('speaking');assert.ok(new Set(seen).size>=4);
 env.speech.index=1;frames(60);const spoken=seen.length;
 collect('listening');assert.ok(new Set(seen.slice(spoken)).size>=3);
 env.speech=null;frames(160);
 for(const part of Object.values(a.parts))assert.ok(part.rotationQuaternion.equals(B.Quaternion.Identity()),part.name);
});

test('scripted gestures, walking, reduced motion and companions do not get extra motions',t=>{
 const {env,actor,frames}=setup(t),a=actor('actor'),control={clip:'walk'};
 env.VoidCrowd={controller:n=>n===a.node?control:null};
 const line={who:'actor'};env.speech={lines:[line],index:0};
 function quiet(){for(let i=0;i<110;i++){frames(1);assert.equal(env.VoidNPCLook.current?.gesture,undefined);}}
 quiet();control.clip='idle';line.anim='wave';quiet();delete line.anim;env.reducedMotion=true;quiet();
 a.node.dispose();const companion=actor('friend');companion.node.metadata.companion='friend';env.speech={lines:[{who:'friend',actor:companion.node}],index:0};frames(10);
 assert.equal(env.VoidNPCLook.current,null);
});

test('a station actor respects its model yaw and one pivot carries every facial part',t=>{
 const {env,actor,frames}=setup(t),{node,parts}=actor('rook');
 const scene=node.getScene(),face=new B.TransformNode('station:Head',scene);
 face.parent=node;face.rotation.y=Math.PI;face.position.y=1.54;
 const glasses=new B.TransformNode('spectacles',scene);glasses.parent=face;glasses.position.z=.17;
 node.metadata.headPivot=face.name;node.metadata.contact={offset:Math.PI};
 scene.activeCamera.position.set(.38,1.7,-2);scene.activeCamera.getViewMatrix(true);
 env.speech={lines:[{who:'rook'}],index:0};frames(90);
 assert.ok(env.VoidNPCLook.current.miss<1.5);
 assert.ok(parts.Head.rotationQuaternion.equals(B.Quaternion.Identity()),'does not twist the skull inside the face');
 face.computeWorldMatrix(true);glasses.computeWorldMatrix(true);
 assert.ok(glasses.getAbsolutePosition().x>0);
 assert.equal(node.rotation.y,0);
});

test('directly animated desks release their idle layer and yield to a conversation',t=>{
 const {env,actor,frames}=setup(t),{node}=actor('desk'),group={isPlaying:true,targetedAnimations:[]};
 const layer=env.VoidIdleLife.direct(node,group);
 assert.ok(layer);
 env.speech={lines:[{who:'desk'}],index:0};
 for(let i=0;i<600;i++){frames(1);assert.equal(layer.current,null);}
 env.speech={lines:[{who:'Call sign',player:true}],index:0};frames(40);
 assert.equal(env.VoidNPCLook.current.character,'desk');
 assert.equal(env.VoidNPCLook.current.phase,'listening');
 node.dispose();frames(2);assert.equal(env.VoidNPCLook.current,null);
});

test('Zen keeps the original seated gaze rates, voice resolution and unmodified gestures',t=>{
 const {env,actor,frames}=setup(t),{parts}=actor('zen-zephyr'),api=env.VoidNPCLook;
 const line={who:'zen-zephyr'};
 assert.equal(api.dialogueActor(line),null);
 env.speech={lines:[line,{who:'You'}],index:0};
 frames(1);
 assert.ok(Math.abs(api.current.weight-3.5/60)<1e-8);
 assert.ok(Math.abs(api.current.yaw-Math.atan2(.2,3)*6/60)<1e-7);
 for(let i=0;i<900;i++){
  if(i===450)env.speech.index=1;
  frames(1);assert.equal(api.current.gesture,undefined);
  assert.ok(parts.Spine.rotationQuaternion.equals(B.Quaternion.Identity()));
 }
});
