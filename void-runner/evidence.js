/* Evidence: what a player has collected, and what each item is (the owner, 12 Dec 2026: Mission 015 and the Evidence app).
   Pure rules: runs in the browser and in Node, and is unit-tested (tests/evidence.test.cjs).

   WHAT AN ITEM IS is written once, by whoever writes the mission (mission.evidence, mission-mechanics.js): id, title, text, kind, and the optional
   fields this file adds: category, source, where (the place it is acquired), faction, terminal and record (a cargo manifest, cargo-manifests.js).
   WHAT THE PLAYER HOLDS is kept in their own save, in story.flags (each player has their own, so it is player-specific in multiplayer, and the save
   server already accepts it: short strings):
     evidence, evidence2 … evidence6     the ids held, comma-separated, in the order acquired (the first flag is the one older saves already have)
     evidenceAt, evidenceAt2 … evidenceAt6   for the ids of the same-numbered flag: when each was acquired (minutes since 2026, base 36) and "!" once read
   Nothing here decides what an item MEANS or links two items together: connections are for the player to find (and, later, for missions to ask about). */
(function(root){
 'use strict';
 const FLAG='evidence',AT='evidenceAt',CHUNKS=6,CHUNK=200,EV_ID=/^[a-z][a-z0-9-]{0,15}$/,EPOCH=Date.UTC(2026,0,1);
 /* The ten kinds of evidence the app files things under: [id, name on the device, what it holds]. */
 const CATEGORIES=[
  ['document','Documents','Papers, letters, contracts and files.'],
  ['manifest','Cargo manifests','Shipping and customs records.'],
  ['statement','Witness statements','What someone told you.'],
  ['audio','Audio recordings','Conversations you recorded or overheard.'],
  ['photo','Photographs','Pictures taken as evidence.'],
  ['surveillance','Surveillance records','Camera and sensor recordings.'],
  ['flight-recorder','Flight recorders','Recorders recovered from ships.'],
  ['comms-log','Communications logs','Records of calls and messages.'],
  ['financial','Financial records','Payments, accounts and ledgers.'],
  ['intelligence','Recovered intelligence','Anything else you recovered.']
 ];
 const CATEGORY_IDS=CATEGORIES.map(c=>c[0]);
 // An item written before categories existed is filed by its kind.
 const BY_KIND={document:'document',recording:'surveillance',audio:'audio',photo:'photo'};
 const categoryOf=d=>CATEGORY_IDS.includes(d&&d.category)?d.category:BY_KIND[(d&&d.kind)||'document']||'document';
 const categoryName=id=>(CATEGORIES.find(c=>c[0]===id)||CATEGORIES[0])[1];
 const flags=s=>(s&&s.story&&s.story.flags)||null;
 const key=(base,i)=>i?base+(i+1):base;
 const split=v=>String(v||'').split(',');
 /* The save as chunks: [{ids:[…], at:[…]}], one per flag pair. */
 function chunks(s){const f=flags(s),out=[];if(!f)return out;
  for(let i=0;i<CHUNKS;i++){const ids=split(f[key(FLAG,i)]).filter(x=>EV_ID.test(x)),at=typeof f[key(AT,i)]==='string'?split(f[key(AT,i)]):[];out.push({ids,at:ids.map((_,n)=>at[n]||'')});}
  return out;}
 function write(s,list){const f=flags(s);
  list.forEach((c,i)=>{const k=key(FLAG,i),a=key(AT,i);if(c.ids.length){f[k]=c.ids.join(',');if(c.at.some(Boolean))f[a]=c.at.join(',');else delete f[a];}else{if(i)delete f[k];else if(f[k]!=null)f[k]='';delete f[a];}});}
 const list=s=>chunks(s).flatMap(c=>c.ids);
 const has=(s,id)=>list(s).includes(id);
 const stamp=ms=>Math.max(0,Math.floor(((Number.isFinite(ms)?ms:Date.now())-EPOCH)/60000)).toString(36);
 /* Add one item. Returns true when it was added (false: already held, a bad id, or the save has no room). at: when (ms); omitted, now. */
 function add(s,id,at){if(!flags(s)||!EV_ID.test(id||'')||has(s,id))return false;const cs=chunks(s),t=stamp(at);
  for(const c of cs){const ids=[...c.ids,id],ats=[...c.at,t];if(ids.join(',').length<=CHUNK&&ats.join(',').length<=CHUNK){c.ids=ids;c.at=ats;write(s,cs);return true;}}
  return false;}
 function find(s,id){for(const c of chunks(s)){const n=c.ids.indexOf(id);if(n>=0)return {token:c.at[n]||''};}return null;}
 /* When an item was acquired (ms), or null for one collected before times were kept. */
 function acquiredAt(s,id){const e=find(s,id),t=e&&e.token.replace('!','');if(!t)return null;const n=parseInt(t,36);return Number.isFinite(n)?EPOCH+n*60000:null;}
 const isRead=(s,id)=>{const e=find(s,id);return !!e&&e.token.includes('!');};
 /* Mark one item read. Returns true when the save changed. */
 function markRead(s,id){if(!flags(s))return false;const cs=chunks(s);for(const c of cs){const n=c.ids.indexOf(id);if(n<0)continue;if(c.at[n].includes('!'))return false;c.at[n]+='!';if(c.at.join(',').length>CHUNK)return false;write(s,cs);return true;}return false;}
 const unread=s=>chunks(s).reduce((n,c)=>n+c.at.filter(t=>!t.includes('!')).length,0);
 /* Everything the player holds, newest first, as the app shows it. defs: id -> the item as the missions define it (mission-mechanics.js evidenceDefs);
    missions: id -> {title, number}. An id whose mission is no longer in the game is left out (as the Mission Log does). */
 function entries(s,defs,missions){const out=[];let order=0;
  for(const c of chunks(s))c.ids.forEach((id,n)=>{const d=defs&&defs[id];order++;if(!d)return;const tok=c.at[n]||'',t=tok.replace('!',''),ms=t?EPOCH+parseInt(t,36)*60000:null,m=missions&&missions[d.mission];
   out.push({id,title:d.title,text:d.text,kind:d.kind||'document',category:categoryOf(d),source:d.source||'',where:d.where||'',faction:d.faction||'',record:d.record||null,terminal:d.terminal||'',
    mission:d.mission||'',missionTitle:m?m.title:'',missionNumber:m?m.number:null,at:Number.isFinite(ms)?ms:null,read:tok.includes('!'),order});});
  return out.sort((a,b)=>b.order-a.order);}
 /* Does the player hold every one of these? (a step that needs evidence; later: dialogue, sales and hand-overs ask the same question) */
 const holdsAll=(s,ids)=>(ids||[]).every(id=>has(s,id));
 const missing=(s,ids)=>(ids||[]).filter(id=>!has(s,id));
 /* The date and time shown on the device, in the player's own clock. */
 function when(ms){if(!Number.isFinite(ms))return 'Before records were kept';const d=new Date(ms),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());}
 const api={FLAG,AT,CHUNKS,CHUNK,EV_ID,CATEGORIES,CATEGORY_IDS,categoryOf,categoryName,list,has,add,acquiredAt,isRead,markRead,unread,entries,holdsAll,missing,when,capacity:CHUNKS*CHUNK};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidEvidence=api;
})(globalThis);
