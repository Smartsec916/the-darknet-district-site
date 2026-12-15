const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../void-runner/device-v1'),C=require('../void-runner/campaign'),jobs=require('../void-runner/quay-freight-jobs');
const leads=s=>D.opportunities(s,C,jobs);
test('new pod campaign receives no future contacts, missions or secret routes',()=>{
 const s=C.startDistrictCampaign(C.fresh()),before=structuredClone(s);
 assert.deepEqual(leads(s),[]);
 assert.deepEqual(leads(null),[]);
 assert.deepEqual(s,before);
});
test('V1 follows a surface load through save, receipt, cold chain and receiver access',()=>{
 let s={credits:0,location:'low-quay',story:{flags:{}},universe:{missions:{'m014-two-deliveries':{acquired:true}}}};
 assert.match(leads(s)[1].detail,/Finish Two Sides/);
 const act=(site,action)=>assert.ok(jobs.change(s,site,action,'lowHigh',{key:'Rig 2',park:'bay'},()=>true));
 act('low','accept');assert.match(leads(s)[0].status,/PICKUP/);
 act('low','load');s=JSON.parse(JSON.stringify(s));
 assert.match(leads(s)[0].detail,/Rig 2 to High Quay/);
 act('high','deliver');assert.match(leads(s)[0].detail,/from Greenhouse to High Quay/);
 s.universe.missions['m014-two-deliveries'].completed=true;
 assert.match(leads(s)[1].detail,/Venn .*Syn-7/);
 const f=s.story.flags;f.quayManifest='lowHigh';
 assert.equal(leads(s)[0].status,jobs.routes.lowHigh.pay+' CR · PICKUP');
 assert.equal(D.opportunities(s,C,null).length,0);
});
test('Rook payment and destination come from accepted terms and debt without modifying the ledger',()=>{
 const s=C.startDistrictCampaign(C.fresh());
 Object.assign(s.story.flags,{rookLedger:'server',rookJob:'routine',rookRunTo:'kepler',rookTerms:'1|731|44|Grain|Parcel'});
 s.contract='rook-run';
 const before=structuredClone(s);
 assert.match(leads(s)[0].status,/731 CR/);
 assert.match(leads(s)[0].detail,/Return to Meridian/);
 assert.deepEqual(s,before);
 s.contract=null;s.story.flags.rookOwed='4:731';
 assert.match(leads(s)[0].detail,/settle run #4/);
 assert.equal(s.story.flags.rookOwed,'4:731');
});
