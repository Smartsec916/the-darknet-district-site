/* Cybernetic implants in the game (rules: cybernetics.js; docs/development/CYBERNETICS.md). STATUS: PROPOSED, reachable only through Mission 016.
   1. Implants add to the game's existing modifiers: VoidConsumableGame.modifier is the one place the game reads them, so a fitted implant and an active
      consumable add together under the consumable spec's own cap.
   2. The clinic service at Halcyon-12 (High Quay Cybernetics Clinic): a free compatibility assessment, then a list to inspect, fit or remove implants.
      It opens once Halcyon-12 has given the Mission 016 interview. Everything in it is optional and no mission step waits on it.
   3. The Vital Monitor's readout: exact health and sprint reserve, top left, while on foot.
   The clinic's screen text is a terminal readout, not spoken dialogue: Halcyon-12 gets no new lines here. */
(function(root){
 'use strict';
 const C=root.VoidCybernetics;if(!C||!root.document)return;
 const MISSION='m016-echoes-of-the-nexus',STEP='halcyon',WHO='halcyon-12';
 const st=()=>{try{return typeof state!=='undefined'?state:null;}catch{return null;}};
 const G=root.VoidConsumableGame,spec=root.VoidConsumableSpec;
 if(G&&spec){const base=G.modifier.bind(G);G.modifier=stat=>{const b=base(stat),rule=spec.modifiers[stat],add=rule?C.modifier(st(),stat):0;return add?Math.max(rule.min,Math.min(rule.max,b+add)):b;};}
 const hackSpeed=()=>Math.max(0,Math.min(.5,C.modifier(st(),'hackSpeed')));
 function open(){try{const r=st().universe.missions[MISSION];return !!(r&&(r.completed||(r.objectives||{})[STEP]===true));}catch{return false;}}
 const keep=()=>{if(root.VoidDevTest?.active)return;try{save();}catch{}};
 const refresh=()=>{try{hud();}catch{}};
 const say=t=>{try{announce(t);}catch{}};
 const line=text=>[{who:'Clinic terminal',text,silent:true}];
 const HEAD='CYBERNETICS CLINIC';
 const menu=(text,choices,resume)=>{if(document.pointerLockElement)document.exitPointerLock();root.talkChoice(line(text),choices,HEAD,{menu:true,cancel:resume});};
 const fittedText=s=>{const mine=C.installed(s);return mine.length?'Fitted: '+mine.map(x=>C.get(x.id).name).join(', ')+'.':'Nothing fitted.';};
 function show(resume){const s=st();if(!s)return resume();
  if(!C.assessed(s))return menu('A compatibility assessment takes a minute and costs nothing. Nothing is fitted unless you ask for it, and you can leave at any point.',
   [{label:'TAKE THE COMPATIBILITY ASSESSMENT · NO CHARGE',run:()=>{C.assess(s);keep();show(resume);}},{label:'NOT NOW',run:resume,leave:true}],resume);
  const rows=C.report(s),choices=rows.map(r=>({label:r.name.toUpperCase()+' · '+r.slot.toUpperCase()+' · '+(r.have?'FITTED':!r.fitted?'NOT FITTED HERE YET':r.free?'COMPLIMENTARY':r.price+' CR'),run:()=>detail(r.id,resume)}));
  choices.push({label:'LEAVE',run:resume,leave:true});
  menu('ASSESSMENT COMPLETE · You are compatible with every implant this clinic lists. '+fittedText(s)+' Choose one to read about it. There is no obligation to have anything fitted.',choices,resume);}
 function detail(id,resume){const s=st(),r=C.report(s).find(x=>x.id===id),back=()=>show(resume),choices=[];
  const text=r.name.toUpperCase()+' · '+r.kind+' · '+r.slot+' slot\n'+r.does+'\n'+r.detail+'\nLimitation: '+r.limit+'\nPrice: '+r.price+' credits. Removal: '+C.REMOVAL_FEE+' credits, no refund.'+(r.have?'\nYou have this fitted.':r.problem&&r.fitted&&!r.free?'\n'+r.problem:'');
  const fit=free=>()=>{const out=C.install(s,id,1,{free});if(out.ok){keep();refresh();say(r.name+' fitted.'+(out.cost?' '+out.cost+' credits paid.':' No charge.'));}else say(out.problem);show(resume);};
  if(!r.have&&r.fitted){
   if(r.free)choices.push({label:'ACCEPT AS YOUR COMPLIMENTARY IMPLANT · NO CHARGE',run:fit(true)});
   else choices.push({label:'HAVE IT FITTED · '+r.price+' CR',disabled:!!r.problem,run:fit(false)});}
  if(r.have){const why=C.removeProblem(s,id);choices.push({label:'HAVE IT REMOVED · '+C.REMOVAL_FEE+' CR',disabled:!!why,run:()=>{const out=C.remove(s,id);if(out.ok){keep();refresh();say(r.name+' removed. '+out.cost+' credits paid.');}else say(out.problem);show(resume);}});}
  choices.push({label:'BACK',run:back,leave:true});
  menu(text,choices,back);}
 // The Vital Monitor's readout.
 const css=document.createElement('style');css.textContent='#cyber-vitals{position:fixed;left:14px;top:max(22vh,150px);z-index:40;padding:4px 8px;background:rgba(4,8,10,.6);border-left:2px solid #8fd4ee;font:11px/1.4 ui-monospace,Consolas,monospace;letter-spacing:.1em;color:#cfe6ee;pointer-events:none}#cyber-vitals[hidden]{display:none}';document.head.append(css);
 const vit=document.createElement('div');vit.id='cyber-vitals';vit.hidden=true;document.body.append(vit);
 setInterval(()=>{let on=false;try{on=typeof mode!=='undefined'&&mode==='walking'&&C.has(st(),'vital-monitor')&&typeof groundState!=='undefined';}catch{}
  if(!on){vit.hidden=true;return;}
  let hp=0,mx=100,res=100;try{hp=Math.round(groundState.health);mx=Math.round(groundState.healthMax||100);res=Math.round((walker.stamina??1)*100);}catch{}
  vit.textContent='VITALS '+hp+'/'+mx+' · RESERVE '+res+'%';vit.hidden=false;},400);
 root.VoidClinic={MISSION,STEP,WHO,open,show,detail,hackSpeed};
})(globalThis);
