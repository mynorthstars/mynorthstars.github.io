'use client';

import {
  Building2,
  Car,
  Check,
  Clock4,
  CreditCard,
  MapPin,
  Plane,
  Smartphone,
  UserCheck,
  type LucideIcon
} from 'lucide-react';
import { useState } from 'react';

import { translate, type Locale } from '@northstars/i18n';
import { makeReference } from '@northstars/travel-core';

import { SECOND_HOME_PACKAGES, type PackageProduct, type TravelProduct } from '@/catalogue';
import { CustomerAuthModal } from '@/components/customer/CustomerAuthModal';
import { PaymentMethods } from '@/components/payment-methods';
import { CurrencyProvider, displayPrice, useCurrency } from '@/components/travel/currency-context';
import { fetchProfile } from '@/lib/customer-api';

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

function priceFor(
  product: TravelProduct,
  currency: Parameters<typeof displayPrice>[1],
  t: (source: string) => string
): string {
  if (product.myr === null) return '';
  const { amount, label } = displayPrice(product.myr, currency);
  const unit = product.priceUnit ? PRICE_UNITS[product.priceUnit] : '';
  return unit ? amount + ' ' + t(label) + ' / ' + t(unit) : amount + ' ' + t(label);
}

function SecondHomeCards({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const { currency } = useCurrency();
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [authOpen, setAuthOpen] = useState(false);
  const [pendingProduct, setPendingProduct] = useState<PackageProduct | null>(null);

  /** Start a Stripe Checkout Session for a package and redirect to it. */
  async function pay(product: PackageProduct, email: string, phone?: string) {
    setError('');
    setBusyId(product.id);
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pkgId: product.id,
          ref: makeReference(),
          mode: 'full',
          email,
          phone: phone || ''
        })
      });
      const data = (await response.json().catch(() => ({}))) as { url?: string };
      if (response.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      setError(t('تعذّر بدء الدفع، حاولوا مرة أخرى.'));
    } catch {
      setError(t('تعذّر بدء الدفع، حاولوا مرة أخرى.'));
    }
    setBusyId('');
  }

  /** Click a package: guests sign in / register first, then go straight to payment. */
  async function buy(product: PackageProduct) {
    if (busyId) return;
    setError('');
    setBusyId(product.id);
    const profile = await fetchProfile();
    if (!profile?.email) {
      setBusyId('');
      setPendingProduct(product);
      setAuthOpen(true);
      return;
    }
    await pay(product, profile.email, profile.profile?.phone);
  }

  // Sort lowest commitment first: RM 10 Discovery → RM 2,200 Masjid → RM 2,500 Scouting
  const sorted = [...SECOND_HOME_PACKAGES].sort(
    (a, b) => (a.myr ?? Infinity) - (b.myr ?? Infinity)
  );

  return (
    <>
      <p className="mb-2 inline-flex items-center gap-2.5 font-display text-sm font-bold text-gold-600 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
        {t('حصري لمستكشفي السكن الثاني')}
      </p>
      <h2
        id="second-home-packages-heading"
        className="mb-2 font-display text-2xl font-bold text-ocean-700"
      >
        {t('باقة استكشاف السكن الثاني')}
      </h2>
      <p className="mb-6 text-sm leading-relaxed text-ocean-600">
        {t('باقات مختارة حصريًا لمستكشفي السكن الثاني في ماليزيا — استكشفوا قبل التعهد بالسكن.')}
      </p>

      <div className="grid items-stretch gap-6 md:grid-cols-3">
        {sorted.map((product) => {
          const featured = Boolean(product.featured);
          return (
            <article
              key={product.id}
              id={'pkg-' + product.id}
              data-testid="second-home-package-card"
              data-product-id={product.id}
              className={[
                'relative flex scroll-mt-28 flex-col rounded-2xl border-2 p-8 transition-all duration-200',
                featured
                  ? 'border-ocean-700 bg-ocean-800 text-white shadow-2xl hover:-translate-y-1'
                  : 'border-line bg-white shadow-sm hover:-translate-y-1 hover:border-emerald-600 hover:shadow-xl'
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
                  (featured ? 'text-sand-100/70' : 'text-ocean-500')
                }
              >
                <MapPin className="h-4 w-4" aria-hidden="true" /> {t(product.cities)}
              </p>
              <div className={'mb-1 text-xs ' + (featured ? 'text-sand-100/70' : 'text-ocean-500')}>
                {t('يبدأ من')}
              </div>
              <div
                className={
                  'mb-6 font-display text-3xl font-black ' +
                  (featured ? 'text-gold-300' : 'text-emerald-600')
                }
              >
                {priceFor(product, currency, t)}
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
                          ? 'bg-gold-50 border border-gold-400 text-ocean-700 font-bold'
                          : featured
                            ? 'text-sand-100/90'
                            : 'text-ocean-600')
                      }
                    >
                      <span
                        className={
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ' +
                          (highlighted ? 'bg-gold-100' : featured ? 'bg-white/10' : 'bg-emerald-50')
                        }
                      >
                        <Icon
                          className={
                            'h-4 w-4 ' +
                            (highlighted
                              ? 'text-gold-600'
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
                onClick={() => void buy(product)}
                disabled={busyId === product.id}
                className={
                  'mt-auto flex items-center justify-center gap-2 rounded-full py-3 text-center font-display font-bold transition-colors disabled:cursor-wait disabled:opacity-70 ' +
                  (featured
                    ? 'bg-gold-400 text-ocean-900 hover:bg-gold-500'
                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100')
                }
              >
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                {busyId === product.id ? t('جارٍ التحويل إلى الدفع...') : t('ادفع الآن')}
              </button>
            </article>
          );
        })}
      </div>

      {error ? (
        <p role="alert" className="mt-4 text-sm font-bold text-red-600">
          {error}
        </p>
      ) : null}
      <p className="mt-4 text-center text-xs text-ocean-500">
        {t('سجّلوا الدخول أو أنشئوا حسابًا ثم أتمّوا الدفع الآمن عبر Stripe.')}
      </p>
      <PaymentMethods size="sm" className="mt-3" label={t('وسائل الدفع:')} />

      <CustomerAuthModal
        locale={locale}
        open={authOpen}
        onClose={() => {
          setAuthOpen(false);
          setPendingProduct(null);
          setBusyId('');
        }}
        onAuthenticated={(email) => {
          const next = pendingProduct;
          setAuthOpen(false);
          setPendingProduct(null);
          if (next) void pay(next, email);
        }}
      />
    </>
  );
}

/** The 3 second-home explorer packages – exclusive to NorthStar Ventures. */
export function SecondHomePackages({ locale }: { locale: Locale }) {
  return (
    <CurrencyProvider>
      <section
        id="second-home-packages"
        aria-labelledby="second-home-packages-heading"
        className="rounded-2xl border border-line-soft bg-white p-7 md:p-8"
      >
        <SecondHomeCards locale={locale} />
      </section>
    </CurrencyProvider>
  );
}
