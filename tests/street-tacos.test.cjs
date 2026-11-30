const test=require('node:test');
const assert=require('node:assert/strict');
const engine=require('../void-runner/chance-encounter.js');
const draft=require('../void-runner/chance-encounter-street-tacos.json');

test('Street Tacos is a private Low Quay encounter with independent random exchanges',()=>{
 assert.equal(draft.name,'Street Tacos');
 assert.equal(draft.playtest.scene,'planet-low-quay');
 assert.equal(draft.enabled,false);
 assert.deepEqual(engine.validate(draft),[]);
 assert.ok(engine.castProblems(draft,true).some(error=>error.includes('private playtests')));
 for(const [id,count] of [['opening',10],['invite',3],['decline',2]]){
  const node=draft.nodes.find(n=>n.id===id);
  assert.equal(node.exchanges.length,count);
  for(let i=0;i<count;i++){
   const chosen=engine.castExchange(draft,node,()=>(i+.5)/count);
   assert.deepEqual(chosen.map(row=>row.id),node.exchanges[i]);
   assert.deepEqual(new Set(chosen.map(row=>row.speaker)),new Set(['sugar','spice']));
  }
 }
 const invalid=structuredClone(draft);
 invalid.nodes[0].exchanges=[['missing']];
 assert.ok(engine.validate(invalid).some(error=>error.includes('valid dialogue actions')));
});
