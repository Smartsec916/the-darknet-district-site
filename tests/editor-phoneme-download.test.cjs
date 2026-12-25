const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {download,install}=require('../tools/audio/install-editor-phonemes.cjs');
function fixture(...results){
 const calls=[],delays=[];
 return {calls,delays,options:{fetcher:async(url,options)=>{
  calls.push(url);assert.ok(options.signal instanceof AbortSignal);
  const result=results.shift();assert.notEqual(result,undefined);
  if(result instanceof Error)throw result;
  return new Response(result===200?'pinned payload':'unavailable',{status:result});
 },wait:async(ms)=>{delays.push(ms);}}};
}
test('pinned notice download retries temporary 503 and succeeds',async()=>{
 const f=fixture(503,503,200);
 assert.equal((await download('NOTICE',f.options)).toString(),'pinned payload');
 assert.deepEqual(f.delays,[1000,2000]);assert.equal(f.calls.length,3);
 assert.ok(f.calls.every(url=>url==='https://raw.githubusercontent.com/dougalder/lip-sync-generator/7c80cd05f4d839d4a047e6540d1ed5d9dccc7f66/NOTICE'));
});
test('persistent 503 stops after three attempts and identifies file',async()=>{
 const f=fixture(503,503,503);
 await assert.rejects(download('LICENSE',f.options),/503 \(LICENSE\)/);
 assert.equal(f.calls.length,3);assert.deepEqual(f.delays,[1000,2000]);
});
test('permanent HTTP failure does not retry or accept missing notices',async()=>{
 const f=fixture(404);
 await assert.rejects(download('THIRD-PARTY-NOTICES.md',f.options),/404/);
 assert.equal(f.calls.length,1);assert.deepEqual(f.delays,[]);
});
test('transport failure retries same pinned resource',async()=>{
 const f=fixture(new TypeError('fetch failed'),200);
 assert.equal((await download('lip-sync-generator.html',f.options)).toString(),'pinned payload');
 assert.equal(f.calls.length,2);assert.deepEqual(f.delays,[1000]);
});
test('successful download needs no retry',async()=>{
 const f=fixture(200);assert.equal((await download('NOTICE',f.options)).toString(),'pinned payload');
 assert.equal(f.calls.length,1);assert.deepEqual(f.delays,[]);
});
test('installer still rejects unpinned payload before extraction',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'editor-phoneme-test-'));
 try{
  const input=path.join(dir,'invalid.html'),out=path.join(dir,'out');
  await fs.writeFile(input,'invalid payload');
  await assert.rejects(install(out,input),/checksum mismatch/);
  await assert.rejects(fs.stat(out),{code:'ENOENT'});
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
