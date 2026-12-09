// Keep Flask's entry pages aligned with GitHub Pages. Game assets have a Flask route.
const fs=require('node:fs');const path=require('node:path');const root=path.resolve(__dirname,'..');
// The save manifest lists the ids the cloud save server accepts. Only three of its lists can be worked out from campaign.js (locations, missions, chapters). The others (systems, storyTrees,
// storyMissions, missionNumbers, retiredMissions) are kept by hand and by tools/archive-missions.cjs, so they are carried over untouched: this script used to write the three lists alone and would have
// deleted the rest (site audit, 9 Dec 2026). An id already listed keeps its place and is never dropped here, because saves depend on it; a new id is added at the end of its list.
function manifest(existing,campaign){
 const made={locations:Object.keys(campaign.stations),missions:campaign.allContracts.map(m=>m.id),chapters:campaign.allContracts.filter(m=>m.chapter).map(m=>m.id)},next={...existing};
 for(const key of Object.keys(made)){const have=Array.isArray(existing?.[key])?existing[key]:[];next[key]=[...have,...made[key].filter(id=>!have.includes(id))];}
 return next;
}
module.exports={manifest};
if(require.main===module){
 for(const file of ['index.html','firebase-auth.js','void-runner.html','store-first-page.html'])fs.copyFileSync(path.join(root,file),path.join(root,'static',file));
 console.log('Synced shared login, game entry and store pages.');
 const file=path.join(root,'void-runner','save-manifest.json');
 fs.writeFileSync(file,JSON.stringify(manifest(JSON.parse(fs.readFileSync(file,'utf8')),require('../void-runner/campaign.js')),null,2)+'\n');
 console.log('Updated the locations, missions and chapters lists in void-runner/save-manifest.json; every other section is unchanged.');
}
