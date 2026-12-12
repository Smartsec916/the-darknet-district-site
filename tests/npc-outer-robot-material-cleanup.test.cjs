// Exercise the actual scene teardown methods with retained imported descendants.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..','void-runner',f),'utf8');
function corporate(f){
 const method=read('corporate-build.js').match(/(dispose\(\)\{if\(disposed\)return;disposed=true;[\s\S]*?ambient\.groundColor=lightPrev\.gnd;\}\})\};/);
 assert.ok(method,'corporate teardown source');
 return new Function('f','let {fog,flags,hud,rain,robots,cams,drs,bubbles,node,own,scene,prev,ip,sun,ambient,lightPrev}=f;let disposed=false;return ({'+method[1]+'}).dispose;')(f);
}
function office(f){
 const method=read('zone-integration.js').match(/(dispose\(\)\{try\{wearing\?\.dispose\(\);\}catch\{\}node\.dispose\([^)]*\);owned\.forEach\(m=>m\.dispose\(\)\);\})/);
 assert.ok(method,'office teardown source');
 return new Function('f','const {wearing,node,owned}=f;return ({'+method[1]+'}).dispose;')(f);
}
function fixture(mode){
 const stats={shared:0,texture:0,local:0,roots:0,wear:0};let retained=mode!=='human';
 const wearing=mode==='human'?null:{dispose(){stats.wear++;if(mode==='throw')throw Error('retained model');if(mode==='normal')retained=false;}};
 const node={dispose(noRecurse,materials){assert.equal(noRecurse,false);stats.roots++;if(retained&&materials){stats.shared++;stats.texture++;}retained=false;}};
 const material={dispose(){stats.local++;}};
 return {stats,wearing,node,owned:[material],own:[material],robots:wearing?[wearing]:[],cams:[],drs:[],bubbles:[],hud:{remove(){}},scene:{},prev:{},ip:{},lightPrev:{}};
}
for(const mode of ['silent','normal'])test('corporate parent preserves shared resources and disposes explicit ownership: '+mode,()=>{
 const f=fixture(mode),dispose=corporate(f);dispose();dispose();
 assert.equal(f.stats.shared,0);assert.equal(f.stats.texture,0);assert.equal(f.stats.roots,1);assert.equal(f.stats.local,1);assert.equal(f.stats.wear,1);
});
for(const mode of ['silent','throw','normal','human'])test('office parent preserves shared resources and releases explicit ownership: '+mode,()=>{
 const f=fixture(mode);office(f)();
 assert.equal(f.stats.shared,0);assert.equal(f.stats.texture,0);assert.equal(f.stats.roots,1);assert.equal(f.stats.local,1);assert.equal(f.stats.wear,mode==='human'?0:1);
});
