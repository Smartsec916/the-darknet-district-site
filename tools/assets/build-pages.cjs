/* Builds the GitHub Pages site for .github/workflows/pages.yml.
   The site is what the old branch deployment published: every tracked file except paths with a part starting with
   "." or "_" (Jekyll leaves those out) and exports/ (Git LFS archives, which Pages only ever served as pointer files).
   The licensed models come from the private asset repository (never the public one), laid out as in the site
   (void-runner/...), and every packed model and look texture (.vrpak, .vrtex) is encrypted with AES-256-GCM: a "VRPE"
   header, a 12-byte IV, then the ciphertext and tag (asset-pipeline.js open() reads it). The key goes into
   void-runner/asset-pipeline.js. The browser needs the key to draw the model, so this meets CGTrader's "encrypting
   the Product data" measure without stopping a determined player.
   Usage: VOID_ASSET_KEY=<base64, 32 bytes> node tools/assets/build-pages.cjs <licensed-dir> <out-dir>
          node tools/assets/build-pages.cjs --new-key */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{execFileSync}=require('child_process');
const PACKED=0x4b505256,SEALED=0x45505256,PAGES_LIMIT=1024**3;

// Published by Pages (as Jekyll did): no part of the path starts with "." or "_", and not exports/. Also not docs/ or tests/ (17 Nov 2026):
// development notes, screenshots and test scripts are not part of the site (no page loads them) and pushed the site over GitHub Pages' 1 GB limit.
// Also not tools/ (build and pipeline sources, except SITE_TOOLS) or static/ (the Flask mirror the Render backend serves from its own checkout: server.py static_folder) (18 Nov 2026, the
// owner: "Yes take them off the live site"; no page links into any of them). They stay in the repository.
// The one file under tools/ a page reads: the voice registry the mission editor (Developer Tools) loads.
const SITE_TOOLS=new Set(['tools/audio/npc-voice-registry.json','tools/audio/revoice-engines.json']);   // the editor reads both (voices; ElevenLabs re-voice choices: ids and names only)
// Not shipped either (18 Nov 2026, site slimming; the owner approved): files no page, script, stylesheet or the service worker loads. They stay in the
// repository. The attached_assets PNG originals of the .webp images the pages use, the root copies of Blackout's backgrounds (Blackout loads its own
// blackout-protocol/assets/ copies), two Blackout textures nothing loads, the unused Vesper ridges art and iris-service/ (the Render chat service's source).
const UNSHIPPED=new Set(['attached_assets/epsiloncircle_420_Dark_cyberpunk_cityscape_at_night_glowing_neo_0ca6182c-0ff0-4948-bdfd-a6f406667165.png','attached_assets/epsiloncircle_420_Top_of_the_image_fades_to_pure_black_for_vert_d4be96d3-0564-4824-bf89-48e1c0575ada.png',
'attached_assets/epsiloncircle_420_dark_cyberpunk_sleeping_pod_interior_viewed_f_82a73688-d6a7-4668-b80e-32dbd348dabc.png','attached_assets/top.png','attached_assets/Iris 01.png','attached_assets/Iris 01(1).png','attached_assets/cyber-hoodie.jpg',
'01_bg_near.png','01_bg_far.png','blackout-protocol/assets/Neuroforge.png','blackout-protocol/assets/platform_rail.png','void-runner/art/vesper-ridges.webp']);
// Not shipped (9 Dec 2026, site audit; the owner: "fix the unused code"): game files no player's browser ever asks for. They stay in the repository.
// The painted skies, station exteriors, canvas cockpit and departure hangars belonged to the 2D canvas renderer the 3D renderer replaced
// (that code is removed); bar.png and vesper.png were overridden in game.css by the -people versions. The rest are prompt records, a map sketch, model
// manifests and the voice render log that only tests and build tools read, the item seed and freight registry the Render backend reads from its own
// checkout, and three Meridian interior models in no loader list.
for(const f of [...'sky-foundry sky-kepler sky-meridian sky-rusthaven station station-kepler station-rusthaven bar vesper cockpit-kestrel hangar-foundry hangar-kepler hangar-meridian hangar-rusthaven'.split(' ').map(n=>'void-runner/art/'+n+'.png'),
 'void-runner/art/HANGAR-PROMPTS.json','void-runner/low-quay-food-court-map.svg','void-runner/assets/models/district-interior/interior-manifest.json','void-runner/assets/models/gear/gear-manifest.json',
 'void-runner/assets/models/station-kit/station-kit-manifest.json','void-runner/assets/models/station-kit/station-props-manifest.json','void-runner/consumable-seed.json','void-runner/rook-freight-registry.json',
 'void-runner/assets/audio/voice/renders.json','void-runner/assets/models/meridian-interior/vent.glb','void-runner/assets/models/meridian-interior/light-floor.glb','void-runner/assets/models/meridian-interior/light-wide.glb'])UNSHIPPED.add(f);
// Also not shipped (9 Dec 2026): website pictures nothing names now that the dead "featured products" rotation is out of script.js (the shirt and sticker
// designs, four product photos, a blank logo) and the unreferenced root icon. They stay in the repository.
for(const f of ['Zero Trace Phone.jpg','admin-tactical-tshirt.jpg','all_proto_1024x1024@2x.jpg','corpo-scum-qr-sticker.jpg','darknet-district-main-tshirt.jpg','fpr_zero_wifi_3_1024x1024@2x.jpg',
 'fuck-the-system-qr-sticker.jpg','main_1024x1024@2x.jpg','star-citizen-logo.png','zen-zephyr-meditation-tshirt.jpg'])UNSHIPPED.add('attached_assets/'+f);
UNSHIPPED.add('generated-icon.png');
// Also not shipped (9 Dec 2026, site efficiency; the owner: "make my site more efficient"): the full-size product photos of the Survival and Neurohackers
// store pages (7.9 MB). Those pages now load the small WebP copies in attached_assets/thumbs/ (tools/site-thumbnails.py makes them) and nothing names the
// originals any more. They stay in the repository. A photo added to those pages later belongs in this list once its thumbnail is made.
const THUMB_ORIGINALS=[
 'Arcturus Heavy Duty Survival Blanket.jpg','Arcturus Military Wool Blanket.jpg','BLACK DIAMOND Storm 500-R Rechargeable LED Headlamp.jpg',
 'Dark Energy Poseidon Pro Indestructible Portable Charger with Spectre 8W Solar Panel.jpg','ENO OneLink Hammock System.jpg','Exotac fireSLEEVE Waterproof Floating Lighter Case_.jpg','Fenix E18R V2.0 EDC Flashlight.jpg',
 'Fenix E35R EDC Flashlight.jpg','Fresnel Lens.jpg','GRAYL UltraPress 16.9 oz Water Purifier.jpg','HOLOSUN Digital Reflex Thermal Sight.jpg','HOLOSUN HE407C-GR X2.jpg','HOLOSUN HS403C.jpg',
 'Helikon-Tex Swagman Roll Multi-Purpose Military Poncho.jpg','Helikon-Tex US Model Surplus Line Poncho.jpg','Holosun Ronin-AEMS-MAX-RD.jpg','Host Defense Mushrooms Lion\'s Mane.jpg','Host Defense MycoBenefits Focus.jpg',
 'Host Defense MycoBotanicals Brain.jpg','Jetboil Flash Camping and Backpacking Stove System.jpg','Kaito Voyager KA500 Radio.jpg','LEATHERMAN - Charge Plus.jpg','LEATHERMAN - Signal.jpg',
 'LcFun Electric Lighter - USB C Rechargeable.jpg','MIRA Safety - NBC-77 SOF - Single 40mm Gas Mask Filter.jpg','MIRA Safety CM-I01 Full-Face Industrial-Grade Gas Mask.jpg','MIRA Safety MOPP-1 CBRN Protective Suit.jpg',
 'Magpul MBUS Flip-Up Backup Sights, Black, Rear Sight.jpg','Meals Ready to Eat Surplus (Pack of 4).jpg','Mission Darkness Dry Shield Faraday Phone Sleeve.jpg','Morakniv Companion Fixed Blade.jpg',
 'Morakniv Garberg Full Tang Fixed Blade Knife.jpg','Motorola Solutions Two-Way Radios.jpg','Mountain House 3-Day Emergency Food Supply.jpg','NEUROHACKER COLLECTIVE Qualia Mind.jpg','QUALIA MIND - Caffeine Free.jpg',
 'Relay Solar-Powered Meshtastic LoRa Relay System Long-Range.jpg','Road Trip Mushroom Gummies - Blue Raspberry.jpg','Road Trip Mushroom Gummies - Pineapple.jpg','S5 Ranger from Spec5 Meshtastic LoRa Radio.jpg',
 'SUUNTO MC-2 Compass.jpg','Sawyer Products Mini Water Filtration System.jpg','Source Tactical WXP 3L Low Profile Hydration System.jpg','Spectre-Android Off-Grid Meshtastic Phone with LoRa.jpg',
 'Streamlight 69467 TLR-8 HL-X sub USB 1000-Lumen Weapon Rail-Mounted Rechargeable Tactical Flashlight.jpg','Survival Fishing Kit - Compact.jpg','Survival Fishing Kit - Standard.jpg','Survival Multi Tool Card.jpg',
 'The Pathfinder School Stainless Steel 32oz Water Bottle.jpg','Titan Survival\'s Patented 1000 LB Survival Paracord.jpg','US MILITARY ISSUE - ECWS WOODLAND MODULAR SLEEPING BAG SYSTEM 4.jpg',
 'Ultralight Titanium Tent Stakes 6 Pack.jpg','VANQUEST TRIDENT-21 (Gen-3) Backpack.jpg','\u00fcberleben Hex\u00e5 Ferro Rod Fire Starter.jpg'];
for(const f of THUMB_ORIGINALS)UNSHIPPED.add('attached_assets/'+f);
// Blackout Protocol's textures that ship as lossless WebP instead (18 Nov 2026, the owner approved; pixel-identical, the game loads the .webp): their PNG
// originals stay in the repository (and in static/) but are not published.
const BLACKOUT_WEBP=new Set('01_bg_far 01_bg_near 02_bg_far 02_bg_near 03_bg_far 03_bg_near 4K Blackrock Bug Downthere Drink_Oil_01 Drink_Oil_02 HoloCompanion Meat Oxygen Pill Pinknoise Plug Rent Skinshift Touchless Zen ad_corelink ad_ioncell ad_voidwatt btc_glow drone_attack_32 drone_dead_32 drone_hover_32 drone_hurt_32 drone_idle_32 drone_move_32 female_idle female_run female_walk gang_rats_dead_48 gang_rats_hurt_48 gang_rats_idle_48 gang_rats_run_48 gang_rats_walk_48 gang_saints_dead_48 gang_saints_hurt_48 gang_saints_idle_48 gang_saints_run_48 gang_saints_walk_48 hacker_terminal_frame1 hacker_terminal_frame2 hacking_terminal_frame1 hacking_terminal_frame2 impact_8 ledge_tile platform_industrial player_dead_48 player_fall_48 player_hurt_48 player_idle_48 player_jump_48 player_run_48 player_walk_48 robot_armed_attack_48 robot_armed_hurt_48 robot_armed_idle_48 robot_armed_run_48 robot_armed_walk_48 robot_attack_48 robot_dead_48 robot_hurt_48 robot_idle_48 robot_run_48 robot_walk_48 security_bg_far security_fence_near shop_addmen shop_door_neon sidearm_16'.split(' ').map(n=>'blackout-protocol/assets/'+n+'.png'));
// Not shipped (3 Dec 2026, live-site audit): the Render services' source and the repository's working notes. No page loads them; they stay in the repository.
// Python sources, shell scripts, Firestore rules, scripts/, the npm manifests, requirements files and the root packaging notes; and Markdown, except the
// licence, credit and README files that travel with the assets and third-party decoders they describe.
const SOURCE_ONLY=f=>/\.(py|sh|rules)$/i.test(f)||/^scripts\//.test(f)||/^(package(-lock)?\.json|requirements[^/]*\.txt|[^/]*PACKAGE[^/]*\.txt)$/.test(f)||(/\.md$/i.test(f)&&!/\/(assets|decoders)\//.test(f));
// Not shipped (9 Dec 2026, the owner: "fix the unused code"): two arcade leftovers no page loads. Blackout Protocol's 3D model decoders (2.4 MB; it is a
// 2D game and nothing in it, or anywhere else on the site, asks for them) and MetaShift's TypeScript source and npm manifests (the game runs from the
// built metashift/app/). They stay in the repository.
const ARCADE_UNUSED=f=>f.startsWith('blackout-protocol/decoders/')||/^metashift\/(src\/|package(-lock)?\.json$)/.test(f);
const publishable=f=>!f.split('/').some(p=>p.startsWith('.')||p.startsWith('_'))&&!/^(exports|docs|tests|static|iris-service)\//.test(f)&&(!f.startsWith('tools/')||SITE_TOOLS.has(f))&&!UNSHIPPED.has(f)&&!BLACKOUT_WEBP.has(f)&&!SOURCE_ONLY(f)&&!ARCADE_UNUSED(f);

// The .vrpak scramble (tools/assets/pack-model.cjs), undone.
function unscramble(buf){
 if(buf.length<8||buf.readUInt32LE(0)!==PACKED)throw Error('Not a VRPK file');
 const out=Buffer.alloc(buf.length-8);let x=(0x9e3779b9^buf.readUInt32LE(4))>>>0||1;
 for(let i=0;i<out.length;i++){if((i&3)===0){x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;}out[i]=buf[i+8]^(x>>>((i&3)*8))&255;}
 return out;}

function seal(plain,key,iv=crypto.randomBytes(12)){
 const c=crypto.createCipheriv('aes-256-gcm',key,iv);
 const body=Buffer.concat([c.update(plain),c.final(),c.getAuthTag()]),head=Buffer.alloc(16);
 head.writeUInt32LE(SEALED,0);iv.copy(head,4);return Buffer.concat([head,body]);}

// The release mirror keys objects by the bytes players receive. Use the existing R2 sealing format for both delivery paths.
function sealForR2(plain,key){
 const iv=crypto.createHmac('sha256',key).update('hardwired-r2-iv-v1\0').update(plain).digest().subarray(0,12);
 return seal(plain,key,iv);
}

function keyFrom(b64){const k=Buffer.from(b64||'','base64');if(k.length!==32)throw Error('VOID_ASSET_KEY must be 32 bytes, base64');return k;}

function walk(dir,out=[]){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p,out);else out.push(p);}return out;}

const remoteAssets=require('../../void-runner/asset-manifest.json');
const {threshold,validateEntry,stageVoice}=require('./game-asset-policy.cjs');
const legacyPacks=new Set(require('./pages-legacy-packs.json'));
// Named crowd NPCs sent to R2 to keep the Pages site under GitHub's 1 GB limit (neon..nomi: 7 Dec 2026, when two deploys failed at 1024 MB).
function offloadPack(rel,size){
 return rel==='void-runner/assets/models/crowd/hardwired-ike.vrpak' || rel.startsWith('void-runner/assets/models/low-quay/dancers/') ||
   /^void-runner\/assets\/models\/crowd\/npc-(sterling|dash|neon|pixel|tacta|patch|nomi)\.vrpak$/.test(rel) || (size>=threshold && !legacyPacks.has(rel));
}

function build(licensed,out,key){
 fs.rmSync(out,{recursive:true,force:true});
 const manifest={...remoteAssets};
 function stage(rel,data){
  const sha256=crypto.createHash('sha256').update(data).digest('hex');
  const entry={key:'sha256/'+sha256+'/'+path.basename(rel),size:data.length,sha256};
  validateEntry(rel,entry);manifest[rel]=entry;
  const staged=path.join(process.env.HARDWIRED_R2_STAGE,rel);
  fs.mkdirSync(path.dirname(staged),{recursive:true});fs.writeFileSync(staged,data);
 }
 const routeDepth=process.env.HARDWIRED_R2_STAGE && fs.existsSync('assets/district-depth/depth.js') && require('./district-depth-r2.cjs').prepare(process.env.HARDWIRED_R2_STAGE);
 let bytes=0,files=0;const copy=(from,to)=>{fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);bytes+=fs.statSync(to).size;files++;};
 for(const f of execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0')){
  if(!f||!publishable(f)||!fs.existsSync(f))continue;
  if(routeDepth){
   const routed=routeDepth(f,out);
   if(routed===true)continue;
   if(typeof routed==='number'){bytes+=routed;files++;continue;}
  }
  const remote=remoteAssets[f];
  if(remote){
   const hash=crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
   if(hash!==remote.sha256||remote.key!=='sha256/'+hash+'/'+path.basename(f))throw Error('Update the R2 object before publishing '+f);
   continue;
  }
  if(process.env.HARDWIRED_R2_STAGE && stageVoice(f)){stage(f,fs.readFileSync(f));continue;}
  copy(f,path.join(out,f));
 }
 // Licensed files: only the site's own tree, and never over a tracked file.
 let added=0;const root=path.join(licensed,'void-runner');
 if(fs.existsSync(root))for(const f of walk(root)){const rel=path.relative(licensed,f).split(path.sep).join('/');if(!publishable(rel))continue;
  const to=path.join(out,rel);if(fs.existsSync(to)||remoteAssets[rel])throw Error('Licensed file would replace a tracked file: '+rel);copy(f,to);added++;}
 // Enable the studio library only when its private motion archive ships with this build.
 const takes='void-runner/assets/models/studio/paired-takes.vrpak';
 // The source ZIP stays outside the published void-runner tree.
 const archive=path.join(licensed,'AnimationsMF.zip'),target=path.join(out,takes);
 if(fs.existsSync(archive)){
  if(manifest[takes]||fs.existsSync(target))throw Error('Duplicate studio library');
  const zip=fs.readFileSync(archive);
  if(zip.length>16e6||zip.length<22||zip.readUInt32LE(0)!==0x04034b50)throw Error('Invalid studio animation ZIP');
  const packed=require('./pack-model.cjs').pack(zip,zip.length);
  fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,packed);
  bytes+=packed.length;files++;added++;
 }
 if(manifest[takes]||fs.existsSync(target)){
  const script=path.join(out,'void-runner/vr-studio.js'),src=fs.readFileSync(script,'utf8');
  const marker='/* studio takes */false';
  if(src.split(marker).length!==2)throw Error('Missing studio takes marker');
  fs.writeFileSync(script,src.replace(marker,'true'));
 }
 // Decide before packs are sealed or moved to content-addressed storage.
 // NULL is fully playable without this optional licensed model.
 const club='void-runner/assets/models/ncz/nightclub.vrpak';
 if(manifest[club]||fs.existsSync(path.join(out,club))){
  const file=path.join(out,'void-runner/ncz-nightclub.js'),src=fs.readFileSync(file,'utf8');
  const marker='/* nightclub pack */false';
  if(src.split(marker).length!==2)throw Error('Missing nightclub pack marker');
  fs.writeFileSync(file,src.replace(marker,'true'));
 }
 // Match local imports to the exact model bytes players will receive, including private models.
 const modelHashes={},uploaded={};
 for(const [file,entry] of Object.entries(remoteAssets)){
  const match=/^void-runner\/assets\/models\/crowd\/([a-z0-9-]+)\.glb$/.exec(file);
  if(match)(modelHashes[entry.sha256]||=[]).push(match[1]);
 }
 const crowdDir=path.join(out,'void-runner/assets/models/crowd');
 if(fs.existsSync(crowdDir))for(const f of fs.readdirSync(crowdDir).sort()){
  if(!/\.(glb|vrpak)$/.test(f))continue;
  const data=fs.readFileSync(path.join(crowdDir,f));
  const raw=f.endsWith('.vrpak')?unscramble(data):data;
  const hash=crypto.createHash('sha256').update(raw).digest('hex');
  const asset=f.replace(/\.(glb|vrpak)$/,'');
  (modelHashes[hash]||=[]).push(asset);
  if(asset.startsWith('npc-upload-')){
   if(asset!=='npc-upload-'+hash.slice(0,32)||!f.endsWith('.vrpak'))throw Error('Published NPC hash mismatch');
   const json=require('../../void-runner/npc-paths.js').importDocument(raw,'.glb');
   uploaded[asset]=json.animations.map(a=>a.name).filter(n=>typeof n==='string');
   require('../../void-runner/crowd.js').registerPublishedModel(asset,uploaded[asset]);
  }
 }
 const indexPath=path.join(out,'void-runner/npc-publish-models.json');
 fs.mkdirSync(path.dirname(indexPath),{recursive:true});
 const index=JSON.stringify(modelHashes);fs.writeFileSync(indexPath,index);bytes+=Buffer.byteLength(index);files++;
 if(Object.keys(uploaded).length){
  const file=path.join(out,'void-runner/crowd.js'),old=fs.readFileSync(file,'utf8'),marker='/* published NPC models */{}';
  if(!old.includes(marker))throw Error('Published NPC registry marker missing');
  const next=old.replace(marker,()=>JSON.stringify(uploaded));fs.writeFileSync(file,next);bytes+=Buffer.byteLength(next)-Buffer.byteLength(old);
 }
 const made=require('../../void-runner/npc-made.js');
 const caps=Object.keys(uploaded).length?made.inventory(new Set(Object.keys(uploaded))):{models:{},animationLists:[]};
 const models=JSON.stringify({clips:uploaded,models:caps.models,animationLists:caps.animationLists});
 fs.writeFileSync(path.join(out,'void-runner/npc-publish-capabilities.json'),models);bytes+=Buffer.byteLength(models);files++;
 let sealed=0;
 for(const f of walk(out))if(/\.(vrpak|vrtex)$/.test(f)){const buf=fs.readFileSync(f);
  const rel=path.relative(out,f).split(path.sep).join('/');
  const remote=process.env.HARDWIRED_R2_STAGE && offloadPack(rel,buf.length);
  if(buf.readUInt32LE(0)!==PACKED){if(remote)throw Error('Expected private release pack: '+rel);continue;}
  const plain=unscramble(buf);
  const next=process.env.HARDWIRED_R2_STAGE?sealForR2(plain,key):seal(plain,key);
  if(remote){
   stage(rel,next);bytes-=buf.length;
   fs.unlinkSync(f);files--;sealed++;continue;
  }
  bytes+=next.length-buf.length;fs.writeFileSync(f,next);sealed++;}
 if(process.env.HARDWIRED_R2_STAGE){
  const manifestPath=path.join(out,'void-runner/asset-manifest.json');
  const json=JSON.stringify(manifest,null,2)+'\n';bytes+=Buffer.byteLength(json)-fs.statSync(manifestPath).size;
  fs.writeFileSync(manifestPath,json);
 }
 const loader=path.join(out,'void-runner/asset-pipeline.js'),src=fs.readFileSync(loader,'utf8');
 if(src.split("'__VOID_ASSET_KEY__'").length!==2)throw Error('Key placeholder not found once in asset-pipeline.js');
 fs.writeFileSync(loader,src.replace("'__VOID_ASSET_KEY__'","'"+key.toString('base64')+"'"));
 // Every deploy starts a fresh offline cache (void-runner-sw.js caches game files per BUILD), so a forgotten BUILD
 // bump or a new key can never leave players on stale files.
 if(process.env.GITHUB_WORKFLOW==='Deploy site'){
  // Pages run 1788 shipped Alpha 1. Rerunning a workflow keeps its version.
  const patch=Number(process.env.GITHUB_RUN_NUMBER)-1788;
  if(!Number.isSafeInteger(patch)||patch<0)throw Error('Invalid Pages release number');
  const version=patch===0?'Alpha 1':'Alpha 1.'+patch;
  const entry=path.join(out,'void-runner.html'),html=fs.readFileSync(entry,'utf8');
  const label='<small class="build-version">Alpha 1</small>';
  if(!html.includes(label))throw Error('Missing game version in HUD');
  fs.writeFileSync(entry,html.replace(label,'<small class="build-version">'+version+'</small>').replace('aria-label="Void Runner Alpha 1"','aria-label="Void Runner '+version+'"'));
  console.log('Void Runner '+version);
  if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'Void Runner **'+version+'**\n');
 }
 const modelsStamp=crypto.createHash('sha256').update(index).digest('hex').slice(0,12);
 const sw=path.join(out,'void-runner-sw.js'),worker=fs.readFileSync(sw,'utf8'),stamp=(process.env.GITHUB_SHA||Date.now().toString(36)).slice(0,10);
 if(!/const BUILD='[^']*';/.test(worker))throw Error('BUILD not found in void-runner-sw.js');
 fs.writeFileSync(sw,worker.replace(/const BUILD='([^']*)';/,(m,b)=>`const BUILD='${b}+${stamp}-${modelsStamp}';`));
 if(bytes>PAGES_LIMIT)throw Error(`Site is ${(bytes/1048576).toFixed(0)} MB, over GitHub Pages' 1 GB limit`);
 return {files,added,sealed,mb:+(bytes/1048576).toFixed(1)};}

module.exports={UNSHIPPED,BLACKOUT_WEBP,publishable,unscramble,seal,sealForR2,keyFrom,build,offloadPack};
if(require.main===module){
 const args=process.argv.slice(2);
 if(args[0]==='--new-key'){console.log(crypto.randomBytes(32).toString('base64'));process.exit(0);}
 if(args.length!==2){console.error('Usage: VOID_ASSET_KEY=<base64> node tools/assets/build-pages.cjs <licensed-dir> <out-dir>');process.exit(1);}
 const r=build(args[0],args[1],keyFrom(process.env.VOID_ASSET_KEY));
 console.log(`site: ${r.files} files, ${r.mb} MB; ${r.added} licensed files added; ${r.sealed} models and textures encrypted`);}
