/* Crowd looks: which CC0 MakeHuman figures (tools/animation-pipeline/characters) dress the ambient crew-* NPCs
   at each place, and which mocap clip each one plays. Named characters never use these. Data and small helpers;
   the pure part is tested in Node. Missing models fall back to the procedural crew figure. */
(function(root){
 const base='assets/models/crowd/';
 // Clips each look carries (must match its character spec).
 // Prepared private assets are available for explicit assignment in the editor.
 const prepared=[{"id":"imp-0f8c22aa-e590-5808-86f7-031a4b084bb9","asset":"npc-lib-0f8c22aa","name":"Pinky","source":"Meshy Blonde Character Ring (owner-confirmed source)","bytes":4323652,"sha256":"d42c1eaef442144c8812ccc6b66fd96aec279dfa9634d071e5009851b3d2313f","previousSha256":"b1986be3b83d2889a1ef90df685e2bea34244e617d6875be53991ecce6cae42a","triangles":37500,"materials":1,"textures":4,"bones":["Hips","LeftUpperLeg","LeftLowerLeg","LeftFoot","LeftToes","RightUpperLeg","RightLowerLeg","RightFoot","RightToes","Spine","Chest","LeftUpperArm","LeftForeArm","LeftHand","Neck","Head","RightUpperArm","RightForeArm","RightHand"],"clips":["dance-belly","slow-dance","dance","hips","wave","idle-f2","interact","shrug","recline","glance-back","blow-kiss","laugh","head-tilt","coy","sit-wave","sit-relax","sit-talk","talk-f","idle-f","run","sit-exit","sit-enter","sit","walk","talk","idle"]},
 {"id":"imp-eb1d6cc8-4ede-4df5-b11b-44b3b36f369b","asset":"npc-lib-eb1d6cc8","name":"Lace","source":"Owner-supplied Lace leggings Companion Studio export","profileFile":"void-runner/assets/profiles/npc-lib-eb1d6cc8.vrpak","bytes":13220624,"sha256":"628a3e53483a8bd33092cf77884b8e68c550477c6e541ec27e212e2a146e2f94","triangles":62664,"materials":3,"textures":4,"bones":["mixamorig:Hips","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:Neck","mixamorig:Head","head_end","headfront","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand"],"clips":["floor-knees-up-hi","floor-knees-down-hi","floor-cross-up-hi","floor-cross-down-hi","floor-knees-up","floor-knees-down","floor-cross-up","floor-cross-down","floor-kneel-up","floor-kneel-down","floor-knees","floor-cross","floor-kneel","shrug.001","gesture","talk","dance-bop","dance-groove","sit-wave.001","sit-exit.001","sit","sit-enter.001","run","walk.001","watch","look","idle-stretch","idle-shift","idle","crouch","walk","sit-enter","sit-exit","sit-talk","dance","interact","idle-f2","walk-f","wave","blow-kiss","coy","head-tilt","hips","laugh","glance-back","slow-dance","dance-belly","sit-relax","sit-wave","shrug","recline","sz-forceddoggym","sz-forceddoggyf","sz-floorpoundm","sz-floorpoundf","sz-doggym","sz-doggyf","sz-commitmentf","sz-tiedb2m","sz-standogm","sz-standogf","sz-spankm","sz-spankf","sz-tiedbf","sz-tiedbm","sz-femalemasturbation","sz-oysterf","sz-oysterm","meshy-run","ac-sit-bench-1","ac-sit-bench-4","ac-stand-curve-2","ac-stand-curve-3","ac-ground-pose-2","ac-ground-pose-3","ac-ground-pose-4","ac-sensual-dance-3","ac-sensual-movement-1","ac-3sit-chat-g1-f1","ac-3sit-chat-drink-g2-f2","ac-3sit-chat-drink-g2-f3","ac-cuddle-kiss-f","ac-sit-cuddle-hug-f","work","smoke","drink","pickup","wipe","drunk-walk","drunk-idle","drunk-sway","menu","menu-tap","idle-m2","dance-samba","dance-allnight","dance-shake","dance-lovepop","dance-denim","dance-omg","vr-aim","vr-aim-up","vr-aim-down","vr-shoot","vr-hit","vr-duck","sz-wallbf","sz-girlmasturbate"],"previousSha256":"5d137547ae6f6e3d9ef3de78df1978c12d6eff86b3500912eca0e5cae79d0a53"},{"id":"imp-0826bcc7-edbc-5e2e-ae66-5dbc24434085","asset":"npc-tacta","name":"Tacta","source":"Owner-supplied Meshy Android Girl Cyber Bra","bytes":9081672,"sha256":"bc662798775ba7bc16cfda6f8b4dc0812947be79ca3062586384f7e82717467c","triangles":72338,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head","mixamorig:HeadTop_End","headfront","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:LeftHandMiddle4","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:RightHandMiddle4","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:LeftToe_End","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase","mixamorig:RightToe_End"],"clips":["run","walk","idle","talk","sit","sit-enter","sit-exit","sit-talk","dance","interact","idle-f2","walk-f","wave","blow-kiss","coy","head-tilt","hips","laugh","glance-back","slow-dance","dance-belly","sit-relax","sit-wave","shrug","recline","sz-forceddoggym","sz-forceddoggyf","sz-floorpoundm","sz-floorpoundf","sz-doggym","sz-doggyf","sz-commitmentf","sz-tiedb2m","sz-standogm","sz-standogf","sz-spankm","sz-spankf","sz-tiedbf","sz-tiedbm","sz-femalemasturbation","sz-oysterf","sz-oysterm","meshy-run","ac-sit-bench-1","ac-sit-bench-4","ac-stand-curve-2","ac-stand-curve-3","ac-ground-pose-2","ac-ground-pose-3","ac-ground-pose-4","ac-sensual-dance-3","ac-sensual-movement-1","ac-3sit-chat-g1-f1","ac-3sit-chat-drink-g2-f2","ac-3sit-chat-drink-g2-f3","ac-cuddle-kiss-f","ac-sit-cuddle-hug-f","work","watch","floor-kneel","floor-cross","floor-knees","floor-kneel-down","floor-kneel-up","floor-cross-down","floor-cross-up","floor-knees-down","floor-knees-up","floor-cross-down-hi","floor-cross-up-hi","floor-knees-down-hi","floor-knees-up-hi","look","smoke","drink","pickup","wipe","drunk-walk","drunk-idle","drunk-sway","menu","menu-tap","idle-m2","dance-samba","dance-allnight","dance-shake","dance-lovepop","dance-denim","dance-omg","vr-aim","vr-aim-up","vr-aim-down","vr-shoot","vr-hit","vr-duck"]},{"id":"imp-d3c51e65-125b-52fd-9ca0-9cde469c9ae7","asset":"npc-patch","name":"Patch","source":"Owner-supplied Meshy Cyberpunk Vendor","bytes":9067392,"sha256":"ddc76061e8c89a26774300dd010650fc3fc4409ebb94be4753c1cff6cff0f32b","triangles":73065,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head","mixamorig:HeadTop_End","headfront","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:LeftHandMiddle4","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:RightHandMiddle4","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:LeftToe_End","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase","mixamorig:RightToe_End"],"clips":["run","walk","idle","talk","sit","sit-enter","sit-exit","sit-talk","dance","interact","idle-f2","walk-f","wave","blow-kiss","coy","head-tilt","hips","laugh","glance-back","slow-dance","dance-belly","sit-relax","sit-wave","shrug","recline","sz-forceddoggym","sz-forceddoggyf","sz-floorpoundm","sz-floorpoundf","sz-doggym","sz-doggyf","sz-commitmentf","sz-tiedb2m","sz-standogm","sz-standogf","sz-spankm","sz-spankf","sz-tiedbf","sz-tiedbm","sz-femalemasturbation","sz-oysterf","sz-oysterm","meshy-run","ac-sit-bench-1","ac-sit-bench-4","ac-stand-curve-2","ac-stand-curve-3","ac-ground-pose-2","ac-ground-pose-3","ac-ground-pose-4","ac-sensual-dance-3","ac-sensual-movement-1","ac-3sit-chat-g1-f1","ac-3sit-chat-drink-g2-f2","ac-3sit-chat-drink-g2-f3","ac-cuddle-kiss-f","ac-sit-cuddle-hug-f","work","watch","floor-kneel","floor-cross","floor-knees","floor-kneel-down","floor-kneel-up","floor-cross-down","floor-cross-up","floor-knees-down","floor-knees-up","floor-cross-down-hi","floor-cross-up-hi","floor-knees-down-hi","floor-knees-up-hi","look","smoke","drink","pickup","wipe","drunk-walk","drunk-idle","drunk-sway","menu","menu-tap","idle-m2","dance-samba","dance-allnight","dance-shake","dance-lovepop","dance-denim","dance-omg","vr-aim","vr-aim-up","vr-aim-down","vr-shoot","vr-hit","vr-duck"]}];
 const clips={
  'vesper-mechanic':['idle','talk','work','watch','walk'],'vesper-pilot':['idle','talk','work','watch','sit','walk'],'vesper-trader':['idle','talk','work','watch','sit','walk','sit-enter','sit-exit','sit-talk','interact','look'],
  'order-farmhand':['idle','talk','work','watch','walk'],'order-grower':['idle','talk','work','watch','walk'],'order-militia':['idle','talk','work','watch','walk'],
  'communion-worker':['idle','talk','work','watch','walk'],'communion-tech':['idle','talk','work','watch','sit','walk'],'cyborg-01':['idle','talk','work','watch','sit','walk','sit-enter','sit-exit','sit-talk','interact','look'],
  'ncz-neon':['idle','talk','watch','walk','drunk-walk','drunk-idle','drunk-sway','laugh','smoke'],'fixer-01':['idle','talk','watch','sit','walk','sit-enter','sit-exit','sit-talk','interact','look'],'runner-02':['idle','talk','watch','walk','drunk-walk','drunk-idle','drunk-sway','laugh'],
  'hacker-01':['idle','talk','sit','smoke','watch','walk','sit-enter','sit-exit','sit-talk','interact','look'],'district-smuggler':['idle','talk','sit','smoke','walk'],'district-resident':['idle','talk','sit','smoke','walk','drink','laugh','dance'],
  'outlaw-01':['idle','talk','sit','smoke','watch','walk','sit-enter','sit-exit','sit-talk','interact','look','laugh','drink'],'regular-01':['idle','talk','sit','watch','walk','sit-enter','sit-exit','sit-talk','interact','look','laugh','drink'],
  'meridian-bartender':['idle','talk','interact','pickup','wipe','walk'],
  // The District's VR arcade players (neochinatown.js runs their routines).
  'vr-player-a':['idle','vr-aim','vr-aim-up','vr-aim-down','vr-shoot','vr-hit','vr-duck','walk'],'vr-player-b':['idle','dance','pickup','interact','menu','menu-tap','talk','walk'],   // walk: grafted 17 Nov 2026 (tools/animation-pipeline/graft_clip.py), for stepping out of the booth
  // Dax (dax.js): a licensed model, published with the live site only.
  'npc-kai':['idle','talk','walk','sit','sit-enter','sit-exit','sit-talk','dance','interact','idle-m2','blow-kiss','head-tilt','laugh','glance-back','slow-dance','dance-samba','sit-relax','sit-wave','shrug','recline'],   // Kai's own model (Meshy, 16 Nov 2026): the clips of the old Kai figure, retargeted
  'npc-luna':['idle','talk','walk','sit','sit-enter','sit-exit','sit-talk','dance','interact','idle-f2','walk-f','wave','blow-kiss','coy','head-tilt','hips','laugh','glance-back','slow-dance','dance-belly','sit-relax','sit-wave','shrug','recline'],   // Luna's own model (the owner's Meshy dancer, made standing and rigged 21 Nov 2026; a female companion): the female companion clips (vr-companion-f), retargeted. VR bedroom only: never a street, crowd or floor-pose figure
  'npc-zane':['idle','talk','walk','sit','sit-enter','sit-exit','sit-talk','dance','interact','idle-m2','blow-kiss','head-tilt','laugh','glance-back','slow-dance','dance-samba','sit-relax','sit-wave','shrug','recline'],   // Zane's own model (Meshy, 18 Nov 2026; the second male companion): Kai's clips, retargeted the same way
  'npc-fish':['idle','talk','walk','look','watch','sit','smoke','drink','laugh','shrug'],   // Fish, Milked's owner: her own model (Meshy, 16 Nov 2026)
  'npc-dax':['idle','talk','look','watch','walk','glance-back','shrug'],
  // Nomi and Se7en (tea-duo.js; the owner's own models from his Companion Studio packages, licensed, private .vrpak): the seven clips each package carries plus the female companion clip set retargeted onto them (23 Nov 2026, tools/animation-pipeline/prepare_nomi_se7en.py), embedded in the model.
  'npc-nomi':['idle','talk','walk','sit','sit-enter','sit-exit','run','sit-talk','sit-relax','sit-wave','coy','head-tilt','laugh','blow-kiss','glance-back','recline','shrug','interact','idle-f2','wave','hips','dance','slow-dance','dance-belly','idle-f','talk-f'],'npc-se7en':['idle','talk','walk','sit','sit-enter','sit-exit','run','sit-talk','sit-relax','sit-wave','coy','head-tilt','laugh','blow-kiss','glance-back','recline','shrug','interact','idle-f2','wave','hips','dance','slow-dance','dance-belly','idle-f','talk-f'],
  // Characters made with Meshy from the owner's reference pictures (docs/development/MESHY_CHARACTERS.md): one skinned mesh each on a 24-joint skeleton (no fingers).
  'npc-admin':['idle','talk','walk','look','shrug'],'npc-iris':['idle','talk','walk','look','shrug'],
  'npc-nyx':['idle','talk','walk','look','watch','laugh','shrug','wipe'],   // Nyx, the District's bartender: her own model (Meshy, 16 Nov 2026)
  // The named District residents' own models (district-people.js `own`).
  'npc-rin':['idle','talk','walk','look','watch','sit','smoke','drink','laugh','shrug'],'npc-jonah':['idle','talk','walk','look','watch','sit','smoke','drink','laugh','shrug'],'npc-sable':['idle','talk','walk','look','watch','sit','smoke','drink','laugh','shrug'],'npc-kei':['idle','talk','walk','look','watch','sit','smoke','drink','laugh','shrug'],'npc-mags':['idle','talk','walk','look','watch','sit','smoke','drink','laugh','shrug'],'npc-tavi':['idle','talk','walk','look','watch','sit','smoke','drink','laugh','shrug'],'npc-bishop':['idle','talk','walk','look','watch','sit','smoke','drink','laugh','shrug'],
  // The monks (Meshy, 18 Nov 2026, from the owner's reference picture of three monks; docs/development/MESHY_CHARACTERS.md): the elder in saffron, the tech monk, the grey monk.
  // On the streets more of them toward the East Gate (ncz-nightlife.js monkShare); at the Temple most people are monks (temple-build.js).
  'npc-monk-elder':['idle','talk','walk','look','watch','sit'],'npc-monk-tech':['idle','talk','walk','look','watch','sit'],'npc-monk-grey':['idle','talk','walk','look','watch','sit'],
  // The Avenue's street pair (ncz-street-pair.js; the owner's own Meshy generations, remade standing in an A-pose and rigged 18 Nov 2026): the same casual street
  // library for both (VoidStreetPair.CLIP_LIST; never sensual, flirt or club clips). The street cat (npc-street-cat) is moved by code and has no clips.
  // VR arcade companions (vr-suite.js).
  'npc-cherry-byte':['idle','Walking','Wave','Beckon','Blow Kiss','Seated','floor-knees'],
  'npc-riva-lux':['idle','talk','Walking','Running','walk-f','dance-egocentric'],
  'npc-nyx-violet':['dance-denim','dance-shake','dance-egocentric','dance-knees','dance-stage','dance-girlmasturbate','dance-femalemasturbation'],
  'studio-warrior':['slow-dance','dance','idle'],'npc-milked-auburn':['idle','dance','dance-allnight','dance-shake','dance-lovepop','dance-denim','dance-omg'],   /* her five Meshy library club dances (18 Nov 2026, the owner: "she just swaying a little") */   // Milked studio 4's dancer Auburn (the owner's Meshy model, 18 Nov 2026): vr-player-b's dance and idle, retargeted   // Milked studio 2's dancer (licensed Female Warrior, private .vrpak; 18 Nov 2026)
  'vr-companion-f':['idle','talk','walk','sit','sit-enter','sit-exit','sit-talk','dance','interact','idle-f2','walk-f','wave','blow-kiss','coy','head-tilt','hips','laugh','glance-back','slow-dance','dance-belly','sit-relax','sit-wave','shrug','recline'],'vr-companion-fc1':['idle','talk','walk','sit','sit-enter','sit-exit','sit-talk','dance','interact','idle-f2','walk-f','wave','blow-kiss','coy','head-tilt','hips','laugh','glance-back','slow-dance','dance-belly','sit-relax','sit-wave','shrug','recline'],
  'vr-companion-ava':['idle','talk','walk','sit','sit-enter','sit-exit','sit-talk','dance','interact','idle-f2','walk-f','wave','blow-kiss','coy','head-tilt','hips','laugh','glance-back','slow-dance','dance-belly','sit-relax','sit-wave','shrug','recline'],'vr-companion-pg':['idle','talk','walk','sit','sit-enter','sit-exit','sit-talk','dance','interact','idle-f2','walk-f','wave','blow-kiss','coy','head-tilt','hips','laugh','glance-back','slow-dance','dance-belly','sit-relax','sit-wave','shrug','recline'],'vr-companion-una':['idle','talk','walk','sit','sit-enter','sit-exit','sit-talk','dance','interact','idle-f2','walk-f','wave','blow-kiss','coy','head-tilt','hips','laugh','glance-back','slow-dance','dance-belly','sit-relax','sit-wave','shrug','recline'],'vr-companion-bf':['idle','talk','walk','sit','sit-enter','sit-exit','sit-talk','dance','interact','idle-f2','walk-f','wave','blow-kiss','coy','head-tilt','hips','laugh','glance-back','slow-dance','dance-belly','sit-relax','sit-wave','shrug','recline'],'vr-companion-bm':['idle','talk','walk','sit','sit-enter','sit-exit','sit-talk','dance','interact','idle-f2','walk-f','wave','blow-kiss','coy','head-tilt','hips','laugh','glance-back','slow-dance','dance-belly','sit-relax','sit-wave','shrug','recline','dance-hiphop','dance-hiphop-2','dance-hiphop-3','dance-groove','dance-bass','dance-samba'],   /* Dex: + six men's dances for Milked studio 3, retargeted locally onto his rig (18 Nov 2026) */'vr-companion-m':['idle','talk','walk','sit','sit-enter','sit-exit','sit-talk','dance','interact','idle-m2','blow-kiss','head-tilt','laugh','glance-back','slow-dance','dance-samba','sit-relax','sit-wave','shrug','recline']
 };
 // Each place has its own feel; the order spreads looks across a scene's crew.
 const frontierMix=['vesper-mechanic','regular-01','vesper-pilot','communion-worker','outlaw-01'];
 const casts={
  vesper:['vesper-mechanic','vesper-trader','vesper-pilot'],                       // Outer Rim desert frontier
  meridian:['hacker-01','vesper-trader','fixer-01','outlaw-01','cyborg-01','regular-01'], // everyone passes through
  kepler:frontierMix,foundry:frontierMix,'sol-belt':frontierMix,mars:frontierMix,
  rusthaven:['outlaw-01','district-smuggler','vesper-trader','regular-01'],          // pirates and outlaws
  vigil:['communion-worker','communion-tech','cyborg-01'],nexus:['communion-worker','communion-tech','cyborg-01'],
  crosspoint:['communion-worker','order-farmhand','vesper-trader','regular-01','communion-tech','order-grower'],   // the neutral exchange: both faiths and the traders between them (a first cast; the owner chooses)
  holdfast:['order-farmhand','order-militia','order-grower'],'order-homeworld':['order-farmhand','order-grower','order-militia','vesper-mechanic'],
  neochinatown:['npc-casual-f','npc-office-m'],        // street crowd (the street's standing crew; the walkers: ncz-nightlife.js). Before 18 Nov 2026: ncz-neon, fixer-01, runner-02, communion-tech
  district:['npc-hacker','npc-lookout','npc-fixer','npc-enforcer','npc-merc','npc-student','npc-cyber-bouncer','npc-cyber-samurai']   // The Darknet District (before 18 Nov 2026: hacker-01, district-smuggler, district-resident, outlaw-01)
 };
 // The monks' looks (ncz-nightlife.js deals them to the street's monks; temple-build.js to the Temple's).
 const monks=['npc-monk-elder','npc-monk-tech','npc-monk-grey'];
 // The robots (10 Dec 2026: docs/development/ROBOTS.md). The one registry of robot NPC models. `standard` is the model a robot wears unless another is named for it: the security
 // robots of the Corporate District, the Function Gate and the Quay customs posts (corporate-actors.js buildRobot), and a robot made in the NPC editor ("Use the standard robot").
 // To change every robot at once, change `standard`. To offer another robot model, add it to `models` and give it its clips below; nothing else names a robot file.
 const robots={standard:'npc-robot-guard',models:{'npc-robot-guard':{name:'IronEye Drone Tier 1',line:'IronEye Drones',tier:1,height:2,source:"The owner's Tripo model on the Mixamo skeleton (10 Dec 2026)",
  // What a security robot carries (the owner, 10 Dec 2026: "Give the robots a rifle"): the game's own rifle model (the District gun shop's), in the right hand. pos / quat / scale
  // place it in the hand joint's own space so that in the aim clip it is level and points where the robot faces; muzzle: the barrel's end in the robot's own space while aiming.
  held:{id:'robot:rifle',src:'assets/models/district-interior/district_shop_gun_rifle.glb',hand:'RightHand',pos:[.0605,-.2862,-.0038],quat:[-.1311,.1225,-.7587,.6263],scale:[1,-1,1],muzzle:[.16,1.6,1.18],colour:'#23272d'}}}};
 clips['npc-robot-guard']=['idle','talk','walk','run','look','watch','interact','vr-aim','vr-aim-up','vr-aim-down','vr-shoot','vr-hit','vr-duck'];
 const robotLook=look=>look&&clips[look]?look:robots.standard;   // the model named for this robot if the game has it, otherwise the standard robot
 const robotModel=look=>{const id=robotLook(look);const h=robots.models[id]?.held;return {look:id,id:'crowd:'+id,def:{src:base+id+'.glb',background:true},held:h?{...h,def:{src:h.src,background:true}}:null};};
 // The street people (NPC upgrade, 18 Nov 2026: docs/development/NPC_UPGRADE.md): 25 figures made with Meshy from the owner's approved concept pictures, one skinned mesh
 // each on the 24-joint skeleton, rigged and given the street's clips (the crowd's own walk, sit-down, drunk and dance clips grafted from the old looks). They replace the
 // anonymous MakeHuman figures on NeoChinatown's streets and in the District (`replaced` below; the old files stay for the off-world places and named characters built on them).
 // n: the concept number; roles: where they belong (placement below and in ncz-nightlife.js). Each wears one of 2-4 colour variants (npc-variants.js).
 const STREET_CLIPS=['idle','talk','walk','look','watch','sit','smoke','drink','laugh','shrug','sit-enter','sit-exit','sit-talk','interact','drunk-walk','drunk-idle','drunk-sway','dance'];
 const street={
  'npc-office-f':{n:1,sex:'f',roles:['mixed','corporate']},'npc-office-m':{n:2,sex:'m',roles:['mixed','corporate','drunk']},'npc-security':{n:3,sex:'m',roles:['corporate'],extra:['vr-aim','vr-aim-up','vr-aim-down','vr-shoot','vr-hit','vr-duck']},
  'npc-executive':{n:4,sex:'f',roles:['corporate']},'npc-cook-old':{n:5,sex:'m',roles:['cook']},'npc-courier':{n:6,sex:'f',roles:['mixed','district','outskirts']},'npc-cook-f':{n:7,sex:'f',roles:['cook']},
  'npc-club-f':{n:8,sex:'f',roles:['club','drunk'],extra:['pickup','menu','menu-tap']},'npc-club-m':{n:9,sex:'m',roles:['club','drunk','district']},'npc-hacker':{n:10,sex:'m',roles:['mixed','club','district','drunk']},
  'npc-merc':{n:11,sex:'f',roles:['mixed','district']},'npc-veteran':{n:12,sex:'m',roles:['mixed','outskirts','drunk']},'npc-fixer':{n:13,sex:'m',roles:['mixed','district']},'npc-vendor':{n:14,sex:'f',roles:['vendor']},
  'npc-student':{n:15,sex:'f',roles:['mixed','club','district']},'npc-medic':{n:17,sex:'f',roles:['mixed']},'npc-enforcer':{n:19,sex:'m',roles:['mixed','club','district','drunk']},
  'npc-lookout':{n:20,sex:'f',roles:['mixed','club','district']},'npc-outskirts-f':{n:21,sex:'f',roles:['outskirts']},'npc-outskirts-m':{n:22,sex:'m',roles:['outskirts']},'npc-elder-f':{n:23,sex:'f',roles:['mixed','outskirts']},
  'npc-busker':{n:24,sex:'m',roles:['busker','drunk']},'npc-casual-f':{n:26,sex:'f',roles:['mixed','club','outskirts','creator']},'npc-casual-m':{n:27,sex:'m',roles:['mixed','outskirts','creator']},
  // The cyberpunk figures (19 Nov 2026, docs/development/NPC_UPGRADE.md "The cyberpunk figures"): six more Meshy figures with visible cybernetics and layered techwear, also the creator's CYBERPUNK PRESETS.
  'npc-cyber-samurai':{n:28,sex:'m',roles:['mixed','district','club','creator'],cyber:true},'npc-cyber-exec':{n:29,sex:'f',roles:['corporate','creator'],cyber:true},
  'npc-cyber-respirator':{n:30,sex:'m',roles:['mixed','district','outskirts','creator'],cyber:true},'npc-cyber-pvc':{n:31,sex:'f',roles:['club','mixed','creator'],cyber:true},
  'npc-cyber-bouncer':{n:32,sex:'m',roles:['club','district','creator'],cyber:true},'npc-cyber-courier':{n:33,sex:'f',roles:['mixed','district','creator'],cyber:true}};
 for(const [id,f] of Object.entries(street))clips[id]=[...STREET_CLIPS,...(f.extra||[])];
 /* FLOOR POSES (21 Nov 2026, the owner: "can you add kneeling and cross-legged pose? add them to any npc that has the correct skeleton. also a sitting knee to chest pose"):
    posed by code on every figure here with the shared mixamorig skeleton (tools/animation-pipeline/make_floor_poses.py). Not the VR companions' figures (Kai, Zane, Luna and the
    companion files: their own rules) nor the licensed files kept outside this repository. The figure's origin goes on the floor / cushion / cot top (the seat's height). */
 const FLOOR=['floor-kneel','floor-cross','floor-knees'],NO_FLOOR=/^(vr-companion|npc-kai$|npc-zane$|npc-luna$|npc-dax$|studio-warrior$|npc-nomi$|npc-se7en$)/;
 /* With them, sitting down to each and standing up from it (21 Nov 2026, one-shot, posed by code the same way; the '-hi' pairs from the edge of a cot or a bench):
    played by the seat runtime (ncz-street-pair.js FLOOR_MOVE), never offered as a choice in the editors (npc-gestures.js NO). */
 const FLOOR_MOVES=['kneel','cross','knees'].flatMap(p=>['floor-'+p+'-down','floor-'+p+'-up']).concat(['cross','knees'].flatMap(p=>['floor-'+p+'-down-hi','floor-'+p+'-up-hi']));
 for(const k of Object.keys(clips))if(!NO_FLOOR.test(k))clips[k]=[...clips[k],...FLOOR,...FLOOR_MOVES];
 prepared.push(...[{"id":"street-meat-sterling","asset":"npc-sterling","name":"Sterling","clips":["idle","Walking","talk","look","dance","floor-knees","floor-knees-down","floor-knees-up"]},{"id":"street-meat-dash","asset":"npc-dash","name":"Dash","clips":["idle","Walking","talk","look","dance","floor-knees","floor-knees-down","floor-knees-up"]}]);
 prepared.push(
  {"id":"district-splice","asset":"npc-splice","name":"Splice","source":"Original Meshy character — Splice","bytes":5826328,"sha256":"179acfff2104b75d80e53448ee580e64afcdf2ccedc369cb3f42b0eb6310a08b","triangles":31184,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head","mixamorig:head_end","mixamorig:headfront","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase"],"clips":["idle","watch","talk","walk"]},
  {"id":"district-serein","asset":"npc-serein","name":"Serein","source":"Original Meshy character — Serein","bytes":5723148,"sha256":"857a03dbb2ae94ed8b8fcb440f86d2c13e73762b643fd3a7d3cdc3511dd1b62b","triangles":31050,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head","mixamorig:head_end","mixamorig:headfront","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase"],"clips":["idle","watch","talk","walk"]},
  {"id":"district-vanta-rose","asset":"npc-vanta-rose","name":"Vanta Rose","source":"Original Meshy character — Vanta Rose","bytes":4841420,"sha256":"525141a491523bc041b15f9a725b9aa83445497ff5184147c86158d1a4482748","triangles":31209,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head","mixamorig:head_end","mixamorig:headfront","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase"],"clips":["idle","watch","talk","walk"]},
  {"id":"district-buckle","asset":"npc-buckle","name":"Buckle","source":"Original Meshy character — Buckle","bytes":6276736,"sha256":"2fa1fd17594f77d38ef8daad5faea0f825ea204544d83c6d165e06cf2bf01b56","triangles":31154,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head","mixamorig:head_end","mixamorig:headfront","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase"],"clips":["idle","watch","talk","walk"]},
  {"id":"district-switchback","asset":"npc-switchback","name":"Switchback","source":"Original Meshy character — Switchback","bytes":5016804,"sha256":"b0cae7564dc7b09b3091ebb7de38b2e78caa36d7017f01900f79df5a3288cb9b","triangles":31196,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head","mixamorig:head_end","mixamorig:headfront","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase"],"clips":["idle","watch","talk","walk"]},
  {"id":"district-dr-suture","asset":"npc-dr-suture","name":"Dr. Suture","source":"Original Meshy character — Dr. Suture","bytes":5671184,"sha256":"860830fd02205a3f8ae7279b4a6fdade60297e49230e526c9c62ff7b9ba2b55a","triangles":31119,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head","mixamorig:head_end","mixamorig:headfront","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase"],"clips":["idle","watch","talk","walk"]}
 );
 prepared.push(
  {"id":"high-quay-mara-argent","asset":"npc-mara-argent","name":"Mara Argent","source":"Original Meshy character — Mara Argent","bytes":3524684,"sha256":"2bc0ebf3b660eeb21df34112c95fb308f37b59cb8b39d58b06e2390b6eb4cd54","triangles":30994,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head","mixamorig:head_end","mixamorig:headfront","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase"],"clips":["idle","watch","talk","walk"]},
  {"id":"high-quay-oren-slate","asset":"npc-oren-slate","name":"Oren Slate","source":"Original Meshy character — Oren Slate","bytes":4857532,"sha256":"ef0ef57b7aa3df46053217542d92e958bf77dcedc3f247d28d6435f65efd8c65","triangles":31043,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head","mixamorig:head_end","mixamorig:headfront","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase"],"clips":["idle","watch","talk","walk"]},
  {"id":"high-quay-iona-vale","asset":"npc-iona-vale","name":"Iona Vale","source":"Original Meshy character — Iona Vale","bytes":3641408,"sha256":"a30d70f5ccee85f0c90b429cd73cb0640e8384b58d1208767a5e7b8ca023709d","triangles":31042,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head","mixamorig:head_end","mixamorig:headfront","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase"],"clips":["idle","watch","talk","walk"]}
 );
 prepared.push({"id":"milked-eva","name":"Eva (Milked Reception)","asset":"npc-milked-eva","source":"Owner-supplied Meshy character","bytes":4985128,"sha256":"2ec74078791aeac4886f31fdff9051689a55f09c6c981abcc1599847b7f62dc0","triangles":40651,"textures":3,"materials":1,"bones":["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head","mixamorig:HeadTop_End","mixamorig:headfront","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:LeftHandThumb1","mixamorig:LeftHandThumb2","mixamorig:LeftHandThumb3","mixamorig:LeftHandThumb4","mixamorig:LeftHandPinky1","mixamorig:LeftHandPinky2","mixamorig:LeftHandPinky3","mixamorig:LeftHandPinky4","mixamorig:LeftHandRing1","mixamorig:LeftHandRing2","mixamorig:LeftHandRing3","mixamorig:LeftHandRing4","mixamorig:LeftHandIndex1","mixamorig:LeftHandIndex2","mixamorig:LeftHandIndex3","mixamorig:LeftHandIndex4","mixamorig:LeftHandMiddle1","mixamorig:LeftHandMiddle2","mixamorig:LeftHandMiddle3","mixamorig:LeftHandMiddle4","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:RightHandThumb1","mixamorig:RightHandThumb2","mixamorig:RightHandThumb3","mixamorig:RightHandThumb4","mixamorig:RightHandPinky1","mixamorig:RightHandPinky2","mixamorig:RightHandPinky3","mixamorig:RightHandPinky4","mixamorig:RightHandRing1","mixamorig:RightHandRing2","mixamorig:RightHandRing3","mixamorig:RightHandRing4","mixamorig:RightHandIndex1","mixamorig:RightHandIndex2","mixamorig:RightHandIndex3","mixamorig:RightHandIndex4","mixamorig:RightHandMiddle1","mixamorig:RightHandMiddle2","mixamorig:RightHandMiddle3","mixamorig:RightHandMiddle4","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:LeftToe_End","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase","mixamorig:RightToe_End"],"clips":["idle","watch","talk","walk"]});
 prepared.push({"id":"sable-volt","name":"Sable Volt","asset":"npc-sable-volt","source":"Owner-supplied Meshy character","bytes":4822444,"sha256":"6151a8ad1d06a131e3f39229c791c7108c8b861227493ea239bc5494471de21e","triangles":41101,"textures":3,"materials":1,"bones":["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head","mixamorig:HeadTop_End","mixamorig:headfront","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:Bone_029","mixamorig:Bone_025","mixamorig:Bone_024","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:Bone_030","mixamorig:Bone_020","mixamorig:Bone_019","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:LeftToe_End","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase","mixamorig:RightToe_End"],"clips":["idle","watch","talk","walk","dance-egocentric","dance-knees","dance-stage"]});
 prepared.push(
  {"id":"greenhouse-receiver","asset":"npc-venn","name":"Venn","source":"Original Meshy character — Venn","bytes":5751844,"sha256":"3c91c7b361188379911b89f26dadde61452e44c52392e4106f9b2ed858b33c8a","triangles":41999,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head","mixamorig:head_end","mixamorig:headfront","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase"],"clips":["idle","watch","talk","walk"]},
  {"id":"high-quay-receiver","asset":"npc-syn-7","name":"Syn-7","source":"Original Meshy character — Syn-7","bytes":6022732,"sha256":"28680a9501a792370a4994929f4032c0609f859d8006ddfd51ea82a62e786165","triangles":42000,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head","mixamorig:head_end","mixamorig:headfront","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase"],"clips":["idle","watch","talk","walk"]});
 // The owner's three Natural Order characters (his own Meshy models, supplied 11 Dec 2026; private .vrpak; tools/animation-pipeline/characters/npc-order-*.json).
 prepared.push(
  {"id":"order-elder-f","asset":"npc-order-elder-f","name":"Natural Order elder (woman)","source":"Owner-supplied Meshy character (Natural Order)","bytes":2918144,"sha256":"b01d399e16ea4dd4c8a344279f3683f8321f4b38d05ac4eb7b18a482b2baea01","triangles":32000,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:LeftToe_End","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase","mixamorig:RightToe_End","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:LeftHandMiddle4","mixamorig:Neck","mixamorig:Head","headfront","mixamorig:HeadTop_End","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:RightHandMiddle4"],"clips":["idle","talk","watch","work","walk"]},
  {"id":"order-young-f","asset":"npc-order-young-f","name":"Natural Order young woman","source":"Owner-supplied Meshy character (Natural Order)","bytes":3123100,"sha256":"bde8076d1e1001e28d872e6c4126fefe25f4f269fbe717f33b82297f6c87b498","triangles":32000,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:LeftToe_End","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase","mixamorig:RightToe_End","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:LeftHandMiddle4","mixamorig:Neck","mixamorig:Head","headfront","mixamorig:HeadTop_End","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:RightHandMiddle4"],"clips":["idle","talk","watch","work","walk"]},
  {"id":"order-mid-m","asset":"npc-order-mid-m","name":"Natural Order man","source":"Owner-supplied Meshy character (Natural Order)","bytes":3301760,"sha256":"08146599e448c135458886eac693a8d47f83cdbd669420be0054dc8390723589","triangles":32000,"materials":1,"textures":3,"bones":["mixamorig:Hips","mixamorig:LeftUpLeg","mixamorig:LeftLeg","mixamorig:LeftFoot","mixamorig:LeftToeBase","mixamorig:LeftToe_End","mixamorig:RightUpLeg","mixamorig:RightLeg","mixamorig:RightFoot","mixamorig:RightToeBase","mixamorig:RightToe_End","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:LeftShoulder","mixamorig:LeftArm","mixamorig:LeftForeArm","mixamorig:LeftHand","mixamorig:LeftHandMiddle4","mixamorig:Neck","mixamorig:Head","headfront","mixamorig:HeadTop_End","mixamorig:RightShoulder","mixamorig:RightArm","mixamorig:RightForeArm","mixamorig:RightHand","mixamorig:RightHandMiddle4"],"clips":["idle","talk","watch","work","walk"]}
 );
 for(const entry of prepared)clips[entry.asset]=entry.clips.slice();
 function registerPublishedModel(asset,names){
  if(!/^npc-upload-[a-f0-9]{32}$/.test(asset)||!Array.isArray(names)||!names.includes('idle'))return;
  clips[asset]=names.slice();
 }
 for(const [asset,names] of Object.entries(/* published NPC models */{}))registerPublishedModel(asset,names);
 const pool=role=>Object.keys(street).filter(id=>street[id].roles.includes(role));
 const pools={mixed:pool('mixed'),corporate:pool('corporate'),club:pool('club'),cook:pool('cook'),outskirts:pool('outskirts'),drunk:pool('drunk'),district:pool('district'),vendor:pool('vendor'),busker:pool('busker')};
 // The old anonymous looks and who now stands in their place (code that still names an old look, a crowd member of an old build, a saved id: swap(look)).
 // vr-player-a/b are the VR booth players Cade and Lumi (district-people.js `figure`); vr-player-b also stays Milked studio 4's dancer (not part of this upgrade).
 const replaced={'district-resident':'npc-casual-f','regular-01':'npc-office-m','ncz-neon':'npc-club-f','fixer-01':'npc-executive','runner-02':'npc-courier','hacker-01':'npc-hacker','outlaw-01':'npc-enforcer',
  'district-smuggler':'npc-fixer','cyborg-01':'npc-merc','communion-tech':'npc-medic','vr-player-a':'npc-security','vr-player-b':'npc-club-f'};
 const swap=look=>replaced[look]||look;
 /* Where each kind of person is (pure, tests/npc-upgrade.test.cjs). The weight of a look at a point of the city: corporate types toward the Function Gate (the Avenue's west
    end, x 6), club-goers round NULL's door, the Outskirts' own people in the Outskirts, everyone else mixed through the streets. Monks are dealt separately (monkShare). */
 const ZONES={functionGate:[6,-12.5],corpFar:70,nullDoor:[50.5,-58.5],clubNear:8,clubFar:34};
 const clamp01=v=>Math.max(0,Math.min(1,v));
 function weightAt(look,x,z,quarter){const f=street[look];if(!f)return 0;const r=f.roles;
  if(quarter==='outskirts')return r.includes('outskirts')?(look.startsWith('npc-outskirts')?6:1.5):r.includes('mixed')?.25:0;
  if(!r.includes('mixed')&&!r.includes('corporate')&&!r.includes('club'))return 0;   // cooks, the vendor, the busker and the Outskirts' poor have their own spots
  const corp=quarter==='avenue'||quarter==null?clamp01(1-(Math.hypot(x-ZONES.functionGate[0],z-ZONES.functionGate[1])-10)/(ZONES.corpFar-10)):0,
   club=clamp01(1-(Math.hypot(x-ZONES.nullDoor[0],z-ZONES.nullDoor[1])-ZONES.clubNear)/(ZONES.clubFar-ZONES.clubNear));
  const m=r.includes('mixed');let w=m?1:0;if(r.includes('corporate'))w+=m?.2+3*corp:.12+4.5*corp;if(r.includes('club'))w+=m?1.2*club:.15+6*club;return w;}   // the specialists (the security contractor, the executive, the two club-goers) most where they belong
 const unit=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;return ((h>>>0)+.5)/4294967296;};
 /* The looks to try for one person at (x,z), best first: a weighted order without repeats, fixed by `key` (their id), so the same person always has the same face. */
 function orderAt(x,z,quarter,key,looks=Object.keys(street)){return looks.map(l=>({l,w:weightAt(l,x,z,quarter)})).filter(o=>o.w>0).map(o=>({l:o.l,k:Math.pow(unit(key+'|'+o.l),1/o.w)})).sort((a,b)=>b.k-a.k).map(o=>o.l);}
 /* Which street figures a quarter downloads (background, as the monks): the quarter's own kinds first, then the mixed crowd, capped per quality so Low downloads fewer files. */
 const QUARTER_KINDS={oldtown:['club'],'far-south':[],avenue:['corporate'],outskirts:['outskirts'],port:[]},SPOTS={oldtown:['cook','vendor','busker'],'far-south':['cook','vendor'],avenue:['cook','busker'],outskirts:[],port:[]};
 const STREET_CAP={low:8,medium:14,high:31,ultra:31},CORE=['npc-casual-f','npc-office-m','npc-security'];   // CORE: always there (the street's standing crew, casts.neochinatown; the private gates' guards, ncz-gates.js)
 function streetFigures(quarter,quality='medium'){const cap=STREET_CAP[quality]??STREET_CAP.medium,set=new Set(CORE),add=l=>{if(set.size<cap)set.add(l);};
  for(const k of quarter?SPOTS[quarter]||[]:['cook','vendor','busker'])pools[k].forEach(l=>set.add(l));   // the cooks, the vendor and the busker have fixed spots: always theirs
  for(const k of quarter?QUARTER_KINDS[quarter]||[]:['corporate','club','outskirts'])[...pools[k]].sort((x,y)=>(street[x].roles.includes('mixed')?1:0)-(street[y].roles.includes('mixed')?1:0)||(street[y].cyber?1:0)-(street[x].cyber?1:0)).forEach(add);   // the quarter's own kinds, the specialists first, then the cyberpunk figures
  [...pools.mixed].sort((x,y)=>(street[y].cyber?1:0)-(street[x].cyber?1:0)||unit('fill|'+x)-unit('fill|'+y)).forEach(add);return [...set];}   // the cyberpunk figures (19 Nov 2026) first in the mixed fill
 /* Dresses a placed street figure in its colour variant (npc-variants.js), chosen from `key` so neighbours differ and a person keeps theirs. */
 function dress(node,look,key,variant){const V=typeof module!=='undefined'&&module.exports?null:root.VoidNPCVariants;if(!V||!street[look])return null;return V.apply(node,look,variant||V.pick(look,key));}
 // NeoChinatown and The Darknet District share one scene; these crew belong to the District.
 const districtCrew=/^crew-(vr|bar|smoke)/;
 // Behind each bar: Meridian's own bartender; elsewhere a local look (they polish and pour with the reach move).
 const staff={meridian:['meridian-bartender'],kepler:['regular-01'],rusthaven:['outlaw-01'],foundry:['fixer-01'],'sol-belt':['regular-01'],vigil:['cyborg-01'],holdfast:['order-militia'],crosspoint:['regular-01']};
 function castFor(location,id){if(id==='crew-bartender')return staff[location]||null;return location==='neochinatown'&&districtCrew.test(id)?casts.district:casts[location]||null;}
 function hash(s){let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h;}
 function clipFor(id){
  if(/smoke/.test(id))return 'smoke';
  if(/crew-vr|patient|-sit/.test(id))return 'sit'; // VR chairs, the couch, cots, stools
  if(/pray|watch/.test(id))return 'watch';
  if(/repair|work/.test(id))return 'work';
  if(/farm/.test(id))return Number(id.replace(/\D/g,''))%2?'work':'watch';
  if(/teach|learn|medic|bar|talk/.test(id))return 'talk';
  return ['idle','talk','watch'][hash(id)%3];
 }
 // Which station activity state plays which clip (Meridian's moving crew).
 const activityClip={sit:'sit',drink:'sit',device:'sit','talk-seated':'sit-talk','sit-down':'sit',stand:'idle',talk:'talk',window:'look',terminal:'typing',browse:'watch','get-drink':'idle',waiting:'idle',idle:'idle',
  serve:'talk',wipe:'wipe',pour:'wipe',shelf:'idle'};
 // One-shot moves played on entering a state: [move, then loop].
 const onceClip={'sit-down':['sit-enter','sit'],stand:['sit-exit','idle'],'get-drink':['interact','idle'],terminal:['interact','typing'],browse:['interact','watch'],pour:['pickup','wipe'],shelf:['interact','idle']};
 // Now and then a figure breaks its loop with a one-off that suits it (a laugh in conversation, a drink and a sway
 // at the bar); only clips the look actually carries are used.
 const variety={talk:['laugh','drink'],idle:['laugh','drink'],watch:['laugh'],'sit-talk':['laugh']};
 const varietyFor=(look,base)=>(variety[base]||[]).filter(c=>(clips[look]||[]).includes(c));
 // A look without a clip falls back to the nearest one it has, then to idle.
 const fallback={look:'watch','sit-talk':'sit','sit-wave':'sit',typing:'watch',wipe:'interact',pickup:'interact'};   // sit-wave: a seated wave falls back to sitting (20 Nov 2026: street figures seated by the made-giver runtime stood up to wave)
 function clipIn(look,want){const have=clips[look]||[];for(let w=want;w;w=fallback[w])if(have.includes(w))return w;return 'idle';}
 // Model definitions to preload for a place, at every quality (the owner, 2026-10-28: no primitive stand-ins on the
 // street). Low quality simply has fewer people (ncz-nightlife.js).
 function models(location,quality,area='all',quarter=null){
  if(!casts[location])return {};
  // area: NeoChinatown's street and the District interior are separate environments; each needs only its own people.
  if(location==='neochinatown'&&area==='street'&&['industrial','industrial-rail'].includes(quarter)){
   const looks=quarter==='industrial'?['communion-tech','fixer-01']:[];
   return Object.fromEntries(looks.map(l=>['crowd:'+l,{src:base+l+'.glb',background:true}]));
  }
  const set=new Set(area==='interior'&&location==='neochinatown'?[]:[...casts[location],...(staff[location]||[])]);if(location==='neochinatown'&&area!=='interior'){monks.forEach(l=>set.add(l));   /* the street's monks (ncz-nightlife.js) */streetFigures(quarter,quality).forEach(l=>set.add(l));}   /* the street people of this quarter (ncz-nightlife.js, ncz-outskirts-life.js, NULL) */if(location==='neochinatown'&&area!=='street')casts.district.forEach(l=>set.add(l));
  // Dedicated food stand figures use their measured apron and seat rigs; do not replace the newer street cast.
  if(location==='neochinatown'&&area!=='interior'){const F=typeof module!=='undefined'?require('./ncz-food-stands.js'):root.VoidFoodStands,stand=F?.STANDS[quarter];if(stand){set.add(stand.look);set.add('fixer-01');}}
  // Background: a figure that isn't downloaded within the scene's few seconds keeps loading and is
  // swapped in when it arrives (asset-pipeline.js), instead of being dropped for the procedural crew.
  // The named residents' own models are loaded with the District's people, so each is there when their spot is filled; if one fails, a look of the place stands in (babylon-renderer.js).
  if(location==='neochinatown'&&area!=='street')for(const n of people()?.NPCS||[])if(n.own&&n.crew&&n.area==='interior'&&clips[n.own])set.add(n.own);
  return Object.fromEntries([...set].map(l=>['crowd:'+l,{src:base+l+'.glb',background:true}]));
 }
 // Looks are dealt round-robin per place so neighbours differ, skipping looks without the clip that spot needs.
 let dealt=new Map();
 const people=()=>typeof module!=='undefined'&&module.exports?require('./district-people.js'):root.VoidDistrictPeople;
 function begin(){dealt=new Map();}
 function pick(location,id,clip=clipFor(id)){const cast=castFor(location,id);if(!cast)return null;const named=people()?.lookFor?.(id);if(named&&clips[named]?.includes(clip))return named;   /* a named District resident keeps one face (district-people.js) */const key=cast===casts.district?'district':location,n=dealt.get(key)||0;dealt.set(key,n+1);for(let i=0;i<cast.length;i++){const look=cast[(n+i)%cast.length];if(clips[look].includes(clip))return look;}return cast[n%cast.length];}

 // Browser side: one controller per figure, playing a clip from its own cloned animation groups.
 const groups=new Set(),controllers=new Set();let made=0;
 const ctrls=new WeakMap();   // the animation controller of each figure, for scripts that move a figure the scene already placed (district-life.js)
 function animate(node,look,clip){const made=animate_(node,look,clip);if(made)ctrls.set(node,made);return made;}
 function animate_(node,look,clip){
  const list=node.metadata?.animationGroups||[];list.forEach(g=>groups.add(g));
  const bones={};for(const t of node.getDescendants(false))for(const b of ['LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftArm','RightArm'])if(t.name.endsWith('mixamorig:'+b)&&t.rotationQuaternion)bones[b]={node:t,rest:t.rotationQuaternion.clone()};
  const speed=.9+(hash(node.name)%20)/100;let current=null,named=clip,walking=false,active=true,culled=false,held=false,heldAt=0,heldFor=0,heldN=0,disposed=false;
  // A figure animates only while its owner wants it to (setActive) AND it is not hidden behind a building or out of view (setCulled, street-sight.js).
  const live=()=>active&&!culled;
  // Clips cross-fade instead of snapping.
  for(const g of list){g.enableBlending=true;g.blendingSpeed=.06;}
  const groupFor=name=>list.find(g=>g.name===name||g.name.endsWith('-'+name))||list.find(g=>g.name.replace(/\.\d{3}$/,'').endsWith('-'+name));   /* Blender names a second clip of the same name walk.001 (Dax's walk): without this she slid along in her idle */
  // Moving crew call this every frame. It must leave a clip that is already playing alone: group names carry
  // the figure's prefix (crowd:look-walk), so compare the group itself, never the bare clip name. Comparing
  // names restarted the clip each frame and froze it on one pose while the figure slid along.
  // Shared actions are bound on first explicit use. Ambient selection still uses the native catalog.
  let requested=null;const unavailable=new Set();
  function loadShared(name){
   const L=root.VoidAnimLibrary,src=L?.clip?.(name),m=/^([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(name);
   if(!src&&!m)return false;
   if(src?.library==='sexyzips'){
    if(!root.VoidNPCPaths?.adultMotionTarget(node.metadata?.character,look))return false;
   }
   if(m&&!clips[m[1]]?.includes(m[2]))return false;
   if(unavailable.has(name))return false;if(requested===name)return true;requested=name;
   root.VoidNPCPaths?.applyAnims(node,look,[name]).then(added=>{
    if(!added.includes(name))unavailable.add(name);if(!disposed&&requested===name){requested=null;if(added.includes(name)&&groupFor(name))play(name);}
   }).catch(()=>{if(requested===name)requested=null;});return true;
  }
  function play(name){
   if(disposed)return;if(perf){perf.wanted=name;return;}if(!groupFor(name)&&loadShared(name))return;requested=null;name=groupFor(name)?name:clipIn(look,name);const next=groupFor(name)||list[0];if(!next)return;named=name;
   if(current===next&&!walking&&!once)return;walking=false;once=null;
   for(const g of list)if(g!==next)g.stop();
   next.start(true,speed,next.from,next.to);next.goToFrame(next.from+(next.to-next.from)*((hash(node.name+name)%100)/100));current=next;held=false;if(!live())next.pause();
  }
  // A one-shot clip (sitting down, standing up, reaching), then `after` (a clip name) loops. Returns its length in
  // seconds, or 0 if the figure lacks it (the caller then just switches clips).
  let once=null;
  function playOnce(name,after){
   if(disposed)return 0;if(perf){if(after)perf.wanted=after;return 0;}
   const g=groupFor(name);if(!g){if(after)play(after);return 0;}
   // Claim the figure first: stopping the previous one-shot fires its end handler, which must not start another clip.
   walking=false;current=g;once=g;held=false;for(const o of list)if(o!==g)o.stop();
   g.start(false,1,g.from,g.to);g.onAnimationGroupEndObservable.addOnce(()=>{if(!disposed&&!node.isDisposed?.()&&once===g){once=null;if(after)play(after);}});
   if(!live())g.pause();return (g.to-g.from)/(g.animatables[0]?.animation?.framePerSecond||g.targetedAnimations[0]?.animation.framePerSecond||15);
  }
  // Walking plays the Quaternius walk loop (CC0). A look without it holds the idle clip's first pose (arms down)
  // and swings its legs and arms from there.
  function walk(time){requested=null;
   if(perf){perf.wanted='walk';return;}if(clipIn(look,'walk')==='walk'){play('walk');return;}
   const B=root.BABYLON;
   if(!walking){const idle=list.find(g=>g.name==='idle'||g.name.endsWith('-idle'))||list[0];for(const g of list)if(g!==idle)g.stop();
    if(idle){idle.start(false,1,idle.from,idle.to);idle.goToFrame(idle.from);idle.pause();}current=null;walking=true;held=false;
    for(const b of Object.values(bones))b.base=b.node.rotationQuaternion.clone();}
   const s=Math.sin(time*5.2),bend=x=>Math.max(0,x)*.55;
   const swing=(b,angle)=>{const k=bones[b];if(k?.base)k.node.rotationQuaternion.copyFrom(k.base.multiply(B.Quaternion.RotationAxis(B.Axis.X,angle)));};
   swing('LeftUpLeg',s*.36);swing('RightUpLeg',-s*.36);swing('LeftLeg',bend(-Math.sin(time*5.2+1.3)));swing('RightLeg',bend(Math.sin(time*5.2+1.3)));swing('LeftArm',-s*.18);swing('RightArm',s*.18);
  }
  /* A clip asked for by a mission line or an animation step (npc-gestures.js): it plays for `seconds` (a one-movement clip once, at most `seconds`), while the scene's own
     calls (play / playOnce / walk) wait; then the clip the scene wanted last (or the one playing before) comes back. Returns the seconds it will take, or 0. */
  let perf=null;
  function perform(name,{seconds=3,once:one=false}={}){requested=null;
   if(disposed)return 0;const g=groupFor(name);if(!g)return 0;const prev=perf?perf.wanted:named;if(perf)clearTimeout(perf.timer);
   walking=false;once=null;held=false;for(const o of list)if(o!==g)o.stop();g.start(!one,1,g.from,g.to);current=g;if(!live())g.pause();
   const len=(g.to-g.from)/(g.targetedAnimations[0]?.animation?.framePerSecond||30),secs=Math.max(.5,Math.min(30,one?Math.min(len,Math.max(seconds,len)):seconds));
   const me={clip:name,wanted:prev,until:performance.now()+secs*1000};me.timer=setTimeout(()=>{if(perf!==me)return;perf=null;if(disposed||node.isDisposed?.())return;current=null;const w=me.wanted||'idle';if(w==='walk')walk(0);else play(w);},secs*1000);perf=me;return secs;}
  function gate(){held=false;if(!live()){for(const g of list)g.pause();}else if(current)current.play(current.loopAnimation);}
  function setActive(value){if(disposed||active===value)return;const was=live();active=value;if(was!==live())gate();}
  function setCulled(value){value=!!value;if(disposed||culled===value)return;const was=live();culled=value;if(was!==live())gate();}
  // Far-away figures (street-sight.js): lod(n, seconds since the last call) once a frame. With n>1 the playing loop is held and moved on by hand every nth frame,
  // at the same speed, so the figure costs 1/n of the animation work. One-off moves, the hand-swung walk and paused figures are left alone; lod(1) hands the clip back.
  function lod(n,dt){
   if(disposed)return;
   if(!(n>1)||!live()||!current||once||walking||perf){if(held){held=false;if(live()&&current)current.play(current.loopAnimation);}return;}
   if(!held){const a=current.animatables?.[0];if(!a)return;held=true;heldAt=a.masterFrame;heldFor=0;heldN=serial%n;current.pause();}
   heldFor+=dt;if(++heldN%n)return;
   const span=current.to-current.from;if(!(span>0))return;const fps=current.targetedAnimations[0]?.animation.framePerSecond||30;
   heldAt=current.from+(((heldAt-current.from+heldFor*fps*(current.speedRatio??speed))%span)+span)%span;heldFor=0;current.goToFrame(heldAt);
  }
  function dispose(){if(disposed)return;disposed=true;once=null;if(perf){clearTimeout(perf.timer);perf=null;}for(const g of list){groups.delete(g);g.stop();}controllers.delete(api);}
  const serial=made++,api={play,playOnce,walk,look,node,setWalkRate(rate){if(current&&named==='walk'&&!perf&&!once)current.speedRatio=rate;},setActive,setCulled,lod,dispose,has:name=>clipIn(look,name)===name,perform,get performing(){return perf?perf.clip:null;},get busy(){return !!once||!!perf;},get clip(){return named;},get active(){return active;},get culled(){return culled;},get held(){return held;}};
  controllers.add(api);node.onDisposeObservable?.addOnce(dispose);play(clip);return api;
 }
 function release(){for(const c of [...controllers])c.dispose();groups.clear();}

 // Rotate in each joint's parent space so reflected glTF roots and different rest poses work.
 const point=n=>n.computeWorldMatrix(true).getTranslation();
 function aim(joint,tip,target){
  const B=root.BABYLON,inv=joint.parent.computeWorldMatrix(true).clone().invert(),local=p=>B.Vector3.TransformCoordinates(p,inv).subtract(joint.position).normalize();
  const from=local(point(tip)),to=local(target),axis=B.Vector3.Cross(from,to),s=axis.length();
  if(s<.00001)return;
  const q=B.Quaternion.RotationAxis(axis.scale(1/s),Math.atan2(s,B.Vector3.Dot(from,to)));
  joint.rotationQuaternion.copyFrom(q.multiply(joint.rotationQuaternion));
 }
 function reachHand(arm,goal,heading){
   const [upper,lower,hand]=arm,shoulder=point(upper),elbow=point(lower),wrist=point(hand);
   const toward=goal.subtract(shoulder),distance=toward.length(),axis=toward.normalize();
   const upperLength=elbow.subtract(shoulder).length(),lowerLength=wrist.subtract(elbow).length();
   const reach=Math.max(.001,Math.abs(upperLength-lowerLength)+.001,Math.min(distance,upperLength+lowerLength-.001));
   const along=(upperLength**2-lowerLength**2+reach**2)/(2*reach);
   const back=new root.BABYLON.Vector3(-Math.sin(heading),-.6,-Math.cos(heading));
   const bend=back.subtract(axis.scale(root.BABYLON.Vector3.Dot(axis,back))).normalize();
   const targetElbow=shoulder.add(axis.scale(along)).add(bend.scale(Math.sqrt(Math.max(0,upperLength**2-along**2))));
   aim(upper,lower,targetElbow);aim(lower,hand,goal);

 }
 const api={reachHand,registerPublishedModel,casts,staff,clips,prepared,FLOOR,FLOOR_MOVES,monks,robots,robotLook,robotModel,street,pools,replaced,swap,weightAt,orderAt,streetFigures,dress,STREET_CLIPS,ZONES,STREET_CAP,SPOTS,castFor,clipFor,activityClip,onceClip,clipIn,models,begin,pick,animate,controller:node=>ctrls.get(node)||null,figures:()=>controllers,release,variety,varietyFor};
 if(typeof module!=='undefined')module.exports=api;else root.VoidCrowd=api;
})(globalThis);
