'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','void-runner/npc-made.js'),'utf8');
function fixture({failCreateAt=0,failMergeAt=0,failAttachAt=0}={}){
 const start=source.indexOf(' function disposePropMeshes('),a=start<0?source.indexOf(' function boxes('):start,b=source.indexOf(' function boneOf(',a),c=source.indexOf(' function props(n,c)'),d=source.indexOf(" // ---- one scene's figures",c);
 assert.ok(a>=0&&b>a&&c>b&&d>c);
 const meshes=[],scene={},bone={computeWorldMatrix(){},getAbsolutePosition:()=>new Vector3()},material={};let creates=0,merges=0,attaches=0;
 class Vector3{add(){return new Vector3();}scale(){return new Vector3();}}
 function mesh(name){let disposed=false;const m={name,position:{set(){}},isDisposed:()=>disposed,dispose(){disposed=true;}};meshes.push(m);return m;}
 const root={BABYLON:{Vector3,MeshBuilder:{CreateBox(name){if(++creates===failCreateAt)throw Error('box creation');return mesh(name);}},Mesh:{MergeMeshes(ms,dispose){if(++merges===failMergeAt)return null;if(dispose)ms.forEach(m=>m.dispose());return mesh(ms[0].name+'-merged');}}}};
 const args={root,SHOW:{'ward-pistol':'hip','hacking-device':'hand'},mat:()=>material,boneOf:()=>bone,onBone(m){m.parent=bone;if(++attaches===failAttachAt)throw Error('attachment');},console:{warn(){}}};
 const {props,installDeferredProps}=new Function(...Object.keys(args),source.slice(a,b)+source.slice(c,d)+'return {props,installDeferredProps};')(...Object.values(args));
 const node={rotation:{y:0},getScene:()=>scene,computeWorldMatrix(){}};
 return {meshes,live:()=>meshes.filter(m=>!m.isDisposed()),make:(...ids)=>props(node,{items:ids.map(id=>({id,show:true}))}),person:(...ids)=>({node,c:{items:ids.map(id=>({id,show:true}))},props:[]}),install:installDeferredProps};
}
test('ordinary visible NPC props retain only their successfully attached merged meshes',()=>{
 const f=fixture(),out=f.make('ward-pistol','hacking-device');assert.equal(out.length,3);assert.deepEqual(f.live(),out);
});
test('partial primitive allocation failure disposes only the failed prop meshes',()=>{
 const f=fixture({failCreateAt:2});assert.deepEqual(f.make('ward-pistol'),[]);assert.equal(f.live().length,0);assert.ok(f.meshes.length>0);
});
test('null merge result disposes all unmerged primitive meshes',()=>{
 const f=fixture({failMergeAt:1});assert.deepEqual(f.make('ward-pistol'),[]);assert.equal(f.live().length,0);assert.equal(f.meshes.length,3);
});
test('failure attaching the second device mesh rolls back both device meshes',()=>{
 const f=fixture({failAttachAt:2});assert.deepEqual(f.make('hacking-device'),[]);assert.equal(f.live().length,0);
});
test('failed device attachment does not dispose unrelated successful pistol',()=>{
 const f=fixture({failAttachAt:3}),out=f.make('ward-pistol','hacking-device');assert.equal(out.length,1);assert.deepEqual(f.live(),out);assert.match(out[0].name,/made-pistol/);
});

test('deferred props attach only to the still-current exact actor',()=>{
 const f=fixture(),p=f.person('hacking-device');
 assert.equal(f.install(p,()=>true),true);assert.equal(p.props.length,2);assert.deepEqual(f.live(),p.props);
});
test('a detached actor cannot allocate deferred props',()=>{
 const f=fixture(),p=f.person('hacking-device');
 assert.equal(f.install(p,()=>false),false);assert.deepEqual(p.props,[]);assert.equal(f.meshes.length,0);
});
test('losing actor ownership during allocation rolls back only newly created props',()=>{
 const f=fixture(),other=f.make('ward-pistol'),p=f.person('hacking-device');let checks=0;
 assert.equal(f.install(p,()=>++checks===1),false);assert.deepEqual(p.props,[]);assert.deepEqual(f.live(),other);
});
test('replacing the actor node at the final ownership boundary rolls back new props',()=>{
 const f=fixture(),p=f.person('hacking-device');let checks=0;
 assert.equal(f.install(p,()=>{if(++checks===2)p.node={};return true;}),false);assert.deepEqual(p.props,[]);assert.equal(f.live().length,0);
});
test('a throwing post-allocation ownership check still rolls back the deferred meshes',()=>{
 const f=fixture(),p=f.person('hacking-device');let checks=0;
 assert.throws(()=>f.install(p,()=>{if(++checks===2)throw Error('scope changed');return true;}),/scope changed/);assert.deepEqual(p.props,[]);assert.equal(f.live().length,0);
});
