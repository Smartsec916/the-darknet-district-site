/* Read-only projection of existing registries, not an alternative mission engine. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),source=path.join(root,'void-runner');
const read=f=>fs.readFileSync(path.join(root,f),'utf8'),hash=s=>crypto.createHash('sha256').update(s.replace(/\r\n/g,'\n')).digest('hex');
function build(){
 const missions=require('../void-runner/mission-log.js').definitions,content=require('../void-runner/content.js'),story=require('../void-runner/story-content.js'),companions=require('../void-runner/vr-companions.js').list();
 const voices=JSON.parse(read('tools/audio/npc-voice-registry.json')).npcs,manifest=JSON.parse(read('void-runner/assets/audio/voice/manifest.json'));
 const sources=fs.readdirSync(source).filter(f=>f.endsWith('.js')).sort().map(f=>'void-runner/'+f).concat(['tools/admin-inventory.cjs','tools/audio/npc-voice-registry.json','void-runner/assets/audio/voice/manifest.json','void-runner/save-manifest.json']);
 const fingerprints=Object.fromEntries(sources.map(f=>[f,hash(read(f))]));
 const characters=new Map(),lines=[],dialogues=[],warnings=[];
 const register=(id,extra={})=>{const old=characters.get(id)||{id,name:id,sources:[]};characters.set(id,{...old,...extra,sources:[...new Set([...old.sources,...(extra.sources||[])])]});};
 for(const [id,v]of Object.entries(voices))register(id,{name:v.displayName,voice:{voice:v.voice,status:v.status,profile:v.profile},sources:['tools/audio/npc-voice-registry.json']});
 for(const [id,c]of Object.entries(story.characters))register(id,{name:c.name,role:c.role,voiceProfile:c.voiceProfile,sources:['void-runner/story-content.js']});
 for(const [id,l]of Object.entries(manifest.lines||{})){register(l.speaker);lines.push({id,character:l.speaker,text:l.text,source:'void-runner/'+l.source,kind:'recorded-literal',provenance:'Voice manifest literal; may be conditional or retained for archived playback. Source references show current code.',voiceProfile:l.speaker});}
 for(const {id,who,text} of require('../void-runner/vr-future.js').lines.values()){
  const speaker=who==='n'?'future-cleo':'future-luma',source='void-runner/vr-future-lines.js';
  register(speaker,{name:who==='n'?'Cleo':'LUMA',role:'Futuristic Bedroom',sources:[source]});
  lines.push({id:'future-'+id,character:speaker,text,source,kind:'recorded-literal',voiceProfile:speaker});
 }
 const agnes='agnes-southwark',agnesSource='void-runner/vr-agnes-lines.js';
 register(agnes,{name:'Agnes of Southwark',role:'Medieval Bedroom companion',sources:[agnesSource]});
 for(const [topic,pool] of Object.entries(require('../'+agnesSource)))pool.forEach((line,i)=>
  lines.push({id:'agnes-'+topic+'-'+i,character:agnes,text:line.replace(/^\[[^\]]+\]\s*/,''),source:agnesSource,kind:'recorded-literal',voiceProfile:agnes}));
 const lecture=JSON.parse(read('tools/audio/classroom-takes.json'));
 for(const v of lecture.voices)register(v.speaker,{name:v.character,role:'VR university student',sources:['void-runner/vr-classroom.js']});
 for(const {id,speaker,text} of lecture.clips)lines.push({id:'classroom-'+id,character:speaker,text,source:'void-runner/vr-classroom.js',kind:'recorded-literal',voiceProfile:speaker});
 for(const [i,{speaker,text,w}] of JSON.parse(read('tools/audio/studio-takes.json')).concat(JSON.parse(read('tools/audio/studio-direction.json'))).entries()){
  register(speaker,{name:['Director','Actor 1','Actor 2'][w],role:'VR movie studio',sources:['void-runner/vr-studio-script.js']});
  lines.push({id:'studio-'+i,character:speaker,text,source:'void-runner/vr-studio-script.js',kind:'recorded-literal',voiceProfile:speaker});
 }
 for(const c of companions){register(c.id,{name:c.name,role:'VR companion',voice:{status:'unvoiced'},sources:['void-runner/vr-companions.js']});const walk=(value,key)=>{if(typeof value==='string')lines.push({id:c.id+':'+key,character:c.id,text:value,source:'void-runner/vr-companions.js',kind:'companion-literal',context:key});else if(value&&typeof value==='object')for(const[k,v]of Object.entries(value))walk(v,key+'.'+k);};walk(c.dialogue,'dialogue');}
 for(const [id,d]of Object.entries(story.dialogue)){const nodes=Object.entries(d.nodes).map(([key,n])=>({id:key,...n}));dialogues.push({id,start:d.start,heading:d.heading,nodes,source:'void-runner/story-content.js',coverage:'structured'});for(const n of nodes)if(n.text)lines.push({id:id+':'+n.id,character:n.character,text:n.text,source:'void-runner/story-content.js',kind:'structured',scene:id,node:n.id});}
 // Inline helpers cannot safely be reconstructed into a conversation graph; expose searchable source references instead.
 const references=[];for(const f of sources.filter(f=>f.endsWith('.js'))){read(f).split(/\r?\n/).forEach((text,i)=>{if(/\b(say|speech|districtLine|startDialogue|conversation|farewell|greeting|dialogue|text\s*:|who\s*:)/i.test(text)&&!/^\s*\/\//.test(text))references.push({source:f,line:i+1,text:text.trim().slice(0,4000),kind:'source-reference'});});}
 const allMissions=Object.entries(missions).map(([id,m])=>({...m,key:'registry:'+id,id,title:m.title,originSource:m.source||null,source:'void-runner/mission-log.js',engine:'mission registry',dependencies:m.prerequisites||[]})).concat(content.missions.map(m=>({key:'campaign:'+m.id,...m,title:m.name,source:'void-runner/content.js',engine:'campaign contracts',dependencies:m.requires?[m.requires]:[]})));
 const edges=[];for(const m of allMissions)for(const dep of m.dependencies){const target=allMissions.find(x=>x.id===dep&&x.engine===m.engine);if(target)edges.push({from:target.key,to:m.key,kind:'prerequisite'});else warnings.push('Missing prerequisite '+dep+' in '+m.key);}
 const visit=(key,stack=new Set(),done=new Set())=>{if(stack.has(key)){warnings.push('Dependency cycle at '+key);return;}if(done.has(key))return;stack.add(key);for(const e of edges.filter(e=>e.from===key))visit(e.to,stack,done);stack.delete(key);done.add(key);};const done=new Set();for(const m of allMissions)visit(m.key,new Set(),done);
 for(const d of dialogues)for(const n of d.nodes)for(const next of [n.next,...(n.choices||[]).map(c=>c.next)].filter(Boolean))if(!d.nodes.some(n=>n.id===next))warnings.push('Missing dialogue node '+d.id+':'+next);
 // What the Mission Editor's new trees may name (the server's live-content check reads this; the game reads mission-givers.js itself).
 const G=require('../void-runner/mission-givers.js'),roster=G.roster({registry:JSON.parse(read('tools/audio/npc-voice-registry.json')),people:require('../void-runner/district-people.js').npcs(),story:story.characters,temple:require('../void-runner/temple.js').MODEL});
 const npcPaths=require('../void-runner/npc-paths.js').inventory();
 // Follow / lead / shared-cab steps (npc-escort.js): who can do them, the cab stops each can reach, the distance limits (void_runner_live_content.py escort_problems).
 const npcEscort=require('../void-runner/npc-escort.js').inventory();
 // NPC looks (Developer Tools > NPCs > Appearance): what may change on each model the game ships, read from the files' headers (npc-looks.js). A licensed file that is not in the public files (.vrpak) is listed by name: whole-figure colour only.
 const npcLooks=(()=>{const L=require('../void-runner/npc-looks.js'),A=require('../void-runner/character-appearance.js'),dir=path.join(source,'assets/models'),bases={},metas={};for(const l of Object.values(A.CATALOG.looks))if(!l.street&&l.model)bases[l.model]=l.base;
  for(const a of Object.keys(require('../void-runner/crowd.js').clips).sort()){const f=path.join(dir,'crowd',a+'.glb');metas[a]=fs.existsSync(f)?L.metaFromGlb(fs.readFileSync(f)):null;}
  return L.inventory(metas,{bases,fitBodies:Object.keys(JSON.parse(fs.readFileSync(path.join(dir,'gear/gear-fit.json'),'utf8')).bodies),bindBodies:Object.keys(JSON.parse(fs.readFileSync(path.join(dir,'parts/bind-data.json'),'utf8')).bodies)});})();
 const coastal=require('../void-runner/quay-location-maps.js');
 const coastalMaps=Object.fromEntries(coastal.scenes.map(s=>[s.id,{name:s.name,spawn:s.enter.spawn,points:coastal.points(s.id)}]));
 coastalMaps['planet-low-quay']={name:'Low Quay',points:coastal.points('planet-low-quay')};
 const missionEditor={coastalMaps,givers:Object.fromEntries(roster.map(g=>[g.id,{name:g.name,canTalk:g.canTalk,players:g.players,draft:g.draft,group:g.group}])),places:[...G.placeIds()],subjects:G.photoSubjects(roster).map(g=>g.id),factions:G.FACTIONS,items:Object.keys(G.buyable(require('../void-runner/progression.js').modules)),locations:Object.keys(require('../void-runner/universe.js').locations),ships:Object.entries(require('../void-runner/ships.js').ships).filter(([,s])=>!s.premium).map(([id])=>id),stepKinds:require('../void-runner/mission-content.js').STEP_KINDS,models:Object.keys(require('../void-runner/crowd.js').clips).sort(),unlockKinds:require('../void-runner/mission-content.js').UNLOCKS,
  // animations on lines and animation steps (npc-gestures.js): each character's own and library clips; clips added in the NPCs tab are checked against npcPaths.movable[id].anims
  gestures:require('../void-runner/npc-gestures.js').inventory(roster.map(g=>g.id))};
 // Mission givers made in the editor (npc-made.js): every model with what a made character on it may do, the items, ships and devices, and the ids the game already uses
 const madeCharacters={...require('../void-runner/npc-made.js').inventory(),reserved:roster.map(g=>g.id).sort()};
 const shippedMissionEntrances=[...require('../void-runner/apartments.js').addressRegistry(require('../void-runner/main-story.js').trees(),{}).keys()].sort();
 const interiorDoors=Object.fromEntries(require('../void-runner/apartments.js').interiorDoors(require('../void-runner/main-story.js').trees()));
 return {schemaVersion:1,readOnly:true,interiorDoors,shippedMissionEntrances,missionEditor,npcPaths,npcEscort,npcLooks,madeCharacters,apartments:require('../void-runner/apartments.js').inventory(),modules:require('../void-runner/modules.js').inventory(),feeds:require('../void-runner/cult-room.js').inventory(),zones:require('../void-runner/zones.js').inventory(),revision:hash(JSON.stringify(fingerprints)).slice(0,16),missions:allMissions,edges,characters:[...characters.values()],dialogues,lines,references,warnings,sources:fingerprints,coverage:{structuredScenes:dialogues.length,inline:'Searchable source references only; dynamic dialogue, conditions, cooldowns and runtime-created branches require explicit adapters in later phases. No inferred execution graph.',reachability:'Only declared prerequisite edges are graphed; runtime availability is not exhaustively evaluated.'},saveCompatibility:{manifest:JSON.parse(read('void-runner/save-manifest.json')),policy:'No live campaign, IDs, save schema, voices or reward rules are changed.'}};
}
const target=path.join(root,'void_runner_admin_inventory.json');
if(require.main===module){const value=JSON.stringify(build(),null,2)+'\n';if(process.argv.includes('--check')){if(!fs.existsSync(target)||fs.readFileSync(target,'utf8')!==value){console.error('Admin inventory stale: run node tools/admin-inventory.cjs');process.exitCode=1;}}else{fs.writeFileSync(target,value);console.log('Wrote read-only inventory.');}}
module.exports={build,target,hash};
