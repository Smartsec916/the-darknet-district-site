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
  {"w":2,"text":"I'm beginning to understand why we're an independent studio.","tag":"[confidently]"}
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
  after:[[328],[329],[330],[331],[332],[333],[334],[335]]
 }};
 const data={direction,lines,banter,events,commands,success,failed,roles,cues,movies,scenes,reactions};
 if(typeof module==='object')module.exports=data;
 else root.VoidStudioScript=data;
})(globalThis);
