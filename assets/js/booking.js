// Northstar Travel – booking journey (4-step wizard)
// Packages are read from the rendered cards, so the package section
// remains the single source of truth for titles, cities and prices.
(function () {
  'use strict';

  /* ===========================================
     PAYMENT CONFIG
     Fill these in after setting up Stripe Malaysia
     (FPX + cards, MYR). Empty values fall back to
     the WhatsApp handoff. See README > Payments.
  =========================================== */
  const PAYMENT = {
    links: {
      full: '',    // optional generic link – unused while byPackage covers every package
      deposit: '', // optional generic deposit link
      // One live Payment Link per package (fixed amounts = base prices).
      byPackage: {
        'malaysia-0:full': 'https://buy.stripe.com/00wdRb2UxfMpdgs0rScjS00',
        'malaysia-0:deposit': 'https://buy.stripe.com/28E00l3YB1Vz7W8b6wcjS01',
        'malaysia-1:full': 'https://buy.stripe.com/4gM4gB2UxdEh3FS7UkcjS02',
        'malaysia-1:deposit': 'https://buy.stripe.com/4gM3cx3YB1Vz7W80rScjS03',
        'malaysia-2:full': 'https://buy.stripe.com/dRm8wRfHj57Lcco0rScjS04',
        'malaysia-2:deposit': 'https://buy.stripe.com/3cI5kF3YB57Lekw0rScjS05',
        // Entry products – live links created via create-stripe-links.ps1
        'malaysia-3:full': 'https://buy.stripe.com/14AbJ352F57Lekw3E4cjS0q',   // KL City Day Tour RM 180
        'malaysia-4:full': 'https://buy.stripe.com/dRm3cxeDf1Vz1xK8YocjS0r',   // Airport Transfer RM 150
        'malaysia-5:full': 'https://buy.stripe.com/eVqfZj8eR0Rv6S46QgcjS0s',   // Langkawi 3-Day RM 1,200
        'malaysia-5:deposit': 'https://buy.stripe.com/3cI9AV0Mp2ZD90c7UkcjS0t',
        // RM 10 discovery package – KEPT UNCHANGED (shifted to index 6 by new cards)
        'malaysia-6:full': 'https://buy.stripe.com/cNicN7eDf43H5O0gqQcjS0p',
        'thailand-0:full': 'https://buy.stripe.com/4gM4gBamZ1Vz6S4a2scjS06',
        'thailand-0:deposit': 'https://buy.stripe.com/14A6oJ66Jas53FS6QgcjS07',
        'thailand-1:full': 'https://buy.stripe.com/28E00l9iV57L90c6QgcjS08',
        'thailand-1:deposit': 'https://buy.stripe.com/bJe6oJ9iVdEhfoA5MccjS09',
        'thailand-2:full': 'https://buy.stripe.com/cNi3cx66JdEh4JW8YocjS0a',
        'thailand-2:deposit': 'https://buy.stripe.com/eVqfZjbr3gQtgsE7UkcjS0b',
        // New entry product: Bangkok 4-Day
        'thailand-3:full': 'https://buy.stripe.com/eVq6oJ66J7fTdgsfmMcjS0u',
        'thailand-3:deposit': 'https://buy.stripe.com/6oUcN70MpeIla4g0rScjS0v',
        'indonesia-2:full': 'https://buy.stripe.com/3cI14pfHjgQtdgs0rScjS0g',
        'indonesia-2:deposit': 'https://buy.stripe.com/eVq5kFcv7gQt4JWb6wcjS0h',
        // New entry product: Bali 4-Day
        'indonesia-3:full': 'https://buy.stripe.com/4gM9AVgLn1Vz6S45MccjS0w',
        'indonesia-3:deposit': 'https://buy.stripe.com/28EaEZ1Qt1Vzb8ka2scjS0x',
        'singapore-0:full': 'https://buy.stripe.com/00weVfgLn1Vz7W82A0cjS0i',
        'singapore-0:deposit': 'https://buy.stripe.com/7sY14pdzbdEh90c6QgcjS0j',
        // New entry product: Singapore 3-Day
        'singapore-1:full': 'https://buy.stripe.com/8x214p1QtgQtb8k7UkcjS0y',
        'singapore-1:deposit': 'https://buy.stripe.com/28EbJ3amZ8jX6S41vWcjS0z',
        'turkey-0:full': 'https://buy.stripe.com/5kQ5kF0MpdEh6S42A0cjS0k',
        'turkey-0:deposit': 'https://buy.stripe.com/9B63cx2Ux7fT90cgqQcjS0l',
        'turkey-1:full': 'https://buy.stripe.com/eVq5kF2Ux6bP6S4a2scjS0m',
        'turkey-1:deposit': 'https://buy.stripe.com/cNi6oJ66J2ZDekweiIcjS0n',
        // New entry product: Cappadocia 4-Day
        'turkey-2:full': 'https://buy.stripe.com/7sY6oJeDf1Vz7W87UkcjS0A',
        'turkey-2:deposit': 'https://buy.stripe.com/fZu9AV2Ux0Rv0tGgqQcjS0B',
        // Standalone services (extra services section)
        'services-0:full': 'https://buy.stripe.com/dRm3cx66JdEhb8kfmMcjS0C',   // Halal food tour
        'services-1:full': 'https://buy.stripe.com/5kQ6oJ52FeIl90c2A0cjS0D',   // Private driver day
        'services-2:full': 'https://buy.stripe.com/7sYfZjfHjbw92BO3E4cjS0E',   // Trip planning
        'services-3:full': 'https://buy.stripe.com/9B65kFdzb9o12BO3E4cjS0F',   // eSIM
        'services-4:full': 'https://buy.stripe.com/14AfZj1Qt2ZDccob6wcjS0G',   // Travel insurance
        'services-5:full': 'https://buy.stripe.com/fZu6oJamZdEhb8k3E4cjS0I'    // Female-only guide day (RM 450)
      }
    },
    depositRate: 0.2, // default booking deposit
    // Per-package payment policy overrides, e.g.
    // 'turkey-1': { depositRate: 0.3, installments: false }
    packageSchemes: {},
    installments: { enabled: true, months: 3, minTotal: 3000 },
    bank: {           // manual transfer fallback (Maybank)
      bankName: 'Maybank',
      accountName: 'North Star Services',
      accountNumber: '564427998055'
    }
  };

  /* Seasonal pricing – hotel rates rise in peak periods, so the package
     price follows the chosen travel date. A rule matches a date range:
       - MM-DD ranges repeat every year (may wrap over New Year)
       - YYYY-MM-DD ranges pin exact dates (Eid etc. shift every year)
     The first matching rule wins. Add/remove rules freely. */
  const SEASONS = [
    { label: 'موسم الذروة – كريسماس ورأس السنة', from: '12-15', to: '01-10', multiplier: 1.3 },
    { label: 'عيد الفطر', from: '2027-03-18', to: '2027-03-25', multiplier: 1.25 },
    { label: 'عطلة المدارس في ماليزيا', from: '05-25', to: '06-10', multiplier: 1.15 }
  ];

  /* Quote-lead capture (free quote form) */
  const QUOTE_ENDPOINT = '/api/lead';

  const WA_NUMBER = '601157829925';
  const DRAFT_KEY = 'northstar-booking-draft';
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => [...(root || document).querySelectorAll(sel)];
  const tr = (s) => (window.t ? window.t(s) : s);

  /* Add-ons priced separately – appended to the order total.
     Keep Arabic source text here; translate with tr() when rendering. */
  const ADDONS = [
    { id: 'insurance', label: 'تأمين سفر', price: 120, note: '(لشخص واحد، 30 يومًا)' },
    { id: 'room-upgrade', label: 'ترقية الغرفة', price: 200, note: '(لليلة واحدة)' },
    { id: 'fast-track', label: 'Fast Track المطار', price: 80, note: '(لكل اتجاه)' },
    { id: 'photographer', label: 'مصور فوتوغرافي', price: 350, note: '(جلسة تصوير لمدة ساعتين)' },
    { id: 'esim', label: 'شرائح إنترنت إضافية', price: 50, note: '(لجهاز إضافي)' }
  ];


  const NS = window.Northstar || {};
  const formatNumber = NS.formatNumber || ((n) => n.toLocaleString('en-US'));
  const convert = NS.convert || ((n) => n);
  const currencyLabel = NS.currencyLabel || (() => 'ر.م');
  const showToast = NS.showToast || (() => {});
  const formatMoney = (myr) => formatNumber(convert(myr)) + ' ' + currencyLabel();
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Label of the selected guest option in the current language
  const guestLabel = () => (wizGuests && wizGuests.options[state.guestsIndex] ? wizGuests.options[state.guestsIndex].textContent : '');

  /* ---------- Read the packages from the cards ---------- */
  const countryNameSrc = {};
  $$('.tab-btn').forEach(btn => {
    countryNameSrc[btn.getAttribute('data-tab')] = btn.textContent.trim();
  });
  // The services grid has no country tab of its own
  countryNameSrc.services = countryNameSrc.services || 'خدمات إضافية';

  const packages = [];
  $$('.tab-panel, [data-packages]').forEach(panel => {
    const country = panel.id.replace('panel-', '');
    $$('.currency-value', panel).forEach((priceEl, i) => {
      const card = priceEl.closest('[class*="rounded-2xl"]');
      if (!card) return;
      const titleEl = $('h3', card);
      const citiesEl = $('h3 ~ p, p', card);
      packages.push({
        id: country + '-' + i,
        country,
        card,
        titleSrc: titleEl ? titleEl.textContent.trim() : '',
        citiesSrc: citiesEl ? citiesEl.textContent.trim() : '',
        myr: parseFloat(priceEl.getAttribute('data-myr'))
      });
    });
  });

  const packageById = (id) => packages.find(p => p.id === id);
  const packageTitle = (p) => tr(p.titleSrc);
  const packageCities = (p) => tr(p.citiesSrc);
  const countryName = (p) => tr(countryNameSrc[p.country] || p.country);

  /* ---------- Wizard elements ---------- */
  const form = $('#bookingWizard');
  if (!form) return;

  const panels = $$('.wizard-panel', form);
  const stepItems = $$('#wizardStepper [data-step]');
  const wizPackage = $('#wizPackage');
  const wizDate = $('#wizDate');
  const wizGuests = $('#wizGuests');
  const wizNotes = $('#wizNotes');
  const wizName = $('#wizName');
  const wizPhone = $('#wizPhone');
  const wizEmail = $('#wizEmail');
  const wizMarketing = $('#wizMarketing');
  const wizSummary = $('#wizSummary');
  const wizConsent = $('#wizConsent');
  const nextBtn = $('#wizNext');
  const backBtn = $('#wizBack');
  const submitBtn = $('#wizSubmit');
  const errorEl = $('#wizError');
  const successPanel = $('#wizardSuccess');

  const state = {
    step: 1,
    pkgId: '',
    date: '',
    guestsIndex: 0,
    notes: '',
    name: '',
    phone: '',
    email: '',
    payMode: 'full',      // full | deposit | installments
    payChannel: 'online', // online | transfer | call
    addons: {},           // addonId -> true/false
    marketingOptIn: false // opt-in for marketing messages
  };

  const todayIso = new Date().toISOString().split('T')[0];
  if (wizDate) wizDate.min = todayIso;
  const heroDate = document.getElementById('dateInput');
  if (heroDate) heroDate.min = todayIso;

  /* ---------- Helpers ---------- */
  function showError(message) {
    if (!errorEl) return;
    errorEl.textContent = message;
    errorEl.classList.toggle('hidden', !message);
  }

  function payAmount(total) {
    const deposit = depositAmount(total);
    return state.payMode === 'full' || deposit < 1 ? total : deposit;
  }

  // Payment policy of the selected package (deposit rate, installments)
  function schemeFor(pkgId) {
    const override = (PAYMENT.packageSchemes || {})[pkgId] || {};
    const installments = PAYMENT.installments || {};
    return {
      depositRate: override.depositRate != null ? override.depositRate : PAYMENT.depositRate,
      installments: override.installments != null ? override.installments : !!installments.enabled,
      installmentMonths: installments.months || 3,
      installmentMin: installments.minTotal || 0
    };
  }

  function depositAmount(total) {
    return Math.round((total * schemeFor(state.pkgId).depositRate) / 10) * 10;
  }

  function inRange(dateStr, from, to) {
    const md = dateStr.slice(5);
    if (from.length === 5 && to.length === 5) {
      return from <= to ? md >= from && md <= to : md >= from || md <= to;
    }
    return dateStr >= from && dateStr <= to;
  }

  function seasonFor(dateStr) {
    if (!dateStr) return { label: '', multiplier: 1 };
    return SEASONS.find(s => inRange(dateStr, s.from, s.to)) || { label: '', multiplier: 1 };
  }

  // Package price for the chosen travel date (seasonal adjustment applied)
  function quote(base) {
    // Seasonal rules apply to trips only – never to symbolic amounts or standalone services
    const isService = String(state.pkgId).indexOf('services-') === 0;
    const season = base >= 50 && !isService ? seasonFor(state.date) : { label: '', multiplier: 1 };
    const raw = base * season.multiplier;
    const addonTotal = ADDONS.reduce((sum, a) => (state.addons[a.id] ? sum + a.price : sum), 0);
    const total = Math.round((raw + addonTotal) / 10) * 10;
    return {
      total,
      season,
      base: raw,
      addonTotal
    };
  }

  function paymentLink(mode) {
    const current = packageById(state.pkgId);
    const q = quote(current ? current.myr : 0);
    // Fixed-amount Payment Links cannot reflect seasonal surcharges, so in a
    // peak season the order goes through WhatsApp for a manual quote instead.
    if (q.season.label) return '';
    // The Stripe deposit links were created for exactly 20%
    if (mode === 'deposit' && schemeFor(state.pkgId).depositRate !== 0.2) return '';
    // No deposit link for symbolic amounts that cannot be split
    if (mode === 'deposit' && depositAmount(q.total) < 1) return '';
    const byPackage = PAYMENT.links.byPackage || {};
    return byPackage[state.pkgId + ':' + mode] || byPackage[state.pkgId] || PAYMENT.links[mode] || '';
  }

  function updateSubmitLabel() {
    if (!submitBtn) return;
    // Online full/deposit payments always lead to Stripe now: fixed link or dynamic checkout
    const canPayNow = state.payChannel === 'online' && state.payMode !== 'installments';
    submitBtn.textContent = canPayNow ? tr('ادفع الآن') : tr('تأكيد الطلب');
  }

  function makeRef() {
    const d = new Date();
    const stamp = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
    return 'NS-' + stamp + '-' + rand;
  }

  function syncState() {
    state.pkgId = wizPackage ? wizPackage.value : state.pkgId;
    state.date = wizDate ? wizDate.value : state.date;
    state.guestsIndex = wizGuests ? wizGuests.selectedIndex : state.guestsIndex;
    state.notes = wizNotes ? wizNotes.value.trim() : state.notes;
    state.name = wizName ? wizName.value.trim() : state.name;
    state.phone = wizPhone ? wizPhone.value.trim() : state.phone;
    state.email = wizEmail ? wizEmail.value.trim() : state.email;
    saveDraft();
  }

  function saveDraft() {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function restoreDraft() {
    try {
      const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null');
      if (!draft || !draft.pkgId) return;
      Object.assign(state, draft);
      if (wizPackage) wizPackage.value = state.pkgId;
      if (wizDate) wizDate.value = state.date;
      if (wizGuests && state.guestsIndex != null) wizGuests.selectedIndex = state.guestsIndex;
      if (wizNotes) wizNotes.value = state.notes;
      if (wizName) wizName.value = state.name;
      if (wizPhone) wizPhone.value = state.phone;
      if (wizEmail) wizEmail.value = state.email;
    } catch (e) { /* ignore */ }
  }

  /* ---------- Package select ---------- */
  function populatePackageSelect() {
    if (!wizPackage) return;
    const current = wizPackage.value || state.pkgId;
    wizPackage.innerHTML = '';
    const byCountry = {};
    packages.forEach(p => (byCountry[p.country] = byCountry[p.country] || []).push(p));
    Object.entries(byCountry).forEach(([country, list]) => {
      const group = document.createElement('optgroup');
      group.label = tr(countryNameSrc[country] || country);
      list.forEach(p => {
        const option = document.createElement('option');
        option.value = p.id;
        option.textContent = packageTitle(p) + ' – ' + formatMoney(p.myr);
        group.appendChild(option);
      });
      wizPackage.appendChild(group);
    });
    if (packages.some(p => p.id === current)) wizPackage.value = current;
    renderPackageCards();
  }

  let scrollToAdvance = false;

  function renderPackageCards() {
    const box = document.getElementById('wizPackageCards');
    if (!box || !wizPackage) return;
    box.innerHTML = '';
    packages.forEach(p => {
      const selected = wizPackage.value === p.id;
      const card = document.createElement('div');
      card.setAttribute('role', 'button');
      card.tabIndex = 0;
      card.className = 'text-start border rounded-xl px-4 py-3 transition-colors cursor-pointer ' + (selected ? 'border-emerald-500 bg-emerald-50' : 'border-emerald-100 hover:border-emerald-300');
      card.setAttribute('aria-pressed', String(selected));
      const title = document.createElement('span');
      title.className = 'block font-display font-bold text-sm text-ocean-700';
      title.textContent = countryName(p) + ' · ' + packageTitle(p);
      const meta = document.createElement('span');
      meta.className = 'flex items-center justify-between gap-2 text-xs text-ocean-400 mt-1';
      const cities = document.createElement('span');
      cities.textContent = packageCities(p);
      const price = document.createElement('span');
      price.className = 'font-bold text-emerald-600 shrink-0';
      price.textContent = formatMoney(p.myr);
      meta.append(cities, price);
      card.append(title, meta);

      // Immediately visible "continue" action once selected (the list is long on mobile)
      if (selected) {
        const advance = document.createElement('button');
        advance.type = 'button';
        advance.className = 'mt-3 w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm px-4 py-2.5 rounded-full transition-colors';
        advance.textContent = tr('متابعة');
        advance.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const next = document.getElementById('wizNext');
          if (next) next.click();
        });
        card.appendChild(advance);
        if (scrollToAdvance) {
          scrollToAdvance = false;
          setTimeout(() => advance.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
        }
      }

      const choose = () => {
        wizPackage.value = p.id;
        scrollToAdvance = true;
        wizPackage.dispatchEvent(new Event('change'));
      };
      card.addEventListener('click', choose);
      card.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose(); }
      });
      box.appendChild(card);
    });
  }

  function renderPackageInfo() {
    const box = $('#wizPackageInfo');
    const p = packageById(wizPackage ? wizPackage.value : state.pkgId);
    if (!box) return;
    if (!p) {
      box.textContent = tr('اختر باقة لعرض تفاصيلها.');
      return;
    }
    box.innerHTML = '';
    const row = document.createElement('div');
    row.className = 'flex flex-wrap items-center justify-between gap-3';
    const info = document.createElement('div');
    const title = document.createElement('strong');
    title.className = 'text-ocean-700 block';
    title.textContent = countryName(p) + ' · ' + packageTitle(p);
    const cities = document.createElement('span');
    cities.textContent = packageCities(p);
    info.append(title, cities);
    const q = quote(p.myr);
    const price = document.createElement('div');
    price.className = 'font-display font-black text-lg text-emerald-600';
    price.textContent = formatMoney(q.total);
    if (q.season.label) {
      const badge = document.createElement('div');
      badge.className = 'text-[11px] font-bold text-gold-600';
      badge.textContent = tr(q.season.label);
      price.appendChild(badge);
    }
    row.append(info, price);
    box.appendChild(row);
  }

  /* ---------- Steps ---------- */
  function renderStep() {
    panels.forEach(p => p.classList.toggle('hidden', Number(p.dataset.panel) !== state.step));
    stepItems.forEach(li => {
      const n = Number(li.dataset.step);
      const active = n === state.step;
      const done = n < state.step;
      li.classList.toggle('text-emerald-600', active || done);
      li.classList.toggle('text-ocean-400', !(active || done));
      li.classList.toggle('border-emerald-500', active);
      li.classList.toggle('border-transparent', !active);
      li.classList.toggle('cursor-pointer', done);
      li.classList.toggle('cursor-default', !done);
      const num = li.querySelector('.step-num');
      if (num) {
        num.classList.toggle('bg-emerald-600', active || done);
        num.classList.toggle('text-white', active || done);
        num.classList.toggle('bg-emerald-50', !(active || done));
        num.classList.toggle('text-emerald-600', !(active || done));
        num.textContent = done ? '✓' : String(n);
      }
    });
    if (backBtn) {
      backBtn.classList.toggle('hidden', state.step === 1);
      backBtn.classList.toggle('inline-flex', state.step !== 1);
    }
    if (nextBtn) {
      nextBtn.classList.toggle('hidden', state.step === 4);
      nextBtn.classList.toggle('inline-flex', state.step !== 4);
    }
    if (submitBtn) {
      submitBtn.classList.toggle('hidden', state.step !== 4);
      submitBtn.classList.toggle('inline-flex', state.step === 4);
      if (state.step === 4) updateSubmitLabel();
    }
    if (state.step === 4) renderSummary();
  }

  // Completed steps in the stepper are clickable
  stepItems.forEach(li => {
    li.addEventListener('click', () => {
      const target = Number(li.dataset.step);
      if (target < state.step) {
        syncState();
        state.step = target;
        renderStep();
      }
    });
  });

  function validateStep() {
    if (state.step === 1) {
      if (!wizPackage || !wizPackage.value) {
        showError(tr('الرجاء اختيار الباقة أولًا.'));
        return false;
      }
    }
    if (state.step === 2) {
      if (!wizDate.value) {
        showError(tr('الرجاء تحديد تاريخ السفر.'));
        wizDate.reportValidity();
        return false;
      }
      if (wizDate.value < wizDate.min) {
        showError(tr('لا يمكن اختيار تاريخ في الماضي.'));
        return false;
      }
    }
    if (state.step === 3) {
      for (const field of [wizName, wizPhone, wizEmail]) {
        if (!field.reportValidity()) return false;
      }
    }
    showError('');
    return true;
  }

  /* ---------- Summary ---------- */
  function paymentOptionsHtml() {
    const p = packageById(state.pkgId);
    const total = quote(p ? p.myr : 0).total;
    const deposit = depositAmount(total);
    const scheme = schemeFor(state.pkgId);
    const depositPct = Math.round(scheme.depositRate * 100);
    const canInstallments = scheme.installments && total >= scheme.installmentMin;

    const radio = (group, value, checked, label) =>
      '<label class="flex items-center gap-2 cursor-pointer"><input type="radio" name="' + group + '" value="' + value + '" class="accent-emerald-600"' + (checked ? ' checked' : '') + '> ' + label + '</label>';

    let hint;
    if (state.payMode === 'installments') {
      hint = tr('التقسيط يتم عبر فواتير Stripe يرسلها لكم الفريق بعد تأكيد الطلب.');
    } else if (state.payChannel === 'online') {
      hint = tr('الدفع الآمن عبر Stripe — بطاقة ائتمانية أو FPX.');
    } else if (state.payChannel === 'transfer') {
      hint = tr('سيتواصل معكم الفريق بتفاصيل التحويل البنكي.');
    } else {
      hint = tr('اتصلوا بنا على +60 11-5782 9925 وسنسعد بخدمتكم هاتفيًا.');
    }

    let html = '<div class="px-4 py-4 bg-sand-50">' +
      '<p class="font-bold text-ocean-700 mb-2">' + tr('خطة الدفع') + '</p>' +
      '<div class="flex flex-col sm:flex-row flex-wrap gap-3 text-sm">' +
      radio('payMode', 'full', state.payMode === 'full', tr('دفع كامل المبلغ') + ' (' + formatMoney(total) + ')') +
      (deposit >= 1 ? radio('payMode', 'deposit', state.payMode === 'deposit', tr('دفعة حجز') + ' ' + depositPct + '% (' + formatMoney(deposit) + ')') : '') +
      (canInstallments ? radio('payMode', 'installments', state.payMode === 'installments', tr('تقسيط') + ' (' + scheme.installmentMonths + ' ' + tr('دفعات') + ')') : '') +
      '</div>' +
      '<p class="font-bold text-ocean-700 mb-2 mt-4">' + tr('قناة الدفع') + '</p>' +
      '<div class="flex flex-col sm:flex-row flex-wrap gap-3 text-sm">' +
      radio('payChannel', 'online', state.payChannel === 'online', tr('الدفع الإلكتروني الآن')) +
      radio('payChannel', 'transfer', state.payChannel === 'transfer', tr('التحويل البنكي')) +
      radio('payChannel', 'call', state.payChannel === 'call', tr('حجز هاتفي أو زيارة المكتب')) +
      '</div>' +
      '<div class="flex flex-wrap items-center gap-2 mt-4 text-[11px] text-ocean-500">' +
      '<span class="font-bold text-ocean-700">' + tr('وسائل الدفع:') + '</span>' +
      ['Visa', 'Mastercard', 'AMEX', 'GrabPay', 'Alipay', 'FPX', 'Maybank'].map(m => '<span class="border border-emerald-100 rounded-md px-2 py-0.5 font-bold">' + m + '</span>').join('') +
      '</div>' +
      '<p class="text-[11px] text-ocean-400 mt-2">' + hint + '</p>' +
      (NS.getCurrency && NS.getCurrency() !== 'MYR'
        ? '<p class="text-[11px] text-ocean-400 mt-1">' + tr('الدفع النهائي عبر Stripe يتم بالرنغت الماليزي (MYR) — الأسعار المعروضة تقديرية.') + '</p>'
        : '') +
      '</div>';

    // Add-ons
    let addonHtml = '';
    if (ADDONS.length) {
      addonHtml = '<div class="px-4 py-4 bg-sand-50 border-t border-emerald-50 mt-4">' +
        '<p class="font-bold text-ocean-700 mb-3">' + tr('خدمات إضافية') + '</p>' +
        '<div class="grid sm:grid-cols-2 gap-3 text-sm">';
      ADDONS.forEach(function (a) {
        const checked = state.addons[a.id] ? ' checked' : '';
        addonHtml += '<label class="flex items-start gap-3 cursor-pointer border border-emerald-100 rounded-xl p-3 hover:bg-emerald-50 transition-colors">' +
          '<input type="checkbox" name="addon-' + a.id + '" value="true" class="mt-1 accent-emerald-600 shrink-0"' + checked + '>' +
          '<div class="flex-1"><div class="font-bold text-ocean-700">' + tr(a.label) + '</div>' +
          '<div class="text-[11px] text-ocean-400">' + tr(a.note) + '</div>' +
          '<div class="text-emerald-600 font-bold mt-1">' + formatMoney(a.price) + '</div></div></label>';
      });
      addonHtml += '</div></div>';
    }
    html += addonHtml;
    if (state.payChannel === 'transfer' && PAYMENT.bank.accountNumber) {
      html += '<div class="px-4 py-4 bg-sand-50 border-t border-emerald-50 text-sm">' +
        '<p class="font-bold text-ocean-700 mb-2">' + tr('التحويل البنكي') + '</p>' +
        '<p>' + PAYMENT.bank.bankName + ' · ' + PAYMENT.bank.accountName + '</p>' +
        '<p dir="ltr" class="font-bold">' + PAYMENT.bank.accountNumber + '</p></div>';
    }
    return html;
  }

  function renderSummary() {
    const p = packageById(state.pkgId);
    const q = quote(p ? p.myr : 0);
    const total = q.total;
    const rows = [
      [tr('الباقة'), p ? countryName(p) + ' · ' + packageTitle(p) : '–'],
      [tr('المدن'), p ? packageCities(p) : '–'],
      [tr('تاريخ السفر'), state.date || '–'],
      ...(q.season.label ? [[tr('الموسم'), tr(q.season.label) + ' (+' + Math.round((q.season.multiplier - 1) * 100) + '%)']] : []),
      [tr('الضيوف'), guestLabel()],
      [tr('الاسم'), state.name],
      [tr('الجوال'), state.phone],
      [tr('البريد'), state.email]
    ];
    if (state.notes) rows.push([tr('ملاحظات'), state.notes]);
    rows.push([tr('السعر التقديري'), formatMoney(total)]);
    rows.push([tr('دفعة اليوم'), formatMoney(payAmount(total))]);
    if (q.addonTotal > 0) rows.push([tr('الخدمات الإضافية'), formatMoney(q.addonTotal)]);
    wizSummary.innerHTML = rows.map(([k, v]) =>
      '<div class="flex items-start justify-between gap-4 px-4 py-3"><span class="text-ocean-400 shrink-0">' + escapeHtml(k) + '</span><span class="text-ocean-700 font-bold text-end" dir="auto">' + escapeHtml(v) + '</span></div>'
    ).join('') + paymentOptionsHtml();
    wizSummary.querySelectorAll('input[name="payMode"], input[name="payChannel"]').forEach(radio => {
      radio.addEventListener('change', () => {
        if (radio.name === 'payMode') state.payMode = radio.value;
        else state.payChannel = radio.value;
        saveDraft();
        renderSummary();
        updateSubmitLabel();
      });
    });
    ADDONS.forEach(function (a) {
      var cb = wizSummary.querySelector('input[name="addon-' + a.id + '"]');
      if (cb) {
        cb.addEventListener('change', function () {
          state.addons[a.id] = cb.checked;
          saveDraft();
          renderSummary();
          updateSubmitLabel();
        });
      }
    });
  }

  /* ---------- Messages ---------- */
  function buildMessage(ref) {
    const p = packageById(state.pkgId);
    const q = quote(p ? p.myr : 0);
    const total = q.total;
    const lines = [
      'مرحبًا Northstar Travel 👋',
      'أرغب بتأكيد طلب حجز:',
      '• رقم الطلب: ' + ref,
      '• الباقة: ' + (p ? countryName(p) + ' · ' + packageTitle(p) : '–'),
      '• المدن: ' + (p ? packageCities(p) : '–'),
      '• تاريخ السفر: ' + (state.date || '–'),
      '• الضيوف: ' + guestLabel(),
      '• الاسم: ' + state.name,
      '• الجوال: ' + state.phone,
      '• البريد: ' + state.email
    ];
    if (state.notes) lines.push('• ملاحظات: ' + state.notes);
    if (q.season.label) lines.push('• الموسم: ' + q.season.label + ' (+' + Math.round((q.season.multiplier - 1) * 100) + '%)');
    ADDONS.forEach(function (a) {
      if (state.addons[a.id]) lines.push('• إضافة: ' + tr(a.label) + ' (' + formatMoney(a.price) + ')');
    });
    if (q.addonTotal > 0) lines.push('• إجمالي الإضافات: ' + formatMoney(q.addonTotal));
    lines.push('• السعر التقديري: ' + formatMoney(total));
    lines.push('• دفعة اليوم (' + (state.payMode === 'full' ? '100%' : Math.round(schemeFor(state.pkgId).depositRate * 100) + '%') + '): ' + formatMoney(payAmount(total)));
    lines.push('• خطة الدفع: ' + (state.payMode === 'full' ? 'دفع كامل' : state.payMode === 'deposit' ? 'دفعة حجز' : 'تقسيط'));
    lines.push('• قناة الدفع المفضلة: ' + (state.payChannel === 'online' ? 'الدفع الإلكتروني' : state.payChannel === 'transfer' ? 'التحويل البنكي' : 'اتصال هاتفي / زيارة المكتب'));
    if (state.marketingOptIn) lines.push('• موافق على تلقي العروض والتحديثات: نعم');
    return lines.join('\n');
  }

  /* ---------- Success ---------- */
  function renderSuccess(ref, message, paymentLink) {
    form.classList.add('hidden');
    const stepper = $('#wizardStepper');
    if (stepper) stepper.classList.add('hidden');
    successPanel.classList.remove('hidden');
    $('#wizRef').textContent = ref;

    const wa = $('#wizWhatsApp');
    if (wa) wa.href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(message);

    const payBtn = $('#wizPay');
    if (payBtn) {
      payBtn.classList.toggle('hidden', !paymentLink);
      payBtn.classList.toggle('inline-flex', !!paymentLink);
      if (paymentLink) payBtn.href = paymentLink;
    }

    const note = $('#wizSuccessNote');
    if (note) {
      note.textContent = paymentLink
        ? tr('أكملوا الدفع عبر الرابط الآمن (FPX أو بطاقة) لتثبيت الحجز، وسيتواصل معكم مستشار السفر لتأكيد التفاصيل النهائية.')
        : state.payChannel === 'call'
          ? tr('سيتصل بكم فريقنا على الرقم الذي أدخلتموه. يمكنكم أيضًا الاتصال بنا مباشرة على +60 11-5782 9925.')
          : tr('سيتواصل معكم مستشار السفر عبر واتساب لتأكيد التوفر والسعر النهائي وطريقة الدفع. احتفظوا برقم الطلب المرجعي.');
    }

    if (window.lucide) lucide.createIcons();
    successPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function resetWizard() {
    state.step = 1;
    state.pkgId = '';
    state.date = '';
    state.notes = '';
    state.name = '';
    state.phone = '';
    state.email = '';
    state.payMode = 'full';
    state.payChannel = 'online';
    form.reset();
    try { sessionStorage.removeItem(DRAFT_KEY); } catch (e) { /* ignore */ }
    successPanel.classList.add('hidden');
    const stepper = $('#wizardStepper');
    if (stepper) stepper.classList.remove('hidden');
    form.classList.remove('hidden');
    populatePackageSelect();
    renderPackageInfo();
    renderStep();
  }

  /* ---------- Navigation & submission ---------- */
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (!validateStep()) return;
      if (!state.started) {
        state.started = true;
        if (NS.track) NS.track('wizard_start');
      }
      syncState();
      state.step = Math.min(4, state.step + 1);
      renderStep();
      if (NS.track) NS.track('wizard_step_' + state.step);
    });
  }

  if (backBtn) {
    backBtn.addEventListener('click', () => {
      showError('');
      state.step = Math.max(1, state.step - 1);
      renderStep();
    });
  }

  if (wizPackage) {
    wizPackage.addEventListener('change', () => {
      state.pkgId = wizPackage.value;
      renderPackageInfo();
      renderPackageCards();
      saveDraft();
    });
  }

  // Mobile: collapse the extra search fields behind a toggle
  const searchMoreToggle = document.getElementById('searchMoreToggle');
  if (searchMoreToggle) {
    searchMoreToggle.addEventListener('click', () => {
      let expanded = false;
      document.querySelectorAll('#searchForm [data-collapsible]').forEach(field => {
        field.classList.toggle('max-md:hidden');
        expanded = !field.classList.contains('max-md:hidden');
      });
      const label = searchMoreToggle.querySelector('span');
      if (label) label.textContent = tr(expanded ? 'خيارات أقل' : 'خيارات أكثر');
      const icon = searchMoreToggle.querySelector('svg');
      if (icon) icon.classList.toggle('rotate-180', expanded);
    });
  }

  if (wizDate) {
    wizDate.addEventListener('change', () => {
      state.date = wizDate.value;
      renderPackageInfo();
      if (state.step === 4) renderSummary();
      saveDraft();
    });
  }

  if (wizMarketing) {
    wizMarketing.addEventListener('change', () => {
      state.marketingOptIn = wizMarketing.checked;
      saveDraft();
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (state.step !== 4) return;
    if (wizConsent && !wizConsent.checked) {
      showError(tr('الرجاء الموافقة على الشروط والأحكام للمتابعة.'));
      wizConsent.focus();
      return;
    }
    showError('');
    syncState();

    const ref = makeRef();
    const message = buildMessage(ref);
    const canPayNow = state.payChannel === 'online' && state.payMode !== 'installments';
    const link = canPayNow ? paymentLink(state.payMode) : '';
    let paymentLinkUrl = '';
    if (link) {
      // Payment Links accept client_reference_id (for reconciliation) and prefilled_email
      const params = ['client_reference_id=' + encodeURIComponent(ref)];
      if (state.email) params.push('prefilled_email=' + encodeURIComponent(state.email));
      paymentLinkUrl = link + (link.indexOf('?') !== -1 ? '&' : '?') + params.join('&');
      window.open(paymentLinkUrl, '_blank', 'noopener');
    } else if (canPayNow) {
      // No fixed link fits (peak season, deposit, add-ons): create a Stripe
      // Checkout Session with the exact amount. Open the window now so the
      // popup blocker sees a real user gesture.
      const pending = window.open('about:blank', '_blank');
      try {
        const res = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pkgId: state.pkgId, date: state.date, mode: state.payMode, ref,
            email: state.email, addons: Object.keys(state.addons).filter(k => state.addons[k])
          })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.url) paymentLinkUrl = data.url;
      } catch (err) { /* fall back to WhatsApp below */ }
      const target = paymentLinkUrl || ('https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(message));
      if (pending) pending.location.href = target;
      else window.open(target, '_blank', 'noopener');
    } else {
      window.open('https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(message), '_blank', 'noopener');
    }
    try {
      const history = JSON.parse(localStorage.getItem('northstar-orders') || '[]');
      const booked = packageById(state.pkgId);
      history.push({ ref, at: new Date().toISOString(), package: state.pkgId, date: state.date, name: state.name, amount: payAmount(quote(booked ? booked.myr : 0).total), addons: state.addons });
      localStorage.setItem('northstar-orders', JSON.stringify(history));
    } catch (err) { /* ignore */ }

    try { sessionStorage.removeItem(DRAFT_KEY); } catch (err) { /* ignore */ }
    // Keep the WhatsApp confirmation flow: after a Stripe payment the
    // customer can confirm the booking on WhatsApp in one click.
    const followUp = paymentLinkUrl
      ? 'مرحبًا Northstar Travel 👋\nأكملت الدفع للطلب ' + ref + '.\nأرجو تأكيد الحجز. شكرًا لكم!'
      : message;
    showToast(paymentLinkUrl ? tr('تم فتح صفحة الدفع الآمنة.') : tr('تم فتح واتساب لإرسال طلبكم.'));
    if (NS.track) NS.track(paymentLinkUrl ? 'pay_click' : 'order_whatsapp');
    renderSuccess(ref, followUp, paymentLinkUrl);
  });

  const restart = $('#wizRestart');
  if (restart) restart.addEventListener('click', resetWizard);

  /* ---------- Prefill from the search widget ---------- */
  const searchForm = $('#searchForm');
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const destSelect = $('#destInput');
      const guestsSelect = $('#guestsInput');
      const date = $('#dateInput') ? $('#dateInput').value : '';
      // Map by option index – option texts are translated, so never match on text
      const destCountryByIndex = ['malaysia', 'malaysia', 'malaysia', 'malaysia', 'thailand', 'indonesia', 'singapore', 'turkey', null];
      const country = destSelect ? destCountryByIndex[destSelect.selectedIndex] : null;
      const first = country ? packages.find(p => p.country === country) : null;
      if (first) {
        wizPackage.value = first.id;
        state.pkgId = first.id;
        renderPackageInfo();
      }
      if (date) wizDate.value = date;
      if (guestsSelect && wizGuests) wizGuests.selectedIndex = guestsSelect.selectedIndex;
      const context = document.getElementById('searchContext');
      if (context) {
        context.textContent = tr('نتيجة بحثكم:') + ' ' + destSelect.options[destSelect.selectedIndex].text + (date ? ' · ' + date : '');
        context.classList.remove('hidden');
      }
      syncState();
      state.step = first ? 2 : 1;
      renderStep();
      document.getElementById('book').scrollIntoView({ behavior: 'smooth' });
    });
  }

  /* ---------- Prefill from the package cards ---------- */
  packages.forEach(p => {
    const link = $('a[href="#book"]', p.card);
    if (!link) return;
    link.addEventListener('click', () => {
      wizPackage.value = p.id;
      state.pkgId = p.id;
      if (NS.track) NS.track('package_click');
      renderPackageInfo();
      state.step = 2;
      renderStep();
      saveDraft();
    });
  });

  /* ---------- Free quote lead form (validated) ---------- */
  const quoteForm = document.getElementById('quoteForm');
  const qSubmit = document.getElementById('qSubmit');
  const qSuccess = document.getElementById('qSuccess');
  const qError = document.getElementById('qError');

  function clearQuoteErrors() {
    if (qError) { qError.textContent = ''; qError.classList.add('hidden'); }
    ['qName', 'qPhone', 'qEmail'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.style.borderColor = '';
    });
  }

  function showQuoteError(msg, field) {
    if (qError) { qError.textContent = msg; qError.classList.remove('hidden'); }
    if (field) {
      field.style.borderColor = '#dc2626';
      field.focus();
    }
  }

  if (quoteForm && qSubmit) {
    quoteForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearQuoteErrors();

      const name = document.getElementById('qName').value.trim();
      const rawPhone = document.getElementById('qPhone').value.trim();
      const email = document.getElementById('qEmail').value.trim();
      const dest = document.getElementById('qDest').value;
      const notes = document.getElementById('qNotes').value.trim();
      const marketing = document.getElementById('qMarketing').checked;
      const honey = document.getElementById('qCompany');

      // Anti-spam honeypot: humans never see this field, so a filled value means a bot
      if (honey && honey.value) {
        quoteForm.reset();
        if (qSuccess) {
          qSuccess.classList.remove('hidden');
          setTimeout(() => qSuccess.classList.add('hidden'), 5000);
        }
        return;
      }

      // Logical validation before anything is sent
      if (name.length < 2) {
        showQuoteError(tr('الرجاء إدخال اسم صحيح (حرفان على الأقل).'), document.getElementById('qName'));
        return;
      }
      const phone = rawPhone.replace(/[\s\-().]/g, '');
      if (!/^\+?\d{7,15}$/.test(phone)) {
        showQuoteError(tr('الرجاء إدخال رقم جوال صحيح مع رمز الدولة (مثال: +966 5X XXX XXXX).'), document.getElementById('qPhone'));
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        showQuoteError(tr('الرجاء إدخال بريد إلكتروني صحيح.'), document.getElementById('qEmail'));
        return;
      }

      qSubmit.disabled = true;
      const originalLabel = qSubmit.innerHTML;
      qSubmit.innerHTML = tr('جاري الإرسال...');

      const payload = { name, phone, email, dest, notes, marketing, at: new Date().toISOString(), source: 'quote-form' };
      const waMsg = 'طلب عرض سعر جديد 📋\n• الاسم: ' + name + '\n• الجوال: ' + phone + '\n• البريد: ' + email + '\n• الوجهة: ' + dest + (notes ? '\n• ملاحظات: ' + notes : '') + '\n• موافق على العروض: ' + (marketing ? 'نعم' : 'لا');

      const done = () => {
        qSubmit.innerHTML = originalLabel;
        qSubmit.disabled = false;
        if (qSuccess) {
          qSuccess.classList.remove('hidden');
          setTimeout(() => qSuccess.classList.add('hidden'), 5000);
        }
      };

      try {
        const res = await fetch(QUOTE_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        // Whatever the server says, hand the lead to WhatsApp so it is never lost
        window.open('https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(waMsg), '_blank', 'noopener');
        quoteForm.reset();
        done();
        if (res.ok && NS.track) NS.track('quote_request');
      } catch (err) {
        window.open('https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(waMsg), '_blank', 'noopener');
        quoteForm.reset();
        done();
      }
    });
  }

  /* ---------- React to language / currency changes ---------- */
  document.addEventListener('langchange', () => {
    populatePackageSelect();
    renderPackageInfo();
    if (state.step === 4) renderSummary();
    updateSubmitLabel();
  });
  document.addEventListener('currencychange', () => {
    populatePackageSelect();
    renderPackageInfo();
    if (state.step === 4) renderSummary();
  });

  /* ---------- Init ---------- */
  populatePackageSelect();
  restoreDraft();
  renderPackageInfo();
  renderStep();
})();
