'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
test('a streamed actor takes a prepared source once and owns its disposal',async()=>{
  const location=new URL('https://example.test/');
  const document={currentScript:{src:new URL('void-runner/asset-pipeline.js',location).href},
    createElement(){return {};},head:{append(script){queueMicrotask(()=>script.onload());}}};
  const SceneLoader={async LoadAssetContainerAsync(){
    return {materials:[],meshes:[],animationGroups:[],disposals:0,dispose(){this.disposals++;}};
  }};
  const ctx={location,document,URL,TextDecoder,DataView,Uint8Array,Promise,console,BABYLON:{SceneLoader}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../void-runner/asset-pipeline.js'),'utf8'),ctx);
  const json=Buffer.from('{"asset":{"version":"2.0"}} '),bytes=Buffer.alloc(20+json.length);
  bytes.writeUInt32LE(0x46546c67,0);bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(bytes.length,8);
  bytes.writeUInt32LE(json.length,12);bytes.writeUInt32LE(0x4e4f534a,16);json.copy(bytes,20);
  const def={src:'source.glb',localBuffer:bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)};
  const assets=ctx.VoidAssets,scene={materials:[],isDisposed:false};
  const near=await assets.load('near',def,scene),far=await assets.load('far',def,scene);
  assert.equal(assets.takeContainer('near'),near);
  assert.equal(assets.takeContainer('near'),null);
  assert.equal(assets.container('far'),far);
  assets.release();
  assert.equal(far.disposals,1);assert.equal(near.disposals,0);
  near.dispose();assert.equal(near.disposals,1);
});
