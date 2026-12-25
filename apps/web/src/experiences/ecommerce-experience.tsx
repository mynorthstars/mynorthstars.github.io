import {
  BookOpen,
  Clock,
  Coffee,
  Gift,
  Hotel,
  Mail,
  MapPin,
  MessageCircle,
  Milk,
  Package,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  UtensilsCrossed
} from 'lucide-react';

import Image from 'next/image';

import { EMAILS } from '@northstars/branding';
import { localizePath, translate, type Locale } from '@northstars/i18n';

import { BusinessPageHeader } from '@/components/corporate/business-page-header';
import { CorporateFooter } from '@/components/corporate/corporate-footer';
import { MapEmbed } from '@/components/corporate/map-embed';
import { PaymentMethods } from '@/components/payment-methods';
import { GROCERY_STORE, RESTAURANT, RESTAURANT_DELIVERY_AREAS } from '@/data/businessLocations';

import { StoreCartPanel } from './store-cart-panel';
import { StoreNewsletter } from './store-newsletter';
import { StoreProductGrid } from './store-product-grid';

const WHATSAPP = 'https://wa.me/601157829925';
const ECOMMERCE_EMAILS = EMAILS.ecommerce;

const IDEAS = [
  { name: 'حليب الصويا بالنكهات', note: 'شوكولاتة · تمر · ماتشا', icon: Milk },
  { name: 'باقات واشتراك شهري لحليب الصويا', note: 'علب ٦ / ١٢ عبوة · اشتراك شهري', icon: Package },
  { name: 'سلال الهدايا', note: 'رمضان · زفاف · شركات', icon: Gift },
  { name: 'المؤونة الماليزية', note: 'قهوة بيضاء · سكر النخيل · بهارات', icon: Coffee },
  {
    name: 'تذكارات السفر',
    note: 'سجادة صلاة ببوصلة · غطاء جواز · حقيبة قماشية',
    icon: ShoppingBag
  },
  { name: 'حقيبة ترحيب لنزلاء الفنادق', note: 'بالشراكة مع باقاتنا الفندقية', icon: Hotel },
  { name: 'الكتاب الرقمي', note: 'دليل ماليزيا للمسافر العربي', icon: BookOpen },
  { name: 'اقترحوا منتجًا', note: 'أخبرونا بما ترغبون بشرائه', icon: Sparkles }
];

const SHIPPING = ['PosLaju', 'DHL', 'FedEx', 'UPS', 'EMS'];

/** The three eCommerce businesses – the page leads with all of them. */
const PILLARS = [
  {
    key: 'store',
    title: 'متجر اليافعي الإلكتروني',
    latin: 'Alyafie Online Store',
    body: 'حليب الصويا الطازج والمنتجات الحلال المختارة، تُشحن إلى جميع أنحاء ماليزيا بدفع آمن عبر Stripe.',
    cta: 'تسوّق الآن',
    href: '#products',
    image: '/ecommerce/drinks.webp',
    imageAlt: 'عبوات حليب الصويا الطازج بثلاثة أحجام مع التمر وفول الصويا',
    icon: Milk,
    accent: 'bg-gold-400 text-ocean-900 hover:bg-gold-500'
  },
  {
    key: 'restaurant',
    title: 'مطعم الغرامة العربي',
    latin: 'Al-Gharamah Arab Restaurant',
    body: 'مأكولات عربية طازجة: مندي وحمص ومشاوي وسلطات — أكل في المطعم أو توصيل ضمن مناطق محددة.',
    cta: 'صفحة المطعم',
    href: '/restaurant/',
    image: '/ecommerce/food.webp',
    imageAlt: 'سفرة عربية: مندي لحم وحمص وسلطات وخبز وشاي',
    icon: UtensilsCrossed,
    accent: 'bg-emerald-600 text-white hover:bg-emerald-700'
  },
  {
    key: 'grocery',
    title: 'بقالة الغرامة العربية',
    latin: 'Al-Gharamah Arab Food & Grocery',
    body: 'منتجات عربية مستوردة في مخزن فعلي بكوالالمبور: قهوة وتمر وبهارات وزيوت — شراء مباشر وتوصيل فوري.',
    cta: 'تفاصيل المخزن',
    href: '#grocery',
    image: '/ecommerce/goods.webp',
    imageAlt: 'تمر ومكسرات وبهارات وخبز في بقالة عربية',
    icon: Store,
    accent: 'bg-ocean-700 text-white hover:bg-ocean-800'
  }
] as const;

export function EcommerceExperience({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const waLink = (name: string) =>
    WHATSAPP + '?text=' + encodeURIComponent('أرغب بمعرفة توفر: ' + name);

  return (
    <>
      <main id="workspace-content">
        <BusinessPageHeader
          business="ecommerce"
          nav={[
            {
              label: 'متجر التراث',
              href: '/ecommerce/heritage/',
              icon: 'heritage',
              image: '/ecommerce/heritage/abaya-jubbah.webp',
              featured: true,
              tone: 'rose'
            },
            {
              label: 'المطعم',
              href: '/restaurant/',
              icon: 'restaurant',
              image: '/ecommerce/restaurant-dish.webp',
              featured: true,
              tone: 'azure'
            },
            { label: 'شراكات الأعمال', href: '/ventures/', icon: 'partnership' }
          ]}
          cta={{ label: 'تسوّق الآن', href: '#products' }}
        />

        {/* ---------- Hero ---------- */}
        <section className="relative overflow-hidden border-b border-line-soft bg-gradient-to-b from-sand-100 via-sand-50 to-white">
          <div
            className="pointer-events-none absolute -top-24 start-1/4 h-64 w-64 rounded-full bg-gold-100/70 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 end-10 h-72 w-72 rounded-full bg-emerald-50 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-4xl px-4 py-14 text-center sm:px-6 md:py-20">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold-400 bg-white px-4 py-1.5 font-display text-xs font-black tracking-wide text-gold-600 shadow-sm">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              NorthStar eCommerce · Yusof Product
            </p>
            <h1 className="font-display text-4xl font-black leading-tight text-ocean-800 md:text-6xl">
              {t('متجر اليافعي الإلكتروني')}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg font-medium leading-relaxed text-ocean-600 md:text-xl">
              {t(
                'ثلاثة أنشطة تحت سقف واحد في كوالالمبور: متجر إلكتروني للمنتجات الحلال، مطعم عربي، وبقالة عربية بمخزن فعلي.'
              )}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#products"
                className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-7 py-3.5 font-display text-base font-black text-ocean-900 shadow-lg shadow-gold-400/30 transition-colors hover:bg-gold-500"
              >
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                {t('تسوّق الآن')}
              </a>
              <a
                href={WHATSAPP}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-2 rounded-full border-2 border-ocean-700/15 bg-white px-7 py-3.5 font-display text-base font-black text-ocean-700 transition-colors hover:border-ocean-700/30 hover:bg-ocean-50"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                {t('اطلبوا عبر واتساب')}
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-bold text-ocean-600">
              <li className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                {t('شحن إلى جميع أنحاء ماليزيا')}
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Package className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                {t('دفع آمن عبر Stripe')}
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                {t('توصيل فوري داخل المدينة')}
              </li>
            </ul>
          </div>
        </section>

        {/* ---------- The three businesses ---------- */}
        <section className="bg-white py-12 md:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 max-w-2xl">
              <h2 className="font-display text-2xl font-black text-ocean-800 md:text-3xl">
                {t('أنشطتنا الثلاثة')}
              </h2>
              <p className="mt-2 text-base font-medium leading-relaxed text-ocean-600">
                {t('كل نشاط له صفحته وأوقاته — وكلها تحت إدارة NorthStars by Alyafie Group.')}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                const external = !pillar.href.startsWith('#');
                return (
                  <article
                    key={pillar.key}
                    className="flex flex-col overflow-hidden rounded-3xl border border-line-soft bg-white shadow-[0_18px_45px_-30px_rgba(13,18,48,0.55)]"
                  >
                    <div className="relative h-48 w-full">
                      <Image
                        src={pillar.image}
                        alt={t(pillar.imageAlt)}
                        fill
                        sizes="(min-width: 768px) 33vw, 100vw"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <p
                        className="font-display text-[11px] font-black uppercase tracking-widest text-gold-600"
                        dir="ltr"
                      >
                        {pillar.latin}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-black leading-snug text-ocean-800">
                        {t(pillar.title)}
                      </h3>
                      <p className="mt-2 flex-1 text-[15px] font-medium leading-relaxed text-ocean-600">
                        {t(pillar.body)}
                      </p>
                      {external ? (
                        <a
                          href={localizePath(pillar.href, locale)}
                          className={`mt-5 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 font-display text-sm font-black transition-colors ${pillar.accent}`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                          {t(pillar.cta)}
                        </a>
                      ) : (
                        <a
                          href={pillar.href}
                          className={`mt-5 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 font-display text-sm font-black transition-colors ${pillar.accent}`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                          {t(pillar.cta)}
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ---------- Arabian Heritage & Lifestyle Store ---------- */}
        <section className="bg-ocean-900 py-12 text-white md:py-16">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:px-8">
            <div>
              <p
                className="font-display text-[11px] font-black uppercase tracking-widest text-gold-300"
                dir="ltr"
              >
                Arabian Heritage &amp; Lifestyle Store
              </p>
              <h2 className="mt-1 font-display text-2xl font-black md:text-3xl">
                {t('متجر التراث والحياة العربية')}
              </h2>
              <p className="mt-3 max-w-xl text-base font-medium leading-relaxed text-sand-100/85">
                {t(
                  'قسم جديد داخل NorthStar eCommerce: أزياء محتشمة ورجالية، مستلزمات صلاة، عطور عربية وهدايا مناسبات — نستوردها لكم من موردينا في الدول العربية.'
                )}
              </p>
              <ul className="mt-5 flex flex-wrap gap-2 text-xs font-bold text-sand-50">
                {[
                  'أزياء نسائية',
                  'أزياء رجالية',
                  'مستلزمات الصلاة',
                  'عطور وعناية',
                  'الأطفال والهدايا'
                ].map((department) => (
                  <li key={department} className="rounded-full bg-white/10 px-3.5 py-1.5">
                    {t(department)}
                  </li>
                ))}
              </ul>
              <a
                href={localizePath('/ecommerce/heritage/', locale)}
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-gold-400 px-6 py-3 font-display text-sm font-black text-ocean-900 transition-colors hover:bg-gold-500"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {t('تصفح متجر التراث')}
              </a>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {(['women', 'prayer', 'oud', 'gifts'] as const).map((image, index) => (
                <div
                  key={image}
                  className={`relative overflow-hidden rounded-2xl ${
                    index === 0 ? 'col-span-2 aspect-[2/1]' : 'aspect-square'
                  }`}
                >
                  <Image
                    src={'/ecommerce/heritage/' + image + '.webp'}
                    alt={t('منتجات من متجر التراث والحياة العربية')}
                    fill
                    sizes="(min-width: 1024px) 30vw, 90vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Shop ---------- */}
        <section
          id="products"
          className="relative scroll-mt-24 overflow-hidden bg-sand-50 py-14 md:py-20"
        >
          <div
            className="pointer-events-none absolute -start-24 top-16 h-72 w-72 rounded-full bg-emerald-100/50 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -end-20 top-40 h-80 w-80 rounded-full bg-gold-100/60 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col gap-6 lg:mb-10 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl">
                <p
                  className="inline-flex items-center gap-2 rounded-full border border-gold-400/80 bg-white/85 px-4 py-2 font-display text-[11px] font-black uppercase tracking-[0.2em] text-gold-600 shadow-sm backdrop-blur"
                  dir="ltr"
                >
                  <Store className="h-3.5 w-3.5" aria-hidden="true" />
                  Alyafie Online Store
                </p>
                <h2 className="mt-4 font-display text-4xl font-black leading-[1.1] tracking-tight text-ocean-900 sm:text-5xl">
                  {t('منتجات المتجر')}
                </h2>
                <p className="mt-3 max-w-2xl text-base font-medium leading-relaxed text-ocean-600 sm:text-lg">
                  {t('أسعار واضحة ومخزون محدّث لحظيًا — أضيفوا ما يعجبكم إلى السلة ثم أكملوا الدفع.')}
                </p>
              </div>
              <div className="hidden shrink-0 flex-wrap items-center gap-2.5 sm:flex lg:justify-end">
                <span className="inline-flex items-center gap-2 rounded-2xl border border-line-soft bg-white/85 px-4 py-2.5 text-xs font-bold text-ocean-600 shadow-sm backdrop-blur">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  {t('دفع آمن عبر Stripe')}
                </span>
                <span className="inline-flex items-center gap-2 rounded-2xl border border-line-soft bg-white/85 px-4 py-2.5 text-xs font-bold text-ocean-600 shadow-sm backdrop-blur">
                  <Truck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  {t('شحن إلى جميع أنحاء ماليزيا')}
                </span>
              </div>
            </div>

            <div className="overflow-hidden rounded-[2rem] border border-white/80 bg-white shadow-[0_35px_80px_-48px_rgba(13,18,48,0.45)] ring-1 ring-sand-200/70">
              <StoreProductGrid locale={locale} />
            </div>

            {/* Cart – only rendered once something is in it */}
            <div className="mt-6">
              <StoreCartPanel locale={locale} />
            </div>
          </div>
        </section>

        {/* ---------- Grocery & location ---------- */}
        <section id="grocery" className="scroll-mt-24 bg-white py-12 md:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <p
                className="font-display text-[11px] font-black uppercase tracking-widest text-gold-600"
                dir="ltr"
              >
                Al-Gharamah Arab Food &amp; Grocery
              </p>
              <h2 className="mt-1 font-display text-2xl font-black text-ocean-800 md:text-3xl">
                {t('بقالة الغرامة العربية')}
              </h2>
              <p className="mt-2 max-w-3xl text-base font-medium leading-relaxed text-ocean-600">
                {t(
                  'مخزن وبقالة في كوالالمبور: منتجات عربية مستوردة يمكنكم شراؤها مباشرة، مع توصيل فوري بدراجة نارية داخل المدينة للطلبات المؤهلة.'
                )}
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
              <div className="rounded-3xl border border-line-soft bg-sand-50 p-6 sm:p-8">
                <ul className="space-y-4">
                  <li className="flex items-start gap-3">
                    <MapPin
                      className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-display text-sm font-black text-ocean-800">
                        {t('العنوان')}
                      </p>
                      <p className="text-sm font-medium text-ocean-600" dir="ltr">
                        {locale === 'ar' ? GROCERY_STORE.addressAr : GROCERY_STORE.addressEn}
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <Clock
                      className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-display text-sm font-black text-ocean-800">
                        {t('أوقات العمل')}
                      </p>
                      <p className="text-sm font-bold text-ocean-700" dir="ltr">
                        {GROCERY_STORE.hours}
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <Phone
                      className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-display text-sm font-black text-ocean-800">
                        {t('الهاتف')}
                      </p>
                      <a
                        href={'tel:' + GROCERY_STORE.phone}
                        className="text-sm font-bold text-emerald-700 hover:underline"
                        dir="ltr"
                      >
                        {GROCERY_STORE.phone}
                      </a>
                    </div>
                  </li>
                </ul>
                <a
                  href={GROCERY_STORE.whatsapp}
                  target="_blank"
                  rel="noopener"
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3 font-display text-sm font-black text-white transition-colors hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  {t('اطلبوا من المخزن عبر واتساب')}
                </a>
              </div>
              <MapEmbed
                latitude={GROCERY_STORE.latitude}
                longitude={GROCERY_STORE.longitude}
                label={locale === 'ar' ? GROCERY_STORE.nameAr : GROCERY_STORE.nameEn}
                locale={locale}
              />
            </div>
          </div>
        </section>

        {/* ---------- Restaurant ---------- */}
        <section className="bg-ocean-800 py-12 text-white md:py-16">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:px-8">
            <div>
              <p
                className="font-display text-[11px] font-black uppercase tracking-widest text-gold-300"
                dir="ltr"
              >
                Al-Gharamah Arab Restaurant
              </p>
              <h2 className="mt-1 font-display text-2xl font-black md:text-3xl">
                {t('مطعم الغرامة العربي')}
              </h2>
              <p className="mt-3 max-w-xl text-base font-medium leading-relaxed text-sand-100/85">
                {t(
                  'مأكولات عربية طازجة تُقدَّم في المطعم أو تُوصَّل إلى المنازل ضمن المناطق المحددة. اطلبوا مباشرةً عبر واتساب أو الهاتف.'
                )}
              </p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-bold text-sand-50">
                  <Clock className="h-4 w-4 text-gold-300" aria-hidden="true" />
                  <span dir="ltr">{RESTAURANT.hours}</span>
                </span>
                <a
                  href={'tel:' + RESTAURANT.phone}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-bold text-sand-50 transition-colors hover:bg-white/20"
                >
                  <Phone className="h-4 w-4 text-gold-300" aria-hidden="true" />
                  <span dir="ltr">{RESTAURANT.phone}</span>
                </a>
              </div>
              <p className="mt-4 text-sm font-medium leading-relaxed text-sand-100/80">
                <span className="font-bold text-white">{t('مناطق التوصيل')}: </span>
                <span dir="ltr">{RESTAURANT_DELIVERY_AREAS.join(' · ')}</span>
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={localizePath('/restaurant/', locale)}
                  className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-6 py-3 font-display text-sm font-black text-ocean-900 transition-colors hover:bg-gold-500"
                >
                  <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                  {t('صفحة المطعم وقائمة الطعام')}
                </a>
                <a
                  href={RESTAURANT.whatsapp}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 font-display text-sm font-black text-white transition-colors hover:bg-white/10"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  {t('اطلبوا عبر واتساب')}
                </a>
              </div>
            </div>
            <div className="relative aspect-[3/2] w-full overflow-hidden rounded-3xl shadow-2xl ring-1 ring-white/10">
              <Image
                src="/ecommerce/food.webp"
                alt={t('سفرة عربية: مندي لحم وحمص وسلطات وخبز وشاي')}
                fill
                sizes="(min-width: 1024px) 45vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        </section>

        {/* ---------- Dropshipping ---------- */}
        <section className="bg-white py-12 md:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl border border-line-soft bg-sand-50 p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-5">
                <div className="max-w-2xl">
                  <p className="inline-flex items-center gap-2 font-display text-sm font-black text-emerald-700">
                    <Package className="h-4 w-4" aria-hidden="true" />
                    {t('الدروبشيبينغ من الدول العربية')}
                  </p>
                  <p className="mt-2 text-base font-medium leading-relaxed text-ocean-600">
                    {t(
                      'نطلب لكم من الدول العربية (طعام، ملابس، منتجات) ونوصلها إليكم في ماليزيا — أخبرونا بما تريدون ونرتب الباقي.'
                    )}
                  </p>
                </div>
                <a
                  href={WHATSAPP + '?text=' + encodeURIComponent('أرغب بخدمة الدروبشيبينغ')}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center gap-2 rounded-full bg-ocean-700 px-6 py-3 font-display text-sm font-black text-white transition-colors hover:bg-ocean-800"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  {t('اطلبوا منتجًا عبر واتساب')}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Coming soon ---------- */}
        <section className="bg-sand-50 py-12 md:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 max-w-2xl">
              <h2 className="font-display text-2xl font-black text-ocean-800 md:text-3xl">
                {t('قريبًا في المتجر')}
              </h2>
              <p className="mt-2 text-base font-medium leading-relaxed text-ocean-600">
                {t(
                  'اضغطوا على أي منتج لإبداء اهتمامكم عبر واتساب — كل اهتمام يساعدنا على تحديد ما نضيفه أولًا.'
                )}
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {IDEAS.map((idea) => {
                const Icon = idea.icon;
                return (
                  <a
                    key={idea.name}
                    href={waLink(idea.name)}
                    target="_blank"
                    rel="noopener"
                    className="flex items-start gap-3 rounded-2xl border border-line-soft bg-white p-4 transition-colors hover:border-gold-500 hover:bg-gold-50"
                  >
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" aria-hidden="true" />
                    <div>
                      <div className="text-[15px] font-black text-ocean-800">{t(idea.name)}</div>
                      <div className="mt-0.5 text-[13px] font-medium leading-relaxed text-ocean-600">
                        {t(idea.note)}
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </section>

        {/* ---------- Payment, shipping & policies ---------- */}
        <section className="bg-white py-12 md:py-16">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div className="rounded-3xl border border-line-soft bg-white p-6 shadow-[0_18px_45px_-30px_rgba(13,18,48,0.35)] sm:p-8">
              <h2 className="font-display text-2xl font-black text-ocean-800">
                {t('الدفع والتوصيل')}
              </h2>
              <p className="mt-2 text-base font-medium leading-relaxed text-ocean-600">
                {t('دفع آمن عبر')} <strong className="text-ocean-800">Stripe</strong>{' '}
                {t('(بطاقات Visa / Mastercard / AMEX، أو FPX / Online Banking).')}
              </p>
              <PaymentMethods size="sm" className="mt-4 justify-start" label={t('وسائل الدفع:')} />
              <div className="mt-5 flex flex-wrap gap-2">
                {SHIPPING.map((carrier) => (
                  <span
                    key={carrier}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line-soft bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700"
                  >
                    <Package className="h-4 w-4" aria-hidden="true" /> {carrier}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-[15px] font-medium text-ocean-600">
                {t('توصيل بدراجة نارية داخل المدينة، وشحن وطني للمدن الأخرى عبر شركائنا.')}
              </p>
            </div>

            <div className="rounded-3xl border border-line-soft bg-sand-50 p-6 sm:p-8">
              <h2 className="font-display text-2xl font-black text-ocean-800">
                {t('سياسة الاسترجاع والشحن')}
              </h2>
              <ul className="mt-4 space-y-3 text-[15px] font-medium leading-relaxed text-ocean-600">
                <li>
                  {t(
                    'الاسترجاع خلال ٧ أيام من الاستلام، ويُعاد المبلغ المدفوع بعد استلام المنتج إلى وسيلة الدفع الأصلية.'
                  )}
                </li>
                <li>
                  {t('الشحن: ١٠ ر.م داخل ماليزيا و٣٠ ر.م دوليًا عبر PosLaju وDHL وFedEx وUPS وEMS.')}
                </li>
                <li>
                  {t(
                    'منتج تالف أو خاطئ؟ تواصلوا معنا خلال ٤٨ ساعة وسنرسل بديلًا أو نعيد المبلغ كاملًا.'
                  )}
                </li>
                <li>{t('تابعوا طلبكم برقم الطلب والبريد الإلكتروني من صفحة متابعة الطلب.')}</li>
              </ul>
            </div>
          </div>
        </section>

        {/* ---------- Newsletter & contact ---------- */}
        <section className="bg-sand-50 py-12 md:py-16">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <StoreNewsletter locale={locale} />
            <div className="rounded-3xl border border-line-soft bg-white p-7 sm:p-8">
              <h2 className="font-display text-2xl font-black text-ocean-800">
                {t('تواصلوا معنا')}
              </h2>
              <p className="mt-2 text-sm font-medium text-ocean-600">
                {t('نجيب على استفساراتكم خلال أوقات العمل، بالعربية أو الإنجليزية.')}
              </p>
              <ul className="mt-5 space-y-3 text-sm">
                {(
                  [
                    ['معلومات', ECOMMERCE_EMAILS.info],
                    ['مبيعات', ECOMMERCE_EMAILS.sales],
                    ['تواصل', ECOMMERCE_EMAILS.contact]
                  ] as const
                ).map(([label, address]) => (
                  <li key={address}>
                    <a
                      href={`mailto:${address}`}
                      dir="ltr"
                      className="inline-flex flex-wrap items-center gap-2 font-bold text-emerald-700 underline-offset-2 hover:underline"
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      <span className="text-xs font-black uppercase tracking-wide text-ocean-600">
                        {t(label)}
                      </span>
                      {address}
                    </a>
                  </li>
                ))}
              </ul>
              <a
                href={WHATSAPP}
                target="_blank"
                rel="noopener"
                className="mt-6 inline-flex items-center gap-2 rounded-full border-2 border-emerald-600 px-5 py-2.5 font-display text-sm font-black text-emerald-700 transition-colors hover:bg-emerald-50"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {t('واتساب المتجر')}
              </a>
            </div>
          </div>
        </section>

        {/* ---------- Partnership ---------- */}
        <section className="bg-white pb-16 pt-4">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-ocean-800 via-ocean-700 to-emerald-700 p-8 text-center text-white md:p-12">
              <h2 className="font-display text-2xl font-black md:text-3xl">
                {t('هل تبيعون منتجاتكم في ماليزيا؟')}
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-base font-medium leading-relaxed text-sand-100/90">
                {t(
                  'نساعد الشركات الأجنبية على التأسيس والعمل في ماليزيا، أو نكون شريككم وضامن شركتكم.'
                )}
              </p>
              <a
                href={localizePath('/ventures/', locale)}
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-gold-400 px-7 py-3.5 font-display font-black text-ocean-900 transition-colors hover:bg-gold-500"
              >
                <Sparkles className="h-5 w-5" aria-hidden="true" />
                Yusof Business Partnership
              </a>
            </div>
          </div>
        </section>
      </main>
      <CorporateFooter />
    </>
  );
}
