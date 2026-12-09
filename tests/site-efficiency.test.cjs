// Regressions for the website efficiency pass of 9 Dec 2026 (the owner: "make my site more efficient"). They pin what was made cheaper without
// changing what a visitor sees: the store pages load small copies of their product photos, lazily and with their place reserved; the originals
// stay in the repository; scripts no longer block the first paint; the HUD does its style work once a frame; off-screen product cards rest.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(ROOT,file),'utf8'),has=file=>fs.existsSync(path.join(ROOT,file));
const B=require('../tools/assets/build-pages.cjs');
// The store pages whose product photos are local files. How many products they list and how wide they draw them is the owner's to change:
// the tests read both from the page.
const STORE=['store-survival.html','store-neurohackers.html'];
const drawnWidth=tag=>Number((tag.match(/max-width:\s*(\d+)px/)||[])[1]);
const attr=(tag,name)=>(tag.match(new RegExp('\\s'+name+'="([^"]*)"'))||[])[1];
const productPhotos=page=>[...read(page).matchAll(/<img\b[^>]*>/g)].map(m=>m[0]).filter(tag=>(attr(tag,'src')||'').startsWith('attached_assets/'));
// Width and height of a WebP file from its header (lossy VP8, lossless VP8L or extended VP8X).
function webpSize(file){
 const b=fs.readFileSync(path.join(ROOT,file));assert.equal(b.toString('latin1',0,4)+b.toString('latin1',8,12),'RIFFWEBP',file);
 const kind=b.toString('latin1',12,16);
 if(kind==='VP8 ')return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];
 if(kind==='VP8L'){const n=b.readUInt32LE(21);return [(n&0x3fff)+1,((n>>>14)&0x3fff)+1];}
 if(kind==='VP8X')return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];
 assert.fail(file+' is not a WebP this test can read');
}

test('the store pages show small copies of their product photos: each exists, is sharp at twice the drawn width and far smaller than its original',()=>{
 let small=0,full=0;
 for(const page of STORE){
  const tags=productPhotos(page);assert(tags.length>0,page+' lists its products');
  for(const tag of tags){
   const src=attr(tag,'src');assert.match(src,/^attached_assets\/thumbs\/[^/]+\.webp$/,page+' loads the full-size '+src+': run python3 tools/site-thumbnails.py');assert(has(src),src+' exists');
   const [w,h]=webpSize(src),drawn=drawnWidth(tag);assert(drawn>0,page+': '+src+' has its drawn width (inline max-width)');
   // twice the drawn width keeps it sharp on 2x screens; much more than that is bytes nobody sees (run tools/site-thumbnails.py after changing the width)
   assert(w>=2*drawn&&w<=2*drawn+8,src+' is '+w+' px wide for a photo drawn '+drawn+' px wide');
   assert.equal(attr(tag,'width'),String(w),src+' width');assert.equal(attr(tag,'height'),String(h),src+' height');
   const original=src.replace('thumbs/','').replace(/\.webp$/,'.jpg');assert(has(original),original+' stays in the repository');
   const bytes=fs.statSync(path.join(ROOT,src)).size,was=fs.statSync(path.join(ROOT,original)).size;assert(bytes<was,src+' is not smaller than its original');
   small+=bytes;full+=was;
  }
 }
 assert(small<full/4,'the small copies total '+small+' bytes against '+full+' for the originals');
});

test('product photos keep their place while they load and only the first row loads with the page',()=>{
 for(const page of STORE){
  const tags=productPhotos(page),html=read(page);
  tags.forEach((tag,i)=>{
   assert.match(tag,/\sdecoding="async"/,page+' photo '+i);assert.match(tag,/\swidth="\d+"\sheight="\d+"/,page+' photo '+i);
   // the first row is in the first screen and loads at once; everything further down waits until it is near the screen
   if(i>=2)assert.equal(attr(tag,'loading'),'lazy',page+' photo '+i);
  });
  // The attributes reserve the photo's shape; this rule keeps the drawn height following that shape. Without it every photo would be drawn at its
  // attribute height (400 or 600 px, cut to the 320 px storefront.css allows).
  assert.match(html,/\.product-card img \{[^}]*height: auto;/,page+' keeps the height automatic');
 }
 // Neurohackers photos stretch to the card (narrower than 300 px on a phone); a fixed attribute width would push them out of the card there.
 assert.match(read('store-neurohackers.html'),/\.product-card img \{[^}]*width: auto;/);
});

test('the full-size product photos are kept but not published, and their small copies are',()=>{
 for(const page of STORE)for(const tag of productPhotos(page)){
  const src=attr(tag,'src'),original=src.replace('thumbs/','').replace(/\.webp$/,'.jpg');
  assert(B.publishable(src),src+' is published');assert(B.UNSHIPPED.has(original)&&!B.publishable(original),original+' is not published');
 }
 // pictures the pages still load at full size stay published
 for(const f of ['attached_assets/Flipper_Zero.jpg','attached_assets/cyberpunk_game.jpg','attached_assets/top.webp'])assert(B.publishable(f),f);
 assert(has('tools/site-thumbnails.py'),'the script that makes the small copies');
});

test('the shared site script does not hold up the first paint, and pages ask for one copy of each shared script',()=>{
 assert.match(read('store-survival.html'),/<script src="script\.js" defer><\/script>/);
 // script.js must not be needed before the page is read: it wires itself up on DOMContentLoaded, and the Hak5 loader looks its grid up when it runs
 const src=read('script.js');assert.match(src,/document\.addEventListener\('DOMContentLoaded'/);assert.match(src,/if \(!grid\) return;/);
 for(const page of fs.readdirSync(ROOT).filter(f=>f.endsWith('.html'))){
  const html=read(page);
  assert(!/<script[^>]*\ssrc="(?:\.\/)?(?:hud|script|storefront|iris-widget)\.js\?/.test(html),page+' asks for a shared script under a second address');
 }
 const home=read('index.html');
 assert(!/rel="preload"[^>]*script\.js/.test(home),'no preload for a script the end of the page loads anyway');
 assert(!/rel="(?:preconnect|dns-prefetch)" href="https:\/\/thedarknetdistrict\.com"/.test(home),'no connection hint to the site itself');
 for(const host of ['https://www.googletagmanager.com','https://www.gstatic.com']){
  assert(home.includes('<link rel="preconnect" href="'+host+'"'),'connection hint for '+host);
  assert(home.includes('src="'+host+'/'),host+' is a host the homepage really loads from');
 }
});

test('the HUD writes only what changed, reads no layout inside its frame loop, and cannot stretch the page',()=>{
 const js=read('hud.js'),css=read('hud.css');
 const loop=js.slice(js.indexOf('function loop(now)'),js.indexOf('function requestDraw()')),render=js.slice(js.indexOf('function render(scroll)'),js.indexOf('// Sum of slow'));
 assert(loop.length>200&&render.length>200);
 for(const part of [loop,render]){
  assert(!/window\.(scrollY|innerHeight|innerWidth)|getBoundingClientRect|getComputedStyle|offset(Height|Width)/.test(part),'a layout read inside the frame loop');
  assert(!/\.style\.setProperty|\.textContent\s*=/.test(part),'a write that does not go through setVar/setText');
 }
 assert(!/body\.style\.setProperty/.test(js),'a variable on <body> re-styles the whole page; the visor variables live on the visor layer');
 assert(loop.indexOf('setVar(tapes')<loop.indexOf('render(scroll)')&&render.lastIndexOf('setVar(')<render.indexOf('drawTape('),'style writes come before the canvases are drawn');
 // what the visitor sees is still computed and drawn on every frame
 assert.match(render,/tapeViews\.forEach\(\(view\) => drawTape\(view, center \+ tickDrift, docHeight\)\)/);
 for(const name of ['--tdnd-hud-sway-x','--tdnd-hud-sway-y','--tdnd-hud-sway-r','--tdnd-hud-pov-x','--tdnd-hud-pov-y','--tdnd-hud-scroll-offset']){assert(js.includes('"'+name+'"'),name);assert(css.includes('var('+name),name+' is used by hud.css');}
 // the scan overlay slides 2% past the end of the page; clipped to the layer it no longer adds blank page that hud.js then measured and kept
 const layer=css.slice(css.indexOf('body[data-hud="immersive"] .tdnd-hud-layer {'));assert.match(layer.slice(0,layer.indexOf('}')),/overflow:\s*clip;/);
});

test('off-screen product cards rest, on-screen ones keep their animations, and the unseen button animation is off',()=>{
 const js=read('script.js'),css=read('style.css');
 assert.match(js,/new IntersectionObserver\(/);assert.match(js,/animation\.pause\(\)/);
 // a released animation gets its own start time back, so it is exactly where it would have been
 assert.match(js,/held\.set\(animation, animation\.startTime\);/);assert.match(js,/animation\.startTime = held\.get\(animation\);/);
 assert.match(js,/iterations === Infinity/,'only endless animations are held; one-shot effects always finish');
 // the visible title glow is untouched
 assert.match(css,/\.product-card h3 \{[^}]*animation: textPulse 2s infinite;/);assert.match(css,/@keyframes textPulse/);
 // the gradient still runs wherever it shows; it is off only where storefront.css paints the button a solid colour with !important
 assert.match(css,/\.button, \.buy-button \{[^}]*animation: gradient 3s ease infinite;/);
 assert.match(css,/body\.storefront \.product-card \.button,\s*body\.storefront \.product-card \.buy-button,\s*body\.directory-panels \.button \{\s*animation: none;\s*\}/);
 const store=read('storefront.css');
 assert.match(store,/body\.storefront \.product-card \.button,body\.storefront \.product-card \.buy-button[^{]*\{[^}]*background:var\(--store-purchase\)!important/);
 assert.match(store,/body\.directory-panels \.button[^{]*\{[^}]*background:var\(--store-purchase\)!important/);
});
