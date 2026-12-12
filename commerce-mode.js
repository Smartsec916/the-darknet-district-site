/* Change this default only after the merchant has verified the direct store. */
(function () {
  const defaultProvider = 'shopify';
  const choice = new URLSearchParams(location.search).get('commerce');
  let provider = defaultProvider;
  try {
    if (choice === 'direct' || choice === 'shopify') sessionStorage.setItem('district-shop-provider', choice);
    provider = sessionStorage.getItem('district-shop-provider') || defaultProvider;
  } catch { if (choice === 'direct' || choice === 'shopify') provider = choice; }
  window.DistrictDirectCommerce = provider === 'direct';
  if (!window.DistrictDirectCommerce) return;
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = '/commerce.css';
  document.head.append(style);
  const script = document.createElement('script');
  script.type = 'module';
  script.src = '/commerce-store.js';
  document.head.append(script);
})();
