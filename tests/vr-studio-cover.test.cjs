const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Cover=require('../void-runner/vr-studio-cover.js');

function vec(){return {x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}};}
function mockB(){
 const made=[];
 const mesh=(name)=>({name,parent:null,position:vec(),rotation:{x:0,y:0,z:0},scaling:{x:1,y:1,z:1,set(x,y,z){this.x=x;this.y=y;this.z=z;},setAll(v){this.x=this.y=this.z=v;}},dispose(){this.disposed=true;}});
 return {
  made,
  Color3:Object.assign(function(r,g,b){this.r=r;this.g=g;this.b=b;},{FromHexString:hex=>({hex}),Black:()=>({r:0,g:0,b:0})}),
  StandardMaterial:function(name){this.name=name;this.dispose=()=>{this.disposed=true;};made.push(this);},
  MeshBuilder:{
   CreateCylinder:(name)=>{const m=mesh(name);made.push(m);return m;},
   CreateSphere:(name)=>{const m=mesh(name);made.push(m);return m;},
   CreateBox:(name)=>{const m=mesh(name);made.push(m);return m;}
  }
 };
}
function joint(name,x,y,z){return {name,position:{x,y,z},getDescendants:()=>[]};}
function actor(name){
 const joints=[
  joint('vr-Set_Root',0,0,0),joint('vr-Set_Head',0,.84,0),
  joint('vr-Set_LArm',.22,.735,-.022),joint('vr-Set_LElbow',.235,-.225,-.004),
  joint('vr-Set_RArm',-.22,.735,-.022),joint('vr-Set_RElbow',-.235,-.225,-.004),
  joint('vr-Set_LHip',.143,.015,0),joint('vr-Set_LKnee',.172,-.587,.02),
  joint('vr-Set_RHip',-.143,.015,0),joint('vr-Set_RKnee',-.172,-.587,.02)
 ];
 return {name,rotation:{y:Math.PI},getDescendants:()=>joints};
}

test('cover overlay defaults on and stays isolated from idle and studio scripts',()=>{
 assert.equal(Cover.ENABLED,true);
 assert.deepEqual(Cover.CAST,['studio-cast-1','studio-cast-2']);
 const html=fs.readFileSync(path.join(__dirname,'../void-runner.html'),'utf8');
 assert.equal(fs.readFileSync(path.join(__dirname,'../static/void-runner.html'),'utf8'),html);
 assert.ok(html.includes('void-runner/vr-studio-cover.js'));
 assert.ok(html.indexOf('void-runner/vr-studio-cover.js')<html.indexOf('void-runner/vr-studio.js'));
 const studio=fs.readFileSync(path.join(__dirname,'../void-runner/vr-studio.js'),'utf8');
 assert.match(studio,/TEMPORARY: studio-cover start/);
 assert.match(studio,/TEMPORARY: studio-cover end/);
 assert.match(studio,/Cover\.attach\(k,nodes\.slice\(1\)\)/);
 const idle=fs.readFileSync(path.join(__dirname,'../void-runner/vr-studio-idle.js'),'utf8');
 assert.equal(idle.includes('studio-cover'),false);
});

test('attach dresses both actresses, disable removes the overlay, dispose is clean',()=>{
 Cover.ENABLED=true;
 const B=mockB(),scene={};
 const one=actor('studio-cast-1'),two=actor('studio-cast-2'),op=actor('studio-camera-operator');
 const overlay=Cover.attach({B,scene},[one,two,op]);
 assert.equal(overlay.pieces.length,2);
 assert.ok(overlay.meshes.length>=16);
 const names=overlay.meshes.map(m=>m.name);
 assert.ok(names.includes('studio-cast-1-cover-top'));
 assert.ok(names.includes('studio-cast-2-cover-skirt'));
 assert.ok(names.includes('studio-cast-1-cover-shorts'));
 assert.ok(names.includes('studio-cast-1-cover-mask'));
 assert.ok(names.includes('studio-cast-2-cover-visor'));
 assert.ok(names.includes('studio-cast-1-cover-sleeve-L'));
 assert.equal(names.includes('studio-cast-2-cover-sleeve-L'),false);
 assert.equal(names.some(n=>n.startsWith('studio-camera-operator')),false);
 const top=overlay.meshes.find(m=>m.name==='studio-cast-1-cover-top');
 const mask=overlay.meshes.find(m=>m.name==='studio-cast-1-cover-mask');
 const thigh=overlay.meshes.find(m=>m.name==='studio-cast-1-cover-thigh-L');
 assert.equal(top.parent.name,'vr-Set_Root');
 assert.equal(mask.parent.name,'vr-Set_Head');
 assert.equal(thigh.parent.name,'vr-Set_LHip');
 assert.notEqual(Cover.LOOKS['studio-cast-1'].top,Cover.LOOKS['studio-cast-2'].top);
 Cover.setEnabled(false);
 overlay.update();
 assert.equal(overlay.pieces.length,0);
 assert.ok(B.made.filter(x=>x.name&&String(x.name).includes('cover')).every(x=>x.disposed));
 Cover.setEnabled(true);
 overlay.update();
 assert.equal(overlay.pieces.length,2);
 overlay.dispose();
 assert.equal(Cover.live.pieces.length,0);
 assert.equal(overlay.meshes.length,0);
});

test('disabled attach creates no clothing meshes',()=>{
 Cover.ENABLED=false;
 const B=mockB();
 const overlay=Cover.attach({B,scene:{}},[actor('studio-cast-1'),actor('studio-cast-2')]);
 assert.equal(overlay.pieces.length,0);
 assert.equal(overlay.meshes.length,0);
 overlay.dispose();
 Cover.ENABLED=true;
});

test('update retries dressing when the Set_ joints appear after attach',()=>{
 Cover.ENABLED=true;
 const B=mockB();
 const late={name:'studio-cast-1',ready:false,getDescendants(){return this.ready?actor('studio-cast-1').getDescendants():[];}};
 const overlay=Cover.attach({B,scene:{}},[late,actor('studio-cast-2')]);
 assert.equal(overlay.pieces.length,1);
 late.ready=true;
 overlay.update();
 assert.equal(overlay.pieces.length,2);
 overlay.dispose();
});
