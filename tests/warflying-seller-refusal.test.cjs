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
