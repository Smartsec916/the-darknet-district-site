'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const R=require('../void-runner/relay.js'),court=require('../void-runner/low-quay-court.js');
const U=require('../void-runner/universe.js');
const reports=require('../void-runner/relay-content.json');
const doors='station-door-repaired',coffee='warflying-coffee-maker';
function start(event,started=0){return {event,started,finished:false};}
function finish(report,audible=true){return Object.assign(report,{end:report.started+10,finished:true,audible});}
const nearby=[{index:7,ready:true,distance:3}];
test('public system coverage includes both Quays without leaking the two faction stations',()=>{
 assert.deepEqual([...R.systemIds].sort(),Object.keys(U.systems).sort());
 const news=reports.segments.find(s=>s.event===doors&&!s.draft);
 assert.ok(R.systemsOf(news).includes('stale'));
 assert.ok(R.systemsOf({kind:'function'}).includes('stale'));
 assert.ok(!R.systemsOf({kind:'communion'}).includes('stale'));
 assert.ok(!R.systemsOf({kind:'natural-order'}).includes('stale'));
});
test('one nearby pair responds to the completed story and varies later turns',()=>{
 const hear=court.audience({chance:1,random:()=>0,cooldown:60});
 function play(event,t){
  const s=start(event,t);
  assert.equal(hear(s,nearby,t),undefined);
  const ret=hear(finish(s),nearby,t+10);
  assert.equal(hear(s,nearby,t+10.1),undefined);
  return ret;
 }
 const first=play(doors,0);
 assert.equal(first.index,7);
 assert.match(first.lines.join(' '),/door/i);
 assert.equal(play(coffee,20),undefined);
 assert.match(play(coffee,80).lines.join(' '),/coffee/i);
 assert.notDeepEqual(play(doors,160).lines,first.lines);
});
test('do not invent reactions after a missed opening, interruption, changed room, muted take, or unrelated story',()=>{
 for(const kind of ['late','cancel','away','silent','other','busy','expired','disabled']){
  const hear=court.audience({chance:kind==='disabled'?0:1,random:()=>0});
  const s=start(kind==='other'?'unknown-story':doors);
  if(kind!=='late')hear(s,nearby,0);
  if(kind==='cancel')hear(null,nearby,3);
  if(kind==='away')hear(s,[{index:7,ready:true,distance:9}],4);
  assert.equal(hear(finish(s,kind!=='silent'),nearby,kind==='expired'?17:10,kind==='busy'),undefined,kind);
 }
});

test('four editorial scripts use the same public facts and remain outside playback until recorded',()=>{
 const drafts=require('../tools/audio/quay-relay-drafts.json');
 assert.equal(drafts.length,4);
 assert.ok(drafts.every(s=>s.draft&&s.event==='nexus-humanitarian-crisis'&&!reports.segments.some(t=>t.id===s.id)));
 assert.deepEqual(R.validate({...reports,segments:reports.segments.concat(drafts)}),[]);
 assert.deepEqual(new Set(drafts.map(R.perspectiveOf)),new Set(['neutral','function','natural-order','communion']));
});
