import {api, base, el, money} from './commerce-client.js';

const host = document.querySelector('.filter-bar') || document.querySelector('#blackbook-buy')?.parentNode;
const toolbar = el('div');
toolbar.className = 'direct-toolbar';
host?.before(toolbar);
const status = el('p', '', toolbar);
status.setAttribute('role', 'status');
const dialog = el('dialog', null, document.body);
dialog.className = 'direct-dialog';
let products = [], countries = [], mode, cart = [], key, embedded;
let attempt = sessionStorage.getItem('district-checkout-attempt');

function button(parent, text, action) {
  const b = el('button', text, parent);
  b.type = 'button';
  b.onclick = async () => {
    const feedback = dialog.open ? dialog.querySelector('[role=status]') : status;
    if (feedback) feedback.textContent = '';
    b.disabled = true;
    try { await action(); } catch (e) { (dialog.open && dialog.querySelector('[role=status]') || status).textContent = e.message; }
    finally { b.disabled = false; }
  };
  return b;
}

function panel(title) {
  if (embedded) { embedded.destroy(); embedded = null; }
  dialog.replaceChildren();
  el('h2', title, dialog);
  button(dialog, 'Close', () => dialog.close());
  const notice = el('p', '', dialog);
  notice.setAttribute('role', 'status');
  if (!dialog.open) dialog.showModal();
  return notice;
}

function persist(reset = true) {
  localStorage.setItem(key, JSON.stringify(cart));
  if (reset) { attempt = null; sessionStorage.removeItem('district-checkout-attempt'); }
  cartButton.textContent = 'Cart (' + cart.reduce((n, v) => n + v.quantity, 0) + ')';
}
const cartButton = button(toolbar, 'Cart (0)', showCart);
button(toolbar, 'My orders', orders);

function add(p, v) {
  const old = cart.find(i => i.product === p.id && i.variant === v.id);
  if (old) old.quantity = Math.min(p.kind === 'digital' ? 1 : 10, old.quantity + 1);
  else cart.push({product:p.id, variant:v.id, quantity:1});
  persist();
  showCart();
}

function card(p, node, detailed) {
  let info = node;
  if (detailed) {
    node.classList.add('direct-card');
    const gallery = el('div', null, node);
    gallery.className = 'direct-gallery';
    const img = el('img', null, gallery);
    function display(image) {
      img.src = image.src.startsWith('/api/') ? base + image.src : image.src;
      img.alt = image.alt || p.name;
    }
    if (p.images.length) display(p.images[0]); else img.hidden = true;
    if (p.images.length > 1) {
      const thumbs = el('div', null, gallery);
      thumbs.className = 'direct-thumbnails';
      p.images.forEach((image, i) => {
        const thumb = button(thumbs, '', () => display(image));
        thumb.setAttribute('aria-label', p.name + ' image ' + (i + 1));
        const preview = el('img', null, thumb);
        preview.alt = '';
        preview.src = image.src.startsWith('/api/') ? base + image.src : image.src;
      });
    }
    info = el('div', null, node);
    el('h3', p.name, info);
  }
  const variants = p.variants.filter(v => v.available);
  if (!variants.length) { el('p', 'Currently unavailable', info); return; }
  const price = detailed ? el('strong', money(variants[0].price), info) : null;
  const select = el('select', null, info);
  select.setAttribute('aria-label', p.name + ' variant');
  for (const v of variants) el('option', v.label, select).value = v.id;
  select.onchange = () => { if (price) price.textContent = money(variants.find(v => v.id === select.value).price); };
  select.hidden = !detailed && variants.length === 1;
  button(info, 'Add to cart', () => add(p, variants.find(v => v.id === select.value)));
  if (detailed) el('p', p.description, info);
}

function render() {
  const grid = document.querySelector('.product-grid');
  if (grid) {
    grid.replaceChildren();
    const order = ['admin-surveillance-countermeasure-t-shirt','holographic-fuck-the-system-sticker',
      'holographic-qr-code-corpo-scum-sticker','the-darknet-district-rebellion-edition-t-shirt','zen-zephyr-t-shirt','milked-authorized-collection-rag'];
    const rank = p => order.includes(p.id) ? order.indexOf(p.id) : order.length;
    for (const p of products.filter(p => p.kind === 'physical').sort((a,b) => rank(a)-rank(b))) {
      const cell = el('div', null, grid);
      cell.className = 'product-cell';
      cell.dataset.category = p.category;
      cell.id = p.id;
      const content = el('div', null, cell);
      content.className = 'direct-card';
      card(p, content, true);
    }
  } else {
    const first = document.querySelector('#blackbook');
    for (const p of products.filter(p => p.kind === 'digital')) {
      if (p.id === 'admin-blackbook') {
        first.querySelector('.bb-facts > div').replaceChildren(el('b','Price'), money(p.variants[0].price) + ' USD, one-time purchase');
        first.querySelector('.bb-facts > div:last-child').replaceChildren(el('b','Delivery'),'Account download after payment');
        card(p, first.querySelector('#blackbook-buy'), false);
      } else {
        const node = el('article');
        node.className = 'product-card';
        first.after(node);
        card(p, node, true);
      }
    }
    if (first && !products.some(p => p.id === 'admin-blackbook')) first.hidden = true;
  }
}

function showCart() {
  const notice = panel('Shopping cart');
  let physical = false, subtotal = 0;
  for (const item of cart) {
    const p = products.find(p => p.id === item.product);
    const v = p?.variants.find(v => v.id === item.variant);
    const row = el('div', null, dialog);
    el('p', p && v ? p.name + ' · ' + v.label + ' · ' + money(v.price) : 'Unavailable item', row);
    physical ||= p?.kind === 'physical';
    subtotal += (v?.price || 0) * item.quantity;
    const label = el('label', 'Quantity ', row);
    const input = el('input', null, label);
    input.type = 'number'; input.min = 1; input.max = p?.kind === 'digital' ? 1 : 10; input.value = item.quantity;
    input.onchange = () => {
      if (!input.checkValidity() || !input.value) {input.value = item.quantity; return;}
      item.quantity = Number(input.value); persist(); showCart();
    };
    button(row,'Remove', () => {cart = cart.filter(i => i !== item); persist(); showCart();});
  }
  if (!cart.length) {notice.textContent = 'Your cart is empty.'; return;}
  el('p', 'Subtotal ' + money(subtotal), dialog);
  const form = el('form', null, dialog);
  if (physical) {
    el('h3', 'Ship to', form);
    for (const [name, label, auto] of [
      ['name','Full name','name'],['address1','Street address','address-line1'],['address2','Apartment or suite','address-line2'],
      ['city','City','address-level2'],['state_code','State or province code','address-level1'],['zip','Postal code','postal-code'],
      ['country_code','Country','country']]) {
      const wrap = el('label', label, form);
      const input = el(name === 'country_code' ? 'select' : 'input', null, wrap);
      input.name = name; input.autocomplete = 'shipping ' + auto;
      input.required = !['address2','state_code'].includes(name);
      if (name === 'country_code') for (const code of countries) el('option',code,input).value = code;
    }
  }
  const checkout = button(form, physical ? 'Review shipping' : 'Continue to payment', async () => {
    if (!form.reportValidity()) return;
    const recipient = physical ? Object.fromEntries(new FormData(form)) : null;
    const payload = {cart, recipient};
    if (physical && !form.dataset.quoted) {
      const q = await api('quote', payload);
      notice.textContent = q.shipping.name + ' · ' + money(q.shipping.price) +
        (q.shipping.maxDays ? ' · estimated ' + q.shipping.minDays + '–' + q.shipping.maxDays + ' days' : '') +
        '. Tax is shown at payment.';
      form.dataset.quoted = 'yes'; checkout.textContent = 'Continue to payment'; return;
    }
    attempt ||= crypto.randomUUID().replaceAll('-', '');
    sessionStorage.setItem('district-checkout-attempt', attempt);
    const s = await api('checkout', {...payload, attempt});
    sessionStorage.setItem('district-checkout-order', s.order);
    if (s.clientSecret) {
      if (!window.Stripe) await new Promise((resolve,reject) => {
        const script = el('script',null,document.head);
        script.onload = resolve; script.onerror = () => reject(Error('Stripe could not load.'));
        script.src = 'https://js.stripe.com/v3/';
      });
      panel('Secure checkout');
      const mount = el('div',null,dialog);
      embedded = await window.Stripe(s.publishableKey).initEmbeddedCheckout({clientSecret:s.clientSecret});
      embedded.mount(mount);
    } else if (new URL(s.url).origin === 'https://checkout.stripe.com') location.assign(s.url);
    else throw Error('Invalid checkout response.');
  });
  form.oninput = () => {
    delete form.dataset.quoted; persist(); notice.textContent = '';
    checkout.textContent = physical ? 'Review shipping' : 'Continue to payment';
  };
  form.onsubmit = e => {e.preventDefault(); checkout.click();};
  button(dialog, 'Start a new checkout attempt', () => {persist(); notice.textContent = 'Ready for a new checkout attempt.';});
}

async function orders() {
  const notice = panel('My orders');
  const data = await api('orders');
  notice.textContent = data.orders.length ? '' : 'No direct-store orders yet.';
  button(dialog,'Refresh orders', orders);
  for (const pid of data.legacy || []) {
    notice.textContent = 'Previous store purchases';
    button(dialog,'Download ' + (products.find(p => p.id === pid)?.name || pid), async () => {
      const blob = await api('legacy/download/' + encodeURIComponent(pid), undefined, true, true);
      const link = el('a'); link.href = URL.createObjectURL(blob); link.download = pid + (pid === 'admin-blackbook' ? '.apk' : '');
      link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    });
  }
  for (const o of data.orders) {
    const row = el('div',null,dialog);
    el('h3', new Date(o.created * 1000).toLocaleDateString() + ' · ' + o.payment,row);
    el('p', 'Fulfillment: ' + o.fulfillment, row);
    for (const l of o.lines) {
      el('p', l.quantity + ' × ' + l.name + ' · ' + money(l.price),row);
      if (o.payment === 'paid' && l.kind === 'digital') button(row, 'Download ' + l.name, async () => {
        const blob = await api('orders/' + o.id + '/download/' + l.product, undefined, true, true);
        const link = el('a'); link.href = URL.createObjectURL(blob); link.download = l.product === 'admin-blackbook' ? 'admin-blackbook.apk' : l.product;
        link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      });
    }
    for (const s of o.tracking || []) {
      const link = el('a', [s.carrier,s.number].filter(Boolean).join(' '), row);
      if (s.url?.startsWith('https://')) link.href = s.url;
    }
    if (o.payment === 'paid' && o.id === sessionStorage.getItem('district-checkout-order')) {
      cart = []; persist(); sessionStorage.removeItem('district-checkout-order');
    }
  }
}

try {
  ({products,countries,mode} = await api('catalog', undefined, false));
  key = 'district-merch-cart-' + mode;
  try {const saved = JSON.parse(localStorage.getItem(key)); if (Array.isArray(saved)) cart = saved;} catch {}
  persist(false); render();
  if (mode === 'test') status.textContent = 'Test storefront · payments are in test mode.';
  if (new URLSearchParams(location.search).has('order')) await orders();
} catch (e) { status.textContent = e.message; }
