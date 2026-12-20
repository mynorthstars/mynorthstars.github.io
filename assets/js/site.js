// Northstar Travel – core page behaviour
// Exposes a small API on window.Northstar for the other modules.
(function () {
  'use strict';

  // Icons (guarded: the page keeps working if the CDN is unreachable)
  if (window.lucide) lucide.createIcons({ attrs: { 'stroke-width': 1.75 } });

  const header = document.getElementById('mainHeader');
  const backToTop = document.getElementById('backToTop');

  window.addEventListener('scroll', () => {
    if (header) {
      header.classList.toggle('scrolled', window.scrollY > 40);
    }
    if (backToTop) {
      backToTop.classList.toggle('opacity-0', window.scrollY <= 600);
      backToTop.classList.toggle('pointer-events-none', window.scrollY <= 600);
    }
  }, { passive: true });

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- Mobile menu ---------- */
  const menuToggle = document.getElementById('menuToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  const menuIconOpen = document.getElementById('menuIconOpen');
  const menuIconClose = document.getElementById('menuIconClose');
  let menuIsOpen = false;

  function toggleMenu() {
    menuIsOpen = !menuIsOpen;
    menuToggle.setAttribute('aria-expanded', String(menuIsOpen));
    mobileMenu.style.maxHeight = menuIsOpen ? mobileMenu.scrollHeight + 'px' : '0px';
    mobileMenu.classList.toggle('opacity-0', !menuIsOpen);
    menuIconOpen.classList.toggle('hidden', menuIsOpen);
    menuIconClose.classList.toggle('hidden', !menuIsOpen);
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', toggleMenu);
    document.querySelectorAll('#mobileMenu a').forEach(link => {
      link.addEventListener('click', () => { if (menuIsOpen) toggleMenu(); });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuIsOpen) toggleMenu();
    });
    window.addEventListener('resize', () => {
      if (menuIsOpen) mobileMenu.style.maxHeight = mobileMenu.scrollHeight + 'px';
    });
  }

  /* ---------- Sticky mobile CTA (hidden while the booking section is visible) ---------- */
  const mobileCta = document.getElementById('mobileCta');
  const bookSection = document.getElementById('book');
  if (mobileCta && bookSection && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        mobileCta.classList.toggle('translate-y-full', entry.isIntersecting);
      });
    }, { rootMargin: '0px 0px -50% 0px' }).observe(bookSection);
  }

  /* ---------- Package country tabs ---------- */
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabButtons.forEach(btn => {
    btn.type = 'button';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', btn.classList.contains('active') ? 'true' : 'false');
  });
  tabPanels.forEach(panel => panel.setAttribute('role', 'tabpanel'));

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      tabButtons.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      tabPanels.forEach(panel => {
        panel.classList.toggle('hidden', panel.id !== 'panel-' + target);
      });
    });
  });

  /* ---------- Currency toggle (MYR / SAR / USD) ---------- */
  const currencyButtons = {
    MYR: document.getElementById('currMYR'),
    SAR: document.getElementById('currSAR'),
    USD: document.getElementById('currUSD')
  };
  // Approximate display-only rates from the base currency (MYR).
  // Update when exchange rates move – real charges always happen in MYR.
  const RATES = { MYR: 1, SAR: 0.85, USD: 0.226 };
  let currentCurrency = 'MYR';

  const formatNumber = (n) => n.toLocaleString('en-US');

  function convert(myr) {
    if (currentCurrency === 'MYR') return myr;
    const value = myr * (RATES[currentCurrency] || 1);
    // Keep cents for tiny amounts so a 1 MYR product doesn't round to zero
    return value < 10 ? Math.round(value * 100) / 100 : Math.round(value);
  }

  function currencyLabel() {
    const source = { MYR: 'ر.م', SAR: 'ر.س', USD: 'دولار' }[currentCurrency] || 'ر.م';
    return window.t ? window.t(source) : source;
  }

  function updateCurrencyDisplay() {
    document.querySelectorAll('.currency-value').forEach(el => {
      const myrAmount = parseFloat(el.getAttribute('data-myr'));
      if (isNaN(myrAmount)) return;

      // Wrap the number in its own span once, so the label span is never touched
      const leadingText = [...el.childNodes].find(n => n.nodeType === 3 && n.textContent.trim() !== '');
      if (leadingText) {
        const span = document.createElement('span');
        span.className = 'curr-amount';
        leadingText.replaceWith(span);
      }
      const amountEl = el.querySelector('.curr-amount');
      if (amountEl) amountEl.textContent = formatNumber(convert(myrAmount)) + ' ';

      const label = el.querySelector('.curr-label');
      if (label) label.textContent = currencyLabel();
    });
  }

  function setCurrency(currency) {
    currentCurrency = currency;
    Object.entries(currencyButtons).forEach(([code, btn]) => {
      if (!btn) return;
      const active = code === currency;
      btn.classList.toggle('bg-gold-400', active);
      btn.classList.toggle('text-ocean-900', active);
      btn.classList.toggle('text-sand-100', !active);
      btn.setAttribute('aria-pressed', String(active));
    });
    updateCurrencyDisplay();
    document.dispatchEvent(new CustomEvent('currencychange', { detail: { currency } }));
  }

  Object.entries(currencyButtons).forEach(([code, btn]) => {
    if (btn) btn.addEventListener('click', () => setCurrency(code));
  });

  /* ---------- Toast ---------- */
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toastMessage');
  let toastTimer;

  function showToast(message) {
    if (!toast || !toastMessage) return;
    toastMessage.textContent = message;
    toast.classList.remove('translate-y-24', 'opacity-0');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add('translate-y-24', 'opacity-0');
    }, 4000);
  }

  // Re-label prices when the language changes (currency labels are localized)
  document.addEventListener('langchange', updateCurrencyDisplay);

  // Lightweight first-party analytics (no cookies, counts only).
  // Events are aggregated per Malaysia day by the Worker (/api/track).
  function track(name) {
    try {
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: name }),
        keepalive: true
      }).catch(() => {});
    } catch (e) { /* ignore */ }
  }

  /* ---------- Visitor counter by country (footer) ---------- */
  function flagEmoji(code) {
    if (!/^[A-Z]{2}$/.test(code)) return '🌍';
    return String.fromCodePoint(...code.split('').map(c => 127397 + c.charCodeAt(0)));
  }
  function countryLabel(code) {
    try {
      const locale = document.documentElement.lang || 'ar';
      return new Intl.DisplayNames([locale], { type: 'region' }).of(code) || code;
    } catch (e) { return code; }
  }

  const visitorBox = document.getElementById('visitorCounter');
  let visitorData = null;

  function renderVisitors() {
    if (!visitorBox || !visitorData || !visitorData.countries) return;
    const label = (s) => (window.t ? window.t(s) : s);
    const chips = visitorData.countries.slice(0, 6).map(c =>
      '<span title="' + countryLabel(c.code) + '" class="inline-flex items-center gap-1.5" style="margin-inline:8px">' +
      flagEmoji(c.code) + ' <span class="font-bold">' + c.count + '</span></span>'
    ).join('');
    visitorBox.innerHTML =
      '<div style="margin-bottom:6px" class="font-bold text-sand-100/80">' +
      label('زوّار موقعنا:') + ' ' + visitorData.total + ' ' + label('زيارة من') + ' ' + visitorData.countryCount + ' ' + label('دولة') +
      '</div>' +
      '<div class="flex flex-wrap items-center justify-center">' + chips + '</div>';
  }

  if (visitorBox) {
    try {
      if (!sessionStorage.getItem('ns-visit-counted')) {
        sessionStorage.setItem('ns-visit-counted', '1');
        fetch('/api/visit', { method: 'POST', keepalive: true }).catch(() => {});
      }
    } catch (e) { /* ignore */ }

    fetch('/api/visitors')
      .then(r => (r.ok ? r.json() : null))
      .then(data => { visitorData = data; renderVisitors(); })
      .catch(() => {});
    document.addEventListener('langchange', renderVisitors);
  }

  // Public API for the i18n and booking modules
  window.Northstar = {
    showToast,
    track,
    formatNumber,
    convert,
    currencyLabel,
    refreshCurrency: updateCurrencyDisplay,
    getCurrency: () => currentCurrency
  };
})();
