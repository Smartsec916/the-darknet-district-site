/* Compare public storefronts at equal viewports. Direct API and identity are local fixtures. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const root = path.join(__dirname,'..');
const catalog = JSON.parse(fs.readFileSync(path.join(root,'commerce-catalog.json')));
const output = process.env.COMMERCE_CAPTURES || path.join(root,'docs','commerce','captures');
const direct = process.argv.includes('--direct');
const publicSite = 'https://thedarknetdistrict.com';
(async () => {
  fs.mkdirSync(output,{recursive:true});
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'msedge',headless:true});
  try {
    for (const [size,width,height] of [['desktop',1440,960],['mobile',390,844]]) {
      const ctx = await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      const errors = [], shopify = [], edits = [];
      page.on('pageerror',e=>errors.push(e.message));
      if (direct) {
        await ctx.route('**/*',async route=>{
          const u = new URL(route.request().url());
          if (u.pathname.startsWith('/api/commerce/')) {
            const endpoint = u.pathname.split('/').pop();
            if (route.request().method()==='OPTIONS') return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS'}});
            if (endpoint==='products') edits.push(route.request().postDataJSON());
            const body = endpoint==='admin' ? {products:catalog,orders:[]} : endpoint==='products' ? {product:edits.at(-1)} : endpoint==='catalog' ? {products:catalog,countries:['US'],mode:'test'} :
              endpoint==='quote' ? {shipping:{name:'Standard',price:499,minDays:3,maxDays:7}} :
              endpoint==='orders' ? {orders:[]} : {error:'Provider calls disabled in browser test'};
            return route.fulfill({json:body,status:body.error?400:200,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}});
          }
          if (u.hostname===new URL(publicSite).hostname) {
            if (['/admin/merchandise.html','/admin/merchandise.js','/admin/studio.css'].includes(u.pathname)) return route.fulfill({path:path.join(root,u.pathname.slice(1))});
            if (u.pathname==='/firebase-auth.js') return route.fulfill({contentType:'application/javascript',body:
              'export const auth={authStateReady:async()=>{},currentUser:{getIdToken:async()=>"fixture"}}; export const provider={},signInWithPopup=async()=>{};'});
            if (/^\/(store-(apparel|apps)\.html|commerce-[a-z-]+\.js|commerce\.css|commerce-images\/[a-z0-9.-]+)$/.test(u.pathname))
              return route.fulfill({path:path.join(root,u.pathname.slice(1))});
          }
          if (u.hostname.includes('shopify')) shopify.push(u.hostname);
          return route.continue();
        });
      }
      const run = direct?'after':'before';
      for (const pageId of ['apparel','apps']) {
        await page.goto(publicSite+'/store-'+pageId+'.html'+(direct?'?commerce=direct':''),{waitUntil:'domcontentloaded',timeout:60000});
        if (direct) await page.getByRole('button',{name:'Add to cart',exact:true}).first().waitFor();
        else {
          const frame = page.frameLocator(pageId==='apps'?'#blackbook-buy iframe':'.product-cell iframe').first();
          await frame.locator('button').first().waitFor({timeout:45000});
        }
        await page.waitForFunction(() => {const img=document.querySelector('#affiliate-image');return !img || (img.complete && img.naturalWidth > 0);});
        await page.evaluate(() => Promise.all([...document.images].filter(i=>i.src && i.loading!=='lazy').map(i=>i.decode().catch(()=>{}))));
        await page.waitForTimeout(1300);
        await page.screenshot({path:path.join(output,run+'-'+pageId+'-'+size+'.png'),animations:'disabled'});
        if (direct && pageId==='apparel') {
          assert.equal(await page.locator('.direct-card').count(),6);
          await page.getByRole('button',{name:'Stickers',exact:true}).click();
          assert.equal(await page.locator('.product-cell:visible').count(),2);
          await page.getByRole('button',{name:'All',exact:true}).click();
          await page.getByRole('button',{name:'Add to cart'}).first().click();
          await page.locator('dialog input[type=number]').fill('2');
          await page.locator('dialog input[type=number]').dispatchEvent('change');
          await page.getByRole('button',{name:'Close',exact:true}).click();
        }
        if (direct && pageId==='apps') {
          await page.getByRole('button',{name:'Add to cart'}).click();
          assert.equal(await page.locator('dialog input[type=number]').count(),2);
          for(const [name,value] of Object.entries({name:'Test Buyer',address1:'1 Test St',city:'Sacramento',state_code:'CA',zip:'95814'}))
            await page.locator('input[name="'+name+'"]').fill(value);
          await page.getByRole('button',{name:'Review shipping'}).click();
          await page.getByText(/Standard · \$4.99/).waitFor();
          await page.screenshot({path:path.join(output,'mixed-cart-'+size+'.png'),animations:'disabled'});
          await page.getByRole('button',{name:'Remove',exact:true}).first().click();
          assert.equal(await page.getByRole('button',{name:'Review shipping'}).count(),0);
        }
      }
      if(direct) {
        await page.goto(publicSite+'/admin/merchandise.html');
        await page.getByRole('button',{name:'Open merchandise administration'}).click();
        await page.getByRole('button',{name:catalog[0].name,exact:true}).click();
        await page.getByLabel('Retail price (cents)').first().fill('3050');
        await page.getByRole('button',{name:'Save product',exact:true}).click();
        await page.getByText('Product saved.',{exact:true}).waitFor();
        assert.equal(edits[0].variants[0].price,3050);
        assert.deepEqual(shopify,[]);assert.deepEqual(errors,[]);
      }
      await ctx.close();
      console.log(run,size,'passed');
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
