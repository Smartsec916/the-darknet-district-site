// Read-only comparison of a GET /chance-encounters export with the shipped
// seed and voice library. Prints IDs and evidence only, never scripts or URLs.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../void-runner');
const engine=require(path.join(root,'chance-encounter.js'));
const takes=Object.values(require(path.join(root,'assets/audio/voice/extra/manifest.json')).lines);
const cherry=require(path.join(root,'cherry-dialogue.json')).flatMap(s=>s.lines);
function audit(g){
 const seed=require(path.join(root,'chance-encounter-'+g.id+'.json'));
 const cast=new Set(g.cast.map(c=>c.id));
 const sections=engine.dialogueSections(g),positions={};
 for(const key of Object.keys(sections).filter(k=>k.startsWith('pose_')))positions[key]=engine.positionAudit(g,key);
 const spectators=g.nodes.flatMap(n=>Object.values(n.gathering?.spectator?.playlists||{}).flatMap(p=>Object.values(p).flat()));
 const rows=[...g.dialogue,...spectators].map(r=>{
  const packed=takes.find(t=>t.speaker===r.speaker&&t.text===r.text);
  const linked=r.sourceLine&&cherry.find(l=>l.id===r.sourceLine&&l.text===r.text);
  const attached=r.recording&&r.recording.who===r.speaker&&r.recording.text===r.text&&r.recording.hash;
  const play=Object.keys(positions).filter(k=>positions[k].ids.includes(r.id));
  const old=seed.dialogue.find(x=>x.id===r.id);
  return {id:r.id,speaker:r.speaker,cast:cast.has(r.speaker),positions:play,
   source:spectators.includes(r)?'watch':old?old.speaker===r.speaker&&old.text===r.text?'seed':'edited':'added',
   take:attached?'attached':packed&&fs.existsSync(path.join(root,'assets/audio/voice',packed.file))?'library':linked?'cherry-link':'review'};
 });
 return {id:g.id,positions,rows};
}
if(require.main===module){
 const source=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')).encounters:null;
 const reports=['street-tacos','street-meat','no-strings','cherry-byte'].map(id=>{
  const graph=source?source.find(g=>g.id===id):require(path.join(root,'chance-encounter-'+id+'.json'));
  if(!graph)throw Error('No graph for '+id);
  return audit(graph);
 });
 console.log(JSON.stringify(reports,null,2));
}
module.exports={audit};
