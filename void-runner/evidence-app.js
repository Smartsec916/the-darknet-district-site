/* THE EVIDENCE APP on the personal device (the owner, 12 Dec 2026). Browser only; the rules are evidence.js (VoidEvidence).
   It arrives by itself with the first item of evidence (device-v1.js GRANTED), takes no storage, and lists what THIS player holds, by category:
   each entry with its title, description, source, where and when it was acquired, the mission it belongs to, its category, the organisation it
   concerns and whether it has been read. Opening an entry marks it read (kept in the save).
   It shows what was collected and nothing more: it never links two items or says what they mean together. */
(function(root){
 'use strict';
 const E=root.VoidEvidence,PD=root.VoidPersonalDevice;if(!E||!PD||!PD.APP_VIEW)return;
 const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const st=()=>{try{return typeof state!=='undefined'?state:null;}catch{return null;}};
 const persist=()=>{try{if(!root.VoidDevTest?.active&&typeof save==='function')save();}catch{}};
 const trees=()=>{try{return root.VoidLiveContent?.env?.trees||[];}catch{return [];}};
 function entries(){const s=st(),MM=root.VoidMissionMechanics;if(!s||!MM)return [];const t=trees(),missions={};for(const tr of t)for(const m of tr.missions||[])missions[m.id]={title:m.title,number:m.number};return E.entries(s,MM.evidenceDefs(t),missions);}
 const mission=e=>e.missionTitle?(Number.isInteger(e.missionNumber)?'Mission '+String(e.missionNumber).padStart(3,'0')+' · ':'')+e.missionTitle:'';
 const row=(k,v)=>v?'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>':'';
 function item(e){const s=st();if(s&&!e.read&&E.markRead(s,e.id))persist();
  const body=String(e.text||'').split('\n').map(l=>l.trim()).filter(Boolean).map(l=>'<p style="margin:3px 0">'+esc(l)+'</p>').join('');
  return '<div class="pd-tabs"><button type="button" data-ev="">ALL EVIDENCE</button><button type="button" data-ev="cat:'+esc(e.category)+'">'+esc(E.categoryName(e.category).toUpperCase())+'</button></div>'
   +'<article class="pd-card" data-ev-item="'+esc(e.id)+'"><h3>'+esc(e.title)+'</h3><div class="pd-ev-body">'+(body||'<p class="pd-note">Nothing is written on it.</p>')+'</div>'
   +'<div class="pd-meta"><dl class="pd-kv">'+row('Category',E.categoryName(e.category))+row('Source',e.source)+row('Acquired at',e.where)+row('Acquired',E.when(e.at))+row('Mission',mission(e))+row('Concerns',e.faction)+row('Reference',e.id.toUpperCase())+'</dl></div></article>';}
 function view(){const all=entries(),sub=String(PD.sub||'');
  if(sub.startsWith('item:')){const e=all.find(x=>x.id===sub.slice(5));if(e)return item(e);}
  if(!all.length)return '<div class="pd-empty">No evidence yet. Records you save, statements you take and things you recover are filed here.</div>';
  const cat=sub.startsWith('cat:')&&E.CATEGORY_IDS.includes(sub.slice(4))?sub.slice(4):'',count=id=>all.filter(e=>e.category===id).length,list=cat?all.filter(e=>e.category===cat):all;
  const tabs='<div class="pd-tabs"><button type="button" data-ev="" class="'+(cat?'':'pd-hot')+'" aria-pressed="'+!cat+'">ALL · '+all.length+'</button>'+E.CATEGORIES.filter(c=>count(c[0])).map(c=>'<button type="button" data-ev="cat:'+c[0]+'" class="'+(cat===c[0]?'pd-hot':'')+'" aria-pressed="'+(cat===c[0])+'">'+esc(c[1].toUpperCase())+' · '+count(c[0])+'</button>').join('')+'</div>';
  const empty=E.CATEGORIES.filter(c=>!count(c[0])).map(c=>c[1]).join(', ');
  return tabs+list.map(e=>'<article class="pd-card'+(e.read?' done':'')+'"><h3>'+(e.read?'':'<small data-ev-new>NEW · </small>')+esc(e.title)+'</h3><div class="pd-note">'+esc(E.categoryName(e.category))+(e.source?' · '+esc(e.source):'')+' · '+esc(E.when(e.at))+'</div><div class="pd-tabs" style="margin-top:6px"><button type="button" data-ev="item:'+esc(e.id)+'">'+(e.read?'REVIEW':'OPEN')+'</button></div></article>').join('')
   +(empty&&!cat?'<div class="pd-note" style="margin-top:8px">Nothing filed yet under: '+esc(empty)+'.</div>':'');}
 PD.APP_VIEW.evidence=view;
 // A new item: the device says so once, and the notice opens the app (the first one also says the app arrived). Nothing is announced for what a save already held when it loaded.
 let seen=null,owner=null;
 setInterval(()=>{const s=st();if(!s?.story?.flags)return;const ids=E.list(s);if(owner!==s||!seen||ids.length<seen.size){owner=s;seen=new Set(ids);return;}
  try{if(typeof mode==='undefined'||!['walking','dock'].includes(mode))return;}catch{return;}
  const fresh=ids.filter(id=>!seen.has(id));if(!fresh.length)return;const first=seen.size===0,all=entries();
  for(const id of fresh){seen.add(id);const e=all.find(x=>x.id===id);if(!e)continue;try{root.VoidV1?.notify?.({app:'evidence',key:'evidence:'+id,from:'V1',text:'Evidence saved: '+e.title+(first&&id===fresh[0]?' · Evidence app installed':''),hint:{text:'open',help:true}});}catch{}}},1000);
 root.VoidEvidenceApp={view,entries,unread:()=>{const s=st();return s?E.unread(s):0;}};
})(globalThis);
