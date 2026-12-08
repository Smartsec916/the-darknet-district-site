// The owner, 8 Dec 2026: "all banners should be on all pages that banners are on". Every page with the rotating affiliate banner (root and static copies)
// carries the same set of banners, each with an image that exists. (Electronics had lost the Flipper Zero banner.)
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('every page with the rotating affiliate banner shows the same banners, and their images exist',()=>{
 const pages=[];for(const dir of ['.','static'])for(const f of fs.readdirSync(dir))if(f.endsWith('.html')){const p=path.join(dir,f),s=fs.readFileSync(p,'utf8');if(s.includes('id="affiliate-banner"'))pages.push([p,s]);}
 assert.ok(pages.length>=14,'the seven store pages, root and static');
 const sets=pages.map(([p,s])=>{const list=[...s.matchAll(/image\s*:\s*["']([^"']+)["']\s*,\s*link\s*:\s*["']([^"']+)["']/g)].map(m=>({image:m[1],link:m[2]}));
  for(const b of list)assert.ok(fs.existsSync(path.join(path.dirname(p),b.image.replace(/^\//,''))),p+': missing '+b.image);
  return [p,list.map(b=>b.link).sort().join(' | ')];});
 for(const [p,links] of sets)assert.equal(links,sets[0][1],p+' has a different set of banners');
});
