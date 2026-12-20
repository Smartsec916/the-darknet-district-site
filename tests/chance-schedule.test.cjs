'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const engine=require('../void-runner/chance-encounter.js');
const graph=require('../void-runner/chance-encounter-street-meat.json');
function setup(){
 const calls=[],timers={},events={};
 let now=1e6;
 const world={VoidAccount:{user:{uid:'runner'}},VoidChanceEncounter:engine,walker:{...graph.playtest},
  mode:'walking',walkingLocation:{id:'planet-low-quay'},state:{story:{flags:{}}},Date:{now:()=>now},crypto:require('node:crypto'),
  VoidNetwork:{request:async()=>({encounters:[graph]})},VoidConsumableGame:{request:async(path,body)=>{
   calls.push([path,body]);if(path.endsWith('/opportunity'))return world.offer();
   return {active:body.action==='tea',run:'room'};
  }},addEventListener:(name,fn)=>events[name]=fn,setInterval:(fn,ms)=>timers[ms]=fn};
 vm.runInNewContext(fs.readFileSync(require.resolve('../void-runner/chance-encounter-game.js'),'utf8'),world);
 return {world,calls,tick:timers[2000],api:world.VoidEncounterGame,advance:ms=>now+=ms};
}
test('a conversation or travel suppresses rolls and no stale approach starts after a slow reply',async()=>{
 const {world,calls,tick,api,advance}=setup();
 for(const key of ['VoidCinematicPresentation','VoidConversationUI','VoidPersonalDevice','VoidLowQuay']){
  world[key]={active:true,isOpen:true,live:{riding:()=>true}};await tick();delete world[key];
 }
 world.speech={};await tick();world.speech=null;assert.equal(calls.length,0);
 world.offer=()=>{world.speech={};return {active:true,run:'late'};};
 await tick();assert.equal(api.active,false);
 assert.equal(calls[1][1].action,'release');assert.equal(calls[1][1].run,'late');
 world.speech=null;api.refreshPublication();advance(60000);await tick();assert.equal(calls.length,2);
});
test('the Tea Room owns one slot and a late invitation cannot cross a room exit',async()=>{
 const {world,calls,api,tick}=setup();await tickWithoutRoll();
 async function tickWithoutRoll(){world.speech={};await tick();world.speech=null;}
 world.VoidTeaDuo={canAdmit:()=>true};
 let visits=0;
 assert.ok(api.enterRoom(graph,()=>visits++));assert.equal(api.enterRoom(graph,()=>visits++),false);
 api.leaveRoom();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(visits,0);assert.equal(api.active,false);
 assert.deepEqual(calls.map(x=>x[1].action),['tea','release']);
});
test('published gaps use whole seconds and preserve the configured zero',()=>{
 for(const [gap,bad] of [[0,false],[90,false],[86401,true],[-1,true],[.25,true]])
 assert.equal(engine.validate({...graph,conditions:{...graph.conditions,betweenSeconds:gap}}).some(x=>x.includes('between encounters')),bad);
});
