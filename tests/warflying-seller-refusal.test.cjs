const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../void-runner/warflying-sellers.js'),'utf8');
test('a city refusal survives reload and quarter changes until another main mission finishes',async()=>{
 const numbers={2:'eyes',3:'corporate',4:'investment',5:'doors'};
 const state={story:{flags:{br_eyes:true,br_investment:true}},universe:{missions:{}}};
 let offers=0;
 const game={
  state,VoidMainStory:{NUMBERS:numbers},VoidBabylon:{scene:{}},walker:{x:0,z:0},mode:'walking',
  walkingLocation:{id:'neochinatown',area:'street',quarter:'oldtown'},characters:{},performance,
  document:{querySelector:()=>null},VoidExplorer:{blocked:()=>false},save(){},talk(){},resumeWalking(){},
  BABYLON:{TransformNode:class{position={set(){}};rotation={};dispose(){}}},
  VoidAssets:{async loadContainer(){return {instantiateModelsToScene:()=>({rootNodes:[],animationGroups:[]}),dispose(){}};},ownInstance(){}},
  VoidFactionAsk(lines,choices){offers++;choices.find(c=>c.label==='NO THANKS').run();}
 };
 vm.runInNewContext(source,game);
 const approach=async()=>{const start=game.walker.x;for(let i=0;i<210;i++){game.walker.x=start+i*.1;game.VoidWarFlyingSellers.tick(.25);await Promise.resolve();}};
 await approach();assert.equal(offers,1);
 game.state=JSON.parse(JSON.stringify(state));vm.runInNewContext(source,game);
 game.state.universe.missions.side={completed:true};
 game.state.universe.missions.corporate={acquired:true};
 for(const quarter of ['avenue','oldtown','far-south','avenue']){
  game.walkingLocation={...game.walkingLocation,quarter};await approach();
 }
 assert.equal(offers,1);
 game.state.universe.missions.corporate.completed=true;
 await approach();assert.equal(offers,1,'the next main mission reserves the city approach for the lookout');
 game.state.story.flags.br_doors=true;
 await approach();assert.equal(offers,2);
 await approach();assert.equal(offers,2);
});

test('standing still, entering a doorway or taking part in an encounter cannot bank walking time',()=>{
 const tick=require('../void-runner/warflying-sellers.js').approachClock(),player={x:0,z:0};
 const frames=(n,step,blocked=false)=>{
  let ready=false;
  for(let i=0;i<n;i++){player.x+=step;ready=tick('oldtown',3,blocked,player,.25);}
  return ready;
 };
 assert.equal(frames(240,.1,true),false);
 assert.equal(frames(240,0),false);
 assert.equal(frames(179,.1),false);
 assert.equal(frames(2,.1),true);
 assert.equal(frames(1,10),false);
 assert.equal(frames(181,.1),true);
 assert.equal(frames(1,0,true),false);
 assert.equal(frames(179,.1),false);
});

test('the Low Quay seller waits at the foot of the station stairs; his first pitch needs no walking time and reaches further, later ones follow the usual rules',async()=>{
 const state={story:{flags:{}},universe:{missions:{}}};
 let offers=0;
 const game={
  state,VoidMainStory:{NUMBERS:{2:'eyes'}},VoidBabylon:{scene:{}},walker:{x:-9,z:270},mode:'walking',
  walkingLocation:{id:'planet-low-quay'},characters:{},performance,
  document:{querySelector:()=>null},VoidExplorer:{blocked:()=>false},save(){},talk(){},resumeWalking(){},
  BABYLON:{TransformNode:class{position={set(){}};rotation={};dispose(){}}},
  VoidAssets:{async loadContainer(){return {instantiateModelsToScene:()=>({rootNodes:[],animationGroups:[]}),dispose(){}};},ownInstance(){}},
  VoidFactionAsk(lines,choices){offers++;choices.find(c=>c.label==='NO THANKS').run();}
 };
 vm.runInNewContext(source,game);
 const S=game.VoidWarFlyingSellers;
 assert.deepEqual([...S.STATION],[-9,296]);assert.ok(S.STATION[1]<300&&S.STATION[0]>-14&&S.STATION[0]<-3,'at the foot of the stairs, inside the hall');assert.ok(S.FIRST>S.NEAR);
 const stand=async n=>{for(let i=0;i<n;i++){S.tick(.25);await Promise.resolve();}};
 await stand(40);assert.equal(offers,0,'26 m away: he stays at the stairs');
 game.walker.z=296-S.FIRST+1;await stand(80);assert.equal(offers,1,'the first pitch comes with no walking time, from further away');
 assert.equal(state.story.flags.warflyingQuayOffered,true);
 game.walker.z=270;await stand(40);game.walker.z=296-S.FIRST+1;await stand(80);assert.equal(offers,1,'afterwards the approach clock applies again');
});

test('an approach encounter is used up only after its approach lines have been spoken, never on arrival alone',()=>{
 const game=fs.readFileSync(require.resolve('../void-runner/chance-encounter-game.js'),'utf8');
 const spoken=game.indexOf('await lines(run,node.id,node.id,run.signal,announce,rows);'),used=game.indexOf('conditions.consumeOnApproach');
 assert.ok(spoken>0&&used>spoken,'consumed after the lines');assert.equal(game.split('conditions.consumeOnApproach').length,2,'one place consumes it');
});

for(const city of [false,true])test((city?'City':'Station')+' seller stops on the first line and stays for the purchase reply',async()=>{
 const walk={name:'Walking',from:0,start(){},goToFrame(f){this.frame=f;},pause(){this.isPlaying=false;},play(){this.isPlaying=true;this.frame=17;}};
 let actor,choices,disposed=false;
 const game={
  state:{credits:50,story:{flags:{br_eyes:true}},universe:{missions:{}}},
  VoidMainStory:{NUMBERS:{2:'eyes'}},VoidBabylon:{scene:{}},walker:{x:city?0:-9,z:city?0:288},mode:'walking',
  walkingLocation:city?{id:'neochinatown',area:'street'}:{id:'planet-low-quay'},characters:{},performance,
  document:{querySelector:()=>null},VoidExplorer:{blocked:()=>false},save(){},
  BABYLON:{TransformNode:class{position={set(x,y,z){Object.assign(this,{x,y,z});}};rotation={};dispose(){disposed=true;}}},
  VoidAssets:{async loadContainer(){return {instantiateModelsToScene:()=>({rootNodes:[],animationGroups:[walk]}),dispose(){}};},ownInstance(){}},
  VoidDeviceV1:{restore:()=>({}),install:(_,id)=>id,write(flags,d){flags.deviceApps=d.apps;}},
  VoidFactionAsk(lines,options){
   assert.equal(walk.isPlaying,false);assert.equal(walk.frame,0);
   actor=lines[0].actor;choices=options;game.speech={lines};
  },
  talk(_,lines){game.speech={lines};}
 };
 vm.runInNewContext(source,game);
 const tick=()=>game.VoidWarFlyingSellers.tick(.25);
 for(let i=0;i<230&&!choices;i++){
  if(city)game.walker.x+=.1;
  tick();await Promise.resolve();
 }
 assert.ok(actor);
 const at={...actor.position};
 for(let i=0;i<32;i++)tick();
 assert.deepEqual(actor.position,at);assert.equal(disposed,false);
 choices[0].run();tick();assert.equal(game.state.credits,25);
 assert.equal(disposed,false);assert.equal(walk.isPlaying,false);
 game.speech=null;tick();assert.equal(disposed,true);
});
