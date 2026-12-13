const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const bootstrap=fs.readFileSync(path.join(__dirname,'../void-runner/bootstrap.js'),'utf8');
function start(){
 const ctx={
  document:{getElementById(){return null}},console:{error(){},warn(){}},
  VoidBabylon:{async prepareMenu(){}},VoidLoading:{stage(){},ready(){},error(){}},
  performance:{now:()=>42},loop(){},frames:0,requestAnimationFrame(){ctx.frames++},
  VoidCache:{warm(){throw Error('offline')}},title(){throw Error('menu failed')}
 };
 ctx.window=ctx;
 vm.runInNewContext(bootstrap,ctx);
 return ctx;
}
test('a failed menu stays retryable and cache warmup cannot strand the first frame',async()=>{
 const ctx=start(),boot=ctx.VoidStartup;
 assert.equal(await boot.ready,false);
 assert.equal(boot.started,false);
 assert.equal(boot.error.message,'menu failed');
 assert.equal(ctx.frames,0);
 ctx.title=()=>{};
 const retry=boot.retry();
 assert.equal(boot.retry(),retry);
 assert.equal(await retry,true);
 assert.equal(boot.error,null);
 assert.equal(boot.starts,1);
 assert.equal(ctx.frames,1);
});
test('Retry reloads a partial dependency tree instead of reusing missing scripts',async()=>{
 const ctx=start();
 await ctx.VoidStartup.ready;
 ctx.VoidDeviceGate={failed:['void-runner/menu.js']};
 let reloads=0;
 ctx.location={reload(){reloads++}};
 assert.equal(ctx.VoidStartup.retry(),true);
 assert.equal(reloads,1);
 assert.equal(ctx.frames,0);
});
