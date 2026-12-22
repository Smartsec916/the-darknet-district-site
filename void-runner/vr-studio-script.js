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
 // Separate indices keep every original take and its audio path stable.
 const direction={lines:[
  {"w":0,"text":"Visitor on set. Look busy.","tag":"[confidently]"},
  {"w":1,"text":"I'm reading the script.","tag":"[curious]"},
  {"w":2,"text":"She means right side up.","tag":"[chuckles]"},
  {"w":0,"text":"Someone's at the door.","tag":"[confidently]"},
  {"w":1,"text":"Are they with casting?","tag":"[curious]"},
  {"w":2,"text":"If they brought lunch, they're with me.","tag":"[chuckles]"},
  {"w":0,"text":"Come in. Mind the cable.","tag":"[confidently]"},
  {"w":1,"text":"We lost a producer there.","tag":"[curious]"},
  {"w":2,"text":"She found a better job on the floor.","tag":"[chuckles]"},
  {"w":0,"text":"Fresh eyes. Just in time.","tag":"[confidently]"},
  {"w":1,"text":"Do we look convincing?","tag":"[curious]"},
  {"w":2,"text":"From the doorway, absolutely.","tag":"[chuckles]"},
  {"w":0,"text":"New scene. You're both spies.","tag":"[confidently]"},
  {"w":1,"text":"Do we know each other?","tag":"[curious]"},
  {"w":2,"text":"Only by our terrible aliases.","tag":"[chuckles]"},
  {"w":0,"text":"Picture a moonlit balcony.","tag":"[confidently]"},
  {"w":1,"text":"I see a mattress.","tag":"[curious]"},
  {"w":2,"text":"Squint a little harder.","tag":"[chuckles]"},
  {"w":0,"text":"We open on a secret.","tag":"[confidently]"},
  {"w":1,"text":"I know the ending.","tag":"[curious]"},
  {"w":2,"text":"You read the wrong page.","tag":"[chuckles]"},
  {"w":0,"text":"Two strangers. One last train.","tag":"[confidently]"},
  {"w":1,"text":"Are we late?","tag":"[curious]"},
  {"w":2,"text":"We've got a whole second act.","tag":"[chuckles]"},
  {"w":0,"text":"One spot open. Who's in?","tag":"[playfully]"},
  {"w":1,"text":"I can share the spotlight.","tag":"[playfully]"},
  {"w":2,"text":"It's a very small light.","tag":"[playfully]"},
  {"w":0,"text":"Casting call. Any volunteers?","tag":"[playfully]"},
  {"w":1,"text":"Is experience required?","tag":"[playfully]"},
  {"w":2,"text":"Have you met us?","tag":"[playfully]"},
  {"w":0,"text":"You could step in this time.","tag":"[playfully]"},
  {"w":1,"text":"Do they get my trailer?","tag":"[playfully]"},
  {"w":2,"text":"You mean the folding chair?","tag":"[playfully]"},
  {"w":0,"text":"Take a role or watch us work.","tag":"[playfully]"},
  {"w":1,"text":"I vote for an audience.","tag":"[playfully]"},
  {"w":2,"text":"I vote for a witness.","tag":"[playfully]"},
  {"w":0,"text":"Original cast, you're up.","tag":"[confidently]"},
  {"w":1,"text":"We've got a critic.","tag":"[curious]"},
  {"w":2,"text":"Better give them a good seat.","tag":"[chuckles]"},
  {"w":0,"text":"Our guest is watching.","tag":"[confidently]"},
  {"w":1,"text":"Is that a good sign?","tag":"[curious]"},
  {"w":2,"text":"Nobody's asked for a refund yet.","tag":"[chuckles]"},
  {"w":0,"text":"Keep the cast as billed.","tag":"[confidently]"},
  {"w":1,"text":"My name's on the poster?","tag":"[curious]"},
  {"w":2,"text":"In very small print.","tag":"[chuckles]"},
  {"w":0,"text":"Spectator in the house.","tag":"[confidently]"},
  {"w":1,"text":"Do I bow now?","tag":"[curious]"},
  {"w":2,"text":"Save it for the applause.","tag":"[chuckles]"},
  {"w":0,"text":"Make room for our guest star.","tag":"[excited]"},
  {"w":1,"text":"I'll keep your tea warm.","tag":"[playfully]"},
  {"w":2,"text":"Come on in. Follow my lead.","tag":"[warmly]"},
  {"w":0,"text":"You're on the call sheet now.","tag":"[excited]"},
  {"w":1,"text":"They get a proper credit?","tag":"[playfully]"},
  {"w":2,"text":"I had to spell mine twice.","tag":"[warmly]"},
  {"w":0,"text":"New partner on this take.","tag":"[excited]"},
  {"w":1,"text":"I'll watch the monitor.","tag":"[playfully]"},
  {"w":2,"text":"I'll give you the cue.","tag":"[warmly]"},
  {"w":0,"text":"First day on set?","tag":"[excited]"},
  {"w":1,"text":"I was nervous too.","tag":"[playfully]"},
  {"w":2,"text":"Just breathe and hit your mark.","tag":"[warmly]"},
  {"w":0,"text":"We're changing the cast.","tag":"[confidently]"},
  {"w":1,"text":"Am I being replaced?","tag":"[curious]"},
  {"w":2,"text":"Don't worry. Your ego can stay.","tag":"[chuckles]"},
  {"w":0,"text":"Swap places for this one.","tag":"[confidently]"},
  {"w":1,"text":"Can I direct instead?","tag":"[curious]"},
  {"w":2,"text":"You can point at things quietly.","tag":"[chuckles]"},
  {"w":0,"text":"New faces in the frame.","tag":"[confidently]"},
  {"w":1,"text":"I was growing attached.","tag":"[curious]"},
  {"w":2,"text":"To the mirror, we know.","tag":"[chuckles]"},
  {"w":0,"text":"Switch it up. Same scene.","tag":"[confidently]"},
  {"w":1,"text":"Who gets my good side?","tag":"[curious]"},
  {"w":2,"text":"Both of them, apparently.","tag":"[chuckles]"},
  {"w":0,"text":"Find the blue tape.","tag":"[confidently]"},
  {"w":1,"text":"I found some red tape.","tag":"[curious]"},
  {"w":2,"text":"That's the budget department.","tag":"[chuckles]"},
  {"w":0,"text":"Half a step to your left.","tag":"[confidently]"},
  {"w":1,"text":"My left?","tag":"[curious]"},
  {"w":2,"text":"The one you haven't tried.","tag":"[chuckles]"},
  {"w":0,"text":"Give each other some space.","tag":"[confidently]"},
  {"w":1,"text":"How much?","tag":"[curious]"},
  {"w":2,"text":"Enough for the plot.","tag":"[chuckles]"},
  {"w":0,"text":"Back to your marks.","tag":"[confidently]"},
  {"w":1,"text":"My mark moved.","tag":"[curious]"},
  {"w":2,"text":"It's stuck to your shoe.","tag":"[chuckles]"},
  {"w":0,"text":"Let's try something with more chemistry.","tag":"[dramatically]"},
  {"w":1,"text":"I failed chemistry.","tag":"[hesitates]"},
  {"w":2,"text":"We noticed.","tag":"[sarcastically]"},
  {"w":0,"text":"One quiet rehearsal.","tag":"[dramatically]"},
  {"w":1,"text":"Can I whisper my lines?","tag":"[hesitates]"},
  {"w":2,"text":"Start by finding them.","tag":"[sarcastically]"},
  {"w":0,"text":"Run it once without the camera.","tag":"[dramatically]"},
  {"w":1,"text":"What's the red light for?","tag":"[hesitates]"},
  {"w":2,"text":"That's the coffee machine.","tag":"[sarcastically]"},
  {"w":0,"text":"This one's just for timing.","tag":"[dramatically]"},
  {"w":1,"text":"I brought a stopwatch.","tag":"[hesitates]"},
  {"w":2,"text":"I brought a calendar.","tag":"[sarcastically]"},
  {"w":0,"text":"Sound rolling. Camera ready.","tag":"[confidently]"},
  {"w":1,"text":"Is this my big moment?","tag":"[curious]"},
  {"w":2,"text":"It was, a second ago.","tag":"[chuckles]"},
  {"w":0,"text":"Quiet on set. Here we go.","tag":"[confidently]"},
  {"w":1,"text":"I'm completely still.","tag":"[curious]"},
  {"w":2,"text":"Your eyebrow's doing a monologue.","tag":"[chuckles]"},
  {"w":0,"text":"Keep this one in a single shot.","tag":"[confidently]"},
  {"w":1,"text":"No cuts at all?","tag":"[curious]"},
  {"w":2,"text":"Then we're going to need a plan.","tag":"[chuckles]"},
  {"w":0,"text":"Roll it. Nice and easy.","tag":"[confidently]"},
  {"w":1,"text":"Easy I can do.","tag":"[curious]"},
  {"w":2,"text":"Nice might take another pass.","tag":"[chuckles]"},
  {"w":0,"text":"Going wide on this one.","tag":"[confidently]"},
  {"w":1,"text":"Will the audience see my shoes?","tag":"[curious]"},
  {"w":2,"text":"And the price tags.","tag":"[chuckles]"},
  {"w":0,"text":"Camera coming round.","tag":"[confidently]"},
  {"w":1,"text":"Which side looks mysterious?","tag":"[curious]"},
  {"w":2,"text":"The one in shadow.","tag":"[chuckles]"},
  {"w":0,"text":"Let's get a reaction shot.","tag":"[confidently]"},
  {"w":1,"text":"Do you want surprise?","tag":"[curious]"},
  {"w":2,"text":"Tell her what we're being paid.","tag":"[chuckles]"},
  {"w":0,"text":"Hold for a close-up.","tag":"[confidently]"},
  {"w":1,"text":"How close?","tag":"[curious]"},
  {"w":2,"text":"I can see tomorrow's stubble.","tag":"[chuckles]"},
  {"w":1,"text":"I think we nailed that.","tag":"[excited]"},
  {"w":0,"text":"You think a lot of things.","tag":"[chuckles]"},
  {"w":2,"text":"Most of them aren't supported by evidence.","tag":"[playfully]"},
  {"w":1,"text":"Can we keep that one?","tag":"[excited]"},
  {"w":0,"text":"Already saved it.","tag":"[chuckles]"},
  {"w":2,"text":"Quick, back it up twice.","tag":"[playfully]"},
  {"w":1,"text":"I felt a real spark.","tag":"[excited]"},
  {"w":0,"text":"It looked great on camera.","tag":"[chuckles]"},
  {"w":2,"text":"I think the lamp just blew.","tag":"[playfully]"},
  {"w":1,"text":"Did we actually finish early?","tag":"[excited]"},
  {"w":0,"text":"Don't tell the studio.","tag":"[chuckles]"},
  {"w":2,"text":"We can still bill for lunch.","tag":"[playfully]"},
  {"w":0,"text":"Pick the next setup.","tag":"[confidently]"},
  {"w":1,"text":"Something with a chase?","tag":"[curious]"},
  {"w":2,"text":"I just sat down.","tag":"[chuckles]"},
  {"w":0,"text":"What should we shoot next?","tag":"[confidently]"},
  {"w":1,"text":"I've got a pitch.","tag":"[curious]"},
  {"w":2,"text":"Last time it was a musical.","tag":"[chuckles]"},
  {"w":0,"text":"Choose a scene from the board.","tag":"[confidently]"},
  {"w":1,"text":"Which one's the comedy?","tag":"[curious]"},
  {"w":2,"text":"Depends how badly we miss our cues.","tag":"[chuckles]"},
  {"w":0,"text":"New page, fresh start.","tag":"[confidently]"},
  {"w":1,"text":"Can I choose the ending?","tag":"[curious]"},
  {"w":2,"text":"Start by choosing a page.","tag":"[chuckles]"},
  {"w":0,"text":"Ready for another take?","tag":"[confidently]"},
  {"w":1,"text":"Define ready.","tag":"[curious]"},
  {"w":2,"text":"He's been rehearsing that excuse all morning.","tag":"[chuckles]"},
  {"w":0,"text":"Same scene, fresh slate.","tag":"[confidently]"},
  {"w":1,"text":"I know this one.","tag":"[curious]"},
  {"w":2,"text":"You said that on take six.","tag":"[chuckles]"},
  {"w":0,"text":"Let's go again from the top.","tag":"[confidently]"},
  {"w":1,"text":"Can we skip the middle?","tag":"[curious]"},
  {"w":2,"text":"That's where all the acting is.","tag":"[chuckles]"},
  {"w":0,"text":"One more for safety.","tag":"[confidently]"},
  {"w":1,"text":"That's what you said yesterday.","tag":"[curious]"},
  {"w":2,"text":"And look how safe we are.","tag":"[chuckles]"},
  {"w":0,"text":"Anybody seen my lens cap?","tag":"[confidently]"},
  {"w":1,"text":"Is it round and black?","tag":"[curious]"},
  {"w":2,"text":"It's on the lens.","tag":"[chuckles]"},
  {"w":0,"text":"Who left a sandwich on the dolly?","tag":"[confidently]"},
  {"w":1,"text":"It needed a tracking shot.","tag":"[curious]"},
  {"w":2,"text":"Best performance all day.","tag":"[chuckles]"},
  {"w":0,"text":"We're back between takes.","tag":"[confidently]"},
  {"w":1,"text":"I'll put the kettle on.","tag":"[curious]"},
  {"w":2,"text":"Save me the chipped mug.","tag":"[chuckles]"},
  {"w":0,"text":"What are you two discussing?","tag":"[confidently]"},
  {"w":1,"text":"Our next big project.","tag":"[curious]"},
  {"w":2,"text":"We're splitting a taxi.","tag":"[chuckles]"},
  {"w":0,"text":"That's our guest heading out.","tag":"[confidently]"},
  {"w":1,"text":"Thanks for the assist.","tag":"[curious]"},
  {"w":2,"text":"Come back for the premiere.","tag":"[chuckles]"},
  {"w":0,"text":"See you at the screening.","tag":"[confidently]"},
  {"w":1,"text":"Bring a friend.","tag":"[curious]"},
  {"w":2,"text":"We need both seats filled.","tag":"[chuckles]"},
  {"w":0,"text":"Guest star signing off.","tag":"[confidently]"},
  {"w":1,"text":"I'll save your chair.","tag":"[curious]"},
  {"w":2,"text":"I'll try to save your lines.","tag":"[chuckles]"},
  {"w":0,"text":"Thanks for dropping by.","tag":"[confidently]"},
  {"w":1,"text":"Watch the step on the way out.","tag":"[curious]"},
  {"w":2,"text":"It's got a better agent than us.","tag":"[chuckles]"},
  {"w":0,"text":"Hold it. Wrong mark.","tag":"[frustrated]"},
  {"w":1,"text":"I followed the arrow.","tag":"[hesitates]"},
  {"w":2,"text":"That's the fire exit. Back we go.","tag":"[playfully]"},
  {"w":0,"text":"Cut. We lost the focus.","tag":"[frustrated]"},
  {"w":1,"text":"I got distracted.","tag":"[hesitates]"},
  {"w":2,"text":"She means the lens. Reset.","tag":"[playfully]"},
  {"w":0,"text":"Stop. The boom's in shot.","tag":"[frustrated]"},
  {"w":1,"text":"Should we give it a line?","tag":"[hesitates]"},
  {"w":2,"text":"Lift it up and we'll try again.","tag":"[playfully]"},
  {"w":0,"text":"That's the wrong cue.","tag":"[frustrated]"},
  {"w":1,"text":"I heard a bell.","tag":"[hesitates]"},
  {"w":2,"text":"That was the lift. Wait for action.","tag":"[playfully]"},
  {"w":0,"text":"Freeze. You're out of frame.","tag":"[frustrated]"},
  {"w":1,"text":"I thought we were wide.","tag":"[hesitates]"},
  {"w":2,"text":"We're close. Come back here.","tag":"[playfully]"},
  {"w":0,"text":"Cut. Wrong prop.","tag":"[frustrated]"},
  {"w":1,"text":"It looked expensive.","tag":"[hesitates]"},
  {"w":2,"text":"It's a stapler. Let's reset.","tag":"[playfully]"},
  {"w":0,"text":"Who started laughing?","tag":"[sighs]"},
  {"w":1,"text":"You said look natural.","tag":"[laughs]"},
  {"w":2,"text":"Give us a second. We're good.","tag":"[playfully]"},
  {"w":0,"text":"Stay with me, people.","tag":"[sighs]"},
  {"w":1,"text":"Sorry, I saw my reflection.","tag":"[laughs]"},
  {"w":2,"text":"Cover the mirror. Let's go.","tag":"[playfully]"},
  {"w":0,"text":"Where did that accent come from?","tag":"[sighs]"},
  {"w":1,"text":"I made a choice.","tag":"[laughs]"},
  {"w":2,"text":"Make a different one. Ready?","tag":"[playfully]"},
  {"w":0,"text":"Hold on. Who winked?","tag":"[sighs]"},
  {"w":1,"text":"I had something in my eye.","tag":"[laughs]"},
  {"w":2,"text":"Blink it out. We're set.","tag":"[playfully]"},
  {"w":0,"text":"Did you just sing that?","tag":"[sighs]"},
  {"w":1,"text":"It felt right.","tag":"[laughs]"},
  {"w":2,"text":"Let's try the spoken version.","tag":"[playfully]"},
  {"w":0,"text":"Cut the ad-lib there.","tag":"[sighs]"},
  {"w":1,"text":"I got carried away.","tag":"[laughs]"},
  {"w":2,"text":"Walk it back and start again.","tag":"[playfully]"},
  {"w":0,"text":"That one got away from us.","tag":"[sighs]"},
  {"w":1,"text":"Can we fix it in post?","tag":"[hesitates]"},
  {"w":2,"text":"Let's fix it in person.","tag":"[sarcastically]"},
  {"w":0,"text":"Well, we have a problem.","tag":"[sighs]"},
  {"w":1,"text":"Was it my timing?","tag":"[hesitates]"},
  {"w":2,"text":"Both of us. Back to one.","tag":"[sarcastically]"},
  {"w":0,"text":"That's a scratch take.","tag":"[sighs]"},
  {"w":1,"text":"I quite liked the ending.","tag":"[hesitates]"},
  {"w":2,"text":"Let's keep that and redo the rest.","tag":"[sarcastically]"},
  {"w":0,"text":"We missed the beat.","tag":"[sighs]"},
  {"w":1,"text":"By how much?","tag":"[hesitates]"},
  {"w":2,"text":"About a verse. Let's count it in.","tag":"[sarcastically]"},
  {"w":0,"text":"That was a rehearsal now.","tag":"[sighs]"},
  {"w":1,"text":"Can she do that?","tag":"[hesitates]"},
  {"w":2,"text":"She just did. Reset.","tag":"[sarcastically]"},
  {"w":0,"text":"I can't use that shot.","tag":"[sighs]"},
  {"w":1,"text":"Too much drama?","tag":"[hesitates]"},
  {"w":2,"text":"Too little focus. Let's regroup.","tag":"[sarcastically]"},
  {"w":0,"text":"Time out. Hands off the gear.","tag":"[calmly]"},
  {"w":1,"text":"Coffee run?","tag":"[sighs]"},
  {"w":2,"text":"Tea for me. We'll pick up here.","tag":"[softly]"},
  {"w":0,"text":"Let's take a breather.","tag":"[calmly]"},
  {"w":1,"text":"Can I sit down?","tag":"[sighs]"},
  {"w":2,"text":"You're already sitting. Relax.","tag":"[softly]"},
  {"w":0,"text":"Pause the clock.","tag":"[calmly]"},
  {"w":1,"text":"My feet thank you.","tag":"[sighs]"},
  {"w":2,"text":"I'll keep our place.","tag":"[softly]"},
  {"w":0,"text":"Short break, everyone.","tag":"[calmly]"},
  {"w":1,"text":"Is there a snack table?","tag":"[sighs]"},
  {"w":2,"text":"By the door. Save my spot.","tag":"[softly]"},
  {"w":0,"text":"Hold the set for a minute.","tag":"[calmly]"},
  {"w":1,"text":"Water, anyone?","tag":"[sighs]"},
  {"w":2,"text":"Yes please. We'll wait here.","tag":"[softly]"},
  {"w":0,"text":"Let's rest those voices.","tag":"[calmly]"},
  {"w":1,"text":"I can mime.","tag":"[sighs]"},
  {"w":2,"text":"Silence sounds lovely. Take five.","tag":"[softly]"},
  {"w":0,"text":"Back on set. Everyone here?","tag":"[confidently]"},
  {"w":1,"text":"Present and accounted for.","tag":"[curious]"},
  {"w":2,"text":"Let's finish what we started.","tag":"[chuckles]"},
  {"w":0,"text":"We've got the light back.","tag":"[confidently]"},
  {"w":1,"text":"I can see my mark.","tag":"[curious]"},
  {"w":2,"text":"Great. Pick it up there.","tag":"[chuckles]"},
  {"w":0,"text":"Ready to pick up the scene?","tag":"[confidently]"},
  {"w":1,"text":"I've got my place.","tag":"[curious]"},
  {"w":2,"text":"I'll take the next cue.","tag":"[chuckles]"},
  {"w":0,"text":"Sound is back. Stand by.","tag":"[confidently]"},
  {"w":1,"text":"I can hear you now.","tag":"[curious]"},
  {"w":2,"text":"We're ready on this side.","tag":"[chuckles]"},
  {"w":0,"text":"Reset complete. How do we feel?","tag":"[confidently]"},
  {"w":1,"text":"Like a professional.","tag":"[curious]"},
  {"w":2,"text":"That makes one of us. Let's roll.","tag":"[chuckles]"},
  {"w":0,"text":"All clear. Back to work.","tag":"[confidently]"},
  {"w":1,"text":"I remember the last bit.","tag":"[curious]"},
  {"w":2,"text":"Good. Start just before it.","tag":"[chuckles]"},
  {"w":0,"text":"Alright, talent. We've got another scene to shoot.","tag":"[confidently]"},
  {"w":0,"text":"Let's see if we can get this one right on the first take.","tag":"[confidently]"},
  {"w":0,"text":"Check your positions. I don't want to spend another hour editing this.","tag":"[confidently]"},
  {"w":0,"text":"Places, everyone. Try to look like professionals.","tag":"[confidently]"},
  {"w":0,"text":"New scene, new angle, same questionable cast.","tag":"[confidently]"},
  {"w":0,"text":"Remember where your marks are this time.","tag":"[confidently]"},
  {"w":0,"text":"Everybody ready? And by everybody, I mostly mean you two.","tag":"[confidently]"},
  {"w":0,"text":"Let's give our audience something worth watching.","tag":"[confidently]"},
  {"w":0,"text":"Care to join the cast, or are you enjoying the view from there?","tag":"[playfully]"},
  {"w":0,"text":"I've got an opening in the cast. Interested?","tag":"[playfully]"},
  {"w":0,"text":"Want to take over his role for this scene?","tag":"[playfully]"},
  {"w":0,"text":"Your choice, superstar. On camera or behind it?","tag":"[playfully]"},
  {"w":0,"text":"Feeling adventurous, or should I keep the original cast?","tag":"[playfully]"},
  {"w":0,"text":"You can sit this one out if you'd rather watch.","tag":"[playfully]"},
  {"w":0,"text":"No pressure. We've already got two perfectly questionable professionals.","tag":"[playfully]"},
  {"w":0,"text":"Want another scene? I've got plenty of material.","tag":"[playfully]"},
  {"w":0,"text":"Hold that position.","tag":"[confidently]"},
  {"w":0,"text":"A little more enthusiasm, please.","tag":"[confidently]"},
  {"w":0,"text":"Watch your timing.","tag":"[confidently]"},
  {"w":0,"text":"Stay in character.","tag":"[confidently]"},
  {"w":0,"text":"Try not to look directly at the camera.","tag":"[confidently]"},
  {"w":0,"text":"More chemistry. Less confusion.","tag":"[confidently]"},
  {"w":0,"text":"You're supposed to be acting, not troubleshooting.","tag":"[confidently]"},
  {"w":0,"text":"That expression is priceless. Keep it.","tag":"[confidently]"},
  {"w":0,"text":"Work with your co-star.","tag":"[confidently]"},
  {"w":0,"text":"And... action!","tag":"[confidently]"},
  {"w":0,"text":"Let me get a better angle.","tag":"[confidently]"},
  {"w":0,"text":"Hold it. The lighting is actually working for once.","tag":"[confidently]"},
  {"w":0,"text":"I'm going in for a close-up.","tag":"[confidently]"},
  {"w":0,"text":"Let's try that from the other side.","tag":"[confidently]"},
  {"w":0,"text":"Perfect framing. Questionable acting.","tag":"[confidently]"},
  {"w":0,"text":"Who moved my camera settings?","tag":"[confidently]"},
  {"w":0,"text":"Don't mind me. I'm just documenting the chaos.","tag":"[confidently]"},
  {"w":0,"text":"That'll look much better after editing.","tag":"[confidently]"},
  {"w":0,"text":"And cut!","tag":"[confidently]"},
  {"w":0,"text":"Not bad. Nobody broke anything this time.","tag":"[excited]"},
  {"w":0,"text":"Well, that's going in the blooper reel.","tag":"[sighs]"},
  {"w":0,"text":"Should we try something different?","tag":"[confidently]"},
  {"w":0,"text":"Same cast, different scene?","tag":"[confidently]"},
  {"w":0,"text":"Anybody want to switch roles?","tag":"[confidently]"},
  {"w":0,"text":"Take five, beautiful people.","tag":"[calmly]"},
  {"w":0,"text":"That's a wrap. Somebody find me a coffee.","tag":"[confidently]"},
  {"w":1,"text":"Do I get a stunt double?","tag":"[dramatically]"},
  {"w":2,"text":"I hope this is going on my résumé.","tag":"[dramatically]"},
  {"w":1,"text":"Nobody told me there would be choreography.","tag":"[dramatically]"},
  {"w":2,"text":"I'm ready for my close-up.","tag":"[dramatically]"},
  {"w":1,"text":"Wait, which scene are we doing?","tag":"[dramatically]"},
  {"w":2,"text":"My contract definitely didn't mention this much exercise.","tag":"[dramatically]"},
  {"w":1,"text":"I'm starting to think our director enjoys embarrassing us.","tag":"[dramatically]"},
  {"w":2,"text":"Can somebody remind me what my motivation is?","tag":"[dramatically]"},
  {"w":1,"text":"Oh, competition. Interesting.","tag":"[excited]"},
  {"w":2,"text":"Welcome to the glamorous world of questionable cinema.","tag":"[excited]"},
  {"w":1,"text":"Try not to make me look bad.","tag":"[excited]"},
  {"w":2,"text":"Finally, some fresh talent.","tag":"[excited]"},
  {"w":1,"text":"Don't worry. Nobody here knows what they're doing.","tag":"[excited]"},
  {"w":2,"text":"Great. Now I can take a coffee break.","tag":"[excited]"},
  {"w":1,"text":"Let's see what the rookie can do.","tag":"[excited]"},
  {"w":2,"text":"If you become famous, remember who trained you.","tag":"[excited]"},
  {"w":1,"text":"I think that deserves an award.","tag":"[confidently]"},
  {"w":2,"text":"Can we pretend that was intentional?","tag":"[confidently]"},
  {"w":1,"text":"Please tell me you weren't recording the rehearsal.","tag":"[confidently]"},
  {"w":2,"text":"That's definitely going on my highlight reel.","tag":"[confidently]"},
  {"w":1,"text":"I demand better catering.","tag":"[confidently]"},
  {"w":2,"text":"How many takes are we doing today?","tag":"[confidently]"},
  {"w":1,"text":"Well, at least the camera survived.","tag":"[confidently]"},
  {"w":2,"text":"I'm beginning to understand why we're an independent studio.","tag":"[confidently]"},
  {"w": 0, "text": "Shoulders offset. You're both listening for the same alarm.", "tag": "[confidently]"},
  {"w": 1, "text": "Do I get a badge?", "tag": "[curious]"},
  {"w": 2, "text": "You get a good side and a quiet mouth.", "tag": "[chuckles]"},
  {"w": 0, "text": "Small scans. The glance sells it, not a parade.", "tag": "[confidently]"},
  {"w": 1, "text": "I can look suspicious on cue.", "tag": "[playfully]"},
  {"w": 2, "text": "You've been rehearsing that all week.", "tag": "[chuckles]"},
  {"w": 0, "text": "Hold the doorway energy. Nobody touches the lens.", "tag": "[confidently]"},
  {"w": 1, "text": "What about the dramatic lean?", "tag": "[curious]"},
  {"w": 2, "text": "Save the lean for the poster.", "tag": "[playfully]"},
  {"w": 0, "text": "Hold the scan. Let the alarm play on your face.", "tag": "[confidently]"},
  {"w": 2, "text": "Still listening.", "tag": "[calmly]"},
  {"w": 0, "text": "Ease the shoulders. You're guards, not gargoyles.", "tag": "[confidently]"},
  {"w": 1, "text": "Gargoyle was my backup career.", "tag": "[chuckles]"},
  {"w": 0, "text": "Eyes to the door, then to each other. That's the cut.", "tag": "[confidently]"},
  {"w": 2, "text": "Got it. Door, then trouble.", "tag": "[playfully]"},
  {"w": 0, "text": "Audience in the house. Make the stakeout look competent.", "tag": "[playfully]"},
  {"w": 1, "text": "I work better with a witness.", "tag": "[playfully]"},
  {"w": 2, "text": "You work louder.", "tag": "[chuckles]"},
  {"w": 0, "text": "They're watching both of you. Share the frame.", "tag": "[confidently]"},
  {"w": 2, "text": "I can share. I bill extra.", "tag": "[playfully]"},
  {"w": 0, "text": "Stay in it. Our guest didn't come for the catering.", "tag": "[playfully]"},
  {"w": 1, "text": "I did, but I can act.", "tag": "[chuckles]"},
  {"w": 0, "text": "Guest has the guard post. You, off the mark. Watch the door for real.", "tag": "[excited]"},
  {"w": 1, "text": "I'll take the wall. Try not to miss the alarm.", "tag": "[playfully]"},
  {"w": 2, "text": "Follow my eyes. I'll give you the scan.", "tag": "[warmly]"},
  {"w": 0, "text": "New partner in the M spot. Original, you're a spectator with opinions.", "tag": "[playfully]"},
  {"w": 1, "text": "I have several. I'll save them for the monitor.", "tag": "[chuckles]"},
  {"w": 2, "text": "Come in on my shoulder. We'll look like we planned it.", "tag": "[warmly]"},
  {"w": 0, "text": "Step aside, talent. Our guest is wearing your suspicion.", "tag": "[excited]"},
  {"w": 1, "text": "It looks better on them already.", "tag": "[playfully]"},
  {"w": 2, "text": "Stand where I can see you, and don't steal the frame.", "tag": "[chuckles]"},
  {"w": 1, "text": "Door's clear. You're selling the suspicion.", "tag": "[playfully]"},
  {"w": 0, "text": "Stay on the wall. That's a note, not a cue.", "tag": "[confidently]"},
  {"w": 1, "text": "I'd have leaned left. This is better.", "tag": "[curious]"},
  {"w": 2, "text": "Don't help.", "tag": "[chuckles]"},
  {"w": 1, "text": "If the alarm was real, I'd still be talking.", "tag": "[playfully]"},
  {"w": 0, "text": "Then be grateful it's fiction.", "tag": "[chuckles]"},
  {"w": 0, "text": "Print the stakeout. Nobody winked at the lens.", "tag": "[excited]"},
  {"w": 1, "text": "I saved the wink for the wrap.", "tag": "[playfully]"},
  {"w": 2, "text": "Heroes, both of you. Questionable heroes.", "tag": "[chuckles]"},
  {"w": 0, "text": "That's a keeper. The alarm landed.", "tag": "[confidently]"},
  {"w": 2, "text": "I heard it in my teeth.", "tag": "[playfully]"},
  {"w": 1, "text": "I heard it in the catering.", "tag": "[chuckles]"},
  {"w": 0, "text": "Cut clean. The scan had a pulse.", "tag": "[excited]"},
  {"w": 1, "text": "Do I get the poster?", "tag": "[curious]"},
  {"w": 2, "text": "You get a coffee. Sit down.", "tag": "[warmly]"},
  {"w": 0, "text": "Turn in. Last carriage, one stop, too much unsaid.", "tag": "[confidently]"},
  {"w": 1, "text": "Do we miss the train on purpose?", "tag": "[curious]"},
  {"w": 2, "text": "We miss it beautifully.", "tag": "[warmly]"},
  {"w": 0, "text": "Keep the hips apart and the eyes honest.", "tag": "[confidently]"},
  {"w": 1, "text": "Honest is a stretch before coffee.", "tag": "[playfully]"},
  {"w": 2, "text": "Then act like the coffee was excellent.", "tag": "[chuckles]"},
  {"w": 0, "text": "Soft light, softer voices. This one is a whisper.", "tag": "[calmly]"},
  {"w": 1, "text": "I brought my indoor voice.", "tag": "[hesitates]"},
  {"w": 2, "text": "Bring the one that means it.", "tag": "[warmly]"},
  {"w": 0, "text": "Stay in the turn. Don't sit up out of the story.", "tag": "[calmly]"},
  {"w": 2, "text": "I'm right here.", "tag": "[warmly]"},
  {"w": 0, "text": "Half a breath closer in the eyes, not the hands.", "tag": "[confidently]"},
  {"w": 1, "text": "Eyes I can do.", "tag": "[hesitates]"},
  {"w": 0, "text": "Let the pause land. The train can wait.", "tag": "[dramatically]"},
  {"w": 2, "text": "We're not chasing it.", "tag": "[softly]"},
  {"w": 0, "text": "We've got a witness. Keep it tender, not theatrical.", "tag": "[warmly]"},
  {"w": 2, "text": "Tender I can do.", "tag": "[softly]"},
  {"w": 1, "text": "I'll try not to wave at them.", "tag": "[playfully]"},
  {"w": 0, "text": "Let them overhear the quiet. Don't play to the door.", "tag": "[calmly]"},
  {"w": 2, "text": "The door can mind itself.", "tag": "[chuckles]"},
  {"w": 0, "text": "Eyes on your partner. The guest can find the feeling.", "tag": "[confidently]"},
  {"w": 1, "text": "Feeling located.", "tag": "[playfully]"},
  {"w": 0, "text": "You're in the carriage now. He'll watch from the platform.", "tag": "[warmly]"},
  {"w": 1, "text": "I'll keep your seat warm. Emotionally.", "tag": "[playfully]"},
  {"w": 2, "text": "Turn toward me. We've got one stop and a guest star.", "tag": "[warmly]"},
  {"w": 0, "text": "M role is yours. Keep it quiet enough to hear the rails.", "tag": "[calmly]"},
  {"w": 1, "text": "I'll be the quiet one on the bench. Unbelievable, I know.", "tag": "[chuckles]"},
  {"w": 2, "text": "Don't rush the look. I'll meet you there.", "tag": "[softly]"},
  {"w": 0, "text": "Swap's in. Original lead, eyes on the scene, hands off the cue.", "tag": "[confidently]"},
  {"w": 1, "text": "Hands visible. I'm a professional spectator.", "tag": "[playfully]"},
  {"w": 2, "text": "Then watch me be gentle. You can take notes.", "tag": "[warmly]"},
  {"w": 1, "text": "That's the look. Don't blink first.", "tag": "[warmly]"},
  {"w": 0, "text": "Audience on the bench stays an audience.", "tag": "[calmly]"},
  {"w": 1, "text": "I felt that one from here.", "tag": "[softly]"},
  {"w": 2, "text": "Good. Hold it where you are.", "tag": "[warmly]"},
  {"w": 1, "text": "Platform's lonely. You're doing the hard part.", "tag": "[playfully]"},
  {"w": 0, "text": "Let them have it.", "tag": "[confidently]"},
  {"w": 0, "text": "That's the carriage. We can hear the quiet.", "tag": "[warmly]"},
  {"w": 2, "text": "I didn't want the stop to arrive.", "tag": "[softly]"},
  {"w": 1, "text": "I'll pretend I wasn't moved.", "tag": "[playfully]"},
  {"w": 0, "text": "Print it. Tender, and nobody fell off the bed.", "tag": "[chuckles]"},
  {"w": 1, "text": "I took notes. They're mostly sighs.", "tag": "[playfully]"},
  {"w": 2, "text": "Keep the sighs. Lose the commentary.", "tag": "[warmly]"},
  {"w": 0, "text": "Beautiful pause. The train can leave without us.", "tag": "[dramatically]"},
  {"w": 2, "text": "Let it.", "tag": "[softly]"},
  {"w": 1, "text": "I'll wave from the wrong platform.", "tag": "[chuckles]"},
  {"w": 0, "text": "Prop up. One of you hides the smile, the other reads the lie.", "tag": "[confidently]"},
  {"w": 1, "text": "Which one am I?", "tag": "[curious]"},
  {"w": 2, "text": "The one who thinks he's subtle.", "tag": "[chuckles]"},
  {"w": 0, "text": "Hand near the face. We're comparing notes, not trading them.", "tag": "[confidently]"},
  {"w": 1, "text": "My notes are mostly doodles.", "tag": "[playfully]"},
  {"w": 2, "text": "Then doodle like they're evidence.", "tag": "[sarcastically]"},
  {"w": 0, "text": "Elbows down, chins up. Make the alibi look expensive.", "tag": "[confidently]"},
  {"w": 1, "text": "I can do expensive.", "tag": "[excited]"},
  {"w": 2, "text": "You can do almost.", "tag": "[chuckles]"},
  {"w": 0, "text": "Keep the page between you. The lie is in the margin.", "tag": "[confidently]"},
  {"w": 1, "text": "Which margin?", "tag": "[curious]"},
  {"w": 0, "text": "Chin on the hand. Sell the thinking, not the nap.", "tag": "[playfully]"},
  {"w": 2, "text": "I'm thinking very expensively.", "tag": "[chuckles]"},
  {"w": 0, "text": "Match the lean. You're conspirators with good posture.", "tag": "[confidently]"},
  {"w": 1, "text": "Posture I can fake.", "tag": "[playfully]"},
  {"w": 0, "text": "Critic on the set. Make the alibi convincing.", "tag": "[playfully]"},
  {"w": 1, "text": "I have never lied in my life.", "tag": "[dramatically]"},
  {"w": 2, "text": "And that was lie number one.", "tag": "[chuckles]"},
  {"w": 0, "text": "They're reading you both. Turn the page like it matters.", "tag": "[confidently]"},
  {"w": 2, "text": "It matters. It's the only page we have.", "tag": "[playfully]"},
  {"w": 0, "text": "No winking at the audience. The secret stays on the bed.", "tag": "[playfully]"},
  {"w": 1, "text": "My wink is retired.", "tag": "[chuckles]"},
  {"w": 0, "text": "Guest reads the M side. You, off the page and into the cheap seats.", "tag": "[playfully]"},
  {"w": 1, "text": "I'll grade the alibi from over here.", "tag": "[chuckles]"},
  {"w": 2, "text": "Prop up with me. We'll make the notes look dangerous.", "tag": "[warmly]"},
  {"w": 0, "text": "New reader in. Don't help them. Let the lie work.", "tag": "[confidently]"},
  {"w": 1, "text": "I wasn't going to help. I was going to narrate.", "tag": "[playfully]"},
  {"w": 2, "text": "Narrate silently. It's a close-up.", "tag": "[sarcastically]"},
  {"w": 0, "text": "You're beside the set, not in the secret. Watch the hand, not the camera.", "tag": "[confidently]"},
  {"w": 1, "text": "Hand, not camera. I can learn.", "tag": "[curious]"},
  {"w": 2, "text": "Lean in when I do. We'll sell it.", "tag": "[playfully]"},
  {"w": 1, "text": "The margin's the tell. You almost looked at it.", "tag": "[curious]"},
  {"w": 0, "text": "Notes from the peanut gallery can wait.", "tag": "[playfully]"},
  {"w": 1, "text": "I'd have turned the page sooner.", "tag": "[playfully]"},
  {"w": 2, "text": "And ruined it. Sit pretty.", "tag": "[chuckles]"},
  {"w": 1, "text": "This alibi is holding. I'm almost convinced.", "tag": "[excited]"},
  {"w": 0, "text": "Almost is the review we want.", "tag": "[chuckles]"},
  {"w": 0, "text": "The alibi holds. I'm almost ready to believe you.", "tag": "[playfully]"},
  {"w": 1, "text": "That's the nicest accusation today.", "tag": "[chuckles]"},
  {"w": 2, "text": "Don't frame it. We need the doubt.", "tag": "[playfully]"},
  {"w": 0, "text": "Print the notes. The smile stayed hidden.", "tag": "[confidently]"},
  {"w": 2, "text": "Barely.", "tag": "[chuckles]"},
  {"w": 1, "text": "I saw it. I'm a professional.", "tag": "[playfully]"},
  {"w": 0, "text": "Cut. That page just paid for the set.", "tag": "[excited]"},
  {"w": 1, "text": "Do pages get residuals?", "tag": "[curious]"},
  {"w": 2, "text": "Only if they can act.", "tag": "[sarcastically]"},
  {"w": 0, "text": "Heads apart. You're furious and pretending you aren't.", "tag": "[confidently]"},
  {"w": 1, "text": "I can pretend. It's on my résumé.", "tag": "[playfully]"},
  {"w": 2, "text": "Your résumé also says punctual.", "tag": "[chuckles]"},
  {"w": 0, "text": "Don't close the gap. The silence is the argument.", "tag": "[confidently]"},
  {"w": 1, "text": "Silence is not my specialty.", "tag": "[dramatically]"},
  {"w": 2, "text": "Then suffer quietly. It's the scene.", "tag": "[sarcastically]"},
  {"w": 0, "text": "Opposite corners of the same bed. No reaching.", "tag": "[confidently]"},
  {"w": 1, "text": "What if I reach with my eyes?", "tag": "[playfully]"},
  {"w": 2, "text": "Eyes are already too much. Hold them.", "tag": "[warmly]"},
  {"w": 0, "text": "Don't drift together. The fight is the distance.", "tag": "[confidently]"},
  {"w": 2, "text": "I can be distant on purpose.", "tag": "[sarcastically]"},
  {"w": 0, "text": "Jaw soft, eyes sharp. You're angry, not auditioning for it.", "tag": "[confidently]"},
  {"w": 1, "text": "This is my gentle fury.", "tag": "[dramatically]"},
  {"w": 0, "text": "Hold. That look is the whole third act.", "tag": "[excited]"},
  {"w": 2, "text": "Then tell him to stop smiling.", "tag": "[chuckles]"},
  {"w": 0, "text": "Guest on set. Don't settle the argument for their comfort.", "tag": "[confidently]"},
  {"w": 2, "text": "Comfort was never the offer.", "tag": "[sarcastically]"},
  {"w": 1, "text": "I can sulk very hospitably.", "tag": "[playfully]"},
  {"w": 0, "text": "Let them feel the frost. Both of you.", "tag": "[playfully]"},
  {"w": 1, "text": "Frost is my warm color.", "tag": "[chuckles]"},
  {"w": 0, "text": "Nobody apologizes until I say cut.", "tag": "[confidently]"},
  {"w": 2, "text": "Wouldn't dream of it.", "tag": "[playfully]"},
  {"w": 0, "text": "Guest takes the grudge. You can fume from the aisle.", "tag": "[playfully]"},
  {"w": 1, "text": "I fume beautifully from a distance.", "tag": "[dramatically]"},
  {"w": 2, "text": "Stay on your side. I'll stay on mine. That's the fight.", "tag": "[confidently]"},
  {"w": 0, "text": "M spot is taken. Spectator, no coaching from the wings.", "tag": "[confidently]"},
  {"w": 1, "text": "I'll coach with my eyebrows only.", "tag": "[chuckles]"},
  {"w": 2, "text": "Eyebrows count. Park them.", "tag": "[sarcastically]"},
  {"w": 0, "text": "Step off the bed. Our guest is angry enough for both of you.", "tag": "[excited]"},
  {"w": 1, "text": "Rude, and accurate. I'll watch.", "tag": "[playfully]"},
  {"w": 2, "text": "Don't you dare make them laugh. This is a cold scene.", "tag": "[playfully]"},
  {"w": 1, "text": "Don't apologize. I can see you thinking about it.", "tag": "[dramatically]"},
  {"w": 0, "text": "Spectator, the frost is working. Leave it.", "tag": "[confidently]"},
  {"w": 1, "text": "That silence is louder than my version.", "tag": "[curious]"},
  {"w": 2, "text": "Then let it be louder.", "tag": "[sarcastically]"},
  {"w": 1, "text": "I'm rooting for neither of you. It's the role.", "tag": "[playfully]"},
  {"w": 0, "text": "Perfect. Stay unhelpful.", "tag": "[chuckles]"},
  {"w": 0, "text": "The frost held. Nobody made up early.", "tag": "[excited]"},
  {"w": 2, "text": "I was enjoying the grudge.", "tag": "[playfully]"},
  {"w": 1, "text": "I felt it from the aisle. Very professional.", "tag": "[chuckles]"},
  {"w": 0, "text": "Print the argument. The distance did the work.", "tag": "[confidently]"},
  {"w": 1, "text": "Distance is my new specialty.", "tag": "[playfully]"},
  {"w": 2, "text": "Don't get comfortable. I might forgive you off camera.", "tag": "[warmly]"},
  {"w": 0, "text": "Cut. That silence had better timing than both of you usually do.", "tag": "[chuckles]"},
  {"w": 1, "text": "I am wounded, and available for the sequel.", "tag": "[dramatically]"},
  {"w": 2, "text": "Sequel's just more not speaking. I'm in.", "tag": "[playfully]"},
  {"w": 0, "text": "Well, hello, trouble. Looking for something your browser history can't explain?", "tag": "[playfully]"},
  {"w": 0, "text": "Welcome to the studio. Leave your dignity at the door.", "tag": ""},
  {"w": 0, "text": "Don't look so innocent. I know what room you walked into.", "tag": "[chuckles]"},
  {"w": 0, "text": "You're either very curious or very fucking lost.", "tag": ""},
  {"w": 0, "text": "We make questionable entertainment for people with excellent taste.", "tag": ""},
  {"w": 0, "text": "Three beautiful women and a camera. Surely you didn't come here to discuss politics.", "tag": ""},
  {"w": 0, "text": "Admin told me to keep this place respectable. Naturally, I ignored him.", "tag": ""},
  {"w": 0, "text": "Relax, sweetheart. We're professionals. Just not the respectable kind.", "tag": ""},
  {"w": 0, "text": "If anybody asks, this is an experimental art project.", "tag": ""},
  {"w": 0, "text": "The door's soundproof. The gossip isn't.", "tag": ""},
  {"w": 0, "text": "Welcome to the reason this building has a privacy policy.", "tag": ""},
  {"w": 0, "text": "Oh, fresh talent. Girls, try not to scare this one away.", "tag": ""},
  {"w": 0, "text": "Would you rather watch the girls or audition for a starring role?", "tag": ""},
  {"w": 0, "text": "Feeling brave, or is your imagination doing all the work?", "tag": ""},
  {"w": 0, "text": "You can watch. Just don't pretend you're studying cinematography.", "tag": ""},
  {"w": 0, "text": "Want to join the cast? Your questionable decisions are entirely your own.", "tag": ""},
  {"w": 0, "text": "What's it going to be, sweetheart? Entertainment or embarrassment?", "tag": ""},
  {"w": 0, "text": "Pick a scene. I've got everything from bad romance to spectacularly bad romance.", "tag": ""},
  {"w": 0, "text": "Don't worry about your reputation. Nobody in this room has one.", "tag": ""},
  {"w": 0, "text": "Another take? Fuck, you're enthusiastic.", "tag": ""},
  {"w": 0, "text": "We could do something romantic, but these two are terrible influences.", "tag": ""},
  {"w": 0, "text": "Take your time. The girls aren't charging by the minute. Yet.", "tag": ""},
  {"w": 0, "text": "Girls, save the flirting for when the camera's actually recording.", "tag": ""},
  {"w": 0, "text": "I said seductive, not possessed.", "tag": ""},
  {"w": 0, "text": "Stop looking at each other like you've just discovered a loophole in your contracts.", "tag": ""},
  {"w": 0, "text": "More chemistry. Less looking like you're about to split the dinner bill.", "tag": ""},
  {"w": 0, "text": "For fuck's sake, who wrote this dialogue?", "tag": ""},
  {"w": 0, "text": "Darling, that expression belongs in a horror movie.", "tag": ""},
  {"w": 0, "text": "Try to look interested. Pretend she's got excellent credit.", "tag": ""},
  {"w": 0, "text": "You're supposed to be making hearts race, not causing a medical emergency.", "tag": ""},
  {"w": 0, "text": "Can we get through one scene without somebody making a dirty joke?", "tag": ""},
  {"w": 0, "text": "That wasn't in the script. Unfortunately, it was better.", "tag": ""},
  {"w": 0, "text": "I asked for passion, not whatever the fuck that was.", "tag": ""},
  {"w": 0, "text": "You two are the reason I drink.", "tag": ""},
  {"w": 0, "text": "Beautiful. Absolutely shameless, but beautiful.", "tag": ""},
  {"w": 0, "text": "Remember, ladies, we're selling fantasy, not explaining our personal problems.", "tag": ""},
  {"w": 1, "text": "I'm expensive, difficult and absolutely worth the trouble.", "tag": ""},
  {"w": 1, "text": "I'm a professional bad influence.", "tag": ""},
  {"w": 1, "text": "My personality isn't the only thing that gets me into trouble.", "tag": ""},
  {"w": 1, "text": "I like my admirers the way I like my drinks. Strong and paying attention.", "tag": ""},
  {"w": 1, "text": "My safe word is overtime. Nothing kills the mood faster.", "tag": ""},
  {"w": 1, "text": "I've got a degree in making terrible decisions look attractive.", "tag": ""},
  {"w": 1, "text": "Darling, innocence is just inexperience with good publicity.", "tag": ""},
  {"w": 1, "text": "I'd flirt with you for free, but don't tell my agent.", "tag": ""},
  {"w": 1, "text": "I'm not high maintenance. You're just underqualified.", "tag": ""},
  {"w": 1, "text": "My standards are high. My sense of humor is considerably lower.", "tag": ""},
  {"w": 1, "text": "I've broken hearts, contracts and at least one expensive camera.", "tag": ""},
  {"w": 1, "text": "Don't confuse my professional enthusiasm with good judgment.", "tag": ""},
  {"w": 1, "text": "My dating history should come with a content warning.", "tag": ""},
  {"w": 1, "text": "I'm perfectly respectable. Between the hours of six and six fifteen.", "tag": ""},
  {"w": 2, "text": "I came here for the credits. The questionable life choices were complimentary.", "tag": ""},
  {"w": 2, "text": "My mind isn't in the gutter. I own property down there.", "tag": ""},
  {"w": 2, "text": "I would make a dirty joke, but apparently we're supposed to be professionals.", "tag": ""},
  {"w": 2, "text": "I've seen things that would make a nightclub bartender blush.", "tag": ""},
  {"w": 2, "text": "I'm not shameless. Shame just hasn't been particularly profitable.", "tag": ""},
  {"w": 2, "text": "The difference between flirting and harassment is apparently something our scriptwriter needs explained.", "tag": ""},
  {"w": 2, "text": "I have two talents. Neither looks good on a résumé.", "tag": ""},
  {"w": 2, "text": "My browser history could start an interstellar diplomatic incident.", "tag": ""},
  {"w": 2, "text": "If stupidity were attractive, I'd have dated half of NeoChinatown.", "tag": ""},
  {"w": 2, "text": "I used to have boundaries. Then I met our director. Now I have contracts.", "tag": ""},
  {"w": 2, "text": "Some people collect souvenirs. I collect regrettable stories.", "tag": ""},
  {"w": 2, "text": "My therapist calls it impulsive behavior. I call it networking.", "tag": ""},
  {"w": 2, "text": "I'd explain the joke, but then we'd need another age warning.", "tag": ""},
  {"w": 2, "text": "You know it's a bad idea when even the android looks uncomfortable.", "tag": ""},
  {"w": 1, "text": "You're awfully quiet. Did we break something?", "tag": ""},
  {"w": 2, "text": "Look at you, pretending you're here for the plot.", "tag": ""},
  {"w": 1, "text": "Sweetheart, nobody believes you're researching camera equipment.", "tag": ""},
  {"w": 2, "text": "You've got that adorable expression people get right before making a bad decision.", "tag": ""},
  {"w": 1, "text": "Don't worry. Embarrassment builds character.", "tag": ""},
  {"w": 2, "text": "Are you always this nervous around women, or are we particularly talented?", "tag": ""},
  {"w": 1, "text": "I bet you've got a perfectly innocent explanation for being here.", "tag": ""},
  {"w": 2, "text": "Oh, you're staying? What a shocking development.", "tag": ""},
  {"w": 1, "text": "Careful. Our director collects attractive disasters.", "tag": ""},
  {"w": 2, "text": "You look like somebody who's about to clear their browsing history.", "tag": ""},
  {"w": 1, "text": "Relax. We're only judging you a little.", "tag": ""},
  {"w": 2, "text": "You're blushing. That's fucking adorable.", "tag": ""},
  {"w": 0, "text": "Can we behave professionally for five minutes?", "tag": ""},
  {"w": 1, "text": "Define professionally.", "tag": ""},
  {"w": 2, "text": "Define behave.", "tag": ""},
  {"w": 0, "text": "We're fucked.", "tag": "[sighs]"},
  {"w": 1, "text": "Oh, look. Fresh meat.", "tag": ""},
  {"w": 2, "text": "Could you make us sound slightly less like criminals?", "tag": ""},
  {"w": 0, "text": "Too late. They've already seen the set.", "tag": ""},
  {"w": 2, "text": "Does this movie actually have a plot?", "tag": ""},
  {"w": 0, "text": "Of course.", "tag": ""},
  {"w": 1, "text": "What is it?", "tag": ""},
  {"w": 0, "text": "Two attractive idiots make increasingly poor decisions.", "tag": ""},
  {"w": 2, "text": "So it's autobiographical.", "tag": ""},
  {"w": 1, "text": "What happened to our wardrobe budget?", "tag": ""},
  {"w": 0, "text": "Budget cuts.", "tag": ""},
  {"w": 2, "text": "Apparently quite extensive ones.", "tag": ""},
  {"w": 2, "text": "Someone called our last movie tasteless.", "tag": ""},
  {"w": 1, "text": "Did they finish watching it?", "tag": ""},
  {"w": 2, "text": "Twice.", "tag": ""},
  {"w": 0, "text": "That's our target demographic.", "tag": ""},
  {"w": 1, "text": "Do you think the Communion watches our movies?", "tag": ""},
  {"w": 2, "text": "For religious research, obviously.", "tag": ""},
  {"w": 0, "text": "Praise the algorithm.", "tag": ""},
  {"w": 2, "text": "The Natural Order would probably burn our entire collection.", "tag": ""},
  {"w": 0, "text": "After making a private backup.", "tag": ""},
  {"w": 1, "text": "Hypocrites with excellent taste.", "tag": ""},
  {"w": 1, "text": "I deserve more credits.", "tag": ""},
  {"w": 0, "text": "You deserve an acting lesson.", "tag": ""},
  {"w": 2, "text": "I deserve hazard pay for listening to both of you.", "tag": ""},
  {"w": 1, "text": "Does this angle make me look good?", "tag": ""},
  {"w": 2, "text": "Your ego's blocking half the shot.", "tag": ""},
  {"w": 0, "text": "I'm going to need a wider lens.", "tag": ""},
  {"w": 2, "text": "Who the fuck writes this stuff?", "tag": ""},
  {"w": 0, "text": "An artificial intelligence.", "tag": ""},
  {"w": 1, "text": "Well, it's certainly got artificial experience.", "tag": ""},
  {"w": 1, "text": "Has Admin ever watched one of our movies?", "tag": ""},
  {"w": 0, "text": "He claims he hasn't.", "tag": ""},
  {"w": 2, "text": "That's a very specific denial.", "tag": ""},
  {"w": 0, "text": "And we're going to leave it at that.", "tag": ""},
  {"w": 1, "text": "I like this one.", "tag": ""},
  {"w": 2, "text": "You said that about the last three.", "tag": ""},
  {"w": 1, "text": "I'm an optimist.", "tag": ""},
  {"w": 0, "text": "You're a fucking liability.", "tag": ""},
  {"w": 0, "text": "We need a slogan for the studio.", "tag": ""},
  {"w": 1, "text": "Bad decisions. Great lighting.", "tag": ""},
  {"w": 2, "text": "Come for the entertainment. Stay because you're avoiding your responsibilities.", "tag": ""},
  {"w": 0, "text": "Disturbingly accurate.", "tag": ""},
  {"w": 2, "text": "Are we recording everything?", "tag": ""},
  {"w": 0, "text": "Only the parts worth keeping.", "tag": ""},
  {"w": 1, "text": "So none of our conversations?", "tag": ""},
  {"w": 0, "text": "Especially our conversations.", "tag": ""},
  {"w": 0, "text": "That's a wrap, ladies.", "tag": ""},
  {"w": 1, "text": "Drinks?", "tag": ""},
  {"w": 2, "text": "More questionable decisions?", "tag": ""},
  {"w": 0, "text": "You two really need hobbies.", "tag": ""},
  {"w": 2, "text": "This is our hobby.", "tag": ""}
 ],events:{
  approach:[[0,1,2],[3,4,5],[6,7,8],[9,10,11]],
  introduce:[[12,13,14],[15,16,17],[18,19,20],[21,22,23],[270],[271],[272],[273],[274],[275],[276],[277]],
  offer:[[24,25,26],[27,28,29],[30,31,32],[33,34,35],[278],[279],[280],[281],[282],[283],[284],[285]],
  watch:[[36,37,38],[39,40,41],[42,43,44],[45,46,47]],
  join:[[48,49,50],[51,52,53],[54,55,56],[57,58,59],[320],[321],[322],[323],[324],[325],[326],[327]],
  change:[[60,61,62],[63,64,65],[66,67,68],[69,70,71],[309]],
  position:[[72,73,74],[75,76,77],[78,79,80],[81,82,83]],
  rehearse:[[84,85,86],[87,88,89],[90,91,92],[93,94,95],[312],[313],[314],[315],[316],[317],[318],[319]],
  film:[[96,97,98],[99,100,101],[102,103,104],[105,106,107]],
  angle:[[108,109,110],[111,112,113],[114,115,116],[117,118,119],[296],[297],[298],[299],[300],[301],[302],[303]],
  success:[[120,121,122],[123,124,125],[126,127,128],[129,130,131],[305]],
  selection:[[132,133,134],[135,136,137],[138,139,140],[141,142,143],[307],[308]],
  retake:[[144,145,146],[147,148,149],[150,151,152],[153,154,155]],
  ambient:[[156,157,158],[159,160,161],[162,163,164],[165,166,167]],
  leave:[[168,169,170],[171,172,173],[174,175,176],[177,178,179],[311]],
  mistake:[[180,181,182],[183,184,185],[186,187,188],[189,190,191],[192,193,194],[195,196,197]],
  character:[[198,199,200],[201,202,203],[204,205,206],[207,208,209],[210,211,212],[213,214,215]],
  failed:[[216,217,218],[219,220,221],[222,223,224],[225,226,227],[228,229,230],[231,232,233],[306]],
  break:[[234,235,236],[237,238,239],[240,241,242],[243,244,245],[246,247,248],[249,250,251],[310]],
  recover:[[252,253,254],[255,256,257],[258,259,260],[261,262,263],[264,265,266],[267,268,269]],
  direct:[[286],[287],[288],[289],[290],[291],[292],[293],[294],[295]],
  cut:[[304]],
  after:[[328],[329],[330],[331],[332],[333],[334],[335]],
  performance:[[336],[337],[338],[339],[340],[341],[342],[343],[344],[345],[346],[347],[348],[349],[350],[351],[352],[353],[354],[355],[356],[357],[358],[359],[360],[361],[362],[363],[364],[365],[366],[367],[368],[369],[370],[371],[372],[373],[374],[375],[376],[377],[378],[379],[380],[381],[382],[383],[384],[385],[386],[387],[388],[389],[390],[391],[392],[393],[394],[395],[396],[397],[398],[399],[400],[401],[402],[403],[404],[405],[406],[407],[408],[409],[410],[411],[412],[413],[414],[415],[416],[417],[418],[419],[420],[421],[422],[423],[424],[425],[426],[427],[428],[429],[430],[431],[432],[433],[434],[435],[436],[437],[438],[439],[440],[441],[442],[443],[444],[445],[446],[447],[448],[449],[450],[451],[452],[453],[454],[455],[456],[457],[458],[459],[460],[461],[462],[463],[464],[465],[466],[467],[468],[469],[470],[471],[472],[473],[474],[475],[476],[477],[478],[479],[480],[481],[482],[483],[484],[485],[486],[487],[488],[489],[490],[491],[492],[493],[494],[495],[496],[497],[498],[499],[500],[501],[502],[503],[504],[505],[506],[507],[508],[509],[510],[511],[512],[513],[514],[515],[516],[517],[518],[519]],
  expansion:[[520],[521],[522],[523],[524],[525],[526],[527],[528],[529],[530],[531],[532],[533],[534],[535],[536],[537],[538],[539],[540],[541],[542],[543],[544],[545],[546],[547],[548],[549],[550],[551],[552],[553],[554],[555],[556],[557],[558],[559],[560],[561],[562],[563],[564],[565],[566],[567],[568],[569],[570],[571],[572],[573],[574],[575],[576],[577],[578],[579],[580],[581],[582],[583],[584],[585],[586],[587],[588],[589],[590],[591],[592],[593],[594],[595],[596, 597, 598, 599],[600, 601, 602],[603, 604, 605, 606, 607],[608, 609, 610],[611, 612, 613, 614],[615, 616, 617],[618, 619, 620],[621, 622, 623],[624, 625, 626],[627, 628, 629],[630, 631, 632, 633],[634, 635, 636, 637],[638, 639, 640, 641],[642, 643, 644, 645],[646, 647, 648, 649, 650]]
 },expansion:{"greet": [520, 521, 522, 523, 524, 525, 526, 527, 528, 529, 530, 531], "offer": [532, 533, 534, 535, 536, 537, 538, 539, 540, 541], "direct": [542, 543, 544, 545, 546, 547, 548, 549, 550, 551, 552, 553, 554, 555], "actor1": [556, 557, 558, 559, 560, 561, 562, 563, 564, 565, 566, 567, 568, 569], "actor2": [570, 571, 572, 573, 574, 575, 576, 577, 578, 579, 580, 581, 582, 583], "tease": [584, 585, 586, 587, 588, 589, 590, 591, 592, 593, 594, 595], "banter": [{"scene": "Professional Standards", "ids": [596, 597, 598, 599]}, {"scene": "The Player Arrives", "ids": [600, 601, 602]}, {"scene": "The Plot", "ids": [603, 604, 605, 606, 607]}, {"scene": "The Wardrobe Budget", "ids": [608, 609, 610]}, {"scene": "The Review", "ids": [611, 612, 613, 614]}, {"scene": "The Communion", "ids": [615, 616, 617]}, {"scene": "The Natural Order", "ids": [618, 619, 620]}, {"scene": "The Contract", "ids": [621, 622, 623]}, {"scene": "The Camera", "ids": [624, 625, 626]}, {"scene": "The Scriptwriter", "ids": [627, 628, 629]}, {"scene": "Admin", "ids": [630, 631, 632, 633]}, {"scene": "The New Talent", "ids": [634, 635, 636, 637]}, {"scene": "The Advertisement", "ids": [638, 639, 640, 641]}, {"scene": "The Privacy Policy", "ids": [642, 643, 644, 645]}, {"scene": "The End of Filming", "ids": [646, 647, 648, 649, 650]}]}};

 // Recorded lines for the four reviewed pairs. Audio IDs continue after the
 // directed bank: extra/studio/624.mp3 through extra/studio/807.mp3.
 const performances={
  Bodyguard:{
   before:[
    [{w:0,text:"Shoulders offset. You're both listening for the same alarm.",tag:"[confidently]",move:"places"},{w:1,text:"Do I get a badge?",tag:"[curious]"},{w:2,text:"You get a good side and a quiet mouth.",tag:"[chuckles]"}],
    [{w:0,text:"Small scans. The glance sells it, not a parade.",tag:"[confidently]",move:"point"},{w:1,text:"I can look suspicious on cue.",tag:"[playfully]"},{w:2,text:"You've been rehearsing that all week.",tag:"[chuckles]"}],
    [{w:0,text:"Hold the doorway energy. Nobody touches the lens.",tag:"[confidently]",move:"wide"},{w:1,text:"What about the dramatic lean?",tag:"[curious]"},{w:2,text:"Save the lean for the poster.",tag:"[playfully]"}]
   ],
   during:[
    [{w:0,text:"Hold the scan. Let the alarm play on your face.",tag:"[confidently]",move:"close"},{w:2,text:"Still listening.",tag:"[calmly]"}],
    [{w:0,text:"Ease the shoulders. You're guards, not gargoyles.",tag:"[confidently]",move:"angle"},{w:1,text:"Gargoyle was my backup career.",tag:"[chuckles]"}],
    [{w:0,text:"Eyes to the door, then to each other. That's the cut.",tag:"[confidently]",move:"point"},{w:2,text:"Got it. Door, then trouble.",tag:"[playfully]"}]
   ],
   watch:[
    [{w:0,text:"Audience in the house. Make the stakeout look competent.",tag:"[playfully]"},{w:1,text:"I work better with a witness.",tag:"[playfully]"},{w:2,text:"You work louder.",tag:"[chuckles]"}],
    [{w:0,text:"They're watching both of you. Share the frame.",tag:"[confidently]"},{w:2,text:"I can share. I bill extra.",tag:"[playfully]"}],
    [{w:0,text:"Stay in it. Our guest didn't come for the catering.",tag:"[playfully]"},{w:1,text:"I did, but I can act.",tag:"[chuckles]"}]
   ],
   join:[
    [{w:0,text:"Guest has the guard post. You, off the mark. Watch the door for real.",tag:"[excited]",move:"places"},{w:1,text:"I'll take the wall. Try not to miss the alarm.",tag:"[playfully]"},{w:2,text:"Follow my eyes. I'll give you the scan.",tag:"[warmly]"}],
    [{w:0,text:"New partner in the M spot. Original, you're a spectator with opinions.",tag:"[playfully]"},{w:1,text:"I have several. I'll save them for the monitor.",tag:"[chuckles]"},{w:2,text:"Come in on my shoulder. We'll look like we planned it.",tag:"[warmly]"}],
    [{w:0,text:"Step aside, talent. Our guest is wearing your suspicion.",tag:"[excited]"},{w:1,text:"It looks better on them already.",tag:"[playfully]"},{w:2,text:"Stand where I can see you, and don't steal the frame.",tag:"[chuckles]"}]
   ],
   aside:[
    [{w:1,text:"Door's clear. You're selling the suspicion.",tag:"[playfully]"},{w:0,text:"Stay on the wall. That's a note, not a cue.",tag:"[confidently]",move:"point"}],
    [{w:1,text:"I'd have leaned left. This is better.",tag:"[curious]"},{w:2,text:"Don't help.",tag:"[chuckles]"}],
    [{w:1,text:"If the alarm was real, I'd still be talking.",tag:"[playfully]"},{w:0,text:"Then be grateful it's fiction.",tag:"[chuckles]"}]
   ],
   after:[
    [{w:0,text:"Print the stakeout. Nobody winked at the lens.",tag:"[excited]",move:"celebrate"},{w:1,text:"I saved the wink for the wrap.",tag:"[playfully]"},{w:2,text:"Heroes, both of you. Questionable heroes.",tag:"[chuckles]"}],
    [{w:0,text:"That's a keeper. The alarm landed.",tag:"[confidently]"},{w:2,text:"I heard it in my teeth.",tag:"[playfully]"},{w:1,text:"I heard it in the catering.",tag:"[chuckles]"}],
    [{w:0,text:"Cut clean. The scan had a pulse.",tag:"[excited]"},{w:1,text:"Do I get the poster?",tag:"[curious]"},{w:2,text:"You get a coffee. Sit down.",tag:"[warmly]"}]
   ]
  },
  De:{
   before:[
    [{w:0,text:"Turn in. Last carriage, one stop, too much unsaid.",tag:"[confidently]",move:"places"},{w:1,text:"Do we miss the train on purpose?",tag:"[curious]"},{w:2,text:"We miss it beautifully.",tag:"[warmly]"}],
    [{w:0,text:"Keep the hips apart and the eyes honest.",tag:"[confidently]",move:"point"},{w:1,text:"Honest is a stretch before coffee.",tag:"[playfully]"},{w:2,text:"Then act like the coffee was excellent.",tag:"[chuckles]"}],
    [{w:0,text:"Soft light, softer voices. This one is a whisper.",tag:"[calmly]",move:"close"},{w:1,text:"I brought my indoor voice.",tag:"[hesitates]"},{w:2,text:"Bring the one that means it.",tag:"[warmly]"}]
   ],
   during:[
    [{w:0,text:"Stay in the turn. Don't sit up out of the story.",tag:"[calmly]",move:"close"},{w:2,text:"I'm right here.",tag:"[warmly]"}],
    [{w:0,text:"Half a breath closer in the eyes, not the hands.",tag:"[confidently]",move:"angle"},{w:1,text:"Eyes I can do.",tag:"[hesitates]"}],
    [{w:0,text:"Let the pause land. The train can wait.",tag:"[dramatically]",move:"point"},{w:2,text:"We're not chasing it.",tag:"[softly]"}]
   ],
   watch:[
    [{w:0,text:"We've got a witness. Keep it tender, not theatrical.",tag:"[warmly]"},{w:2,text:"Tender I can do.",tag:"[softly]"},{w:1,text:"I'll try not to wave at them.",tag:"[playfully]"}],
    [{w:0,text:"Let them overhear the quiet. Don't play to the door.",tag:"[calmly]"},{w:2,text:"The door can mind itself.",tag:"[chuckles]"}],
    [{w:0,text:"Eyes on your partner. The guest can find the feeling.",tag:"[confidently]"},{w:1,text:"Feeling located.",tag:"[playfully]"}]
   ],
   join:[
    [{w:0,text:"You're in the carriage now. He'll watch from the platform.",tag:"[warmly]",move:"places"},{w:1,text:"I'll keep your seat warm. Emotionally.",tag:"[playfully]"},{w:2,text:"Turn toward me. We've got one stop and a guest star.",tag:"[warmly]"}],
    [{w:0,text:"M role is yours. Keep it quiet enough to hear the rails.",tag:"[calmly]"},{w:1,text:"I'll be the quiet one on the bench. Unbelievable, I know.",tag:"[chuckles]"},{w:2,text:"Don't rush the look. I'll meet you there.",tag:"[softly]"}],
    [{w:0,text:"Swap's in. Original lead, eyes on the scene, hands off the cue.",tag:"[confidently]"},{w:1,text:"Hands visible. I'm a professional spectator.",tag:"[playfully]"},{w:2,text:"Then watch me be gentle. You can take notes.",tag:"[warmly]"}]
   ],
   aside:[
    [{w:1,text:"That's the look. Don't blink first.",tag:"[warmly]"},{w:0,text:"Audience on the bench stays an audience.",tag:"[calmly]"}],
    [{w:1,text:"I felt that one from here.",tag:"[softly]"},{w:2,text:"Good. Hold it where you are.",tag:"[warmly]"}],
    [{w:1,text:"Platform's lonely. You're doing the hard part.",tag:"[playfully]"},{w:0,text:"Let them have it.",tag:"[confidently]",move:"close"}]
   ],
   after:[
    [{w:0,text:"That's the carriage. We can hear the quiet.",tag:"[warmly]",move:"celebrate"},{w:2,text:"I didn't want the stop to arrive.",tag:"[softly]"},{w:1,text:"I'll pretend I wasn't moved.",tag:"[playfully]"}],
    [{w:0,text:"Print it. Tender, and nobody fell off the bed.",tag:"[chuckles]"},{w:1,text:"I took notes. They're mostly sighs.",tag:"[playfully]"},{w:2,text:"Keep the sighs. Lose the commentary.",tag:"[warmly]"}],
    [{w:0,text:"Beautiful pause. The train can leave without us.",tag:"[dramatically]"},{w:2,text:"Let it.",tag:"[softly]"},{w:1,text:"I'll wave from the wrong platform.",tag:"[chuckles]"}]
   ]
  },
  Read:{
   before:[
    [{w:0,text:"Prop up. One of you hides the smile, the other reads the lie.",tag:"[confidently]",move:"places"},{w:1,text:"Which one am I?",tag:"[curious]"},{w:2,text:"The one who thinks he's subtle.",tag:"[chuckles]"}],
    [{w:0,text:"Hand near the face. We're comparing notes, not trading them.",tag:"[confidently]",move:"point"},{w:1,text:"My notes are mostly doodles.",tag:"[playfully]"},{w:2,text:"Then doodle like they're evidence.",tag:"[sarcastically]"}],
    [{w:0,text:"Elbows down, chins up. Make the alibi look expensive.",tag:"[confidently]",move:"angle"},{w:1,text:"I can do expensive.",tag:"[excited]"},{w:2,text:"You can do almost.",tag:"[chuckles]"}]
   ],
   during:[
    [{w:0,text:"Keep the page between you. The lie is in the margin.",tag:"[confidently]",move:"close"},{w:1,text:"Which margin?",tag:"[curious]"}],
    [{w:0,text:"Chin on the hand. Sell the thinking, not the nap.",tag:"[playfully]",move:"angle"},{w:2,text:"I'm thinking very expensively.",tag:"[chuckles]"}],
    [{w:0,text:"Match the lean. You're conspirators with good posture.",tag:"[confidently]",move:"point"},{w:1,text:"Posture I can fake.",tag:"[playfully]"}]
   ],
   watch:[
    [{w:0,text:"Critic on the set. Make the alibi convincing.",tag:"[playfully]"},{w:1,text:"I have never lied in my life.",tag:"[dramatically]"},{w:2,text:"And that was lie number one.",tag:"[chuckles]"}],
    [{w:0,text:"They're reading you both. Turn the page like it matters.",tag:"[confidently]"},{w:2,text:"It matters. It's the only page we have.",tag:"[playfully]"}],
    [{w:0,text:"No winking at the audience. The secret stays on the bed.",tag:"[playfully]"},{w:1,text:"My wink is retired.",tag:"[chuckles]"}]
   ],
   join:[
    [{w:0,text:"Guest reads the M side. You, off the page and into the cheap seats.",tag:"[playfully]",move:"places"},{w:1,text:"I'll grade the alibi from over here.",tag:"[chuckles]"},{w:2,text:"Prop up with me. We'll make the notes look dangerous.",tag:"[warmly]"}],
    [{w:0,text:"New reader in. Don't help them. Let the lie work.",tag:"[confidently]"},{w:1,text:"I wasn't going to help. I was going to narrate.",tag:"[playfully]"},{w:2,text:"Narrate silently. It's a close-up.",tag:"[sarcastically]"}],
    [{w:0,text:"You're beside the set, not in the secret. Watch the hand, not the camera.",tag:"[confidently]"},{w:1,text:"Hand, not camera. I can learn.",tag:"[curious]"},{w:2,text:"Lean in when I do. We'll sell it.",tag:"[playfully]"}]
   ],
   aside:[
    [{w:1,text:"The margin's the tell. You almost looked at it.",tag:"[curious]"},{w:0,text:"Notes from the peanut gallery can wait.",tag:"[playfully]"}],
    [{w:1,text:"I'd have turned the page sooner.",tag:"[playfully]"},{w:2,text:"And ruined it. Sit pretty.",tag:"[chuckles]"}],
    [{w:1,text:"This alibi is holding. I'm almost convinced.",tag:"[excited]"},{w:0,text:"Almost is the review we want.",tag:"[chuckles]"}]
   ],
   after:[
    [{w:0,text:"The alibi holds. I'm almost ready to believe you.",tag:"[playfully]",move:"celebrate"},{w:1,text:"That's the nicest accusation today.",tag:"[chuckles]"},{w:2,text:"Don't frame it. We need the doubt.",tag:"[playfully]"}],
    [{w:0,text:"Print the notes. The smile stayed hidden.",tag:"[confidently]"},{w:2,text:"Barely.",tag:"[chuckles]"},{w:1,text:"I saw it. I'm a professional.",tag:"[playfully]"}],
    [{w:0,text:"Cut. That page just paid for the set.",tag:"[excited]"},{w:1,text:"Do pages get residuals?",tag:"[curious]"},{w:2,text:"Only if they can act.",tag:"[sarcastically]"}]
   ]
  },
  Slide:{
   before:[
    [{w:0,text:"Heads apart. You're furious and pretending you aren't.",tag:"[confidently]",move:"places"},{w:1,text:"I can pretend. It's on my résumé.",tag:"[playfully]"},{w:2,text:"Your résumé also says punctual.",tag:"[chuckles]"}],
    [{w:0,text:"Don't close the gap. The silence is the argument.",tag:"[confidently]",move:"point"},{w:1,text:"Silence is not my specialty.",tag:"[dramatically]"},{w:2,text:"Then suffer quietly. It's the scene.",tag:"[sarcastically]"}],
    [{w:0,text:"Opposite corners of the same bed. No reaching.",tag:"[confidently]",move:"wide"},{w:1,text:"What if I reach with my eyes?",tag:"[playfully]"},{w:2,text:"Eyes are already too much. Hold them.",tag:"[warmly]"}]
   ],
   during:[
    [{w:0,text:"Don't drift together. The fight is the distance.",tag:"[confidently]",move:"wide"},{w:2,text:"I can be distant on purpose.",tag:"[sarcastically]"}],
    [{w:0,text:"Jaw soft, eyes sharp. You're angry, not auditioning for it.",tag:"[confidently]",move:"close"},{w:1,text:"This is my gentle fury.",tag:"[dramatically]"}],
    [{w:0,text:"Hold. That look is the whole third act.",tag:"[excited]",move:"angle"},{w:2,text:"Then tell him to stop smiling.",tag:"[chuckles]"}]
   ],
   watch:[
    [{w:0,text:"Guest on set. Don't settle the argument for their comfort.",tag:"[confidently]"},{w:2,text:"Comfort was never the offer.",tag:"[sarcastically]"},{w:1,text:"I can sulk very hospitably.",tag:"[playfully]"}],
    [{w:0,text:"Let them feel the frost. Both of you.",tag:"[playfully]"},{w:1,text:"Frost is my warm color.",tag:"[chuckles]"}],
    [{w:0,text:"Nobody apologizes until I say cut.",tag:"[confidently]"},{w:2,text:"Wouldn't dream of it.",tag:"[playfully]"}]
   ],
   join:[
    [{w:0,text:"Guest takes the grudge. You can fume from the aisle.",tag:"[playfully]",move:"places"},{w:1,text:"I fume beautifully from a distance.",tag:"[dramatically]"},{w:2,text:"Stay on your side. I'll stay on mine. That's the fight.",tag:"[confidently]"}],
    [{w:0,text:"M spot is taken. Spectator, no coaching from the wings.",tag:"[confidently]"},{w:1,text:"I'll coach with my eyebrows only.",tag:"[chuckles]"},{w:2,text:"Eyebrows count. Park them.",tag:"[sarcastically]"}],
    [{w:0,text:"Step off the bed. Our guest is angry enough for both of you.",tag:"[excited]"},{w:1,text:"Rude, and accurate. I'll watch.",tag:"[playfully]"},{w:2,text:"Don't you dare make them laugh. This is a cold scene.",tag:"[playfully]"}]
   ],
   aside:[
    [{w:1,text:"Don't apologize. I can see you thinking about it.",tag:"[dramatically]"},{w:0,text:"Spectator, the frost is working. Leave it.",tag:"[confidently]"}],
    [{w:1,text:"That silence is louder than my version.",tag:"[curious]"},{w:2,text:"Then let it be louder.",tag:"[sarcastically]"}],
    [{w:1,text:"I'm rooting for neither of you. It's the role.",tag:"[playfully]"},{w:0,text:"Perfect. Stay unhelpful.",tag:"[chuckles]"}]
   ],
   after:[
    [{w:0,text:"The frost held. Nobody made up early.",tag:"[excited]",move:"celebrate"},{w:2,text:"I was enjoying the grudge.",tag:"[playfully]"},{w:1,text:"I felt it from the aisle. Very professional.",tag:"[chuckles]"}],
    [{w:0,text:"Print the argument. The distance did the work.",tag:"[confidently]"},{w:1,text:"Distance is my new specialty.",tag:"[playfully]"},{w:2,text:"Don't get comfortable. I might forgive you off camera.",tag:"[warmly]"}],
    [{w:0,text:"Cut. That silence had better timing than both of you usually do.",tag:"[chuckles]"},{w:1,text:"I am wounded, and available for the sequel.",tag:"[dramatically]"},{w:2,text:"Sequel's just more not speaking. I'm in.",tag:"[playfully]"}]
   ]
  }
 };
 const data={direction,lines,banter,events,commands,success,failed,roles,cues,movies,scenes,reactions,performances};
 if(typeof module==='object')module.exports=data;
 else root.VoidStudioScript=data;
})(globalThis);
