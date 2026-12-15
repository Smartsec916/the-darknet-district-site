// From the speaker survey of rendered scenes. Reuse the saved geometry to update the mix after tuning.
const fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'../..'),dest=path.join(base,'docs/development/AD_SOUND_MAP.html');
const D=require('../../void-runner/ad-screens-data'),L=require('../../void-runner/low-quay'),Q=require('../../void-runner/ncz-quarters'),clubs=require('../../void-runner/low-quay-club');
global.VoidAdData=D;
require('../../void-runner/ad-screens');
const A=global.VoidAdScreens;
const json=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):fs.readFileSync(dest,'utf8').split('<script id="survey" type="application/json">')[1].split('</script>')[0];
const survey=JSON.parse(json);
const previous=process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3],'utf8')):null;
for(const [q,data] of Object.entries(survey)){
 data.venues=q==='lowquay'?clubs.VENUES.map(v=>v.CLUB):[];
 data.gates=Q.LANES.filter(l=>Q.QUARTERS[q]?.gates?.includes(l.gate)).map(l=>l.zone);
 data.spots.forEach((s,i)=>{
  if(previous){
   const before=previous[q].spots[i];
   if(!before||before.kind!==s.kind||previous[q].spots.length!==data.spots.length)throw Error('Check changed placement order in '+q);
   if(before.x!==s.x||before.z!==s.z)s.original={x:before.x,z:before.z};
  }
  s.ground=q==='lowquay'?L.groundHeight(s.z,s.x):0;
  s.id=D.PLACES.find(p=>p.quarter===q&&Math.hypot(p.at[0]-s.x,p.at[2]-s.z)<.01)?.id||q+'-'+s.kind+'-'+(i+1);
 });
}
const js='const VOICE_RANGE='+JSON.stringify(A.VOICE_RANGE)+',clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));\n'+A.screenField+'\n'+A.speakerMix;
const html=fs.readFileSync(path.join(__dirname,'sound-map.template.html'),'utf8')
 .replace('/*GAME_RULES*/',()=>js).replace('/*SURVEY*/',()=>JSON.stringify(survey).replace(/</g,'\\u003c'));
fs.writeFileSync(dest,html);
