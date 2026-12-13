/*
==============================================================================
THE DARKNET DISTRICT — SHARED FRONTEND BEHAVIOR

Purpose: optional page enhancements shared by the homepage, selected store pages,
and the Iris widget. Functions must tolerate pages that do not include their DOM targets.
==============================================================================
*/


// ============================================================================
// OFF-SCREEN PRODUCT CARDS
// ============================================================================

// Every product card runs endless animations (the pulsing title glow in style.css), and the browser re-styled
// all of them on every frame, on screen or not. This holds the endless animations of cards well outside the
// screen and releases them before the card scrolls into view. A released animation gets its original start
// time back, so it is at exactly the point of its cycle it would have reached anyway: nothing looks different.
const productCardAnimations = (function () {
  const noop = { watch() {}, settle() {} };
  if (typeof IntersectionObserver !== 'function' || typeof Element === 'undefined' ||
      typeof Element.prototype.getAnimations !== 'function') {
    return noop;
  }

  const held = new WeakMap(); // animation -> the start time it had when it was held
  const away = new Set();     // cards that are currently well outside the screen

  function endless(animation) {
    return Boolean(animation.effect) && animation.effect.getComputedTiming().iterations === Infinity;
  }

  function hold(card) {
    card.getAnimations({ subtree: true }).forEach(animation => {
      if (held.has(animation) || !endless(animation)) return;
      if (animation.pending) {
        // Just created: it has no start time yet. Come back when it has one.
        animation.ready.then(() => { if (away.has(card)) hold(card); }, () => {});
      } else if (animation.playState === 'running' && animation.startTime !== null) {
        held.set(animation, animation.startTime);
        animation.pause();
      }
    });
  }

  function release(card) {
    card.getAnimations({ subtree: true }).forEach(animation => {
      if (!held.has(animation)) return;
      animation.play();
      animation.startTime = held.get(animation);
      held.delete(animation);
    });
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        away.delete(entry.target);
        release(entry.target);
      } else {
        away.add(entry.target);
        hold(entry.target);
      }
    });
  }, { rootMargin: '400px 0px', scrollMargin: '400px 0px' }); // scrollMargin: pages that scroll inside <body>

  // An off-screen card can start new animations (a category filter shows it again, the glitch below
  // restarts its title): hold those on the next frame.
  let settling = false;
  function settle() {
    if (settling) return;
    settling = true;
    requestAnimationFrame(() => {
      settling = false;
      away.forEach(card => { if (card.isConnected) hold(card); else away.delete(card); });
    });
  }

  let watching = false;
  return {
    watch(root) {
      const cards = (root || document).querySelectorAll('.product-card');
      cards.forEach(card => observer.observe(card));
      if (cards.length && !watching) {
        watching = true;
        document.addEventListener('click', settle);
      }
    },
    settle
  };
})();

// ============================================================================
// HAK5 PRODUCTS LOADING
// ============================================================================

// Use the local catalog for presentation. Hak5 maintains live pricing and stock.
async function loadHak5(){
  const grid = document.getElementById('hak5-grid');
  if (!grid) return;

  try {
    const res = await fetch('hak5_products.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`Catalog request failed with status ${res.status}`);

    const items = await res.json();
    if (!Array.isArray(items)) throw new Error('Catalog response is not an array');

    const fragment = document.createDocumentFragment();
    items.forEach(p => {
      const card = document.createElement('div');
      card.className = 'product-card';

      const title = document.createElement('h3');
      title.textContent = p.name || 'Security tool';

      const image = document.createElement('img');
      image.alt = p.name || 'Security tool';
      image.loading = fragment.childElementCount < 2 ? 'eager' : 'lazy';
      image.decoding = 'async';
      image.src = typeof p.image === 'string' && /^(https?:\/\/|attached_assets\/)/i.test(p.image)
        ? p.image
        : 'attached_assets/top.webp';

      const description = p.description || 'Professional security testing tool';
      const descriptionElement = document.createElement('p');
      descriptionElement.className = 'product-description';
      descriptionElement.textContent = description;

      const buyLink = document.createElement('a');
      buyLink.target = '_blank';
      buyLink.rel = 'noopener noreferrer';
      buyLink.className = 'buy-button';
      buyLink.textContent = 'View at Hak5';
      buyLink.setAttribute('aria-label', 'View at Hak5: ' + title.textContent);

      try {
        const productUrl = new URL(p.url);
        if (productUrl.origin !== 'https://shop.hak5.org' || productUrl.username || productUrl.password ||
            !/^\/products\/[a-z0-9-]+\/?$/.test(productUrl.pathname)) throw new Error('Unsupported Hak5 product URL');
        buyLink.href = productUrl.href;
      } catch {
        buyLink.removeAttribute('href');
        buyLink.removeAttribute('aria-label');
        buyLink.setAttribute('aria-disabled', 'true');
        buyLink.textContent = 'Unavailable';
      }

      card.append(title, image, descriptionElement, buyLink);
      fragment.appendChild(card);
    });

    grid.replaceChildren(fragment);
    productCardAnimations.watch(grid);
  } catch (error) {
    console.error('Unable to load the Hak5 catalog:', error);
    const message = document.createElement('p');
    message.className = 'product-description';
    message.textContent = 'Product catalog is temporarily unavailable.';
    grid.replaceChildren(message);
  }
}
loadHak5();

// ============================================================================
// RANDOM GLITCH TEXT EFFECT
// ============================================================================

document.addEventListener('DOMContentLoaded', function() {
  productCardAnimations.watch(document);

  // Random glitch text effect
  function applyRandomGlitch() {
    // Select all text elements that can be glitched (excluding cyberpunk-title)
    const textElements = document.querySelectorAll('h2, h3, .game-button, .product-card h3');

    if (textElements.length > 0) {
      // Pick a random element
      const randomElement = textElements[Math.floor(Math.random() * textElements.length)];

      // Apply glitch effect
      randomElement.classList.add('glitch-text');

      // Apply text corruption animation randomly
      if (Math.random() > 0.7) {
        randomElement.style.animation = 'textCorruption 0.6s ease-in-out';
      }

      // Remove effects after animation
      setTimeout(() => {
        randomElement.classList.remove('glitch-text');
        randomElement.style.animation = '';
        productCardAnimations.settle();
      }, 800);
    }
  }

  // Apply random glitch effect every 3-7 seconds
  function scheduleRandomGlitch() {
    const delay = Math.random() * 4000 + 3000; // 3-7 seconds
    setTimeout(() => {
      applyRandomGlitch();
      scheduleRandomGlitch(); // Schedule next glitch
    }, delay);
  }

  // Start the random glitch effect
  scheduleRandomGlitch();
});
