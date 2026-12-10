'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('../void-runner/ncz-gates.js'),'utf8');

function fixture(source,{withHologram=true,cleanupFault='',duringCleanup=()=>{}}={}){
 const a=source.indexOf(' function mountedActorPosition(p){'),b=source.indexOf(' function build({',a),i=source.indexOf('// ---- the doors\' controller ----'),j=source.indexOf('\n }\n root.VoidGates',i);
 assert.ok(a>=0&&b>a&&i>=0&&j>i);
 const node={position:{x:1,z:2},isEnabled:()=>true};
 const people=new Map([['iris',{node}]]),solid={id:'shared',open:false};
 const door={id:'shared',can:true,foot:true,open:0,kick:0,hold:false,retreat:0,parts:[],x:1,z:2,axis:'x',half:1};
 const scanners=new Map([['lane',{on:false}]]);let reads=0,cleanups=0,holoCleanups=0,holoTicks=0;
 const holo=withHologram?{dispose(){holoCleanups++;duringCleanup();if(cleanupFault==='hologram')throw Error('hologram cleanup');},tick(){holoTicks++;}}:null;
 const deps={holo,root:{},doorEnv:{solidOf:()=>{reads++;return solid;},traffic:()=>{reads++;return {walker:null,riding:false};},closed:()=>{reads++;return !solid.open;},doorOpened:()=>{}},initialSecured:true,doorList:[door],actorPeople:()=>{reads++;return people;},scanners,statusLights:[],quarter:'oldtown',Q:{valid:()=>true,laneAt:()=>({key:'lane'}),gatesOf:()=>[]},guards:[],lights:[{dispose(){cleanups++;if(cleanupFault==='light')throw Error('light cleanup');}},{dispose(){if(cleanupFault)cleanups++;}}],nodes:cleanupFault==='node'?[{dispose(){throw Error('node cleanup');}}]:[],own:cleanupFault?[{dispose(){cleanups++;}}]:[]};
 const g=new Function(...Object.keys(deps),'let disposed=false;\n'+source.slice(a,b)+'\n'+source.slice(i,j))(...Object.values(deps));
 return {g,node,door,scanners,reads:()=>reads,cleanups:()=>cleanups,holo,holoCleanups:()=>holoCleanups,holoTicks:()=>holoTicks};
}
test('live mounted gate retains normal scanner, door and actor observations',()=>{
 const {g,node}=fixture(source);
 assert.equal(g.doors.closed(),true);assert.equal(g.doors.secured,true);
 assert.equal(g.actorPosition('iris').identity,node);assert.equal(g.actorOwnsLane('iris',node,'lane'),true);
 const token=g.beginActorScan('lane');assert.ok(token);assert.equal(g.ownsActorScan('lane',token),true);assert.equal(g.endActorScan('lane',token),true);
 g.doors.secure(false);assert.equal(g.doors.release('shared'),true);assert.equal(g.doors.hold('shared',true),true);
});
test('disposed mounted gate cannot supply physical evidence or accept door and scan commands',()=>{
 const f=fixture(source),{g,node,door,scanners}=f;
 g.dispose();g.dispose();const reads=f.reads();
 assert.equal(f.cleanups(),1);assert.equal(g.hologram,f.holo);assert.equal(f.holoCleanups(),1);assert.equal(g.actorPosition('iris'),null);assert.equal(g.actorOwnsLane('iris',node,'lane'),false);
 assert.equal(g.actorLaneOccupied(),false);assert.equal(g.doors.closed(),false);assert.equal(g.doors.secured,null);
 assert.deepEqual(g.doors.list,[]);assert.deepEqual(g.doors.state(),{});assert.equal(g.doors.openness(),null);
 assert.equal(g.doors.secure(false),false);assert.equal(g.doors.retreat('shared'),false);assert.equal(g.doors.release('shared'),false);assert.equal(g.doors.hold('shared',true),false);
 assert.equal(g.scan('lane',true),false);assert.equal(g.beginActorScan('lane'),null);
 g.tick(1,1);g.doors.tick(1);assert.equal(f.holoTicks(),0);assert.equal(f.reads(),reads);assert.equal(door.kick,0);assert.equal(door.hold,false);assert.equal(scanners.get('lane').on,false);
});
test('disposed mount cannot consume old scanner token or affect replacement gate',()=>{
 const a=fixture(source),b=fixture(source),old=a.g.beginActorScan('lane'),fresh=b.g.beginActorScan('lane');
 assert.ok(old);assert.ok(fresh);a.g.dispose();
 assert.equal(a.holoCleanups(),1);assert.equal(b.holoCleanups(),0);
 assert.equal(a.g.ownsActorScan('lane',old),false);assert.equal(a.g.endActorScan('lane',old),false);
 assert.equal(a.g.scan('lane',false),false);assert.equal(b.g.ownsActorScan('lane',old),false);assert.equal(b.g.ownsActorScan('lane',fresh),true);
 assert.equal(b.scanners.get('lane').on,true);assert.equal(b.g.endActorScan('lane',fresh),true);
});

test('disposed mounted gate without an optional hologram retains normal cleanup',()=>{
 const f=fixture(source,{withHologram:false});
 assert.equal(f.g.hologram,null);f.g.dispose();f.g.dispose();
 assert.equal(f.cleanups(),1);assert.equal(f.holoCleanups(),0);
 assert.equal(f.g.beginActorScan('lane'),null);
});

test('gate cleanup is not successful before or during disposal',()=>{
 let g;const f=fixture(source,{duringCleanup:()=>{assert.equal(g.cleanupSucceeded(),false);g.dispose();}});g=f.g;
 assert.equal(g.cleanupSucceeded(),false);g.dispose();assert.equal(g.cleanupSucceeded(),true);
 g.dispose();assert.equal(f.holoCleanups(),1);assert.equal(f.cleanups(),1);
});
for(const fault of ['hologram','light','node'])test('gate cleanup failure stays visible and remaining resources are attempted: '+fault,()=>{
 const f=fixture(source,{cleanupFault:fault}),g=f.g;
 if(fault==='node')g.dispose();else assert.throws(()=>g.dispose(),new RegExp(fault+' cleanup'));
 assert.equal(f.cleanups(),3);assert.equal(f.holoCleanups(),1);
 assert.equal(g.cleanupSucceeded(),false);assert.equal(g.doors.release('shared'),false);
 g.dispose();assert.equal(g.cleanupSucceeded(),false);assert.equal(f.cleanups(),3);
});
