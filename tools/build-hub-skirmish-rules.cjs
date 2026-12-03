#!/usr/bin/env node
/* Writes tools/district-hub/skirmish-rules.json: the hub's own copy of the multiplayer skirmish arena and the shared on-foot combat defaults.
   The hub is deployed from this folder alone (Render root directory tools/district-hub), so it cannot read void-runner/ at run time.
   Run after changing void-runner/skirmish-village.js, vesper-sites-data.js or the defaults in zones.js:
     node tools/build-hub-skirmish-rules.cjs
   (This script lives outside the hub's folder because it reads the game's files; the hub itself never does.)
   tests/district-hub-skirmish.test.cjs fails when the file no longer matches the game's data. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
function build(){
  const A=require('../void-runner/skirmish-village.js'),Z=require('../void-runner/zones.js');
  const r=v=>Math.round(v*1000)/1000,g=Z.gun(null);
  return {
    arena:{id:A.layout.id,name:A.layout.name,bounds:A.layout.bounds.map(r),west:[r(A.layout.spawn[0]),r(A.layout.spawn[2])],east:A.posts[0].enemies[0].map(r),
      // each solid: centre x, centre z, width, depth, bottom, top
      solids:A.layout.solids.map(s=>[s.position[0],s.position[2],s.size[0],s.size[2],s.position[1]-s.size[1]/2,s.position[1]+s.size[1]/2].map(r))},
    gun:{damage:r(g.damage),aimDamage:r(g.aimDamage),cooldown:r(g.cooldown),magazine:g.magazine,reload:r(g.reload),health:r(g.health)},
    bots:Object.fromEntries(Object.keys(Z.SKIRMISH_DIFFICULTY).map(d=>{const b=Z.skirmish(null,d);return [d,{damage:r(b.damage),accuracy:r(b.accuracy),reaction:r(b.reaction),speed:r(b.speed),health:r(b.health),detectRange:r(b.detectRange)}];}))
  };
}
const target=path.join(__dirname,'district-hub','skirmish-rules.json'),text=()=>JSON.stringify(build(),null,1)+'\n';
if(require.main===module){fs.writeFileSync(target,text());console.log('Wrote',path.relative(process.cwd(),target));}
module.exports={build,text,target};
