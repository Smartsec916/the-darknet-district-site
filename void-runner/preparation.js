/* Bounded, phase-aware readiness. No simulation or render loop is owned here. */
(function(root){
 // optional: one optional model. assets: a scene's whole model set, loaded in parallel. A first visit on an
 // ordinary home connection needs several seconds for a station's set; later visits come from the cache.
 const limits={module:240000,assets:60000,scene:60000,area:90000,artwork:3000,optional:10000,total:330000};   // The owner, 15 Nov 2026: a friend's slower computer missed the old 10 s scene and 15 s asset limits and was sent to the old ship page every time. The limits are for a hung load, not a slow one.   // area: a large separate area (Corporate District) compiles many shaders on first load
 let current=null;const tasks=new Set();
 async function run(action){
  const controller=new AbortController(),started=performance.now();
  const task={cancel(){controller.abort(Error('Preparation cancelled.'));},signal:controller.signal,started,phase:'starting',asset:null,
   check(){if(performance.now()-started>=limits.total&&!this.signal.aborted){const e=Error('Overall preparation deadline exceeded.');e.phase=this.phase;e.asset=this.asset;e.elapsedMs=performance.now()-started;controller.abort(e);}if(this.signal.aborted)throw this.signal.reason;},
   async wait(name,operation,asset){
    this.check();this.phase=name;this.asset=asset||null;
    const remaining=limits.total-(performance.now()-started);
    let timer,abort;
    try{return await Promise.race([Promise.resolve().then(operation).then(value=>{this.check();return value;}),new Promise((_,reject)=>{
     abort=()=>reject(this.signal.reason);this.signal.addEventListener('abort',abort,{once:true});
     timer=setTimeout(()=>{const error=Error('Preparation timed out during '+name+(asset?' ('+asset+')':''));error.phase=name;error.asset=asset;controller.abort(error);reject(error);},Math.max(0,Math.min(limits[name]||limits.assets,remaining)));
    })]);}catch(error){error.phase??=name;error.asset??=asset;error.elapsedMs=performance.now()-started;throw error;}finally{clearTimeout(timer);if(abort)this.signal.removeEventListener('abort',abort);}
   }
  };
  const previous=current;current=task;tasks.add(task);
  try{return await action(task);}catch(error){controller.abort(error);throw error;}finally{tasks.delete(task);if(current===task)current=tasks.has(previous)?previous:null;}
 }
 async function prepareModel(asset,model,scene,task){
  const existing=root.VoidAssets.container(asset);if(existing)return existing;
  try{await run(async load=>{
   let pending;const cancel=()=>load.cancel();task.signal.addEventListener('abort',cancel,{once:true});
   try{task.check();await load.wait('assets',()=>pending=root.VoidAssets.load(asset,model,scene,load),model.src);}
   finally{task.signal.removeEventListener('abort',cancel);
    // An engine import already decoding images must finish before this active visit is revealed.
    if(pending&&!task.signal.aborted)await pending.catch(()=>{});
   }
  });}
  catch(error){task.check();console.warn('[VOID optional model] '+asset+' unavailable on arrival',error.message);}
  return root.VoidAssets.container(asset);
 }
 const api={limits,run,prepareModel,cancel(){for(const task of tasks)task.cancel();},get current(){return current;}};
 if(typeof module!=='undefined')module.exports=api;else root.VoidPreparation=api;
})(globalThis);
