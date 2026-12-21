/* Shared VR sessions on the hub: public discovery and joining, private sessions that only a join code opens, and what happens when people leave. */
const test=require('node:test'),assert=require('node:assert/strict');
const {Hub,parse,VR}=require('../tools/district-hub/protocol.cjs');
function rig(){let now=1e6;const sent=new Map();
 const hub=new Hub({send:(c,m)=>{(sent.get(c)||sent.set(c,[]).get(c)).push(m);},close:()=>{},now:()=>now});
 const join=(c,uid,extra={})=>{hub.join(c,{t:'hello',token:'x',room:'district-interior'},{uid,anonymous:false,model:'district-resident',handle:uid.replace('-','_')+'_x',...extra});hub.state(c,{t:'state',x:1,z:1,yaw:0});now+=200;};
 return {hub,join,adv:ms=>{now+=ms;},msgs:c=>sent.get(c)||[],last:(c,t)=>(sent.get(c)||[]).filter(m=>!t||m.t===t).at(-1),clear:()=>sent.clear()};}
const create=(priv,exp='forest')=>({t:'vr-create',exp,opts:'{}',private:priv});

test('only well-formed session messages parse',()=>{
 for(const ok of ['{"t":"vr-list"}','{"t":"vr-leave"}','{"t":"vr-create","exp":"forest","opts":"{\\"scene\\":\\"dusk\\"}","private":true}','{"t":"vr-join","id":"0123456789ab"}','{"t":"vr-join","code":"ABCD-EFGH"}'])assert(parse(ok),ok);
 for(const bad of ['{"t":"vr-create","exp":"Forest!","opts":"{}","private":true}','{"t":"vr-create","exp":"forest","opts":"{}","private":"yes"}','{"t":"vr-create","exp":"forest","opts":"[1]","private":false}','{"t":"vr-create","exp":"forest","opts":"{\\"a\\":{\\"b\\":1}}","private":false}','{"t":"vr-create","exp":"forest","opts":"{}","private":false,"owner":"me"}','{"t":"vr-join","id":"../x"}','{"t":"vr-join","id":"0123456789ab","code":"x"}','{"t":"vr-list","all":true}'])assert.equal(parse(bad),null,bad);
});
test('a public session is listed, joinable, and its members see each other but not the District',()=>{
 const r=rig();r.join('a','uid-a');r.join('b','uid-b');r.join('c','uid-c');r.clear();
 assert(r.hub.vrCreate('a',create(false)).ok);const mine=r.last('a','vr-room');assert.equal(mine.session.private,false);assert.equal(mine.session.code,undefined);assert.deepEqual(mine.peers,[]);
 assert.equal(r.last('b','leave').id,r.hub.byConn.get('a').id,'the District sees the player go');
 r.hub.vrList('b');const list=r.last('b','vr-sessions').list;assert.equal(list.length,1);assert.equal(list[0].count,1);assert.equal(list[0].cap,VR.cap);assert.equal(list[0].exp,'forest');assert.equal(list[0].code,undefined);
 r.hub.state('a',{t:'state',x:500,z:900,yaw:0});r.clear();   // a VR world has its own coordinates
 assert(r.hub.vrJoin('b',{t:'vr-join',id:list[0].id}).ok);assert.equal(r.last('b','vr-room').peers.length,1,'the joiner is handed who is already inside');
 r.hub.state('b',{t:'state',x:501,z:900,yaw:0});assert.equal(r.last('a','join').peer.id,r.hub.byConn.get('b').id);
 assert(!r.msgs('c').some(m=>m.t==='join'||m.t==='state'),'someone still in the District sees nothing of the session');
 r.adv(200);r.hub.state('c',{t:'state',x:2,z:2,yaw:0});assert(!r.msgs('a').some(m=>m.t==='state'&&m.id===r.hub.byConn.get('c').id),'and the session sees nothing of the District');
});
test('a private session is never listed and cannot be entered by its id, only with its code',()=>{
 const r=rig();r.join('a','uid-a');r.join('b','uid-b');r.clear();
 r.hub.vrCreate('a',create(true));const s=r.last('a','vr-room').session;assert.match(s.code,VR.code);assert.equal(s.private,true);
 r.hub.vrList('b');assert.deepEqual(r.last('b','vr-sessions').list,[]);
 assert.equal(r.hub.vrJoin('b',{t:'vr-join',id:s.id}).ok,false);const refused=r.last('b','vr-refused').reason;
 assert.equal(r.hub.vrJoin('b',{t:'vr-join',id:'ffffffffffff'}).ok,false);assert.equal(r.last('b','vr-refused').reason,refused,'a private session answers exactly like one that does not exist');
 assert.equal(r.hub.vrJoin('b',{t:'vr-join',code:'AAAAAAAA'}).ok,false);
 assert(r.hub.vrJoin('b',{t:'vr-join',code:s.code.toLowerCase().replace(/(.{4})/,'$1-')}).ok,'the code works, however it was typed');
 assert.equal(r.last('b','vr-room').session.id,s.id);
 // whoever was let in may come back by id while the session lives (a reconnect); it stays unlisted
 r.hub.vrLeave('b');assert.equal(r.last('b','vr-room').session,null);assert(r.hub.vrJoin('b',{t:'vr-join',id:s.id}).ok);
 r.hub.vrList('b');assert.deepEqual(r.last('b','vr-sessions').list,[]);
});
test('wrong codes are limited, codes expire, guests and full sessions are refused',()=>{
 const r=rig();r.join('a','uid-a');r.join('b','uid-b');r.join('g','uid-g',{anonymous:true});
 r.hub.vrCreate('a',create(true));const s=r.last('a','vr-room').session;
 for(let i=0;i<VR.badCodes;i++)r.hub.vrJoin('b',{t:'vr-join',code:'BBBBBBB'+'23456'[i]});
 assert.equal(r.hub.vrJoin('b',{t:'vr-join',code:s.code}).ok,false,'even the right code is refused while locked out');assert.match(r.last('b','vr-refused').reason,/Too many/);
 r.adv(VR.badCodeWindowMs+1);assert(r.hub.vrJoin('b',{t:'vr-join',code:s.code}).ok);
 assert.equal(r.hub.vrCreate('g',create(false)).ok,false);assert.equal(r.hub.vrJoin('g',{t:'vr-join',code:s.code}).ok,false);
 r.join('c','uid-c');r.adv(VR.codeMs);assert.equal(r.hub.vrJoin('c',{t:'vr-join',code:s.code}).ok,false,'an old code no longer opens the session');
 const q=rig();q.join('o','uid-o');q.hub.vrCreate('o',create(false));const id=q.last('o','vr-room').session.id;
 for(let i=1;i<VR.cap;i++){q.join('m'+i,'uid-m'+i);assert(q.hub.vrJoin('m'+i,{t:'vr-join',id}).ok);}
 q.join('late','uid-late');assert.equal(q.hub.vrJoin('late',{t:'vr-join',id}).ok,false);assert.match(q.last('late','vr-refused').reason,/full/);
});
test('the creator leaving passes the session on; it ends when the last member leaves; a dropped connection counts as leaving',()=>{
 const r=rig();r.join('a','uid-a');r.join('b','uid-b');r.hub.vrCreate('a',create(false));const id=r.last('a','vr-room').session.id;r.hub.vrJoin('b',{t:'vr-join',id});
 r.hub.state('a',{t:'state',x:5,z:5,yaw:0});r.hub.state('b',{t:'state',x:6,z:5,yaw:0});r.clear();
 r.hub.vrLeave('a');assert.equal(r.last('b','leave').id,r.hub.byConn.get('a').id);assert.equal(r.last('b','vr-update').session.count,1);assert.equal(r.hub.sessions.get(id).owner,'uid-b');
 assert.equal(r.last('a','vr-room').session,null,'the creator is back in the District');
 r.hub.closed('b');assert.equal(r.hub.sessions.size,0,'an empty session is removed');
 r.hub.vrList('a');assert.deepEqual(r.last('a','vr-sessions').list,[]);
 r.adv(VR.createEveryMs);assert(r.hub.vrCreate('a',create(false)).ok);assert.equal(r.hub.vrCreate('a',create(false)).ok,false,'sessions cannot be opened in a burst');
});

test('Castle Siege admits two per side, restores NPCs and persists breaches for replacements',()=>{
 const r=rig(),h=r.hub;
 for(const c of 'abcde')r.join(c,'user-'+c);
 const {id}=h.vrCreate('a',{...create(false,'suite'),opts:'{"environment":"siege-attacker"}'});
 const join=(c,side)=>h.vrJoin(c,parse(JSON.stringify({t:'vr-join',id,side}))).ok;
 const session=()=>r.last('a','vr-update').session;
 assert.ok(join('b','defend'));
 assert.ok(join('c','attack'));
 assert.equal(join('d','attack'),false);
 assert.ok(join('d','defend'));
 assert.equal(join('e','defend'),false);
 assert.deepEqual(session().teams,[2,2]);
 assert.equal(session().cap,4);
 assert.deepEqual(session().siege.slots,[...'acbd'].map(c=>h.byConn.get(c).id));
 h.vrList('e');
 const listing=r.last('e','vr-sessions').list[0];
 assert.equal(listing.siege,undefined);
 assert.deepEqual(listing.teams,[2,2]);
 const act=(c,action,x,y=0)=>h.siege(c,parse(JSON.stringify({t:'siege',action,x,y})));
 h.state('a',{t:'state',x:5,z:-23,yaw:0});
 h.state('b',{t:'state',x:3,z:1,yaw:3});
 h.state('c',{t:'state',x:-4,z:-15.5,yaw:0});
 act('c','push',0);assert.equal(session().siege.towers[0],-11.2);
 act('b','launch',5.4,1.7);
 for(let i=0;i<3;i++){
  act('a','launch',-4,1.6);
  assert.equal(session().siege.hp[2],3-i);
  r.adv(4500);h.siegeTick();
  for(const c of 'abcd')assert.equal(r.last(c,'vr-update').session.siege.hp[2],2-i);
 }
 assert.deepEqual(session().siege.hp,[3,2,0,3]);
 h.vrLeave('b');
 assert.equal(session().siege.slots[2],null);
 for(let i=0;i<4;i++){act('a','hit',2,1);r.adv(500);}
 assert.equal(session().siege.down[2],true);
 assert.ok(join('e','defend'));
 const replacement=r.last('e','vr-room').session;
 assert.equal(replacement.siege.down[2],false);
 assert.equal(replacement.siege.hp[2],0);
 assert.equal(replacement.siege.slots[2],h.byConn.get('e').id);
 h.drop('a',1000,'bye');
 assert.equal(r.last('e','vr-update').session.siege.slots[0],null);
});

test('private castle codes allow either side and reject malformed moves',()=>{
 const r=rig();r.join('a','user-a');r.join('b','user-b');
 r.hub.vrCreate('a',{...create(true,'suite'),opts:'{"environment":"siege"}'});
 const {code}=r.last('a','vr-room').session;
 assert.ok(r.hub.vrJoin('b',parse(JSON.stringify({t:'vr-join',code,side:'attack'}))).ok);
 assert.deepEqual(r.last('b','vr-room').session.teams,[1,1]);
 assert.equal(parse(JSON.stringify({t:'vr-join',code,side:'third'})),null);
 assert.equal(parse('{"t":"siege","action":"launch","x":99,"y":1}'),null);
 assert.equal(parse('{"t":"siege","action":"hit","x":1,"y":1,"side":"attack"}'),null);
});

test('siege health, shield recovery, defeat and respawn are symmetric',()=>{
 for(const [source,target,index] of [['a','b',2],['b','a',0]]){
  const r=rig(),h=r.hub;
  r.join('a','user-a');r.join('b','user-b');
  h.vrCreate('a',{...create(true,'suite'),opts:'{"environment":"siege-attacker"}'});
  const {code}=r.last('a','vr-room').session;
  h.vrJoin('b',{t:'vr-join',code,side:'defend'});
  for(const c of 'ab')h.state(c,{t:'state',x:0,z:c==='a'?-9:-11,yaw:0});
  const state=()=>r.last(target,'vr-update').session.siege;
  const hit=(arrow=0)=>{r.adv(510);h.siege(source,{t:'siege',action:'hit',x:index,y:arrow});};
  const guard=()=>h.siege(target,{t:'siege',action:'guard',x:0,y:0});
  guard();hit();assert.equal(state().events[index].blocked,true);
  hit(1);assert.equal(state().events[index].arrow,true);assert.equal(state().health[index],100);
  guard();r.adv(400);hit();assert.equal(state().health[index],65,'guard cannot be refreshed continuously');
  hit();assert.equal(state().health[index],30);
  hit();assert.equal(state().down[index],true);assert.equal(state().health[index],0);
  r.adv(3100);h.siegeTick();assert.equal(state().health[index],100);assert.equal(state().down[index],false);
  hit(1);assert.equal(state().health[index],100,'spawn protection');
  r.adv(2000);
  for(const value of [75,50,25,0]){hit(1);assert.equal(state().health[index],value);}
  h.vrLeave(target);assert.equal(r.last(source,'vr-update').session.siege.health[index],100);
  assert.equal(r.last(source,'vr-update').session.siege.down[index],false);
 }
});

test('a defender sees the shared assault leave cover, use the towers and fight without damaging the gate',()=>{
 const r=rig(),h=r.hub;
 r.join('a','user-a');
 h.vrCreate('a',{...create(true,'suite'),opts:'{"environment":"siege"}'});
 const a=[...h.sessions.values()][0].siege;
 assert.ok(a.guards.slice(0,2).every(g=>g.x<-8&&g.z<-24));
 let fell=-1;
 for(let k=0;k<180;k++){
  r.adv(250);h.siegeTick();
  if(k===32)assert.ok(a.guards[0].z>-40&&a.guards[0].z<-30);
  if(k===61)assert.ok(a.guards[0].z>-20&&a.guards[0].z<-6);
  if(k===48)assert.equal(a.hp[0],3);
  fell=a.down.indexOf(true);
  if(fell>=0)break;
 }
 assert.equal(a.hp[0],3);assert.ok(a.towers.some(z=>z===-6.65));
 assert.notEqual(fell,-1);
 const spot={...a.guards[fell]};
 for(let k=0;k<31;k++){r.adv(250);h.siegeTick();}
 assert.deepEqual(a.guards[fell],spot);
 r.adv(250);h.siegeTick();
 assert.equal(a.health[fell],100);
 assert.equal(a.down[fell],false);
 assert.equal(a.guards[fell].next,0);
});

test('classroom host controls the performance, guests can nominate students, host migration transfers control',()=>{
 const r=rig();for(const c of ['a','b','c'])r.join(c,'uid-'+c);
 r.hub.vrCreate('a',{...create(false,'suite'),opts:'{"environment":"college"}'});
 const session=r.last('a','vr-room').session;
 assert.ok(session.teacher);
 r.hub.vrJoin('b',{id:session.id});r.clear();
 const msg=parse(JSON.stringify({t:'lesson',mask:3,line:190,busy:true}));
 assert.ok(msg);assert.equal(parse('{"t":"lesson","pick":4}'),null);
 assert.equal(parse('{"t":"lesson","mask":15,"line":490,"busy":true}'),null);
 r.hub.lesson('b',msg);assert.equal(r.last('a','lesson'),undefined);
 r.hub.lesson('a',msg);assert.equal(r.last('b','lesson').line,190);assert.equal(r.last('c','lesson'),undefined);
 r.hub.lesson('b',parse('{"t":"lesson","pick":2}'));assert.equal(r.last('a','lesson').pick,2);
 r.hub.vrLeave('a');assert.notEqual(r.last('b','vr-update').session.teacher,session.teacher);
});

function treasureMatch(){
 const r=rig(),h=r.hub;
 for(const c of 'ab')r.join(c,'user-'+c);
 h.vrCreate('a',{...create(true,'suite'),opts:'{"environment":"siege-attacker"}'});
 const {code}=r.last('a','vr-room').session;
 h.vrJoin('b',{t:'vr-join',code,side:'defend'});
 const place=(c,x,z,y=0)=>h.state(c,{t:'state',x,y,z,yaw:0});
 place('a',0,-9);place('b',0,-10);
 const act=(c,action,x=0,y=0)=>h.siege(c,parse(JSON.stringify({t:'siege',action,x,y})));
 return {...r,h,code,act,place,a:[...h.sessions.values()][0].siege};
}
test('only a standing attacker in reach can open the chest and the round then freezes',()=>{
 const {h,a,act,place,adv,last}=treasureMatch();
 act('a','chest');assert.equal(a.winner,null);
 adv(500);place('b',1.2,4);act('b','chest');assert.equal(a.winner,null);
 place('a',1.2,4,2.45);act('a','chest');assert.equal(a.winner,null);
 adv(500);place('a',1.2,4);act('a','chest');
 assert.equal(a.winner,'attack');assert.equal(last('b','vr-update').session.siege.chest,true);
 adv(500);act('b','hit',0);h.siegeTick();assert.equal(a.health[0],100);
});
test('lives persist across replacement, third death eliminates a slot and team wipe ends play',()=>{
 const {h,a,act,adv}=treasureMatch();
 for(const slot of [0,1]){
  for(let n=2;n>=0;n--){
   for(let k=0;k<4;k++){adv(600);act('b','hit',slot,1);}
   assert.equal(a.lives[slot],n);assert.equal(a.down[slot],true);
   adv(8100);h.siegeTick();assert.equal(a.down[slot],n===0);
  }
  if(!slot){h.vrLeave('a');assert.equal(a.slots[0],null);assert.equal(a.lives[0],0);assert.ok(a.down[0]);}
 }
 assert.equal(a.winner,'defend');
});
test('shared defender can take bow duty and hand it back to the NPC',()=>{
 const {h,a,adv,act,place}=treasureMatch();
 adv(500);place('b',-.7,1.5);act('b','bow',1);
 const march=()=>{for(let k=0;k<35;k++){adv(250);h.siegeTick();}};
 march();assert.ok(!a.guards[3].bow);act('b','bow',0);
 march();assert.equal(a.guards[3].y,2.45);assert.ok(a.guards[3].bow);
 act('b','bow',1);march();assert.ok(!a.guards[3].bow);
 assert.ok(a.towers[1]>-17);assert.equal(a.guards[3].y,2.45);assert.ok(a.guards[3].x>3);
});
test('unopposed NPCs win from the towers while the gate stays intact',()=>{
 const r=rig(),h=r.hub;r.join('a','user-a');
 h.vrCreate('a',{...create(true,'suite'),opts:'{"environment":"siege"}'});
 const a=[...h.sessions.values()][0].siege;
 for(let k=0;k<400&&!a.winner;k++){r.adv(250);h.siegeTick();}
 assert.equal(a.winner,'attack');assert.equal(a.chest,true);assert.equal(a.hp[0],3);
});

test('a player push draws the remaining defender to that bridge before the climb ends',()=>{
 for(const i of [0,1]){
  const {h,a,adv,act,place}=treasureMatch(),x=i?4:-4;
  adv(500);place('a',x,a.towers[i]-1.25);act('a','push',i);
  assert.equal(a.lead,i);
  for(let k=0;k<32;k++){adv(250);h.siegeTick();}
  const b=a.guards[3];
  assert.equal(b.y,2.45);assert.ok(Math.hypot(b.x-x,b.z+4.2)<1.5);
 }
});

test('four player arrows take a shared NPC life and the next life starts at full HP',()=>{
 const {h,a,adv,act,place}=treasureMatch();
 place('b',0,-4.2,2.45);
 for(const hp of [75,50,25,0]){
  adv(1300);act('b','hit',1,1);
  assert.equal(a.health[1],hp);assert.equal(a.events[1].arrow,true);
 }
 assert.equal(a.lives[1],2);assert.equal(a.down[1],true);
 adv(8100);h.siegeTick();assert.equal(a.health[1],100);assert.equal(a.down[1],false);
});

test('each catapult holds three stones per round and validates side, range and reload',()=>{
 const {h,a,adv,act,place,last}=treasureMatch();
 adv(500);place('b',-22,-16);act('b','launch',0,1);
 act('a','launch',0,1);assert.deepEqual(a.ammo,[3,3,3]);
 for(let n=2;n>=0;n--){
  adv(4500);h.siegeTick();
  place('a',-22,-16);act('a','launch',-4,1.6);
  assert.deepEqual(a.ammo,[n+1,n+1,n]);assert.ok(a.shots[2]);
  adv(310);act('a','launch',-4,1.6);assert.equal(a.ammo[2],n);
  adv(310);place('a',5,-23);act('a','launch',4,1.6);
  place('b',3,1);act('b','launch',14,1.6);
  assert.deepEqual(last('a','vr-update').session.siege.ammo,[n,n,n]);
  assert.ok(a.shots.every(Boolean));
 }
 adv(4500);h.siegeTick();assert.deepEqual(a.hp,[3,3,0,0]);
 act('a','launch',0,1);act('b','launch',5.4,1);
 adv(500);place('a',-22,-16);act('a','launch',0,1);
 assert.deepEqual(a.shots,[null,null,null]);assert.deepEqual(a.ammo,[0,0,0]);
});
