// Northstar Travel – i18n engine
// Arabic is the source language: dictionaries map the Arabic source text
// to a translation. Add a locale by extending LOCALES and dropping a
// dictionary file (assets/i18n/<code>.js).
(function () {
  'use strict';

  const LOCALES = {
    ar: { name: 'العربية', dir: 'rtl' },
    en: { name: 'English', dir: 'ltr' },
    ms: { name: 'Bahasa Melayu', dir: 'ltr' }
    // add more locales here, e.g.  id: { name: 'Bahasa Indonesia', dir: 'ltr' }
  };

  const STORAGE_KEY = 'northstar-locale';
  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  const SKIP_SELECTOR = 'script, style, noscript, [data-i18n-ignore]';

  const textOriginals = new Map(); // text node -> original Arabic
  let titleOriginal = null;
  let descOriginal = null;
  let current = 'ar';

  const normalize = (s) => s.replace(/\s+/g, ' ').trim();
  const isArabic = (s) => /[\u0600-\u06FF]/.test(s);

  const dict = (locale) => (window.I18N && window.I18N[locale]) || {};

  // Translate one string (also used for dynamic content built by JS)
  function t(source) {
    if (current === 'ar' || !source) return source;
    return dict(current)[normalize(source)] || source;
  }

  function translateText(value) {
    if (current === 'ar') return value;
    const [, lead, core, trail] = value.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!core || !isArabic(core)) return value;
    const translated = dict(current)[normalize(core)];
    return translated ? lead + translated + trail : value;
  }

  function apply() {
    // 1) Text nodes: restore the Arabic source, then translate it
    textOriginals.forEach((value, node) => { node.nodeValue = value; });

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (node.parentElement && node.parentElement.closest(SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let node;
    while ((node = walker.nextNode())) {
      if (!textOriginals.has(node)) textOriginals.set(node, node.nodeValue);
      node.nodeValue = translateText(textOriginals.get(node));
    }

    // 2) Attributes – always translated from the stored source value
    document.querySelectorAll(ATTRS.map(a => '[' + a + ']').join(',')).forEach(el => {
      if (el.closest(SKIP_SELECTOR)) return;
      for (const attr of ATTRS) {
        const stored = el.getAttribute('data-i18n-' + attr);
        const source = stored !== null ? stored : el.getAttribute(attr);
        if (!source || !isArabic(source)) continue;
        if (stored === null) el.setAttribute('data-i18n-' + attr, source);
        el.setAttribute(attr, translateText(source));
      }
    });

    // 3) Document title and meta description
    const titleEl = document.querySelector('title');
    if (titleEl) {
      if (titleOriginal === null) titleOriginal = titleEl.textContent;
      titleEl.textContent = translateText(titleOriginal);
    }
    const desc = document.querySelector('meta[name="description"]');
    if (desc) {
      if (descOriginal === null) descOriginal = desc.getAttribute('content');
      desc.setAttribute('content', translateText(descOriginal));
    }
  }

  function setLocale(code) {
    if (!LOCALES[code]) code = 'ar';
    current = code;
    document.documentElement.lang = code;
    document.documentElement.dir = LOCALES[code].dir;

    try { localStorage.setItem(STORAGE_KEY, code); } catch (e) { /* storage may be unavailable */ }

    apply();

    const switcher = document.getElementById('langSwitcher');
    if (switcher) switcher.value = code;

    document.dispatchEvent(new CustomEvent('langchange', { detail: { locale: code, dir: LOCALES[code].dir } }));
  }

  function detectLocale() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored && LOCALES[stored]) return stored;
    } catch (e) { /* ignore */ }
    const languages = navigator.languages || [navigator.language];
    for (const lang of languages) {
      const code = String(lang).toLowerCase().split('-')[0];
      if (LOCALES[code]) return code;
    }
    return 'ar';
  }

  // The switcher is built from the registry, so new locales appear automatically
  function initSwitcher() {
    const switcher = document.getElementById('langSwitcher');
    if (!switcher) return;
    Object.entries(LOCALES).forEach(([code, locale]) => {
      const option = document.createElement('option');
      option.value = code;
      option.textContent = locale.name;
      option.className = 'text-ink';
      switcher.appendChild(option);
    });
    switcher.addEventListener('change', () => {
      setLocale(switcher.value);
      if (window.Northstar && Northstar.track) Northstar.track('lang_' + switcher.value);
    });
  }

  window.t = t;
  window.setLocale = setLocale;

  document.addEventListener('DOMContentLoaded', () => {
    initSwitcher();
    setLocale(detectLocale());
  });
})();
