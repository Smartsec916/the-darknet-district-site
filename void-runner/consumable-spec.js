/* Consumables Studio: the one schema the browser and the server (void_runner_items.py parses this file) both read. Edit numbers HERE and nowhere else.
   Item definitions, effect definitions, gameplay modifiers and vendor entries are validated against it. `supported:false` modifiers are listed so the editor can say why
   they are off: the game has no such mechanic yet (for example melee and night vision), and this feature does not invent one. */
globalThis.VoidConsumableSpec = {
 "format": "vr-items",
 "reactions": ["","energy","endurance","focus","relaxed","sensory","premium","unusual"],
 "gradeNames": {"common":"I · Street Grade","uncommon":"II · Enhanced","rare":"III · Black Label","epic":"IV · Restricted","legendary":"V · Ghost Grade"},
 "version": 1,
 "intensityLimits": {"visual": 3, "camera": 3, "audio": 1},
 "limits": {"items": 300, "vendors": 60, "entries": 80, "effects": 8, "modifiers": 6, "categories": 24, "presets": 40, "name": 60, "description": 400, "bytes": 600000, "delay": 600, "duration": 900, "fadeIn": 60, "fadeOut": 120, "price": 1000000, "stock": 9999, "stack": 99, "weight": 500, "cooldown": 3600, "restockEvery": 604800},
 "categories": [{"id":"keycards","name":"Keycards"},
  {"id": "food", "name": "Food"}, {"id": "beverages", "name": "Beverages"}, {"id": "medical", "name": "Medical supplies"}, {"id": "stimulants", "name": "Stimulants"},
  {"id": "substances", "name": "Fictional cyberpunk substances"}, {"id": "other", "name": "Other"}],
 "kinds": ["keycard", "consumable", "food", "beverage", "weapon", "ammunition", "missile", "equipment", "medical", "misc", "service"],
 "rarities": ["common", "uncommon", "rare", "epic", "legendary"],
 "stacking": ["max", "additive", "replace", "independent"],
 "animations": ["none", "drink", "eat", "inject", "inhale", "swallow", "apply"],
 "vendorKinds": ["npc", "counter", "kiosk", "vending", "other"],
 "restock": ["none", "interval"],
 "statuses": ["draft", "published", "retired"],
 "registryItems": {"ward-kit": "Ward kit"},
 "effects": {
  "peripheralFigures": {"group":"visual","label":"Peripheral silhouettes","help":"Faint humanoid shapes drift through peripheral vision.","params":{
   "opacity":{"label":"Silhouette opacity","min":0,"max":1,"def":0.5,"step":0.01},
   "pace":{"label":"Drift speed","min":0,"max":2,"def":0.4,"step":0.01}}},
  "timePerception": {"group":"visual","label":"Time perception","help":"Hold successive afterimages to give movement a delayed, dreamlike quality.","params":{
   "interval":{"label":"Time between impressions (s)","min":0.04,"max":0.6,"def":0.18,"step":0.01},
   "persistence":{"label":"Persistence","min":0.05,"max":0.85,"def":0.55,"step":0.01}}},
  "depthFocus": {"group":"visual","label":"Depth of field","help":"Blur objects outside the focus distance. Uses scene depth on graphics hardware with floating-point render targets.","params":{
   "distance":{"label":"Focus distance (m)","min":0.2,"max":80,"def":4,"step":0.1},
   "width":{"label":"Focus range (m)","min":0.1,"max":20,"def":1.5,"step":0.1},
   "blur":{"label":"Lens blur","min":0,"max":1,"def":0.6,"step":0.01}}},
  "pixelation": {"group":"visual","label":"Pixelation","help":"Quantizes the rendered scene to larger pixels.","params":{
   "size":{"label":"Pixel size","min":1,"max":32,"def":6,"step":1}}},
  "visualPulse": {"group":"visual","label":"Visual pulsation","help":"Gently pulse the exposure when flashing is enabled.","params":{
   "brightness":{"label":"Exposure swing","min":0,"max":0.5,"def":0.18,"step":0.01},
   "rate":{"label":"Cycles per second","min":0.1,"max":1,"def":0.4,"step":0.05}}},
  "motionBlur": {"group":"visual","label":"Motion blur","help":"Spread samples along the direction of camera movement.","params":{
   "length":{"label":"Blur length","min":0,"max":1,"def":0.45,"step":0.01}}},
  "signalGlitch": {"group":"visual","label":"Signal glitch","help":"Horizontal bands displace the image while motion, distortion and flashing are enabled.","params":{
   "amount":{"label":"Band displacement","min":0,"max":1,"def":0.35,"step":0.01}}},
  "lensGrade": {"group":"visual","label":"Lens and lighting","help":"Soften focus and adjust bloom, exposure and grain.","params":{
   "blur":{"label":"Lens blur","min":0,"max":1,"def":0,"step":0.01},
   "glow":{"label":"Highlight glow","min":0,"max":1,"def":0.3,"step":0.01},
   "grain":{"label":"Film grain","min":0,"max":1,"def":0,"step":0.01},
   "brightness":{"label":"Exposure","min":-1,"max":1,"def":0.1,"step":0.01}}},
  "chromaticAberration": {"group": "visual", "label": "Chromatic aberration", "help": "Splits the red, green and blue of the picture apart, strongest at the edges.", "params": {
   "separation": {"label": "RGB separation", "min": 0, "max": 0.03, "def": 0.008, "step": 0.0005, "help": "How far the colour channels slide apart (a fraction of the screen width)."},
   "radial": {"label": "Radial strength", "min": 0, "max": 1, "def": 0.6, "step": 0.01, "help": "0 shifts the whole picture the same way. 1 shifts it more towards the edges."},
   "centerX": {"label": "Centre X", "min": 0, "max": 1, "def": 0.5, "step": 0.01, "help": "Where the shift starts, left to right."},
   "centerY": {"label": "Centre Y", "min": 0, "max": 1, "def": 0.5, "step": 0.01, "help": "Where the shift starts, bottom to top."},
   "pulse": {"label": "Pulse speed", "min": 0, "max": 3, "def": 0.4, "step": 0.05, "help": "Times per second the split swells and shrinks (kept under 3 so it never flashes)."},
   "falloff": {"label": "Edge falloff", "min": 0, "max": 1, "def": 0.5, "step": 0.01, "help": "How quickly the split fades towards the middle of the screen."}}},
  "motionTrails": {"group": "visual", "label": "Motion trails", "help": "Leaves a fading afterimage behind anything that moves, from the frames before.", "params": {
   "afterimages":{"label":"Number of afterimages","min":1,"max":4,"def":1,"step":1,"optional":true},
   "length": {"label": "Trail length", "min": 0.05, "max": 0.95, "def": 0.6, "step": 0.01, "help": "How much of the earlier frames is kept. Higher is a longer smear."},
   "opacity": {"label": "Trail opacity", "min": 0, "max": 1, "def": 0.7, "step": 0.01, "help": "How visible the afterimage is."},
   "decay": {"label": "Decay speed", "min": 0.5, "max": 8, "def": 3, "step": 0.1, "help": "How quickly the trail fades away (per second)."},
   "tintHue": {"label": "Tint colour", "min": 0, "max": 360, "def": 190, "step": 1, "help": "The colour of the afterimage, as a hue angle."},
   "tintAmount": {"label": "Tint amount", "min": 0, "max": 1, "def": 0.35, "step": 0.01, "help": "0 keeps the trail the colour of the scene."}}},
  "colorShift": {"group": "visual", "label": "Colour shift", "help": "Changes the colours of the world: hue, saturation, contrast, inversion and tint in one pass.", "params": {
   "hue": {"label": "Hue rotation", "min": 0, "max": 360, "def": 0, "step": 1, "help": "Turns every colour round the colour wheel."},
   "hueSpeed": {"label": "Colour cycling", "min": 0, "max": 90, "def": 20, "step": 1, "help": "Degrees per second the hue keeps turning (0 holds one colour)."},
   "saturation": {"label": "Saturation", "min": 0, "max": 3, "def": 1.5, "step": 0.01, "help": "1 is normal. Under 1 drains colour. Over 1 is vivid."},
   "contrast": {"label": "Contrast", "min": 0.5, "max": 2, "def": 1.1, "step": 0.01, "help": "1 is normal."},
   "exposure": {"label": "Exposure", "min": -1, "max": 1, "def": 0, "step": 0.01, "help": "Brightens or darkens the whole picture."},
   "invert": {"label": "Inversion", "min": 0, "max": 1, "def": 0, "step": 0.01, "help": "Blends towards a negative of the picture."},
   "channelSplit": {"label": "Channel mix", "min": 0, "max": 1, "def": 0.2, "step": 0.01, "help": "Swaps the colour channels into each other."},
   "tintHue": {"label": "Tint colour", "min": 0, "max": 360, "def": 280, "step": 1, "help": "Colour of the overall wash."},
   "tintAmount": {"label": "Tint amount", "min": 0, "max": 1, "def": 0.15, "step": 0.01, "help": "How much of the wash is mixed in."}}},
  "kaleidoscope": {"group": "visual", "label": "Kaleidoscope", "help": "Folds the picture into mirrored wedges around a point. The world stays visible underneath.", "params": {
   "segments": {"label": "Mirrored segments", "min": 2, "max": 16, "def": 6, "step": 1, "help": "How many wedges the screen is folded into."},
   "rotation": {"label": "Rotation speed", "min": -90, "max": 90, "def": 12, "step": 1, "help": "Degrees per second the wedges turn."},
   "scale": {"label": "Scale", "min": 0.5, "max": 3, "def": 1, "step": 0.01, "help": "Zoom of the folded picture."},
   "centerX": {"label": "Centre X", "min": 0, "max": 1, "def": 0.5, "step": 0.01, "help": "Left to right."},
   "centerY": {"label": "Centre Y", "min": 0, "max": 1, "def": 0.5, "step": 0.01, "help": "Bottom to top."},
   "blend": {"label": "Blend with the world", "min": 0, "max": 1, "def": 0.45, "step": 0.01, "help": "0 shows only the real picture. 1 shows only the folded one."}}},
  "fractalWarp": {"group": "visual", "label": "Fractal distortion", "help": "Bends the picture with layered flowing noise, finer at higher complexity.", "params": {
   "complexity": {"label": "Complexity", "min": 1, "max": 6, "def": 3, "step": 1, "help": "How many layers of noise are added. Lower on weak graphics cards."},
   "scale": {"label": "Scale", "min": 0.5, "max": 8, "def": 2.5, "step": 0.1, "help": "Size of the swirls."},
   "distortion": {"label": "Distortion", "min": 0, "max": 1, "def": 0.4, "step": 0.01, "help": "How far the picture is pushed around."},
   "colorBlend": {"label": "Colour blend", "min": 0, "max": 1, "def": 0.3, "step": 0.01, "help": "Mixes the noise's own colours into the picture."}}},
  "breathingWorld": {"group": "visual", "label": "Breathing world", "help": "Buildings, signs and the street swell, sag and sway as if they were alive. Seen only by the player.", "params": {
   "amount": {"label": "Amount", "min": 0, "max": 1, "def": 0.4, "step": 0.01, "help": "How far things swell and drift."},
   "rate": {"label": "Breaths per second", "min": 0.05, "max": 2, "def": 0.3, "step": 0.01, "help": "How fast the world breathes."},
   "scale": {"label": "Size of the movement", "min": 0.5, "max": 8, "def": 2, "step": 0.1, "help": "Low values move whole buildings; high values make smaller things writhe."}}},
  "disintegrate": {"group": "visual", "label": "Reality breaking apart", "help": "The view cracks into shards that slide, fall away into darkness and re-form. Seen only by the player; the world itself is untouched.", "params": {
   "amount": {"label": "Share breaking", "min": 0, "max": 0.7, "def": 0.3, "step": 0.01, "help": "How much of the view is breaking at once (never all of it)."},
   "size": {"label": "Shards across the view", "min": 3, "max": 40, "def": 12, "step": 1, "help": "Low values break off big pieces."},
   "speed": {"label": "Speed", "min": 0.05, "max": 2, "def": 0.35, "step": 0.01, "help": "How fast pieces break, fall and come back."},
   "fall": {"label": "Fall distance", "min": 0, "max": 1, "def": 0.6, "step": 0.01, "help": "How far a piece drops before it vanishes."}}},
  "wavyVision": {"group": "visual", "label": "Wavy vision", "help": "Ripples the picture like heat haze. Nothing in the world moves.", "params": {
   "amplitude": {"label": "Amplitude", "min": 0, "max": 0.05, "def": 0.012, "step": 0.0005, "help": "How far the ripple pushes the picture."},
   "frequency": {"label": "Frequency", "min": 1, "max": 40, "def": 9, "step": 0.5, "help": "How many ripples fit on screen."},
   "direction": {"label": "Direction", "min": 0, "max": 1, "def": 0.5, "step": 0.01, "help": "0 ripples sideways, 1 ripples up and down, 0.5 both."},
   "noise": {"label": "Noise", "min": 0, "max": 1, "def": 0.3, "step": 0.01, "help": "Makes the ripple uneven."}}},
  "tunnelVision": {"group": "visual", "label": "Tunnel vision", "help": "Darkens the edges of the screen so only the middle is clear.", "params": {
   "radius": {"label": "Radius", "min": 0.2, "max": 1, "def": 0.65, "step": 0.01, "help": "How much of the middle stays clear."},
   "softness": {"label": "Softness", "min": 0.05, "max": 1, "def": 0.45, "step": 0.01, "help": "How gradual the edge is."},
   "darkness": {"label": "Edge darkness", "min": 0, "max": 1, "def": 0.75, "step": 0.01, "help": "How dark the edge gets."},
   "pulse": {"label": "Pulse rate", "min": 0, "max": 2, "def": 0.2, "step": 0.05, "help": "Times per second the tunnel breathes."},
   "centerX": {"label": "Centre X", "min": 0, "max": 1, "def": 0.5, "step": 0.01, "help": "Left to right."},
   "centerY": {"label": "Centre Y", "min": 0, "max": 1, "def": 0.5, "step": 0.01, "help": "Bottom to top."}}},
  "doubleVision": {"group": "visual", "label": "Double vision", "help": "Blends in a second copy of the picture, a little to the side.", "params": {
   "offsetX": {"label": "Sideways offset", "min": 0, "max": 0.06, "def": 0.015, "step": 0.0005, "help": "How far the copy sits to the side."},
   "offsetY": {"label": "Vertical offset", "min": 0, "max": 0.06, "def": 0.004, "step": 0.0005, "help": "How far the copy sits above."},
   "opacity": {"label": "Copy opacity", "min": 0, "max": 1, "def": 0.5, "step": 0.01, "help": "How strong the copy is."},
   "oscillation": {"label": "Drift speed", "min": 0, "max": 3, "def": 0.6, "step": 0.05, "help": "Times per second the copy drifts back and forth."}}},
  "particles": {"group": "visual", "label": "Hallucinated lights", "help": "Drifting lights and shapes seen only by the player. They are not in the world and other players cannot see them.", "params": {
   "style": {"label": "Style", "min": 0, "max": 4, "def": 0, "step": 1, "help": "0 floating lights, 1 sparks, 2 glowing dust, 3 geometric shapes, 4 swirling energy."},
   "count": {"label": "Amount", "min": 1, "max": 300, "def": 60, "step": 1, "help": "How many are shown (fewer on lower graphics settings)."},
   "size": {"label": "Size", "min": 0.02, "max": 1, "def": 0.12, "step": 0.01, "help": "Size of each one."},
   "hue": {"label": "Colour", "min": 0, "max": 360, "def": 170, "step": 1, "help": "Colour as a hue angle."},
   "drift": {"label": "Drift speed", "min": 0, "max": 3, "def": 0.5, "step": 0.05, "help": "How fast they move."}}},
  "cameraMotion": {"group": "camera", "label": "Camera motion", "help": "Gentle sway, drift, bob and zoom added on top of the player's own view. It never takes the controls.", "params": {
   "sway": {"label": "Sway", "min": 0, "max": 4, "def": 0.6, "step": 0.05, "help": "Sideways rocking, in degrees."},
   "swayRate": {"label": "Sway rate", "min": 0.05, "max": 2, "def": 0.35, "step": 0.05, "help": "Rocks per second."},
   "drift": {"label": "Rotational drift", "min": 0, "max": 3, "def": 0.5, "step": 0.05, "help": "A slow wander of the view, in degrees. It always comes back."},
   "bob": {"label": "Bob", "min": 0, "max": 0.1, "def": 0.02, "step": 0.002, "help": "Up and down movement, in metres."},
   "fov": {"label": "FOV change", "min": 0, "max": 12, "def": 0, "step": 0.1, "help": "Widens and narrows the view, in degrees."},
   "zoomPulse": {"label": "Zoom pulse", "min": 0, "max": 8, "def": 0, "step": 0.1, "help": "A heartbeat zoom, in degrees."},
   "shake": {"label": "Screen shake", "min": 0, "max": 1, "def": 0, "step": 0.01, "help": "Small rapid tremor."}}},
  "audioFilter": {"group": "audio", "label": "Muffle / thin", "help": "Low-pass and high-pass filters on the world sound (not on voice chat).", "params": {
   "lowpass": {"label": "Low-pass cutoff (Hz)", "min": 200, "max": 20000, "def": 2500, "step": 50, "help": "Sound above this is cut. Lower is more muffled."},
   "highpass": {"label": "High-pass cutoff (Hz)", "min": 20, "max": 2000, "def": 20, "step": 10, "help": "Sound below this is cut. Higher is thinner."}}},
  "audioEcho": {"group": "audio", "label": "Echo and reverb", "help": "Echo repeats and a room-like tail on the world sound.", "params": {
   "delay": {"label": "Echo delay (s)", "min": 0.05, "max": 1, "def": 0.28, "step": 0.01, "help": "Time between repeats."},
   "feedback": {"label": "Echo repeats", "min": 0, "max": 0.6, "def": 0.35, "step": 0.01, "help": "How many repeats. Capped below 0.6 so it can never run away."},
   "reverb": {"label": "Reverb amount", "min": 0, "max": 1, "def": 0.3, "step": 0.01, "help": "A room-like tail."},
   "mix": {"label": "Echo mix", "min": 0, "max": 1, "def": 0.4, "step": 0.01, "help": "How loud the echo is against the dry sound."}}},
  "audioPitch": {"group": "audio", "label": "Pitch bend", "help": "Raises or lowers world sound without speeding it up or slowing it down.", "params": {
   "semitones": {"label": "Semitones", "min": -12, "max": 12, "def": -3, "step": 0.5, "help": "Negative is lower, positive is higher."},
   "wobble": {"label": "Wobble", "min": 0, "max": 1, "def": 0.2, "step": 0.01, "help": "Slow drift of the pitch around its setting."}}},
  "audioPan": {"group": "audio", "label": "Stereo drift and pulse", "help": "Sound drifts from ear to ear and swells in time.", "params": {
   "rate": {"label": "Drift rate", "min": 0.05, "max": 2, "def": 0.3, "step": 0.05, "help": "Sweeps per second."},
   "depth": {"label": "Drift depth", "min": 0, "max": 1, "def": 0.5, "step": 0.01, "help": "How far the sound swings."},
   "pulse": {"label": "Pulse depth", "min": 0, "max": 1, "def": 0.3, "step": 0.01, "help": "How much the volume swells (never faster than 3 times a second)."},
   "pulseRate": {"label": "Pulse rate", "min": 0.1, "max": 3, "def": 1.1, "step": 0.05, "help": "Swells per second."}}},
  "audioDistortion": {"group": "audio", "label": "Electronic distortion", "help": "Crunchy, bit-crushed world sound.", "params": {
   "drive": {"label": "Drive", "min": 0, "max": 1, "def": 0.35, "step": 0.01, "help": "How hard the sound is clipped."},
   "mix": {"label": "Mix", "min": 0, "max": 1, "def": 0.4, "step": 0.01, "help": "Distorted against clean."}}},
  "audioWhispers": {"group": "audio", "label": "Whispers and imagined voices", "help": "Soft synthetic murmurs round the head. They are made up by the game, are clearly not speech from other players, and are never mixed into voice chat.", "params": {
   "level": {"label": "Level", "min": 0, "max": 1, "def": 0.3, "step": 0.01, "help": "How loud the murmurs are."},
   "density": {"label": "Density", "min": 0.1, "max": 3, "def": 0.6, "step": 0.05, "help": "Murmurs per second."},
   "pitch": {"label": "Voice pitch", "min": 0, "max": 1, "def": 0.5, "step": 0.01, "help": "Low to high."}}},
  "audioVolume": {"group":"audio","label":"World volume","help":"Scale the audible mix during this track.","params":{
   "gain":{"label":"Volume multiplier","min":0,"max":1.5,"def":0.75,"step":0.01}}},
  "audioHeartbeat": {"group":"audio","label":"Heartbeat","help":"A two-beat pulse under the world sound.","params":{
   "bpm":{"label":"Beats per minute","min":40,"max":160,"def":72,"step":1},
   "level":{"label":"Level","min":0,"max":1,"def":0.35,"step":0.01}}},
  "audioAmbient": {"group": "audio", "label": "Ambient bed", "help": "A synthesized rain, wind or night-insect bed under the world sound.", "params": {
   "style": {"label": "Style", "min": 0, "max": 2, "def": 0, "step": 1, "help": "0 rain, 1 wind, 2 night insects."},
   "level": {"label": "Level", "min": 0, "max": 1, "def": 0.3, "step": 0.01, "help": "How loud."}}}
 },
 "repeatPolicies": ["none","refresh","extend","intensify","independent","replace"],
 "modifiers": {
  "shieldRecovery": {"label":"Ship shield restoration rate","min":-0.5,"max":0.5,"supported":true,"help":"Scales fitted shield regeneration after its normal recharge delay."},
  "energyRecovery": {"label":"Ship energy recovery","min":-0.5,"max":0.5,"supported":true,"help":"Scales the recharge rate of the pilot's energy bank."},
  "movementRestriction": {"label":"Movement restriction","min":0,"max":1,"supported":true,"help":"Reduces horizontal movement. At one the player comes to a stop."},
  "reloadSpeed": {"label":"Reload speed","min":-0.5,"max":0.5,"supported":true,"help":"Changes on-foot reload progress while active."},
  "jumpHeight": {"label":"Jump height","min":-0.5,"max":0.5,"supported":true,"help":"Changes on-foot jump height."},
  "recoilReduction": {"label":"Recoil reduction","min":-0.5,"max":0.5,"supported":true,"help":"Scales the camera kick of the on-foot sidearm."},
  "healthLoss": {"label":"Health loss per second","min":0,"max":0.1,"supported":true,"help":"Drains a fraction of on-foot health each second."},
  "maxHealth": {"label":"Temporary maximum health","min":-0.5,"max":0.5,"supported":true,"help":"Changes on-foot health capacity while preserving the current health fraction."},
  "healthRecovery": {"label":"Health recovery per second","min":0,"max":0.1,"supported":true,"help":"Restore this fraction of maximum on-foot health each second."},
  "perception": {"label":"Interaction awareness","min":-0.4,"max":0.5,"supported":true,"help":"Adjusts the distance at which visible interaction prompts appear."},
  "walkSpeed": {"label": "Walking speed", "min": -0.5, "max": 0.5, "supported": true, "help": "Changes walking speed. 0.2 is 20 percent faster."},
  "runSpeed": {"label": "Running speed", "min": -0.5, "max": 0.5, "supported": true, "help": "Changes sprinting speed."},
  "movementControl": {"label": "Movement control", "min": -0.6, "max": 0.4, "supported": true, "help": "How quickly you start and stop. Negative feels slippery."},
  "staminaRegen": {"label": "Stamina regeneration", "min": -0.5, "max": 0.5, "supported": true, "help": "Temporary sprint reserve recovery; positive values restore reserve faster while walking."},
  "staminaDrain": {"label": "Stamina drain", "min": -0.5, "max": 0.5, "supported": true, "help": "Temporary sprint reserve drain; positive values drain the reserve faster."},
  "damageDealt": {"label": "On-foot damage dealt", "min": -0.5, "max": 0.5, "supported": true, "help": "Scales sidearm damage to hostile street NPCs."},
  "damageResist": {"label": "Damage resistance", "min": -0.5, "max": 0.5, "supported": true, "help": "Reduces or increases incoming on-foot damage."},
  "meleeEffectiveness": {"label": "Melee effectiveness", "min": -0.5, "max": 0.5, "supported": false, "help": "The game has no melee yet."},
  "accuracy": {"label": "On-foot accuracy", "min": -0.5, "max": 0.5, "supported": true, "help": "Positive values reduce sidearm spread against street enemies."},
  "interactionSpeed": {"label": "Interaction speed", "min": -0.5, "max": 0.5, "supported": false, "help": "Interactions are instant today."}
 },

 "kioskSlots": {
  "kiosk-entrance":{"name":"Entrance bay","x":4.2,"z":44.1},
  "shop-left":{"name":"Front wall · left bay","x":7.1,"z":44.1},
  "shop-center":{"name":"Front wall · centre bay","x":9.7,"z":44.1},
  "kiosk-far-1":{"name":"Supply bay","x":12.4,"z":44.1},
  "kiosk-far-2":{"name":"Equipment bay","x":15.4,"z":44.1}
 },
 "kioskModels": {
  "assets/models/district-interior/district_scanner_kiosk_1m.glb":{"name":"District scanner terminal","kit":"scanner_kiosk_1m"},
  "assets/models/district-interior/district_arcade_change_1m.glb":{"name":"District change machine","kit":"arcade_change_1m"}
 },
 "vendorRegistry": [
  {"entity":"hq-steam-ledger","name":"Steam Ledger","kind":"counter","location":"High Quay · Market"},
  {"entity":"hq-orchard-grill","name":"Orchard Grill","kind":"counter","location":"High Quay · Market"},
  {"entity":"hq-night-optics","name":"Night Optics","kind":"counter","location":"High Quay · Exchange"},
  {"entity":"hq-shift-supply","name":"Shift Supply","kind":"counter","location":"High Quay · Exchange"},
  {"entity":"lq-food-stand-west","name":"Between the Buns","kind":"counter","location":"Low Quay · Food Court"},
  {"entity":"lq-food-stand-east","name":"Taco Socket","kind":"counter","location":"Low Quay · Food Court"},
  {"entity": "npc-patch", "name": "Patch", "kind": "npc", "location": "Old Town · Alley south of NULL"},
  {"entity": "shop-here", "name": "SHOP HERE counter", "kind": "counter", "location": "District store"},
  {"entity": "kiosk-entrance", "name": "Store kiosk by the entrance", "kind": "kiosk", "location": "District store"},
  {"entity": "kiosk-far-1", "name": "Store kiosk, far wall (survival gear)", "kind": "kiosk", "location": "District store"},
  {"entity": "kiosk-far-2", "name": "Store kiosk, far wall (by Iris)", "kind": "kiosk", "location": "District store"},
  {"entity": "vend-drinks", "name": "Vending machine: DRINKS", "kind": "vending", "location": "District vending alcove"},
  {"entity": "vend-dispensary", "name": "Vending machine: DISPENSARY", "kind": "vending", "location": "District vending alcove"},
  {"entity": "vend-neurohackers", "name": "Vending machine: NEUROHACKERS", "kind": "vending", "location": "District vending alcove"},
  {"entity":"food-stand-port","name":"Docklight Noodles","kind":"counter","location":"NeoChinatown · Port"},
  {"entity":"food-stand-oldtown","name":"Lantern Kitchen","kind":"counter","location":"NeoChinatown · Old Town"},
  {"entity":"food-stand-avenue","name":"Jade Circuit Dumplings","kind":"counter","location":"NeoChinatown · The Avenue"},
  {"entity":"food-stand-far-south","name":"Southline Broth","kind":"counter","location":"NeoChinatown · Far South"},
  {"entity":"food-stand-outskirts","name":"Last Light Rice & Tea","kind":"counter","location":"NeoChinatown · Outskirts"},
  {"entity": "bar-menu", "name": "Bar counter menu", "kind": "counter", "location": "District bar"}
 ],
 "common": {
  "intensity": {"min": 0, "max": 1, "def": 0.6}, "delay": {"min": 0, "max": 600, "def": 0}, "duration": {"min": 1, "max": 900, "def": 45}, "fadeIn": {"min": 0, "max": 60, "def": 3},
  "fadeOut": {"min": 0, "max": 120, "def": 6}, "speed": {"min": 0.1, "max": 4, "def": 1}
 }
};
if (typeof module !== 'undefined') module.exports = globalThis.VoidConsumableSpec;
