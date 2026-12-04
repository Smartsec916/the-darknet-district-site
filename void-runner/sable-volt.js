/* Optional social dialogue for Sable Volt, the Old Town resident. */
(function(root){
 'use strict';
 const socialLines={
  "greeting": [
    "Oh, hey. Didn't realize you were coming over.",
    "Hey there. How's the city treating you?",
    "Don't think we've properly met. I'm Sable Volt.",
    "Hey. Nice to have someone to talk to for a change.",
    "You caught me doing absolutely nothing productive.",
    "Hello. Everything good?",
    "I was just enjoying a little quiet. You're welcome to join me.",
    "Oh, it's you. Good to see you.",
    "Taking a break from whatever trouble you've gotten yourself into?",
    "Hey. What's on your mind?",
    "I usually keep to myself, but I don't mind company.",
    "You seem familiar. Maybe I've seen you around the District."
  ],
  "herself": [
    "Sable Volt. Yeah, there's a story behind the name. Maybe another time.",
    "I'm pretty simple, actually. Good music, good food, and a little peace and quiet.",
    "I'm not particularly mysterious. People just assume that when you're quiet.",
    "I like watching the city. You notice interesting things when you're not trying to be noticed.",
    "I'm usually better at listening than talking.",
    "I don't need much to be happy. Which is convenient, considering what everything costs.",
    "Some people need to be surrounded by others. I'm perfectly happy with my own company.",
    "I have my moments. They're just usually not public.",
    "I'm a little selective about who I spend my time with. Nothing personal.",
    "I probably think too much. Occupational hazard of being quiet."
  ],
  "city": [
    "There's something beautiful about this city when you're not in a hurry.",
    "I like walking around when the streets aren't too crowded.",
    "You can live here for years and still find places you've never noticed.",
    "The city looks better when you're not staring at your device.",
    "Everyone here seems to be chasing something. Credits, status, someone who owes them money.",
    "The food stalls are probably my favorite part of the city.",
    "Sometimes I think the city makes enough noise for all of us.",
    "It's not perfect, but it feels like home.",
    "I don't mind the security checkpoints. I just wish they'd stop making everything feel so clinical.",
    "There are some surprisingly peaceful corners of NeoChinatown. You just have to find them."
  ],
  "iris": [
    "Iris? Yeah, I know her. She's good company.",
    "I like Iris. She's refreshingly straightforward.",
    "Sometimes I forget Iris is an android. Then she remembers something I said three months ago.",
    "She's surprisingly easy to talk to.",
    "Iris notices things most people miss. I appreciate that about her.",
    "I've spent a few evenings talking with Iris. She's got an interesting perspective on people.",
    "Iris has a better sense of humor than some people give her credit for.",
    "If you ever need something at the District, Iris will take care of you."
  ],
  "admin": [
    "Admin's a good guy. A little opinionated, but aren't we all?",
    "I trust Admin. That's not something I say about many people around here.",
    "He's always got something interesting to say, even when you didn't ask.",
    "Admin and I get along. He doesn't make silence awkward.",
    "I stop by the District occasionally. It's nice seeing familiar faces.",
    "Admin cares more about people than he probably lets on.",
    "Ask Admin about something he's passionate about and suddenly you've lost an hour.",
    "Between Admin and Iris, the District feels a little more welcoming than most places."
  ],
  "friendly": [
    "You know, you're pretty easy to talk to.",
    "I'm glad you came over.",
    "It's nice having a conversation that doesn't involve buying something.",
    "You seem like you've got some interesting stories.",
    "You don't have to fill every silence, you know. I'm comfortable with it.",
    "I think I could get used to seeing you around.",
    "You're good company. I mean that.",
    "Sometimes a decent conversation is all you need.",
    "You have a surprisingly calming presence.",
    "Come say hello whenever you see me. I don't mind."
  ],
  "flirt": [
    "I was wondering when you'd come talk to me.",
    "You're a little distracting, you know that?",
    "I wouldn't mind seeing more of you.",
    "I don't usually enjoy being interrupted. You're becoming an exception.",
    "You have a nice smile. You should use it more often.",
    "Careful. I might start looking forward to these little conversations.",
    "I was going to leave, but suddenly I'm not in much of a hurry.",
    "You're making it unusually difficult to enjoy my own company.",
    "Is it just me, or do we keep finding excuses to talk?",
    "I like the way you look at me.",
    "You know, you're considerably more interesting up close.",
    "Maybe next time we could find somewhere a little quieter.",
    "I don't flirt very often. Apparently, I'm making exceptions today.",
    "You make me smile more than I'd like to admit.",
    "If you're trying to get my attention, you've been doing a pretty good job."
  ],
  "bold": [
    "I was hoping I'd run into you today. Don't make a big deal out of it.",
    "I'd invite you somewhere private, but then you'd probably realize how boring I actually am.",
    "You're dangerously easy to get comfortable with.",
    "You know, we could spend some time together without pretending this is a coincidence.",
    "I think I'd enjoy having you all to myself for an evening.",
    "You're making me feel a little less introverted. That's suspicious.",
    "I wonder what you'd be like somewhere without an audience.",
    "If you asked me out, I probably wouldn't say no.",
    "I'm starting to think you're my favorite distraction.",
    "Stay a little longer. I'm enjoying this."
  ],
  "compliment": [
    "Oh. That's really sweet of you.",
    "You think so? Thank you.",
    "Well, that's going to make me smile for the next hour.",
    "You're rather charming when you want to be.",
    "I wasn't expecting that. In a good way.",
    "Careful, compliments like that might encourage me.",
    "You're making me blush. Let's pretend you didn't notice.",
    "Thank you. It's nice hearing that from you."
  ],
  "goodbye": [
    "Take care of yourself, okay?",
    "It was nice talking to you.",
    "I'll probably be around.",
    "Don't be a stranger.",
    "Enjoy the rest of your evening.",
    "Come find me again sometime.",
    "Stay safe out there. This city can be unpredictable.",
    "See you around, hopefully.",
    "I'm glad you stopped.",
    "Until next time."
  ],
  "flirtyGoodbye": [
    "Leaving already? That's unfortunate.",
    "I'll try not to miss you too much.",
    "Come back before I forget how charming you are.",
    "I'll be here. Well, not specifically waiting for you. Probably.",
    "Next time, stay a little longer.",
    "You've given me something pleasant to think about.",
    "See you later, handsome.",
    "See you later, beautiful.",
    "I'm looking forward to next time."
  ]
};
 const topics={
  herself:'Tell me about yourself.',city:'What do you like about NeoChinatown?',
  iris:'How do you know Iris?',admin:'What do you think of Admin?',friendly:'Just keeping you company.'
 };
 const groups={greeting:'Initial greetings',...topics,flirt:'Subtle flirting',bold:'Bolder flirting',
  compliment:'Receiving a compliment',goodbye:'Farewells',flirtyGoodbye:'Farewells after flirting'};
 const chances=[[11,'sableFlirt11',65],[7,'sableFlirt7',50],[4,'sableFlirt4',35],[2,'sableFlirt2',20],[1,'sableFlirt1',10]];
 function chance(count,settings={}){
  const [,key,fallback]=chances.find(([start])=>count>=start)||chances.at(-1);
  return (settings[key]??fallback)/100;
 }
 // Reopening or reloading only resumes the last meeting. A fresh conversation needs
 // a substantive reply followed by time spent back in active play.
 function begin(flags,activeMs,settings={},random=Math.random){
  const count=flags.sableConversations||0;
  if(!count||(flags.sableExchanged&&activeMs-(flags.sableLastTalkMs||0)>=60000)){
   flags.sableConversations=Math.min(count+1,1000000);
   flags.sableFlirtRoll=!flags.sableFriendsOnly&&random()<chance(flags.sableConversations,settings);
   flags.sableExchanged=false;
   flags.sableFlirted=false;
   flags.sableHello=count?nextLine(flags,'greeting'):socialLines.greeting[2];
  }
  flags.sableLastTalkMs=activeMs;
  return flags.sableHello;
 }
 function nextLine(flags,topic,gender){
  let lines=socialLines[topic];
  if(topic==='flirtyGoodbye')lines=lines.filter(text=>
   (text!=='See you later, handsome.'||gender==='male')&&(text!=='See you later, beautiful.'||gender==='female'));
  if(topic==='greeting'&&flags.sableConversations>1)lines=lines.filter(text=>!text.includes("properly met"));
  const key='sableLine_'+topic,index=(flags[key]||0)%lines.length;
  flags[key]=(index+1)%lines.length;
  return lines[index];
 }
 function canFlirt(flags){return flags.sableFlirtRoll===true&&flags.sableFriendsOnly!==true;}
 function preferFriends(flags){flags.sableFriendsOnly=true;flags.sableFlirtRoll=false;flags.sableFlirted=false;}
 function socialize(){
  const flags=state.story.flags,settings=root.VoidBalance?.values||{};
  const activeMs=()=>flags.gc_activeMs||0;
  const persist=()=>{if(!root.VoidDevTest?.active)save();};
  const line=text=>{
   const original={who:'sable-volt',text};
   const edited=root.VoidMissionContent?.mapLine(root.VoidLiveContent?.env,original)||original;
   return {...edited,ambient:true,unvoiced:!root.VoidVoiceClips?.has(edited.who,edited.text,true)};
  };
  function reply(topic){
   flags.sableExchanged=true;
   if(topic==='friendly'&&canFlirt(flags)&&!flags.sableFlirted)topic='flirt';
   if(topic==='flirt'||topic==='bold')flags.sableFlirted=true;
   menu(nextLine(flags,topic));
  }
  function goodbye(){
   flags.sableLastTalkMs=activeMs();
   const topic=canFlirt(flags)&&flags.sableFlirted?'flirtyGoodbye':'goodbye';
   const text=nextLine(flags,topic,root.VoidCharacterCreator?.stored()?.base||root.VoidAccount?.character?.gender);
   persist();
   talk('',[line(text)],resumeWalking,'LEAVE','Sable Volt');
  }
  function menu(text){
   flags.sableLastTalkMs=activeMs();
   persist();
   const choices=Object.entries(topics).map(([topic,label])=>({label,run:()=>reply(topic)}));
   choices.push({label:'You look lovely today.',run:()=>reply('compliment')});
   if(canFlirt(flags)){
    choices.push({label:'Share a smile.',run:()=>reply('flirt')});
    if(flags.sableConversations>=(settings.sableBoldAfter??7))choices.push({label:'Stay a little closer.',run:()=>reply('bold')});
   }
   if(!flags.sableFriendsOnly)choices.push({label:'I’d like to keep things friendly.',run:()=>{preferFriends(flags);reply('friendly');}});
   choices.push({label:'Say goodbye.',leave:true,run:goodbye});
   return root.talkChoice([line(text)],choices,'Sable Volt',{menu:true,cancel:resumeWalking});
  }
  return menu(begin(flags,activeMs(),settings));
 }
 const api={socialLines,groups,chance,begin,nextLine,canFlirt,preferFriends,socialize};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.VoidSableVolt=api;
})(globalThis);
