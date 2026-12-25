'use client';

import { MessageCircle, Package, Sparkles, Truck } from 'lucide-react';

import Image from 'next/image';
import Link from 'next/link';

import { localizePath, translate, type Locale } from '@northstars/i18n';

import { BusinessPageHeader } from '@/components/corporate/business-page-header';
import { CorporateFooter } from '@/components/corporate/corporate-footer';
import {
  HERITAGE_DEPARTMENTS,
  heritageBlurb,
  heritageImage,
  heritageName,
  heritageProductDescription,
  heritageProductHref,
  heritageProductName,
  heritageProductsIn,
  heritageVariantId
} from '@/data/heritageCatalogue';
import { useStoreCart } from '@/lib/store-cart';

import { StoreCartPanel } from './store-cart-panel';

const WHATSAPP = 'https://wa.me/601157829925';

/**
 * Arabian Heritage & Lifestyle Store – the curated extension of NorthStar
 * eCommerce. Products are sourced on demand through the Arab importer
 * connection, so every item is sellable without a local stock row.
 */
export function HeritageExperience({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const cart = useStoreCart();

  return (
    <>
      <main id="workspace-content">
        <BusinessPageHeader
          business="ecommerce"
          nav={[
            { label: 'المتجر', href: '/ecommerce/', icon: 'shop' },
            {
              label: 'المطعم',
              href: '/restaurant/',
              icon: 'restaurant',
              image: '/ecommerce/restaurant-dish.webp',
              featured: true,
              tone: 'azure'
            }
          ]}
          cta={{ label: 'تسوّق الآن', href: '#departments' }}
        />

        {/* ---------- Hero ---------- */}
        <section className="relative overflow-hidden border-b border-line-soft bg-gradient-to-b from-sand-100 via-sand-50 to-white">
          <div
            className="pointer-events-none absolute -top-20 end-1/4 h-64 w-64 rounded-full bg-gold-100/70 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:py-16 lg:px-8">
            <div>
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-gold-400 bg-white px-4 py-1.5 font-display text-[11px] font-black uppercase tracking-widest text-gold-600 shadow-sm">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                NorthStar eCommerce · Alyafie
              </p>
              <h1 className="font-display text-4xl font-black leading-tight text-ocean-800 md:text-5xl">
                {t('متجر التراث والحياة العربية')}
              </h1>
              <p
                className="mt-2 font-display text-sm font-black uppercase tracking-widest text-emerald-700"
                dir="ltr"
              >
                Arabian Heritage &amp; Lifestyle Store
              </p>
              <p className="mt-4 max-w-xl text-lg font-medium leading-relaxed text-ocean-600">
                {t(
                  'أزياء محتشمة، أزياء رجالية تقليدية، مستلزمات صلاة، عطور عربية، وهدايا مناسبات — نستوردها لكم من موردينا في الدول العربية ونشحنها إلى جميع أنحاء ماليزيا.'
                )}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href="#departments"
                  className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-7 py-3.5 font-display text-base font-black text-ocean-900 shadow-lg shadow-gold-400/30 transition-colors hover:bg-gold-500"
                >
                  <Package className="h-5 w-5" aria-hidden="true" />
                  {t('تصفح الأقسام')}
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
              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold text-ocean-600">
                <li className="inline-flex items-center gap-1.5">
                  <Package className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  {t('استيراد مباشر من موردينا')}
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  {t('شحن إلى جميع أنحاء ماليزيا')}
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  {t('قطع مختارة بعناية')}
                </li>
              </ul>
            </div>
            <div className="relative aspect-[3/2] w-full overflow-hidden rounded-3xl shadow-2xl ring-1 ring-ocean-900/5">
              <Image
                src={heritageImage('gifts')}
                alt={t('صندوق هدايا عربي: سجادة صلاة ومسبحة ومصحف وعطر')}
                fill
                sizes="(min-width: 1024px) 48vw, 100vw"
                priority
                className="object-cover"
              />
            </div>
          </div>
        </section>

        {/* ---------- Department navigation ---------- */}
        <section className="border-b border-line-soft bg-white">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
            <div className="flex flex-wrap gap-2">
              {HERITAGE_DEPARTMENTS.map((dept) => (
                <a
                  key={dept.id}
                  href={'#' + dept.id}
                  className="rounded-full border border-line-soft bg-sand-50 px-4 py-2 text-sm font-bold text-ocean-700 transition-colors hover:border-gold-500 hover:bg-gold-50"
                >
                  {heritageName(dept, locale)}
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Departments ---------- */}
        <div id="departments" className="scroll-mt-24 bg-sand-50">
          {HERITAGE_DEPARTMENTS.map((dept, index) => {
            const products = heritageProductsIn(dept.id);
            return (
              <section
                key={dept.id}
                id={dept.id}
                className={`scroll-mt-24 border-b border-line-soft py-12 md:py-16 ${
                  index % 2 === 1 ? 'bg-white' : 'bg-sand-50'
                }`}
              >
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                  <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                    <div className="max-w-2xl">
                      <h2 className="font-display text-2xl font-black text-ocean-800 md:text-3xl">
                        {heritageName(dept, locale)}
                      </h2>
                      <p className="mt-2 text-[15px] font-medium leading-relaxed text-ocean-600">
                        {heritageBlurb(dept, locale)}
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-4 py-1.5 text-xs font-black text-ocean-600 ring-1 ring-sand-200">
                      {products.length} {t('قطعة')}
                    </span>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {products.map((product) => {
                      const name = heritageProductName(product, locale);
                      return (
                        <article
                          key={product.id}
                          className="group flex flex-col overflow-hidden rounded-2xl border border-line-soft bg-white shadow-[0_14px_35px_-28px_rgba(13,18,48,0.5)] transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500 hover:shadow-xl"
                        >
                          <Link
                            href={localizePath(heritageProductHref(product), locale)}
                            className="relative block aspect-[4/3] overflow-hidden"
                          >
                            <Image
                              src={heritageImage(product.image)}
                              alt={name}
                              fill
                              sizes="(min-width: 1280px) 23vw, (min-width: 640px) 45vw, 90vw"
                              className="object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </Link>
                          <div className="flex flex-1 flex-col p-4">
                            <h3 className="font-display text-base font-black leading-snug text-ocean-800">
                              <Link
                                href={localizePath(heritageProductHref(product), locale)}
                                className="hover:underline"
                              >
                                {name}
                              </Link>
                            </h3>
                            <p className="mt-1.5 text-[13px] font-medium leading-relaxed text-ocean-600">
                              {heritageProductDescription(product, locale)}
                            </p>
                            <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                              <span
                                className="font-display text-lg font-black text-emerald-600"
                                dir="ltr"
                              >
                                {product.priceMyr} {t('ر.م')}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  cart.add({
                                    variantId: heritageVariantId(product),
                                    name,
                                    priceMyr: product.priceMyr
                                  })
                                }
                                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-black text-white transition-colors hover:bg-emerald-700"
                              >
                                {t('أضف إلى السلة')}
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        {/* ---------- Cart ---------- */}
        <section className="bg-white py-12 md:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <StoreCartPanel locale={locale} />
          </div>
        </section>

        {/* ---------- How it works ---------- */}
        <section className="border-t border-line-soft bg-sand-50 py-12 md:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 md:grid-cols-3">
              {[
                {
                  title: 'من موردينا في الدول العربية',
                  body: 'نختار القطع من موردين معتمدين في السعودية والإمارات وتركيا والمغرب واليمن ومصر.'
                },
                {
                  title: 'تجهيز عند الطلب',
                  body: 'بعد تأكيد الدفع نرتب الشراء والشحن من المورد، ونؤكد لكم مدة الوصول عبر واتساب.'
                },
                {
                  title: 'توصيل داخل ماليزيا',
                  body: 'توصيل بدراجة نارية داخل المدينة وشحن وطني عبر PosLaju وDHL وFedEx.'
                }
              ].map((step, index) => (
                <div key={step.title} className="rounded-2xl border border-line-soft bg-white p-6">
                  <span className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-gold-400 font-display text-sm font-black text-ocean-900">
                    {index + 1}
                  </span>
                  <h3 className="font-display text-lg font-black text-ocean-800">
                    {t(step.title)}
                  </h3>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-ocean-600">
                    {t(step.body)}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-6 text-center text-sm font-medium text-ocean-600">
              {t('أسعار القطع تشمل الاستيراد والتغليف. الشحن يُحسب عند الدفع.')}
            </p>
          </div>
        </section>
      </main>
      <CorporateFooter />
    </>
  );
}
