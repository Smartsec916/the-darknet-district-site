const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const script=require('../void-runner/outskirts-range-lines.js');
test('the Outskirts invitation follows the city meeting and respects a decline',()=>{
 const actor={rotation:{},position:{set(x,y,z){Object.assign(this,{x,y,z});}},setEnabled(){}};
 const anim={walk(){},play(){}};
 const game={VoidRangeLines:script,mode:'walking',walker:{x:0,z:0},characters:{},state:{story:{flags:{}}},
  walkingLocation:{quarter:'outskirts'},document:{querySelector:()=>null},setInterval(){},
  VoidExplorer:{blocked:()=>false},VoidCrowd:{animate:()=>anim,dress(){}},save(){},
  resumeWalking(){game.mode='walking';game.speech=null;},talk(scene,lines,done){assert.ok(!game.speech,'only one live invitation');game.speech={lines};game.line=lines[0].text;game.done=done;},
  VoidFactionAsk(lines,choices){assert.ok(!game.speech);game.speech={lines};game.options=choices;}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../void-runner/outskirts-range.js'),'utf8'),game);
 const build=quarter=>game.VoidRangeLookout.start({quarter,instance:()=>actor,residents:{people:[{id:'os-salvage-lookout',node:actor,anim}]}});
 const update=c=>{for(let i=0;i<40;i++)c.tick(.1);};
 const outer=build('outskirts');update(outer);assert.equal(game.options,undefined);
 game.walkingLocation.quarter='avenue';update(build('avenue'));assert.ok(script.city.some(l=>l.endsWith(game.line)));game.done();
 game.walkingLocation.quarter='outskirts';update(outer);assert.equal(game.options.length,2);game.speech=null;game.options[1].run();
 assert.ok(script.decline.some(l=>l.endsWith(game.line)));game.done();game.options=null;
 update(outer);assert.equal(game.options,null);assert.equal(game.state.story.flags.rangeLookout,'declined');
});
