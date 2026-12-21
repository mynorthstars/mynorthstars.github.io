// =========================================================
// NorthStars Group – corporate shell
// =========================================================
// Level 1: parent company header (NorthStars Group)
// Level 2: business tabs (NorthStar Travel · eCommerce · Ventures)
//
// The shell is rendered once, here, and every page includes this
// script – so the corporate header is never duplicated per business.
//
// On the main site page (body[data-corp-workspace]) the tabs behave
// like application tabs: they switch the business workspace below
// without a page reload. The other pages keep the same shell with
// the tabs acting as ordinary links to the business pages.
// =========================================================
(function () {
  'use strict';

  const script = document.currentScript;
  const scriptUrl = new URL(script ? script.src : location.href, location.href);
  const assetsAt = scriptUrl.pathname.indexOf('/assets/');
  const ROOT = assetsAt >= 0 ? scriptUrl.pathname.slice(0, assetsAt + 1) : '/';

  const WHATSAPP = 'https://wa.me/601157829925';
  const GROUP_PAGE = ROOT + 'group.html';

  const BUSINESSES = [
    { key: 'travel', name: 'NorthStar Travel', desc: 'السياحة والسفر', icon: 'plane', page: ROOT },
    { key: 'ecommerce', name: 'NorthStar eCommerce', desc: 'المتجر الإلكتروني', icon: 'shopping-bag', page: ROOT + 'ecommerce/' },
    { key: 'ventures', name: 'NorthStar Ventures', desc: 'الاستثمار والأعمال', icon: 'briefcase', page: ROOT + 'ventures/' }
  ];

  const path = location.pathname.replace(/\/index\.html$/, '/');
  const onGroupPage = /\/group\.html$/.test(path);
  let current = null;
  if (!onGroupPage) {
    const match = BUSINESSES.find(function (b) { return b.key !== 'travel' && path.indexOf('/' + b.key + '/') !== -1; });
    current = (match || BUSINESSES[0]).key;
  }

  const workspaceMode = document.body && document.body.hasAttribute('data-corp-workspace');

  function tabAttributes(business, active) {
    if (workspaceMode) {
      return 'role="tab" id="corp-tab-' + business.key + '" aria-controls="workspace-' + business.key +
        '" aria-selected="' + active + '" tabindex="' + (active ? 0 : -1) + '"';
    }
    return active ? 'aria-current="page"' : '';
  }

  const tabsHtml = BUSINESSES.map(function (b) {
    const active = b.key === current;
    return '<a class="corp-tab' + (active ? ' is-active' : '') + '" href="' + b.page + '" data-business="' + b.key + '" ' + tabAttributes(b, active) + '>' +
      '<span class="corp-tab__icon"><i data-lucide="' + b.icon + '"></i></span>' +
      '<span class="corp-tab__text">' +
        '<span class="corp-tab__name">' + b.name + '</span>' +
        '<span class="corp-tab__desc">' + b.desc + '</span>' +
      '</span>' +
    '</a>';
  }).join('');

  const shellHtml =
    '<div class="corp-shell">' +
      '<header class="corp-parent">' +
        '<div class="corp-parent__inner">' +
          '<a class="corp-brand" href="' + GROUP_PAGE + '"' + (onGroupPage ? ' aria-current="page"' : '') + '>' +
            '<img class="corp-brand__logo" src="' + ROOT + 'assets/img/logo.svg" alt="شعار نورث ستار">' +
            '<span class="corp-brand__text">' +
              '<span class="corp-brand__name">NorthStars Group</span>' +
              '<span class="corp-brand__tag">TRAVEL · ECOMMERCE · VENTURES</span>' +
            '</span>' +
          '</a>' +
          '<nav class="corp-parent__links" aria-label="المجموعة">' +
            '<a href="' + GROUP_PAGE + '"><i data-lucide="landmark"></i> <span>المجموعة</span></a>' +
            '<a href="' + WHATSAPP + '" target="_blank" rel="noopener"><i data-lucide="message-circle"></i> <span>تواصل معنا</span></a>' +
          '</nav>' +
        '</div>' +
      '</header>' +
      '<nav class="corp-tabs" aria-label="شركات المجموعة">' +
        '<div class="corp-tabs__inner"' + (workspaceMode ? ' role="tablist"' : '') + '>' + tabsHtml + '</div>' +
      '</nav>' +
    '</div>';

  const mount = document.getElementById('corp-shell');
  if (mount) mount.innerHTML = shellHtml;

  function drawIcons() {
    if (window.lucide) window.lucide.createIcons();
  }
  drawIcons();
  document.addEventListener('DOMContentLoaded', drawIcons);

  if (workspaceMode && mount) initWorkspace(mount);

  // -------------------------------------------------------
  // Workspace switching (main page only)
  // -------------------------------------------------------
  function initWorkspace(mount) {
    const tablist = mount.querySelector('[role="tablist"]');
    const tabs = Array.prototype.slice.call(tablist.querySelectorAll('.corp-tab'));
    const panels = BUSINESSES.map(function (b) { return document.getElementById('workspace-' + b.key); }).filter(Boolean);
    const skipLink = document.getElementById('skip-link');
    const scrollPositions = {};
    const panelLoads = {};
    let activeKey = null;

    function urlFor(key) {
      const url = new URL(location.href);
      if (key === 'travel') url.searchParams.delete('business');
      else url.searchParams.set('business', key);
      url.hash = '';
      return url;
    }

    function refreshTabs(key) {
      tabs.forEach(function (tab) {
        const active = tab.dataset.business === key;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
      });
      if (skipLink) skipLink.setAttribute('href', '#workspace-' + key);
    }

    function activate(key, options) {
      options = options || {};
      const changed = key !== activeKey;
      if (changed && activeKey) scrollPositions[activeKey] = window.scrollY;
      activeKey = key;
      refreshTabs(key);
      panels.forEach(function (panel) { panel.hidden = panel.dataset.business !== key; });
      if (options.push) history.pushState({ business: key }, '', urlFor(key));
      const panel = document.getElementById('workspace-' + key);
      const done = function () {
        if (options.restoreScroll !== false) window.scrollTo(0, scrollPositions[key] || 0);
      };
      if (panel && panel.dataset.src && !panel.dataset.loaded) loadPanel(panel).then(done, done);
      else done();
    }

    function loadPanel(panel) {
      if (panelLoads[panel.id]) return panelLoads[panel.id];
      panelLoads[panel.id] = (async function () {
        const src = panel.dataset.src;
        const base = new URL(src, location.href);
        panel.innerHTML = '<p class="workspace__loading">جارٍ التحميل…</p>';
        try {
          const response = await fetch(src);
          if (!response.ok) throw new Error('HTTP ' + response.status);
          const html = await response.text();
          const doc = new DOMParser().parseFromString(html, 'text/html');
          const prefix = panel.dataset.business === 'ecommerce' ? 'ec-' : 'vn-';
          const clones = Array.prototype.slice
            .call(doc.body.querySelectorAll(':scope > header, :scope > main, :scope > footer'))
            .map(function (el) { return el.cloneNode(true); });

          // Namespaced ids so the three experiences can live in one document
          const idMap = {};
          clones.forEach(function (el) {
            if (el.id) { idMap[el.id] = prefix + el.id; el.id = prefix + el.id; }
            el.querySelectorAll('[id]').forEach(function (node) {
              idMap[node.id] = prefix + node.id;
              node.id = prefix + node.id;
            });
          });
          clones.forEach(function (el) {
            el.querySelectorAll('a[href^="#"]').forEach(function (link) {
              const target = link.getAttribute('href').slice(1);
              if (idMap[target]) link.setAttribute('href', '#' + idMap[target]);
            });
            // Relative URLs are resolved against the page they came from
            ['href', 'src'].forEach(function (attr) {
              el.querySelectorAll('[' + attr + ']').forEach(function (node) {
                const value = node.getAttribute(attr);
                if (!value || value.charAt(0) === '#' || /^(mailto:|tel:|javascript:|data:)/i.test(value)) return;
                try { node.setAttribute(attr, new URL(value, base).href); } catch (e) { /* keep as-is */ }
              });
            });
          });

          panel.innerHTML = '';
          clones.forEach(function (el) { panel.appendChild(el); });

          // Inline behaviour of the fetched page (scripts injected this way do not run by themselves)
          doc.body.querySelectorAll(':scope > script:not([src])').forEach(function (old) {
            if (old.type && old.type !== 'text/javascript' && old.type !== 'module') return;
            const run = document.createElement('script');
            run.textContent = old.textContent;
            panel.appendChild(run);
          });

          panel.dataset.loaded = 'true';
          drawIcons();
        } catch (error) {
          panel.innerHTML = '<p class="workspace__loading">تعذّر تحميل هذه الشركة داخل الصفحة. ' +
            '<a href="' + src + '">افتح صفحتها مباشرة</a></p>';
          delete panelLoads[panel.id];
        }
      })();
      return panelLoads[panel.id];
    }

    const requested = new URLSearchParams(location.search).get('business');
    const start = BUSINESSES.some(function (b) { return b.key === requested; }) ? requested : 'travel';
    activate(start, { restoreScroll: false });

    window.addEventListener('popstate', function () {
      const key = new URLSearchParams(location.search).get('business');
      activate(BUSINESSES.some(function (b) { return b.key === key; }) ? key : 'travel');
    });

    tablist.addEventListener('click', function (event) {
      const tab = event.target.closest('.corp-tab');
      if (!tab) return;
      event.preventDefault();
      activate(tab.dataset.business, { push: true });
    });

    tablist.addEventListener('keydown', function (event) {
      const index = tabs.indexOf(document.activeElement);
      if (index === -1) return;
      const rtl = getComputedStyle(document.documentElement).direction === 'rtl';
      let next = null;
      if (event.key === 'ArrowRight') next = rtl ? index - 1 : index + 1;
      else if (event.key === 'ArrowLeft') next = rtl ? index + 1 : index - 1;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      if (next === null) return;
      event.preventDefault();
      const tab = tabs[(next + tabs.length) % tabs.length];
      tab.focus();
      activate(tab.dataset.business, { push: true });
    });
  }
})();
