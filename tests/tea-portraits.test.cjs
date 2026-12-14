// The licensed bodies stay private. Exercise their attachments with a bind rig.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const B=require('../void-runner/vendor/babylon-8.26.0.js');
const src=fs.readFileSync(require.resolve('../void-runner/tea-duo.js'),'utf8');
for(const id of ['nomi','se7en'])for(const quality of ['low','high']){
 test(id+' '+quality+' fits one skeleton, blinks, tracks and releases the secondary surfaces',()=>{
  const engine=new B.NullEngine(),scene=new B.Scene(engine);
  try{
   const context={BABYLON:B,VoidGraphics:{quality},document:{},addEventListener(){},performance:{now:()=>0}};
   vm.runInNewContext(src.replace('root.VoidTeaDuo={...pure','root.fit={eyesFor,fitDetails,contactsFor,vest};root.VoidTeaDuo={...pure'),context);
   const {fitDetails,eyesFor,contactsFor,vest}=context.fit;
   const root=new B.TransformNode('actor',scene),skin=B.MeshBuilder.CreateBox('skin',{},scene);
   skin.parent=root;skin.skeleton=new B.Skeleton('bind','bind',scene);
   const parts=['Hips','LeftUpperLeg','RightUpperLeg','Chest','Head','RightForeArm','LeftForeArm'];
   for(const key of parts)new B.Bone('mixamorig:'+key,skin.skeleton,null,B.Matrix.Identity());
   const pose=Array.from(skin.getVerticesData('position'));
   if(id==='nomi')vest(skin);
   fitDetails(skin,id);
   const draw=eyesFor(skin,id);
   const eyes=scene.getMeshByName('tea-eyes-'+id),trim=scene.getMeshByName('tea-tailoring-'+id);
   for(const m of [eyes,trim]){
    assert.equal(m.skeleton,skin.skeleton);assert.equal(m.isPickable,false);
    assert.ok(m.getTotalIndices()/3<8500);
    assert.ok(m.getTotalIndices()>500);
    assert.ok(m.getIndices().every(i=>i>=0&&i<m.getTotalVertices()));
    for(const key of ['position','normal','color','matricesIndices','matricesWeights'])
     assert.ok(m.getVerticesData(key).every(Number.isFinite),key);
    const w=m.getVerticesData('matricesWeights');
    for(let k=0;k<w.length;k+=4)assert.ok(Math.abs(w[k]+w[k+1]+w[k+2]+w[k+3]-1)<1e-5);
   }
   const a={lookY:0,lookPitch:0},t=id==='nomi'?3:4.28;
   const get=key=>Float32Array.from(eyes.getVerticesData(key));
   draw(0,a);
   const open=get('position'),forward=get('color');
   draw(t,{lookY:38,lookPitch:12});
   assert.ok(get('position').some((x,i)=>x<open[i]-.007));
   assert.ok(get('color').some((x,i)=>Math.abs(x-forward[i])>.03));
   draw(t+.3,a);
   assert.deepEqual(get('position'),open);
   const order=['LeftFoot','RightFoot','LeftToes','RightToes'].map(key=>({key,bone:root}));
   const f={node:root,id,order,post:'sit'},contact=contactsFor(f);
   contact(0);
   const p=()=>scene.getMeshByName('tea-contact-'+id).getVerticesData('position');
   assert.ok(p().some(z=>z>.5));
   f.post='stand';contact(1);
   assert.ok(p().every(Number.isFinite));
   assert.deepEqual(Array.from(skin.getVerticesData('position')),pose);
   root.dispose();
   assert.equal(scene.meshes.length,0);
   assert.ok(!scene.materials.some(m=>m.name.startsWith('tea-')));
  }finally{engine.dispose();}
 });
}
