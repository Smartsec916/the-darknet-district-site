const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../void-runner/chance-encounter.js'),A=require('../void-runner/apartments.js');

test('only the four social visits clear the entry table across apartment styles',()=>{
 for(const style of A.STYLE_IDS){
  const ordinary=A.layout('flat',style);
  assert.ok(ordinary.solids.some(s=>s.id==='apt-table'));
  for(const visit of ['street-tacos','street-meat','no-strings','cherry-byte']){
   const flat=A.layout('flat',style,{visit});
   assert.equal(flat.clearEntry,true);
   assert.deepEqual(flat.solids,ordinary.solids.filter(s=>s.id!=='apt-table'));
   assert.deepEqual(flat.interactions,ordinary.interactions);
   assert.deepEqual(A.layout('hall',style,{visit}),A.layout('hall',style));
  }
  assert.deepEqual(A.layout('flat',style,{visit:'residence-3'}),ordinary);
 }
});
test('position audit follows nested replies and preserves speaker, motion and recording IDs',()=>{
 const g=structuredClone(require('../void-runner/chance-encounter-street-tacos.json'));
 const row={id:'pose_sugar_1_01',speaker:'sugar',text:'Hello',recording:{who:'sugar',text:'Hello'},branches:[{actions:['branch_reply']}]};
 const reply={id:'branch_reply',speaker:'sugar',text:'Back again?',recording:{who:'spice',text:'Welcome'},branches:[{actions:['branch_missing']}]};
 g.dialogue.push(row,reply);
 const before=structuredClone(g);
 const report=E.positionAudit(g,'pose_sugar_1');
 assert.deepEqual(report.ids,[row.id,reply.id]);
 assert.equal(report.host,'sugar');
 assert.equal(report.issues.length,3);
 assert.equal(E.positionAudit(g,'pose_sugar_0').ids.length,0);
 assert.equal(E.positionAudit(g,'pose_spice_1').ids.length,0);
 assert.deepEqual(g,before);
});
