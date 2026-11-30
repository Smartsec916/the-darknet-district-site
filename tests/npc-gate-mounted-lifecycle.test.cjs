'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const source=readFileSync(require.resolve('../void-runner/npc-made.js'),'utf8');
function part(a,b){const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j);}
const pinSource=part('  function gatePinned(p){','  function step(p,dt,cam)');
const syncSource=part('  function sync(){','  function tick(dt){');
function fixture(kind){
 const session={},user={},node={isEnabled:()=>true},c={model:'old'},p={id:'iris',c,node,going:false},people=new Map([['iris',p]]),items=new Map([['iris',{}]]),L={interactions:[items.get('iris')]};
 let pinned=true,currentSession=session,currentUser=user,disposed=false,scene='street',removed=0,arrived=0;
 const root={VoidGateTransit:{actorGatePinned:(id,n)=>pinned&&id==='iris'&&n===node},VoidApartments:{districtPair:kind==='residence'?{iris:true}:{}}};
 const cs=kind==='deleted'?{}:{iris:kind==='changed'?{model:'new'}:c};
 const deps={root,people,items,HERE:new Set(['avenue']),wl:()=>L,cache:()=>null,chars:()=>cs,camNow:()=>null,present:()=>kind!=='schedule',atHome:()=>kind==='home',inView:()=>false,leave:id=>{removed++;people.delete(id);},residentOuting:()=>({area:'flat'}),planOf:()=>({area:kind==='area'?'port':'avenue',mode:'stay',x:2,z:3}),areaOfPlan:p=>p.area,away:new Set(),seenAt:()=>false,has:()=>true,ask:()=>{},arrive:(id,c,P)=>{arrived++;people.set(id,{id,c,node:{isEnabled:()=>true}});},itemFor:id=>items.get(id),nameCards:()=>{},where:{get scene(){return scene;}},mountedSession:session,mountedUser:user,sessionNow:()=>currentSession,userNow:()=>currentUser};
 const {sync,gatePinned}=new Function(...Object.keys(deps),'let disposed=false;'+pinSource+syncSource+'\nreturn {sync,gatePinned};')(...Object.values(deps));
 return {sync,p,people,L,gatePinned,release:()=>{pinned=false;},switchSession:()=>{currentSession={};},switchUser:()=>{currentUser={};},otherScene:()=>{scene='interior';},removed:()=>removed,arrived:()=>arrived};
}
for(const kind of ['deleted','schedule','home','area','changed','residence'])test('active mounted checkpoint pin defers '+kind+' synchronization',()=>{
 const f=fixture(kind);f.sync();assert.equal(f.people.get('iris'),f.p);assert.equal(f.removed(),0);assert.equal(f.arrived(),0);assert.equal(f.L.interactions.length,0);
 f.release();f.sync();assert.equal(f.removed(),1);
 if(kind==='changed'){assert.equal(f.arrived(),1);assert.notEqual(f.people.get('iris'),f.p);}
 else assert.equal(f.people.has('iris'),false);
});
test('mounted pin does not carry across account, session, scene or replacement identity',()=>{
 for(const change of ['switchSession','switchUser','otherScene']){
  const f=fixture('deleted');assert.equal(f.gatePinned(f.p),true);assert.equal(f.gatePinned({...f.p,node:{}}),false);
  f[change]();assert.equal(f.gatePinned(f.p),false);f.sync();assert.equal(f.removed(),1);
 }
});
