/* Jump To sessions run the published Chance Encounters on a temporary session history (the owner, 8 Dec 2026). The other test sessions (a story preset, a mission
   draft) keep them paused; Play As Admin keeps its own history when it jumps. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','void-runner','dev-test.js'),'utf8');
test('a Jump To session hands the encounter runner a temporary history; other test sessions do not',()=>{
 assert.match(src,/session\(\{adminTravel:!!adminEncounters,encounters:true,/,'the jump asks for encounters');
 assert.match(src,/jumpEncounters=opts\.encounters&&!adminEncounters\?new Map\(\):null;/,'a fresh history per session, never over Play As Admin\'s own');
 assert.match(src,/get adminEncounters\(\)\{return adminEncounters\|\|jumpEncounters;\}/,'the encounter runner reads it');
 assert.equal(src.split('encounters:true').length,2,'only the jump turns them on');
 assert.match(src,/adminEncounters=null;jumpEncounters=null;stepNote/,'a story-preset test clears it');
});
