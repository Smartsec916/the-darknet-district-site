(function(root){
 'use strict';
 const names=["Emi","Yui","Rei","Nao"],personalities=["Witty • class clown","Quiet • cautious","Academic • competitive","Confident • skeptical"];
 const lines=[
  [0,"Sensei, does confidence count if you have absolutely no idea what you're doing?","Confidence helps you speak. Evidence helps you answer.","I can award one point for delivery."],
  [3,"Is there a beginner difficulty setting?","Start with the labels and work up to the processes.","The tutorial is on page one."],
  [1,"Does the practical involve labeling things or panicking?","Practice with the diagrams. There's no time pressure today.","Panic is an optional module."],
  [0,"Can I cite my roommate as an unreliable source?","Use a source you can verify independently.","Your roommate can review the cafeteria."],
  [2,"How many points for spelling fallopian correctly?","Learn what the tube does as well as its name.","Correct spelling buys you one fewer red mark."],
  [0,"Can my left brain take the test for both of us?","Both sides of the brain work together.","Both halves need to attend."],
  [0,"Is the nervous system named after finals week?","It's named for nerves.","Finals week is a field test."],
  [3,"Does sleeping on my notes count as absorption?","You still have to read them.","Try opening the book first."],
  [1,"Does the appendix have a job in this textbook?","Look at the end of the book for supplementary material.","Our appendix is earning its keep."],
  [0,"If I draw a heart emoji, how many marks do I lose?","Draw the organ in the diagram.","Save the emoji for the group chat."],
  [2,"Is the group project graded on actual chemistry?","We'll grade collaboration and accuracy.","No matchmaking on my rubric."],
  [0,"Can you audit a relationship before enrolling?","Talk about expectations before committing.","There's no enrollment fee."],
  [0,"Is a crush a prerequisite for heartbreak?","Disappointment can happen in any relationship.","The prerequisite is caring."],
  [3,"Can a conversation die of natural causes?","Some conversations just reach a natural end.","A respectful goodbye works wonders."],
  [1,"Do butterflies in the stomach need student housing?","It's an expression for a nervous feeling.","The housing office says no insects."],
  [0,"Does awkward silence count toward participation?","You can participate by writing a question.","A quiet room isn't a full answer sheet."],
  [2,"Is pretending to check my phone a reflex?","It can be a habit. Notice what triggers it.","Your lock screen must feel appreciated."],
  [0,"If I laugh at my own joke, is that positive feedback?","Feedback from others gives you more information.","I admire your loyal audience."],
  [0,"Can I put emotional support snacks on my lab budget?","Bring a snack, but it isn't lab equipment.","Try a controlled tasting at lunch."],
  [3,"Is sharing an umbrella a team sport?","Ask whether the other person wants to share.","Only if both people stay dry."],
  [1,"Can charisma be borrowed from the campus library?","Practice listening and asking questions.","The library has a long waiting list."],
  [0,"How do I tell a date from a very long study session?","Ask what kind of outing they had in mind.","Count the unopened books."],
  [2,"Can I blame my hormones for that haircut?","A haircut is a choice. Hormones aren't an excuse.","Save that question for your stylist."],
  [0,"Is there a medical name for texting my ex at midnight?","Think about whether contact is welcome.","Let's call that a draft until morning."],
  [0,"Do couples who finish each other's sentences get half credit?","Give each other room to finish.","You can split the pencil."],
  [3,"How do I drop a class my heart signed up for?","Tell the other person you need a change.","Our registrar has limited powers."],
  [1,"Does a broken heart qualify for an extension?","Speak with student support if you're struggling.","Poems are due Friday either way."],
  [0,"Is there a citation style for things my aunt swears are true?","Look for a reliable source first.","Auntie needs a bibliography."],
  [2,"Can I list surviving a first date under fieldwork?","Only report research done with informed consent.","Keep your dinner receipt for yourself."],
  [0,"Why is every anatomy diagram looking so calm?","It helps to draw one feature at a time.","The diagram got the questions early."],
  [0,"Can we take a moment to thank whoever invented erasers?","Changing your answer is part of learning.","A round of applause for the eraser."],
  [3,"Is the funny bone covered in the humor module?","The name refers to a nerve near the elbow.","We'll save the comedy for next term."],
  [1,"Does the brain have office hours?","Rest can help with focus.","Mine takes appointments after coffee."],
  [0,"Is it still independent research if my friends keep interfering?","Feedback can help. You still make your own choices.","That's quite an editorial board."],
  [2,"Can a study group break up over seating arrangements?","Talk it over and rotate seats.","The window is popular today."],
  [0,"How many coffees before I become a research ethics issue?","Take a break if you're uncomfortable.","Give the mug a rest."],
  [0,"Will the final have multiple choice or multiple regrets?","You can learn from a wrong answer.","Regret isn't a bubble on the form."],
  [3,"Can I get a refund on last week's terrible advice?","Check advice against reliable sources.","The coupon desk is closed."],
  [1,"Why does my voice crack when I try to sound authoritative?","Speaking under pressure can be hard. Take your time.","Even a squeak gets the floor."],
  [0,"Can punctuation ruin a perfectly good date?","Tone is easy to misread. Clarify in words.","One period can do a lot of work."],
  [2,"Is the syllabus legally allowed to know this much about me?","You choose what personal information to share.","I promise the syllabus can't see you."],
  [0,"Does nodding wisely earn any partial credit?","I'd like to hear your reasoning too.","Your neck earns full credit."],
  [0,"Can we use a lifeline if the diagram has no labels?","Start with a landmark you recognize.","The glossary is still in the game."],
  [3,"Do my notes count as modern art?","If you can read them, that's a start.","I'll ask the campus gallery."],
  [1,"Is there a lab coat that makes me look prepared?","Understanding beats appearances.","The coat can't sit the exam."],
  [0,"Can I submit my answer as an interpretive dance?","Explain the process in your own words.","Keep the aisles clear."],
  [2,"Was that a rhetorical question or did I just fail?","It was an invitation to think.","You're still enrolled."],
  [0,"Does remembering the page color count as recall?","Use color as a cue and try recalling the words.","A bold guess in a white textbook."],
  [0,"If I put a graph on it, does my opinion become science?","You still need evidence.","Give that opinion a proper axis."],
  [3,"Can we grade the diagrams on artistic courage?","Accuracy first, creativity second.","The organs don't need eyebrows."],
  [1,"Do we lose marks for laughing at perfectly normal words?","A laugh is fine. Don't laugh at a classmate.","We'll call it a breathing break."],
  [0,"Can I get an excused absence from my own presentation?","Talk to me about alternatives after class.","The slides can't present themselves."],
  [2,"Does a highlighter work if I highlight everything?","Try marking just the key terms.","You've invented a yellow textbook."],
  [0,"Does the circulatory system ever get tired of going in circles?","Circulation is a continuous process.","Let's break the circle and move on."],
  [0,"Can I call my procrastination delayed gratification?","Plan smaller tasks with deadlines.","A very patient reward."],
  [3,"Is embarrassment contagious across desk rows?","People can pick up on each other's feelings.","The back row appears affected."],
  [1,"Does a dramatic pause make a wrong answer sound better?","Use the pause to check your reasoning.","The suspense was excellent."],
  [0,"If I answer in Latin, will anyone know I'm guessing?","Use terminology everyone can follow.","I'll consult the classics department."],
  [2,"Are we supposed to memorize the diagram or become friends with it?","Learn the labels and how the parts connect.","No need to invite it to lunch."],
  [0,"Is this the part where the bell saves me?","Take one more question before we finish.","The clock is staying neutral."],
  [3,"Can two people have chemistry if they both failed chemistry?","A grade says nothing about how two people get along.","Leave your research team at home for this one."],
  [1,"Does lending someone a pen count as making the first move?","It's a kindness. Start a conversation before assuming more.","Even a good detective checks the evidence."],
  [0,"Is it a study date if only one of us brought a book?","Ask if you both meant it as a date.","Even a good detective checks the evidence."],
  [2,"How long can I hold eye contact before it becomes a staring contest?","If they seem uncomfortable, look away and give them space.","Start with a conversation, skip the lab report."],
  [3,"If we both reach for the last dumpling, is that fate?","Split it, and ask if they'd like another.","Even a good detective checks the evidence."],
  [1,"Can I use the scientific method to find out who likes me?","Ask them directly. They're a person, not an experiment.","Even a good detective checks the evidence."],
  [0,"Is a shared playlist a reliable sign of interest?","A playlist tells you their music taste. Ask about the rest.","Even a good detective checks the evidence."],
  [2,"What if the spark turns out to be static from my sweater?","Static is real. Attraction takes a little more conversation.","Even a good detective checks the evidence."],
  [3,"Does offering the window seat mean what I hope it means?","A seat is a nice gesture, not a promise.","Even a good detective checks the evidence."],
  [1,"How many coincidences before I admit I planned the encounter?","Be upfront about wanting to meet. Respect their space.","Even a good detective checks the evidence."],
  [0,"If someone brings me coffee every day, am I the experiment?","Thank them and ask if they'd like to have coffee together.","Even a good detective checks the evidence."],
  [2,"Is the best way to break the ice really to ask about bones?","Try asking about something you both enjoy.","Try it without a slide deck."],
  [3,"Can two introverts flirt entirely through library book reservations?","You can start with a book recommendation.","Start with a conversation, skip the lab report."],
  [1,"Is there a polite way to ask if that wink was intentional?","Ask gently and accept whatever answer they give.","Even a good detective checks the evidence."],
  [0,"What if I accidentally sent a heart to the whole seminar?","A short clarification is enough. Then let it go.","Try it without a slide deck."],
  [2,"Can a blush be entered into evidence?","Blushing tells you very little about someone's intentions.","Even a good detective checks the evidence."],
  [3,"Do I need a second opinion on this very ambiguous smile?","A smile can mean lots of things. Ask the person.","Even a good detective checks the evidence."],
  [1,"Would it be bold to put my number in the study guide?","Offer your own number privately and without pressure.","Leave your research team at home for this one."],
  [0,"Is matching someone's walking pace a form of choreography?","You can walk together if you're both comfortable.","Start with a conversation, skip the lab report."],
  [2,"Can a love letter have footnotes?","Write it in your own voice. Footnotes are optional.","Leave your research team at home for this one."],
  [3,"Is a double date twice as awkward or half as much pressure?","It depends on the people. Let everyone choose.","Start with a conversation, skip the lab report."],
  [1,"When do matching lab coats become a couple's outfit?","Matching uniforms don't define a relationship.","Even a good detective checks the evidence."],
  [0,"Can I ask a classmate out without making the whole table cheer?","Ask privately, away from your friends.","Leave your research team at home for this one."],
  [2,"How should I respond if my crush asks to compare notes?","Clarify whether they need notes or want to spend time together.","Even a good detective checks the evidence."],
  [3,"Is sharing one pair of earbuds a declaration of intent?","It means you've agreed to share music.","Start with a conversation, skip the lab report."],
  [1,"Does laughing too hard at a bad joke give me away?","People laugh for many reasons, including nerves.","Even a good detective checks the evidence."],
  [0,"Is there a unit of measurement for romantic tension?","Try words instead of measurements.","Start with a conversation, skip the lab report."],
  [2,"Would a graph make my feelings easier to explain?","A direct conversation is easier to interpret.","Try it without a slide deck."],
  [3,"If I save two seats, am I being obvious?","Offer the seat without expecting anything in return.","Even a good detective checks the evidence."],
  [1,"Is it normal to forget your own major halfway through a compliment?","Nerves happen. Pause and take your time.","Try it without a slide deck."],
  [0,"Can we classify the difference between cute and dangerously charming?","Different people find different qualities appealing.","Start with a conversation, skip the lab report."],
  [2,"Does my pulse have to announce every visitor to the library?","A pulse change isn't proof of attraction.","Even a good detective checks the evidence."],
  [3,"Is borrowing a hoodie a short-term or long-term arrangement?","Return it when agreed. Ask before borrowing it again.","Start with a conversation, skip the lab report."],
  [1,"What is the average recovery time after calling a date by the wrong name?","Apologize sincerely. There's no fixed timetable.","Try it without a slide deck."],
  [0,"Does being good at group work translate to being a good partner?","Listening helps in both, but every relationship is different.","Start with a conversation, skip the lab report."],
  [2,"What's the etiquette for a first date at the campus clinic fundraiser?","Check that they're comfortable with the setting.","Leave your research team at home for this one."],
  [3,"Can I ask someone to dance without demonstrating my technique first?","Yes. An invitation isn't an audition.","Leave your research team at home for this one."],
  [1,"Should I admit I took the long route to walk home with someone?","Be honest and ask if they want company.","Try it without a slide deck."],
  [0,"How do you tell an invitation from an exceptionally friendly weather forecast?","Try asking if they'd like to go out.","Even a good detective checks the evidence."],
  [2,"Do people ever actually go upstairs just to see the rooftop garden?","Take the invitation literally. Don't assume anything else.","Even a good detective checks the evidence."],
  [3,"What if my opening line works and I have no second line?","Listen to the answer and ask a follow-up.","Try it without a slide deck."],
  [1,"Can I take my best friend along as a confidence consultant?","Check with your date before bringing a friend.","Leave your research team at home for this one."],
  [0,"Is a picnic still romantic if we eat convenience store rice balls?","Yes. A thoughtful plan matters more than the price.","Leave your research team at home for this one."],
  [2,"Should a confession be shorter than a graduation speech?","A few honest words leave room for a reply.","Try it without a slide deck."],
  [3,"Is it a bad sign if our horoscopes have asked for privacy?","Talk to each other about what you want.","Start with a conversation, skip the lab report."],
  [1,"Does holding the door for my crush six buildings early seem keen?","A simple hello is enough.","Leave your research team at home for this one."],
  [0,"How many drafts should a two-word message need?","Try one clear message, then give them time.","Try it without a slide deck."],
  [2,"Can I practice saying hello without my friends providing commentary?","You can ask friends to give you some space.","Try it without a slide deck."],
  [3,"What if the person I'm trying to impress is the only one who isn't looking?","You can't demand attention. Respect their choices.","Try it without a slide deck."],
  [1,"Is there a way to turn a terrible pun into a decent invitation?","Ask if they'd like to meet, and make it easy to decline.","Leave your research team at home for this one."],
  [0,"Does it mean anything if two people always choose the same elective?","It could just mean you share an interest.","Even a good detective checks the evidence."],
  [2,"Can a really good hug make you forget your train stop?","Ask before a hug, and keep an eye on the train map.","Start with a conversation, skip the lab report."],
  [3,"Are two straws in a drink an outdated research method?","Sharing a drink is a choice, not a test.","Start with a conversation, skip the lab report."],
  [1,"Is baking cookies for one classmate a statistically significant gesture?","A gift doesn't create an obligation.","Even a good detective checks the evidence."],
  [0,"Could I just ask if we're flirting, or does that spoil the mystery?","Yes. Asking is often the kindest option.","Start with a conversation, skip the lab report."],
  [2,"What if my crush knows my coffee order but not my name?","Introduce yourself. A familiar order isn't a relationship.","Even a good detective checks the evidence."],
  [3,"Should I tell someone they look good or let my face do it?","A respectful compliment is fine if it's welcome.","Try it without a slide deck."],
  [1,"Does blushing harder when someone notices count as a feedback loop?","Noticing attention can make someone more self-conscious.","Start with a conversation, skip the lab report."],
  [0,"What happens when two people try to play it cool indefinitely?","Someone can break the silence with an honest question.","Start with a conversation, skip the lab report."],
  [2,"Is enthusiasm more attractive than pretending to be mysterious?","People have different preferences. Be genuine.","Try it without a slide deck."],
  [3,"If I invite my crush to the festival, can I call it fieldwork?","Call it an invitation and let them decide.","Try it without a slide deck."],
  [1,"Would saying I like your laugh work better than my usual nervous wave?","A sincere compliment can be a good start.","Leave your research team at home for this one."],
  [0,"Can I tell my lab partner they're the highlight of my timetable?","Be mindful that you'll still be working together.","Try it without a slide deck."],
  [3,"Is asking someone to the planetarium too much for a first date?","Ask whether they'd enjoy that kind of outing.","Leave your research team at home for this one."],
  [2,"Would a compliment about someone's handwriting sound surprisingly intimate?","A specific compliment about someone's work is fine.","Try it without a slide deck."],
  [3,"Can I say the best view on campus is across my study table?","Keep it simple and make sure the attention is welcome.","Leave your research team at home for this one."],
  [1,"How do I tell someone their smile has ruined my concentration?","Tell them you enjoy their company without making them responsible.","Try it without a slide deck."],
  [0,"Is an invitation to karaoke a good way to test compatibility?","It's an outing, not a test. Check they enjoy singing.","Leave your research team at home for this one."],
  [3,"What if I like the way someone explains things more than the subject?","You might admire a skill. You don't need to label it.","Try it without a slide deck."],
  [2,"Is it charming or alarming to remember someone's favorite tea?","Remembering a preference can be thoughtful.","Leave your research team at home for this one."],
  [3,"Can I say my crush has excellent taste because they picked me?","Only if you both enjoy that kind of humor.","Try it without a slide deck."],
  [1,"Is it fair to blame those dimples for a missed deadline?","Your deadline is your responsibility.","Leave your research team at home for this one."],
  [0,"Would a handwritten invitation to lunch be a bit much?","Keep it short and deliver it privately.","Try it without a slide deck."],
  [3,"Do I tell my date I dressed up or pretend I always look this good?","It's fine to say you made an effort.","Leave your research team at home for this one."],
  [2,"Can I offer my arm without sounding like a period drama?","Ask first and let them choose.","Try it without a slide deck."],
  [3,"If someone calls me charming, should I insist on a larger sample?","Accepting a compliment with thanks is enough.","Leave your research team at home for this one."],
  [1,"How do I compliment a classmate without turning bright red?","You don't have to hide a blush to be sincere.","Try it without a slide deck."],
  [0,"Would you save me a dance sound better in Japanese?","Use words you both understand.","Leave your research team at home for this one."],
  [3,"Can I tell a date they make the last train worth missing?","Plan a safe way home first.","Try it without a slide deck."],
  [2,"Is a smile across the lecture hall enough reason to say hello?","You can say hello and see if they want to talk.","Leave your research team at home for this one."],
  [3,"Should I let my crush win at darts or show off a little?","Play fairly. Competition can be friendly.","Try it without a slide deck."],
  [1,"How do I say I missed you after a single afternoon?","Say you enjoyed spending time together.","Leave your research team at home for this one."],
  [0,"Can I call it a coincidence if I've brought my classmate flowers?","A gift is best given without expectations.","Try it without a slide deck."],
  [3,"Is it too soon to name a constellation after my date?","Ask how they feel about grand gestures.","Leave your research team at home for this one."],
  [2,"Can I ask someone out while we're both hiding from the rain?","Yes. Make sure they have space to decline.","Try it without a slide deck."],
  [3,"What if the butterflies start before my date even arrives?","Feeling nervous before a date is common.","Leave your research team at home for this one."],
  [1,"Should I admit I practiced my casual smile in the mirror?","A little honesty about nerves can help.","Try it without a slide deck."],
  [0,"Is a bookstore date just an excuse to stand close in narrow aisles?","Give each other room, even in a narrow aisle.","Leave your research team at home for this one."],
  [3,"Can I compliment someone's voice without asking them to read the whole chapter?","Keep the compliment brief and respectful.","Try it without a slide deck."],
  [2,"Is it flirting if I only make terrible puns around one person?","If you're interested, try saying so clearly.","Leave your research team at home for this one."],
  [3,"Could my classmate and I skip the guessing and go for noodles?","Yes. Ask once and respect their answer.","Try it without a slide deck."],
  [1,"What if I want our group project to end with dinner for two?","Finish the work first. Ask separately.","Leave your research team at home for this one."],
  [0,"Is a slow dance a reasonable request at a very fast concert?","Check that your partner wants the same thing.","Try it without a slide deck."],
  [3,"Can I tell my crush my calendar suddenly cleared up?","Give a real time and ask if it works for them.","Leave your research team at home for this one."],
  [2,"Would a second invitation sound better with a little less trembling?","Only ask again if the first response left room for it.","Try it without a slide deck."],
  [3,"Can a date be impressed by how well I listen?","Listening matters more than trying to impress.","Leave your research team at home for this one."],
  [1,"Is it corny to offer someone the first cherry blossom of spring?","Choose a small gesture they'd actually enjoy.","Try it without a slide deck."],
  [0,"Do you think a confident hello beats an elaborate pickup line?","A simple greeting is often easier to answer.","Leave your research team at home for this one."],
  [3,"How do I say I like you without recruiting my entire dorm?","Find a quiet moment without an audience.","Try it without a slide deck."],
  [2,"Would it be too direct to say I'd like to see you again?","That's clear and respectful. Give them time to answer.","Leave your research team at home for this one."],
  [2,"What do the ovaries do besides release eggs?","They make hormones including estrogen and progesterone.","Compare the structures on the board."],
  [1,"What does ovulation mean?","An ovary releases an egg.","Compare the structures on the board."],
  [2,"Where does fertilization usually happen?","Usually in a fallopian tube.","Compare the structures on the board."],
  [3,"What connects the uterus to the vagina?","The cervix is the lower part of the uterus and opens into the vagina.","Compare the structures on the board."],
  [0,"Is the vulva the same as the vagina?","The vulva is external. The vagina is an internal canal.","Compare the structures on the board."],
  [2,"What's the endometrium?","It's the lining of the uterus.","Compare the structures on the board."],
  [1,"What is shed during a period?","Blood and tissue from the uterine lining.","Compare the structures on the board."],
  [2,"Does every menstrual cycle take exactly twenty-eight days?","No. Cycle length varies between people and over time.","Compare the structures on the board."],
  [3,"Does ovulation always happen on day fourteen?","No. Timing varies, even between cycles.","Compare the structures on the board."],
  [0,"Where does a pregnancy normally implant?","In the lining of the uterus.","Compare the structures on the board."],
  [2,"Which organs produce sperm?","The testes produce sperm.","Compare the structures on the board."],
  [1,"Where do sperm mature after leaving the testes?","In the epididymis, a coiled tube on each testis.","Compare the structures on the board."],
  [2,"What's the role of the vas deferens?","It transports sperm from the epididymis.","Compare the structures on the board."],
  [3,"Are semen and sperm the same thing?","Sperm are cells. Semen is the fluid that can carry them.","Compare the structures on the board."],
  [0,"Does the prostate make sperm?","No. It contributes fluid to semen.","Compare the structures on the board."],
  [2,"What is the scrotum for?","It protects the testes and helps regulate their temperature.","Compare the structures on the board."],
  [1,"What does the urethra do?","It carries urine out of the body and can also carry semen in male anatomy.","Compare the structures on the board."],
  [2,"Do the testes make hormones too?","Yes. They produce testosterone.","Compare the structures on the board."],
  [3,"Is testosterone found only in men?","No. People of all sexes produce it in varying amounts.","Compare the structures on the board."],
  [0,"What makes a hormone different from an organ?","A hormone is a chemical messenger. An organ is a body structure.","Which other body systems do hormones affect?"],
  [2,"How do hormones reach distant organs?","Many travel through the bloodstream to target cells.","Which other body systems do hormones affect?"],
  [1,"Can hormones affect more than reproduction?","Yes. They also influence growth and metabolism.","Which other body systems do hormones affect?"],
  [2,"Can two healthy people have different hormone levels?","Yes. Levels can vary with age, timing and individual biology.","Which other body systems do hormones affect?"],
  [3,"Can I tell if someone likes me from their pulse?","No. A pulse can change for many reasons. Ask them.","How could we check in respectfully?"],
  [0,"Does blushing mean someone wants attention?","No. An involuntary response isn't permission.","How could we check in respectfully?"],
  [2,"What does contraception mean?","Methods used to prevent pregnancy.","Where could we find confidential advice?"],
  [1,"Does the pill prevent sexually transmitted infections?","No. It prevents pregnancy but doesn't protect against infections.","Where could we find confidential advice?"],
  [2,"Do condoms prevent every infection?","They reduce the risk of many infections but don't eliminate it.","Where could we find confidential advice?"],
  [3,"Why does consistent condom use matter?","Protection depends on correct use every time.","Where could we find confidential advice?"],
  [0,"Can a person have an infection without obvious symptoms?","Yes. Testing can detect infections that cause no obvious symptoms.","Where could we find confidential advice?"],
  [2,"Who can help someone choose contraception?","A qualified clinician can explain options based on health and preferences.","Where could we find confidential advice?"],
  [1,"Is it okay to change your mind after saying yes?","Yes. Consent can be withdrawn at any time.","How could we check in respectfully?"],
  [2,"Does silence mean agreement?","No. Pause and check for a clear, freely given yes.","How could we check in respectfully?"],
  [3,"If someone freezes, what should a partner do?","Stop and check in. Don't assume agreement.","How could we check in respectfully?"],
  [0,"Does permission for one thing cover anything else?","No. Consent is specific to what was agreed.","How could we check in respectfully?"],
  [2,"Can a sleeping person give consent?","No. They can't make a present, informed choice while asleep.","How could we check in respectfully?"],
  [1,"What if a partner says yes because they're afraid?","Pressure and fear undermine free choice. Stop.","How could we check in respectfully?"],
  [2,"How can someone bring up a boundary kindly?","State the limit clearly. A caring partner will respect it.","How could we check in respectfully?"],
  [3,"Can a healthy couple disagree about affection?","Yes. Discuss preferences and respect each person's limits.","How could we check in respectfully?"],
  [0,"Is it rude to check in more than once?","No. A check-in gives either person space to speak up.","How could we check in respectfully?"],
  [3,"Does a dating app's compatibility score count as evidence?","It's a prediction based on limited inputs, not proof.","Check with the person, not the algorithm."],
  [0,"Is emotional availability sold separately from the implant?","Availability is something to discuss together.","There is no firmware patch for listening."],
  [2,"Can a neural assistant tell the difference between a crush and caffeine?","It can measure signals, not tell you what someone feels.","Check with the person, not the algorithm."],
  [1,"If I upgrade my optics, do I need to retake anatomy?","Review what changed and what stayed biological.","There is no firmware patch for listening."],
  [3,"Can a synthetic heart skip a beat for dramatic effect?","A sound effect and an actual heart rhythm are different.","There is no firmware patch for listening."],
  [0,"Does the Communion have a policy on robot weddings?","That's a question for the Communion's officiants.","Check with the person, not the algorithm."],
  [2,"Can an android ask for space without meaning orbital space?","Yes. Respect the request for distance.","There is no firmware patch for listening."],
  [1,"What if my translation chip turns a compliment into a proposal?","Check the translation before sending anything personal.","There is no firmware patch for listening."],
  [3,"Should my pulse monitor keep my crush a secret?","Health data should stay private unless you choose to share it.","Privacy comes before convenience."],
  [0,"Is it ethical to let a chatbot write an apology?","Use your own words and take responsibility.","Check with the person, not the algorithm."],
  [2,"Can I ask my smart glasses to stop rating my dates?","Turn off the ratings and listen to the person.","Privacy comes before convenience."],
  [1,"What if my avatar is better at small talk than I am?","Practice the same conversations without your avatar.","There is no firmware patch for listening."],
  [3,"Can an augmented smile fool a lie detector?","A smile isn't reliable proof of truthfulness.","Check with the person, not the algorithm."],
  [0,"Is there a privacy setting for blushing?","You can hide the display. A blush doesn't reveal intent.","Privacy comes before convenience."],
  [2,"What happens when two matchmaking algorithms disagree?","Ask the people involved what they want.","Check with the person, not the algorithm."],
  [1,"Can someone revoke permission to share a memory recording?","Yes. Stop sharing and explain any limits on deleting past copies.","Privacy comes before convenience."],
  [3,"Is a hologram date still a date if the network drops?","Agree together on whether to reconnect or reschedule.","There is no firmware patch for listening."],
  [0,"Who owns the heart rate data from a first date?","Check who collected it, who can see it and how to opt out.","Privacy comes before convenience."],
  [2,"Can a cybernetic upgrade change how someone experiences touch?","Sensory feedback depends on the device and the individual.","There is no firmware patch for listening."],
  [1,"Should an android ask before saving a conversation?","Ask before recording. Respect a refusal.","Privacy comes before convenience."],
  [3,"Is there a patch for saying the wrong name?","Apologize directly. A software patch can't do that for you.","There is no firmware patch for listening."],
  [0,"Can someone choose to turn off a shared sensory link?","Yes. Either person can end the link.","Privacy comes before convenience."],
  [2,"Does my implant need permission to broadcast a mood?","Sharing should be opt-in and easy to stop.","Privacy comes before convenience."],
  [1,"What if a romantic simulation mistakes politeness for interest?","Politeness isn't consent. Stop and check.","Check with the person, not the algorithm."],
  [3,"Would you trust a dating coach built by the District transit authority?","Check the source before trusting personal advice.","There is no firmware patch for listening."],
  [0,"Can I mute a breakup notification until after finals?","You can set quiet hours and ask for support.","Check with the person, not the algorithm."],
  [2,"Is it honest to send a perfect holographic double to dinner?","Be clear about who's actually attending.","There is no firmware patch for listening."],
  [1,"What if my digital assistant accepts an invitation without asking me?","Have the assistant confirm with you first.","Check with the person, not the algorithm."],
  [3,"Should a virtual partner remember a boundary after a reset?","Confirm boundaries again if the system has lost them.","Privacy comes before convenience."],
  [0,"Can the District issue a warranty for a broken heart?","No warranty, but support from friends can help.","There is no firmware patch for listening."],
  [1,"Sumimasen, could I submit this one anonymously?","Yes. Leave your question unsigned.","Nobody needs to share personal details."],
  [3,"This sounded much less embarrassing in my head.","You don't need to explain why you're asking.","Take your time. We can wait."],
  [1,"Can we pretend someone else asked that?","We can discuss the idea without naming anyone.","Nobody needs to share personal details."],
  [2,"Could everyone look at the board for a moment?","Let's turn our attention to the diagram.","Take your time. We can wait."],
  [0,"I had a question, and now I've forgotten how words work.","Take a breath. There's no rush.","Take your time. We can wait."],
  [1,"Can I point to the diagram instead?","Yes. Point to the label and I'll name it.","We can go one label at a time."],
  [3,"Is there a less awkward word for this part?","Let's use the neutral anatomical term.","We can go one label at a time."],
  [1,"Can I have another second to find the right page?","Of course. We'll wait for you.","Take your time. We can wait."],
  [2,"Would it help if I wrote it down first?","Yes. Write it down and share only what you want.","Take your time. We can wait."],
  [0,"Is it normal to go blank when the room goes quiet?","It can happen. Take a moment.","Take your time. We can wait."],
  [1,"I think I pronounced that wrong. Could you say it again?","I'll repeat it slowly, one syllable at a time.","We can go one label at a time."],
  [3,"Could you explain the last term without using my name?","Let's define it for everyone.","Nobody needs to share personal details."],
  [1,"Can someone else read the highlighted bit?","I'll read it for the class.","We can go one label at a time."],
  [2,"I suddenly regret sitting this close to the front.","Nobody has to speak because of where they sit.","Take your time. We can wait."],
  [0,"What if I know the answer but can't say it out loud?","You can submit a written answer.","Take your time. We can wait."],
  [1,"Can we start over from before I raised my hand?","Of course. Start again when you're ready.","Take your time. We can wait."],
  [3,"Does the microphone really have to be on?","We can use a written question instead.","Take your time. We can wait."],
  [1,"I think my example just became a little too specific.","Let's make the example fictional.","Nobody needs to share personal details."],
  [2,"Is it obvious that I'm asking about myself?","You don't owe the class an explanation.","Nobody needs to share personal details."],
  [0,"Could we use imaginary names for this example?","Yes. We'll use fictional names.","Nobody needs to share personal details."],
  [1,"I wasn't expecting my voice to go that high.","Take your time. Your voice is fine.","Take your time. We can wait."],
  [3,"Did I just say that last part out loud?","We'll focus on the question, not the speaker.","Take your time. We can wait."],
  [1,"Can we agree this stays out of the group chat?","Class, please respect everyone's privacy.","Nobody needs to share personal details."],
  [2,"I've lost my place. Could you repeat the question?","I'll repeat the prompt slowly.","We can go one label at a time."],
  [0,"Is it all right to say I haven't had that experience?","Yes. Experience is never a prerequisite.","Take your time. We can wait."],
  [1,"May I ask a basic question without explaining why?","Yes. Questions don't require a personal story.","Take your time. We can wait."],
  [3,"Could you spell that while I collect myself?","I'll write the term on the board.","We can go one label at a time."],
  [1,"Can we take the diagram one label at a time?","Let's start at the first label.","We can go one label at a time."],
  [2,"I think my face is answering before I do.","We won't make assumptions from a blush.","Take your time. We can wait."],
  [0,"Could you ask me again after someone else goes?","We'll come back if you still want to speak.","Take your time. We can wait."],
  [1,"I'm worried I'm mixing up two completely different organs.","Let's compare their locations and functions.","We can go one label at a time."],
  [3,"Can you explain where that is on the other diagram?","Let's find the same landmark in both views.","We can go one label at a time."],
  [1,"Are we allowed to pass on sharing personal examples?","Yes. Sharing personal experiences is always optional.","Nobody needs to share personal details."],
  [2,"Could my friend read the question I wrote?","Yes, if you're both comfortable with that.","Nobody needs to share personal details."],
  [0,"Sensei, I think I need a smaller audience.","We can talk privately after class.","Take your time. We can wait."],
  [1,"Is it okay if I just listen to this part?","Listening is a valid way to participate.","Take your time. We can wait."],
  [3,"Could we have a question box next week?","Yes. We can collect questions without names.","Nobody needs to share personal details."],
  [1,"Can I change my example to something about plants?","Sure. We'll note where the analogy stops.","Nobody needs to share personal details."],
  [2,"I practiced this all morning. Can I try again?","Absolutely. Try at your own pace.","Take your time. We can wait."],
  [0,"Hai, Sensei. Actually, could I have a moment?","We'll pause and give you time.","Take your time. We can wait."],
  [1,"So that's your study plan."],
  [1,"You skipped the tutorial again."],
  [0,"You can multitask."],
  [1,"Finally, an accurate citation."],
  [0,"You just lost one for asking."],
  [3,"Has it attended a lecture?"],
  [1,"Mine starts two weeks early."],
  [1,"Only if you drool."],
  [0,"That's where the answers hide."],
  [1,"Both ventricles, for starters."],
  [0,"Then we're switching partners."],
  [3,"Please read the withdrawal policy."],
  [1,"So is checking your messages."],
  [1,"Yours did at hello."],
  [0,"They're already living rent free."],
  [1,"You've got perfect attendance."],
  [0,"Your phone's upside down."],
  [3,"That's a very small sample."],
  [1,"Only if there's a control snack."],
  [1,"You left me in the rain."],
  [0,"You're on the waiting list."],
  [1,"Did you open the book?"],
  [0,"No, I saw the reference photo."],
  [3,"Bad time management."],
  [1,"Let me finish that for you."],
  [1,"Ask the registrar nicely."],
  [0,"Only on your poetry assignment."],
  [1,"Use the fiction shelf."],
  [0,"Where are your notes?"],
  [3,"It already knows the answers."],
  [1,"You've worn yours to a nub."],
  [1,"You've got a lot of catching up."],
  [0,"Mine closes at noon."],
  [1,"We call that peer review."],
  [0,"You took my window seat."],
  [3,"Put the cup down."],
  [1,"I'm circling all of the above."],
  [1,"You paid in cafeteria coupons."],
  [0,"Say that again in a lower key."],
  [1,"You sent a semicolon."],
  [0,"Wait till you read chapter five."],
  [3,"You nodded through the break."],
  [1,"Phone a biology major."],
  [1,"They're certainly abstract."],
  [0,"We've tried three."],
  [1,"Please leave room for the projector."],
  [0,"You were so close."],
  [3,"It was white."],
  [1,"Show me your axes."],
  [1,"Your ovaries have eyebrows."],
  [0,"We're all in trouble."],
  [1,"Who will click the slides?"],
  [0,"You just bought a yellow book."],
  [3,"This discussion certainly does."],
  [1,"Very delayed."],
  [1,"I caught it from you."],
  [0,"We're still waiting."],
  [1,"The professor might."],
  [0,"You've already given it a name."],
  [3,"We're at university. There is no bell."],
  [0,"There goes my perfect timing."],
  [0,"I'll save it for the blooper reel."],
  [0,"My arm's getting more exercise than my brain."],
  [0,"So much for my grand entrance."],
  [0,"I think I just waved at the clock."],
  [0,"I'll workshop that punchline."],
  [0,"My moment has passed."],
  [0,"Good thing I didn't stand up."],
  [0,"An excellent question goes into retirement."],
  [0,"Another triumph for silent comedy."],
  [1,"Maybe next time."],
  [1,"I'll put it in my notebook."],
  [1,"Actually, I need a little longer."],
  [1,"That's okay. I can wait."],
  [1,"I might ask after the lecture."],
  [1,"Let me check the wording first."],
  [1,"I think I nearly had it."],
  [1,"I can look it up for now."],
  [1,"I lost my nerve a bit."],
  [1,"Maybe it's on the next page."],
  [2,"I'll mark the margin."],
  [2,"I'll check the glossary."],
  [2,"Let me flag that for revision."],
  [2,"I can compare the diagrams."],
  [2,"I'll revisit that point later."],
  [2,"I'll add it to my reading list."],
  [2,"Perhaps the next slide explains it."],
  [2,"I should check my sources first."],
  [2,"I'll keep a note of that."],
  [2,"Another question for office hours."],
  [3,"Well, I tried."],
  [3,"Message received."],
  [3,"Back to my excellent doodle."],
  [3,"Oh, they've moved on."],
  [3,"I'll spare everyone the suspense."],
  [3,"Time for a strategic retreat."],
  [3,"Was I on mute?"],
  [3,"My hand needs a break."],
  [3,"Guess I'll hold that thought."],
  [3,"And back to the lecture."],
  [0,"I'll trade the punchline for a better source."],
  [0,"Fine, I'll give the textbook a chance."],
  [0,"Nobody tell my roommate."],
  [0,"My theory lasted almost a minute."],
  [0,"I'm retiring that hypothesis."],
  [0,"I'll add a footnote to my dignity."],
  [0,"I walked right into that one."],
  [0,"Fair enough. You win this round."],
  [0,"I'm putting that on a shirt."],
  [0,"That deserves at least a polite laugh."],
  [0,"I'll let the next person rescue me."],
  [0,"A dramatic exit it is."],
  [0,"I'll spare you the sequel."],
  [0,"Back to the diagram. I promise."],
  [0,"Next slide, before I get ideas."],
  [1,"Oh, that helps. Thank you."],
  [1,"I appreciate you explaining it gently."],
  [1,"I can write that down now."],
  [1,"That's clearer than what I had in mind."],
  [1,"I'm glad I asked after all."],
  [1,"Okay, I can laugh about it now."],
  [1,"I really thought I was the only one."],
  [1,"That makes it a little less awkward."],
  [1,"I think I'm finally breathing again."],
  [1,"I needed that smile."],
  [1,"I'd rather listen for a bit."],
  [1,"I'll pass the question along."],
  [1,"Can I think about it quietly?"],
  [1,"I'll come back to that later."],
  [1,"That's enough attention for me."],
  [2,"That distinction matters."],
  [2,"I'll update my notes."],
  [2,"That clears up the wording."],
  [2,"I'll underline the key point."],
  [2,"Now I see what I was missing."],
  [2,"I suppose that counts as an example."],
  [2,"I'll leave the joke out of my summary."],
  [2,"That's surprisingly memorable."],
  [2,"I'll file that under unofficial terminology."],
  [2,"That might actually help me remember."],
  [2,"I'll check the next section."],
  [2,"I'm curious what the others think."],
  [2,"We can return to it in review."],
  [2,"I'll keep that question open."],
  [2,"I'll wait for the next example."],
  [3,"That sounds like a plan."],
  [3,"Good point. I hadn't thought of that."],
  [3,"I'll try putting it that way."],
  [3,"That's much simpler than my version."],
  [3,"I can work with that."],
  [3,"I knew there was a catch."],
  [3,"Okay, that was better than my line."],
  [3,"Somebody write that one down."],
  [3,"I should have seen that coming."],
  [3,"I guess the joke's on me."],
  [3,"Let's give someone else a turn."],
  [3,"I'm happy to move along."],
  [3,"We can save it for later."],
  [3,"I'll let the room recover."],
  [3,"Right, where were we?"],
  [0,"Which page are we on?"],
  [2,"Thirty-two, left column."],
  [1,"Can I borrow a pen?"],
  [3,"Take the blue one."],
  [2,"Did I miss roll call?"],
  [0,"You were here for it."],
  [3,"Is the projector humming?"],
  [1,"I thought that was you."],
  [0,"Are those notes or a poem?"],
  [2,"A little of both."],
  [1,"What's for lunch?"],
  [3,"Anything but vending machine soup."],
  [2,"Is this seat taken?"],
  [0,"By your bag, mostly."],
  [3,"Did you finish the reading?"],
  [1,"I finished reading the title."],
  [0,"Can you see past me?"],
  [2,"Just tilt your head a little."],
  [1,"What time is the seminar?"],
  [3,"Right after this lecture."],
  [2,"Did you hear the rain?"],
  [0,"I left my umbrella outside."],
  [3,"Is the campus café open?"],
  [1,"Only until four."],
  [0,"Do you have a spare charger?"],
  [2,"My tablet's at two percent too."],
  [1,"Was that the exam date?"],
  [3,"No, that's the review session."],
  [2,"Did you label both diagrams?"],
  [0,"I used different colors."],
  [3,"Whose notebook is this?"],
  [1,"Check the name inside."],
  [0,"Can you share the slides?"],
  [2,"I'll send the link later."],
  [1,"Is your implant recording?"],
  [3,"No, it's in lecture mode."],
  [2,"Did the clock stop?"],
  [0,"It always feels that way."],
  [3,"How do you draw so neatly?"],
  [1,"I use a ruler."],
  [0,"Can we revise together?"],
  [2,"Meet me downstairs at five."],
  [1,"What did that last word mean?"],
  [3,"The definition is underneath."],
  [2,"Was that a trick question?"],
  [0,"Just read it twice."],
  [3,"Is there chalk on my sleeve?"],
  [1,"On the other one too."],
  [0,"I can't find my eraser."],
  [2,"It's behind your water bottle."],
  [1,"Did you save my seat?"],
  [3,"Right by the window."],
  [2,"Another group assignment?"],
  [0,"At least we know each other."],
  [3,"Does this pen still work?"],
  [1,"Try the back of my notes."],
  [0,"Is the train running late?"],
  [2,"The app says six minutes."],
  [1,"Did you get that last bit?"],
  [3,"I'll show you after class."]
 ];
 const seats=[[-2.48,1.62],[.78,1.62],[-.85,-.36],[2.41,-.36]];
 const defaults={min:5,max:20,wait:20,cap:3,ambient:28,peer:.45};
 const ranges=[60,120,160,200,230,270],types=['humor','playful','crush','health','tech','hesitant'];
 const topic=id=>types[ranges.findIndex(end=>id<end)];
 function create(ui,options={},random=Math.random){
  const cfg={...defaults,...options},roll=n=>Math.floor(random()*n),pick=a=>a[roll(a.length)];
  const seats=names.map((name,i)=>({name,i,wait:0,until:0,style:0,mood:'',time:0,question:-1}));
  const used=new Set(),recent=[],queue=[];
  let next=interval(),ambient=cfg.ambient,last=-1,speaker=null,question=-1,menu=false,disposed=false,elapsed=0,medical=0;
  function interval(){return cfg.min+random()*(cfg.max-cfg.min);}
  function choose(ids){
   const fresh=ids.filter(n=>!recent.includes(n));
   const id=pick(fresh.length?fresh:ids);recent.push(id);if(recent.length>25)recent.shift();return id;
  }
  const pool=(start,n)=>Array.from({length:n},(_,i)=>start+i);
  function reaction(i,kind){return choose(pool(370+i*15+kind*5,5));}
  function mood(i,action,sec){const s=seats[i];s.mood=action;s.time=sec;}
  function raise(){
   const waiting=seats.filter(s=>s.wait>0);
   if(waiting.length>=Math.min(3,cfg.cap))return;
   let candidates=seats.filter(s=>!s.wait&&elapsed>=s.until&&s.i!==last&&ui.available(s.i));
   if(!candidates.length)return;
   const pending=seats.map(s=>s.question);
   let bank=pool(0,270).filter(id=>!cfg.exclude?.includes(topic(id))&&!pending.includes(id)&&!used.has(id)&&candidates.some(s=>s.i===lines[id][0]));
   if(!bank.length){
    if(!waiting.length){if(last!==-1)last=-1;else if(!pool(0,270).some(id=>!cfg.exclude?.includes(topic(id))&&ui.available(lines[id][0])&&!used.has(id)))used.clear();}
    return;
   }
   const health=bank.filter(id=>topic(id)==='health');
   if(health.length&&(medical>=3||random()<.17))bank=health;
   const i=pick([...new Set(bank.map(id=>lines[id][0]))]),s=seats[i];
   s.question=choose(bank.filter(id=>lines[id][0]===i));s.wait=cfg.wait*(1+random()*.15);s.style=cfg.gestures?.[i]>=0?cfg.gestures[i]:i===1?2:i===0?1:roll(5);last=i;
   mood(i,'attention',s.wait);
  }
  function start(id){
   const [i,text]=lines[id];
   speaker={id,i,age:0,time:Math.max(1.8,text.length*.055+.65)};
   mood(i,id>=430?'whisper':id>=330&&id<370?'shrug':topic(id)==='hesitant'?'shy':'speak',speaker.time);
   ui.play(id);
  }
  function answer(branch){
   if(!menu||disposed)return;
   menu=false;
   const i=lines[question][0],health=topic(question)==='health';
   if(health&&branch!==0){ui.explain?.(lines[question][2]);speaker={id:-1,i,age:0,time:3.6};}
   if(branch===0&&health)for(const s of seats)if(s.i!==i&&!s.wait&&random()<.6)mood(s.i,'write',3);
   const kind=branch===2?2:branch===1&&question<160?1:0;
   queue.push(reaction(i,kind));
   if(kind===1)for(const s of seats)if(!s.wait&&s.i!==i&&random()<.55)mood(s.i,'laugh',1+random());
   if(branch===0&&health&&question<199&&ui.available(lines[question+1][0])&&!used.has(question+1)&&!seats.some(s=>s.question===question+1)&&random()<.17){
    question++;used.add(question);queue.push(question);
   }else question=-1;
  }
  function call(i){
   const s=seats[i];
   if(disposed||!s?.wait||speaker||menu||queue.length||question!==-1)return false;
   question=s.question;s.until=elapsed+4;s.wait=0;s.question=-1;used.add(question);
   medical=topic(question)==='health'?0:medical+1;
   start(question);
   if(question<60&&random()<cfg.peer&&ui.available(lines[270+question][0]))queue.push(270+question);
   return true;
  }
  function tick(dt){
   if(disposed||menu)return;
   elapsed+=dt;
   for(const s of seats)if((s.time-=dt)<=0)s.mood='';
   if(speaker){
    speaker.age+=dt;
    if(speaker.age<speaker.time||speaker.id>=0&&speaker.age<18&&ui.busy(speaker.id))return;
    const prev=speaker;speaker=null;
    if(prev.id>=0&&prev.id<60&&prev.i===0&&random()<.5)mood(prev.i,'laugh',1.3);
    if(prev.id>=270&&prev.id<330)for(const s of seats)if(!s.wait&&random()<.5)mood(s.i,'laugh',1.5);
   }
   if(queue.length){start(queue.shift());return;}
   if(question!==-1){
    menu=true;
    const [i,text,explain,joke]=lines[question];
    ui.ask(names[i]+' · '+text,[explain,joke,'Let’s move on to the next question.'],answer,question);return;
   }
   for(const s of seats){
    if(s.wait>0){
     s.wait=Math.max(0,s.wait-dt);
     if(!s.wait){
      s.until=elapsed+4;s.question=-1;mood(s.i,random()<.5?'shrug':'away',1.6);
      if(!queue.length&&random()<.32)queue.push(choose(pool(330+s.i*10,10)));
     }
    }else if(!s.mood&&random()<dt*.24)mood(s.i,pick(['write','read','nod','away','lean','fidget','look','think']),1.5+random()*2);
   }
   next-=dt;if(next<=0){raise();next=interval();}
   ambient-=dt;
   if(ambient<=0&&!queue.length&&!seats.some(s=>s.wait)){
    const id=choose(pool(0,30).map(x=>430+2*x));
    if(ui.available(lines[id][0])&&ui.available(lines[id+1][0]))queue.push(id,id+1);
    ambient=cfg.ambient*(.8+random());
   }
  }
  return {seats,used,tick,call,get speaking(){return speaker?.id??-1;},get paused(){return menu||!!speaker||queue.length>0;},
   dispose(){disposed=true;queue.length=0;speaker=null;for(const s of seats){s.wait=0;s.mood='';}ui.stop();}};
 }

 // Seated exports only have the seat, gaze and eyes. Deform in bind space before skinning.
 function rig(k,node,i){
  const B=k.B,mesh=node.getChildMeshes().sort((a,b)=>b.getTotalVertices()-a.getTotalVertices())[0];
  if(!mesh)return ()=>{};
  const p=mesh.getVerticesData('position'),manager=k.own(new B.MorphTargetManager(k.scene));
  const sat=x=>Math.min(1,Math.max(0,x)),smooth=x=>sat(x)**2*(3-2*sat(x));
  const [eyeX,eyeY,eyeZ]=[[0,1.132,.158],[0,1.128,.123],[-.02,1.185,.237],[-.01,1.121,.169]][i];
  const [elbow,level]=[[.146,.774],[.159,.763],[.23,.816],[.159,.76]][i];
  function target(name,fn){
   const data=new Float32Array(p);
   for(let j=0;j<p.length;j+=3)fn(data,j,p[j],p[j+1],p[j+2]);
   const m=new B.MorphTarget(name,0,k.scene);m.setPositions(data);manager.addTarget(m);return m;
  }
  manager.areUpdatesFrozen=true;
  target('jawOpen',(d,j,x,y,z)=>{
   const w=Math.exp(-(((x-eyeX)/.033)**2+((y-eyeY+.075)/.022)**2))*smooth((z-eyeZ+.027)/.025);
   d[j+1]-=.012*w;d[j+2]+=.002*w;
  });
  const hands=[.52,1.04,1.56].map(angle=>target('classRaise'+angle,(d,j,x,y,z)=>{
   if(y<.63||y>1.05||x>0)return;
   const wrist=smooth((z-elbow+.025)/.108)*smooth(-x/.009)*smooth((.97-y)/.09);
   const arm=smooth((-x-.09)/.064)*smooth((z+.034)/.135)*smooth((1.018-y)/.21)*smooth((y-.63)/.084);
   const weight=Math.max(wrist,arm)*smooth((y-.63)/.065);
   if(!weight)return;
   const t=angle/1.56,a=angle*wrist,dy=y-level,dz=z-elbow;
   d[j]-=weight*t*(.09+.095*smooth(dz/.26));
   d[j+1]+=weight*(t*(.155+.18*t)+Math.sin(a)*dz+(Math.cos(a)-1)*dy);
   d[j+2]+=weight*(.057*t+(Math.cos(a)-1)*dz-Math.sin(a)*dy);
  }));
  const motion=target('classNotes',(d,j,x,y,z)=>{
   const w=smooth((z-.18)/.17)*smooth((y-.65)/.09)*smooth((.92-y)/.1)*smooth(x/.075);
   d[j]+=.017*w;d[j+1]+=.014*w;d[j+2]+=.009*w;
  });
  const lean=target('classLean',(d,j,x,y,z)=>{
   const w=smooth((y-.73)/.34);
   d[j+2]+=.046*w;d[j+1]-=.016*w;
  });
  manager.areUpdatesFrozen=false;mesh.morphTargetManager=manager;
  root.VoidLipSync?.bind(node,'classroom-'+i);
  let lift=0,clock=i,pose=0;
  return (s,dt)=>{
   clock+=dt;
   const waving=s.style===4||s.style===1,up=s.wait>0;
   const goal=up?(s.style===2?.97:1)-(waving?.055*(1+Math.sin(clock*10)):0):s.mood==='think'?.43:s.mood==='shy'?.52:s.mood==='shrug'?.19:0;
   lift+=Math.sign(goal-lift)*Math.min(Math.abs(goal-lift),dt*(up?[1.4,2.1,.86,.67,1.6][s.style]:1.85));
   const h=3*smooth(lift);
   for(let j=0;j<3;j++)hands[j].influence=Math.max(0,1-Math.abs(h-j-1));
   const move=s.mood,looking=['read','write','shy','think'].includes(move);
   motion.influence+=((move==='write'||move==='fidget'?.5+.5*Math.sin(clock*9):0)-motion.influence)*Math.min(1,dt*8);
   lean.influence+=((looking||move==='lean'||move==='whisper'?1:move==='laugh'?.45+.3*Math.sin(18*clock):0)-lean.influence)*Math.min(1,dt*5);
   pose+=((looking?.24:move==='nod'?.13*Math.sin(clock*9):move==='laugh'?.085*Math.sin(clock*13):0)-pose)*Math.min(1,dt*9);
   s.offset={pitch:pose,yaw:move==='whisper'||move==='away'?(i%2?-.6:.6):move==='look'?.44*Math.sin(clock*2):0,roll:move==='shrug'?.18:move==='think'?-.09:0};
  };
 }

 function spots(spot){
  return seats.map(([x,z],i)=>({...spot('call-'+i,'CALL ON '+names[i].toUpperCase(),x,z-.53,9),classSeat:i,hidden:true}));
 }
 function mount(k,students,show,ask){
  const rp=root.VoidRemotePlayers;
  const ready=i=>!!students[i]?.node;
  const draw=students.map((s,i)=>s&&rig(k,s.node,i));
  let active=false,owns=false,shared,wasHost=true,old='',lastTime=0;
  const voice=i=>'classroom-'+i;
  root.VoidVoiceClips?.registerClassroom(lines);
  function speak(id){
   const [i,text]=lines[id],node=students[i]?.node;
   show(names[i],text);
   if(node&&root.VoidVoiceClips?.has(voice(i),text)){
    owns=true;root.VoidAudio?.speakNearby(voice(i),text,node);
   }
  }
  function send(id=-1){
   if(!shared||!wasHost)return;
   rp.lesson({mask:lesson.seats.reduce((n,s)=>n|(s.wait?1<<s.i:0),0),line:id,busy:lesson.paused});
  }
  const ui={available:ready,play(id){speak(id);send(id);},
   busy(id){const a=root.VoidAudio?.voiceStatus;return a?.active&&a.id===voice(lines[id][0]);},
   ask:(prompt,options,answer,id)=>ask(prompt,options,answer,()=>speak(id)),explain:text=>show('Sensei',text),
   stop(){if(owns&&root.VoidAudio?.voiceStatus?.id?.startsWith('classroom-'))root.VoidAudio.cancel();owns=false;}
  };
  let options={};
  try{const saved=JSON.parse(localStorage.getItem('vr-lecture-settings'));if(saved&&Object.keys(defaults).every(k=>Number.isFinite(saved[k])))options=saved;}catch{}
  let lesson=create(ui,options);
  function receive({detail:m}){
   if(!active||m.room!==rp?.vrSession?.id)return;
   if(wasHost){if(Number.isInteger(m.pick)&&mode==='walking')lesson.call(m.pick);return;}
   if(m.line>=0){speak(m.line);const s=lesson.seats[lines[m.line][0]];s.mood=m.line>=430?'whisper':'speak';}
   old=m;
  }
  root.addEventListener('vr-lesson',receive);
  const items=()=>walkingLocation?.interactions?.filter(it=>it.classSeat!=null)||[];
  k.every(dt=>{
   if(!active||!walker||walkingLocation?.id!=='vr-suite')return;
   shared=rp?.vrSession?.teacher;
   const host=!shared||shared===rp.me;
   if(host!==wasHost){lesson.dispose();lesson=create(ui,options);old='';wasHost=host;}
   if(host){
    if(mode==='walking')lesson.tick(dt);
    if(shared&&(lastTime-=dt)<=0){lastTime=.45;send();}
   }else for(const s of lesson.seats){s.wait=old?.mask&(1<<s.i)?1:0;if(!old?.busy)s.mood='';}
   let nearest=null,best=.975;
   for(const item of items()){
    item.hidden=true;
    const i=item.classSeat,s=lesson.seats[i];
    if(!s.wait||(host?lesson.paused:old?.busy))continue;
    const dx=item.position[0]-walker.x,dz=item.position[2]-walker.z,dy=1.19-walker.y;
    const cos=((dx*Math.sin(walker.yaw)+dz*Math.cos(walker.yaw))*Math.cos(walker.pitch)-dy*Math.sin(walker.pitch))/Math.hypot(dx,dy,dz);
    if(cos>best){nearest=item;best=cos;}
   }
   if(nearest)nearest.hidden=false;
   draw.forEach((f,i)=>{if(f){const s=lesson.seats[i];f(s,dt);students[i].offset=s.offset;}});
  });
  return {get state(){return lesson;},enter(){active=true;},call(i){
   if(!wasHost){rp.lesson({pick:i});return;}
   lesson.call(i);
  },dispose(){active=false;root.removeEventListener('vr-lesson',receive);lesson.dispose();}};
 }
 function editor(panel){
  const box=document.createElement('details'),title=document.createElement('summary');
  title.textContent='Japanese university · classroom director';box.append(title);
  const form=document.createElement('form'),inputs={};
  const limits={min:['Shortest gap (seconds)',1,120],max:['Longest gap (seconds)',1,180],cap:['Raised hands',1,3],wait:['Patience (seconds)',3,60],ambient:['Whisper interval (seconds)',5,300],peer:['Peer reply probability',0,1]};
  let saved={};
  try{saved=JSON.parse(localStorage.getItem('vr-lecture-settings'))||{};}catch{}
  function field(name,input){
   const label=document.createElement('label');label.append(name+' ',input);form.append(label,document.createElement('br'));return input;
  }
  for(const [id,[label,min,max]] of Object.entries(limits)){
   const input=inputs[id]=field(label,document.createElement('input'));
   Object.assign(input,{type:'number',min,max,step:id==='peer'?.05:1,value:saved[id]??defaults[id],required:true});
  }
  const gestures=names.map((name,i)=>{
   const select=field(name+' · '+personalities[i],document.createElement('select'));
   ['Personality','Regular','Eager','Hesitant','Slow','Wave'].forEach((label,n)=>select.add(new Option(label,String(n-1))));
   select.value=String(saved.gestures?.[i]??-1);return select;
  });
  const enabled=types.map(t=>{
   const input=field('Include '+t,document.createElement('input'));input.type='checkbox';input.checked=!saved.exclude?.includes(t);return input;
  });
  const preview=field('Voice audition',document.createElement('select'));
  lines.forEach(([i,text],id)=>preview.add(new Option(names[i]+' · '+text,id)));
  const play=document.createElement('button'),save=document.createElement('button'),status=document.createElement('output');
  play.type='button';play.textContent='Play recording';save.textContent='Save for next visit';
  play.onclick=()=>{const [i,text]=lines[+preview.value];root.VoidVoiceClips?.registerClassroom(lines);root.VoidAudio?.speak('classroom-'+i,text);};
  form.onsubmit=e=>{
   e.preventDefault();
   const values=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,+v.value]));
   values.gestures=gestures.map(s=>+s.value);values.exclude=types.filter((t,i)=>!enabled[i].checked);
   if(values.min>values.max||values.exclude.length===types.length){status.textContent='Check interval and select at least one topic.';return;}
   localStorage.setItem('vr-lecture-settings',JSON.stringify(values));status.textContent='Saved locally.';
  };
  form.append(play,save,status);box.append(form);panel.prepend(box);
 }
 const api={editor,create,lines,names,personalities,seats,spots,mount,defaults,topic};
 if(typeof module!=='undefined')module.exports=api;else root.VoidClassroom=api;
})(globalThis);
