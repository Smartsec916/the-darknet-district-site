'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),vm=require('node:vm');

// Deliberately invalid in-memory GLBs finish asynchronously through the
// normal failure path. No network, third party loaders or clock mocks.
function fixture(){
 const origin='https://game.invalid';
 const scope={URL,AbortController,setTimeout,clearTimeout,location:{origin},
  document:{currentScript:{src:origin+'/asset-pipeline.js'}},console:{warn(){}}};
 vm.runInNewContext(readFileSync(require.resolve('../void-runner/asset-pipeline.js'),'utf8'),scope);
 const assets=scope.VoidAssets,scene={},ids=[];
 assets.onLoaded((id,ok)=>ids.push([id,ok]));
 const request=(id,priority)=>assets.requestModel(id,{src:id+'.glb',localBuffer:new ArrayBuffer(1)},scene,priority);
 for(let i=0;i<4;i++)request('busy'+i);
 return {assets,ids,request};
}
test('visible counters keep their place across crowd retries and mission promotions',async()=>{
 const {assets,ids,request}=fixture();
 request('ambient');request('speaker');
 request('west','foreground');request('east','foreground');
 for(let i=0;i<40;i++){
  request('passenger');request('ambient');request('west','foreground');
 }
 request('speaker','mission');request('speaker');request('west');
 assert.equal(assets.pending,9);
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(ids.slice(4),['speaker','west','east','ambient','passenger'].map(id=>[id,false]));
 assert.equal(assets.pending,0);
 request('west','foreground');
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(ids.at(-1),['west',false]);
 assert.equal(ids.length,10);
});
test('changing scenes cancels foreground requests and their callbacks',async()=>{
 const {assets,ids,request}=fixture();
 request('west','foreground');request('speaker','mission');
 assets.release();
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(ids,[]);
 assert.equal(assets.pending,0);
});
