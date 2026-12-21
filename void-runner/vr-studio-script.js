// A row is a continuous exchange. Speaker order uses 0 director, 1 first actor, 2 second actor.
(function(root){
 const lines=[];
 function rows(order,source,tags){
  return source.trim().split('\n').map((row,i)=>row.split('|').map((text,j)=>{
   const w=Number(order[j]),tag='['+tags[(i+j)%tags.length]+']';
   const id=lines.length;
   lines.push({w,text,tag});
   return id;
  }));
 }
 const playful=['playfully','sarcastic','chuckles','dramatically','whispers'];
 const banter=rows('120',`
My agent promised wider exposure.|Have you tried opening the blinds?|Keep those shut. We're behind on rent.
I do my own stunts.|You sprained a wrist signing a selfie.|And spelled your name wrong.
I'm ready for my close-up.|Your ego needs a wide shot.|Fetch the fisheye lens.
My fans are outside.|Those are debt collectors.|Let them in. We need extras.
My smile just broke the internet.|You unplugged the router.|Plug it back in, superstar.
Is this my good side?|Turn another quarter mile.|Hold there. Perfect.
I have a magnetic personality.|That explains all the cutlery.|Lose the forks before we roll.
I brought my own lighting.|That's a police drone.|Nobody look directly at it.
My last film went viral.|So did the entire editing suite.|Quarantine the trailer.
Can I get a little more heat?|Dinner first, darling.|The thermostat's locked.
Do you believe in love at first sight?|Can we get a second opinion?|I've seen the rushes. Pass.
I was promised top billing.|Check your electricity bill.|You're paying for the spotlight.
I'm a method actor.|What's the method for learning lines?|Apparently it's classified.
I can cry on cue.|Show her the contract.|Page four. Royalties.
I hear sparks when we touch.|Your sleeve is shorting out.|Kill the power, Casanova.
I need a private trailer.|There's a van downstairs.|Share it with the fog machine.
My voice has incredible range.|Three streets at least.|Inside voices, please.
I'm the face of luxury.|You're on a vending machine.|Best coffee on the block.
I could get lost in your eyes.|Your map subscription expired.|The exit's behind you.
I never kiss and tell.|You issue press releases.|Embargo those until Friday.
I thought we'd have chemistry.|I barely passed physics.|Just hit your marks.
I bring something special to every set.|Is that why we change the locks?|Security has a list.
My cheekbones were sculpted by hand.|On a payment plan.|Keep the receipt.
I've got a very sensitive mic.|Has it heard the reviews?|Spare it the trauma.
I could play both leads.|Who's going to play the audience?|My mum said she'd come.
My last date was electric.|You took a charger to dinner?|Did it pick up the tab?
I like a little danger.|Try arriving on time.|Tomorrow at six. Terrifying.
I'm the whole package.|Can we return it unopened?|We're past the deadline.
My hologram has a million followers.|And a better agent.|See if it's free on Tuesday.
Can you feel the tension?|That's the boom cable.|Watch your step.
My lips are sealed.|Finally, a silent picture.|Sound department owes me a drink.
I'm trained in stage combat.|You lost a fight with a curtain.|That curtain had experience.
Is this script written by a machine?|A machine would check the spelling.|It's a first draft, thank you.
I only work with stars.|We can turn the ceiling on.|Save that for the finale.
I need a little direction.|Try north.|That's actually your mark.
I want a body double.|I'd settle for a coffee double.|Make mine a triple.
I've got an opening tonight.|So does the noodle bar.|Book us a table for three.
Do I get a love scene?|You and the mirror, take one.|That one's a documentary.
I've been rehearsing my acceptance speech.|For the parking ticket?|Keep it under thirty seconds.
I was born for the silver screen.|Shame we shoot in neon.|We'll fix it in post.
`,playful);
 const events=rows('10',`
What's my next line?|Read the cue above the lens.
I've gone completely blank.|Start with the last word you remember.
Sorry, it's the way she said it!|Deep breaths. Straight face.
I can't look at her without laughing.|Look at the lamp instead.
Why is the lens blinking?|Battery swap. We're back.
Am I supposed to be upside down?|Fixed the stabilizer. Carry on.
Is that your ringtone?|Admin can wait. Silent mode.
Your wrist says urgent.|It's a lunch poll. Resume.
Do I get overtime?|You get the rest of this sentence.
My agent wants a raise.|Tell him to stand on a box.
Why am I playing a submarine?|Wrong file. Here comes page two.
It says exterior, moon.|Old draft. Refresh your tablet.
Did we just lose the sun?|Dimmer slipped. Light's back.
Everything's pink!|That's the party preset. Resetting.
Release the kraken!|Save it for the pirate sequel.
Objection, your honor!|Wrong courtroom. Back in character.
Wait, were we rolling?|That was rehearsal. Now we roll.
Did you catch my good side?|The lens cap was on. Again, please.
Could a robot do this?|One more ad lib and we find out.
You wouldn't actually replace me?|The android's on standby. Impress me.
`,['sighs','frustrated','laughs','clears throat']);
 const commands=rows('0',`
Places, everyone.
Action!
Cut!
Reset positions.
Switch roles.
Change camera angle.
Close-up, please.
Give me a wider shot.
More dramatic!
A little more romance.
Make it ridiculous.
Surprise me. Improvise.
Take it from the beginning.
That's a wrap.
Welcome to the studio. Talent is optional. Following directions isn't.
Do you want a starring role, or are you just here to admire the talent?
Alright, beautiful people. Places, please.
Save the flirting until I'm recording.
Sweetheart, the camera is over here.
Whatever happens, nobody mention this to Admin.
Pick a script. I'll make you look expensive.
We have a special effects budget of absolutely nothing.
More chemistry, less buffering.
`,['clears throat','dramatically','playfully']).flat();
 const success=rows('0',`
Congratulations. That might actually be usable.
Print it before somebody improves it.
That look just sold the trailer.
Beautiful timing. Keep that one.
Now that was worth the overtime.
I forgot I was holding my breath.
We have our ending.
That's how you land a joke.
Somebody save that before the power goes.
I see a sequel in your future.
Even the sound guy smiled.
Perfect. Nobody move a pixel.
That's the poster right there.
You made the cheap seats blush.
Take a bow. You earned it.
`,['playfully','chuckles','dramatically']).flat();
 const failed=rows('0',`
Who approved that dialogue?
Again, with fewer questionable decisions.
My lens just filed a complaint.
That pause lasted an entire fiscal year.
Try it once with the words in order.
Did we lose the plot in traffic?
I'm going to pretend that was rehearsal.
Even the subtitles gave up.
Please tell me we have another angle.
I think the boom mic stole that scene.
Let's leave that one in the vault.
The floor has more emotional range.
I asked for tension. You gave me a headache.
Can somebody reboot the chemistry?
Well, there's our blooper reel.
`,['frustrated','sighs','sarcastic']).flat();
 const roles=['Lead actor','Supporting actor','Guest star','Undercover detective','Corporate executive','Maintenance technician','Background performer','Assistant director','Spectator'];
 const cues=rows('0',`
You're the lead. Own the ending.
Back them up. Feed them a line.
Guest star, make an entrance.
Detective, get a confession.
Boss, tell us what this costs.
Technician, diagnose the problem.
You're in the background. Keep it subtle.
You're my second. Call the shot.
Enjoy the show. Stay clear of the lens.
`,['playfully','dramatically']).flat();
 const movies=[
 ['Unauthorized Access','A hacker charms security at a restricted terminal.','Show me the badge you stole.'],
 ['After-Hours Maintenance','An implant repair goes hilariously wrong.','Did you try turning the charm off and on?'],
 ['The Personal Assistant','An executive interviews a very bold applicant.','Can you start yesterday?'],
 ['Undercover After Dark','Two nightclub performers share an alibi.','Then why are there three names on the bill?'],
 ['Close Encounters of the Cybernetic Kind','Two androids decode a human date.','That was a dinner invitation.'],
 ['The Casting Couch Chronicles','An audition for the most demanding seat in show business.','Give me furniture with emotional depth.']
 ].map(([title,pitch,line])=>({title,pitch,line}));
 const scenes=rows('1212',`
Officer, I seem to have stolen your heart.|My badge too. Step away from the terminal.|Can I keep your number?|It's on the arrest report.
My implant keeps buzzing after midnight.|Let me check your connections.|Is it serious, technician?|You've paired with the neighbor's fridge.
As your assistant, I've cleared your calendar.|I had a merger at nine.|Now you have dinner with me.|That's an aggressive takeover.
Detective, we were on stage all night.|Together. Ask the bartender.|We even took a bow.|Unfortunately, so did our alibi.
Human courtship detected. Initiating handshake.|Error. Both palms are overheating.|Should we merge our calendars?|Only if you promise to back me up.
I'm auditioning for the lead.|Wonderful. Play a couch with a secret.|I've supported some very powerful people.|You're hired. Can you start as a chair?
`,playful);
 const reactions=rows('12',`
That's my cue!|Right on the beat.
Word for word. Impressive.|Somebody did the reading.
You make it sound easy.|Now I get the plot.
Is that in my copy?|It is now.
I can work with that.|I can't believe that fits.
You just rewrote the ending.|Keep it. Lose the original.
That line usually costs me a drink.|Make it two.
Are you always this smooth?|Only on slippery floors.
I felt that in my circuits.|Somebody ground her.
That's a poster pose.|For a wanted notice.
Freeze right there!|I'm sketching this for evidence.
What a silhouette.|Move over, you're in my light.
Breathe with me.|Slowly. We've got time.
First time under the lights?|Imagine we're all offline.
I've got your next line.|We'll cover for you.
Finally, competition!|Two egos. One doorway.
That's my spotlight.|Split it down the middle.
My agent should meet you.|His mirror would get jealous.
Is that a date?|Check with scheduling.
Careful, I might say yes.|Get that in writing.
You're making me blush.|That's the neon, darling.
`,playful);
 const data={lines,banter,events,commands,success,failed,roles,cues,movies,scenes,reactions};
 if(typeof module==='object')module.exports=data;
 else root.VoidStudioScript=data;
})(globalThis);
