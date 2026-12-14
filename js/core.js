/* Le Bar à Bijoux — shared storefront logic */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ICON = {
    dollar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><path d="M15 8.5c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .9-3 2.3 0 3.2 6 1.8 6 5 0 1.4-1.3 2.4-3 2.4-1.4 0-2.6-.6-3.2-1.7M12 5.5v13"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5" stroke-linecap="round"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8Z"/><path d="M8.5 8V6.5a3.5 3.5 0 0 1 7 0V8"/></svg>',
    burger: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M4 8h24M4 16h24M4 24h24"/></svg>',
    wa: '<svg viewBox="0 0 32 32"><path d="M16.04 3C9 3 3.3 8.7 3.3 15.7c0 2.3.6 4.5 1.8 6.4L3 29l7.1-2.1c1.8 1 3.9 1.5 5.9 1.5 7 0 12.7-5.7 12.7-12.7S23.1 3 16.04 3Zm0 23.2c-1.9 0-3.8-.5-5.4-1.5l-.4-.2-4.2 1.2 1.2-4.1-.3-.4a10.5 10.5 0 1 1 9.1 5Zm5.8-7.8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.3-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.2-1.2 2.9s1.2 3.4 1.4 3.6c.2.2 2.4 3.7 5.9 5.1 2.9 1.1 3.5.9 4.1.9.6-.1 1.9-.8 2.2-1.6.3-.8.3-1.4.2-1.6-.1-.1-.3-.2-.6-.4Z"/></svg>',
    fb: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8V6.2c0-.8.2-1.2 1.4-1.2H17V2h-2.6C11.3 2 10.5 3.6 10.5 6v2H8v3h2.5v11H14V11h2.6l.4-3H14Z"/></svg>',
    ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m5 8 7 7 7-7"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="11"/><path d="M11 10h2v8h-2zM11 6h2v2h-2z" fill="#e5f1fb"/></svg>',
  };

  /* ---------------- Store data ---------------- */
  let storePromise = null;
  function loadStore() {
    if (storePromise) return storePromise;
    storePromise = (async () => {
      try {
        const r = await fetch('/api/store', { cache: 'no-store' });
        if (r.ok) {
          const j = await r.json();
          if (j && Array.isArray(j.products)) return j;
        }
      } catch (e) { /* API not available: use bundled catalogue */ }
      const r2 = await fetch('/data/store.json', { cache: 'no-store' });
      return r2.json();
    })().then((s) => {
      s.products = (s.products || []).filter((p) => p.visible !== false);
      s.settings = s.settings || {};
      s.categories = s.categories || [];
      return s;
    });
    return storePromise;
  }

  const money = (n, s) => (s?.currency || '$') + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const priceText = (p, s) => (+p.price > 0 ? (p.comparePrice ? '<s>' + money(p.comparePrice, s) + '</s>' : '') + money(p.price, s) : 'Price on request');
  const catName = (store, id) => (store.categories.find((c) => c.id === id) || {}).name || id || '';
  const waLink = (store, text) => 'https://wa.me/' + String(store.settings.whatsapp || '').replace(/\D/g, '') + (text ? '?text=' + encodeURIComponent(text) : '');

  /* ---------------- Cart (localStorage) ---------------- */
  const CART_KEY = 'lbab_cart';
  const cart = {
    get() { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; } },
    set(items) { localStorage.setItem(CART_KEY, JSON.stringify(items)); updateCount(); },
    add(id, qty = 1) {
      const items = cart.get();
      const it = items.find((i) => i.id === id);
      if (it) it.qty += qty; else items.push({ id, qty });
      cart.set(items);
    },
    qty(id, q) { cart.set(cart.get().map((i) => (i.id === id ? { ...i, qty: Math.max(1, q) } : i))); },
    remove(id) { cart.set(cart.get().filter((i) => i.id !== id)); },
    count() { return cart.get().reduce((a, i) => a + i.qty, 0); },
  };
  function updateCount() { document.querySelectorAll('.cart-count').forEach((el) => (el.textContent = cart.count())); }

  let toastT;
  function toast(html) {
    let t = $('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.innerHTML = html; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2800);
  }
  function addToCart(id, qty = 1) {
    cart.add(id, qty);
    toast('Added to cart <a href="/cart.html">View cart</a>');
  }

  /* ---------------- Product card ---------------- */
  function card(p, store) {
    const img = p.images?.[0] || '';
    const alt = p.images?.[1];
    const url = '/product.html?id=' + encodeURIComponent(p.id);
    return `<div class="card">
      <a class="ph" href="${url}"><img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy">${alt ? `<img class="alt" src="${esc(alt)}" alt="" loading="lazy">` : ''}</a>
      <a class="nm" href="${url}">${esc(p.name)}</a>
      <div class="pr">${priceText(p, store.settings)}</div>
      ${p.inStock === false ? '<div class="sold">Sold out</div>' : `<button class="btn-line" data-add="${esc(p.id)}">Add To Cart</button>`}
    </div>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (b) { e.preventDefault(); addToCart(b.dataset.add, 1); }
  });

  /* ---------------- Layout (header / footer) ---------------- */
  const OCCASIONS = [['birthday', 'Birthday'], ['wedding', 'Wedding'], ['evening', 'Evening'], ['everyday', 'Everyday']];

  function header(store) {
    const s = store.settings;
    const tel = String(s.phone || '').replace(/[^\d+]/g, '');
    const navCats = store.categories.map((c) => `<li><a href="/shop.html?cat=${c.id}">${esc(c.name)}</a></li>`).join('');
    const mega = `<div class="mega">
        <img src="/images/products/layering-rose.webp" alt="">
        <div><h4>BUDGET</h4><a href="/shop.html?max=150">${money(150, s)} &amp; Below</a><a href="/shop.html?max=300">${money(300, s)} &amp; Below</a><a href="/shop.html?min=300">Above ${money(300, s)}</a></div>
        <div><h4>OCCASIONS</h4>${OCCASIONS.map(([k, v]) => `<a href="/shop.html?occasion=${k}">${v}</a>`).join('')}</div>
        <div><h4>SHOP</h4><a href="/shop.html?sort=latest">New In</a><a href="/shop.html?best=1">Best Sellers</a><a href="/shop.html">Shop All</a></div>
      </div>`;
    return `
    <div class="topbar">${ICON.dollar}<span>${esc(s.topbar || '')}</span></div>
    <header class="hdr">
      <div class="hdr-row">
        <div class="hdr-left"><button class="burger icon-btn" aria-label="Menu" data-open-menu>${ICON.burger}</button>
          <a href="/contact.html">Boutique</a><span class="sep"></span><a href="tel:${tel}">${esc(s.phone || '')}</a></div>
        <a class="logo" href="/" aria-label="${esc(s.shopName)}"><b>${esc(s.shopName || '')}</b><small>${esc(s.tagline || '')}</small></a>
        <div class="hdr-right">
          <button class="icon-btn" aria-label="Search" data-open-search>${ICON.search}</button>
          <a class="icon-btn" href="/cart.html" aria-label="Cart">${ICON.bag}<span class="cart-count">0</span></a>
        </div>
      </div>
      <ul class="nav">
        <li><a href="/shop.html?sort=latest">New In</a></li>
        <li><a href="/shop.html">Gifts</a>${mega}</li>
        ${navCats}
        <li><a href="/shop.html?collection=all">Collections</a></li>
      </ul>
    </header>
    <div class="drawer" id="drawer"><div class="scrim" data-close-menu></div>
      <div class="panel">
        <button class="close" data-close-menu aria-label="Close">×</button>
        <nav>
          <a href="/shop.html?sort=latest">New In</a>
          <details><summary>Gifts</summary><div class="sub">
            <h5>BUDGET</h5><a href="/shop.html?max=150">${money(150, s)} &amp; Below</a><a href="/shop.html?max=300">${money(300, s)} &amp; Below</a><a href="/shop.html?min=300">Above ${money(300, s)}</a>
            <h5>OCCASIONS</h5>${OCCASIONS.map(([k, v]) => `<a href="/shop.html?occasion=${k}">${v}</a>`).join('')}
          </div></details>
          ${store.categories.map((c) => `<a href="/shop.html?cat=${c.id}">${esc(c.name)}</a>`).join('')}
          <a href="/shop.html?collection=all">Collections</a>
          <a href="/shop.html">Shop All</a>
          <a href="/contact.html">Boutique · ${esc(s.phone || '')}</a>
        </nav>
      </div>
    </div>
    <div class="search" id="search"><button class="x" data-close-search aria-label="Close">×</button>
      <form action="/shop.html"><input name="q" placeholder="Search for..." autocomplete="off"><button aria-label="Search">${ICON.search}</button></form>
    </div>`;
  }

  function footer(store) {
    const s = store.settings;
    return `
    <footer class="ftr"><div class="ftr-in">
      <div><h4>About ${esc(s.shopName)}</h4><a href="/about.html#mission">Our Mission</a><a href="/about.html#vision">Our Vision</a></div>
      <div><h4>Stores &amp; Services</h4><a href="/contact.html#store">Stores</a></div>
      <div><h4>Help</h4><a href="/contact.html#faq">FAQs</a><a href="/contact.html">Contact Us</a></div>
      <form data-subscribe><input type="email" required placeholder="Email" aria-label="Email"><button class="btn-brown">Subscribe</button></form>
    </div></footer>
    <div class="legal"><div class="legal-in">
      <div class="copy">© ${new Date().getFullYear()}<br>${esc(s.shopName)}</div>
      <div class="links"><a href="/legal.html#privacy">Privacy Policy</a><a href="/legal.html#terms">Terms &amp; Conditions</a></div>
      <div class="soc">${s.facebook ? `<a href="${esc(s.facebook)}" target="_blank" rel="noopener" aria-label="Facebook">${ICON.fb}</a>` : ''}${s.instagram ? `<a href="${esc(s.instagram)}" target="_blank" rel="noopener" aria-label="Instagram">${ICON.ig}</a>` : ''}</div>
    </div></div>
    <a class="wa" href="${waLink(store)}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICON.wa}</a>`;
  }

  async function mountLayout() {
    const store = await loadStore();
    document.title = document.title.replace('%shop%', store.settings.shopName || '');
    const h = $('#site-header'), f = $('#site-footer');
    if (h) h.outerHTML = header(store);
    if (f) f.outerHTML = footer(store);
    const tb = $('.topbar');
    if (tb) document.documentElement.style.setProperty('--topbar-h', tb.offsetHeight + 'px');
    updateCount();

    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-open-menu]')) $('#drawer').classList.add('open');
      if (e.target.closest('[data-close-menu]')) $('#drawer').classList.remove('open');
      if (e.target.closest('[data-open-search]')) { $('#search').classList.add('open'); setTimeout(() => $('#search input').focus(), 50); }
      if (e.target.closest('[data-close-search]')) $('#search').classList.remove('open');
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('#search')?.classList.remove('open'); $('#drawer')?.classList.remove('open'); } });
    document.querySelector('[data-subscribe]')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = e.target.querySelector('input').value;
      window.open(waLink(store, `Hello! I'd like to subscribe to ${store.settings.shopName} news: ${email}`), '_blank');
      e.target.reset(); toast('Thank you for subscribing');
    });
    window.addEventListener('resize', () => { const t = $('.topbar'); if (t) document.documentElement.style.setProperty('--topbar-h', t.offsetHeight + 'px'); });
    return store;
  }

  window.LB = { $, esc, ICON, loadStore, money, priceText, catName, waLink, cart, addToCart, toast, card, mountLayout, OCCASIONS };
})();
