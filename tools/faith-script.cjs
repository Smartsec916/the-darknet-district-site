/* Prints Missions 017 to 025 of Faith and Profit as a readable script, straight from the game's own mission data,
   so the written script can never drift from what the game says. Run: node tools/faith-script.cjs > part.md */
const FM=require('../void-runner/faith-missions.js'),FP=require('../void-runner/faith-places.js');
const NAMES={'high-quay-receiver':'Syn-7','greenhouse-receiver':'Venn','admin':'Admin','iris':'Iris (in-game V1 assistant)','milked-fish':'Fish','oren-slate':'Oren Slate','rhett-garland':'Rhett Garland','wynn-adaro':'Wynn Adaro'};
for(const p of FP.PEOPLE||[])NAMES[p.id]=p.name;
const who=l=>l.note||!l.who?'*(on screen)*':'**'+(NAMES[l.who]||l.who)+':**',lines=a=>(a||[]).map(l=>'- '+who(l)+' '+l.text).join('\n');
const out=[];
for(const m of FM.MISSIONS){
 const ev=Object.fromEntries((m.evidence||[]).map(e=>[e.id,e]));
 out.push('## Mission 0'+m.number+' — '+m.title+' — PROPOSED (built, held back from the game, reachable through Developer Tools)','',
  'Giver: '+(NAMES[m.giver]||m.giver)+'. '+m.category+'. Reward: '+m.rewards.toLocaleString('en-US')+' credits. In the code as `'+m.id+'` (`void-runner/faith-missions.js`).','',m.description,'');
 if(m.start?.how==='notification')out.push('**Opening message** on the device, header `'+m.start.header+'`:','> '+m.start.text,'');
 else out.push('**Starts** by speaking with '+(NAMES[m.giver]||m.giver)+' in person.','');
 if(m.offer?.length)out.push('**When the mission is offered**',lines(m.offer),'');
 (m.objectives||[]).forEach((o,i)=>{
  out.push('**'+(i+1)+'. '+o.label+'**');
  if(o.say?.length)out.push(lines(o.say));
  const e=ev[o.evidence];
  if(e){out.push('','Evidence saved: **'+e.title+'**'+(e.source?' (source: '+e.source+')':''));
   if(e.text)out.push('',e.text.split('\n').map(t=>'> '+t).join('\n'));
   if(e.record)out.push('','| Field | Value |','|---|---|',...Object.entries(e.record).filter(([k])=>k!=='history').map(([k,v])=>'| '+k+' | '+v+' |'));
   const d=FM.DECISIONS[e.id];
   if(d){out.push('','**Decision: '+d.title+'**','',d.prompt,'');for(const op of d.options)out.push('*Option — '+op.label+'*'+(op.credits?' (+'+op.credits+' credits)':'')+(op.standing?' (standing: '+Object.entries(op.standing).map(([k,v])=>k+' +'+v).join(', ')+')':''),lines(op.say),'');}
   const b=FM.BEATS[e.id];
   if(b){out.push('','**What is said depends on what the player did earlier:**','');for(const [k,v] of Object.entries(b.lines||{}))out.push('*If '+b.by+' is "'+k+'":*',lines(v),'');if(b.else)out.push('*Otherwise:*',lines(b.else),'');}}
  for(const g of o.gives||[]){const x=ev[g];if(x)out.push('','Evidence given: **'+x.title+'**','',(x.text||'').split('\n').map(t=>'> '+t).join('\n'));}
  out.push('');});
 if(m.ending?.say?.length)out.push('**Ending**',lines(m.ending.say),'');
 if(m.unlocks?.length)out.push('Opens: '+m.unlocks.map(u=>u.kind+' `'+(u.id||u.flag||u.location||JSON.stringify(u))+'`').join(', ')+'.','');
 out.push('---','');}
process.stdout.write(out.join('\n'));
