'use strict';
/* Pages that worked from the repository but not from the published site (9 Dec 2026 audit).
   The site is what tools/assets/build-pages.cjs publishes: no folder starting with "_" or ".", and files listed in
   void-runner/asset-manifest.json but absent from the repository are on the asset host only. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const R=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(R,f),'utf8');
const {publishable}=require('../tools/assets/build-pages.cjs'),manifest=require('../void-runner/asset-manifest.json');
const tracked=new Set(execFileSync('git',['ls-files','-z'],{cwd:R,encoding:'utf8',maxBuffer:1<<28}).split('\0').filter(Boolean));
const published=[...tracked].filter(publishable),pages=published.filter(f=>f.endsWith('.html'));
const local=ref=>ref&&!/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref);
// A page's reference as a repository path, as the browser resolves it.
function target(page,ref){
 let file=decodeURIComponent(ref.split('#')[0].split('?')[0]);
 file=file.startsWith('/')?file.slice(1):path.posix.join(path.posix.dirname(page),file);
 return path.posix.normalize(file);
}
const plain=html=>html.replace(/<!--[\s\S]*?-->/g,'');

test('every script and stylesheet a published page loads from the site is itself published',()=>{
 const missing=[];
 for(const page of pages){
  const html=plain(read(page)),refs=[];
  for(const m of html.matchAll(/<script\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi))refs.push(m[1]);
  for(const m of html.matchAll(/<link\b[^>]*>/gi))if(/\brel\s*=\s*["']?stylesheet/i.test(m[0])){const h=/\bhref\s*=\s*["']([^"']+)["']/i.exec(m[0]);if(h)refs.push(h[1]);}
  for(const ref of refs.filter(local)){const file=target(page,ref);if(!tracked.has(file)||!publishable(file))missing.push(page+' loads '+ref);}
 }
 assert.deepEqual(missing,[]);
});

test('a page never points straight at a file that is on the asset host only; it asks asset-url.js for the address',()=>{
 const remoteOnly=new Set(Object.keys(manifest).filter(f=>!tracked.has(f))),direct=[];
 assert.ok(remoteOnly.has('blackout-protocol/assets/shop_addmen.webp'));
 for(const file of published.filter(f=>/\.(html|css)$/.test(f))){
  const text=file.endsWith('.html')?plain(read(file)):read(file).replace(/\/\*[\s\S]*?\*\//g,''),refs=[];
  for(const m of text.matchAll(/\b(?:src|href|poster)\s*=\s*["']([^"']+)["']/gi))refs.push(m[1]);
  for(const m of text.matchAll(/(?<![\w-])url\(\s*["']?([^"')]+)["']?\s*\)/gi))refs.push(m[1]);
  for(const ref of refs.filter(local))if(remoteOnly.has(target(file,ref)))direct.push(file+' -> '+ref);
 }
 assert.deepEqual(direct,[]);
 for(const [page,image] of [['shop1','shop_addmen'],['shop2','shop_addmen'],['shop3','shop_addmen'],['game-over','03_bg_far'],['complete','security_bg_far'],['leaderboard','security_bg_far']]){
  const html=read('blackout-protocol/'+page+'.html');
  assert.ok(html.includes("from '../void-runner/asset-url.js'")&&html.includes("assetUrl('assets/"+image+".webp')"),page+' resolves '+image);
 }
});

test('the Developer Studio page loads its game scripts in an order that runs',()=>{
 const html=read('admin/studio.html'),context=vm.createContext({console});context.globalThis=context;context.window=context;
 const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>target('admin/studio.html',m[1]));
 assert.ok(scripts.length>=8);
 for(const file of scripts)vm.runInContext(read(file),context,{filename:file});
 for(const name of ['VoidIndustrial','VoidQuarters','VoidNeoChinatown','VoidBeginner'])assert.equal(typeof context[name],'object',name);
});

test('the 404 page works at any depth: every path in it starts at the site root',()=>{
 const html=plain(read('404.html')),relative=[];
 for(const m of html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi))if(local(m[1])&&!m[1].startsWith('/'))relative.push(m[1]);
 for(const m of html.matchAll(/(?<![\w-])url\(\s*["']?([^"')]+)["']?\s*\)/gi))if(local(m[1])&&!m[1].startsWith('/'))relative.push(m[1]);
 assert.deepEqual(relative,[]);
 for(const m of html.matchAll(/\b(?:src|href)\s*=\s*["'](\/[^"'#?]+)/gi))assert.ok(tracked.has(target('404.html',m[1])),m[1]+' exists');
});

test('a page that carries the Google Analytics tag lets it report: its policy allows the hosts the tag sends to',()=>{
 let tagged=0;
 for(const page of pages){
  const html=plain(read(page));
  if(!/<script\b[^>]*googletagmanager\.com\/gtag\/js/i.test(html))continue;
  tagged++;
  const policy=/http-equiv="Content-Security-Policy"\s+content="([^"]*)"/i.exec(html);
  if(!policy)continue;
  const connect=/connect-src([^;]*)/.exec(policy[1]);
  if(!connect||/(^|\s)\*(\s|$)/.test(connect[1]))continue;
  for(const host of ['https://*.google-analytics.com','https://*.analytics.google.com','https://*.googletagmanager.com'])assert.ok(connect[1].includes(host),page+' allows '+host);
 }
 assert.ok(tagged>=1);
});
