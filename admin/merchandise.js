import {api, el, money} from '../commerce-client.js';
const $ = id => document.getElementById(id);
const message = text => $('message').textContent = text;
let state;
function button(node, name, fn) {
  const b = el('button', name, node);
  b.onclick = async () => {
    b.disabled = true;
    try {await fn();} catch (e) {message(e.message);} finally {b.disabled = false;}
  };
  return b;
}
function field(node, title, obj, key, type = 'text') {
  const l = el('label', title + ' ', node);
  const f = el(type === 'textarea' ? 'textarea' : 'input', null, l);
  if (type !== 'textarea') f.type = type;
  if (type === 'checkbox') f.checked = !!obj[key]; else f.value = obj[key] ?? '';
  f.oninput = () => obj[key] = type === 'checkbox' ? f.checked : type === 'number' ? (f.value === '' ? null : Number(f.value)) : f.value;
  return f;
}
const newVariant = () => ({id:'',label:'',price:0,sku:'',available:true});
function edit(product, clone = true) {
  const p = clone ? structuredClone(product) : product;
  p.enabled ??= true;
  const node = $('edit');
  node.replaceChildren(); el('h2',p.name || 'New merchandise',node);
  for (const [title,key,type] of [['Product URL handle','id'],['Name','name'],['Description','description','textarea'],
    ['Type (physical or digital)','kind'],['Category (clothing, stickers, accessories or apps)','category'],
    ['Stripe tax code','taxCode'],['Private digital object (commerce-downloads/…)','object'],['Enabled','enabled','checkbox']]) {
    const f = field(node,title,p,key,type);
    if (key === 'id' && state.products.some(s=>s.id === p.id)) f.readOnly = true;
  }
  for (const v of p.variants) {
    const box = el('fieldset',null,node); el('legend',v.label || 'New variant',box);
    for (const [title,key,type] of [['Variant identifier','id'],['Label','label'],['SKU','sku'],
      ['Retail price (cents)','price','number'],['Production cost (cents)','cost','number'],
      ['Printful sync variant ID','syncId','number'],['Available','available','checkbox']]) field(box,title,v,key,type);
    if (p.kind === 'physical' && v.syncId) button(box,'Estimate one unit',async()=>{
      const country_code = prompt('Destination country code','US');
      if (!country_code) return;
      const state_code = prompt('State or province code','');
      const city = prompt('Destination city','');
      const zip = prompt('Destination postal code','');
      const address1 = prompt('Destination street address for the estimate','');
      if (!address1 || !city || !zip) return;
      const result = await api('admin/estimate',{syncId:v.syncId,recipient:{name:'Store estimate',country_code,state_code:state_code || '',city,zip,address1}});
      v.cost=result.production;edit(p,false);
      message('Printful estimated production '+money(result.production)+', shipping '+money(result.shipping)+', total '+money(result.total)+'. Save to retain the production estimate.');
    });
    if (Number.isInteger(v.cost)) el('p','After production and estimated domestic card fee: ' + money(v.price-v.cost-Math.round(v.price*.029)-30) + ' before shipping and tax fees.',box);
    button(box,'Remove variant from draft',()=>{p.variants=p.variants.filter(other=>other!==v);edit(p,false);});
  }
  button(node,'Add variant',()=>{p.variants.push(newVariant());edit(p,false);});
  el('h3','Product images',node);
  for (const image of p.images) {
    field(node,'Image path',image,'src'); field(node,'Alternative text',image,'alt');
    button(node,'Remove image from draft',()=>{p.images=p.images.filter(other=>other!==image);edit(p,false);});
  }
  const file = el('input',null,node); file.type='file'; file.accept='image/png,image/jpeg';
  button(node,'Upload image',async()=>{
    if (!file.files.length || file.files[0].size > 120000) throw Error('Choose a PNG or JPEG below 120 KB.');
    const result = await api('admin/images',file.files[0]); p.images.push({src:result.src,alt:p.name}); edit(p,false);
  });
  button(node,'Save product',async()=>{await api('admin/products',p);await load();node.replaceChildren();message('Product saved.');});
  node.scrollIntoView();
}
async function load() {
  state = await api('admin');
  message('Signed in. Prices and production costs are in US cents.');
  const products = $('products'); products.replaceChildren(); el('h2','Products',products);
  for (const p of state.products) button(products,p.name,()=>edit(p));
  button(products,'New product',()=>edit({id:'',name:'',description:'',enabled:false,kind:'physical',category:'accessories',images:[],variants:[newVariant()]}));
  async function imports(offset) {
    const data = await api('admin/printful',{offset});
    if (!data.products.length) message('No more Printful products.');
    for (const p of data.products) button(products,'Import ' + p.name,async()=>edit((await api('admin/printful',{id:p.id})).product));
    if (data.products.length === 50) button(products,'More Printful products',()=>imports(offset+50));
  }
  button(products,'Browse Printful products',()=>imports(0));
  const orders = $('orders');orders.replaceChildren();el('h2','Recent orders',orders);
  for (const o of state.orders) {
    const box = el('fieldset',null,orders);
    el('legend',o.id,box); el('p',o.payment + ' · ' + o.fulfillment + ' · ' + money(o.total ?? o.subtotal),box);
    for (const l of o.lines) el('p',l.quantity+' × '+l.name+' / '+l.label,box);
    for (const t of o.tracking || []) el('p',[t.carrier,t.number].filter(Boolean).join(' '),box);
    for (const [label,action] of [['Retry fulfillment','retry'],['Refresh tracking','sync'],['Full refund','refund']]) {
      button(box,label,async()=>{
        if(action === 'refund' && !confirm('Refund this entire payment? Check or cancel manufacturing in Printful first.')) return;
        await api('admin/orders/'+o.id+'/'+action,{});await load();
      });
    }
  }
}
$('load').onclick=()=>load().catch(e=>message(e.message));
