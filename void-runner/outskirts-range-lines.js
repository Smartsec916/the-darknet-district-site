/* Performance cues stay with the script for voice production. Subtitles use the spoken text. */
(function(root){
 const lines={
 city:[
 "[casually] Hey, you any good with a gun? There's a shooting range out past the South Gate. Wanna come?",
 "[friendly] I'm heading out past the South Gate to put some holes in scrap metal. Care to join me?",
 "[confidently] There's a little shooting range out past the South Gate. Fancy some target practice?",
 "[cheerfully] I've got some spare ammo and nothing better to do. Wanna go shooting out past the South Gate?",
 "[chuckles] Out past the South Gate, we've got guns, scrap metal, and absolutely fuck-all else to do. Wanna go shooting?",
 "[sarcastically] There's a shooting range out past the South Gate. Cheaper than therapy and more entertaining than corporate news.",
 "[playfully] Wanna shoot some shit? There's a spot out past the South Gate. Relax, I'm talking about targets.",
 "[laughs] We've got a shooting range out past the South Gate. Well, calling it a range is being pretty fucking generous.",
 "[mischievously] Ever wanted to shoot a corporate advertisement without getting arrested? We've got a few set up as targets out past the South Gate.",
 "[amused] There's a shooting range out past the South Gate. No fancy equipment, no corporate bullshit. Just guns and rusty targets.",
 "[chuckles] I'm heading out past the South Gate to practice my anger management. With a gun. Wanna join?",
 "[confidently] There's a shooting range out past the South Gate. Come challenge me. Loser buys the drinks.",
 "[teasing] Let's head out past the South Gate and see if you're as good with a gun as you think you are.",
 "[chuckles] Everybody in NeoChinatown thinks they're a badass. There's a range out past the South Gate where you can prove it.",
 "[playfully] Fancy a little shooting competition? There's a place out past the South Gate. Nothing serious, just your pride on the line.",
 "[confidently] I'm heading to the range out past the South Gate. Come along if you're not afraid of getting embarrassed.",
 "[laughs] There's a shooting range out past the South Gate. I'll even pretend to be impressed if you hit something."],
 outskirts:[
 "[cheerfully] Hey! You actually made it out here. Wanna head downstairs and do some shooting?",
 "[friendly] Well, look who showed up! Remember that shooting range I mentioned? It's just downstairs.",
 "[chuckles] I was wondering if you'd ever make it out here. Ready to put some holes in scrap metal?",
 "[playfully] Welcome to the glamorous fucking Outskirts. Wanna head downstairs and have some fun?",
 "[confidently] Perfect timing. I was about to head downstairs to the range. Wanna join me?",
 "[teasing] So, you finally decided to see if I was full of shit? Come downstairs and I'll show you the range.",
 "[amused] Hey, stranger! Ready for some cheap therapy? The shooting range is downstairs.",
 "[laughs] You made it! Not much to look at up here, but downstairs is where the fun happens. Interested?",
 "[friendly] Good to see you again. Got some time for target practice? I'll show you the way downstairs.",
 "[mischievously] Fancy making some noise? The range is downstairs, away from everyone complaining about it."],
 accept:["[cheerfully] Hell yeah! Follow me.","[confidently] Alright, let's see what you've got.","[chuckles] Excellent. Try not to embarrass yourself.","[friendly] Come on. I'll show you the way.","[playfully] Hope you brought your aim with you.","[laughs] Finally, something entertaining to do around here."],
 leading:["[casually] It's nothing fancy, but it gets the job done.","[chuckles] Most of the stuff down here was built from whatever people could salvage.","[sarcastically] Don't expect corporate-grade facilities. We can barely afford working lights.","[proudly] We built this place ourselves. Didn't need some corpo asshole telling us how.","[amused] The targets aren't pretty, but neither are most of the people who shoot at them.","[laughs] If you're expecting luxury, you took a seriously wrong turn at the South Gate.","[casually] Some people come down here to practice. Others just need to blow off some steam.","[teasing] Let's hope your shooting is better than your sense of direction."],
 behind:["[calling out] Hey! Down here!","[playfully impatient] Come on, the targets aren't going to shoot themselves.","[chuckles] You getting lost already?","[friendly] I'll wait for you.","[sarcastically] Should I install a fucking navigation beacon?"],
 arrival:["[proudly] And here we are. The finest shooting range the Outskirts can afford.","[laughs] Welcome to our little anger management facility.","[confidently] Alright, enough talking. Let's see what you can do.","[playfully] No fancy holographic targets here. Just good old-fashioned scrap.","[amused] Not bad for a bunch of people the corporations forgot about, huh?","[cheerfully] Make yourself at home. Let's have some fun."],
 decline:["[casually] No worries. Maybe another time.","[friendly] Alright. You know where to find me.","[teasing] Scared I'll make you look bad? Fair enough.","[chuckles] Suit yourself. More ammo for me.","[playfully] Fine. I'll go entertain myself."]
 };
 if(typeof module!=='undefined'&&module.exports)module.exports=lines;else root.VoidRangeLines=lines;
})(globalThis);
