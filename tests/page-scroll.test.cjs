// Regressions for the pages that scrolled on into blank space after their last card (9 Dec 2026; the owner: "fix the scrolling into blank space on
// the store pages"). Three separate things made a page longer than its content, each measured in a browser before and after:
//  1. the Iris widget's rule on the root turned <body> into a screen-high box that scrolled inside the page (17 pages scrolled twice);
//  2. the HUD measured the page with its own visor layer in place, so the measurement could never get shorter;
//  3. the page scanlines are twice as tall as their section and hung past its end (seven pages).
// These pin the three fixes. They do not decide which pages have a HUD, a widget or scanlines.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(ROOT,file),'utf8');
const rule=(css,selector)=>{const at=css.indexOf(selector+' {');assert(at>=0,'no rule for '+selector);return css.slice(at,css.indexOf('}',at));};
const pages=fs.readdirSync(ROOT).filter(f=>f.endsWith('.html'));

test('a page with the Iris widget scrolls once: the body grows with its content instead of scrolling inside the page',()=>{
 const css=read('iris-widget.css');
 // the sideways protection the widget added stays, on the root and on the body
 assert.match(css,/html\.iris-widget-html,\s*body\.iris-widget-page\[data-hud="immersive"\] \{\s*max-width: 100%;\s*overflow-x: hidden;\s*\}/);
 // with that on the root, a body pinned to the screen height (style.css) is a scroll box of its own; it must be free to grow
 const pinned=read('style.css');assert.match(pinned,/\nbody \{\s*height: 100%;/,'style.css still pins the body to the screen height (if it no longer does, this fix can go)');
 const grow=css.slice(css.lastIndexOf('body.iris-widget-page[data-hud="immersive"] {'));const body=grow.slice(0,grow.indexOf('}'));
 assert.match(body,/height: auto;/);assert.match(body,/min-height: 100%;/);
 assert(css.lastIndexOf('height: auto;')>css.indexOf('overflow-x: hidden;'),'the growing body comes after the sideways rule');
});

test('the HUD measures the page without its own visor layer, so a page that got shorter is measured shorter',()=>{
 const js=read('hud.js');const fn=js.slice(js.indexOf('function measureDocumentHeight()'),js.indexOf('function remeasure()'));
 const flat=fn.indexOf('layer.style.height = "0px"'),min=fn.indexOf('layer.style.minHeight = "0px"'),reading=fn.indexOf('documentElement.scrollHeight'),back=fn.indexOf('layer.style.height = held');
 assert(flat>0&&min>0&&reading>0&&back>0,'the layer is folded flat for the reading and put back');
 assert(flat<reading&&min<reading&&reading<back,'folded before the reading, restored after it');
 assert(fn.indexOf('layer.style.minHeight = ""')>reading,'the minimum height comes back too');
 assert(!/display\s*=/.test(fn),'not display:none, which would restart the layer\'s animations');
 // hud.css gives the layer a minimum height of its own, which is why the minimum has to be lifted for the reading
 assert.match(rule(read('hud.css'),'body[data-hud="immersive"] .tdnd-hud-layer'),/min-height: 100%;/);
});

test('the page scanlines are cut off at the end of their section on every HUD page that has them',()=>{
 const box=rule(read('hud.css'),'body[data-hud="immersive"] .scanlines');
 assert.match(box,/position: absolute;/);assert.match(box,/inset: 0;/);assert.match(box,/overflow: clip;/);assert.match(box,/pointer-events: none;/);
 let found=0;
 for(const page of pages){const html=read(page);if(!/<div class="scanlines"/.test(html)||!/<body[^>]*data-hud="immersive"/.test(html))continue;found++;
  assert(/<link[^>]*href="(?:\.\/)?hud\.css/.test(html),page+' has page scanlines and the HUD but does not load hud.css');}
 assert(found>0,'no HUD page has scanlines any more: this rule and test can go');
});
