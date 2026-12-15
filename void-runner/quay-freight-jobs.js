/* Surface freight manifests use primitive story flags supported by campaign saves. */
(function(root){
 'use strict';
 const names={low:'Low Quay',high:'High Quay',farm:'Greenhouse'};
 const routes={
  lowHigh:{from:'low',to:'high',cargo:'Bonded freight',pay:850},
  highLow:{from:'high',to:'low',cargo:'Return freight',pay:850},
  lowFarm:{from:'low',to:'farm',cargo:'Living loam canisters',pay:1050},
  highFarm:{from:'high',to:'farm',cargo:'Irrigation pump parts',pay:1250},
  farmLow:{from:'farm',to:'low',cargo:'Fresh produce',pay:1050},
  farmHigh:{from:'farm',to:'high',cargo:'Fresh produce',pay:1250}
 };
 const contacts={
  'greenhouse-receiver':{site:'farm',name:'Venn',loads:['farmLow','farmHigh','lowFarm']},
  'high-quay-receiver':{site:'high',name:'Syn-7',loads:['highLow','highFarm','lowHigh']}
 };
 function offers(site,completed,contact,state){
  if(contact){const c=contacts[contact];return c?.site===site&&state?.universe?.missions?.['m014-two-deliveries']?.completed===true?c.loads:[];}
  if(site!=='low'&&site!=='high')return [];
  const list=[site==='low'?'lowHigh':'highLow'];
  // Every third dispatch has an extra cold-chain manifest. Alternate its destination.
  if(completed%3===1)list.push(Math.floor(completed/3)%2?'farmLow':'farmHigh');
  return list;
 }
 function change(state,site,action,value,rig,save,contact){
  const f=state.story.flags,count=f.quayLoadsPaid??0;
  if(!Number.isSafeInteger(count)||count<0||typeof save!=='function')return false;
  const job=Object.hasOwn(routes,f.quayManifest)?routes[f.quayManifest]:null;
  const validRig=typeof rig?.key==='string'&&rig.key.trim().length>0;
  const before={...f},credits=state.credits;
  if(action==='accept'&&!f.quayManifest&&!f.quayCargoRig&&offers(site,count,contact,state).includes(value)){f.quayManifest=value;}
  else if(action==='load'&&job&&job.from===site&&!f.quayCargoRig&&validRig){
   f.quayCargoRig=rig.key;f.quayCargoPark=rig.park;
  }else if(action==='deliver'&&job&&job.to===site&&validRig&&rig.key===f.quayCargoRig){
   state.credits+=job.pay;f.quayLoadsPaid=count+1;
   delete f.quayManifest;delete f.quayCargoRig;delete f.quayCargoPark;
  }else return false;
  try{if(save())return true;}catch{/* Restore the signed load for retry on a storage exception. */}
  for(const k of ['quayManifest','quayCargoRig','quayCargoPark','quayLoadsPaid']){
   if(Object.hasOwn(before,k))f[k]=before[k];else delete f[k];
  }
  state.credits=credits;return false;
 }
 const api={names,routes,contacts,offers,change};
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
 root.VoidQuayJobs=api;
})(globalThis);
