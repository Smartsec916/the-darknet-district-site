// The standard robot (10 Dec 2026, docs/development/ROBOTS.md): one registry (crowd.js robots) names the model every robot NPC wears; the security robots of the Corporate
// District, the Function Gate and the Quay customs posts are built from it by one builder (corporate-actors.js buildRobot); the NPC editor offers it. Checked here: the
// registry, that no other file names the robot's file, the model file itself (height, skeleton, clips, lights), the builder's unchanged contract, and the editor's list.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..'),R=f=>path.join(ROOT,f),read=f=>fs.readFileSync(R(f),'utf8');
const C=require(R('void-runner/crowd.js')),M=require(R('void-runner/npc-made.js')),A=require(R('void-runner/corporate-actors.js'));
const STD='npc-robot-guard',FILE='void-runner/assets/models/crowd/'+STD+'.glb';
function glb(){const b=fs.readFileSync(R(FILE)),n=b.readUInt32LE(12);return JSON.parse(b.subarray(20,20+n).toString('utf8'));}

test('the registry names one standard robot, with its clips; a robot uses it unless another model the game has is named',()=>{
 assert.equal(C.robots.standard,STD);assert.ok(C.robots.models[STD]);assert.equal(C.robots.models[STD].height,2);assert.equal(C.robots.models[STD].tier,1,'the owner, 10 Dec 2026: IronEye Drones Tier 1');
 for(const c of ['idle','walk','run','talk','look','watch','vr-aim','vr-shoot','vr-hit','vr-duck'])assert.ok(C.clips[STD].includes(c),c);
 assert.equal(C.robotLook(),STD);assert.equal(C.robotLook(null),STD);assert.equal(C.robotLook('no-such-model'),STD,'an unknown model falls back to the standard robot');
 assert.equal(C.robotLook('npc-security'),'npc-security','another model named for a robot is used: the standard is a default, not a rule');
 {const m=C.robotModel();assert.deepEqual({look:m.look,id:m.id,def:m.def},{look:STD,id:'crowd:'+STD,def:{src:'assets/models/crowd/'+STD+'.glb',background:true}});assert.equal(C.robotModel('npc-security').held,null,'a model with no held entry is unarmed');}
 for(const id of Object.keys(C.robots.models))assert.ok(C.clips[id]?.includes('idle'),id+' can stand');
});

test('no game script but the registry names the robot file: every robot goes through buildRobot and the registry',()=>{
 for(const f of fs.readdirSync(R('void-runner')).filter(f=>f.endsWith('.js')&&f!=='crowd.js'))assert.doesNotMatch(read('void-runner/'+f),/npc-robot-guard/,f+' must not hard-code the robot model');
 const users=fs.readdirSync(R('void-runner')).filter(f=>f.endsWith('.js')&&/buildRobot\(/.test(read('void-runner/'+f))).sort();
 assert.deepEqual(users,['corporate-actors.js','corporate-build.js','high-quay.js','ncz-gates.js','quay-freight-art.js'],'the places that stand a security robot');
 const src=read('void-runner/corporate-actors.js');
 assert.match(src,/C\.robotModel\(look\)/,'the builder asks the registry');assert.match(src,/A\.instance\(M\.id,rootN\)/,'a copy of the one loaded file');assert.match(src,/shell\.setEnabled\(false\)/,'the jointed shell is switched off, not shown under the model');
 assert.match(src,/node\?\.dispose\(false,false\)/,'the shared material and textures are never disposed with one robot');
 assert.match(src,/ctrl\.lod\(d>MID\?3:1,dt\)/);assert.match(src,/ctrl\.setActive\(on\)/);assert.ok(A.FAR>A.MID&&A.MID>10);
});

test('the builder keeps its contract without the asset loader (Node, or a file that never arrives): the jointed shell stands, moves and turns its head',()=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js'),engine=new B.NullEngine(),scene=new B.Scene(engine);
 const own=[],r=A.buildRobot({B,scene,parent:null,own,id:'t',x:1,z:2,yaw:.5});
 for(const k of ['root','head','eyes','light','place','look','dispose'])assert.ok(r[k]!==undefined,k);assert.equal(r.eyes.length,2);assert.equal(r.model,null);
 r.place(3,4,1);assert.deepEqual([r.pos.x,r.pos.z,r.yaw,r.root.position.x,r.root.position.z,r.root.rotation.y],[3,4,1,3,4,1]);
 r.look(1.5);assert.ok(Math.abs(r.headYaw-.5)<1e-9);r.look(1+Math.PI*2+.25);assert.ok(Math.abs(r.headYaw-.25)<1e-9,'the head turn is the short way round');
 r.dispose();assert.equal(r.root.isDisposed(),true);assert.ok(own.length>0,'its materials are the caller\'s to dispose');scene.dispose();engine.dispose();
});

test('the model file: 2 m tall on the ground, the Mixamo skeleton, exactly the clips the registry lists, glowing lights, small maps; published on the asset host',()=>{
 const j=glb(),pos=j.accessors[j.meshes[0].primitives[0].attributes.POSITION];
 assert.ok(Math.abs(pos.max[1]-2)<.02,'2 m: '+pos.max[1]);assert.ok(Math.abs(pos.min[1])<.01,'feet on the ground');
 assert.equal(j.meshes.length,1);assert.equal(j.materials.length,1);assert.equal(j.skins.length,1);
 const joints=j.skins[0].joints.map(i=>j.nodes[i].name);assert.equal(joints.length,65);for(const b of ['Hips','Spine','Spine1','Spine2','Neck','Head','LeftArm','RightForeArm','LeftUpLeg','RightLeg','LeftFoot','RightHand'])assert.ok(joints.includes('mixamorig:'+b),b);
 assert.deepEqual(j.animations.map(a=>a.name).sort(),C.clips[STD].slice().sort(),'the file and crowd.js agree');
 const m=j.materials[0];assert.ok(m.emissiveTexture,'the visor and chest lights have an emissive map');assert.ok(m.normalTexture&&m.pbrMetallicRoughness.baseColorTexture&&m.pbrMetallicRoughness.metallicRoughnessTexture);assert.ok(!m.doubleSided);
 assert.ok(j.images.every(i=>i.mimeType==='image/jpeg'));
 const size=fs.statSync(R(FILE)).size,entry=require(R('void-runner/asset-manifest.json'))[FILE];assert.ok(size<4*1024*1024,'under 4 MB: '+size);
 assert.ok(entry,'registered on the asset host');assert.equal(entry.size,size);assert.equal(entry.sha256,require('node:crypto').createHash('sha256').update(fs.readFileSync(R(FILE))).digest('hex'));
 assert.match(read('.gitignore'),/^\/void-runner\/assets\/models\/crowd\/npc-robot-guard\.glb$/m,'the file itself is not committed');
 const spec=JSON.parse(read('tools/animation-pipeline/characters/'+STD+'.json')),lib=JSON.parse(read('tools/animation-pipeline/clips.json')).clips;
 assert.deepEqual(spec.clips.map(c=>lib[c].as||c).sort(),C.clips[STD].slice().sort(),'the build spec makes the same clips');
});

test('the NPC editor offers it: a Robots group, and one button for the standard robot',()=>{
 const robots=M.models().filter(m=>m.group==='robot');assert.deepEqual(robots.map(m=>m.asset),[STD]);assert.equal(robots[0].label,'IronEye Drone Tier 1');assert.equal(robots[0].walk,true);assert.equal(robots[0].licensed,false);
 assert.equal(M.GROUPS.robot,'Robots');assert.equal(M.standardRobot(),STD);assert.equal(M.fileOf(STD),'assets/models/crowd/'+STD+'.glb');
 assert.match(read('void-runner/npc-editor.js'),/MD\(\)\.standardRobot\?\.\(\)[\s\S]{0,200}Use the standard robot/);
 assert.deepEqual(M.problems({'gate-robot':{name:'Gate robot',model:STD}}).filter(p=>/model/i.test(p)),[],'a made character may wear it');
});

test('robots that are not this robot are left alone',()=>{
 assert.match(read('void-runner/planets.js'),/Disabled service robots/,'the Nexus homeworld\'s pale service robots keep their own look');
 assert.match(read('void-runner/low-quay-club.js'),/lowquay:robot-/,'PLUG & PLAY\'s kitchen arms are their own models');
 assert.match(read('void-runner/high-quay.js'),/const ROBOTS=\{rail:false,freight:true\}/,'the owner\'s 7 Dec 2026 decision stands: no robots at the rail stations for now');
});

test('the office mission and the North Gate are guarded by the robot (the owner, 10 Dec 2026: "Replace them too")',()=>{
 const Z=require('../void-runner/zones.js'),Q=require('../void-runner/ncz-quarters.js'),fs=require('node:fs'),path=require('node:path'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
 assert.equal(Z.FIGURES.robot.model,'robot');assert.equal(Z.FIGURES.robot.name,'IronEye Drone');assert.equal(C.robots.models[STD].line,'IronEye Drones');assert.ok(Z.inventory().figures.includes('robot'));
 for(const f of ['security','merc','enforcer'])assert.ok(Z.FIGURES[f]&&!Z.FIGURES[f].model,f+' is still a person: the robot is one more figure, not a replacement for them');
 const story=read('void-runner/main-story.js');for(const id of ['hall-guard'])assert.match(story,new RegExp("\\{id:'"+id+"',at:'veyra/office',figure:'robot',"),id+' is a robot');
 assert.equal(Q.GATES.find(g=>g.id==='north').guard,'robot');
 const gates=read('void-runner/ncz-gates.js');assert.match(gates,/p\.kind==='function'\|\|p\.kind==='robot'/,'a robot gate is built by the one robot builder');
 const zi=read('void-runner/zone-integration.js');assert.match(zi,/F\.model==='robot'&&root\.VoidCorporateActors\?\.wear/);assert.match(zi,/wearing\?\.dispose\(\);\}catch\{\}node\.dispose\(false,true\)/,'the shared model is released before the figure disposes its own materials');
});

test('the robots carry a rifle (the owner, 10 Dec 2026: "Give the robots a rifle"): one registry entry, the game\'s own rifle model, in the right hand',()=>{
 const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
 const H=C.robots.models[STD].held,M=C.robotModel();assert.ok(H,'the standard robot is armed');assert.equal(H.hand,'RightHand');assert.equal(M.held.id,H.id);assert.equal(M.held.def.src,H.src);
 assert.ok(fs.existsSync(path.join(root,'void-runner',H.src)),'the rifle model is in the repository: '+H.src);
 assert.equal(H.pos.length,3);assert.equal(H.quat.length,4);assert.ok(Math.abs(Math.hypot(...H.quat)-1)<.01,'a unit rotation');assert.equal(H.muzzle.length,3);assert.ok(H.muzzle[2]>.8&&H.muzzle[1]>1.3,'the barrel ends in front of the robot at shoulder height while it aims');
 // a robot model without `held` is simply unarmed, and a builder can ask for an unarmed robot: nothing forces the rifle
 const act=read('void-runner/corporate-actors.js');assert.match(act,/if\(gone\|\|gun\|\|!node\|\|!H\|\|r\.unarmed\)return;/);
 for(const f of fs.readdirSync(path.join(root,'void-runner')).filter(f=>f.endsWith('.js')&&f!=='crowd.js'))assert.ok(!read('void-runner/'+f).includes("'robot:rifle'"),f+' does not name the rifle asset: the registry does');
 assert.match(read('void-runner/zone-integration.js'),/robotModel\?\.\(\)\.held\?\.muzzle/,'an armed robot fires from its rifle\'s muzzle');
});

test('the worker and its neighbours share rigid parts, move independently and stay distinct from guards',t=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js'),engine=new B.NullEngine(),scene=new B.Scene(engine);
 t.after(()=>{scene.dispose();engine.dispose();});
 const make=service=>{
  const parent=new B.TransformNode('post',scene),material=new B.StandardMaterial('skin',scene),lamp=new B.StandardMaterial('lamp',scene);
  const unit=A.chassis({B,scene,parent,material,lamp,service});
  const ms=parent.getChildMeshes();
  assert.ok(ms.every(m=>!m.isPickable));
  assert.ok(ms.reduce((n,m)=>n+m.getTotalIndices()/3,0)<8200);
  assert.ok(Math.abs(parent.getHierarchyBoundingVectors(true).min.y)<1e-5);
  return {...unit,parent};
 };
 const a=make(true),b=make(true),g=make(false);
 assert.equal(a.arm.geometry,b.arm.geometry);
 assert.notEqual(a.arm.geometry,g.arm.geometry);
 a.arm.rotation.x=-.8;
 assert.notEqual(b.arm.rotation.x,a.arm.rotation.x);
 a.parent.dispose(false,true);
 assert.ok(!b.arm.geometry.isDisposed());
 assert.equal(b.elbow.parent,b.arm);
});

test('a queued or slow guard still retries after actual failures and detaches on exit',t=>{
 const B=require('../void-runner/vendor/babylon-8.26.0.js'),engine=new B.NullEngine(),scene=new B.Scene(engine);
 const saved=[global.VoidCrowd,global.VoidAssets];let seconds=1,done,asks=0,detached=false;
 t.mock.method(performance,'now',()=>seconds*1000);
 t.after(()=>{[global.VoidCrowd,global.VoidAssets]=saved;scene.dispose();engine.dispose();});
 const model=C.robotModel(),failed=new Map();
 global.VoidCrowd=C;
 global.VoidAssets={instance(){},container(){return null;},failed,
  requestModel(id,def,s,priority){assert.equal(id,model.id);assert.equal(priority,'foreground');asks++;},
  onLoaded(cb){done=cb;return ()=>{detached=true;};}};
 const r=A.buildRobot({B,scene,own:[],id:'delayed'});
 const step=n=>{seconds+=n;scene.onBeforeRenderObservable.notifyObservers(scene);};
 for(let i=0;i<7;i++)step(3);
 failed.set(model.id,'offline');
 const count=asks;assert.ok(count>3);
 done(model.id,false);step(1);assert.equal(asks,count);
 step(2);assert.equal(asks,count+1);
 done(model.id,false);step(5);assert.equal(asks,count+2);
 done(model.id,false);step(20);assert.equal(asks,count+2);
 assert.ok(r.shell.isEnabled());r.dispose();step(20);assert.ok(detached);assert.equal(asks,count+2);
});
