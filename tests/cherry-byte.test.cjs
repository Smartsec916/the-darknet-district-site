const test=require('node:test'),assert=require('node:assert/strict');
const cherry=require('../void-runner/cherry-byte.js'),court=require('../void-runner/low-quay-court.js'),lines=require('../void-runner/cherry-dialogue.json');
test('each eligible pair uses the 37.5 percent interception roll within twenty metres',()=>{
 for(const id of ['street-tacos','street-meat']){
  assert(cherry.roll(id,20,()=>.374999));assert(!cherry.roll(id,20,()=>.375));assert(!cherry.roll(id,20.01,()=>0));
 }assert(!cherry.roll('no-strings',0,()=>0));
});
test('each hosted preview uses its own opening recordings and preserves the editor draft',()=>{
 const api=require('../void-runner/chance-encounter.js'),graph=require('../void-runner/chance-encounter-cherry-byte.json');
 for(const host of graph.parents){
  const lines=graph.dialogue.filter(l=>l.walkParent===host),draft={...graph,mutedLines:[lines[0].sourceLine]};
  const view=api.cherryWalkGraph(draft,host);
  assert.deepEqual(view.nodes[0].exchanges.flat(),lines.slice(1).map(l=>l.id));
  assert.deepEqual(api.validate(draft),[]);
  assert.equal(draft.nodes[0].exchanges.length,graph.dialogue.length);
 }
});
test('the Low Quay itinerary visits every occupied window and both actual counter fronts',()=>{
 const stops=cherry.stops(court);
 assert.deepEqual(new Set(stops.filter(s=>!s.dish).map(s=>s.id)),new Set(court.WINDOW_DANCERS.map(w=>w.slot)));
 assert.deepEqual(stops.filter(s=>s.dish).map(s=>s.id),court.STANDS.map(s=>s.id));
 for(const s of stops)assert(Math.hypot(s.x-s.face.x,s.z-s.face.z)>1);
});
test('published Cherry settings control both host eligibility and the live roll',()=>{
 const graph=require('../void-runner/chance-encounter-cherry-byte.json');
 try{
  cherry.configure({...graph,parents:['street-meat'],conditions:{chance:25,radius:4}});
  assert(!cherry.roll('street-tacos',0,()=>0));
  assert(cherry.roll('street-meat',4,()=>.249));assert(!cherry.roll('street-meat',4,()=>.25));
  assert(!cherry.roll('street-meat',4.1,()=>0));
  cherry.configure(null);assert(!cherry.roll('street-meat',0,()=>0));
 }finally{cherry.configure(undefined);}
});
test('apartment lines respect first meetings, muted recordings and recent history',()=>{
 const sample=[{stage:'apartment-arrival',lines:[{id:'new',firstMeeting:true},{id:'a'},{id:'b'},{id:'c'}]}];
 const choose=(history,returning)=>cherry.apartmentLine(sample,'arrival',{mutedLines:['c']},history,returning,()=>0).id;
 assert.equal(choose([],false),'new');
 const seen=[];assert.deepEqual(Array.from({length:5},()=>choose(seen,true)),['a','b','a','b','a']);
 assert.equal(cherry.apartmentLine(sample,'farewell',{},[],false),undefined);
});
test('older Cherry editor drafts receive apartment defaults and keep explicit zero settings',()=>{
 const {cherryApartmentOptions}=require('../void-runner/chance-encounter.js');
 assert.equal(cherryApartmentOptions({}).enabled,true);
 assert.deepEqual(cherryApartmentOptions({apartment:{enabled:false,jealousy:0,seat:1}}),
  {...cherryApartmentOptions({}),enabled:false,jealousy:0,seat:1});
});
test('all Cherry exchanges reference the approved cast and have distinct recording IDs',()=>{
 const rows=lines.flatMap(g=>g.lines);
 assert.equal(new Set(rows.map(l=>l.id)).size,rows.length);
 assert.deepEqual(new Set(rows.map(l=>l.speaker)),new Set(['cherry-byte','sugar','spice','sterling','dash']));
 const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
 const audio=path.join(__dirname,'../void-runner/assets/audio/voice');
 for(const line of rows){
  const bytes=fs.readFileSync(path.join(audio,'extra/cherry',line.id+'.mp3'));
  const hash=crypto.createHash('sha256').update(bytes).digest('hex');
  const cues=require(path.join(audio,'lip-sync',line.speaker+'.json'))[hash];
  assert(cues?.duration>0&&cues.cues.some(([,pose])=>pose!=='X'),line.id);
 }
});

test('a slow optional Cherry download cannot cancel the Low Quay arrival task',async()=>{
 const fs=require('node:fs'),vm=require('node:vm'),warnings=[];
 const env=vm.createContext({AbortController,performance,setTimeout,clearTimeout,setInterval(){},console:{warn(...args){warnings.push(args);}}});
 for(const file of ['preparation','cherry-byte'])vm.runInContext(fs.readFileSync(require.resolve('../void-runner/'+file+'.js'),'utf8'),env);
 env.VoidPreparation.limits.assets=10;
 let request;
 env.VoidAssets={container:()=>null,load(id,model,scene,task){request={id,model,scene,task};return new Promise((_,reject)=>task.signal.addEventListener('abort',()=>reject(task.signal.reason),{once:true}));}};
 const scene={};
 await env.VoidPreparation.run(async task=>{await env.VoidCherryByte.prepareArrival(scene,task);task.check();});
 assert.equal(request.id,'crowd:npc-cherry-byte');assert.equal(request.scene,scene);assert(request.task.signal.aborted);assert.equal(warnings.length,1);
 await env.VoidPreparation.run(async task=>{const prepared=env.VoidCherryByte.prepareArrival(scene,task);task.cancel();await assert.rejects(prepared,/cancelled/);});
});

test('indexed obstacle checks preserve every waypoint on Cherry’s Low Quay itinerary',()=>{
 const route=require('../void-runner/npc-escort.js').gridRoute,solids=require('../void-runner/low-quay.js').solids();
 const stops=cherry.stops(court),options={radius:.38,grid:.5,pad:14};
 for(let i=0;i<stops.length;i++){
  const start=stops[(i+stops.length-1)%stops.length],end=stops[i];
  assert.deepEqual(route(start,end,solids,{...options,indexObstacles:true}),route(start,end,solids,options),'leg '+i);
 }
});
