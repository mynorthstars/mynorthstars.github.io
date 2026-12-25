'use client';

import { useEffect, useState } from 'react';

import { Clock, MessageCircle, Phone, Truck, UtensilsCrossed } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

import { MapEmbed } from '@/components/corporate/map-embed';
import { RESTAURANT, RESTAURANT_DELIVERY_AREAS } from '@/data/businessLocations';
import { fetchStoreProducts, type StoreApiProduct } from '@/lib/store-api';
import { getLocalizedProductText } from '@/lib/store-display';

/**
 * Al-Gharamah Arab Restaurant: physical shop, delivery in selected areas and
 * a WhatsApp ordering path. The menu is the store catalogue filtered to the
 * 'restaurant' category, so dishes are managed like products in the admin.
 */
export function RestaurantExperience({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const [menu, setMenu] = useState<StoreApiProduct[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetchStoreProducts({ category: 'restaurant', limit: 60 }).then((result) => {
      setLoaded(true);
      if (result) setMenu(result.products);
    });
  }, []);

  const name = locale === 'ar' ? RESTAURANT.nameAr : RESTAURANT.nameEn;
  const address = locale === 'ar' ? RESTAURANT.addressAr : RESTAURANT.addressEn;
  const orderLink = (dish: string) =>
    RESTAURANT.whatsapp + '?text=' + encodeURIComponent(t('أرغب بطلب') + ': ' + dish);

  return (
    <main id="workspace-content">
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="mb-3 flex items-center justify-center gap-2 font-display text-sm font-bold text-gold-600">
            <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
            Al-Gharamah Arab Restaurant
          </p>
          <h1 className="mb-5 font-display text-3xl font-extrabold text-ocean-700 md:text-5xl">
            {name}
          </h1>
          <p className="leading-relaxed text-ocean-500">
            {t('مأكولات عربية طازجة، توصيل ضمن مناطق محددة، وطلب مباشر عبر واتساب.')}
          </p>
        </div>

        <div className="mb-8 grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-2 rounded-xl border border-line-soft bg-white p-4 text-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500 hover:shadow-sm">
            <Clock className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold text-ocean-500">{t('أوقات العمل')}</p>
              <p className="font-bold text-ocean-700" dir="ltr">
                {RESTAURANT.hours}
              </p>
            </div>
          </div>
          <a
            href={'tel:' + RESTAURANT.phone}
            className="flex items-center gap-2 rounded-xl border border-line-soft bg-white p-4 text-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500 hover:shadow-sm"
          >
            <Phone className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold text-ocean-500">{t('اتصلوا بنا')}</p>
              <p className="font-bold text-ocean-700" dir="ltr">
                {RESTAURANT.phone}
              </p>
            </div>
          </a>
          <div className="flex items-center gap-2 rounded-xl border border-line-soft bg-white p-4 text-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500 hover:shadow-sm">
            <Truck className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold text-ocean-500">{t('مناطق التوصيل')}</p>
              <p className="font-bold text-ocean-700">{RESTAURANT_DELIVERY_AREAS.join(' · ')}</p>
            </div>
          </div>
        </div>

        <section className="mb-8 rounded-2xl border border-line-soft bg-white p-7 md:p-8">
          <h2 className="mb-5 font-display text-2xl font-bold text-ocean-700">{t('القائمة')}</h2>
          {!loaded ? (
            <p className="text-sm text-ocean-500">{t('جارٍ التحميل...')}</p>
          ) : menu.length === 0 ? (
            <p className="text-sm text-ocean-500">{t('لا توجد أطباق معروضة حاليًا.')}</p>
          ) : (
            <ul className="divide-y divide-line-soft">
              {menu.map((dish) => {
                const text = getLocalizedProductText(dish, locale);
                const price = dish.variants[0] ? dish.variants[0].priceMyr : 0;
                return (
                  <li
                    key={dish.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-40 flex-1">
                      <p className="font-bold text-ocean-700">{text.name}</p>
                      {text.description ? (
                        <p className="text-xs text-ocean-500">{text.description}</p>
                      ) : null}
                    </div>
                    <span className="font-display text-lg font-black text-emerald-600">
                      {price} <span className="text-xs font-bold">{t('ر.م')}</span>
                    </span>
                    <a
                      href={orderLink(text.name)}
                      target="_blank"
                      rel="noopener"
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('اطلبوا عبر واتساب')}
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="mb-8">
          <MapEmbed
            latitude={RESTAURANT.latitude}
            longitude={RESTAURANT.longitude}
            label={address}
            locale={locale}
          />
        </section>

        <section className="rounded-2xl bg-ocean-700 p-8 text-center text-white">
          <h2 className="mb-2 font-display text-xl font-extrabold">
            {t('توصيل للمنازل ضمن المناطق المحددة')}
          </h2>
          <p className="mb-5 text-sm text-sand-100/70">
            {t('اطلبوا عبر واتساب أو الهاتف، ويمكنكم الأكل في المطعم أيضًا.')}
          </p>
          <a
            href={RESTAURANT.whatsapp}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-7 py-3.5 font-display font-bold text-ocean-900 transition-colors hover:bg-gold-500"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" /> {t('تواصل عبر واتساب')}
          </a>
        </section>
      </div>
    </main>
  );
}
