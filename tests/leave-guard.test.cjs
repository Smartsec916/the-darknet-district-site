'use strict';
/* Ctrl+W (crouch + forward) must not silently close the game (the owner, 10 Dec 2026). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const G=require('../void-runner/leave-guard.js');
test('the browser is asked to confirm only on foot with Ctrl held',()=>{
 assert.equal(G.shouldWarn({mode:'walking',ctrl:true}),true,'crouching with Ctrl, then W');
 assert.equal(G.shouldWarn({mode:'skirmish-fps',ctrl:true}),true);
 assert.equal(G.shouldWarn({mode:'walking',ctrl:false}),false,'Ctrl not held: leaving is never questioned');
 assert.equal(G.shouldWarn({mode:'menu',ctrl:true}),false,'not in the menus');
 assert.equal(G.shouldWarn({mode:'play',ctrl:true}),false,'Ctrl is not a flight key');
});
test('the game loads it and fullscreen takes Ctrl+W away from the browser',()=>{
 const js=fs.readFileSync('void-runner/leave-guard.js','utf8'),html=fs.readFileSync('void-runner.html','utf8');
 const at=html.indexOf('src="void-runner/leave-guard.js"');assert.ok(at>0);assert.ok(at<html.indexOf('type="text/tdd-game" src="void-runner/units.js"'),'first of the game scripts: its key listeners run before any that stop the event');assert.ok(G.LOCK_KEYS.includes('KeyW'));
 assert.match(js,/addEventListener\('beforeunload'/);assert.match(js,/k\.lock\(LOCK_KEYS\)/);
 assert.match(fs.readFileSync('void-runner/keymap.js','utf8'),/codes:\['KeyC','ControlLeft','ControlRight'\],label:'Crouch'/,'Ctrl is still a crouch key: the guard is what protects it');
});
