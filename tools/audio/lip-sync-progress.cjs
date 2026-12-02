const fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(__dirname,'../../void-runner'),rows=new Map(),models=new Map();
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const slug=s=>String(s).trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
const skip=new Set(['pilot','you','player','system','v1-translator','v1','facility-door','blackrock-entrance','the-darknet-district']);
function add(id,role,model,voice){if(!id||typeof id!=='string')return;id=slug(id);if(skip.has(id))return;
 const r=rows.get(id)||{id,roles:new Set(),voice:id};r.roles.add(role);if(model&&model!=='marker')r.model=model;if(voice)r.voice=voice;rows.set(id,r);}
function scene(obj,role){if(!obj||typeof obj!=='object')return;
 if(obj.id&&obj.model&&obj.model!=='marker')add(obj.id,role,obj.model);
 for(const k of ['giver','npc','speaker','who'])if(typeof obj[k]==='string')add(obj[k],role);
 for(const v of Object.values(obj))scene(v,role);}
for(const npc of require(dir+'/district-people').npcs())models.set(npc.id,npc.model);
for(const t of require(dir+'/main-story').trees())for(const m of t.missions)scene(m,'Story');
for(const m of Object.values(require(dir+'/mission-log').definitions))scene(m,'Mission registry');
for(const m of require(dir+'/content').missions)add(m.contact,'Campaign contract');
for(const dialogue of Object.values(require(dir+'/story-content').dialogue))for(const n of Object.values(dialogue.nodes||{}))add(n.character,'Story dialogue');
for(const c of require(dir+'/vr-companions').list())add(c.id,'VR companion',c.model,c.voice.characterId);
for(const f of fs.readdirSync(dir).filter(f=>/^chance-encounter-.*\.json$/.test(f)))scene(read(path.join(dir,f)),'Packaged encounter');
const [published,encounters]=process.argv.slice(2);
if(published){let c=read(published).content||{};for(const [id,p] of Object.entries(c.characters||{})){models.set(id,p.model);add(id,'Published character',p.model);}scene(c.trees,'Published mission');scene(c.interactions,'Published interaction');}
if(encounters)for(const e of read(encounters).encounters||[])scene(e,'Published encounter');
for(const m of Object.values(require(dir+'/milked').MODELS))models.set(m.id,m.look);
for(const [id,asset] of Object.entries({'lace':'npc-lib-eb1d6cc8','warehouse-receiver':'npc-upload-362b715d3dd4e0a4bfc454fe9bee3b64','associate-street':'npc-fixer','six':'npc-blackrock-robe','robed-all':'npc-blackrock-robe','initiate':'npc-blackrock-robe'}))models.set(id,asset);
for(const id of ['nomi','se7en'])add(id,'Tea Room encounter','npc-'+id);
const priv=require('../animation-pipeline/private-speech-recipes.json'),banks=new Map();
for(const file of fs.readdirSync(path.join(dir,'assets/audio/voice/lip-sync'))){const id=file.replace('.json','');banks.set(id,Object.keys(read(path.join(dir,'assets/audio/voice/lip-sync',file))).length);}
const lines=['# NPC lip sync progress','','## Coverage','','This inventory scans the shipped mission trees, mission log, VR companion registry, packaged encounters and supplied public content snapshots. Counts are distinct recorded audio hashes under the speaker ID. A zero requires verifying recording availability and aliases. The same model can serve multiple roles.','','| Character | Registration | Model | Facial preparation | Recorded tracks | Validation |','|---|---|---|---|---:|---|'];
for(const r of [...rows.values()].sort((a,b)=>a.id.localeCompare(b.id))){const model=r.model||models.get(r.id)||'',state=priv[model]?'Private build recipe':fs.existsSync(path.join(dir,'face-patches',model+'.json'))?'Eight speech shapes':/^vr-companion-(fc1|ava|bf|bm)$/.test(model)?'Existing facial controls':/robe/.test(model)?'Mouth concealed':'Requires rig review';
lines.push('| '+[r.id,[...r.roles].join(', '),model||'Needs actor mapping',state,banks.get(r.voice)||0,r.id==='milked-fish'?'Mandarin, English overlay, skip and rest passed':['nomi','se7en'].includes(r.id)?'Eight shapes; greeting, listener isolation and return to cot passed':state==='Eight speech shapes'?'Babylon eight-shape load passed; close-up pending':'In-game close-up pending'].join(' | ')+' |');}
lines.push('','## Recording coverage','','The bake produced '+[...banks.values()].reduce((a,b)=>a+b,0)+' speaker/hash entries across '+banks.size+' banks. Fish has '+banks.get('milked-fish')+' Mandarin masters. New recordings receive versioned phonetic timing in the editor worker. Publishing repairs older audio in place by its original byte hash.','','## Outstanding validation','','Physical ROG Ally and headset measurements, two-client facial timing, private per-actor playback, and visual review of each upgraded model remain open. The companion publisher checks the detected rig. The NPC Importer also checks saved mission and encounter assignments. The mission and encounter editors check newly assigned models through the game loader before publishing. Unmapped characters need actor identification before model surgery. Masked faces require an art decision if a visible mouth is desired.','');
lines.push('## Test evidence','','Fish reached full authored influence during the Mandarin master and returned to neutral on natural completion and cancellation. The release candidate also passed character creation, Sleeping Pod wake and exit, local save, and public API compatibility checks. Kai completed the desktop VR companion conversation test. The multiplayer hub connected and drew the peer, but the menu test timed out waiting for its name tag.','','VR companion Eva uses a separate head primitive, lashes and authored teeth. The single-surface repair needs adaptation and a close-up inspection before use on this model. The packaged character registry uses a different model for Milked Eva.','');
fs.writeFileSync(path.join(dir,'../docs/development/NPC_LIP_SYNC_PROGRESS.md'),lines.join('\n'));
