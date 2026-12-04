/* Optional conversation with Admin. Each subtitle is also the lookup key for its recording. */
(function(root){
 const primary=[
  "Oh, someone finally tried selling you WarFlying? Let me guess. Credits, fame, your name at the top of the leaderboard?",
  "Started out with pilots scanning signals while traveling between systems. Now it's practically a professional sport.",
  "Everyone loves WarFlying. Pilots broadcast their runs, people follow their favorite competitors, and half the damn universe seems obsessed with that leaderboard.",
  "But think about what they're actually asking you to do. Fly around, collect signals, and voluntarily hand over everything you find.",
  "Every new signal you discover counts toward your ranking once you submit it. Finding the same signal over and over won't get you anywhere. They want you out there finding new ones.",
  "Who do you think uses all that information? Bounty hunters, for one. Those scans help them locate people who might not want to be found.",
  "And the beautiful part? They don't even have to pay most of you. Just put your name on a leaderboard and suddenly you're doing their work for free.",
  "Reach number one and they'll give you some credits. Meanwhile, somebody else might lose their freedom because of a signal you picked up on your way to deliver cargo.",
  "I'm not telling you what to do. Just understand what you're participating in.",
  "There's a difference between discovering something and deciding everyone else deserves to know about it."
];
 const pools={
  "Privacy and surveillance": [
    "Privacy used to be something people fought for. Now they trade it for leaderboard positions.",
    "They turned surveillance into entertainment. You've got to admire the marketing, if nothing else.",
    "Just because someone broadcasts a signal doesn't mean they want their whereabouts published across five systems.",
    "Information is a currency. WarFlying participants just haven't figured out who's getting rich.",
    "Not everyone hiding from someone is a criminal.",
    "Funny how everyone wants privacy until there's a reward for invading someone else's.",
    "Collecting information and distributing information are two very different things. Apparently, nobody bothers explaining that when they sell you the app."
  ],
  "Bounty hunters": [
    "Imagine spending six months hiding from a bounty hunter, only to have some idiot chasing a high score give away your location.",
    "Bounty hunters must love WarFlying. Thousands of unpaid scouts doing the difficult part of their job.",
    "You see a point on your leaderboard. A bounty hunter sees a potential payday.",
    "That signal you picked up might belong to someone running from a corporation, an abusive partner, or someone they owe money to. You don't know.",
    "A bounty hunter doesn't need to follow someone across five systems anymore. They can let enthusiastic amateurs do half the work.",
    "Somewhere out there, someone's wondering how a bounty hunter found them. Meanwhile, the person responsible is celebrating their new leaderboard ranking."
  ],
  "Sarcastic and cynical": [
    "Congratulations. You've been recruited into a surveillance network, and they didn't even have to give you a uniform.",
    "Nothing gets people to abandon their principles faster than a shiny leaderboard.",
    "Put a scoreboard on something and people will compete to do almost anything.",
    "They made spying socially acceptable. Hell, they made it fashionable.",
    "Surveillance with celebrity endorsements. What a wonderful universe we live in.",
    "Apparently flying a spaceship wasn't exciting enough. Now everyone needs a high score.",
    "Some pilots spend more time checking their ranking than checking their fuel.",
    "Nothing says financial responsibility like burning fuel chasing a mysterious radio signal.",
    "You haven't experienced true disappointment until someone overtakes your ranking while you're asleep. Or so I'm told.",
    "Imagine explaining to someone that their privacy was worth exactly one leaderboard point."
  ],
  "Popularity and WarFlying culture": [
    "You'd be surprised how many people watch WarFlying broadcasts. Some of the top pilots are practically celebrities.",
    "Corporates, smugglers, freight haulers, mercenaries. Doesn't matter who you are. Everyone wants their name on that board.",
    "Some people couldn't care less about who controls the systems. They just want to be number one.",
    "People who wouldn't normally share a drink will sit together watching a WarFlying broadcast.",
    "Politics, territory, corporate profits. Some people are tired of hearing about all of it. They'd rather watch someone break a WarFlying record.",
    "I understand the appeal. You're flying between systems anyway, so why not compete? That's exactly what makes the whole thing so effective.",
    "Reach number one and suddenly everyone knows your name. Apparently, that's worth more to some people than their principles."
  ],
  "The Function and society": [
    "The Function doesn't need eyes everywhere when everyone is volunteering to be their eyes.",
    "People complain about corporate surveillance, then spend their weekends collecting information for strangers.",
    "Plenty of people hate the Function. Plenty of others are too busy checking their WarFlying rankings to care.",
    "Why build another surveillance station when you can convince every freight pilot to become one?",
    "People spend all day working for the corporates. WarFlying makes them feel like they're doing something for themselves. That's what makes it such an effective distraction.",
    "The Function controls the shipping lanes, but the leaderboard is where ordinary pilots get to feel important. Makes you wonder who's really benefiting.",
    "Give people something to compete over and they'll stop asking uncomfortable questions."
  ],
  "Advice to the player": [
    "Collect information if you want. Information can keep you alive. Just be careful who you give it to.",
    "Your device belongs to you. The information on it should belong to you too.",
    "I'm not going to think less of you for participating. But don't pretend it's just a harmless game.",
    "Next time you're scanning, ask yourself whether you'd want someone doing the same thing to you.",
    "The universe is full of signals. Most people fly right past them. Sometimes that's probably for the best.",
    "You're going to be flying between systems anyway. What you choose to do with the information you collect is your business.",
    "Just don't get so distracted chasing signals that you forget who's flying the ship.",
    "Get yourself to number one and come back here. I'll even pretend I'm impressed.",
    "Just remember, you don't owe anyone your information because they sold you an app."
  ]
};
 const lines=Object.values(pools).flat();
 const topics=Object.values(pools).map(pool=>pool.map(text=>lines.indexOf(text)));
 function unlocked(flags){
  return (root.VoidAccount?.user&&root.VoidAccount.adminWarFlyingStage>=1)||flags.adminWarFlyingKnown===true||Number.isInteger(flags.warflyingSellerDeclinedCount)||Number(flags.warflyingSellerMission)>0;
 }
 let syncing=false,retryAt=0;
 async function sync(flags){
  const account=root.VoidAccount;
  const stage=flags.adminWarFlyingHeard?3:flags.adminWarFlyingHint||flags.adminWarFlyingHintPending?2:flags.adminWarFlyingKnown?1:0;
  if(!account?.user||!stage||syncing||Date.now()<retryAt||(!flags.adminWarFlyingHintPending&&stage<=account.adminWarFlyingStage))return;
  const uid=account.user.uid;
  try{
   syncing=true;
   let notify=false;
   if(stage>(account.adminWarFlyingStage||0))notify=await account.advanceAdminWarFlying(stage);
   if(account.user?.uid!==uid||state.story.flags!==flags)return;
   if(stage>=2&&flags.adminWarFlyingHintPending){
    delete flags.adminWarFlyingHintPending;flags.adminWarFlyingHint=true;save();
    if(notify)announce('Admin might know more about WarFlying.');
   }
  }catch{retryAt=Date.now()+15000;}finally{syncing=false;}
 }
 function finishSeller(flags){
  if(flags.adminWarFlyingHint)return;
  if(root.VoidAccount?.user){
   flags.adminWarFlyingHintPending=true;save();sync(flags);
  }else{
   flags.adminWarFlyingHint=true;save();announce('Admin might know more about WarFlying.');
  }
 }
 function followUp(flags,rng=Math.random){
  const last=Number(flags.adminWarFlyingLast);
  const used=new Set(String(flags.adminWarFlyingUsed||'').split(',').filter(Boolean).map(Number));
  if(used.size>=lines.length)used.clear();
  const available=topics.filter(topic=>topic.some(i=>!used.has(i)));
  const otherTopics=available.filter(topic=>!topic.includes(last));
  const choices=otherTopics.length?otherTopics:available;
  const eligible=choices[Math.floor(rng()*choices.length)].filter(i=>!used.has(i));
  const i=eligible[Math.floor(rng()*eligible.length)];
  used.add(i);flags.adminWarFlyingUsed=[...used].join(',');flags.adminWarFlyingLast=i;
  return lines[i];
 }
 function conversation(){
  const flags=state.story.flags;
  const first=!flags.adminWarFlyingHeard&&!(root.VoidAccount?.user&&root.VoidAccount.adminWarFlyingStage>=3);
  const texts=first?primary:[followUp(flags)];
  if(!first)save();
  talk('',texts.map(text=>({who:'Admin',text,unvoiced:!root.VoidVoiceClips?.has('admin',text)})),()=>{
   if(first){flags.adminWarFlyingHeard=true;save();sync(flags);}
   resumeWalking();
  },'RETURN TO DISTRICT','The Darknet District');
 }
 function menu(normal){
  return root.talkChoice([{who:'Admin',text:'Speak with Admin',silent:true}],[
   {label:'Speak with Admin',run:normal},{label:'Ask about WarFlying.',run:conversation},
   {label:'Leave',leave:true,run:resumeWalking}
  ],'The Darknet District',{menu:true});
 }
 const api={primary,pools,unlocked,followUp,menu,sync,finishSeller};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VoidAdminWarFlying=api;
})(globalThis);
