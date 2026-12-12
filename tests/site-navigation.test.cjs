const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const nav=require('../tools/site-navigation.cjs');
test('all generated primary and mirrored navigation headers match one source',()=>assert.deepEqual(nav.generate(true),[]));
test('main destinations omit self without renumbering; Sleeping Pod has only Home',()=>{for(const [id,label,file] of nav.destinations){const links=nav.linksFor(file);assert.equal(links.length,file==='sleeping_pod.html'?1:5);assert(!links.some(d=>d[2]===file));assert.deepEqual(links,nav.destinations.filter(d=>file==='sleeping_pod.html'?d[2]==='index.html':d[2]!==file));}});
test('all shared routes exist and SVG decoration stays out of the accessibility tree',()=>{for(const [, ,file] of nav.destinations)assert(fs.existsSync(path.resolve(__dirname,'..',file)));for(const file of nav.pages){const html=nav.render(file);assert.equal((html.match(/aria-label="Main navigation"/g)||[]).length,1);assert(!html.includes('aria-current'));assert.equal((html.match(/focusable="false"/g)||[]).length,nav.linksFor(file).length);}});
test('gameplay pages are not opted into website navigation',()=>{for(const file of ['void-runner.html','static/void-runner.html']){const html=fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');assert(!html.includes('district-nav'));assert(!html.includes('home-navigation.css'));}assert(!nav.pages.includes('void-runner.html'));});
test('shared styles remain mirrored and retain reduced-motion, focus and forced-color support',()=>{const css=fs.readFileSync(path.resolve(__dirname,'../home-navigation.css'),'utf8');assert.equal(css,fs.readFileSync(path.resolve(__dirname,'../static/home-navigation.css'),'utf8'));for(const rule of ['prefers-reduced-motion','focus-visible','forced-colors','district-nav--quiet'])assert(css.includes(rule));});

test('homepage support link is separate from the five navigation destinations',()=>{
  const target='https://www.paypal.com/donate/?hosted_button_id=LH8KWAZYLJVP6';
  for(const file of ['index.html','static/index.html']){
    const html=fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');
    const header=html.match(/<header class="home-masthead">([\s\S]*?)<\/header>/)?.[1];
    assert.ok(header,file+' has its homepage masthead');
    const support=header.match(/<a class="home-support"[^>]*>DONATE \/\/ SUPPORT<\/a>/g)||[];
    assert.equal(support.length,1);
    assert.ok(support[0].includes('href="'+target+'"'));
    assert.match(support[0],/target="_blank"/);
    assert.match(support[0],/rel="noopener noreferrer"/);
    const nav=header.match(/<nav class="district-nav"[\s\S]*?<\/nav>/)[0];
    assert.ok(!nav.includes(target));
    assert.equal((nav.match(/<li><a /g)||[]).length,5);
  }
});
