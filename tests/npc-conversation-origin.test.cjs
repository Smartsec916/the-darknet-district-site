'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('../void-runner/npc-made.js'),'utf8');
const i=source.indexOf('  const convo=()=>'),j=source.indexOf('  // a follow / lead step',i);
assert.ok(i>=0&&j>i);
const body=source.slice(i,j);
function fixture(){
 const current={mode:'walking',walkTarget:null,speech:null},root={VoidConversationUI:{isOpen:false}};
 const tick=new Function('root','chars','getContext','ACTION','let mode,walkTarget,speech;'+body+';return ()=>{({mode,walkTarget,speech}=getContext());return chatting();};')(root,()=>({traveller:{},partner:{}}),()=>current,'made-npc');
 return {set(v){Object.assign(current,v);if('open' in v)root.VoidConversationUI.isOpen=v.open;return tick();}};
}
const target={action:'made-npc',character:'traveller'},say=(...ids)=>({lines:ids.map(who=>({who}))});
test('automatic unrelated lookout conversation does not stop targeted social traveller',()=>{const f=fixture();assert.equal(f.set({open:true,walkTarget:target,speech:say('os-salvage-lookout')}),null);});
test('actual made speaker outranks stale nearby prompt',()=>{const f=fixture();assert.equal(f.set({open:true,walkTarget:target,speech:say('partner')}),'partner');});
test('named prompt target remains latched in its own group conversation',()=>{const f=fixture();assert.equal(f.set({open:true,walkTarget:target,speech:say('partner','traveller')}),'traveller');});
test('ordinary made NPC prompt remains latched',()=>{const f=fixture();assert.equal(f.set({open:true,walkTarget:target,speech:say('traveller')}),'traveller');});
test('choice-only prompt fallback remains available',()=>{const f=fixture();assert.equal(f.set({open:true,walkTarget:target}), 'traveller');});
test('actual made speaker without a nearby prompt remains latched',()=>{const f=fixture();assert.equal(f.set({open:true,speech:say('partner')}),'partner');});
test('same conversation retains identity through choice and changing prompt',()=>{const f=fixture();assert.equal(f.set({open:true,walkTarget:target,speech:say('traveller')}),'traveller');assert.equal(f.set({speech:null,walkTarget:{action:'made-npc',character:'partner'}}),'traveller');});
test('closing conversation resets the next origin',()=>{const f=fixture();assert.equal(f.set({open:true,walkTarget:target,speech:say('traveller')}),'traveller');assert.equal(f.set({open:false,speech:null}),null);assert.equal(f.set({open:true,walkTarget:null,speech:say('partner')}),'partner');});
test('anonymous conversation without prompt does not stop made NPCs',()=>{const f=fixture();assert.equal(f.set({open:true}),null);});
