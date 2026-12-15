/* Runtime-independent graph operations shared with the private encounter playtest. */
(function(root){
 'use strict';
 const kinds=Object.freeze({
  trigger:'Event',move:'NPC movement',item:'Item',choice:'Dialogue and choices',cast:'Cast conversation',
  animation:'Animation',location:'Location and access',end:'Cleanup'
 });

 function positionSection(host,index){return 'pose_'+host.replaceAll('-','_')+'_'+index;}
 function positionForSection(graph,section){
  if(!section?.startsWith('pose_'))return;
  for(const node of graph.nodes||[])if(node.gathering)for(const host of Object.keys(node.gathering.hosts||{})){
   const index=node.gathering.positions.findIndex((_,i)=>positionSection(host,i)===section);
   if(index>=0)return {node,host,index};
  }
 }
 function dialogueSections(graph){
  const result={opening:[],remaining:[],wait:[],free:[],be_kade:[]};
  for(const node of Array.isArray(graph.nodes)?graph.nodes:[])if(Array.isArray(node?.gathering?.positions)){
   for(const actor of Object.keys(node.gathering.hosts||{})){
    node.gathering.positions.forEach((_,i)=>{result[positionSection(actor,i)]=[];});
   }
  }
  let after=graph.decisionAfter==='before';
  for(const row of graph.dialogue||[]){
   const pose=row.id.match(/^(pose_[a-z0-9_]+_\d+)_/);
   if(pose&&result[pose[1]])result[pose[1]].push(row);
   else if(row.id.startsWith('lace_arrival_')){
    result[after?'remaining':'opening'].push(row);
    if(row.id===graph.decisionAfter)after=true;
   }else{
    const key=['wait','free','be_kade'].find(k=>row.id.startsWith('lace_'+k+'_'));
    if(key)result[key].push(row);
    else if(graph.cast&&!row.id.startsWith('branch_')&&!pose)result.opening.push(row);
   }
  }
  return result;
 }
 // A random reply belongs to the position of its parent. Its generated ID
 // has no actor or position information. Keep the original IDs for voice reuse.
 function positionAudit(graph,section){
  const pose=positionForSection(graph,section);
  if(!pose)return;
  const pair=pose.node.gathering.positions[pose.index],rows=dialogueSections(graph)[section]||[];
  const byId=new Map(graph.dialogue.map(row=>[row.id,row])),ids=[],issues=[],seen=new Set();
  function visit(id){
   const row=byId.get(id);
   if(!row){issues.push(id+' · missing action');return;}
   if(seen.has(id))return;
   seen.add(id);ids.push(id);
   if(row.speaker&&row.speaker!==pose.host)issues.push(id+' · check speaker '+row.speaker);
   const rec=row.recording;
   if(rec){
    if(rec.who!==row.speaker)issues.push(id+' · recorded speaker differs');
    if(rec.text!==row.text)issues.push(id+' · check edited take');
   }else if(row.text?.trim())issues.push(id+' · check for a library take');
   for(const child of row.branches||[])for(const key of child.actions||[])visit(key);
  }
  rows.forEach(row=>visit(row.id));
  if(!rows.length)issues.push('No position-specific lines');
  if(!pair.hostMotion||!pair.playerMotion)issues.push('Missing paired motion');
  return {host:pose.host,hostMotion:pair.hostMotion,playerMotion:pair.playerMotion,ids,issues};
 }
 const startTriggers={interval:'Nearby percentage roll',near:'Walking near an NPC',place:'Entering a place',leave:'Leaving a place','pod-exit':'Exiting a Sleeping Pod',
  'after-mission':'After a mission is completed','game-time':'After in-game time following a mission',flag:'A story flag is set'};
 const isVisitTrigger=kind=>['near','place','leave','pod-exit'].includes(kind);
 const isRepeat=row=>!!((row?.repeatSpeech&&row.text?.trim())||(row?.repeatAnimation&&row.animation));
 function playlist(rows,repeatAll=false){
  const selected=rows.filter(isRepeat);
  if(!selected.length)return repeatAll?{before:[],cycle:rows,after:[]}:{before:rows,cycle:[],after:[]};
  const first=rows.indexOf(selected.find(row=>row.playlistStart)||selected[0]);
  const last=rows.indexOf(selected.find(row=>row.playlistEnd)||selected.at(-1));
  return {before:rows.slice(0,first),cycle:rows.slice(first,last+1),after:rows.slice(last+1)};
 }
 const completionOptions=[
  ['reroll','Roll chance again'],
  ['replay','Replay the preceding action and roll again'],
  ['next','Continue to the next action'],
  ['start','Return to the beginning of the main playlist'],
  ['action','Return to a selected main action']
 ];
 function playlistSegments(rows){
  const legacy=playlist(rows.filter(row=>!row.mainPlaylist)).cycle;
  const groups=new Map(),segments=[];
  for(const row of rows){
   const key=row.mainPlaylist||(legacy.includes(row)?'legacy':'');
   if(!key){segments.push({rows:[row],passes:1});continue;}
   if(!groups.has(key)){
    const segment={key,rows:[],passes:key==='legacy'?0:row.mainPasses,chance:row.mainContinueChance,legacy:key==='legacy'};
    segments.push(segment);groups.set(key,segment);
   }
   groups.get(key).rows.push(row);
  }
  return segments;
 }

 async function runPlaylist(rows,byId,{signal,play,pause,random=Math.random,observe=()=>{},scope=(_kind,_item,_signal,work)=>work(),repeat=(parent,_,run)=>run(parent),previewTarget,startTarget}){
  const restart=Symbol('legacy main restart');
  let segments=previewTarget?.segment?[previewTarget.segment]:playlistSegments(rows);
  function pathToBranch(items,branch){
   for(const row of items)for(const child of row.branches||[]){
    const entry={row,branch:child};
    if(child===branch)return [entry];
    const tail=pathToBranch(child.actions.map(id=>byId.get(id)),branch);
    if(tail)return [entry,...tail];
   }
  }
  if(startTarget?.segment){
   const index=segments.findIndex(segment=>segment.key===startTarget.segment.key);
   if(index<0)throw Error('The selected main playlist is no longer in this section.');
   segments=segments.slice(index);
  }
  const entry=startTarget?.branch?pathToBranch(segments.flatMap(segment=>segment.rows),startTarget.branch):[];
  if(!entry)throw Error('The selected chance playlist is no longer in this section.');
  let legacyActive=segments.some(segment=>segment.legacy);
  async function actions(items,signal,main,legacyReturn,marked=null){
   const next=index=>{
    while(index<items.length&&marked&&!marked.has(items[index]))index++;
    return index;
   };
   const first=entry.length?items.indexOf(entry[0].row):next(0);
   if(first<0)return;
   for(let index=first;index<items.length;){
    signal.throwIfAborted();
    const row=items[index];
    let forced=entry[0]?.row===row?entry.shift().branch:null;
    if(!forced){observe({type:'action',row});await scope('line',row,signal,()=>play(row,signal,marked?.has(row)===true));}
    let target=next(index+1);
    for(;;){
     signal.throwIfAborted();
     if(!row.branches?.length)break;
     const roll=forced?null:random(),branch=forced||chooseBranch(row,roll);
     forced=null;if(roll!==null)observe({type:'roll',row,roll,branch});
     if(!branch)break;
     const child=branchPlaylist(branch,byId);
     const complete=await scope('chance',branch,signal,()=>sequence(child,branch.passes??1,signal,true,false,legacyReturn));
     if(!complete)break;
     const mode=branch.completion;
     if(mode===undefined&&legacyReturn)throw restart;
     if(mode==='reroll'){
      observe({type:'return',row,mode,target:row});
      await pause(250,signal);
      continue;
     }
     if(mode==='replay')target=index;
     if(mode==='start'&&main)target=0;
     if(mode==='action'&&main){
      const found=items.findIndex(item=>item.id===branch.returnAction);
      if(found>=0)target=found;
     }
     observe({type:'return',row,mode:mode||'next',target:items[target]});
     if(target<=index)await pause(250,signal);
     break;
    }
    index=target;
   }
  }
  async function sequence({before,cycle,after},passes,signal,child,legacy=false,legacyReturn=legacy,chance){
   await actions(before,signal,!child,legacyReturn);
   if(cycle.length&&(!entry.length||cycle.includes(entry[0].row))){
    const result=await repeat(signal,{child,show:passes!==1||!child},async local=>{
     const marked=new Set(cycle.filter(isRepeat));
     for(let pass=0;passes===0||pass<passes;pass++){
      local.throwIfAborted();
      const partial=(legacy||child)&&pass>0&&marked.size>0;
      try{await actions(cycle,local,!child,legacyReturn,partial?marked:null);}
      catch(error){
       if(child||!legacy||error!==restart)throw error;
       observe({type:'return',mode:'start',target:cycle[0]});
      }
      if(chance!==undefined){
       local.throwIfAborted();
       const roll=random(),continued=chance===100||roll*100<chance;
       observe({type:'continue-roll',roll,chance,continued,row:cycle[cycle.length-1]});
       if(continued)break;
      }
      if(passes===0||pass+1<passes)await pause(250,local);
     }
    });
    if(result===false&&child)return false;
   }
   await actions(after,signal,!child,legacyReturn);
   return true;
  }
  if(previewTarget?.branch){
   const branch=previewTarget.branch;
   return scope('chance',branch,signal,()=>sequence(branchPlaylist(branch,byId),branch.passes??1,signal,true));
  }
  let jumpToLegacy=false;
  for(const segment of segments){
   if(entry.length&&!segment.rows.includes(entry[0].row))continue;
   if(jumpToLegacy&&!segment.legacy)continue;
   jumpToLegacy=false;
   if(segment.key){
    await scope('main',segment,signal,()=>sequence({before:[],cycle:segment.rows,after:[]},segment.passes,signal,false,segment.legacy,segment.legacy,segment.chance));
    if(segment.legacy)legacyActive=false;
   }else{
    try{await actions(segment.rows,signal,false,legacyActive);}
    catch(error){if(error!==restart)throw error;jumpToLegacy=true;
     observe({type:'return',mode:'start',target:segments.find(part=>part.legacy)?.rows[0]});
    }
   }
  }
 }

 function branchPlaylist(branch,byId){
  const rows=branch.actions.map(id=>byId.get(id));
  if(branch.startAction===undefined&&branch.endAction===undefined)return playlist(rows,(branch.passes??1)!==1);
  const first=branch.startAction===undefined?0:branch.actions.indexOf(branch.startAction);
  const last=branch.endAction===undefined?rows.length-1:branch.actions.indexOf(branch.endAction);
  return {before:[],cycle:rows.slice(first,last+1),after:[]};
 }
 function chooseBranch(row,roll=Math.random()){
  let limit=0;
  const percent=Math.min(roll,1-Number.EPSILON)*100;
  for(const branch of row.branches||[]){
   limit+=branch.chance;
   if(percent<limit)return branch;
  }
  return null;
 }
 function dialogueProblems(graph){
  const errors=[],rows=graph.dialogue??[],seen=new Set();
  if(!Array.isArray(rows)||rows.length>200||rows.some(row=>typeof row?.id!=='string'||typeof row.text!=='string'))return ['Use up to 200 valid dialogue actions.'];
  const ids=new Set(rows.map(row=>row.id));
  if(ids.size!==rows.length)errors.push('Each dialogue action needs a distinct ID.');
  const byId=new Map(rows.map(row=>[row.id,row]));
  function checkBounds(group){
   const first=group.filter(row=>row.playlistStart),last=group.filter(row=>row.playlistEnd);
   if(first.length>1||last.length>1||first.length&&last.length&&group.indexOf(first[0])>group.indexOf(last[0]))
    errors.push('Choose a first repeated action that precedes the last one in each playlist.');
  }
  const sections=Object.values(dialogueSections(graph));
  const mainGroups=new Map(),mainByRow=new Map();
  for(const group of sections){
   checkBounds(group);
   for(const segment of playlistSegments(group)){
    if(!segment.key)continue;
    for(const row of segment.rows)mainByRow.set(row.id,segment.rows);
    if(segment.legacy)continue;
    if(mainGroups.has(segment.key)||segment.rows.some(row=>row.mainPasses!==segment.passes||row.mainContinueChance!==segment.chance))
     errors.push('Keep playlist members in one conversation section with matching passes.');
    mainGroups.set(segment.key,segment);
   }
  }
  for(const row of rows){
   if((row.mainPlaylist!==undefined||row.mainPasses!==undefined)&&(!mainByRow.has(row.id)||typeof row.mainPlaylist!=='string'||!/^main_[a-z0-9]{1,59}$/.test(row.mainPlaylist)||!Number.isInteger(row.mainPasses)||row.mainPasses<0||row.mainPasses>100))
    errors.push('Choose a valid main playlist and 0 to 100 passes for '+row.id+'.');
   if(row.mainContinueChance!==undefined&&(!row.mainPlaylist||row.mainPasses!==0||!Number.isFinite(row.mainContinueChance)||row.mainContinueChance<0||row.mainContinueChance>100))
    errors.push('Choose a continuation chance from 0% to 100% for '+row.id+'.');
   if((row.playlistStart||row.playlistEnd)&&!isRepeat(row))errors.push('Select speech or animation to repeat on '+row.id+'.');
   if(!row.branches)continue;
   if(!Array.isArray(row.branches)||!sections.some(group=>group.includes(row))&&!/^(lace_(arrival|free|be_kade|wait)|branch)_/.test(row.id)){
    errors.push('Branches must start from conversation actions.');continue;
   }
   let total=0;
   for(const branch of row.branches){
    if(!Number.isFinite(branch?.chance)||branch.chance<0||branch.chance>100||!Array.isArray(branch.actions)||!branch.actions.length){
     errors.push('Give each branch at '+row.id+' a percentage and at least one action.');continue;
    }
    if(branch.passes!==undefined&&(!Number.isInteger(branch.passes)||branch.passes<0||branch.passes>100))errors.push('Use 0 to 100 passes for a branch playlist.');
    if(branch.completion!==undefined&&!completionOptions.some(([mode])=>mode===branch.completion))
     errors.push('Choose a completion behavior on '+row.id+'.');
    if(branch.completion==='start'&&!mainByRow.has(row.id))errors.push('Choose a main playlist for the branch return on '+row.id+'.');
    if(branch.completion==='action'&&!mainByRow.get(row.id)?.some(target=>target.id===branch.returnAction))
     errors.push('Choose a return action in the same main playlist on '+row.id+'.');
    const first=branch.actions.indexOf(branch.startAction===undefined?branch.actions[0]:branch.startAction);
    const last=branch.actions.indexOf(branch.endAction===undefined?branch.actions.at(-1):branch.endAction);
    if(first<0||last<first)errors.push('Choose starting and ending actions in order within the chance playlist on '+row.id+'.');
    checkBounds(branch.actions.map(id=>byId.get(id)).filter(Boolean));
    total+=branch.chance;
    for(const id of branch.actions){
     if(typeof id!=='string'||!id.startsWith('branch_')||!ids.has(id)||seen.has(id))errors.push('Invalid or shared branch action on '+row.id+'.');
     seen.add(id);
    }
   }
   if(total>100+1e-9)errors.push('Branch chances on '+row.id+' must total 100% or less.');
  }
  const reachable=new Set();
  function visit(row){
   if(!row||reachable.has(row.id))return;
   reachable.add(row.id);
   if(Array.isArray(row.branches))for(const branch of row.branches)if(Array.isArray(branch?.actions))for(const id of branch.actions)visit(byId.get(id));
  }
  rows.filter(row=>!row.id.startsWith('branch_')).forEach(visit);
  if(rows.some(row=>!reachable.has(row.id)))errors.push('A branch playlist has no reachable parent.');
  return errors;
 }
 const validAnimationSpeed=speed=>Number.isFinite(speed)&&speed>0;
 function animationSpeedProblems(graph){
  const rows=Array.isArray(graph?.dialogue)?graph.dialogue:[];
  const saved=Array.isArray(graph?.savedActions)?graph.savedActions.flat():[];
  return [...rows,...saved].filter(row=>row?.animationSpeed!==undefined&&!validAnimationSpeed(row.animationSpeed))
   .map(row=>'Enter a playback speed greater than 0 for '+row.id+'.');
 }
 function spokenText(text){
  const voices=root.VoidNPCVoices||(typeof module==='object'&&module.exports?require('./npc-voices.js'):null);
  return (voices?.strip(text)??text??'').trim();
 }
 function lineSeconds(row,clipSeconds=()=>undefined,replay=false){
  const text=(!replay||row.repeatSpeech)&&spokenText(row.text);
  const animation=(!replay||row.repeatAnimation)&&row.animation;
  const speech=text?(row.recording?.duration||Math.max(1.5,text.length*.055)):0;
  const clip=animation?(row.animationSeconds??clipSeconds(row)):0;
  return {seconds:(text||animation||row.soundCues?.length?row.delay||0:0)+Math.max(speech,(clip||0)/(validAnimationSpeed(row.animationSpeed)?row.animationSpeed:1)),
   unknown:!!animation&&!Number.isFinite(clip),variable:!!row.branches?.some(branch=>branch.chance>0)};
 }
 function timing(sequence,passes=1,clipSeconds,partial=false,chance){
  const total={seconds:0,unknown:false,variable:false,loop:passes===0&&sequence.cycle.length>0&&!chance};
  const repeatOnly=partial&&sequence.cycle.some(isRepeat);
  function add(rows,replay,multiplier){
   for(const row of rows){
    if(!row||(replay&&repeatOnly&&!isRepeat(row)))continue;
    const t=lineSeconds(row,clipSeconds,replay&&repeatOnly);
    total.seconds+=t.seconds*multiplier;total.unknown||=t.unknown;total.variable||=t.variable;
   }
  }
  add(sequence.before,false,1);add(sequence.cycle,false,1);
  if(passes!==1&&sequence.cycle.length&&chance>0&&chance<100)total.variable=true;
  if(passes>1&&sequence.cycle.length){
   if(!chance){add(sequence.cycle,true,passes-1);total.seconds+=(passes-1)*.25;}
  }
  add(sequence.after,false,1);return total;
 }
 const soundPath=/^assets\/audio\/[A-Za-z0-9_/-]+\.(ogg|mp3|wav|m4a|webm)$/;
 const importedSoundHash=src=>typeof src==='string'?/^imported:([a-f0-9]{64})$/.exec(src)?.[1]:undefined;
 function soundCueProblem(cue){
  if(typeof cue?.src!=='string'||(!soundPath.test(cue.src)&&!importedSoundHash(cue.src)))return 'Choose a packaged sound or import a local file.';
  if(!['start','end'].includes(cue.when))return 'Choose Start or End for the cue moment.';
  if(!Number.isFinite(cue.offset)||cue.offset<0||cue.offset>3600)return 'Set the offset to 0–3600 seconds.';
  if(!Number.isFinite(cue.volume)||cue.volume<0||cue.volume>1)return 'Set Volume to 0–1 (1 is full volume).';
  if(typeof cue.loop!=='boolean')return 'Choose whether to loop the sound.';
  if(cue.loop&&(!['scope','encounter','seconds'].includes(cue.stop)||(cue.when==='end'&&cue.stop!=='seconds')))return 'Choose when the loop stops. End cues require a set duration.';
  if(cue.loop&&cue.stop==='seconds'&&(!Number.isFinite(cue.seconds)||cue.seconds<=0||cue.seconds>3600))return 'Set a loop duration greater than 0 and at most 3600 seconds.';
  return '';
 }
 const validSound=cue=>!soundCueProblem(cue);
 function soundLists(graph){
  const rows=[...(Array.isArray(graph.dialogue)?graph.dialogue:[]),...(Array.isArray(graph.savedActions)?graph.savedActions.flat():[])];
  return [graph.soundCues,...Object.values(graph.sectionSounds||{}),...Object.values(graph.playlistSounds||{}),
   ...(Array.isArray(graph.nodes)?graph.nodes:[]).map(node=>node?.soundCues),
   ...rows.flatMap(row=>[row?.soundCues,...(Array.isArray(row?.branches)?row.branches:[]).map(branch=>branch?.soundCues)])].filter(list=>list!==undefined);
 }
 function soundListProblems(list){
  return Array.isArray(list)?list.flatMap((cue,index)=>{
   const problem=soundCueProblem(cue);
   const name=cue?.name||(typeof cue?.src==='string'?cue.src.split('/').at(-1):'');
   return problem?['Sound effect '+(index+1)+(name?' ('+name+')':'')+'. '+problem]:[];
  }):['Choose a list of sound effects.'];
 }
 const soundProblems=graph=>soundLists(graph||{}).flatMap(soundListProblems);
 function previewSoundProblems(graph,key,rows,byId,target){
  const lists=[],seen=new Set();
  const add=cues=>{if(cues!==undefined)lists.push(cues);};
  function visit(actions){
   for(const row of actions){
    if(!row||seen.has(row))continue;
    seen.add(row);add(row.soundCues);
    for(const branch of row.branches||[])if(branch.chance>0)visitBranch(branch);
   }
  }
  function visitBranch(branch){
   add(branch.soundCues);
   const {before,cycle,after}=branchPlaylist(branch,byId);visit([...before,...cycle,...after]);
  }
  if(target?.branch)visitBranch(target.branch);
  else{
   if(!target)add(graph.sectionSounds?.[key]);
   for(const segment of target?.segment?[target.segment]:playlistSegments(rows)){
    if(segment.key)add(graph.playlistSounds?.[key+':'+segment.key]);
    visit(segment.rows);
   }
  }
  return lists.flatMap(soundListProblems);
 }
 function playSound(cue,done,draft=true,source){
  const studio=root.VoidSoundStudio;
  if(!studio)return null;
  const hash=importedSoundHash(cue.src),imports=root.VoidVoiceImports;
  if(hash&&!imports)return null;
  const options={loop:cue.loop,done,source};
  if(hash){
   if(draft)options.blob=()=>imports.getData(hash).then(data=>new Blob([data],{type:cue.type||'application/octet-stream'}));
   else options.url=imports.url(hash);
  }
  return studio.player(studio.asset('',cue.src,'','Mission effects'),'effects',cue.volume,options);
 }
 function soundTimeline(play=playSound,timers=root){
  const pending=new Set(),active=new Map();
  let closed=false,finished=false;
  function schedule(seconds,work){
   if(closed)return null;
   if(!seconds){work();return null;}
   const id=timers.setTimeout(()=>{pending.delete(id);if(!closed)work();},seconds*1000);
   pending.add(id);return id;
  }
  function clear(id){if(id!==null){timers.clearTimeout(id);pending.delete(id);}}
  function stop(player){const item=active.get(player);clear(item?.timer??null);
   if(item?.arm)player.media?.removeEventListener('playing',item.arm);active.delete(player);player.dispose();}
  function fire(cue,owner){
   if((owner.ended&&cue.loop&&cue.stop==='scope')||(finished&&cue.loop&&cue.stop==='encounter'))return;
   for(const source of active.keys())if(source.ended)stop(source);
   let player;
   try{player=play(cue,()=>{clear(active.get(player)?.timer??null);active.delete(player);},owner.source);}catch{ return; }
   if(!player)return;
   const item={owner,cue,timer:null};active.set(player,item);
   if(cue.loop&&cue.stop==='seconds'){
    item.arm=()=>{if(active.has(player))item.timer=schedule(cue.seconds,()=>stop(player));};
    if(player.media?.paused)player.media.addEventListener('playing',item.arm,{once:true});else item.arm();
   }
  }
  function open(cues,source){
   const list=(cues||[]).filter(validSound),owner={ended:false,source};
   const starts=list.filter(cue=>cue.when==='start').map(cue=>schedule(cue.offset,()=>fire(cue,owner)));
   return (complete=true)=>{
    if(owner.ended)return;
    owner.ended=true;starts.forEach(clear);
    for(const [player,item] of active)if(item.owner===owner&&item.cue.loop&&item.cue.stop==='scope')stop(player);
    if(complete)for(const cue of list.filter(cue=>cue.when==='end'))schedule(cue.offset,()=>fire(cue,owner));
   };
  }
  return {open,finish(){finished=true;for(const [player,item] of active)if(item.cue.loop&&item.cue.stop==='encounter')stop(player);},
   dispose(){closed=true;for(const id of pending)clear(id);for(const player of active.keys())stop(player);}};
 }
 async function withSounds(timeline,cues,signal,work,source){
  if(!timeline||!cues?.length)return work();
  signal.throwIfAborted();
  const end=timeline.open(cues,source);
  try{const result=await work();end(!signal.aborted);return result;}
  finally{end(false);}
 }
 function soundsFor(graph,section,kind,item){
  return kind==='main'?graph.playlistSounds?.[section+':'+item.key]:item.soundCues;
 }
 const coastal=typeof module!=='undefined'&&module.exports?require('./quay-location-maps.js'):root.VoidQuayLocationMaps;
 const castLocations={sacramento:'NeoChinatown street','darknet-district':'The Darknet District','planet-low-quay':'Low Quay',...coastal?.names};
 function matchesScene(at,location){
  if((at.scene||'sacramento')==='sacramento')return location?.area==='street'&&location.quarter===at.quarter;
  if(at.scene==='darknet-district')return location?.id==='neochinatown'&&location.area==='interior';
  return Object.hasOwn(castLocations,at.scene)&&location?.id===at.scene;
 }
 const npcId=value=>typeof value==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(value);
 // Graph nodes store the exact action IDs that play together in each alternate exchange.
 function editCastExchanges(graph,id,replacement){
  if(!graph.cast||!id)return;
  for(const node of graph.nodes){
   const g=node.gathering;
   const lists=[node.exchanges,node.visit?.waitExchanges,g?.introExchanges,g?.positionExchanges,
    ...Object.values(g?.hosts||{}),...(g?.positions||[]).map(p=>p.reactions)];
   for(const options of lists){
    if(!options)continue;
    for(let i=options.length-1;i>=0;i--){
     const group=options[i];
     for(let j=group.length-1;j>=0;j--)if(group[j]===id)group.splice(j,1,...replacement);
     if(!group.length&&options.length>1)options.splice(i,1);
    }
   }
  }
 }
 function castExchange(graph,node,random=Math.random){
  const options=node.exchanges;
  if(!options.length)return [];
  const ids=options[Math.min(options.length-1,Math.floor(random()*options.length))];
  const rows=new Map(graph.dialogue.map(row=>[row.id,row]));
  return ids.map(id=>rows.get(id));
 }
 function castProblems(graph,publishing=false){
  if(graph?.cast===undefined)return [];
  if(!Array.isArray(graph.cast))return ['Choose a valid cast.'];
  const errors=[],ids=new Set();
  if(publishing&&graph.previewOnly)errors.push('This encounter is available for private playtests only.');
  if(!Object.hasOwn(castLocations,graph.playtest?.scene))errors.push('Choose an encounter location.');
  for(const actor of graph.cast){
   if(!npcId(actor?.id)||ids.has(actor.id)){errors.push('Give each cast member a unique NPC ID using lowercase letters, numbers or hyphens.');continue;}
   ids.add(actor.id);
   if(typeof actor.name!=='string'||!actor.name.trim()||actor.name.length>60)errors.push('Enter a name for '+actor.id+'.');
   if(actor.localAsset?!/^enc-glb-[a-f0-9-]{36}$/.test(actor.localAsset)||!!actor.model:!npcId(actor.model))
    errors.push('Choose a game model or import a GLB for '+actor.id+'.');
   if(actor.idle!==undefined&&(typeof actor.idle!=='string'||actor.idle.length>100))errors.push('Check the idle animation for '+actor.id+'.');
   if(publishing&&actor.localAsset)errors.push('Choose a game model for '+actor.id+' before publishing. Imported GLBs are stored in this browser.');
   if(!['x','y','z','yaw','scale'].every(key=>Number.isFinite(actor[key]))||actor.scale<.1||actor.scale>5||
    Math.max(Math.abs(actor.x),Math.abs(actor.y),Math.abs(actor.z))>100000||Math.abs(actor.yaw)>100)
    errors.push('Check placement and scale for '+actor.id+'.');
  }
  if(Array.isArray(graph.dialogue))for(const row of graph.dialogue){
   if(row?.animation&&!ids.has(row.speaker))errors.push('Choose a cast member for animation '+row.id+'.');
  }
  if(Array.isArray(graph.nodes))for(const node of graph.nodes){
   if(node?.kind==='cast'&&node.speaker&&!ids.has(node.speaker))errors.push('Choose a cast member for '+node.id+'.');
   if(node?.kind==='cast'&&(node.visit||node.gathering||node.host)){
    const validExchange=options=>Array.isArray(options)&&options.length>0&&options.every(group=>
     Array.isArray(group)&&group.length>0&&group.every(id=>graph.dialogue?.some(row=>row.id===id&&ids.has(row.speaker))));
    if(node.host&&!ids.has(node.host))errors.push('Choose a cast member for the apartment conversation.');
    const visit=node.visit;
    if(visit&&(!npcId(visit.door)||!Number.isInteger(visit.slot)||visit.slot<0||
     !Number.isFinite(visit.resumeDistance)||!Number.isFinite(visit.waitDistance)||
     visit.resumeDistance<=0||visit.waitDistance<=visit.resumeDistance||
     !Number.isFinite(visit.reminderSeconds)||visit.reminderSeconds<1||!validExchange(visit.waitExchanges)))
     errors.push('Choose a valid apartment, following distances and waiting dialogue.');
    const gathering=node.gathering;
    const watcher=gathering?.spectator;
    if(watcher){
     if(!Number.isFinite(watcher.minSeconds)||watcher.minSeconds<1||!Number.isFinite(watcher.maxSeconds)||
        watcher.maxSeconds<watcher.minSeconds||!Number.isFinite(watcher.flirtPercent)||watcher.flirtPercent<0||watcher.flirtPercent>100)
      errors.push('Check spectator pause lengths and probability.');
     for(const id of Object.keys(gathering.hosts||{})){
      const p=watcher.playlists?.[id];
      if(![p?.flirt,p?.comedy].every(pool=>Array.isArray(pool)&&pool.length&&pool.every(row=>row?.speaker===id&&typeof row.text==='string'&&row.text.trim())))
       errors.push('Choose spectator lines spoken by '+id+'.');
     }
    }
    if(gathering&&(!Array.isArray(gathering.positions)||gathering.positions.length!==2||
     !gathering.positions.every(p=>p&&[p.name,p.hostMotion,p.playerMotion].every(s=>typeof s==='string'&&s.trim()))||
     !gathering.hosts||![1,2].includes(Object.keys(gathering.hosts).length)||
     !Object.entries(gathering.hosts).every(([id,options])=>ids.has(id)&&validExchange(options))||
     !validExchange(gathering.positionExchanges)||gathering.introExchanges&&!validExchange(gathering.introExchanges)||
     gathering.positions.some(p=>p.reactions&&!validExchange(p.reactions))))errors.push('Choose one or two hosts and valid dialogue playlists.');
   }
   if(node?.kind==='cast'&&node.exchanges!==undefined){
    const rows=new Map((Array.isArray(graph.dialogue)?graph.dialogue:[]).map(row=>[row?.id,row]));
    if(!Array.isArray(node.exchanges)||!node.exchanges.length||node.exchanges.some(exchange=>!Array.isArray(exchange)||!exchange.length||exchange.some(id=>!ids.has(rows.get(id)?.speaker))))
     errors.push('Choose valid dialogue actions for each exchange in '+node.id+'.');
   }
  }
  return errors;
 }
 async function castAsset(key,file){
  const db=await new Promise((resolve,reject)=>{
   const request=root.indexedDB.open('void-chance-cast',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('models');
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error);
  });
  try{return await new Promise((resolve,reject)=>{
   const tx=db.transaction('models',file?'readwrite':'readonly'),store=tx.objectStore('models');
   const request=file?store.put(file,key):store.get(key);
   tx.oncomplete=()=>resolve(request.result);
   tx.onerror=tx.onabort=()=>reject(tx.error||Error('Could not access the imported GLB.'));
  });}finally{db.close();}
 }
 function validate(encounter,{sounds=true}={}){
  const errors=[...dialogueProblems(encounter||{}),...animationSpeedProblems(encounter),...castProblems(encounter),...(sounds?soundProblems(encounter):[])],nodes=encounter?.nodes;
  const {afterEncounter,afterOutcome}=encounter?.conditions||{};
  if((afterEncounter||afterOutcome)&&(!npcId(afterEncounter)||!npcId(afterOutcome)||afterEncounter===encounter.id))
   errors.push('Choose another encounter ID and one of its ending IDs.');
  const gap=encounter?.conditions?.betweenSeconds;
  if(gap!==undefined&&(!Number.isInteger(gap)||gap<0||gap>86400))errors.push('Use 0 to 86400 seconds between encounters.');
  const limit=encounter?.conditions?.dailyLimit;
  if(limit!==undefined&&limit!==0.5&&(!Number.isInteger(limit)||limit<0||limit>1000))
   errors.push('Use 0.5 for every other game day or a whole number from 0 to 1000.');
  const trigger=encounter?.conditions?.startTrigger;
  if(trigger!==undefined){
   if(!trigger||!Object.hasOwn(startTriggers,trigger.kind))errors.push('Choose a supported encounter start trigger.');
   else if(!['interval','pod-exit'].includes(trigger.kind)&&(typeof trigger.target!=='string'||!trigger.target.trim()||trigger.target.length>100))errors.push('Choose the place, mission or flag for the start trigger.');
   if(trigger?.kind==='near'&&(!Number.isFinite(trigger.distance)||trigger.distance<1||trigger.distance>30))errors.push('Choose a distance from 1 to 30 metres.');
   if(trigger?.kind==='game-time'&&(!Number.isInteger(trigger.minutes)||trigger.minutes<1||trigger.minutes>10080))errors.push('Choose 1 to 10080 in-game minutes after mission completion.');
  }
  if(!Array.isArray(nodes)||!nodes.length||nodes.length>128)return ['An encounter needs 1 to 128 nodes.'];
  const byId=new Map();
  for(const node of nodes){
   if(!node||!Object.hasOwn(kinds,node.kind)||typeof node.id!=='string'||!/^[a-z][a-z0-9-]{0,63}$/.test(node.id)){
    errors.push('Each node needs a valid type and ID.');continue;
   }
   if(node.kind==='cast'&&!encounter.cast?.length)errors.push('Add a cast member for '+node.id+'.');
   if(byId.has(node.id))errors.push('Repeated node '+node.id+'.');
   byId.set(node.id,node);
  }
  if(!byId.has(encounter.start))errors.push('Choose a starting node.');
  for(const node of byId.values()){
   const edges=node.edges;
   if(!Array.isArray(edges)){errors.push('Select the outgoing connections for '+node.id+'.');continue;}
   if(node.kind==='end'&&edges.length||node.kind!=='end'&&!edges.length||node.kind!=='choice'&&edges.length>1)
    errors.push('Check the number of connections on '+node.id+'.');
   const labels=new Set();
   for(const edge of edges){
    if(!byId.has(edge?.to))errors.push(node.id+' points to a missing node.');
    if(node.kind==='choice'){
     const label=edge?.label?.trim();
     if(!label||labels.has(label))errors.push('Give each choice on '+node.id+' a distinct label.');
     labels.add(label);
    }
   }
  }
  if(errors.length)return errors;
  const reached=new Set(),visiting=new Set();
  function visit(id){
   if(visiting.has(id)){errors.push('The connection to '+id+' forms a cycle.');return;}
   if(reached.has(id))return;
   reached.add(id);visiting.add(id);
   for(const edge of byId.get(id).edges)visit(edge.to);
   visiting.delete(id);
  }
  visit(encounter.start);
  for(const id of byId.keys())if(!reached.has(id))errors.push(id+' cannot be reached from the start.');
  return errors;
 }

 function createRun(encounter,start=encounter.start){
  const errors=validate(encounter);
  if(errors.length)throw Error(errors.join(' '));
  const nodes=new Map(encounter.nodes.map(node=>[node.id,node]));
  if(!nodes.has(start))throw Error('Choose an existing playtest node.');
  let current=nodes.get(start),stopped=false;
  return {
   get node(){return stopped?null:current;},
   step(choice){
    if(stopped||!current)return null;
    if(current.kind==='end'){current=null;return null;}
    const edge=current.kind==='choice'?current.edges.find(e=>e.label===choice):current.edges[0];
    if(!edge)throw Error('Select one of the available choices.');
    current=nodes.get(edge.to);return current;
   },
   stop(){stopped=true;}
  };
 }
 // Older published encounters predate the editable waiting line. A blank saved line means silence.
 function withWaitingDialogue(graph){
  if(graph?.id==='dropped-cardkey'&&graph.name==='The Dropped Cardkey')graph={...graph,name:'Pleasure Breach'};
  if(graph?.id!=='dropped-cardkey'||graph.waitingDialogueConfigured===true||!Array.isArray(graph.dialogue)||graph.dialogue.some(l=>l.id.startsWith('lace_wait_'))||graph.dialogue.length>=100)return graph;
  return {...graph,dialogue:[...graph.dialogue,{id:'lace_wait_01',speaker:'lace',text:'Still with me? Tell me what you want to do.',tags:'',delay:12,animation:''}]};
 }
 function cherryApartmentOptions(graph){
  return {enabled:true,seat:0,jealousy:75,curiosity:55,cooldown:18,expressions:true,gestures:true,familiarity:'everyone',...graph?.apartment};
 }
 function cherryWalkGraph(graph,parent){
  const omitted=new Set((graph.dialogue||[]).filter(l=>l.walkParent&&parent&&l.walkParent!==parent||l.sourceLine&&graph.mutedLines?.includes(l.sourceLine)).map(l=>l.id));
  if(!omitted.size)return graph;
  return {...graph,nodes:graph.nodes.map(node=>node.exchanges?{...node,exchanges:node.exchanges.map(group=>group.filter(id=>!omitted.has(id))).filter(group=>group.length)}:node)};
 }
 function upgradeStreetTacos(graph,seed){
  if(graph?.id!=='street-tacos'||!seed)return graph;
  const node=graph.nodes.find(n=>n.gathering?.hosts?.sugar&&n.gathering.hosts.spice);
  if(!node||Object.hasOwn(node.gathering,'spectator'))return graph;
  const defaults=seed.nodes.find(n=>n.gathering)?.gathering.spectator;
  if(!defaults)return graph;
  const copy=structuredClone(graph);
  copy.nodes.find(n=>n.id===node.id).gathering.spectator=structuredClone(defaults);
  for(const actor of copy.cast){
   const old=actor.id==='sugar'?437.3:actor.id==='spice'?442.7:null;
   if(actor.x===13.2&&actor.z===old){const start=seed.cast.find(a=>a.id===actor.id);actor.x=start.x;actor.z=start.z;}
  }
  return copy;
 }
 const api={positionAudit,positionSection,positionForSection,cherryApartmentOptions,cherryWalkGraph,editCastExchanges,upgradeStreetTacos,kinds,startTriggers,isVisitTrigger,validate,spokenText,lineSeconds,timing,soundLists,soundProblems,previewSoundProblems,importedSoundHash,playSound,soundTimeline,withSounds,soundsFor,castLocations,matchesScene,castProblems,castAsset,castExchange,validAnimationSpeed,animationSpeedProblems,createRun,withWaitingDialogue,dialogueSections,playlist,playlistSegments,runPlaylist,completionOptions,branchPlaylist,isRepeat,chooseBranch};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.VoidChanceEncounter=api;
})(globalThis);
