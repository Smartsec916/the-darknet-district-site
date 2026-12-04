const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const A=require('../void-runner/admin-warflying'),Story=require('../void-runner/story');
const script=name=>fs.readFileSync(require.resolve('../void-runner/'+name),'utf8');
test('all 46 follow-ups play before reuse and the selection survives a campaign save',()=>{
 let story=Story.fresh();const seen=new Set();
 for(let i=0;i<46;i++){
  const text=A.followUp(story.flags);assert(!seen.has(text));seen.add(text);
  story=Story.restore(JSON.parse(JSON.stringify(story)));
 }
 assert.equal(seen.size,Object.values(A.pools).flat().length);
 assert(seen.has(A.followUp(story.flags)));
});
for(const choice of [0,1])test('seller introduction, notification and repeat Admin conversation, choice '+choice,async()=>{
 const flags={br_eyes:true},notices=[],stage={value:0};let finish,choices,shown;
 const game={state:{story:{flags},credits:100},VoidMainStory:{NUMBERS:{2:'eyes'}},VoidBabylon:{scene:{}},
  walker:{x:0,z:0},mode:'walking',walkingLocation:{id:'neochinatown',area:'street',quarter:'avenue'},characters:{},performance,
  document:{querySelector:()=>null},VoidExplorer:{blocked:()=>false},save(){},resumeWalking(){},announce:s=>notices.push(s),
  BABYLON:{TransformNode:class{position={set(){}};rotation={};dispose(){}}},
  VoidAssets:{async loadContainer(){return {instantiateModelsToScene:()=>({rootNodes:[],animationGroups:[]}),dispose(){}};},ownInstance(){}},
  VoidDeviceV1:{restore:()=>({apps:[]}),install:()=>['warflying'],write:f=>{f.deviceApps='warflying';}},
  VoidFactionAsk(lines,options){choices=options;},talk(h,lines,done){shown=lines;finish=done;},
  talkChoice(lines,options){choices=options;return true;},
  VoidAccount:{user:{uid:'pilot'},adminWarFlyingStage:0,async advanceAdminWarFlying(n){
   const notify=n===2&&stage.value<2;stage.value=Math.max(n,stage.value);this.adminWarFlyingStage=stage.value;return notify;
  }}
 };
 for(const name of ['admin-warflying','warflying-sellers'])vm.runInNewContext(script(name),game);
 const topic=game.VoidAdminWarFlying;
 for(let i=0;i<210&&!choices;i++){game.walker.x=Math.min(7,i*.1);game.VoidWarFlyingSellers.tick(.25);await Promise.resolve();}
 assert(topic.unlocked(flags));choices[choice].run();assert.equal(notices.length,0);
 finish();await new Promise(setImmediate);await topic.sync(flags);
 topic.finishSeller(flags);assert.deepEqual(notices,['Admin might know more about WarFlying.']);
 let normal=0;topic.menu(()=>normal++);choices[0].run();assert.equal(normal,1);
 game.VoidVoiceClips={has:(who,text)=>who==='admin'&&text===topic.primary[0]};
 topic.menu(()=>{});choices[1].run();assert.deepEqual(Array.from(shown,l=>l.text),Array.from(topic.primary));
 assert.equal(shown.length,10);assert(shown.every(l=>l.who==='Admin'));
 assert.equal(shown[0].unvoiced,false);assert(shown.slice(1).every(l=>l.unvoiced===true));finish();await new Promise(setImmediate);
 game.state={story:{flags:{}}};assert(topic.unlocked(game.state.story.flags));
 topic.menu(()=>{});choices[1].run();assert.equal(shown.length,1);assert.equal(shown[0].unvoiced,true);assert(Object.values(A.pools).flat().includes(shown[0].text));
 topic.finishSeller(game.state.story.flags);await new Promise(setImmediate);assert.equal(notices.length,1);
});
