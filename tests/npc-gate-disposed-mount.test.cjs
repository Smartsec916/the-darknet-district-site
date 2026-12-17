'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('../void-runner/ncz-gates.js'),'utf8');

function fixture(source,{withHologram=true,cleanupFault='',duringCleanup=()=>{},quarter='oldtown',trackedNode=null,holoOutcome=undefined,staticScene=null,staticNodes=null,staticLights=null,staticOwn=null,staticGuards=[],runtimeRoot={},scanGlow=null}={}){
 const a=source.indexOf(' function mountedActorPosition(p){'),b=source.indexOf(' function build({',a),i=source.indexOf('// ---- the doors\' controller ----'),j=source.indexOf('\n }\n root.VoidGates',i);
 assert.ok(a>=0&&b>a&&i>=0&&j>i);
 const node={position:{x:1,z:2},isEnabled:()=>true};
 const people=new Map([['iris',{node}]]),solid={id:'shared',open:false};
 const door={id:'shared',can:true,foot:true,open:0,kick:0,hold:false,retreat:0,parts:[],x:1,z:2,axis:'x',half:1};
 const scanners=new Map([['lane',{on:false}]]);let reads=0,cleanups=0,holoCleanups=0,holoTicks=0;
 const holo=withHologram?{dispose(){holoCleanups++;duringCleanup();if(cleanupFault==='hologram')throw Error('hologram cleanup');},tick(){holoTicks++;}}:null;
 if(holo&&holoOutcome!==undefined)holo.cleanupSucceeded=()=>holoOutcome;
 const floorM={name:'fixture-floor-material'};
 const deps={floorM,isolatedGuardModels:false,guardModelProvider:undefined,holo,scene:staticScene||{},root:runtimeRoot,scanGlow:scanGlow||{release:()=>true,cleanupSucceeded:()=>true},doorEnv:{solidOf:()=>{reads++;return solid;},traffic:()=>{reads++;return {walker:null,riding:false};},closed:()=>{reads++;return !solid.open;},doorOpened:()=>{}},initialSecured:true,doorList:[door],actorPeople:()=>{reads++;return people;},scanners,statusLights:[],quarter,Q:{valid:()=>true,laneAt:()=>({key:'lane'}),gatesOf:()=>[]},guards:staticGuards,lights:staticLights||[{dispose(){cleanups++;if(cleanupFault==='light')throw Error('light cleanup');}},{dispose(){if(cleanupFault)cleanups++;}}],nodes:staticNodes||[...(cleanupFault==='node'?[{dispose(){throw Error('node cleanup');}}]:[]),...(trackedNode?[trackedNode]:[])],own:staticOwn||(cleanupFault?[{dispose(){cleanups++;}}]:[])};
 // Include the actual lifecycle declarations outside the extracted controller.
 const life=source.indexOf('let disposed=false,closePreparing=false,preparingClose=false;'),inactive=source.indexOf('const inactive=()=>disposed||closePreparing;',life);
 assert.ok(life>=0&&inactive>life);
 const lifecycle=source.slice(life,inactive+'const inactive=()=>disposed||closePreparing;'.length);
 const g=new Function(...Object.keys(deps),lifecycle+'\n'+source.slice(a,b)+'\n'+source.slice(i,j))(...Object.values(deps));
 return {g,floorM,node,door,scanners,reads:()=>reads,cleanups:()=>cleanups,holo,holoCleanups:()=>holoCleanups,holoTicks:()=>holoTicks};
}
test('live mounted gate retains normal scanner, door and actor observations',()=>{
 const {g,node,floorM}=fixture(source);
 assert.equal(g.floorMaterial,floorM);
 assert.equal(g.doors.closed(),true);assert.equal(g.doors.secured,true);
 assert.equal(g.actorPosition('iris').identity,node);assert.equal(g.actorOwnsLane('iris',node,'lane'),true);
 const token=g.beginActorScan('lane');assert.ok(token);assert.equal(g.ownsActorScan('lane',token),true);assert.equal(g.endActorScan('lane',token),true);
 g.doors.secure(false);assert.equal(g.doors.release('shared'),true);assert.equal(g.doors.hold('shared',true),true);
});
test('disposed mounted gate cannot supply physical evidence or accept door and scan commands',()=>{
 const f=fixture(source),{g,node,door,scanners}=f;
 g.dispose();g.dispose();const reads=f.reads();
 assert.equal(f.cleanups(),1);assert.equal(g.hologram,f.holo);assert.equal(f.holoCleanups(),1);assert.equal(g.actorPosition('iris'),null);assert.equal(g.actorOwnsLane('iris',node,'lane'),false);
 assert.equal(g.actorLaneOccupied(),false);assert.equal(g.doors.closed(),false);assert.equal(g.doors.secured,null);
 assert.deepEqual(g.doors.list,[]);assert.deepEqual(g.doors.state(),{});assert.equal(g.doors.openness(),null);
 assert.equal(g.doors.secure(false),false);assert.equal(g.doors.retreat('shared'),false);assert.equal(g.doors.release('shared'),false);assert.equal(g.doors.hold('shared',true),false);
 assert.equal(g.scan('lane',true),false);assert.equal(g.beginActorScan('lane'),null);
 g.tick(1,1);g.doors.tick(1);assert.equal(f.holoTicks(),0);assert.equal(f.reads(),reads);assert.equal(door.kick,0);assert.equal(door.hold,false);assert.equal(scanners.get('lane').on,false);
});
test('disposed mount cannot consume old scanner token or affect replacement gate',()=>{
 const a=fixture(source),b=fixture(source),old=a.g.beginActorScan('lane'),fresh=b.g.beginActorScan('lane');
 assert.ok(old);assert.ok(fresh);a.g.dispose();
 assert.equal(a.holoCleanups(),1);assert.equal(b.holoCleanups(),0);
 assert.equal(a.g.ownsActorScan('lane',old),false);assert.equal(a.g.endActorScan('lane',old),false);
 assert.equal(a.g.scan('lane',false),false);assert.equal(b.g.ownsActorScan('lane',old),false);assert.equal(b.g.ownsActorScan('lane',fresh),true);
 assert.equal(b.scanners.get('lane').on,true);assert.equal(b.g.endActorScan('lane',fresh),true);
});

test('disposed mounted gate without an optional hologram retains normal cleanup',()=>{
 const f=fixture(source,{withHologram:false});
 assert.equal(f.g.hologram,null);f.g.dispose();f.g.dispose();
 assert.equal(f.cleanups(),1);assert.equal(f.holoCleanups(),0);
 assert.equal(f.g.beginActorScan('lane'),null);
});

test('gate cleanup is not successful before or during disposal',()=>{
 let g;const f=fixture(source,{duringCleanup:()=>{assert.equal(g.cleanupSucceeded(),false);g.dispose();}});g=f.g;
 assert.equal(g.cleanupSucceeded(),false);g.dispose();assert.equal(g.cleanupSucceeded(),true);
 g.dispose();assert.equal(f.holoCleanups(),1);assert.equal(f.cleanups(),1);
});
for(const fault of ['hologram','light','node'])test('gate cleanup failure stays visible and remaining resources are attempted: '+fault,()=>{
 const f=fixture(source,{cleanupFault:fault}),g=f.g;
 if(fault==='node')g.dispose();else assert.throws(()=>g.dispose(),new RegExp(fault+' cleanup'));
 assert.equal(f.cleanups(),3);assert.equal(f.holoCleanups(),1);
 assert.equal(g.cleanupSucceeded(),false);assert.equal(g.doors.release('shared'),false);
 g.dispose();assert.equal(g.cleanupSucceeded(),false);assert.equal(f.cleanups(),3);
});

// Exercise the actual mounted gate teardown together with the actual destination
// admission controller. A simulated resource registry is deliberately independent
// of cleanupSucceeded(); no assertion here substitutes for Babylon scene evidence.
for(const scenario of ['retained','throw','removed'])test('mounted gate callback outcome and independent destination evidence: '+scenario,()=>{
 const {createDestinationMount}=require('../void-runner/ncz-npc-destination.js');
 const remaining=new Set(),scene={},parent={getScene:()=>scene},session={};
 const trackedNode={dispose(){if(scenario==='throw')throw Error('tracked node');if(scenario==='removed')remaining.delete(this);}};
 remaining.add(trackedNode);
 const f=fixture(source,{quarter:'avenue',trackedNode}),g=f.g;
 let releases=0,sceneCleanups=0,verifications=0,builds=0;
 const resources={scene,parent,dispose(){sceneCleanups++;}};
 const scope={account:'pilot',session,actor:'iris',generation:1,leg:0,link:'north-link',lane:'north:foot-w',from:'oldtown',to:'avenue',sourceScene:{},sourceIdentity:{},sourceController:{},sourceLease:{}};
 const Q={valid:q=>['oldtown','avenue'].includes(q),lane:()=>({kind:'foot',gate:'north'}),gate:()=>({id:'north',axis:'z'}),endOf:(gate,q)=>q==='oldtown'?'lo':'hi',beyond:()=>({quarter:'avenue'}),solids:()=>[{id:'shared',position:[1,2,3],size:[1,2,3],open:false}]};
 const mount=createDestinationMount({Q,isCurrent:s=>s.session===session,makeScene:()=>resources,buildGate:()=>{builds++;return g;},
  reserveDestination:()=>()=>{releases++;return true;},confirmDisposed:context=>{
   verifications++;
   assert.equal(context.gate,g);assert.equal(context.resources,resources);assert.equal(context.scope.session,session);
   assert.equal(Object.isFrozen(context),true);assert.equal(sceneCleanups,1);
   return g.cleanupSucceeded()&&remaining.size===0;
  }});
 const handle=mount.open(scope);assert.ok(handle);assert.equal(g.cleanupSucceeded(),false);
 const success=scenario==='removed';
 assert.equal(handle.close(),success);assert.equal(handle.close(),success);
 assert.equal(g.cleanupSucceeded(),scenario!=='throw');
 assert.equal(sceneCleanups,1);assert.equal(verifications,1);assert.equal(releases,success?1:0);
 assert.equal(remaining.has(trackedNode),!success);assert.equal(g.doors.release('shared'),false);
 if(!success){assert.equal(mount.open(scope),null);assert.equal(builds,1);}
});

test('mounted gate reports nested hologram callback failure while finishing other cleanup',()=>{
 const f=fixture(source,{holoOutcome:false});
 f.g.dispose();assert.equal(f.g.cleanupSucceeded(),false);
 assert.equal(f.cleanups(),1);assert.equal(f.holoCleanups(),1);
 f.g.dispose();assert.equal(f.cleanups(),1);
});

// Exercise the actual hologram builder against identity-tracked scene registries.
// These are simulated Babylon resources, not an assertion of GPU disposal.
function hologramFixture({fault='',quarter='oldtown'}={}){
 const scene={meshes:[],transformNodes:[],materials:[],textures:[]},all=[];
 const color={scale(){return this;}};
 function resource(name,kind){
  const list=scene[kind],obj={name,position:{set(){}},calls:0,setTexture(){},setFloat(){},setColor3(){},
   dispose(){this.calls++;if(name==='holo-ring'&&kind==='materials'){
    if(fault==='throw')throw Error('hologram material cleanup');
    if(fault==='retain')return;
   }const i=list.indexOf(this);if(i>=0)list.splice(i,1);}};
  all.push(obj);list.push(obj);return obj;
 }
 const ctor=kind=>function(name){return resource(name,kind);};
 const B={Effect:{ShadersStore:{}},Color3:{FromHexString:()=>color},
  TransformNode:ctor('transformNodes'),StandardMaterial:ctor('materials'),ShaderMaterial:ctor('materials'),
  Texture:ctor('textures'),Mesh:{NO_CAP:0,BILLBOARDMODE_Y:2},Constants:{ALPHA_ADD:1,ALPHA_ONEONE:2},
  MeshBuilder:{CreateCylinder:ctor('meshes'),CreateTorus:ctor('meshes'),CreatePlane:ctor('meshes')}};
 const h=require('../void-runner/gate-hologram.js').build({B,scene,parent:{},quality:'medium',quarter});
 return {scene,all,h};
}
test('actual hologram verifies exact scene resource removal, not similarly named replacements',()=>{
 const {scene,all,h}=hologramFixture();
 assert.equal(all.length,10);assert.equal(h.cleanupSucceeded(),false);assert.equal(h.cleanupVerified(),false);
 const unrelated={name:'holo-ring'};scene.materials.push(unrelated);
 h.dispose();assert.equal(h.cleanupSucceeded(),true);assert.equal(h.cleanupVerified(),true);
 assert.deepEqual(scene.materials,[unrelated]);assert.ok(all.every(o=>o.calls===1));
 h.dispose();assert.ok(all.every(o=>o.calls===1));
});
for(const fault of ['retain','throw'])test('actual hologram distinguishes callback completion from scene removal: '+fault,()=>{
 const {scene,all,h}=hologramFixture({fault});
 h.dispose();assert.equal(h.cleanupSucceeded(),fault==='retain');assert.equal(h.cleanupVerified(),false);
 assert.ok(all.every(o=>o.calls===1));assert.equal(scene.materials.length,1);assert.equal(h.list.length,0);
 scene.materials.length=0;assert.equal(h.cleanupVerified(),true);
});
test('actual hologram refuses verification when scene registry evidence is unavailable',()=>{
 const {scene,h}=hologramFixture({quarter:'district'});
 h.dispose();assert.equal(h.cleanupSucceeded(),true);assert.equal(h.cleanupVerified(),true);
 delete scene.textures;assert.equal(h.cleanupVerified(),false);
});

// Static gate resource evidence must remain independent from disposal callbacks.
function staticResourceFixture({retainChild=false,unregistered=false,missing=false,brokenDescendants=false,duringCleanup=()=>{}}={}){
 const scene={meshes:[],transformNodes:[],lights:[],materials:[],textures:[]};
 const remove=(kind,obj)=>{const i=scene[kind].indexOf(obj);if(i>=0)scene[kind].splice(i,1);};
 function resource(kind,name){
  const obj={name,calls:0,dispose(){this.calls++;remove(kind,this);}};
  scene[kind].push(obj);return obj;
 }
 const child=resource('meshes','gate-child'),root=resource('transformNodes','gate-root');
 const light=resource('lights','gate-light'),mat=resource('materials','gate-material'),tex=resource('textures','gate-texture');
 const shared=resource('materials','gate-material'); // same name, not gate-owned
 root.getDescendants=()=>{if(brokenDescendants)throw Error('descendants unavailable');return [child];};
 const rootDispose=root.dispose.bind(root);root.dispose=()=>{rootDispose();if(!retainChild)child.dispose();};
 if(unregistered)remove('meshes',child);
 if(missing)delete scene.textures;
 const f=fixture(source,{staticScene:scene,staticNodes:[root],staticLights:[light],staticOwn:missing?[mat]:[mat,tex],duringCleanup});
 return {...f,scene,root,child,light,mat,tex,shared,remove};
}
test('static gate evidence verifies exact owned roots, descendants, lights, materials and textures',()=>{
 let g;const f=staticResourceFixture({duringCleanup:()=>assert.equal(g.staticCleanupVerified(),false)});g=f.g;
 assert.equal(g.staticCleanupVerified(),false);g.dispose();
 assert.equal(g.cleanupSucceeded(),true);assert.equal(g.staticCleanupVerified(),true);
 assert.deepEqual(f.scene.materials,[f.shared]);assert.equal(f.shared.calls,0);
 g.dispose();assert.equal(f.root.calls,1);assert.equal(f.child.calls,1);assert.equal(f.tex.calls,1);
});
test('static gate evidence denies a silently retained descendant despite successful callbacks',()=>{
 const f=staticResourceFixture({retainChild:true});f.g.dispose();
 assert.equal(f.g.cleanupSucceeded(),true);assert.equal(f.g.staticCleanupVerified(),false);
 f.remove('meshes',f.child);assert.equal(f.g.staticCleanupVerified(),true);
});
test('static gate evidence requires registries at capture and verification',()=>{
 const missing=staticResourceFixture({missing:true});missing.g.dispose();
 assert.equal(missing.g.staticCleanupVerified(),false);
 const f=staticResourceFixture();f.g.dispose();delete f.scene.textures;
 assert.equal(f.g.staticCleanupVerified(),false);
});
test('static gate evidence fails closed for an unregistered resource or unavailable descendant list',()=>{
 for(const opts of [{unregistered:true},{brokenDescendants:true}]){
  const f=staticResourceFixture(opts);f.g.dispose();
  assert.equal(f.g.cleanupSucceeded(),true);assert.equal(f.g.staticCleanupVerified(),false);
 }
});

test('static gate evidence checks original and replacement scene registries',()=>{
 let f;f=staticResourceFixture({duringCleanup:()=>{f.scene.meshes=[];}});
 const original=f.scene.meshes;
 f.g.dispose();assert.equal(f.g.cleanupSucceeded(),true);assert.equal(f.g.staticCleanupVerified(),false);
 original.splice(original.indexOf(f.child),1);assert.equal(f.g.staticCleanupVerified(),true);
 f.scene.meshes.push(f.child);assert.equal(f.g.staticCleanupVerified(),false);
});

function guardResourceFixture({retain='',deny='',missing='',unmounted=false,human=false,unregistered=false,replaceRegistry=false,throwEvidence=false,empty=false}={}){
 const scene={meshes:[],transformNodes:[],lights:[],materials:[],textures:[]};
 const child={name:'guard'},unrelated={name:'guard'},node={name:'guard',getDescendants:()=>[child]};
 scene.meshes.push(child,unrelated);scene.transformNodes.push(node);
 if(unregistered)scene.meshes.shift();
 const remove=(key,item)=>{const i=scene[key].indexOf(item);if(i>=0)scene[key].splice(i,1);};
 let done=false,original=scene.meshes,g;
 const robot={root:node,dispose(){done=true;if(retain!=='root')remove('transformNodes',node);if(retain!=='child')remove('meshes',child);}};
 for(const key of ['assetSubscriptionCleanupVerified','observerCleanupVerified','instanceCleanupVerified']){
  if(missing===key)continue;
  robot[key]=()=>{if(throwEvidence&&key==='observerCleanupVerified')throw Error('query');return done&&deny!==key;};
 }
 const guards=empty?[]:[unmounted?{kind:'robot',node:null}:human?{node}:{kind:'robot',node,robot}];
 const f=fixture(source,{staticScene:scene,staticNodes:[],staticLights:[],staticOwn:[],staticGuards:guards,duringCleanup:()=>{
  if(replaceRegistry)scene.meshes=[];
 }});
 return {...f,scene,child,node,unrelated,robot,original};
}
test('robot guard cleanup requires exact shell removal and all controller evidence',()=>{
 const f=guardResourceFixture();assert.equal(f.g.guardCleanupVerified?.(),false);
 f.g.dispose();assert.equal(f.g.cleanupSucceeded(),true);assert.equal(f.g.guardCleanupVerified?.(),true);
 assert.deepEqual(f.scene.meshes,[f.unrelated]);assert.equal(f.scene.transformNodes.length,0);
 f.scene.transformNodes.push(f.node);assert.equal(f.g.guardCleanupVerified?.(),false);
});
test('robot guard verification rejects retained primitive shell roots and children',()=>{
 for(const retain of ['root','child']){const f=guardResourceFixture({retain});f.g.dispose();assert.equal(f.g.cleanupSucceeded(),true);assert.equal(f.g.guardCleanupVerified?.(),false);}
});
test('robot guard verification rejects missing, false or throwing controller evidence',()=>{
 for(const key of ['assetSubscriptionCleanupVerified','observerCleanupVerified','instanceCleanupVerified']){
  for(const options of [{missing:key},{deny:key}]){const f=guardResourceFixture(options);f.g.dispose();assert.equal(f.g.guardCleanupVerified?.(),false);}
 }
 const f=guardResourceFixture({throwEvidence:true});f.g.dispose();assert.equal(f.g.guardCleanupVerified?.(),false);
});
test('unmounted, human or unregistered guards cannot certify robot cleanup',()=>{
 for(const options of [{unmounted:true},{human:true},{unregistered:true}]){
  const f=guardResourceFixture(options);f.g.dispose();assert.equal(f.g.guardCleanupVerified?.(),false);
 }
 const f=guardResourceFixture({empty:true});f.g.dispose();assert.equal(f.g.guardCleanupVerified?.(),true);
});
test('robot guard evidence cannot be hidden by replacing the scene registry',()=>{
 const f=guardResourceFixture({replaceRegistry:true});f.g.dispose();
 assert.equal(f.g.guardCleanupVerified?.(),false);
 f.original.splice(f.original.indexOf(f.child),1);assert.equal(f.g.guardCleanupVerified?.(),true);
 f.scene.meshes.push(f.child);assert.equal(f.g.guardCleanupVerified?.(),false);
});

function humanGuardFixture({retain='',deny='',missing='',wrongOwner=false,replaceRegistry=false,unmounted=false,throws=false}={}){
 const scene={meshes:[],transformNodes:[],lights:[],materials:[],textures:[]},child={name:'guard'},shared={name:'guard'};
 const node={name:'guard',getDescendants:()=>[child],dispose(){removed=true;if(retain!=='root')scene.transformNodes.splice(scene.transformNodes.indexOf(node),1);if(!replaceRegistry&&retain!=='child')scene.meshes.splice(scene.meshes.indexOf(child),1);}};
 scene.meshes.push(child,shared);scene.transformNodes.push(node);const original=scene.meshes;
 let stopped=false,removed=false;
 const anim={node:wrongOwner?{}:node,dispose(){stopped=true;},controllerCleanupVerified(){if(throws)throw Error('controller');return stopped&&deny!=='controller';}};
 const assets={instanceAnimationCleanupVerified(owner){return owner===node&&removed&&deny!=='animation';},instanceMorphCleanupVerified(owner){return owner===node&&removed&&deny!=='morph';}};
 if(missing==='controller')delete anim.controllerCleanupVerified;
 if(missing==='animation')delete assets.instanceAnimationCleanupVerified;
 if(missing==='morph')delete assets.instanceMorphCleanupVerified;
 const f=fixture(source,{staticScene:scene,staticNodes:[],staticLights:[],staticOwn:[],staticGuards:[unmounted?{kind:'private'}:{kind:'private',node,anim}],runtimeRoot:{VoidAssets:assets},duringCleanup:()=>{if(replaceRegistry)scene.meshes=[];}});
 return {...f,scene,node,child,shared,original};
}
test('human guard evidence requires exact node, animation controller and instance cleanup',()=>{
 const f=humanGuardFixture();assert.equal(f.g.humanGuardCleanupVerified?.(),false);f.g.dispose();
 assert.equal(f.g.cleanupSucceeded(),true);assert.equal(f.g.humanGuardCleanupVerified?.(),true);
 assert.deepEqual(f.scene.meshes,[f.shared]);assert.equal(f.g.guardCleanupVerified(),true);
});
test('human guard evidence refuses missing or false controller and asset queries',()=>{
 for(const key of ['controller','animation','morph'])for(const opts of [{missing:key},{deny:key}]){
  const f=humanGuardFixture(opts);f.g.dispose();assert.equal(f.g.humanGuardCleanupVerified?.(),false);
 }
});
test('human guard evidence refuses wrong controller owner, unmounted guard and throwing query',()=>{
 for(const opts of [{wrongOwner:true},{unmounted:true},{throws:true}]){
  const f=humanGuardFixture(opts);f.g.dispose();assert.equal(f.g.humanGuardCleanupVerified?.(),false);
 }
});
test('human guard evidence refuses retained roots and descendants',()=>{
 for(const retain of ['root','child']){const f=humanGuardFixture({retain});f.g.dispose();assert.equal(f.g.cleanupSucceeded(),true);assert.equal(f.g.humanGuardCleanupVerified?.(),false);}
});
test('human guard evidence checks the original and replacement geometry registries',()=>{
 const f=humanGuardFixture({replaceRegistry:true});f.g.dispose();assert.equal(f.g.humanGuardCleanupVerified?.(),false);
 f.original.splice(f.original.indexOf(f.child),1);assert.equal(f.g.humanGuardCleanupVerified?.(),true);
 f.scene.meshes.push(f.child);assert.equal(f.g.humanGuardCleanupVerified?.(),false);
});

function mixedGuardFixture({retain='',kind='private',wrongRobot=false}={}){
 const scene={meshes:[],transformNodes:[],lights:[],materials:[],textures:[]};
 const unrelated={name:'guard'};scene.meshes.push(unrelated);
 const remove=(key,item)=>{const i=scene[key].indexOf(item);if(i>=0)scene[key].splice(i,1);};
 function actor(label){
  const child={name:'guard'},node={name:'guard',getDescendants:()=>[child],dispose(){if(retain!==label)remove('meshes',child);remove('transformNodes',node);}};
  scene.meshes.push(child);scene.transformNodes.push(node);return {node,child};
 }
 const r=actor('robot'),h=actor('human');let robotDone=false,humanDone=false;
 const robot={root:r.node,dispose(){robotDone=true;r.node.dispose();},assetSubscriptionCleanupVerified:()=>robotDone,observerCleanupVerified:()=>robotDone,instanceCleanupVerified:()=>robotDone};
 const anim={node:h.node,dispose(){humanDone=true;},controllerCleanupVerified:()=>humanDone};
 const assets={instanceAnimationCleanupVerified:n=>n===h.node&&humanDone,instanceMorphCleanupVerified:n=>n===h.node&&humanDone};
 const guards=[{kind:'robot',node:r.node,robot},{kind,node:h.node,anim,...(wrongRobot?{robot}: {})}];
 const f=fixture(source,{staticScene:scene,staticNodes:[],staticLights:[],staticOwn:[],staticGuards:guards,runtimeRoot:{VoidAssets:assets}});
 return {...f,scene,unrelated,r,h};
}
test('mixed checkpoint independently verifies both authored guard kinds',()=>{
 const f=mixedGuardFixture();assert.equal(f.g.allGuardCleanupVerified?.(),false);f.g.dispose();
 assert.equal(f.g.guardCleanupVerified(),true);assert.equal(f.g.humanGuardCleanupVerified(),true);assert.equal(f.g.allGuardCleanupVerified?.(),true);
 assert.deepEqual(f.scene.meshes,[f.unrelated]);
});
test('mixed checkpoint cannot certify a retained robot even if human cleanup succeeds',()=>{
 const f=mixedGuardFixture({retain:'robot'});f.g.dispose();
 assert.equal(f.g.guardCleanupVerified(),false);assert.equal(f.g.humanGuardCleanupVerified(),true);assert.equal(f.g.allGuardCleanupVerified?.(),false);
});
test('mixed checkpoint cannot certify a retained human even if robot cleanup succeeds',()=>{
 const f=mixedGuardFixture({retain:'human'});f.g.dispose();
 assert.equal(f.g.guardCleanupVerified(),true);assert.equal(f.g.humanGuardCleanupVerified(),false);assert.equal(f.g.allGuardCleanupVerified?.(),false);
});
test('combined guard proof rejects unknown guard kinds and mismatched controllers',()=>{
 for(const opts of [{kind:'unknown'},{wrongRobot:true},{kind:'robot'}]){
  const f=mixedGuardFixture(opts);f.g.dispose();assert.equal(f.g.allGuardCleanupVerified?.(),false);
 }
});
test('combined guard proof covers robot-only, human-only and empty checkpoints',()=>{
 for(const f of [guardResourceFixture(),humanGuardFixture(),guardResourceFixture({empty:true})]){
  f.g.dispose();assert.equal(f.g.allGuardCleanupVerified?.(),true);
 }
});

function scanGlowOwner(source){
 const a=source.indexOf(' function createScanGlowOwner(){'),b=source.indexOf(' function build({',a);
 assert.ok(a>=0&&b>a);
 return new Function(source.slice(a,b)+'\nreturn createScanGlowOwner();')();
}
const scanMesh=(props={})=>({isDisposed:()=>false,...props});
test('scanner glow cleanup removes only exact owned exclusions before geometry',()=>{
 const owner=scanGlowOwner(source),mesh=scanMesh({name:'scan'}),floor=scanMesh({name:'floor'}),other=scanMesh({name:'scan'}),members=new Set([other]),calls=[];
 const layer={hasMesh:m=>!members.has(m),addExcludedMesh:m=>members.add(m),removeExcludedMesh:m=>{calls.push(m);members.delete(m);},dispose(){throw Error('shared layer must survive');}};
 owner.exclude(layer,mesh);owner.exclude(layer,mesh);owner.exclude(layer,floor);
 const f=fixture(source,{scanGlow:owner,staticNodes:[{dispose(){assert.deepEqual([...members],[other]);}}]});
 assert.equal(f.g.scannerGlowCleanupSucceeded(),false);f.g.dispose();f.g.dispose();
 assert.deepEqual(calls,[mesh,floor]);assert.equal(f.g.scannerGlowCleanupSucceeded(),true);assert.equal(f.g.cleanupSucceeded(),true);
});
test('scanner glow cleanup uses the original layer even after a scene layer replacement',()=>{
 const owner=scanGlowOwner(source),mesh=scanMesh(),original=new Set(),replacement=new Set([mesh]);
 const layer={hasMesh:m=>!original.has(m),addExcludedMesh:m=>original.add(m),removeExcludedMesh:m=>original.delete(m)};
 const scene={effectLayers:[layer]},f=fixture(source,{scanGlow:owner,staticScene:scene});
 owner.exclude(layer,mesh);scene.effectLayers=[{removeExcludedMesh:m=>replacement.delete(m)}];
 f.g.dispose();assert.equal(original.size,0);assert.equal(replacement.has(mesh),true);assert.equal(f.g.scannerGlowCleanupSucceeded(),true);
});
test('scanner glow removal failure is sticky and other exclusions and geometry still release',()=>{
 const owner=scanGlowOwner(source),bad=scanMesh(),good=scanMesh(),members=new Set(),calls=[];let geometry=0;
 const layer={hasMesh:m=>!members.has(m),addExcludedMesh:m=>members.add(m),removeExcludedMesh:m=>{calls.push(m);if(m===bad)throw Error('remove');members.delete(m);}};
 owner.exclude(layer,bad);owner.exclude(layer,good);
 const f=fixture(source,{scanGlow:owner,staticNodes:[{dispose(){geometry++;}}]});
 f.g.dispose();f.g.dispose();assert.deepEqual(calls,[bad,good]);assert.equal(geometry,1);assert.equal(members.has(bad),true);assert.equal(members.has(good),false);
 assert.equal(f.g.scannerGlowCleanupSucceeded(),false);assert.equal(f.g.cleanupSucceeded(),false);
});
test('scanner glow tracks attempted adds and missing removal APIs fail closed',()=>{
 const owner=scanGlowOwner(source),mesh=scanMesh(),members=new Set(),layer={hasMesh:m=>!members.has(m),addExcludedMesh:m=>{members.add(m);throw Error('add');},removeExcludedMesh:m=>members.delete(m)};
 assert.throws(()=>owner.exclude(layer,mesh),/add/);assert.equal(owner.release(),true);assert.equal(members.size,0);
 const missing=scanGlowOwner(source);missing.exclude({hasMesh:()=>true,addExcludedMesh(){}},mesh);assert.equal(missing.release(),false);assert.equal(missing.cleanupSucceeded(),false);
});
test('scanner glow absent layer is harmless and both scanner surfaces use the owner',()=>{
 const owner=scanGlowOwner(source);owner.exclude(null,{});const f=fixture(source,{scanGlow:owner});f.g.dispose();
 assert.equal(f.g.scannerGlowCleanupSucceeded(),true);
 assert.ok(source.includes('scanGlow.exclude(glowLayer,p)'));assert.ok(source.includes('scanGlow.exclude(glowLayer,floorLine)'));
});

test('scanner eligibility proof requires observed registration and live removal',()=>{
 const owner=scanGlowOwner(source),mesh=scanMesh(),members=new Set();
 const layer={hasMesh:m=>!members.has(m),addExcludedMesh:m=>members.add(m),removeExcludedMesh:m=>members.delete(m)};
 owner.exclude(layer,mesh);assert.equal(owner.cleanupVerified(),false);
 const f=fixture(source,{scanGlow:owner,staticNodes:[{dispose(){assert.equal(owner.cleanupVerified(),true);}}]});
 f.g.dispose();assert.equal(f.g.scannerGlowCleanupVerified(),true);assert.equal(owner.release(),true);assert.equal(owner.cleanupVerified(),true);
});
test('scanner eligibility proof rejects a silent removal failure separately from callbacks',()=>{
 const owner=scanGlowOwner(source),mesh=scanMesh(),members=new Set();
 const layer={hasMesh:m=>!members.has(m),addExcludedMesh:m=>members.add(m),removeExcludedMesh(){}};
 owner.exclude(layer,mesh);assert.equal(owner.release(),true);assert.equal(owner.cleanupSucceeded(),true);
 assert.equal(owner.cleanupVerified(),false);members.delete(mesh);assert.equal(owner.cleanupVerified(),false);
});
test('scanner eligibility proof never removes pre-existing or unobservable exclusions',()=>{
 for(const hasMesh of [()=>false,undefined,()=>{throw Error('query');},()=>null]){
  const owner=scanGlowOwner(source),mesh=scanMesh();let adds=0,removes=0;
  owner.exclude({hasMesh,addExcludedMesh(){adds++;},removeExcludedMesh(){removes++;}},mesh);
  assert.equal(owner.release(),true);assert.equal(owner.cleanupVerified(),false);assert.deepEqual([adds,removes],[0,0]);
 }
});
test('scanner eligibility proof denies silent add failure, disposed mesh and changing inclusion mode',()=>{
 for(const fault of ['add','disposed','inclusion','query']){
  const owner=scanGlowOwner(source),members=new Set();let disposed=false,restricted=false,query=false;
  const mesh=scanMesh({isDisposed:()=>disposed});
  const layer={hasMesh:m=>{if(query)throw Error('query');return !restricted&&!members.has(m);},addExcludedMesh:m=>{if(fault!=='add')members.add(m);},removeExcludedMesh:m=>members.delete(m)};
  owner.exclude(layer,mesh);disposed=fault==='disposed';restricted=fault==='inclusion';query=fault==='query';
  assert.equal(owner.release(),true);assert.equal(owner.cleanupVerified(),false);assert.equal(members.size,0);
 }
});
test('scanner eligibility proof rejects a throwing add but cleans the attempted exclusion',()=>{
 const owner=scanGlowOwner(source),mesh=scanMesh(),members=new Set();
 const layer={hasMesh:m=>!members.has(m),addExcludedMesh:m=>{members.add(m);throw Error('add');},removeExcludedMesh:m=>members.delete(m)};
 assert.throws(()=>owner.exclude(layer,mesh),/add/);assert.equal(owner.release(),true);assert.equal(owner.cleanupVerified(),false);assert.equal(members.size,0);
});
test('scanner eligibility proof accepts no optional glow layer after release',()=>{
 const owner=scanGlowOwner(source);owner.exclude(null,scanMesh());assert.equal(owner.cleanupVerified(),false);
 assert.equal(owner.release(),true);assert.equal(owner.cleanupVerified(),true);
});


function humanMaterialFixture({retainLocal=false,lose='',replace=false,unknown=false,missingQuery=false}={}){
 const scene={meshes:[],transformNodes:[],lights:[],materials:[],textures:[]};
 const texture={name:'uniform-map'},otherTexture={name:'uniform-map'},remove=(list,item)=>{const i=list.indexOf(item);if(i>=0)list.splice(i,1);};
 const original={name:'uniform',getActiveTextures:()=>[texture]},variant={name:'uniform',metadata:{npcVariantOf:original},getActiveTextures:()=>[texture]};
 const local={name:'uniform',dispose(){if(!retainLocal)remove(scene.materials,local);}},other={name:'uniform',getActiveTextures:()=>[otherTexture]};
 const meshes=[{material:variant},{material:local}],args=[];
 scene.materials.push(original,variant,local,other);scene.textures.push(texture,otherTexture);
 if(unknown)meshes.push({material:{name:'unregistered',getActiveTextures:()=>[]}});
 if(missingQuery)delete original.getActiveTextures;
 const node={getChildMeshes:()=>meshes,getDescendants:()=>[],dispose(...a){args.push(a);if(lose==='material')remove(scene.materials,variant);if(lose==='base')remove(scene.materials,original);if(lose==='texture')remove(scene.textures,texture);}};
 const g=fixture(source,{staticScene:scene,staticNodes:[],staticLights:[],staticOwn:[local],staticGuards:[{kind:'private',node,uniformBases:[original]}],duringCleanup:()=>{if(replace)scene.materials=[...scene.materials];}}).g;
 return {g,scene,original,variant,local,other,texture,otherTexture,args};
}
test('human guard material proof preserves exact shared clothing, source and maps while removing owned uniforms',()=>{
 const f=humanMaterialFixture();assert.equal(f.g.humanGuardMaterialCleanupVerified?.(),false);f.g.dispose();
 assert.equal(f.g.cleanupSucceeded(),true);assert.equal(f.g.humanGuardMaterialCleanupVerified?.(),true);
 assert.deepEqual(f.args,[[false,false]]);assert.deepEqual(f.scene.materials,[f.original,f.variant,f.other]);assert.deepEqual(f.scene.textures,[f.texture,f.otherTexture]);
 f.g.dispose();assert.equal(f.args.length,1);
});
test('human guard material proof refuses silently retained gate-owned uniform',()=>{
 const f=humanMaterialFixture({retainLocal:true});f.g.dispose();assert.equal(f.g.cleanupSucceeded(),true);assert.equal(f.g.humanGuardMaterialCleanupVerified?.(),false);
});
test('human guard material proof refuses destruction of shared material, base or texture',()=>{
 for(const lose of ['material','base','texture']){const f=humanMaterialFixture({lose});f.g.dispose();assert.equal(f.g.humanGuardMaterialCleanupVerified?.(),false);}
});
test('human guard material proof checks original and replacement material registries',()=>{
 const f=humanMaterialFixture({replace:true}),original=f.scene.materials;f.g.dispose();assert.equal(f.g.humanGuardMaterialCleanupVerified?.(),false);
 original.splice(original.indexOf(f.local),1);assert.equal(f.g.humanGuardMaterialCleanupVerified?.(),true);
 f.scene.materials.splice(f.scene.materials.indexOf(f.variant),1);assert.equal(f.g.humanGuardMaterialCleanupVerified?.(),false);
});
test('human guard material proof fails closed for unregistered material or missing texture query',()=>{
 for(const options of [{unknown:true},{missingQuery:true}]){const f=humanMaterialFixture(options);f.g.dispose();assert.equal(f.g.humanGuardMaterialCleanupVerified?.(),false);}
});
test('fallback uniform must not claim its original material as gate-owned',()=>{
 const a=source.indexOf('  function spawnGuard(p){'),b=source.indexOf('\n\n  for(const g of Q.gatesOf',a);assert.ok(a>=0&&b>a);
 const material={name:'uniform',clone(){return this;}},mesh={name:'coat',material},node={position:{set(){}},rotation:{},metadata:{},getChildMeshes:()=>[mesh]},own=[];
 const spawn=new Function('root','instance','LOOKS','parent','own','UNIFORM','B','isolatedGuardModels',source.slice(a,b)+'\nreturn spawnGuard;')({},()=>node,['look'],null,own,{},{},false);const p={kind:'private',gate:'test',i:0};
 spawn(p);assert.equal(mesh.material,material);assert.equal(own.length,0);
});

function uniformTextureFixture({fault=''}={}){
 const scene={meshes:[],transformNodes:[],lights:[],materials:[],textures:[]},calls=[];
 const remove=(list,item)=>{const i=list.indexOf(item);if(i>=0)list.splice(i,1);};
 const texture=name=>{const tex={name,dispose(){calls.push(tex);if(fault==='throw'&&name==='clone-map')throw Error('texture');if(fault!=='retain'||name!=='clone-map')remove(scene.textures,tex);}};scene.textures.push(tex);return tex;};
 const shared=texture('source-map'),other=texture('unrelated-map');
 const base={name:'coat',getScene:()=>scene,getActiveTextures:()=>[shared],clone(){const copy=texture('clone-map'),emissive=texture('clone-emissive');const m={name:'coat-uniform',getScene:()=>scene,emissiveTexture:emissive,getActiveTextures(){return [copy,...(this.emissiveTexture?[this.emissiveTexture]:[])];},dispose(){if(fault!=='retain-material')remove(scene.materials,m);}};scene.materials.push(m);return m;}};
 const external={getActiveTextures:()=>[other]};scene.materials.push(base,external);
 const mesh={name:'coat',material:base},node={position:{set(){}},rotation:{},metadata:{},getChildMeshes:()=>[mesh],getDescendants:()=>[],dispose(){}},own=[];
 const a=source.indexOf('  function spawnGuard(p){'),b=source.indexOf('\n\n  for(const g of Q.gatesOf',a);
 const spawn=new Function('root','instance','LOOKS','parent','own','UNIFORM','B','isolatedGuardModels',source.slice(a,b)+'\nreturn spawnGuard;')({},()=>node,['look'],null,own,{},{},false);
 const guard={kind:'private',gate:'test',i:0};spawn(guard);
 const copy=scene.textures.find(t=>t.name==='clone-map'),emissive=scene.textures.find(t=>t.name==='clone-emissive');
 if(fault==='shared')external.getActiveTextures=()=>[other,copy];
 if(fault==='unknown')delete external.getActiveTextures;
 if(fault==='environment')scene.environmentTexture=copy;
 const original=scene.textures;
 const g=fixture(source,{staticScene:scene,staticNodes:[],staticLights:[],staticOwn:own,staticGuards:[guard],duringCleanup:()=>{if(fault==='replace')scene.textures=[...scene.textures];}}).g;
 return {g,scene,guard,copy,emissive,shared,other,calls,original,mesh};
}
test('fallback uniform clone owns exact texture copies including detached emissive, not shared maps',()=>{
 const f=uniformTextureFixture();assert.equal(f.guard.uniformCopyRecords[0].copies.length,2);assert.equal(f.mesh.material.emissiveTexture,null);
 assert.equal(f.g.humanGuardTextureCleanupVerified(),false);f.g.dispose();f.g.dispose();
 assert.equal(f.g.cleanupSucceeded(),true);assert.equal(f.g.humanGuardTextureCleanupVerified(),true);
 assert.deepEqual(f.calls,[f.copy,f.emissive]);assert.deepEqual(f.scene.textures,[f.shared,f.other]);
});
test('uniform texture release preserves copies used by a surviving material or scene environment',()=>{
 for(const fault of ['shared','retain-material','environment']){const f=uniformTextureFixture({fault});f.g.dispose();
  assert.equal(f.g.humanGuardTextureCleanupVerified(),false);assert.equal(f.g.cleanupSucceeded(),false);assert.ok(f.scene.textures.includes(f.copy));assert.ok(!f.calls.includes(f.copy));assert.ok(f.scene.textures.includes(f.shared));}
});
test('uniform texture release fails closed with unknown material or replaced registry',()=>{
 for(const fault of ['unknown','replace']){const f=uniformTextureFixture({fault});f.g.dispose();assert.equal(f.g.humanGuardTextureCleanupVerified(),false);assert.equal(f.g.cleanupSucceeded(),false);assert.equal(f.calls.length,0);}
});
test('uniform texture release independently detects retained copies and continues after a throwing disposal',()=>{
 for(const fault of ['retain','throw']){const f=uniformTextureFixture({fault});f.g.dispose();assert.equal(f.g.humanGuardTextureCleanupVerified(),false);assert.equal(f.g.cleanupSucceeded(),false);assert.ok(f.scene.textures.includes(f.copy));assert.ok(!f.scene.textures.includes(f.emissive));}
});
test('gate cleanup snapshot is captured once before outer scene disposal',()=>{
 const scene={isDisposed:false,meshes:[],transformNodes:[],lights:[],materials:[],textures:[]};
 let g;const f=fixture(source,{staticScene:scene,staticNodes:[],staticLights:[],staticOwn:[],holoOutcome:true,
  scanGlow:{release:()=>true,cleanupSucceeded:()=>true,cleanupVerified:()=>true},
  duringCleanup:()=>assert.equal(g.cleanupSnapshot(),null)});
 g=f.g;f.holo.cleanupVerified=()=>true;
 assert.equal(g.cleanupSnapshot(),null);g.dispose();const evidence=g.cleanupSnapshot();
 assert.ok(Object.isFrozen(evidence));assert.equal(Object.keys(evidence).length,9);
 assert.ok(Object.values(evidence).every(v=>v===true));
 scene.isDisposed=true;delete scene.materials;g.dispose();
 assert.equal(g.cleanupSnapshot(),evidence);assert.equal(evidence.sceneLive,true);
 assert.equal(g.humanGuardMaterialCleanupVerified(),false);
});
test('gate cleanup snapshot does not turn a failed resource check into later success',()=>{
 const f=staticResourceFixture({retainChild:true});f.scene.isDisposed=false;
 f.g.dispose();const evidence=f.g.cleanupSnapshot();
 assert.equal(evidence.callbacks,true);assert.equal(evidence.staticResources,false);
 f.remove('meshes',f.child);assert.equal(f.g.staticCleanupVerified(),true);
 assert.equal(f.g.cleanupSnapshot(),evidence);assert.equal(evidence.staticResources,false);
});
test('gate cleanup snapshot preserves the shared-material observation before scene disposal',()=>{
 const f=humanMaterialFixture();f.scene.isDisposed=false;f.g.dispose();
 const evidence=f.g.cleanupSnapshot();assert.equal(evidence.humanMaterials,true);
 f.scene.materials.length=0;f.scene.textures.length=0;f.scene.isDisposed=true;
 assert.equal(f.g.humanGuardMaterialCleanupVerified(),false);
 assert.equal(f.g.cleanupSnapshot().humanMaterials,true);
});
test('gate cleanup snapshot denies missing or throwing hologram and scanner evidence',()=>{
 for(const fault of ['missing','throw','false','already-disposed']){
  const scene={isDisposed:fault==='already-disposed',meshes:[],transformNodes:[],lights:[],materials:[],textures:[]};
  const verify=()=>{if(fault==='throw')throw Error('unknown');return fault==='already-disposed';};
  const scanner={release:()=>true,cleanupSucceeded:()=>true};
  if(fault!=='missing')scanner.cleanupVerified=verify;
  const f=fixture(source,{staticScene:scene,staticNodes:[],staticLights:[],staticOwn:[],holoOutcome:true,scanGlow:scanner});
  if(fault!=='missing')f.holo.cleanupVerified=verify;
  f.g.dispose();const evidence=f.g.cleanupSnapshot();
  assert.equal(evidence.sceneLive,fault!=='already-disposed');
  assert.equal(evidence.hologram,fault==='already-disposed');
  assert.equal(evidence.scannerGlow,fault==='already-disposed');
 }
});


// Exercise the actual gate and reserved mount together. The deliberately
// simulated verifier reads the pre-scene snapshot, not a live registry query.
// This is a contract fixture, not yet the trusted renderer admission policy.
for(const fault of ['none','scanner','missing-hologram','scene'])test('destination cleanup requires historical gate evidence and independent scene disposal: '+fault,()=>{
 const {createDestinationMount}=require('../void-runner/ncz-npc-destination.js');
 const scene={isDisposed:false,meshes:[],transformNodes:[],lights:[],materials:[],textures:[]},session={};
 const f=fixture(source,{quarter:'avenue',staticScene:scene,staticNodes:[],staticLights:[],staticOwn:[],
  withHologram:fault!=='missing-hologram',holoOutcome:true,
  scanGlow:{release:()=>true,cleanupSucceeded:()=>true,cleanupVerified:()=>fault!=='scanner'}});
 if(f.holo)f.holo.cleanupVerified=()=>true;
 const g=f.g,keys=['sceneLive','callbacks','staticResources','robotGuards','humanGuards','humanMaterials','humanTextures','scannerGlow','hologram'];
 let releases=0,disposals=0,checks=0,firstEvidence=null,observedContext=null,observedEvidence=null;
 const resources={scene,parent:{getScene:()=>scene},dispose(){
  disposals++;firstEvidence=g.cleanupSnapshot();
  // Simulate loss of the original registry after outer scene destruction.
  delete scene.materials;scene.isDisposed=fault!=='scene';
 }};
 const scope={account:'pilot',session,actor:'iris',generation:1,leg:0,link:'north-link',lane:'north:foot-w',from:'oldtown',to:'avenue',sourceScene:{},sourceIdentity:{},sourceController:{},sourceLease:{}};
 const Q={valid:q=>['oldtown','avenue'].includes(q),lane:()=>({kind:'foot',gate:'north'}),gate:()=>({id:'north',axis:'z'}),endOf:(gate,q)=>q==='oldtown'?'lo':'hi',beyond:()=>({quarter:'avenue'}),solids:()=>[{id:'shared',position:[1,2,3],size:[1,2,3],open:false}]};
 const mount=createDestinationMount({Q,isCurrent:s=>s.session===session,makeScene:()=>resources,buildGate:()=>g,
  reserveDestination:()=>()=>{releases++;return true;},confirmDisposed:context=>{
   checks++;observedContext=context;observedEvidence=context.gate.cleanupSnapshot();
   return context.gate===g&&context.resources===resources&&context.scope.session===session&&observedEvidence===firstEvidence&&
    scene.isDisposed===true&&Object.isFrozen(observedEvidence)&&keys.every(k=>observedEvidence[k]===true);
  }});
 const h=mount.open(scope);assert.ok(h);assert.equal(g.cleanupSnapshot(),null);
 const success=fault==='none';assert.equal(h.close(),success);assert.equal(h.close(),success);
 assert.equal(disposals,1);assert.equal(checks,1);assert.equal(releases,success?1:0);
 assert.ok(Object.isFrozen(firstEvidence));assert.equal(firstEvidence.sceneLive,true);
 assert.equal(firstEvidence.scannerGlow,fault!=='scanner');assert.equal(firstEvidence.hologram,fault!=='missing-hologram');
 assert.equal(observedContext.gate,g);assert.equal(observedContext.resources,resources);assert.equal(observedContext.scope.session,session);
 assert.equal(observedEvidence,firstEvidence);assert.equal(g.humanGuardMaterialCleanupVerified(),false);
 assert.equal(g.cleanupSnapshot(),firstEvidence);
 if(!success){
  assert.equal(mount.open(scope),null);
  scene.isDisposed=true; // Late scene confirmation may recover only a valid original snapshot.
  if(fault==='scene'){
   assert.equal(mount.recoverQuarantine(),true);assert.equal(releases,1);
  }else{
   assert.equal(mount.recoverQuarantine(),false);assert.equal(releases,0);
   assert.equal(mount.open(scope),null);
  }
 }
});
