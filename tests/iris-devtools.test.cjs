const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function boot(file, mobile=false){
 const listeners={},timers=new Map(),calls=[];
 const window={outerWidth:1920,outerHeight:1080,innerWidth:850,innerHeight:550,
  devicePixelRatio:1,visualViewport:{scale:1},IrisIdentity:{mode:null},
  addEventListener:(type,fn)=>{listeners[type]=fn}};
 const fire=(type,data)=>listeners[type]?.(data);
 let clock=0;
 const flush=()=>{for(const [id,fn] of [...timers]){timers.delete(id);fn()}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),{
  window,navigator:{userAgent:mobile?'Android':'Desktop'},performance:{now:()=>clock},
  document:{hidden:false,addEventListener:window.addEventListener,hasFocus:()=>window.focused!==false,getElementById:()=>({style:{display:'none'}})},
  console:{clear(){},log(){}},toggleChat:()=>calls.push('open'),
  fetch:url=>{calls.push(url);return new Promise(()=>{})},
  setTimeout:fn=>{timers.set(++clock,fn);return clock},clearTimeout:id=>timers.delete(id)
 });
 fire('load');
 return {window,fire,flush,calls,advance:ms=>clock+=ms};
}
for(const file of ['devtoolsDetector.js','static/devtoolsDetector.js']){
 test(file+' ignores embedded windows, motion, zoom, resize, synthetic shortcuts and phone keyboards',()=>{
  for(const kind of ['ordinary','zoom','resize','synthetic','phone','owner','closed']){
   const {window:w,fire,flush,calls}=boot(file,kind==='phone');
   if(kind==='owner')w.IrisIdentity.mode='owner';
   if(kind!=='ordinary')fire('keydown',{isTrusted:kind!=='synthetic',key:'F12'});
   w.innerWidth-=300;
   if(kind==='zoom')w.devicePixelRatio=1.5;
   if(kind==='resize')w.outerWidth-=300;
   for(const t of ['resize','scroll','pointermove','deviceorientation'])fire(t,{isTrusted:true});
   flush();
   if(kind==='closed')w.innerWidth+=300;
   flush();
   assert.deepEqual(calls,[],kind);
  }
 });
 test(file+' reacts once to a desktop shortcut followed by a persistent panel',()=>{
  const {window:w,fire,flush,calls}=boot(file);
  fire('keydown',{isTrusted:true,ctrlKey:true,shiftKey:true,code:'KeyI'});
  w.innerHeight-=220;fire("resize",{isTrusted:true});flush();flush();
  assert.deepEqual(calls,['open','/api/chat/greeting','/api/devtools/message']);
 });

 test(file+' handles browser-consumed shortcuts but excludes unrelated focus and size changes',()=>{
  for(const mode of ['resize-first','blur-first','narrow','focused','late','refocused','owner','restored','tab-change']){
   const {window:w,fire,flush,calls,advance}=boot(file);
   const blur=()=>{w.focused=false;fire('blur',{isTrusted:true})};
   if(mode==='owner')w.IrisIdentity.mode='owner';
   if(mode==='blur-first')blur();
   advance(100);
   w.innerWidth-=mode==='narrow'?320:460;
   fire('resize',{isTrusted:true});
   advance(mode==='late'?3000:450);
   if(!['focused','blur-first'].includes(mode))blur();
   flush();
   if(mode==='refocused'){w.focused=true;fire('focus')}
   if(mode==='restored'){w.innerWidth+=460;fire('resize',{isTrusted:true})}
   if(mode==='tab-change')fire('visibilitychange');
   flush();
   assert.equal(calls.filter(x=>x==='open').length,['resize-first','blur-first'].includes(mode)?1:0,mode);
  }
 });
}
