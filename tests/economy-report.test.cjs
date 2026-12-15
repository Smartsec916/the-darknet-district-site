const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {simulate,report}=require('../tools/economy/report.cjs');
test('audited economy projection follows story unlocks, vendor overrides and one-shot receipts',()=>{
 const s=simulate();
 assert.equal(s.rows.length,14);
 assert.deepEqual(s.rows.map(r=>r[0]),Array.from({length:14},(_,i)=>i+1));
 assert.equal(s.prices.get('kiosk-far-2/sprint-tonic'),38);
 assert.equal(s.prices.get('shop-here/sprint-tonic'),40);
 assert.equal(s.rows[10][4]-s.rows[9][4],5000);
 assert.equal(s.money.Frugal,7050);
 assert.ok(s.money.Frugal>s.money.Average&&s.money.Average>s.money.Frequent);
 assert.equal(s.after-s.money.Completionist,2950);
 assert.equal(report(),fs.readFileSync(require.resolve('../docs/development/ECONOMY_MATRIX.md'),'utf8').replace(/\r\n/g,'\n'));
});
