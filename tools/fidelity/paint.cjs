// Offline painter. Chromium is just a local Canvas/WebP rasterizer. No fonts,
// imported images or runtime canvas work. Coordinates are in atlas tile pixels.
const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {alleyPaint,sideArt}=require('../../void-runner/neochinatown.js');
async function render({tiles,width,height}){
 let seed=0x51a7;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const between=(a,b)=>a+rand()*(b-a);
 function paper(w,h){
   const c=document.createElement('canvas');c.width=w;c.height=h;
   return c.getContext('2d',{willReadFrequently:true});
 }
 const out=paper(width,height);
 let g;
 const milk='#fff1cb',black='#141520',rust='#e53528',gold='#ffb328',chalk='#e9f8ec',jade='#54c8ad',teal='#175557';
 function ink(d,c,w=0,a=1){
   const p=new Path2D(d);g.save();g.globalAlpha*=a;
   g.strokeStyle=g.fillStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';
   if(w)g.stroke(p);else g.fill(p,'evenodd');
   g.restore();
 }
 function dot(x,y,r,c,a=1,ry=r){
   g.save();g.globalAlpha*=a;g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,ry,0,0,Math.PI*2);g.fill();g.restore();
 }
 function stroke(d,c,w,a=1){
   ink(d,c,w*.75,a);
   for(let i=0;i<16;i++){
     g.save();g.translate(between(-.58,.58)*w,between(-.55,.55)*w);
     ink(d,c,between(.04,.24)*w,a*between(.25,.9));g.restore();
   }
 }
 function run(x,y,len,c,w=2){
   const end=x+between(-3,3);
   ink('M'+x+' '+y+' q'+between(-4,4)+' '+len*.36+' '+(end-x)+' '+len,c,w,.81);
   dot(end,y+len,w*.9,c,.8,w*1.75);
 }
 function fleck(x,y,r,c,n){
   for(let i=0;i<n;i++){
     const theta=rand()*6.283,d=r*rand()**1.7;
     dot(x+d*Math.sin(theta),y+d*Math.cos(theta),.45+3*rand()**5,c,between(.28,.98));
   }
 }
 function stamp(x,y,s,fun,angle=0,a=1){
   g.save();g.translate(x,y);g.rotate(angle);g.scale(s,s);g.globalAlpha*=a;fun();g.restore();
 }
 // The hooked needle and two knots recur on the illustrated pieces.
 function knot(){
   ink('M7 51Q0 4 31 8T40 44L30 29Q30 63 54 50L78 18M22 62L67 55',rust,7);
   dot(66,4,5,rust);dot(79,3,4,rust);
 }
 function split(){
   ink('M4 50L30 4L44 45L24 39L51 16M18 54L59 6',chalk,4);
   ink('M56 30l-8 18m18-21l-9 21',chalk,3);
 }
 function watch(){
   // A worn-out circular inspection mark underneath the fresh hand.
   dot(686,247,173,rust,.36,164);dot(691,249,153,black,.77,149);
   for(let i=0;i<42;i++){
     const a=i*.1496;stamp(688+171*Math.cos(a),248+169*Math.sin(a),1,()=>ink('M0 0l19 1',milk,i%3?3:7,.44),a);
   }
   ink('M485 186L378 146L486 246L360 240L493 286L366 411L532 335L426 453L620 362L583 450L717 357L848 397L790 309L930 209L825 214L914 111L737 179L786 43L636 160L595 63L570 159L471 83Z',teal,0,.76);
   stroke('M437 343Q608 235 893 120M434 320Q651 194 863 162',jade,14,.81);
   // Broken triangular frame, articulated eyelid, iris and shutter blades.
   ink('M500 383L665 63L868 353L756 347M632 367L527 378',black,25);
   ink('M492 380L665 59L870 352L780 347M636 364L520 378',milk,9);
   ink('M463 273Q641 66 910 225L851 228Q775 363 651 343Q590 338 503 284Z',black);
   ink('M514 266Q625 150 823 228Q696 384 514 266Z',chalk);
   ink('M468 260Q625 97 870 206L921 189Q884 219 829 222Q660 144 468 260Z',milk);
   ink('M543 279Q645 340 806 262Q717 350 592 316Z',jade);
   for(const d of ['M530 240L481 200L546 222','M547 209L520 159L571 201','M780 186L835 122L804 193','M817 196L898 154L848 212','M799 291L846 325L815 271'])ink(d,black);
   dot(683,250,92,black,1,86);dot(685,249,81,rust,1,76);dot(688,249,68,black);
   for(let i=0;i<7;i++)stamp(688,249,1,()=>ink('M-10 -62Q10 -68 37 -52L-19 -22L-41 4Z',i%2?jade:chalk),i*.8976);
   dot(689,249,35,black);dot(677,239,11,milk);dot(701,264,5,jade);
   ink('M618 325L621 416L641 372L651 330M708 331L718 387L734 323M571 305L575 362L585 310',black);
   for(const x of [565,579,619,624,647,710,725,798])run(x,320,between(26,134),black,between(2,6));
   // One forceful stroke across the lens with a drier return.
   stroke('M556 418Q694 271 853 83',rust,22);
   ink('M558 454L824 138L850 118L749 235Z',rust);
   fleck(580,390,67,rust,128);fleck(832,113,56,rust,90);run(590,385,99,rust,4);run(594,380,45,rust);
   // One-off paths for the two lines. Pressure, joins and baseline are drawn individually.
   const top='M64 304L103 131M74 161C207 66 183 198 95 222 M154 275L197 126C312 91 250 183 178 198L266 267 M288 113L251 236 M320 108L302 226L387 85 M361 222L432 85L427 215M380 178L446 155 M529 105C478 40 411 293 519 174 M546 78L553 140L611 61 M554 141L508 241';
   const low='M69 411L95 307Q159 282 87 356L130 416 M187 298L148 310L132 394L177 373M148 346L175 332 M241 284Q163 317 214 337T187 397 M265 279L245 374 M326 270Q244 313 300 321T265 378 M324 285L383 263M355 275L325 364 M362 356L411 255L413 353M380 321L424 308 M437 346L458 253L478 325L504 236 M552 252C533 194 454 407 551 314 M618 226L573 245L557 328L608 306M570 278L600 267';
   stamp(3,32,.87,()=>{
     ink(top,black,47);stroke(top,chalk,24);ink(top,milk,6);
     ink('M439 243L457 226L560 211L533 256L429 272',rust);
     ink('M477 236l-12 19m53-27q-37 10 -15 14t-20 10',milk,6);
   },-.015);
   stamp(6,57,.87,()=>{ink(low,black,26);stroke(low,milk,13);ink(low,chalk,4)},-.017);
   stroke('M52 458Q207 391 500 370L278 416L408 402',rust,11);
   run(89,368,88,milk,3);run(259,353,47,milk);run(172,421,53,rust,3);
   stamp(760,402,1.18,split,-.16);fleck(118,157,83,chalk,120);
 }

 function cat(){
   // A debt collector's lucky cat. Bell with a slashed coin, patched paw, cable tail.
   ink('M61 310L201 100L507 76L396 202L535 160L415 373L102 455L148 278Z',teal,0,.62);
   dot(287,243,208,rust,.77,194);
   ink('M56 262C51 34 370 -41 493 175M421 405Q311 505 165 424',rust,7);
   fleck(119,129,80,rust,144);fleck(454,343,75,rust,150);
   for(const x of [163,188,198,213,252,354,399])run(x,395,between(42,118),rust,between(2,6));
   ink('M199 453C-6 391 100 265 55 241Q140 230 118 331Q111 379 212 368',black,33);
   ink('M199 453C-6 391 100 265 55 241Q140 230 118 331Q111 379 212 368',jade,12);
   function cut(d,c=milk){ink(d,c);ink(d,black,12)}
   cut('M220 257Q125 296 147 421L119 449Q161 473 238 450L325 458Q424 465 434 430Q416 394 380 392L373 329Q480 347 496 214L428 206Q405 281 348 253Z');
   ink('M159 410Q173 303 244 299L232 405L279 449L169 432Z',teal);
   cut('M176 140L187 56L271 112Q288 104 335 114L401 65L402 170Q462 252 343 293Q204 321 145 232Q126 189 176 140Z');
   ink('M189 147L200 87L249 125M354 129L386 94L383 159',rust);
   ink('M246 116L262 154L275 111L297 151L315 114M153 183L191 201L143 201L186 219L147 218M410 183L381 203L421 202L381 222L420 218',black);
   // Left eye is a coin-operated camera.
   dot(229,199,45,black);dot(228,200,35,jade);dot(226,197,26,teal);dot(225,194,18,black);
   dot(218,187,9,chalk);dot(240,210,4,chalk);
   ink('M313 177L364 216M316 214L361 170',black,16);
   ink('M312 164L370 223M323 218L355 174',rust,5);
   ink('M264 219L306 219L286 236Z',black);
   ink('M284 232Q258 261 247 239M284 232Q305 260 323 232',black,7);
   ink('M275 253Q290 238 311 248Q300 286 285 270Z',rust);
   ink('M192 231L94 213M202 243L111 252M373 228L462 198M363 243L457 245',black,6);
   ink('M212 284Q277 315 361 280',black,32);ink('M212 284Q277 315 361 280',rust,19);
   dot(296,356,63,black);dot(294,356,53,gold);dot(294,356,42,black);dot(296,357,37,gold);
   ink('M317 334Q260 308 292 353T271 374M293 321L293 391M263 392L327 321',black,7);
   cut('M425 222L409 174Q404 132 443 136Q477 114 493 146Q518 159 500 220L489 243L423 238Z');
   ink('M434 153L445 174M461 146L465 165M488 154L484 173M433 204Q457 164 490 197',black,8);
   ink('M421 225L495 227',rust,14);
   cut('M182 304Q205 278 251 313Q269 349 227 364L185 346Q161 340 182 304Z');
   ink('M200 321L192 343M224 328L218 352M169 436L167 457M193 432L193 454M386 433L392 452',black,6);
   ink('M87 141L108 147L110 126L118 145L144 135L127 153L143 165L119 162L111 183L107 160L86 168L99 154Z',chalk);
   stamp(439,355,.92,knot,-.21);
   // A different hand answered the coin. Composite into the same pigment pass.
   stamp(265,411,.68,rent,-.12);
   run(343,210,45,black);run(401,442,49,black,4);
 }
 function koi(){
   // A carp curls back on itself. Ink hatching follows the turn of its body.
   ink('M22 240Q155 29 363 99L245 157L496 89Q393 156 372 214L460 207L367 340L64 425L128 328L28 369L106 245Z',teal,0,.73);
   dot(258,260,174,rust,.77);
   ink('M117 134Q356 -61 454 240M240 481Q95 469 68 341',milk,5);
   const fin='M176 330Q54 315 52 191Q91 245 145 219Q104 123 158 54Q161 183 229 205Q263 271 176 330Z';
   const body='M171 330Q204 264 326 309Q398 240 299 207Q221 193 206 159Q233 70 367 125Q497 199 391 341Q283 455 166 356Q114 315 139 246L180 229Q137 275 171 330Z';
   ink(fin,milk);ink(fin,black,13);ink('M67 225Q99 278 161 269M81 236Q126 319 177 294M150 87Q121 166 176 218M159 140Q168 204 203 235',teal,6);
   ink('M335 357Q391 388 323 469L392 430L433 327L486 275L419 254M273 201Q214 210 233 285L309 245L326 210',milk);
   ink('M335 357Q391 388 323 469L392 430L433 327L486 275L419 254M273 201Q214 210 233 285L309 245L326 210',black,9);
   ink(body,milk);ink(body,black,14);
   ink('M217 159Q277 90 341 126L308 144L297 198Q257 191 217 159M342 190L385 139Q460 221 391 300L366 268L383 237M188 348L265 313L312 350L271 386Z',rust);
   g.save();g.clip(new Path2D(body));
   for(let i=0;i<6;i++)for(let j=0;j<11;j++){
     const a=-.55+j*.235,r=82+i*20;
     stamp(282+Math.cos(a)*r,243+Math.sin(a)*r,1,()=>ink('M-14 0Q-4 29 15 0',black,4),a);
   }
   g.restore();
   dot(263,156,24,black);dot(263,156,16,gold);dot(258,153,11,black);dot(253,150,4,chalk);
   ink('M211 163C124 167 201 34 303 53M225 174Q176 192 186 221Q192 237 205 226M338 132Q299 175 329 208',black,7);
   ink('M212 156Q180 109 221 76M212 183Q170 209 193 239',milk,4);
   stamp(77,392,.96,knot,.1);fleck(414,165,56,milk,85);run(322,389,98,black);run(347,393,50,rust,4);
 }
 function product(){
   // Torn barcode skull with the old protest line painted back over it.
   for(let x=41;x<258;x+=between(6,15))ink('M'+x+' 43v'+between(77,159),milk,between(3,10),.68);
   ink('M86 82Q139 22 203 96L202 162L175 189L172 234L116 228L106 178L74 159Z',milk);
   ink('M84 114L137 131Q106 174 89 141ZM158 130L198 106Q193 164 158 145ZM130 175L145 151L157 177Z',black);
   ink('M123 206l3 29m14-31l2 32m12-32v30',black,6);
   stroke('M52 220L222 56',rust,18);
   // YOU ARE / NOT A / PRODUCT
   stroke('M265 35l12 26 21-27 -21 27 -5 22 M330 36Q304 25 304 66T333 58T326 36M351 31Q330 108 370 66L379 27M400 79L426 25L432 77M409 58L436 52M448 75L457 26Q509 27 451 53L480 72M526 22L495 31L489 73L520 65M496 52L515 43',milk,7);
   stroke('M259 169L273 106L302 157L317 92M357 94Q321 98 322 144T364 138T357 94M381 102L454 86M419 95L398 159M471 155L514 87L520 154M482 128L534 123',rust,14);
   stroke('M246 246L259 191Q327 173 254 222M300 246L311 185Q371 181 309 217L338 243M383 185Q350 170 352 223T394 211T383 185M411 184L403 234Q472 194 411 184M457 178Q429 261 480 217L488 174M532 178Q508 149 500 217Q502 234 527 211M543 172L597 164M572 170L559 227',chalk,9);
   fleck(227,155,62,rust,85);run(268,153,31,rust,3);
 }

 function nullTag(){
   const throwup='M62 215L130 59L147 189L235 32M208 96Q110 287 289 99L245 202 M334 61L272 207L361 157M405 52L329 207L440 133';
   ink(throwup,black,44);stroke(throwup,jade,24);ink(throwup,milk,6,.87);
   stroke('M35 237Q202 187 450 221L262 247',milk,6);
   ink('M170 47l44 24 35-51 11 40 50-25 -30 46 -103 -9Z',gold);
   fleck(90,170,66,jade,108);run(278,186,76,jade,4);
 }
 function camera(){
   // Stencil bridges leave negative gaps at the pivot, lens and housing.
   ink('M39 78L69 28L285 91L246 121ZM48 86L219 127L192 182L36 136ZM230 137L266 146L240 193L203 183ZM124 171L142 177L122 210L43 218L39 196L103 195ZM269 173L323 165L325 212L255 193Z',milk);
   ink('M52 236L302 41M108 44L285 226',rust,17);
   fleck(259,83,74,rust,98);run(272,211,43,rust,3);stamp(274,26,.63,split);
 }
 function town(){
   const old='M134 47C49 4 16 160 108 138Q188 94 130 43M211 32L167 128L237 104M293 31L257 125Q418 56 283 30';
   const town='M69 176L230 143M163 156L126 256M272 147C205 127 153 254 232 236Q313 213 274 151M312 135L301 228L363 153L359 229L448 92M428 225L482 119L492 209L548 73';
   ink(old,black,36);stroke(old,gold,18);ink(town,black,38);stroke(town,milk,21);
   ink('M349 89L477 53L455 85L546 34L518 73M217 260L461 235',jade,8);
   run(310,213,51,milk,4);run(265,105,41,gold);fleck(474,134,77,jade,88);
 }
 function bones(){
   ink('M24 81Q84 15 161 78L122 135L75 149L34 118L59 100ZM301 93L395 26L366 97L405 162Z',milk);
   ink('M135 104Q232 76 345 98M187 49L154 151M225 48L195 146M260 47L232 137M294 62L267 127',milk,10);
   ink('M64 65L105 106M63 102L104 62',black,9);stamp(390,118,.48,knot);
 }
 function rent(){
   // "RENT × 9" under the lucky cat.
   ink('M23 141L81 42L300 52L389 30L375 133L126 170Z',black,0,.76);
   stroke('M28 132L59 47Q148 36 48 91L94 132M158 36L110 51L93 122L151 108M104 85L144 72M154 124L182 44L197 108L230 29M221 51L284 31M254 41L231 110M266 88L301 118M268 125L306 74M380 53C355 10 300 118 378 75L346 144',chalk,9);
   ink('M91 150L293 131',rust,6);run(102,149,20,rust,3);
 }
 function tally(){
   // Faint personal tag on the service wall, with the same hooked signature.
   stroke('M28 113Q185 68 331 51M58 137L110 54M94 139L149 39M130 143L185 32M166 145L220 27M197 138L254 31',jade,7,.74);
   stamp(276,60,1.25,knot,.18);
   fleck(334,76,56,rust,76);
 }
 function code(){
   ink('M15 104L79 36L35 138L112 90M96 149L126 48M233 42C138 10 95 190 200 143Q269 102 221 49M286 25L243 112L351 74M313 138L367 28',jade,9);
   ink('M141 164L230 22M293 146L381 100',milk,5);stamp(344,103,.7,split,-.12);
 }
 function obey(){
   // Interrupted, hand-cut block letters and a much newer reply.
   ink('M34 43L66 26L83 26L78 49L65 60L57 128L72 136L63 161L18 151ZM92 26L137 37L119 144L73 161L81 134L95 121L107 55L87 50ZM154 33L190 30L166 153L131 157ZM200 31L256 35L249 77L223 89L240 102L234 142L177 153L183 126L209 121L211 101L186 103L189 79L219 66L219 56L195 56ZM286 27L322 26L301 153L263 154ZM330 26L393 22L388 47L326 54ZM322 80L369 69L365 98L318 102ZM314 127L369 117L365 148L310 153ZM398 24L436 24L448 84L426 96ZM454 82L494 26L532 23L470 107L459 148L423 153L431 106Z',milk,0,.63);
   stroke('M66 147L501 29M143 38L470 136',rust,8,.76);
   stamp(509,23,.55,bones,.01,.89);
 }
 // Each inscription is a drawing. Paths are local to a single wall, including
 // letter joins, misshapen counters, overwritten strokes and the artist's cuts.
 const pink='#ff5370', acid='#ddeb67', lilac='#c9a3ff', sky='#72dbef';
 function slash(d,c,w){
   ink(d,black,w+9,.92);
   stroke(d,c,w);
 }
 function war(){
   // Torn promotion with a defaced flight emblem. The name stays mixed case.
   ink('M70 74L395 39L431 67L420 91L441 159L420 229L433 278L337 285L314 279L256 305L117 301L127 274L60 258Z','#a99d7c',0,.83);
   ink('M81 102L222 74L256 97L279 64L397 63L318 106L286 110L264 144L205 117Z',teal);
   ink('M115 130L352 101M101 147L319 120M128 248L368 229M126 263L236 253',black,4,.66);
   stroke('M96 280L398 47M100 70L396 290',rust,25,.97);
   run(364,270,63,rust,4);fleck(133,274,44,rust,77);
   stamp(95,49,1,()=>{
    // Fuck
    slash('M21 100L43 15L103 8M21 54L77 47M108 34Q69 144 140 48L134 87M207 36C180 15 136 104 199 79M248 0L222 92M274 33L232 61L270 93',milk,15);
   },-.053);
   stamp(26,191,1,()=>{
    // WarFlying
    slash('M11 5L19 83L50 41L52 85L92 2M125 42Q103 19 86 63Q80 106 125 46L116 77M147 35L134 82Q153 32 179 36M182 84L204 2L252 3M185 40L232 36M267 0L247 78M284 31Q250 132 315 34L294 106Q280 151 248 117M339 33L327 77M349 7l-1 2M366 28L352 76Q405 -12 385 72M453 30Q415 20 410 57Q409 91 455 36L437 97Q422 148 384 111',chalk,10);
   },-.065);
   stamp(55,301,.72,split,.12);
 }
 function ram(){
   // A jobless janitor droid in a yellow enamel shell and mismatched ear cups.
   stroke('M220 64L211 31L187 32M316 81L357 49',chalk,7);dot(182,33,11,pink);
   ink('M133 153L124 88Q125 47 201 53L305 60Q349 62 355 116L345 171Z',gold);
   ink('M148 106Q152 78 211 81L315 93Q345 96 324 142L161 137Z',black);
   dot(201,112,18,sky);dot(204,111,9,black);ink('M270 115l39 4',sky,10);
   ink('M121 83L89 87L88 136L119 135M356 102l32 -7l7 58l-37 -5',milk);
   ink('M61 142L441 157L414 324L74 312Z','#ab8253');
   ink('M86 157L423 169L403 311L92 299Z',milk,4,.7);
   stamp(96,165,.92,()=>{
    stroke('M1 1L11 44L28 19L30 47L50 0M65 3L58 45M87 4L78 42L100 41M124 5L117 47L139 46M169 4L174 44L191 25L198 45L214 4M243 8Q223 0 219 27T242 41Q261 16 243 8M268 43L277 5Q318 10 273 26L295 45M319 6L310 47M345 6L315 26L341 48',black,7);
    stroke('M12 122L21 66L53 67M14 96L43 92M85 71C64 56 43 130 78 117C94 111 103 77 85 71M99 124L107 68Q165 68 106 99L130 121',black,8);
    slash('M166 130L186 53Q267 46 176 95L210 130M225 129L270 51L268 133M243 103L275 98M289 124L304 63L325 105L354 54L342 130',rust,11);
   },.019);
   for(const x of [54,431])for(let i=0;i<3;i++)slash('M'+x+' '+(181+i*17)+'l31 2',teal,10);
   stamp(337,320,.52,knot);
 }
 function air(){
   // Pay-per-breath bellows. A coin slot has replaced the heart.
   slash('M66 28L60 91Q130 73 69 59Q125 24 66 28M107 86L115 27Q167 25 111 56L137 90M186 25L160 26L149 84L180 83M155 56L175 53M194 83L224 24L226 86M209 63L235 58M245 27L284 24M264 30L256 84M303 25L294 83M299 54L327 49M333 24L321 85M382 26L357 24L344 85L378 80M348 55L370 50',milk,8);
   slash('M86 154L97 102L130 102M91 125L120 123M139 155L149 101Q202 103 148 129L171 156M222 101L197 104L188 155L217 153M193 129L213 129M264 100L242 101L231 154L255 153M234 126L253 125M290 93l-11 33M269 101l32 14M266 116l35 -18',pink,8);
   ink('M259 186Q253 275 228 278C103 325 107 262 173 194Q227 141 259 186M279 170Q294 149 338 168C415 192 454 297 356 279L285 261Z',pink);
   stroke('M269 139L266 206L193 244M266 206L360 227M218 231L207 202M309 216L345 188M315 222L328 250',black,9);
   dot(267,231,36,black);dot(267,231,29,gold);ink('M270 210l-5 42',black,11);
   stamp(68,305,.86,()=>slash('M0 39L5 0H29M2 19H22M43 0L38 39M55 39L61 0Q106 3 59 23L83 41M119 4C98 -5 87 15 107 21S114 47 91 40M131 2H160M145 3L139 41M180 5Q217 -7 190 20Q215 39 177 40M232 3L224 39Q264 37 230 20Q263 2 232 3M264 4L259 38Q263 13 284 11M311 30L288 30Q310 6 311 24M320 40L338 2L341 41M327 26H345M353 4H375M364 4L360 42M386 1L382 43M386 22L403 19M408 0L402 40M438 4C417 -6 403 13 427 22S429 44 412 40',milk,5));
   run(182,282,47,pink,3);stamp(405,98,.61,split,.21);
 }
 function eula(){
   ink('M110 65L349 27L397 77L424 290L152 327Z',milk,0,.87);
   ink('M349 28L351 91L398 78',teal);
   for(let i=0;i<12;i++)ink('M161 '+(106+i*15)+'l'+between(125,202)+' -28',black,4,.55);
   ink('M150 83l42 -6l3 33l-39 5Z',black,5);
   stroke('M140 80L173 101L212 41',rust,9);
   stamp(47,137,1,()=>{
    ink('M4 0H395V75H4Z',milk);
    ink('M0 0H395V154H6Z',rust,13);
    stroke('M19 66L26 16L56 16M20 40H48M70 14Q49 125 99 17M147 17Q111 7 113 45T145 59M166 19L160 64M197 13L165 42L195 64M224 17L238 37L262 13M239 35L230 66M294 19C263 9 252 67 276 65Q308 64 294 19M315 15Q289 108 340 17M356 64L362 17Q405 17 358 41L381 65',black,9);
    slash('M118 80L65 84L53 138L112 134M59 112L101 106M152 80Q114 193 200 74M237 83L222 134L273 132M283 137L324 74L339 136M300 117L340 113',rust,14);
   },-.153);
   run(121,273,64,rust,4);fleck(397,163,46,rust,61);
 }
 function credit(){
   const d='M256 286C217 237 54 178 116 78Q161 7 246 95C331 -5 448 74 385 159Q336 216 256 286Z';
   ink(d,'#841739');stroke(d,pink,11);
   ink('M249 87L220 149L268 145L243 210L310 127L266 126L295 73',black);
   stroke('M63 156L119 154L139 118L157 191L180 156L224 153M288 149L329 144L350 105L371 170L390 141L452 135',sky,7);
   run(147,182,62,pink,4);run(354,184,51,pink,2);
   stamp(39,249,1,()=>{
    slash('M56 0C15 -29 -6 66 39 58Q68 50 56 0M72 59L82 0Q147 5 77 31L109 60M171 1Q136 -9 133 32T169 52L176 28L151 34M190 57L225 -3L231 57M202 38H234M289 0C248 -17 235 26 267 31S281 73 241 55M298 56L312 -2L327 44L357 -7L345 56M416 0C373 -18 358 21 388 26S402 64 360 54',milk,9);
   },-.081);
   stamp(99,307,.93,()=>slash('M42 1C6 -9 -7 49 23 46Q50 44 42 1M55 46L67 1L86 42L102 0M159 3C124 -9 109 63 151 43M166 46L175 1Q222 1 174 26L195 46M241 0L216 1L207 46L237 45M211 24H232M261 1L252 44Q309 41 261 1M301 1L293 43M316 0H356M336 1L326 45',sky,7),-.061);
 }
 function memory(){
   // Grey-market memory implant with a thumbnail of its previous life.
   stamp(162,27,1,()=>{
    for(let i=0;i<6;i++)for(const z of [0,1]){
     ink('M'+(22+26*i)+' '+(z?187:9)+'v21M'+(z?169:-18)+' '+(39+25*i)+'h29',gold,10);
    }
    ink('M2 24L150 24L177 52V188H2Z',teal);ink('M2 24L150 24L177 52V188H2Z',milk,6);
    dot(84,97,49,gold);ink('M12 148L58 86L84 122L105 94L165 154Z',black);
    ink('M28 158H146M67 171H120',sky,4);dot(21,45,7,black);
   },.08);
   stamp(50,239,1,()=>{
    slash('M29 3C7 -9 -14 52 17 46Q36 48 29 3M41 45L51 4L69 40L81 4M117 1H95L88 47L112 45M92 24H108M172 4C143 -12 124 58 166 45M177 46L201 1L205 45M183 29L210 27M219 47L226 2Q272 0 225 25L248 43M292 1H264L256 44L283 41M261 22H281M299 47L307 1H330M302 22H324M346 4Q325 88 372 0M393 1L384 42H410',milk,6);
    slash('M106 63C69 45 57 126 91 113Q116 107 106 63M130 59L134 111L156 78L162 110L188 59M193 109L206 58L226 106L243 57M290 59L259 61L246 108H280M254 84H278M300 111L313 58Q382 56 310 86L344 110',gold,9);
   },-.034);
   stamp(362,139,.84,knot,-.2);run(217,222,42,teal);
 }

 function rat(){
   // The parasite is stealing power from a dead charger.
   stroke('M160 174C-19 195 73 376 243 297Q410 214 408 305',pink,11);
   ink('M382 292L430 276L441 308L392 326Z',milk);
   ink('M433 282l26 -10M440 297l26 -11',gold,8);
   ink('M92 244C109 139 206 77 313 104L448 211L385 231L261 236L296 259L106 272Z',black);
   stroke('M107 227Q162 79 313 104L447 212L390 224L333 220L367 251L340 259M203 186Q254 204 194 246L261 246',milk,11);
   ink('M274 131Q221 70 272 53T321 114',milk,13);
   dot(283,91,22,pink);dot(352,164,23,acid);dot(356,164,10,black);
   ink('M359 205l87 -42M366 213l104 -9M358 222l96 19',milk,4);
   ink('M175 184l52 -56l-10 31l40 -1l-66 66l16 -42Z',acid);
   run(137,252,65,milk);stamp(75,69,.81,knot,-.3);
 }
 function hush(){
   ink('M100 103L136 36L379 59L411 222L318 325L175 293L105 179Z',lilac);
   ink('M92 102L400 86L402 155L108 171Z',black);
   for(const x of [186,316]){dot(x,131,28,sky);dot(x,131,16,black);}
   stroke('M250 157L222 199L261 204M131 223Q223 276 369 227',black,12);
   for(let i=0;i<7;i++)slash('M'+(146+31*i)+' '+(210+Math.sin(i*.48)*19)+'l17 53',rust,6);
   stamp(174,78,1,()=>slash('M0 0L13 -41L34 -6L47 -46M66 -45L58 1Q118 -7 66 -45M108 -4L136 -50L144 -3M118 -17L148 -22',chalk,6),.026);
   fleck(375,119,53,black,120);stamp(359,294,.91,split);
 }
 function key(){
   // An open padlock with wings, signed by the needle painter.
   for(const f of [1,-1]){
    g.save();g.translate(256,180);g.scale(f,1);
    ink('M58 20Q96 -85 212 -127Q216 -67 146 -28L195 -37Q173 -3 130 13L167 16Q136 50 64 62Z',sky);
    ink('M70 20L172 -78M81 38L136 1',teal,10);g.restore();
   }
   stroke('M206 166L196 100Q197 17 290 57L313 87',milk,17);
   ink('M165 150L329 131L350 293L184 306Z',gold);dot(254,203,31,black);
   ink('M246 219L232 273L282 271L267 216',black);
   run(213,296,49,gold,5);stamp(340,277,.91,knot);
 }
 function crow(){
   stroke('M70 295L448 252',pink,9);
   ink('M93 211L52 89L202 173Q218 38 354 72L454 134L339 146L314 223L247 256L70 258L170 216Z',black);
   stroke('M92 191L60 91L203 174Q229 48 351 74L448 133L341 144M276 234L291 264M219 234L223 276',lilac,9);
   dot(319,108,14,pink);ink('M134 233L212 184L279 186L221 224Z',sky);
   ink('M247 132l25 -37M272 139l16 -26M369 88l43 -34M401 102l50 -16',gold,6);
   stamp(134,286,.65,knot,.13);fleck(116,174,55,lilac,70);
 }
 function pills(){
   function cap(){
    ink('M-119 -54H112A54 54 0 0 1 112 54H-119A54 54 0 0 1 -119 -54Z',milk);
    ink('M8 -54H112A54 54 0 0 1 112 54H8Z',pink);
    ink('M-115 7l22 -24l24 20l21 -22M58 -19l43 42M57 21l45 -43',black,12);
   }
   stamp(257,211,1.08,cap,-.46);
   g.save();g.translate(218,71);g.rotate(-.17);g.scale(1,.25);
   ink('M135 0A135 135 0 1 0 -135 0A135 135 0 1 0 135 0',gold,17);g.restore();
   fleck(389,216,61,pink,55);run(356,213,95,pink,4);run(368,202,63,pink);
   stamp(88,146,.76,split,-.31);
 }
 function rentEye(){
   // Cash dripping from a street lens.
   ink('M55 151L182 49L379 68L460 172L326 224L158 217Z',acid);
   dot(259,142,77,black);dot(258,144,52,jade);
   stroke('M283 110C226 86 209 136 254 146S283 202 222 174M264 84L246 207',black,10);
   for(const [x,l] of [[157,93],[187,41],[214,75],[321,118],[346,63]])run(x,211,l,acid,5);
   ink('M84 84l-29 -31M132 60l-12 -30M399 82l46 -29',acid,9);
   stamp(386,251,.84,knot);
 }
 function unplug(){
   for(const [x,y,r,c] of [[145,133,-.61,gold],[354,233,2.55,sky]]){
    stamp(x,y,1,()=>{
     ink('M-55 -71H56V7L15 32H-18L-55 0Z',c);
     ink('M-30 -65v-44M28 -65v-44M0 5L0 55Q4 93 59 76T144 65',c,14);
     dot(-18,-34,8,black);dot(20,-34,10,black);
    },r);
   }
   slash('M250 42L184 185L244 169L209 327L330 136L269 160L309 37Z',pink,9);
   stamp(383,66,.75,split);
 }
 function ghost(){
   // Incomplete surveillance silhouette and a missing data row.
   ink('M122 296L129 138C138 -6 350 7 372 140L392 296L321 263L271 315L210 261L162 314Z',milk);
   for(const x of [209,303]){dot(x,133,24,black,1,37);dot(x+4,123,9,jade);}
   for(const [x,y,l] of [[63,171,210],[222,189,211],[99,202,360],[74,227,116],[286,232,127]])ink('M'+x+' '+y+'h'+l,teal,12);
   stroke('M120 316L398 45',rust,16);run(177,267,75,rust,4);stamp(389,285,.73,split,.12);
 }
 function halo(){
   dot(248,168,126,gold);dot(248,168,106,black);
   ink('M178 110l49 42M220 104l-45 54M272 132l50 -11M168 184Q241 284 332 176',gold,15);
   stroke('M256 89L237 157L271 151L243 234',pink,9);
   for(let i=0;i<4;i++)run(201+i*34,278,between(24,77),gold,3);
   fleck(115,143,44,gold,80);stamp(357,228,.73,split);
 }
 function moth(){
   for(const sign of [-1,1]){
    g.save();g.translate(256,184);g.scale(sign,1);
    ink('M6 -7Q102 -117 209 -127Q193 -6 108 3Q212 33 139 127Q47 112 16 38Z',lilac);
    ink('M38 -5L164 -94L130 -38L149 -23L96 -24M54 43L133 91',black,9);
    dot(112,56,32,black);dot(114,56,19,pink);dot(112,56,10,black);
    ink('M4 -52Q10 -93 84 -124',milk,6);g.restore();
   }
   ink('M234 121H271L287 209L254 277L226 205Z',teal);
   for(let j=0;j<5;j++)ink('M238 '+(146+j*19)+'l32 -5',milk,6);
   stamp(332,295,.65,knot);run(155,289,43,lilac);
 }

 function barcode(){
   // A district skyline read as a price tag.
   ink('M63 129V73H126M365 73H448V134M64 259V303H131M389 302H446V253',chalk,10);
   for(let i=0;i<31;i++){
    const x=92+i*11,y=between(105,173);
    ink('M'+x+' '+y+'V267',i%3?milk:jade,between(3,10));
    if(i%7===3)ink('M'+x+' '+y+'v-41',milk,3);
   }
   stroke('M44 235L471 127',pink,16);stroke('M83 214L421 190',rust,5);
   run(150,209,121,rust,4);run(321,170,131,rust,2);stamp(295,285,.82,split);
 }
 function tape(){
   ink('M82 82L403 50L433 263L109 302Z',pink);ink('M112 114L383 84L399 188L124 217Z',milk);
   for(const [x,y] of [[181,162],[332,144]]){dot(x,y,39,black);dot(x,y,24,teal);dot(x,y,9,black);}
   stroke('M179 150L338 133M193 181L375 157M124 308C188 389 212 246 317 271Q442 342 477 239',black,15);
   stroke('M132 314C186 390 214 263 311 277Q456 345 471 247',gold,6);
   ink('M153 263L173 228L346 205L393 243Z',black);
   stamp(396,289,.84,knot);
 }
 function turbine(){
   // Stolen halo around a turbine, from the same hand as the capsule.
   dot(253,185,139,sky);dot(253,185,124,black);dot(253,185,39,sky);
   for(let i=0;i<9;i++)stamp(253,185,1,()=>ink('M0 -43Q4 -76 24 -114L61 -98L20 -39Z',milk),i*2*Math.PI/9);
   ink('M134 140L57 61L95 174L30 154L132 249M370 133L448 44L417 171L487 145L368 244',gold,10);
   run(299,312,43,sky,4);stamp(366,267,.81,knot);
 }
 function glitch(){
   // A shattered porcelain rabbit with a display in place of its face.
   ink('M170 163Q64 61 135 36Q186 27 229 143L297 139Q387 1 435 81L341 162Q408 299 249 328Q73 310 170 163Z',milk);
   ink('M152 66L204 145M306 146L399 83',pink,17);
   ink('M136 210L360 175L351 246L141 264Z',black);
   ink('M165 229l47 -5M260 203l35 33M257 238l42 -41',acid,12);
   ink('M222 270l21 11l17 -14M242 282L228 302M242 282l12 14',black,6);
   for(let i=0;i<9;i++)ink('M'+between(32,155)+' '+between(180,245)+'h'+between(71,135),teal,between(2,9));
   stamp(335,282,.71,knot);
 }

 const pieces={watch,cat,koi,product,nullTag,camera,town,bones,tally,code,obey,war,ram,air,eula,credit,memory,rat,hush,key,crow,pills,rentEye,unplug,ghost,halo,moth,barcode,tape,turbine,glitch};
 // Distort whole painted layers with multi-scale noise. Coarse erosion, vertical
 // runoff and granular pinholes are independent of the wall texture at runtime.
 function noise(w,h,sx,sy=sx){
   const stride=Math.ceil(w/sx)+2;
   const grid=Float32Array.from({length:stride*(Math.ceil(h/sy)+2)},()=>rand()-.5);
   return (x,y)=>{
     const u=x/sx,v=y/sy,i=Math.floor(u)+stride*Math.floor(v),a=u%1,b=v%1;
     return (grid[i]*(1-a)+grid[i+1]*a)*(1-b)+(grid[i+stride]*(1-a)+grid[i+stride+1]*a)*b;
   };
 }
 for(const [id,x,y,w,h,age] of tiles){
   seed=Array.from(id).reduce((k,c)=>Math.imul(31,k)+c.charCodeAt(0),197);
   g=paper(w,h);pieces[id]();
   const sprayed=paper(w,h);
   sprayed.filter='blur(5px)';sprayed.globalAlpha=.45;sprayed.drawImage(g.canvas,0,0);
   sprayed.filter='none';sprayed.globalAlpha=1;sprayed.drawImage(g.canvas,0,0);
   const src=sprayed.getImageData(0,0,w,h).data,im=out.createImageData(w,h);
   const dx=noise(w,h,22),dy=noise(w,h,18),grain=noise(w,h,3),wash=noise(w,h,49),chip=noise(w,h,8),stain=noise(w,h,4,92);
   for(let j=9;j<h-9;j++)for(let i=9;i<w-9;i++){
     const k=(i+j*w)*4,p=grain(i,j),q=chip(i,j),dust=rand();
     const u=Math.round(i+dx(i,j)*5+p*2+dust-.5),v=Math.round(j+dy(i,j)*4+q*2+rand()-.5);
     const s=(u+v*w)*4;
     if(!src[s+3])continue;
     const wear=wash(i,j)*.52+q*.43+p*.36+stain(i,j)*.19;
     const fade=Math.min(1,(Math.min(i,j,w-i,h-j)-9)/13);
     let coverage=1-age*.42+wear*.58-dust*.18;
     if(wear+dust*.24<age*.33-.34)coverage*=rand()*.24;
     if(src[s+3]<70)coverage*=rand()**2*2;
     for(let n=0;n<3;n++)im.data[k+n]=src[s+n]*(1+p*.18+q*.1);
     // Quantize dry pigment coverage before WebP's lossless alpha pass.
     im.data[k+3]=Math.round(src[s+3]*coverage*fade/36.43)*36.43;
   }
   out.putImageData(im,x,y);
 }
 return out.canvas.toDataURL('image/webp',.78).split(',')[1];
}
(async()=>{
 const extra=process.argv.includes('--lanes');
 const {tiles,width,height}=extra?sideArt:alleyPaint;
 for(const [i,[id,x,y,w,h]] of tiles.entries()){
   assert.ok(x>=0&&x+w<=width&&y>=0&&y+h<=height,id);
   for(const [,u,v,a,b] of tiles.slice(0,i))assert.ok(u+a<=x||x+w<=u||v+b<=y||y+h<=v,id);
 }
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-gpu']});
 try{
   const page=await browser.newPage();
   const encoded=await page.evaluate(render,{tiles,width,height});
   // Check the decoded atlas too. Every tile must retain a transparent
   // perimeter, solid strokes and partial coverage after compression.
   const bad=await page.evaluate(async({encoded,tiles,width,height})=>{
     const img=new Image();
     img.src='data:image/webp;base64,'+encoded;
     await img.decode();
     const canvas=document.createElement('canvas');
     canvas.width=width;canvas.height=height;
     const ctx=canvas.getContext('2d',{willReadFrequently:true});
     ctx.drawImage(img,0,0);
     return tiles.filter(([,x,y,w,h])=>{
       const data=ctx.getImageData(x,y,w,h).data;
       let partial=0,solid=0;
       for(let i=0;i<w*h;i++){
         const alpha=data[i*4+3],u=i%w,v=Math.floor(i/w);
         if(alpha&&Math.min(u,v,w-1-u,h-1-v)<8)return true;
         if(alpha>0&&alpha<145)partial++;
         if(alpha>145)solid++;
       }
       return partial<100||solid<100;
     });
   },{encoded,tiles,width,height});
   assert.deepEqual(bad,[],'missing pigment or insufficient atlas gutter');
   const image=Buffer.from(encoded,'base64');
   assert.equal(image.toString('ascii',8,12),'WEBP');
   fs.mkdirSync('work/fidelity',{recursive:true});
   fs.writeFileSync('work/fidelity/'+(extra?'lanes':'paint')+'.webp',image);
   console.log(tiles.length,'pieces,',width,height,image.length,'bytes');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
