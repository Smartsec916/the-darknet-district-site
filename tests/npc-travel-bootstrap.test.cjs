'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const modules=['ncz-npc-ownership.js','ncz-npc-destination.js'];
test('game bootstrap loads each NPC travel foundation once before gate transit',()=>{
 const html=read('void-runner.html');
 assert.equal(read('static/void-runner.html'),html,'both checked-in game entrypoints must match');
 const scripts=[...html.matchAll(/<script type="text\/tdd-game" src="([^"]+)"><\/script>/g)].map(m=>m[1]);
 const transit=scripts.indexOf('void-runner/ncz-gate-transit.js');
 assert.ok(transit>=2);
 assert.deepEqual(scripts.slice(transit-2,transit),modules.map(n=>'void-runner/'+n));
 for(const n of modules)assert.equal(scripts.filter(s=>s==='void-runner/'+n).length,1);
});
test('browser-loaded travel foundations only expose factories; loading does not mount or move actors',()=>{
 const context=vm.createContext({});
 for(const n of modules)vm.runInContext(read('void-runner/'+n),context,{filename:n});
 assert.deepEqual(Object.keys(context).sort(),['VoidNpcDestination','VoidNpcOwnership']);
 assert.equal(typeof context.VoidNpcDestination.createDestinationMount,'function');
 assert.equal(typeof context.VoidNpcOwnership.createOwnershipLedger,'function');
 const ledger=context.VoidNpcOwnership.createOwnershipLedger();
 assert.equal(ledger.read('test','test'),null);
});
