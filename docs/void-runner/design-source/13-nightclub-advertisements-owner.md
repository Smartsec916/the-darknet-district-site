# The nightclub advertisements: Hardwired and Plug & Play (the owner, 7 Dec 2026)

The owner's own briefs, copied word for word. **APPROVED**: his scripts and his venue identities.

**Permanent venue identities. Do not reverse them:**

- **Hardwired** is the **male** dancer nightclub (west side of Low Quay's main walk).
- **Plug & Play** is the **female** dancer nightclub (east side).

The implementation is described in `docs/development/AD_SCREENS.md` ("The nightclub campaigns"). `tests/quay-club-ads.test.cjs` checks that every script below is the one the game uses.

## Brief 1: the campaign

Void Runner — Hardwired & Plug & Play Advertising Campaign
Create and implement two new adult nightclub advertising campaigns within Void Runner.
1. Venue identities
Hardwired

* Male dancer nightclub.
* Masculine, industrial, provocative and cocky.
* Dark metallic surfaces, amber and red lighting, industrial cyberpunk typography.
* Humor focused on male hardware, muscles, machinery and suggestive double meanings.

Plug & Play

* Female dancer nightclub.
* Playful, seductive, mischievous and provocative.
* Pink, purple and electric blue lighting with stylish cyberpunk typography.
* Humor focused on connectivity, curves, technology and suggestive double meanings.

Do not reverse the identities of these establishments.
2. Advertisement production
Review the existing advertisement system before making changes. Reuse existing advertisement playback infrastructure, asset storage, audio systems and development tools wherever possible.
Create individual advertisements for every line provided below.
Each advertisement should include:

* Professionally designed animated visuals.
* ElevenLabs-generated voiceovers.
* Venue branding and logos.
* Subtle background electronic music or sound effects where appropriate.
* Animated typography synchronized with the voiceover.
* High-quality cyberpunk presentation.
* Different visual compositions so advertisements do not all look identical.

Use existing venue assets and dancer models where appropriate. Do not unnecessarily generate duplicate assets.
These should feel like actual advertisements produced by businesses operating within the Void Runner universe, not advertisements for the game itself.
3. ElevenLabs voice descriptions
Use ElevenLabs exclusively for newly generated advertisement voices. Prefer Eleven v3 or the best available model supporting expressive audio tags.
Create or select reusable voices matching these descriptions.
HW-M1 — Masculine announcer
Deep, confident adult male voice with a slightly gravelly texture. Charismatic, cocky, commanding and effortlessly amused. Sounds like an expensive nightclub commercial mixed with an industrial machinery advertisement.
Suggested tags:
`[confident] [playfully] [sarcastic] [chuckles] [dramatically]`
HW-F1 — Mischievous female announcer
Adult female voice with a slightly husky tone. Confident, cheeky, flirtatious and sarcastic. Sounds like she knows exactly how ridiculous the advertisement is and enjoys delivering it.
Suggested tags:
`[teasing] [playfully] [laughs] [sarcastic] [whispers]`
HW-M2 — Corporate parody announcer
Polished adult male commercial announcer. Enthusiastic, articulate and excessively professional, even when reading ridiculous or inappropriate marketing copy.
Suggested tags:
`[excited] [enthusiastic] [deadpan] [dramatically]`
PP-F1 — Seductive female announcer
Adult female voice with a warm, slightly breathy texture. Playful, confident and mischievous. Natural delivery with occasional amused laughter. Avoid exaggerated or unnatural vocal performances.
Suggested tags:
`[teasing] [playfully] [whispers] [chuckles] [softly]`
PP-F2 — Energetic female announcer
Energetic adult female voice with a youthful nightclub-radio personality. Bright, witty, rebellious and shamelessly enthusiastic.
Suggested tags:
`[excited] [playfully] [laughs] [enthusiastic]`
PP-M1 — Corporate parody announcer
Professional adult male voice with exaggerated corporate enthusiasm. Deliver ridiculous statements with complete sincerity, occasionally using dry comedic timing.
Suggested tags:
`[enthusiastic] [deadpan] [sarcastic] [dramatically]`
Verify which audio tags are supported by the selected ElevenLabs model. Treat these tags as performance directions and ensure they are not spoken aloud.
4. Hardwired short advertisements
Generate each as a separate advertisement.

1. HW-M1: [confident] Hardwired. [short pause] Big hardware. Small uniforms.
2. HW-F1: [teasing] Come for the drinks. Stay for the bulging specifications.
3. HW-M1: [playfully] Our boys put the hard in Hardwired.
4. HW-M2: [enthusiastic] Premium male hardware. Factory-installed and fully operational.
5. HW-F1: [sarcastic] Your boyfriend has some serious competition.
6. HW-M1: [dramatically] Heavy machinery. Light clothing.
7. HW-F1: [teasing] Come compare our equipment. We encourage thorough inspections.
8. HW-F1: [playfully] Who needs a man with money when you can throw money at a man? [laughs]
9. HW-M2: [confident] Built for performance. Dressed for absolutely nothing productive.
10. HW-F1: [playfully] Rock-hard abs. Financially irresponsible evenings.
11. HW-M2: [deadpan] Our poles undergo rigorous stress testing.
12. HW-M1: [confident] More muscles than morals.
13. HW-F1: [excited] Bring your friends. Leave your standards at the door.
14. HW-M1: [playfully] Hardwired. Making husbands nervous since opening night.
15. HW-M2: [dramatically] Warning! Our equipment may exceed your recommended specifications.

5. Plug & Play short advertisements
Generate each as a separate advertisement.

1. PP-F1: [teasing] Plug and Play. Come get your circuits crossed.
2. PP-M1: [deadpan] Beautiful interfaces. Terrible financial decisions.
3. PP-F1: [playfully] Our girls are compatible with all kinds of bad intentions.
4. PP-F2: [excited] Less clothing. More connectivity.
5. PP-F1: [softly] Come for the curves. Stay for the connection.
6. PP-F1: [whispers] Your girlfriend doesn't need to know. [playfully] Unless she's coming too.
7. PP-M1: [enthusiastic] Premium curves. Minimal protective casing.
8. PP-F1: [teasing] Our girls know exactly which buttons to push.
9. PP-F2: [playfully] Come recharge somewhere your wife wouldn't approve of.
10. PP-F2: [excited] Forget virtual reality. We've got much better graphics.
11. PP-F1: [playfully] Good girls follow the rules. Our girls charge admission.
12. PP-M1: [enthusiastic] The only place where losing your credits feels like winning.
13. PP-F2: [excited] Our girls are hot enough to void your cooling system's warranty.
14. PP-F1: [chuckles] Come for a drink. Leave with an empty wallet and a stupid grin.
15. PP-F2: [enthusiastic] Plug and Play. No tutorials. No boring introductions. Just a damn good time.

6. Longer Hardwired commercials
HW-L01 — Industrial attraction
Voice: HW-M1
[confident] Big muscles. Tight pants. Loose morals. Come to Hardwired, where the drinks are cold, the boys are hot, and the dress code is more of a suggestion.
HW-L02 — Hardware upgrade
Voice: HW-F1
[playfully] Ladies, tired of disappointing hardware at home? Come inspect our premium male models at Hardwired. Bring your friends, bring your credits, and for God's sake, leave your husband at home. [laughs]
HW-L03 — Corporate disclaimer
Voice: HW-M2
[deadpan] Hardwired is not responsible for relationship problems, unrealistic expectations, sudden changes in personal preferences, or spontaneous hardware comparisons. [enthusiastic] Enjoy the show!
7. Longer Plug & Play commercials
PP-L01 — Better graphics
Voice: PP-F1
[teasing] Hey, handsome. Still spending your nights staring at a screen? Come to Plug and Play. We've got better curves, fewer pixels, and plenty of reasons to stay past your bedtime.
PP-L02 — Customer satisfaction
Voice: PP-M1
[enthusiastic] Plug and Play proudly offers beautiful women, overpriced drinks, and absolutely no refunds for falling in love with the entertainment. [excited] Please spend irresponsibly!
PP-L03 — Spend your credits
Voice: PP-F1
[softly] Come on, sweetheart. You've been working hard all day for those credits. Wouldn't you rather spend them on something pretty? [teasing] Plug and Play. We'll make your bad decisions feel good.
8. Advertisement screen placement
Add new advertisement screens exclusively within:

* Low Quay
* High Quay

Do not add these campaigns to other cities, stations or systems.
Review both cities before selecting screen locations.
Suitable locations include:

* Building exteriors.
* Existing commercial areas.
* Food courts.
* Transportation terminals.
* Public gathering areas.
* Main streets.
* Building alcoves.
* Suitable walls overlooking pedestrian traffic.

Do not place any advertisement screens on the walkways where the dancers are located. Keep these walkways visually clean and unobstructed. Do not mount screens behind, beside or directly above dancers within those walkways.
Do not obstruct doors, NPC navigation, pedestrian paths, transportation routes or existing interactive objects.
Match screen construction, lighting, materials and weathering to the surrounding environment. Screens should look naturally installed rather than randomly attached to buildings.
9. Advertisement playback priority
Hardwired and Plug & Play should advertise more aggressively than other businesses in Low Quay and High Quay.
Use the following initial weighted playback distribution:

* Hardwired: 32.5%
* Plug & Play: 32.5%
* All other eligible existing advertisements combined: 35%

Make these weights configurable through the existing advertisement system or appropriate developer tools.
Additional requirements:

* Include all 36 new advertisements in both cities' eligible advertisement pools.
* Randomize playback using weighted selection.
* Avoid immediately repeating the same advertisement.
* Avoid repeatedly playing advertisements from the same venue where possible.
* Prevent nearby screens from simultaneously playing competing voiceovers.
* Stagger playback across different screens.
* Preserve existing advertisements and their assets.
* Do not change advertisement weighting outside Low Quay and High Quay.

10. Audio and performance
Use existing spatial audio infrastructure.

* Advertisements should become audible as players approach screens.
* Audio should fade naturally with distance.
* Prevent multiple nearby advertisements from creating excessive noise.
* Advertisements should not overpower NPC conversations, mission dialogue, VOIP or important environmental audio.
* Use existing audio ducking systems where available.
* Normalize advertisement volume consistently.
* Reuse shared textures, materials, voices and animations.
* Avoid loading every advertisement into memory simultaneously.
* Suspend unnecessary screen rendering and audio playback when outside relevant visibility and hearing ranges.
* Consider performance on the ROG Ally and lower-spec PCs.

Use lightweight animated screen compositions instead of generating expensive individual video files unless the existing advertisement architecture makes video more efficient.
11. Developer tools and documentation
Register every new advertisement within the existing advertisement management system.
Where supported, allow individual editing of:

* Advertisement name.
* Venue.
* Voice.
* Script.
* Audio file.
* Visual composition.
* Playback duration.
* Playback weight.
* Eligible locations.
* Volume.
* Enabled or disabled status.

Store the correct venue identities permanently in the project lore and development documentation:

* Hardwired = male dancer nightclub.
* Plug & Play = female dancer nightclub.

Document all generated ElevenLabs voice IDs and advertisement assets so they can be reused later without additional generation costs.
12. Testing and deployment
Complete the implementation rather than only providing a plan.
Verify:

* All 36 advertisements are registered and playable.
* Both cities receive both campaigns.
* Venue identities are correct.
* ElevenLabs voices pronounce the venue names naturally.
* Audio tags are not spoken aloud.
* Playback weighting works correctly.
* No new screens are placed on dancer walkways.
* Screens do not interfere with NPC navigation.
* Advertisements do not interrupt missions or conversations.
* No significant performance regression occurs.
* Existing advertisements continue functioning.
* No unrelated game areas are modified.

Run the appropriate automated tests and visually inspect the new screen placements in both cities.
Commit and deploy the completed implementation using the established project workflow.
Provide a final report containing screen locations, advertisement counts, voice IDs, asset storage locations, ElevenLabs credit usage, performance considerations, test results and deployment status.
Minimize unnecessary AI generation costs while maintaining high visual and audio quality.

## Brief 2: the 2D advertisement graphics

Create unique, professionally designed 2D advertisement graphics for all 36 previously requested Hardwired and Plug & Play advertisements.
1. Use existing dancer assets
Review the existing nightclub environments, dancer models, clothing, textures, materials and animations.
Hardwired

* Exclusively use existing male dancer assets from Hardwired.
* Feature different dancers throughout the advertising campaign.
* Preserve their recognizable faces, hairstyles, clothing, cybernetic enhancements and physical appearances.

Plug & Play

* Exclusively use existing female dancer assets from Plug & Play.
* Feature different dancers throughout the advertising campaign.
* Preserve their recognizable faces, hairstyles, clothing, cybernetic enhancements and physical appearances.

Do not mix dancers between establishments. Players should recognize the dancers featured in advertisements when visiting the actual venues.
Do not generate replacement character models or use Meshy to create new dancers.
2. Convert existing assets into 2D graphics
Use the existing 3D dancer models as source material for producing flat 2D promotional artwork.
Use Blender, the existing game rendering engine, or another available rendering tool to capture high-quality images of the dancers.

* Render dancers in different poses using their existing animations.
* Use attractive camera angles and cinematic lighting.
* Capture individual dancers and group compositions.
* Render transparent backgrounds where useful for graphic composition.
* Preserve original character textures and visual quality.
* Use higher-quality offline rendering settings where practical.

The final advertisements must be flat 2D image assets, not interactive 3D scenes.
Do not load or render dancer meshes, skeletons, animations or additional 3D characters on advertisement screens during gameplay.
3. Hardwired visual identity
Create a distinctive masculine, industrial cyberpunk advertising campaign.
Visual direction:

* Blackened steel and brushed chrome.
* Deep red, amber and warm white lighting.
* Industrial machinery-inspired graphic elements.
* Bold, heavy typography.
* Dramatic shadows and rim lighting.
* Confident male dancers.
* Industrial warning labels and fictional hardware specifications.
* Occasional humorous corporate disclaimers.
* Suggestive poses consistent with the venue.

Make Hardwired advertisements feel like a combination of an underground nightclub, luxury male fashion campaign and inappropriate industrial equipment commercial.
For example:
"Big hardware. Small uniforms."
Feature a confident Hardwired dancer against a dark industrial background with oversized typography.
"Heavy machinery. Light clothing."
Use industrial warning stripes, metallic textures and a dramatically lit dancer.
"Our poles undergo rigorous stress testing."
Feature an existing Hardwired dancer performing a pole routine, with humorous engineering graphics and fictional inspection labels.
"Your boyfriend has some serious competition."
Feature several recognizable Hardwired dancers in a confident group composition.
4. Plug & Play visual identity
Create a distinctive feminine, playful and seductive cyberpunk advertising campaign.
Visual direction:

* Electric pink, purple and blue accents.
* Glossy black surfaces.
* Iridescent graphic elements.
* Stylish futuristic typography.
* Digital interface-inspired decorations.
* Playful expressions and confident poses.
* Holographic-style graphics.
* Fictional connectivity indicators and technical specifications.
* Suggestive visual humor consistent with each advertisement.

Make Plug & Play advertisements feel like a combination of a luxury nightclub campaign, futuristic fashion advertisement and mischievous consumer electronics commercial.
For example:
"Beautiful interfaces. Terrible financial decisions."
Feature an existing Plug & Play dancer with fictional transaction graphics and a declining credit balance.
"Forget virtual reality. We've got much better graphics."
Feature a high-quality render of an existing dancer alongside a humorous pixelated comparison graphic.
"Our girls know exactly which buttons to push."
Use futuristic interface graphics and a playful dancer pose.
"Premium curves. Minimal protective casing."
Use a luxury consumer electronics advertisement layout featuring an existing Plug & Play dancer.
5. Individual advertisement designs
Create a unique graphic composition for every previously supplied advertisement:

* 15 Hardwired short advertisements.
* 3 Hardwired longer commercials.
* 15 Plug & Play short advertisements.
* 3 Plug & Play longer commercials.

Total: 36 unique advertisement designs.
Do not simply reuse the same background and dancer image while changing the text.
Vary:

* Featured dancers.
* Poses.
* Camera angles.
* Facial expressions where supported.
* Lighting.
* Backgrounds.
* Typography.
* Graphic composition.
* Color combinations within each venue's branding.
* Individual versus group appearances.

Match the visual humor to the actual advertisement dialogue.
For longer commercials, create multiple 2D compositions where appropriate so the visuals can transition in synchronization with the existing ElevenLabs voiceovers.
6. Graphic quality
Aim for AAA-quality cyberpunk commercial artwork.
The advertisements should look like professionally produced marketing campaigns that exist within the Void Runner universe.
Avoid:

* Generic AI-generated cyberpunk women or men.
* Excessive neon clutter.
* Unreadable typography.
* Distorted character anatomy.
* Artificial-looking poses.
* Repetitive compositions.
* Cheap-looking gradients.
* Generic stock photography aesthetics.
* Changes to existing dancer models.
* Unnecessary new 3D assets.

All featured dancers must be recognizable as their actual in-game counterparts.
Keep the advertisements provocative, funny, edgy and suggestive while maintaining professional graphic design quality.
7. Image formats and optimization
Inspect the existing advertisement screen dimensions and aspect ratios before producing final graphics.

* Create master artwork at approximately 2048 pixels along the longest edge, or higher if justified.
* Produce optimized runtime versions appropriate for the actual screen sizes.
* Use WebP or the most efficient image format supported by the existing advertisement system.
* Preserve readable text and recognizable character details.
* Avoid unnecessarily large textures.
* Use mipmaps and appropriate texture filtering where supported.
* Reuse existing source assets and cached renders when practical.
* Store final graphics using the established Cloudflare asset infrastructure.

Any animation should be lightweight 2D animation, such as:

* Text transitions.
* Image crossfades.
* Subtle image movement.
* Glitch effects.
* Animated graphic overlays.
* Simulated holographic effects.
* Logo animations.

Do not introduce real-time 3D character rendering for advertisements.
8. Integration
Connect every finished graphic to its corresponding advertisement and ElevenLabs voiceover from the previous advertising campaign implementation.
Maintain all previously requested restrictions:

* Advertisements appear exclusively in Low Quay and High Quay.
* Hardwired and Plug & Play advertisements receive higher playback priority than other advertisements in those cities.
* No advertisement screens are placed on the walkways occupied by dancers.
* Existing advertisements remain functional.
* Do not modify unrelated locations.

Ensure the correct graphic always accompanies the correct voiceover.
9. Performance
These advertisements must have minimal impact on gameplay performance, especially on the ROG Ally and lower-spec computers.
The existing dancer models should only be used during offline advertisement artwork production.
During gameplay, advertisement screens should display optimized 2D images and lightweight visual effects.
Avoid:

* Additional skeletal animation.
* Additional character rendering.
* Real-time rendering cameras for advertisements.
* Unnecessary video decoding.
* Excessive texture memory consumption.
* Loading the entire advertisement library simultaneously.

10. Review and deployment
Create a contact sheet containing thumbnails of all 36 advertisement designs for easy visual review.
Verify:

* All 36 advertisements have unique graphics.
* Every featured dancer belongs to the correct establishment.
* All graphics are paired with the correct dialogue and voiceover.
* Graphics are readable at their intended viewing distances.
* Dancers retain their recognizable in-game appearances.
* All final advertisement graphics are 2D assets.
* No advertisement screens are placed on dancer walkways.
* No significant gameplay performance regression occurs.

Complete the implementation, run the appropriate tests, commit and deploy using the established project workflow.
Provide a final report containing the advertisement contact sheet, asset locations, file sizes, implementation details, test results and deployment status.
Minimize AI generation costs by using existing dancer assets, offline rendering and conventional graphic design techniques wherever possible.
