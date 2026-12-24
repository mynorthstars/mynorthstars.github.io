'use client';

import {
  ArrowLeft,
  Briefcase,
  Building2,
  Camera,
  Car,
  Check,
  Clapperboard,
  Clock4,
  Gift,
  GraduationCap,
  Heart,
  Home,
  MapPin,
  Plane,
  ShieldCheck,
  Smartphone,
  Stamp,
  Stethoscope,
  UserCheck,
  UserRound,
  UtensilsCrossed,
  type LucideIcon
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { translate, type Locale } from '@northstars/i18n';

import {
  COUNTRIES,
  DESTINATION_COUNTRIES,
  SERVICES,
  packagesByCountry,
  whatsappHref,
  type CountryKey,
  type ServiceProduct,
  type TravelProduct
} from '@/catalogue';

import { displayPrice, useCurrency } from './currency-context';
import { useTravelSearch } from './search-context';

const SERVICE_ICONS: Record<string, LucideIcon> = {
  'utensils-crossed': UtensilsCrossed,
  car: Car,
  'map-pin': MapPin,
  smartphone: Smartphone,
  'shield-check': ShieldCheck,
  'user-round': UserRound,
  camera: Camera,
  clapperboard: Clapperboard,
  'building-2': Building2,
  stethoscope: Stethoscope,
  'graduation-cap': GraduationCap,
  home: Home,
  stamp: Stamp,
  briefcase: Briefcase,
  heart: Heart,
  gift: Gift
};

/** Legacy inclusion icons, rendered per line. */
const INCLUSION_ICONS: Record<string, LucideIcon> = {
  plane: Plane,
  'building-2': Building2,
  'sim-card': Smartphone,
  car: Car,
  'user-check': UserCheck,
  'map-pin': MapPin,
  'clock-4': Clock4,
  check: Check
};

const PRICE_UNITS: Record<string, string> = {
  person: 'للشخص',
  'two-travellers': 'لشخصين',
  car: 'للسيارة',
  day: 'لليوم'
};

export function PackagesSection({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const { query, date, selectedPackageId, selectPackage, clearQuery } = useTravelSearch();

  const [country, setCountry] = useState<CountryKey | 'all'>('malaysia');
  const tabs = [{ key: 'all' as const, label: 'جميع الوجهات' }, ...COUNTRIES];
  const { currency } = useCurrency();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // The search query selects the country tab ("all" shows every country).
  useEffect(() => {
    if (!query) return;
    const mapped = Object.hasOwn(DESTINATION_COUNTRIES, query.dest)
      ? DESTINATION_COUNTRIES[query.dest]
      : undefined;
    if (mapped) setCountry(mapped);
  }, [query]);

  // External tab control + deep links (e.g. from «خادم زربيان»):
  // `?tab=<country>` or a `northstar:tab` window event switches the country
  // tab, then the #hash target is scrolled into view and briefly highlighted.
  useEffect(() => {
    const applyTab = (tab: string | null | undefined) => {
      if (tab && COUNTRIES.some((c) => c.key === tab)) setCountry(tab as CountryKey);
    };
    applyTab(new URLSearchParams(window.location.search).get('tab'));
    const onTab = (event: Event) => applyTab((event as CustomEvent<{ tab?: string }>).detail?.tab);
    window.addEventListener('northstar:tab', onTab);

    const hash = window.location.hash.slice(1);
    if (hash) {
      window.setTimeout(() => {
        const el = document.getElementById(hash);
        if (!el) return;
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el.classList.add('chin-chao-highlight');
        window.setTimeout(() => el.classList.remove('chin-chao-highlight'), 2100);
      }, 350);
    }
    return () => window.removeEventListener('northstar:tab', onTab);
  }, []);

  const products =
    country === 'all'
      ? COUNTRIES.flatMap((entry) => packagesByCountry(entry.key))
      : packagesByCountry(country);

  const matchedIds = useMemo(() => {
    if (!query || query.type === 'باقة مخصصة') return [];
    return products.filter((product) => product.title === query.type).map((product) => product.id);
  }, [query, products]);

  const filtering = Boolean(query && matchedIds.length > 0);

  function price(product: TravelProduct): string {
    if (product.myr === null) return t('حسب الطلب');
    const { amount, label } = displayPrice(product.myr, currency);
    const unit = product.priceUnit ? PRICE_UNITS[product.priceUnit] : '';
    return unit ? amount + ' ' + t(label) + ' / ' + t(unit) : amount + ' ' + t(label);
  }

  function choose(id: string) {
    selectPackage(id);
    document.getElementById('book')?.scrollIntoView({ behavior: 'smooth' });
  }

  function onTabKeyDown(event: React.KeyboardEvent, index: number) {
    const rtl = document.documentElement.dir === 'rtl';
    let next: number | null = null;
    if (event.key === 'ArrowRight') next = rtl ? index - 1 : index + 1;
    else if (event.key === 'ArrowLeft') next = rtl ? index + 1 : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    const target = (next + tabs.length) % tabs.length;
    const entry = tabs[target];
    if (!entry) return;
    setCountry(entry.key);
    tabRefs.current[target]?.focus();
  }

  function renderService(service: ServiceProduct) {
    const Icon = SERVICE_ICONS[service.icon ?? ''] ?? Briefcase;
    return (
      <article
        key={service.id}
        id={'svc-' + service.id}
        data-testid="service-card"
        data-product-id={service.id}
        data-price-myr={service.myr ?? ''}
        className="flex scroll-mt-28 flex-col rounded-2xl border-2 border-emerald-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-emerald-400 hover:shadow-xl"
      >
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
            <Icon className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          </span>
          <h3 className="font-display text-lg font-bold text-ocean-700">{t(service.title)}</h3>
        </div>
        {service.subtitle ? (
          <p className="mb-2 text-sm text-ocean-400">{t(service.subtitle)}</p>
        ) : null}
        <p className="mb-5 text-sm leading-relaxed text-ocean-500">
          {t(service.description ?? '')}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3">
          <div className="font-display text-2xl font-black text-emerald-600">{price(service)}</div>
          {service.category === 'bookable' ? (
            <button
              type="button"
              onClick={() => choose(service.id)}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-4 py-2.5 font-display text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-100"
            >
              {t('احجز')} <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <a
              href={whatsappHref(t('أرغب بعرض سعر لخدمة:') + ' ' + t(service.title))}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1.5 rounded-full bg-gold-50 px-4 py-2.5 font-display text-sm font-bold text-gold-600 transition-colors hover:bg-gold-100"
            >
              {t('اطلب عرض سعر')} <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>
      </article>
    );
  }

  return (
    <>
      <section id="packages" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="mb-3 inline-flex items-center gap-2.5 font-display text-sm font-bold text-gold-600 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
            {t('باقات مصممة بعناية')}
          </p>
          <h2 className="font-display text-3xl font-extrabold text-ocean-700 md:text-4xl">
            {t('باقات السفر الشاملة')}
          </h2>
          <p className="mt-4 leading-relaxed text-ocean-500">
            {t('كل باقة تشمل الطيران والإقامة والتنقل والجولات، لتصلوا وتستمتعوا دون أي عناء.')}
          </p>
        </div>

        {query ? (
          <div className="mb-8 flex flex-wrap items-center gap-3 rounded-2xl border border-gold-400/50 bg-white p-4">
            <p className="font-display text-sm font-bold text-ocean-700">
              {t('نتيجة بحثكم:')} {t(query.dest)}
              {date ? ' · ' + date : ''}
              {query.guests ? ' · ' + t(query.guests) : ''}
              {query.type ? ' · ' + t(query.type) : ''}
            </p>
            <button
              type="button"
              onClick={clearQuery}
              className="rounded-full bg-sand-100 px-3 py-1 text-xs font-bold text-ocean-600 transition-colors hover:bg-sand-200"
            >
              {t('مسح البحث')}
            </button>
            {filtering ? (
              <span className="rounded-full bg-gold-400/20 px-3 py-1 text-xs font-bold text-gold-600">
                {matchedIds.length} {t('باقة مطابقة')}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-emerald-100 pb-2">
          <div
            role="tablist"
            aria-label={t('وجهات الباقات')}
            className="flex flex-wrap gap-2 sm:gap-6"
          >
            {tabs.map((entry, index) => {
              const active = entry.key === country;
              return (
                <button
                  key={entry.key}
                  ref={(element) => {
                    tabRefs.current[index] = element;
                  }}
                  id={`country-tab-${entry.key}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`country-panel-${entry.key}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setCountry(entry.key)}
                  onKeyDown={(event) => onTabKeyDown(event, index)}
                  className={[
                    'inline-flex items-center gap-2 border-b-[3px] px-1 pb-3 font-display font-bold transition-colors',
                    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400',
                    active
                      ? 'border-gold-400 text-emerald-700'
                      : 'border-transparent text-ocean-500 hover:text-emerald-700'
                  ].join(' ')}
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  {t(entry.label)}
                </button>
              );
            })}
          </div>
        </div>

        <div
          id={`country-panel-${country}`}
          role="tabpanel"
          aria-labelledby={`country-tab-${country}`}
          className="grid items-stretch gap-6 md:grid-cols-3"
        >
          {products.map((product) => {
            const isMatch = matchedIds.includes(product.id);
            const selected = product.id === selectedPackageId;
            const featured = Boolean(product.featured);
            return (
              <article
                key={product.id}
                id={'pkg-' + product.id}
                data-testid="package-card"
                data-product-id={product.id}
                data-price-myr={product.myr ?? ''}
                data-match={isMatch ? 'true' : undefined}
                data-selected={selected ? 'true' : undefined}
                className={[
                  'relative flex scroll-mt-28 flex-col rounded-2xl border-2 p-8 transition-all duration-200',
                  featured
                    ? 'border-ocean-700 bg-ocean-600 text-white shadow-soft hover:-translate-y-1 hover:shadow-2xl'
                    : 'border-emerald-200 bg-white shadow-sm hover:-translate-y-1 hover:border-emerald-400 hover:shadow-xl',
                  isMatch ? 'ring-2 ring-gold-400' : '',
                  query && matchedIds.length > 0 && !isMatch ? 'opacity-50' : '',
                  selected ? 'ring-2 ring-emerald-500' : ''
                ].join(' ')}
              >
                {product.badge ? (
                  <span className="absolute -top-3 start-8 rounded-full bg-gold-400 px-3 py-1 font-display text-xs font-bold text-ocean-900">
                    {t(product.badge)}
                  </span>
                ) : null}
                <h3
                  className={
                    'mb-1 font-display text-xl font-bold ' +
                    (featured ? 'text-white' : 'text-ocean-700')
                  }
                >
                  {t(product.title)}
                </h3>
                <p
                  className={
                    'mb-5 flex items-center gap-1.5 text-sm ' +
                    (featured ? 'text-sand-100/70' : 'text-ocean-400')
                  }
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" /> {t(product.cities)}
                </p>
                {product.location ? (
                  <p
                    className={
                      'mb-5 flex items-center gap-1.5 text-sm ' +
                      (featured ? 'text-sand-100/70' : 'text-ocean-400')
                    }
                  >
                    <MapPin className="h-4 w-4" aria-hidden="true" /> {t(product.location)}
                  </p>
                ) : null}
                <div
                  className={'mb-1 text-xs ' + (featured ? 'text-sand-100/70' : 'text-ocean-400')}
                >
                  {t('يبدأ من')}
                </div>
                <div
                  className={
                    'mb-6 font-display text-3xl font-black ' +
                    (featured ? 'text-gold-300' : 'text-emerald-600')
                  }
                >
                  {price(product)}
                </div>
                <ul className="mb-8 space-y-3 text-sm">
                  {product.includes.map((item) => {
                    const Icon = INCLUSION_ICONS[item.icon] ?? Check;
                    const highlighted = Boolean(item.highlight);
                    return (
                      <li
                        key={item.label}
                        data-icon={item.icon}
                        className={
                          'flex items-center gap-3 rounded-lg p-2 ' +
                          (highlighted
                            ? 'bg-amber-50 border border-amber-200 text-ocean-700 font-bold'
                            : featured
                              ? 'text-sand-100/90'
                              : 'text-ocean-600')
                        }
                      >
                        <span
                          className={
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ' +
                            (highlighted
                              ? 'bg-amber-100'
                              : featured
                                ? 'bg-white/10'
                                : 'bg-emerald-50')
                          }
                        >
                          <Icon
                            className={
                              'h-4 w-4 ' +
                              (highlighted
                                ? 'text-amber-600'
                                : featured
                                  ? 'text-gold-300'
                                  : 'text-emerald-600')
                            }
                            aria-hidden="true"
                          />
                        </span>
                        {t(item.label)}
                      </li>
                    );
                  })}
                </ul>
                <button
                  type="button"
                  onClick={() => choose(product.id)}
                  className={
                    'mt-auto block w-full rounded-full py-3 text-center font-display font-bold transition-colors ' +
                    (featured
                      ? 'bg-gold-400 text-ocean-900 hover:bg-gold-500'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100')
                  }
                >
                  {selected ? t('تم الاختيار') : t('اختر هذه الباقة')}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <section
        id="extra-services"
        className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <p className="mb-3 inline-flex items-center gap-2.5 font-display text-sm font-bold text-gold-600 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
            {t('أكثر من باقات')}
          </p>
          <h2 className="font-display text-3xl font-extrabold text-ocean-700 md:text-4xl">
            {t('خدمات إضافية نصممها لكم')}
          </h2>
          <p className="mt-4 leading-relaxed text-ocean-500">
            {t('من الجولات اليومية إلى خدمات الطلاب والاستقرار في ماليزيا.')}
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map(renderService)}
        </div>
      </section>
    </>
  );
}
