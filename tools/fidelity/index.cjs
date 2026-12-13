// Run from the checkout root after tools/admin-inventory.cjs. Human review records
// live above the marker and always win over the generated list of candidates.
'use strict';
const fs=require('node:fs');
const data=name=>require('../../void-runner/'+name);
const doc='docs/development/VISUAL_FIDELITY_ROADMAP.md';
const marker='<!-- GENERATED REVIEW INDEX -->';
const header=fs.readFileSync(doc,'utf8').split(marker)[0].trimEnd();
const admin=require('../../void_runner_admin_inventory.json'), editor=admin.missionEditor;
const places=data('places').NODES, people=data('district-people').NPCS;
const stock=data('consumable-seed.json'), registry=data('rook-freight-registry.json');
const missions=data('main-story').trees().flatMap(t=>t.missions);
const out=[header,'',marker,'','## Review index','',
 'Regenerate with `node tools/fidelity/index.cjs`. Add decisions, exceptions and individual status changes **above** the marker, keyed by ID. Each unlisted status defaults to **Not reviewed** with quality unknown, no benchmark, no test or release. These are source records. Editor choices, dormant content and registry entries still need reachability checks against current published content.',''];
const list=xs=>[...new Set(xs.flat().filter(x=>typeof x==='string'&&x.trim()))].join(', ');
function table(title,cols,rows){
 out.push('### '+title+' ('+rows.length+')','');
 const row=cells=>'| '+cells.map(x=>String(x??'').replaceAll('|','\\|').replace(/\s+/g,' ').trim()).join(' | ')+' |';
 out.push(row(cols),row(cols.map(()=> '---')),...rows.map(row),'');
}
const refs=m=>[m.location,...m.objectives.flatMap(o=>[o.place,o.apt,o.location])];
const cast=m=>[m.giver,...m.objectives.flatMap(o=>[o.npc,...(o.say||[]).map(x=>x.who)])];
const links=(key,get)=>list(missions.filter(m=>get(m).includes(key)).map(m=>'M'+m.number));
table('Main and cargo trees in play order',['Mission','Place and interior keys','Cast and speakers','Checkpoints in sequence'],missions.map(m=>[m.id+' · '+m.title,list(refs(m)),list(cast(m)),m.objectives.map(o=>o.id).join(' → ')]));
table('Chance Encounter seeds',['Seed','Area or trigger','Cast or prop','Seed enabled'],fs.readdirSync('void-runner').filter(f=>/^chance-encounter-.*\.json$/.test(f)).sort().map(f=>{
 const e=data(f);
 return [e.id+' · '+e.name,e.conditions?.quarter||e.start||e.name,list((e.cast||[]).map(c=>c.id))||e.item?.name||e.id,e.enabled];
}));
table('Other mission registries including archived and repeatable content',['Registry key','Title','Start / end / destination','Giver'],admin.missions.map(m=>[m.key,m.title,list([m.start,m.end,m.destination]),m.giver]));
table('Rook freight pool',['Destination','System','Hub','Surface'],Object.entries(registry.stations).map(([id,r])=>[id,r.system,r.hub,r.surface]));
const quay=data('quay-freight-jobs');
table('Quay freight templates',['Route','Stops','Cargo','Contact'],Object.entries(quay.routes).map(([id,r])=>[id,r.from+' → '+r.to,r.cargo,list(Object.values(quay.contacts).filter(c=>c.loads.includes(id)).map(c=>c.name))]));
const group=new Map();
for(const n of places){
 const key=n.parent||n.level;
 if(!group.has(key))group.set(key,[]);
 group.get(key).push(n.id+' · '+n.name+(links(n.id,refs)?' ('+links(n.id,refs)+')':''));
}
table('Place graph by parent, '+places.length+' nodes',['Parent or root level','Places and explicit mission links'],[...group].map(([key,items])=>[key,items.join(' / ')]));
const castIndex=new Map();
function add(id,name,area){
 const row=castIndex.get(id)||{name,areas:[]};
 row.areas.push(area);castIndex.set(id,row);
}
for(const p of people)add(p.id,p.name,p.place||p.area);
for(const [id,n] of Object.entries(editor.givers))add(id,n.name,n.group);
for(const p of admin.characters)add(p.id,p.name,'character registry');
for(const p of data('vr-companions').list())add(p.id,p.name,'VR catalogue');
for(const k of ['residents','highQuayHomes','districtPair'])for(const [id,p] of Object.entries(admin.apartments[k]))add(id,p.name,k);
for(const m of missions)for(const id of cast(m))if(id&&!castIndex.has(id))add(id,id,'check speaker role');
table('Character, resident, companion and speaker keys',['ID','Name','Source or place','Explicit mission links'],[...castIndex].map(([id,p])=>[id,p.name,list(p.areas),links(id,cast)]));
const areas=data('neochinatown').layoutByArea();
const stops=['district','terrace','street'].flatMap(area=>areas[area].interactions.map(i=>
 [area,i.id,i.label,i.action,i.vendor||'',i.position.map(x=>+x.toFixed(2)).join(', ')]));
table('District and Old Town static interactions',['Area','ID','Prompt','Action','Vendor','World XYZ'],stops);
table('Vendors',['Vendor','Place','Stock'],stock.vendors.map(v=>[v.id,v.location,list(v.entries.map(e=>e.item))]));
const groups={
 'Arcade':Object.keys(data('district-arcade').GAMES),
 'Mission photography':editor.subjects,'Equipment':editor.items,'Ship classes':editor.ships,
 'Gear':Object.keys(data('content').gear),'Freight':Object.keys(registry.goods),
 'Apartment interactions':admin.apartments.objects,'Apartment items':admin.apartments.items,
 'Interior modules':Object.keys(admin.modules.types),'Guard roles':admin.zones.figures,
 'Mission destinations':editor.locations,'Additional place keys':editor.places.filter(x=>!places.some(p=>p.id===x)),
 'Mission models':editor.models,'Character looks':Object.keys(data('character-catalog.json').looks)
};
for(const i of stock.items)(groups['Stock · '+i.category]??=[]).push(i.id);
table('Shared props, services and model families',['Family','Review each ID'],Object.entries(groups).map(([name,ids])=>[name,list(ids)]));
// Enumerate registry IDs and tracked files separately. A sparse or licensed
// local asset cache must never decide which rows survive regeneration.
const universe=data('universe'),fleet=data('ships'),vehicles=data('vehicle-rules'),q=data('ncz-quarters');
const named=(group,rows)=>Object.entries(rows).map(([id,s])=>[group,id,s.name,s.system||s.hub||s.pad||s.ship||'']);
table('Travel and flight',['Class','Key','Display name','System, hub, pad or craft'],[
 ...named('Quarter',q.QUARTERS),...named('System',universe.systems),
 ...named('World',universe.planets),...named('Destination',universe.locations),
 ...named('Ship',fleet.ships),...named('Fitting',fleet.equipment),
 ...[vehicles.MODEL,vehicles.RIG_MODEL].map(m=>['Ground vehicle',m.id,m.name,m.src]),
 ...Object.entries(data('traffic').definitions).map(([id,m])=>['Traffic',id,m.role,m.model]),
 ...q.CALL_POINTS.map(p=>['Taxi call',p.id,p.quarter,p.stop])
]);
const files=require('node:child_process').execFileSync('git',['ls-files','-z','--','void-runner/assets/models/'],{encoding:'utf8',windowsHide:true}).split('\0');
const kits=new Map();
for(const path of [...new Set([...files,...Object.keys(data('asset-manifest.json'))])].sort()){
 const hit=/^void-runner\/assets\/models\/(.+)\/([^/]+\.(?:glb|vrpak))$/i.exec(path);
 if(!hit)continue;
 const [,folder,id]=hit;
 if(!kits.has(folder))kits.set(folder,[]);
 kits.get(folder).push(id);
}
table('Model files by folder',['Folder under assets/models','Review each visual variant and LOD'],[...kits].map(([key,ids])=>[key,list(ids)]));
fs.writeFileSync(doc,out.join('\n'));
