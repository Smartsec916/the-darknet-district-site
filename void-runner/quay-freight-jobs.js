/* Surface freight manifests use primitive story flags supported by campaign saves. */
(function(root){
 'use strict';
 const names={low:'Low Quay',high:'High Quay',farm:'Greenhouse'};
 const routes={
  lowHigh:{from:'low',to:'high',cargo:'Bonded freight',pay:850},
  highLow:{from:'high',to:'low',cargo:'Return freight',pay:850},
  farmLow:{from:'farm',to:'low',cargo:'Fresh produce',pay:1050},
  farmHigh:{from:'farm',to:'high',cargo:'Fresh produce',pay:1250}
 };
 function offers(site,completed){
  if(site==='farm')return [];
  const list=[site==='low'?'lowHigh':'highLow'];
  // Every third dispatch has an extra cold-chain manifest. Alternate its destination.
  if(completed%3===1)list.push(Math.floor(completed/3)%2?'farmLow':'farmHigh');
  return list;
 }
 function change(state,site,action,value,rig,save){
  const f=state.story.flags,job=routes[f.quayManifest],count=f.quayLoadsPaid||0;
  const before={...f},credits=state.credits;
  if(action==='accept'&&!job&&offers(site,count).includes(value)){f.quayManifest=value;}
  else if(action==='load'&&job?.from===site&&!f.quayCargoRig&&rig){
   f.quayCargoRig=rig.key;f.quayCargoPark=rig.park;
  }else if(action==='deliver'&&job?.to===site&&rig&&rig.key===f.quayCargoRig){
   state.credits+=job.pay;f.quayLoadsPaid=count+1;
   delete f.quayManifest;delete f.quayCargoRig;delete f.quayCargoPark;
  }else return false;
  if(save())return true;
  for(const k of ['quayManifest','quayCargoRig','quayCargoPark','quayLoadsPaid']){
   if(Object.hasOwn(before,k))f[k]=before[k];else delete f[k];
  }
  state.credits=credits;return false;
 }
 const api={names,routes,offers,change};
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
 root.VoidQuayJobs=api;
})(globalThis);
