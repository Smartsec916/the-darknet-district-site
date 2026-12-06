const test=require('node:test'),assert=require('node:assert/strict');
const patches=require('../void-runner/face-patches.js');
const hash='de5b081bd1b27ba3a6b88bd99d44d0aa3484a7eeff9e8546f248cdf69252d35b';
test('painted visemes move local lip vertices and preserve the continuous textured skin at every weight',()=>{
 const vertices=new Float32Array([-.01,1.481,.093,.01,1.487,.093,0,1.44,.09]),indices=new Uint16Array([0,1,2]);
 const bin=Buffer.alloc(44);Buffer.from(vertices.buffer).copy(bin);Buffer.from(indices.buffer).copy(bin,36);
 const attributes={POSITION:0},mesh={primitives:[{attributes,indices:1,material:0}]};
 const doc={asset:{version:'2.0'},buffers:[{byteLength:bin.length}],bufferViews:[{buffer:0,byteOffset:0,byteLength:36},{buffer:0,byteOffset:36,byteLength:6}],
  accessors:[{bufferView:0,componentType:5126,type:'VEC3',count:3},{bufferView:1,componentType:5123,type:'SCALAR',count:3}],nodes:[{mesh:0}],meshes:[mesh],materials:[{name:'Painted face'}]};
 const json=Buffer.from(JSON.stringify(doc)),end=(json.length+3)&~3,input=Buffer.alloc(28+end+bin.length,32);
 for(const [i,n] of [[0,0x46546c67],[4,2],[8,input.length],[12,end],[16,0x4e4f534a],[20+end,bin.length],[24+end,0x004e4942]])input.writeUInt32LE(n,i);
 json.copy(input,20);bin.copy(input,28+end);
 const out=Buffer.from(patches.apply(input.buffer.slice(input.byteOffset,input.byteOffset+input.length),{hash})),len=out.readUInt32LE(12),j=JSON.parse(out.toString('utf8',20,20+len)),body=out.subarray(28+len),prim=j.meshes[0].primitives[0];
 assert.deepEqual(body.subarray(0,bin.length),bin);assert.deepEqual(j.nodes,doc.nodes);assert.deepEqual(j.materials,doc.materials);
 assert.equal(j.meshes.length,1);assert.equal(j.meshes[0].primitives.length,1);assert.deepEqual(prim.attributes,attributes);assert.equal(prim.indices,1);assert.equal(prim.material,0);
 assert.equal(prim.targets.length,8);assert(j.meshes[0].extras.targetNames.includes('visemeaa'));
 for(const t of prim.targets){const a=j.accessors[t.POSITION],s=a.sparse,iv=j.bufferViews[s.indices.bufferView],dv=j.bufferViews[s.values.bufferView];
  assert.equal(a.count,3);assert.equal(s.count,2);assert.deepEqual([body.readUInt32LE(iv.byteOffset),body.readUInt32LE(iv.byteOffset+4)],[0,1]);
  const delta=Array.from({length:6},(_,i)=>body.readFloatLE(dv.byteOffset+4*i));assert(delta.every(Number.isFinite));assert(delta.some(n=>n!==0));}
});
