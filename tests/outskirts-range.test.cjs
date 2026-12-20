const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const script=require('../void-runner/outskirts-range-lines.js');
test('the Outskirts invitation follows the city meeting and respects a decline',()=>{
 let visible=false;
 const actor={rotation:{},position:{set(x,y,z){Object.assign(this,{x,y,z});}},setEnabled(){},isEnabled:()=>true,getChildMeshes:()=>[{isEnabled:()=>true,isVisible:true,getTotalVertices:()=>1}]};
 const anim={walk(){this.clip='walk';},play(clip){this.clip=clip;}};
 const game={VoidRangeLines:script,mode:'walking',VoidWarFlyingSellers:{...require('../void-runner/warflying-sellers.js'),canApproach:()=>true},VoidMainStory:{NUMBERS:{2:'m2',3:'m3',4:'m4'}},walker:{x:0,z:0,yaw:0},characters:{},state:{story:{flags:{br_m2:true,warflyingCityFirstOfferCount:1}}},
  walkingLocation:{quarter:'outskirts'},document:{querySelector:()=>null},setInterval(){},
  VoidExplorer:{blocked:()=>false},VoidCrowd:{animate:()=>anim,dress(){}},save(){},
  resumeWalking(){game.mode='walking';game.speech=null;},talk(scene,lines,done){assert.ok(!game.speech,'only one live invitation');game.speech={lines};game.line=lines[0].text;game.done=done;},
  VoidFactionAsk(lines,choices){assert.ok(!game.speech);game.speech={lines};game.options=choices;}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../void-runner/outskirts-range.js'),'utf8'),game);
 const build=quarter=>game.VoidRangeLookout.start({quarter,scene:{activeCamera:{isInFrustum:()=>visible}},instance:()=>actor,residents:{people:[{id:'os-salvage-lookout',node:actor,anim}]}});
 const update=c=>{for(let i=0;i<40;i++)c.tick(.1);};
 const outer=build('outskirts');update(outer);assert.equal(game.options,undefined);
 game.walkingLocation.quarter='avenue';const city=build('avenue');update(city);assert.equal(game.line,undefined);
 const sellers=game.VoidWarFlyingSellers,numbers=game.VoidMainStory.NUMBERS;
 assert.ok(sellers.cityOfferDue(game.state,numbers));game.state.story.flags.br_m3=true;
 assert.equal(sellers.cityOfferDue(game.state,numbers),false);update(city);assert.equal(game.line,undefined);
 assert.equal(anim.clip,'idle');
 visible=true;update(city);assert.equal(anim.clip,'talk');assert.ok(script.city.some(l=>l.endsWith(game.line)));game.done();
 assert.equal(sellers.cityOfferDue(game.state,numbers),false);game.state.story.flags.br_m4=true;assert.ok(sellers.cityOfferDue(game.state,numbers));
 game.walkingLocation.quarter='outskirts';update(outer);assert.equal(game.options.length,2);game.speech=null;game.options[1].run();
 assert.ok(script.decline.some(l=>l.endsWith(game.line)));game.done();game.options=null;
 update(outer);assert.equal(game.options,null);assert.equal(game.state.story.flags.rangeLookout,'declined');
});
