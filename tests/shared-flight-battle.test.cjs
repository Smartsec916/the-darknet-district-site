const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'../void-runner/'+name+'.js'),'utf8');
const B=require('../void-runner/flight-battle.js'),balance=require('../void-runner/balance.js').defaults;
const universe=require('../void-runner/universe.js'),noop=()=>{};
function engine(band){
 const c=vm.createContext({VoidFlightBattle:B,VOID_BALANCE:{...balance},VoidWarp:require('../void-runner/warp.js'),VoidEnemyPilots:require('../void-runner/enemy-pilots.js'),FM:require('../void-runner/cockpit-math.js'),
  flight:{rocks:[],route:{phase:'encounter'}},enemies:[],spawned:0,spawnClock:0,elapsed:0,mode:'play',current:band,VoidUniverse:universe,
  state:{location:'earth',creditGear:[],loadout:{},shipLoadouts:{}},VoidShips:{ships:{starter:{}}},C:{flight:()=>band,switchShip:noop},localStorage:{getItem:()=>null},SAVE_KEY:'test',trialGear:null,devMissileTrial:false,
  save:noop,update:noop,hurt:noop,fireMissile:noop,arrive:noop,openGameMenu:noop,drawWarpMarker:noop,announce:noop,performance:{now:()=>0},$:()=>({}),screen:{classList:{add:noop}},button:noop,menuShell:noop,document:{addEventListener:(event,fn)=>{if(event==='click')c.click=fn;}}});
 c.launch=()=>{c.current=c.C.flight();};c.flightBasis=()=>c.FM.basis(0,0,0);c.VoidStory={hostile:e=>e.relationship==='hostile'};
 const s=read('cockpit'),expansion=read('expansion');vm.runInContext(read('game').match(/function spawnEnemy\(\) \{[\s\S]*?\n\}/)[0]+'\n'+expansion.slice(expansion.indexOf('const expansionSpawn='),expansion.indexOf('function activateDrive'))+'\n'+s.slice(s.indexOf('const cockpitSpawn='),s.indexOf('function moveRelative')),c);
 return c;
}
function snapshot(c){return {site:c.flight.battle,ships:c.enemies.map(e=>[e.className,e.armor,e.shield,e.pilot.tier,e.x,e.y,e.z,e.velocity])};}
test('campaign interdiction and skirmish launch build identical ships and cover for every campaign group',async()=>{
 for(const [id,band] of Object.entries(universe.threatBands)){
  const a=engine(band),b=engine(band);vm.runInContext('interdictionWave()',a);vm.runInContext(read('flight-skirmish'),b);
  b.click({target:{closest:()=>({dataset:{action:'flight-group:'+id}})}});await b.VoidFlightSkirmish.start();
  assert.equal(b.VoidFlightSkirmish.active.status,'active');assert.deepEqual(JSON.parse(JSON.stringify(snapshot(a))),JSON.parse(JSON.stringify(snapshot(b))));
  assert.equal(a.enemies.length,band.enemies);assert.equal(a.flight.battle.rocks.filter(r=>r.major).length,10);
 }
});
test('shared editor changes reach both launch paths for every campaign group',async()=>{
 for(const [id,band] of Object.entries(universe.threatBands)){
  const campaign=engine(band),practice=engine(band),shield=balance.enemyShield+3;
  for(const ctx of [campaign,practice])ctx.VOID_BALANCE.enemyShield=shield;
  vm.runInContext('interdictionWave()',campaign);
  vm.runInContext(read('flight-skirmish'),practice);
  practice.click({target:{closest:()=>({dataset:{action:'flight-group:'+id}})}});
  await practice.VoidFlightSkirmish.start();
  assert.ok(campaign.enemies.length>0);
  for(const ctx of [campaign,practice]){
   assert.equal(ctx.enemies.length,band.enemies);
   assert.ok(ctx.enemies.every(e=>e.shield===shield),id);
  }
  assert.equal(JSON.stringify(snapshot(campaign)),JSON.stringify(snapshot(practice)),id);
 }
});
test('option A, editable armour and shield, asteroid cover, collisions and engagement edge',()=>{
 assert.deepEqual([0,1,2].map(t=>B.enemy(t,3,0,balance).armor),[10,16,24]);
 assert.equal(B.enemy(2,3,1,balance).armor,26);assert.equal(B.enemy(2,3,2,balance).armor,34);
 assert.equal(B.enemy(2,3,2,{...balance,eliteArmor:11,gunshipArmorBonus:4,enemyHull:4,enemyShield:6}).armor,30);
 const s=B.site(),r=s.rocks[0],a={...r,x:r.x-25},b={...r,x:r.x+25};
 assert(B.blocked(s.rocks,a,b));assert(!B.blocked(s.rocks,{...a,y:900},{...b,y:900}));
 assert.equal(B.impact({...r,x:0,y:0,z:0}).depth,r.size+3);s.position.x=701;assert(B.edge(s,1).warning);s.position.x=0;assert(!B.edge(s,1).forfeit);assert.equal(s.boundaryTime,0);
});

test('scripted mission ships keep their role and use the shared class armour',()=>{
 for(const [kind,armor,role] of [['boss',26,'boss'],['generator',16,'generator']]){
  const c=engine({name:'Mission test',kind,tier:1,enemies:1});
  vm.runInContext('spawnEnemy()',c);
  assert.equal(c.enemies[0][role],true);assert.equal(c.enemies[0].armor,armor);
  assert.equal(c.enemies[0].maxArmor,armor);assert.equal(c.flight.rocks.filter(r=>r.major).length,10);
 }
});
