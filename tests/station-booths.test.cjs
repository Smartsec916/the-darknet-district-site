/* The bar's lounge booths (the owner's picture, 9 Dec 2026): three under the observation window, two under the aft window,
   each a U of benches round a table with a lamp. These check what should work, not one exact arrangement: the sizes and
   positions in meridian-interior.js are ordinary defaults. */
const {test}=require('node:test'),assert=require('node:assert/strict');
const Layouts=require('../void-runner/station-layouts.js'),Kit=require('../void-runner/station-kit.js'),Activities=require('../void-runner/station-activities.js');
const inside=(b,x,z,pad=0)=>{const along=b.width/2+pad,out=b.depth/2+pad;return b.opens==='-x'?Math.abs(z-b.z)<along&&Math.abs(x-b.x)<out:Math.abs(x-b.x)<along&&Math.abs(z-b.z)<out;};

test('every walk-in station has the five booths, each with benches on three sides, a table and somewhere to sit',()=>{
 for(const id of Layouts.meridianClass){const d=Layouts.layout(id),F=d.furniture,H=d.rooms.hall;
  assert.equal(F.booths.length,5,id);
  assert.equal(F.booths.filter(b=>b.opens==='-x').length,3,id+': three face in from the observation window');
  assert.equal(F.booths.filter(b=>b.opens==='-z').length,2,id+': two face in from the aft window');
  for(const b of F.booths){
   const benches=F.sofas.filter(s=>s.booth===b.id),tables=F.tables.filter(t=>t.booth===b.id),seats=d.activityPoints.filter(p=>p.id.startsWith(b.id+'-'));
   assert(new Set(benches.map(s=>s.normal)).size===3,b.id+': a back bench and one down each side');
   assert.equal(tables.length,1,b.id);assert(seats.length>=2&&seats.every(p=>p.seat),b.id+': seats');
   for(const s of benches)assert(s.x>H.x0&&s.x<H.x1&&s.z>H.z0&&s.z<H.z1&&inside(b,s.x,s.z,.1),b.id+': its benches are its own, inside the hall');
   assert(inside(b,tables[0].x,tables[0].z),b.id+': the table stands among the benches');
   for(const p of seats)assert(inside(b,p.position[0],p.position[2]),b.id+': people sit in it');
  }
  // booths do not run into each other
  for(const a of F.booths)for(const b of F.booths)if(a!==b)for(const s of F.sofas.filter(s=>s.booth===a.id))assert(!inside(b,s.x,s.z,-.2),a.id+' overlaps '+b.id);
 }
});

test('station visitors can walk to every seat and every other spot, and the way in from the corridor stays clear',()=>{
 const d=Layouts.layout('meridian');d.solids.filter(s=>s.kind==='door').forEach(s=>s.open=true);
 for(const p of d.activityPoints)assert(Activities.route({x:0,z:36},{x:p.position[0],z:p.position[2]},d).length,'no way to '+p.id);
 for(const p of d.staffPoints)assert(!d.furniture.booths.some(b=>inside(b,p.position[0],p.position[2],.3)),p.id);
 // nobody is asked to stand where a booth now is, and nobody is asked to talk through one
 for(const p of d.activityPoints.filter(p=>!p.seat))assert(!d.furniture.booths.some(b=>inside(b,p.position[0],p.position[2],.3)),p.id+' is inside a booth');
 for(const i of d.interactions)assert(!d.furniture.booths.some(b=>inside(b,i.position[0],i.position[2],.5)),i.id+' is inside a booth');
 for(const z of [41,44,48,52,56])for(const x of [-2,0,2])assert.equal(Activities.blocked({x,z},d),false,'the middle of the hall at '+x+','+z);
});

test('the kit builds the booths from the plan: benches turned the way the plan says, tables without loose chairs, nothing parked inside one',()=>{
 const d=Layouts.layout('meridian'),plan=Kit.interiorPlan(d),F=d.furniture,hall=plan.filter(p=>p.zone==='hall');
 const benches=hall.filter(p=>p.key==='booth');assert.equal(benches.length,F.sofas.length);
 for(const s of F.sofas){const piece=benches.find(p=>p.p[0]===s.x&&p.p[2]===s.z);assert(piece,'bench at '+s.x+','+s.z);assert.equal(piece.yaw,Kit.yawFor[s.normal]);assert(Math.abs(piece.s[0]*3.2-s.length)<1e-9);}
 assert.equal(hall.filter(p=>p.key==='table').length,5);assert.equal(hall.filter(p=>p.key==='chair').length,0);
 for(const t of F.tables)assert.equal(Kit.interiorLamps(d).filter(l=>l.zone==='hall'&&l.p[0]===t.x&&l.p[2]===t.z).length,1,'a lamp on the table at '+t.x+','+t.z);
 for(const p of hall.filter(p=>/^(prop_|crate|drum)/.test(p.key)))assert(!F.booths.some(b=>inside(b,p.p[0],p.p[2],.3)),p.key+' at '+p.p[0]+','+p.p[2]+' is inside a booth');
});
