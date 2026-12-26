import { CalendarDays, Clock, Coins, Globe2, MapPin, Phone, Sparkles } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { localizePath, translate, type Locale } from '@northstars/i18n';

import {
  ARTICLES,
  BRANCHES,
  BOOKING_TERMS,
  CREDENTIALS,
  DESTINATIONS,
  PRACTICAL_INFO,
  VIDEO_TESTIMONIALS,
  citiesByCountry,
  getArticle,
  getCity,
  getDestination,
  getHotel,
  getOffersByCountry,
  getPoi,
  hotelsByCity,
  hotelsByCountry,
  poisByCity,
  poisByCountry,
  type Article,
  type Destination,
  type FaqItem,
  type Hotel,
  type L10n,
  type Offer,
  type Poi
} from '@/content/travel';

import {
  Breadcrumbs,
  ContentCard,
  CtaButton,
  FaqAccordion,
  HubSection,
  HubShell,
  MapPinLink,
  MoreLink,
  PageHero,
  SectionHeading,
  Stars,
  WhatsAppButton,
  WHATSAPP_URL,
  lt
} from './shared';
import { ReviewsSection } from './reviews-section';
import { WeatherWidget } from './weather-widget';
import { TravelSearchPage } from './search-page';

function tx(locale: Locale) {
  return (s: string) => translate(s, locale);
}

/** Optional localized text (empty string when undefined). */
function lto(value: L10n | undefined, locale: Locale): string {
  return value ? lt(value, locale) : '';
}

function priceLabel(price: number, locale: Locale): string {
  if (!price) {
    return locale === 'ar' ? 'عرض مخصص' : locale === 'ms' ? 'Sebut harga khas' : 'Tailored quote';
  }
  return `RM ${price.toLocaleString('en-MY')}`;
}

function DestinationCard({ d, locale }: { d: Destination; locale: Locale }) {
  const t = tx(locale);
  return (
    <ContentCard
      href={`/destinations/${d.slug}/`}
      locale={locale}
      image={d.image}
      title={lt(d.name, locale)}
      badge={d.bookable ? t('حجز أونلاين') : t('حسب الطلب')}
      description={lt(d.tagline, locale)}
      meta={`${d.hotels} ${t('فندق')} · ${d.places} ${t('مكان سياحي')}`}
    />
  );
}

function PoiCard({ p, locale }: { p: Poi; locale: Locale }) {
  const t = tx(locale);
  const typeLabel =
    p.type === 'attraction'
      ? t('معلم سياحي')
      : p.type === 'restaurant'
        ? t('مطعم')
        : t('مول تجاري');
  return (
    <ContentCard
      href={`/places/${p.slug}/`}
      locale={locale}
      image={p.image}
      title={lt(p.name, locale)}
      badge={typeLabel}
      description={lt(p.summary, locale)}
    />
  );
}

function HotelCard({ h, locale }: { h: Hotel; locale: Locale }) {
  return (
    <ContentCard
      href={`/hotels/${h.slug}/`}
      locale={locale}
      image={h.image}
      title={lt(h.name, locale)}
      badge={`${h.stars}★`}
      description={lt(h.area, locale)}
      meta={lt(h.bookingNote, locale)}
    />
  );
}

function OfferCard({ o, locale }: { o: Offer; locale: Locale }) {
  const t = tx(locale);
  return (
    <ContentCard
      href={`/offers/${o.country}/`}
      locale={locale}
      image={o.image}
      title={lt(o.title, locale)}
      badge={o.badge ? lt(o.badge, locale) : undefined}
      description={lt(o.description, locale)}
      meta={`${t('يبدأ من')}: ${priceLabel(o.priceFrom, locale)} · ${o.nights} ${t('ليالي')}`}
    />
  );
}

function ArticleCard({ a, locale }: { a: Article; locale: Locale }) {
  return (
    <ContentCard
      href={`/blog/${a.slug}/`}
      locale={locale}
      image={a.cover}
      title={lt(a.title, locale)}
      badge={lt(a.tag, locale)}
      description={lt(a.excerpt, locale)}
      meta={`${a.date} · ${a.readingMinutes} ${locale === 'ar' ? 'دقائق قراءة' : locale === 'ms' ? 'minit bacaan' : 'min read'}`}
    />
  );
}

function faqSection(faqs: readonly FaqItem[], title: string, locale: Locale) {
  if (!faqs.length) return null;
  return (
    <HubSection id="faq">
      <SectionHeading eyebrow={tx(locale)('أسئلة شائعة')} title={title} />
      <FaqAccordion items={faqs} locale={locale} />
    </HubSection>
  );
}

/* -------------------------------------------------------------------------- */
/*  DESTINATIONS INDEX                                                        */
/* -------------------------------------------------------------------------- */

export function DestinationsIndexPage({ locale }: { locale: Locale }) {
  const t = tx(locale);
  return (
    <HubShell locale={locale}>
      <Breadcrumbs locale={locale} items={[{ label: t('وجهاتنا') }]} />
      <PageHero
        image="/travel/hero-kl.jpg"
        eyebrow={t('وجهاتنا')}
        title={t('اكتشفوا وجهاتنا السياحية')}
        subtitle={t(
          'من ماليزيا وجزرها إلى تركيا ومصر والصين — استعرضوا الوجهات، المدن، المعالم، الفنادق والعروض.'
        )}
      />
      <HubSection>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ocean-500">{t('ابحثوا مباشرة عن مدينة أو معلم أو فندق')} </p>
          <div className="flex gap-2">
            <CtaButton href="/search/" locale={locale} variant="outline">
              {t('ابحث')}
            </CtaButton>
            <CtaButton href="/offers/" locale={locale}>
              {t('العروض السياحية')}
            </CtaButton>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {DESTINATIONS.map((d) => (
            <DestinationCard key={d.slug} d={d} locale={locale} />
          ))}
        </div>
      </HubSection>
      <HubSection>
        <SectionHeading eyebrow={t('مقالات')} title={t('أحدث المقالات والنصائح')}>
          <MoreLink href="/blog/" locale={locale} label={t('كل المقالات')} />
        </SectionHeading>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ARTICLES.slice(0, 3).map((a) => (
            <ArticleCard key={a.slug} a={a} locale={locale} />
          ))}
        </div>
      </HubSection>
    </HubShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  DESTINATION HUB                                                           */
/* -------------------------------------------------------------------------- */

export function DestinationHubPage({ locale, slug }: { locale: Locale; slug: string }) {
  const d = getDestination(slug);
  if (!d) return null;
  const t = tx(locale);
  const cities = citiesByCountry(d.slug);
  const attractions = poisByCountry(d.slug, 'attraction').slice(0, 6);
  const hotels = hotelsByCountry(d.slug).slice(0, 3);
  const offers = getOffersByCountry(d.slug).slice(0, 3);
  const firstCity = cities[0];

  const infoCards = [
    { icon: CalendarDays, label: t('أفضل وقت للزيارة'), value: lt(d.bestTime, locale) },
    { icon: Coins, label: t('العملة'), value: d.currency },
    { icon: Globe2, label: t('اللغة'), value: lt(d.language, locale) },
    { icon: Sparkles, label: t('الوصول'), value: lt(d.gettingThere, locale) }
  ];

  return (
    <HubShell locale={locale}>
      <Breadcrumbs
        locale={locale}
        items={[{ label: t('وجهاتنا'), href: '/destinations/' }, { label: lt(d.name, locale) }]}
      />
      <PageHero
        image={d.image}
        eyebrow={t('وجهة سياحية')}
        title={lt(d.name, locale)}
        subtitle={lt(d.tagline, locale)}
      />

      <HubSection>
        <SectionHeading eyebrow={t('نظرة عامة')} title={t('عن الوجهة')} />
        <p className="max-w-3xl text-lg leading-relaxed text-ocean-600">{lt(d.intro, locale)}</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {infoCards.map((card, i) => (
            <div key={i} className="rounded-2xl border border-line-soft bg-white p-5">
              <p className="mb-2 flex items-center gap-2 font-display text-sm font-bold text-emerald-700">
                <card.icon className="h-4 w-4" aria-hidden="true" />
                {card.label}
              </p>
              <p className="text-sm leading-relaxed text-ocean-600">{card.value}</p>
            </div>
          ))}
        </div>
        {firstCity?.lat !== undefined && firstCity?.lng !== undefined ? (
          <div className="mt-6 max-w-md">
            <WeatherWidget
              lat={firstCity.lat}
              lng={firstCity.lng}
              locale={locale}
              label={lt(firstCity.name, locale)}
            />
          </div>
        ) : null}
      </HubSection>

      <HubSection>
        <SectionHeading eyebrow={t('أبرز المعالم')} title={t('ماذا تستكشفون')} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {d.highlights.map((h, i) => (
            <div key={i} className="rounded-2xl border border-line-soft bg-white p-5">
              <h3 className="mb-2 font-display text-lg font-bold text-ocean-700">
                {lt(h.title, locale)}
              </h3>
              <p className="text-sm leading-relaxed text-ocean-500">{lt(h.body, locale)}</p>
            </div>
          ))}
        </div>
      </HubSection>

      {cities.length ? (
        <HubSection>
          <SectionHeading eyebrow={t('المدن')} title={t('أهم المدن والمناطق')} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cities.map((c) => (
              <ContentCard
                key={c.slug}
                href={`/destinations/${c.country}/${c.slug}/`}
                locale={locale}
                image={c.image}
                title={lt(c.name, locale)}
                description={lt(c.tagline, locale)}
              />
            ))}
          </div>
        </HubSection>
      ) : null}

      {attractions.length ? (
        <HubSection>
          <SectionHeading eyebrow={t('أماكن سياحية')} title={t('أشهر المعالم السياحية')} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {attractions.map((p) => (
              <PoiCard key={p.slug} p={p} locale={locale} />
            ))}
          </div>
        </HubSection>
      ) : null}

      {hotels.length ? (
        <HubSection>
          <SectionHeading eyebrow={t('فنادق')} title={t('فنادق مقترحة')} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {hotels.map((h) => (
              <HotelCard key={h.slug} h={h} locale={locale} />
            ))}
          </div>
        </HubSection>
      ) : null}

      {offers.length ? (
        <HubSection>
          <SectionHeading eyebrow={t('عروض')} title={t('عروض هذه الوجهة')}>
            <MoreLink href={`/offers/${d.slug}/`} locale={locale} label={t('كل العروض')} />
          </SectionHeading>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((o) => (
              <OfferCard key={o.slug} o={o} locale={locale} />
            ))}
          </div>
        </HubSection>
      ) : null}

      {faqSection(d.faqs, t('أسئلة عن الوجهة'), locale)}

      <HubSection>
        <ReviewsSection entityType="destination" entityId={d.slug} locale={locale} />
      </HubSection>

      <HubSection>
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-ocean-900 p-6">
          <div className="mr-auto max-w-xl">
            <h2 className="font-display text-xl font-extrabold text-white">
              {t('جاهزون لترتيب رحلتكم؟')}
            </h2>
            <p className="mt-1 text-sm text-sand-100/80">
              {t('راسلونا على واتساب أو استعرضوا الباقات الجاهزة.')}
            </p>
          </div>
          <WhatsAppButton
            locale={locale}
            message={
              locale === 'ar'
                ? `مرحبًا، أرغب في الاستفسار عن رحلة إلى ${lt(d.name, locale)}`
                : locale === 'ms'
                  ? `Helo, saya ingin bertanya tentang perjalanan ke ${lt(d.name, locale)}`
                  : `Hello, I would like to ask about a trip to ${lt(d.name, locale)}`
            }
          />
          <CtaButton href="/#book" locale={locale}>
            {t('احجز الآن')}
          </CtaButton>
        </div>
      </HubSection>
    </HubShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  CITY PAGE                                                                 */
/* -------------------------------------------------------------------------- */

export function CityPage({
  locale,
  country,
  city
}: {
  locale: Locale;
  country: string;
  city: string;
}) {
  const d = getDestination(country);
  const c = getCity(country, city);
  if (!d || !c) return null;
  const t = tx(locale);
  const attractions = poisByCity(c.slug, 'attraction');
  const restaurants = poisByCity(c.slug, 'restaurant');
  const malls = poisByCity(c.slug, 'mall');
  const hotels = hotelsByCity(c.slug);
  const offers = getOffersByCountry(country).slice(0, 3);
  const allPois = [...attractions, ...restaurants, ...malls];

  return (
    <HubShell locale={locale}>
      <Breadcrumbs
        locale={locale}
        items={[
          { label: t('وجهاتنا'), href: '/destinations/' },
          { label: lt(d.name, locale), href: `/destinations/${d.slug}/` },
          { label: lt(c.name, locale) }
        ]}
      />
      <PageHero
        image={c.image}
        eyebrow={lt(d.name, locale)}
        title={lt(c.name, locale)}
        subtitle={lt(c.tagline, locale)}
      />

      <HubSection>
        <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <h2 className="mb-3 font-display text-2xl font-extrabold text-ocean-700">
              {t('عن المدينة')}
            </h2>
            <p className="text-lg leading-relaxed text-ocean-600">{lt(c.intro, locale)}</p>
            {c.highlights.length ? (
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                {c.highlights.map((h, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 rounded-xl bg-white p-3 text-sm text-ocean-600"
                  >
                    <Sparkles
                      className="mt-0.5 h-4 w-4 shrink-0 text-gold-500"
                      aria-hidden="true"
                    />
                    {lt(h, locale)}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="space-y-4">
            <div className="rounded-2xl border border-line-soft bg-white p-5">
              <p className="mb-1 flex items-center gap-2 font-display text-sm font-bold text-emerald-700">
                <CalendarDays className="h-4 w-4" aria-hidden="true" /> {t('أفضل وقت للزيارة')}
              </p>
              <p className="text-sm text-ocean-600">{lt(c.bestTime, locale)}</p>
            </div>
            <div className="rounded-2xl border border-line-soft bg-white p-5">
              <p className="mb-1 flex items-center gap-2 font-display text-sm font-bold text-emerald-700">
                <MapPin className="h-4 w-4" aria-hidden="true" /> {t('كيف تصلون؟')}
              </p>
              <p className="text-sm text-ocean-600">{lt(c.gettingThere, locale)}</p>
            </div>
            {c.lat !== undefined && c.lng !== undefined ? (
              <WeatherWidget lat={c.lat} lng={c.lng} locale={locale} label={lt(c.name, locale)} />
            ) : null}
          </div>
        </div>
      </HubSection>

      {allPois.length ? (
        <HubSection>
          <SectionHeading eyebrow={t('أماكن مقترحة')} title={t('أفضل الأماكن في المدينة')} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {allPois.map((p) => (
              <PoiCard key={p.slug} p={p} locale={locale} />
            ))}
          </div>
        </HubSection>
      ) : null}

      {hotels.length ? (
        <HubSection>
          <SectionHeading eyebrow={t('فنادق')} title={t('فنادق مقترحة في المدينة')} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {hotels.map((h) => (
              <HotelCard key={h.slug} h={h} locale={locale} />
            ))}
          </div>
        </HubSection>
      ) : null}

      {offers.length ? (
        <HubSection>
          <SectionHeading eyebrow={t('عروض')} title={t('عروض تشمل هذه المدينة')}>
            <MoreLink href={`/offers/${country}/`} locale={locale} label={t('كل العروض')} />
          </SectionHeading>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((o) => (
              <OfferCard key={o.slug} o={o} locale={locale} />
            ))}
          </div>
        </HubSection>
      ) : null}

      {faqSection(c.faqs, t('أسئلة عن المدينة'), locale)}

      <HubSection>
        <ReviewsSection entityType="city" entityId={c.slug} locale={locale} />
      </HubSection>

      <HubSection>
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-ocean-900 p-6">
          <div className="mr-auto max-w-xl">
            <h2 className="font-display text-xl font-extrabold text-white">
              {t('نصمم لكم برنامجًا يشمل')} {lt(c.name, locale)}
            </h2>
          </div>
          <WhatsAppButton
            locale={locale}
            message={
              locale === 'ar'
                ? `مرحبًا، أرغب في برنامج سياحي يشمل ${lt(c.name, locale)}`
                : locale === 'ms'
                  ? `Helo, saya ingin program pelancongan yang merangkumi ${lt(c.name, locale)}`
                  : `Hello, I would like a travel programme including ${lt(c.name, locale)}`
            }
          />
          <CtaButton href="/#book" locale={locale}>
            {t('احجز الآن')}
          </CtaButton>
        </div>
      </HubSection>
    </HubShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  POI PAGE (attraction / restaurant / mall)                                 */
/* -------------------------------------------------------------------------- */

export function PoiPage({ locale, slug }: { locale: Locale; slug: string }) {
  const p = getPoi(slug);
  if (!p) return null;
  const t = tx(locale);
  const d = getDestination(p.country);
  const c = getCity(p.country, p.city);
  const typeLabel =
    p.type === 'attraction'
      ? t('معلم سياحي')
      : p.type === 'restaurant'
        ? t('مطعم')
        : t('مول تجاري');
  const siblings = poisByCity(p.city)
    .filter((x) => x.slug !== p.slug && x.type === p.type)
    .slice(0, 3);
  const hotels = hotelsByCity(p.city).slice(0, 3);
  const faqs = p.faqs ?? [];

  return (
    <HubShell locale={locale}>
      <Breadcrumbs
        locale={locale}
        items={[
          { label: t('وجهاتنا'), href: '/destinations/' },
          ...(d ? [{ label: lt(d.name, locale), href: `/destinations/${d.slug}/` }] : []),
          ...(c
            ? [{ label: lt(c.name, locale), href: `/destinations/${c.country}/${c.slug}/` }]
            : []),
          { label: lt(p.name, locale) }
        ]}
      />
      <PageHero
        image={p.image}
        eyebrow={typeLabel}
        title={lt(p.name, locale)}
        subtitle={lt(p.summary, locale)}
      />

      <HubSection>
        <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <p className="text-lg leading-relaxed text-ocean-600">{lt(p.description, locale)}</p>
            {lto(p.tip, locale) ? (
              <p className="mt-5 rounded-2xl border border-gold-200 bg-gold-50/60 p-4 text-sm leading-relaxed text-ocean-700">
                <strong className="font-display">{t('نصيحة')}:</strong> {lto(p.tip, locale)}
              </p>
            ) : null}
          </div>
          <div className="space-y-4">
            <div className="rounded-2xl border border-line-soft bg-white p-5 text-sm text-ocean-600">
              <p className="mb-2 flex items-center gap-2 font-display font-bold text-emerald-700">
                <MapPin className="h-4 w-4" aria-hidden="true" /> {t('العنوان')}
              </p>
              <p className="mb-4">{lt(p.address, locale)}</p>
              {lto(p.hours, locale) ? (
                <>
                  <p className="mb-2 flex items-center gap-2 font-display font-bold text-emerald-700">
                    <Clock className="h-4 w-4" aria-hidden="true" /> {t('ساعات العمل')}
                  </p>
                  <p className="mb-4">{lto(p.hours, locale)}</p>
                </>
              ) : null}
              {lto(p.price, locale) ? (
                <>
                  <p className="mb-2 flex items-center gap-2 font-display font-bold text-emerald-700">
                    <Coins className="h-4 w-4" aria-hidden="true" /> {t('التذاكر والأسعار')}
                  </p>
                  <p className="mb-4">{lto(p.price, locale)}</p>
                </>
              ) : null}
              <MapPinLink lat={p.lat} lng={p.lng} label={lt(p.name, locale)} locale={locale} />
            </div>
            {p.packageId ? (
              <div className="rounded-2xl border border-line-soft bg-white p-5">
                <p className="mb-2 font-display text-sm font-bold text-ocean-700">
                  {t('ضمن باقة مقترحة')}
                </p>
                <CtaButton href="/#packages" locale={locale}>
                  {t('استعرض الباقات')}
                </CtaButton>
              </div>
            ) : null}
          </div>
        </div>
      </HubSection>

      {siblings.length ? (
        <HubSection>
          <SectionHeading eyebrow={t('أماكن مشابهة')} title={t('المزيد في نفس المدينة')} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {siblings.map((x) => (
              <PoiCard key={x.slug} p={x} locale={locale} />
            ))}
          </div>
        </HubSection>
      ) : null}

      {hotels.length ? (
        <HubSection>
          <SectionHeading eyebrow={t('فنادق')} title={t('فنادق قريبة')} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {hotels.map((h) => (
              <HotelCard key={h.slug} h={h} locale={locale} />
            ))}
          </div>
        </HubSection>
      ) : null}

      {faqSection(faqs, t('أسئلة شائعة'), locale)}

      <HubSection>
        <ReviewsSection entityType={p.type} entityId={p.slug} locale={locale} />
      </HubSection>

      <HubSection>
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-ocean-900 p-6">
          <div className="mr-auto max-w-xl">
            <h2 className="font-display text-xl font-extrabold text-white">
              {t('هل تريدون زيارته ضمن برنامجكم؟')}
            </h2>
          </div>
          <WhatsAppButton
            locale={locale}
            message={
              locale === 'ar'
                ? `مرحبًا، أرغب في زيارة ${lt(p.name, locale)} ضمن برنامج سياحي`
                : locale === 'ms'
                  ? `Helo, saya ingin melawat ${lt(p.name, locale)} dalam program pelancongan`
                  : `Hello, I would like to visit ${lt(p.name, locale)} as part of a tour`
            }
          />
        </div>
      </HubSection>
    </HubShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  HOTEL PAGE                                                                */
/* -------------------------------------------------------------------------- */

export function HotelPage({ locale, slug }: { locale: Locale; slug: string }) {
  const h = getHotel(slug);
  if (!h) return null;
  const t = tx(locale);
  const d = getDestination(h.country);
  const c = getCity(h.country, h.city);
  const whatsapp = `${
    locale === 'ar'
      ? `مرحبًا، أرغب في الاستفسار عن فندق ${lt(h.name, locale)}`
      : locale === 'ms'
        ? `Helo, saya ingin bertanya tentang hotel ${lt(h.name, locale)}`
        : `Hello, I would like to ask about ${lt(h.name, locale)}`
  }`;

  return (
    <HubShell locale={locale}>
      <Breadcrumbs
        locale={locale}
        items={[
          { label: t('وجهاتنا'), href: '/destinations/' },
          ...(d ? [{ label: lt(d.name, locale), href: `/destinations/${d.slug}/` }] : []),
          ...(c
            ? [{ label: lt(c.name, locale), href: `/destinations/${c.country}/${c.slug}/` }]
            : []),
          { label: lt(h.name, locale) }
        ]}
      />
      <PageHero
        image={h.image}
        eyebrow={`${h.stars}★ ${t('فندق')}`}
        title={lt(h.name, locale)}
        subtitle={lt(h.area, locale)}
      />

      <HubSection>
        <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <div className="mb-3 flex items-center gap-3">
              <Stars value={h.stars} />
              <span className="text-sm text-ocean-500">{lt(h.area, locale)}</span>
            </div>
            <p className="text-lg leading-relaxed text-ocean-600">{lt(h.description, locale)}</p>

            {h.rooms.length ? (
              <div className="mt-8">
                <h2 className="mb-4 font-display text-2xl font-extrabold text-ocean-700">
                  {t('أنواع الغرف')}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {h.rooms.map((room, i) => (
                    <div key={i} className="rounded-2xl border border-line-soft bg-white p-5">
                      <h3 className="font-display font-bold text-ocean-700">
                        {lt(room.name, locale)}
                      </h3>
                      <p className="mt-1 text-sm text-ocean-500">{lt(room.note, locale)}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-line-soft bg-white p-5">
              <p className="mb-2 font-display text-sm font-bold text-emerald-700">
                {t('الأماكن القريبة')}
              </p>
              <ul className="space-y-2 text-sm text-ocean-600">
                {h.nearby.map((n, i) => (
                  <li key={i} className="flex items-start justify-between gap-3">
                    <span>{lt(n.name, locale)}</span>
                    <span className="shrink-0 text-xs text-ocean-500">
                      {lt(n.distance, locale)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4">
                <MapPinLink lat={h.lat} lng={h.lng} label={lt(h.name, locale)} locale={locale} />
              </div>
            </div>
            <div className="rounded-2xl border border-gold-200 bg-gold-50/60 p-5 text-sm text-ocean-700">
              {lt(h.bookingNote, locale)}
            </div>
            <div className="rounded-2xl border border-line-soft bg-white p-5">
              <p className="mb-3 font-display text-sm font-bold text-ocean-700">
                {t('احجزوا هذا الفندق ضمن باقة')}
              </p>
              <div className="flex flex-wrap gap-2">
                <WhatsAppButton locale={locale} message={whatsapp} />
                <CtaButton href="/#book" locale={locale} variant="outline">
                  {t('احجز الآن')}
                </CtaButton>
              </div>
            </div>
          </div>
        </div>
      </HubSection>

      <HubSection>
        <ReviewsSection entityType="hotel" entityId={h.slug} locale={locale} />
      </HubSection>
    </HubShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  OFFERS                                                                    */
/* -------------------------------------------------------------------------- */

function OfferWithPrice({ o, locale }: { o: Offer; locale: Locale }) {
  const t = tx(locale);
  const href = o.packageId ? '/#packages' : `/offers/${o.country}/`;
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-line-soft bg-white shadow-soft">
      <div className="relative h-44 overflow-hidden">
        <Image
          src={o.image}
          alt={lt(o.title, locale)}
          fill
          sizes="(min-width: 1024px) 33vw, 100vw"
          className="object-cover"
        />
        {o.badge ? (
          <span className="absolute start-3 top-3 rounded-full bg-gold-400 px-3 py-1 font-display text-xs font-bold text-ocean-900">
            {lt(o.badge, locale)}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-bold text-ocean-700">{lt(o.title, locale)}</h3>
        <p className="mt-2 text-sm leading-relaxed text-ocean-500">{lt(o.description, locale)}</p>
        <ul className="mt-3 space-y-1.5 text-sm text-ocean-600">
          {o.includes.map((inc, i) => (
            <li key={i}>• {lt(inc, locale)}</li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-4">
          <p className="font-display text-lg font-extrabold text-emerald-700">
            {priceLabel(o.priceFrom, locale)}{' '}
            <span className="text-xs font-semibold text-ocean-500">
              / {o.nights} {t('ليالي')}
            </span>
          </p>
          <Link
            href={localizePath(href, locale)}
            className="rounded-full bg-gold-400 px-4 py-2 font-display text-sm font-bold text-ocean-900 hover:bg-gold-500"
          >
            {o.packageId ? t('احجز الباقة') : t('اطلب عرضًا')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function OffersIndexPage({ locale }: { locale: Locale }) {
  const t = tx(locale);
  return (
    <HubShell locale={locale}>
      <Breadcrumbs locale={locale} items={[{ label: t('العروض السياحية') }]} />
      <PageHero
        image="/travel/dest-kl.jpg"
        eyebrow={t('العروض السياحية')}
        title={t('عروض وباقات جاهزة')}
        subtitle={t('باقاتنا الجاهزة وعروضنا المخصصة لكل وجهة — اختر وجهة وتعرّف على التفاصيل.')}
      />
      <HubSection>
        <div className="space-y-10">
          {DESTINATIONS.map((d) => {
            const list = getOffersByCountry(d.slug);
            if (!list.length) return null;
            return (
              <div key={d.slug}>
                <SectionHeading title={lt(d.name, locale)}>
                  <MoreLink
                    href={`/destinations/${d.slug}/`}
                    locale={locale}
                    label={t('عن الوجهة')}
                  />
                </SectionHeading>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((o) => (
                    <OfferWithPrice key={o.slug} o={o} locale={locale} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </HubSection>
    </HubShell>
  );
}

export function OffersCountryPage({ locale, country }: { locale: Locale; country: string }) {
  const d = getDestination(country);
  if (!d) return null;
  const t = tx(locale);
  const list = getOffersByCountry(country);
  return (
    <HubShell locale={locale}>
      <Breadcrumbs
        locale={locale}
        items={[{ label: t('العروض السياحية'), href: '/offers/' }, { label: lt(d.name, locale) }]}
      />
      <PageHero
        image={d.image}
        eyebrow={t('عروض')}
        title={`${t('عروض')} ${lt(d.name, locale)}`}
        subtitle={lt(d.tagline, locale)}
      />
      <HubSection>
        <SectionHeading title={t('العروض المتاحة')}>
          <MoreLink href={`/destinations/${d.slug}/`} locale={locale} label={t('عن الوجهة')} />
        </SectionHeading>
        {list.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((o) => (
              <OfferWithPrice key={o.slug} o={o} locale={locale} />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl bg-white p-6 text-ocean-500">
            {t('لا توجد عروض جاهزة حاليًا — راسلونا لعرض مخصص.')}
          </p>
        )}
      </HubSection>
      <HubSection>
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-ocean-900 p-6">
          <h2 className="mr-auto font-display text-xl font-extrabold text-white">
            {t('تريدون عرضًا مخصصًا؟')}
          </h2>
          <WhatsAppButton
            locale={locale}
            message={
              locale === 'ar'
                ? `مرحبًا، أريد عرضًا مخصصًا لـ ${lt(d.name, locale)}`
                : locale === 'ms'
                  ? `Helo, saya mahukan sebut harga khas untuk ${lt(d.name, locale)}`
                  : `Hello, I would like a tailored quote for ${lt(d.name, locale)}`
            }
          />
        </div>
      </HubSection>
    </HubShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  BLOG                                                                      */
/* -------------------------------------------------------------------------- */

export function BlogIndexPage({ locale }: { locale: Locale }) {
  const t = tx(locale);
  return (
    <HubShell locale={locale}>
      <Breadcrumbs locale={locale} items={[{ label: t('المدونة') }]} />
      <PageHero
        image="/travel/hero-kl.jpg"
        eyebrow={t('نصائح ومقالات سياحية')}
        title={t('المدونة والنصائح السياحية')}
        subtitle={t('أدلة عملية عن الوجهات والفنادق والطعام الحلال وتنظيم الرحلات.')}
      />
      <HubSection>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ARTICLES.map((a) => (
            <ArticleCard key={a.slug} a={a} locale={locale} />
          ))}
        </div>
      </HubSection>
    </HubShell>
  );
}

export function ArticlePage({ locale, slug }: { locale: Locale; slug: string }) {
  const a = getArticle(slug);
  if (!a) return null;
  const t = tx(locale);
  const related = ARTICLES.filter((x) => x.slug !== a.slug).slice(0, 3);
  return (
    <HubShell locale={locale}>
      <Breadcrumbs
        locale={locale}
        items={[{ label: t('المدونة'), href: '/blog/' }, { label: lt(a.title, locale) }]}
      />
      <PageHero
        image={a.cover}
        eyebrow={lt(a.tag, locale)}
        title={lt(a.title, locale)}
        subtitle={lt(a.excerpt, locale)}
      />
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <p className="mb-6 text-sm text-ocean-500">
          {a.date} · {a.readingMinutes}{' '}
          {locale === 'ar' ? 'دقائق قراءة' : locale === 'ms' ? 'minit bacaan' : 'min read'}
        </p>
        <div className="space-y-8">
          {a.sections.map((s, i) => (
            <section key={i}>
              <h2 className="mb-3 font-display text-2xl font-bold text-ocean-700">
                {lt(s.heading, locale)}
              </h2>
              <p className="text-lg leading-relaxed text-ocean-600">{lt(s.body, locale)}</p>
            </section>
          ))}
        </div>
        {a.faqs?.length ? (
          <div className="mt-10">
            <h2 className="mb-4 font-display text-2xl font-bold text-ocean-700">
              {t('أسئلة شائعة')}
            </h2>
            <FaqAccordion items={a.faqs} locale={locale} />
          </div>
        ) : null}
        <div className="mt-10 flex flex-wrap gap-2">
          <CtaButton href="/#book" locale={locale}>
            {t('احجز الآن')}
          </CtaButton>
          <CtaButton href="/destinations/" locale={locale} variant="outline">
            {t('تصفّح الوجهات')}
          </CtaButton>
        </div>
      </article>
      <HubSection>
        <SectionHeading title={t('مقالات ذات صلة')} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((r) => (
            <ArticleCard key={r.slug} a={r} locale={locale} />
          ))}
        </div>
      </HubSection>
    </HubShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  PRACTICAL INFO                                                            */
/* -------------------------------------------------------------------------- */

export function TravelInfoPage({ locale }: { locale: Locale }) {
  const t = tx(locale);
  return (
    <HubShell locale={locale}>
      <Breadcrumbs locale={locale} items={[{ label: t('معلومات المسافر') }]} />
      <PageHero
        image="/travel/hero-kl.jpg"
        eyebrow={t('معلومات المسافر')}
        title={t('دليل المسافر العملي')}
        subtitle={t(
          'المواصلات، الطيران، السفارات، الأرقام المهمة، والفعاليات — كل ما تحتاجونه قبل السفر.'
        )}
      />
      <HubSection>
        <div className="mb-6 flex flex-wrap gap-2">
          {PRACTICAL_INFO.map((s) => (
            <a
              key={s.slug}
              href={`#${s.slug}`}
              className="rounded-full border border-line-soft bg-white px-4 py-2 font-display text-sm font-bold text-ocean-600 hover:bg-sand-100"
            >
              {lt(s.title, locale)}
            </a>
          ))}
        </div>
        <div className="space-y-10">
          {PRACTICAL_INFO.map((s) => (
            <section key={s.slug} id={s.slug} className="scroll-mt-28">
              <h2 className="mb-2 font-display text-2xl font-extrabold text-ocean-700">
                {lt(s.title, locale)}
              </h2>
              <p className="mb-5 max-w-3xl text-ocean-500">{lt(s.intro, locale)}</p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {s.items.map((item, i) => (
                  <div key={i} className="rounded-2xl border border-line-soft bg-white p-5">
                    <h3 className="mb-2 font-display font-bold text-ocean-700">
                      {lt(item.title, locale)}
                    </h3>
                    <p className="text-sm leading-relaxed text-ocean-500">
                      {lt(item.body, locale)}
                    </p>
                    {item.link ? (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener"
                        className="mt-3 inline-block font-display text-sm font-bold text-emerald-700 hover:text-emerald-800"
                      >
                        {item.linkLabel ? lt(item.linkLabel, locale) : item.link} →
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </HubSection>
    </HubShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  BOOKING TERMS                                                             */
/* -------------------------------------------------------------------------- */

export function BookingTermsPage({ locale }: { locale: Locale }) {
  const t = tx(locale);
  return (
    <HubShell locale={locale}>
      <Breadcrumbs locale={locale} items={[{ label: t('شروط الحجز') }]} />
      <PageHero
        image="/travel/dest-kl.jpg"
        eyebrow={t('كيفية الحجز')}
        title={t('شروط الحجز والدفع')}
        subtitle={t('طرق الحجز، الدفعة المقدمة، سياسة الإلغاء، وبيانات التحويل البنكي.')}
      />
      <HubSection>
        <div className="mx-auto max-w-3xl space-y-8">
          {BOOKING_TERMS.map((s, i) => (
            <section key={i} className="rounded-2xl border border-line-soft bg-white p-6">
              <h2 className="mb-3 font-display text-xl font-extrabold text-ocean-700">
                {lt(s.heading, locale)}
              </h2>
              <p className="leading-relaxed text-ocean-600">{lt(s.body, locale)}</p>
              {s.bullets?.length ? (
                <ul className="mt-4 space-y-2 text-sm text-ocean-600">
                  {s.bullets.map((b, j) => (
                    <li key={j} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
                      />
                      {lt(b, locale)}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
          <div className="flex flex-wrap gap-2">
            <CtaButton href="/#book" locale={locale}>
              {t('احجز الآن')}
            </CtaButton>
            <CtaButton href="/terms/" locale={locale} variant="outline">
              {t('الشروط والأحكام')}
            </CtaButton>
          </div>
        </div>
      </HubSection>
    </HubShell>
  );
}

/* -------------------------------------------------------------------------- */
/*  CREDENTIALS + BRANCHES + VIDEO TESTIMONIALS                               */
/* -------------------------------------------------------------------------- */

export function CredentialsPage({ locale }: { locale: Locale }) {
  const t = tx(locale);
  const visible = CREDENTIALS.filter((c) => c.value || c.note);
  return (
    <HubShell locale={locale}>
      <Breadcrumbs locale={locale} items={[{ label: t('التراخيص والوثائق') }]} />
      <PageHero
        image="/travel/hero-kl.jpg"
        eyebrow={t('عن الشركة')}
        title={t('التراخيص والوثائق الرسمية')}
        subtitle={t('نلتزم بالشفافية: تراخيصنا وعضوياتنا وبيانات مكاتبنا.')}
      />
      <HubSection>
        <div className="grid gap-5 lg:grid-cols-2">
          {visible.map((c, i) => (
            <div key={i} className="rounded-2xl border border-line-soft bg-white p-6">
              <h2 className="mb-2 font-display text-lg font-bold text-ocean-700">
                {lt(c.label, locale)}
              </h2>
              {c.value ? (
                <p className="mb-2 font-display text-xl font-extrabold text-emerald-700" dir="ltr">
                  {c.value}
                </p>
              ) : null}
              <p className="text-sm leading-relaxed text-ocean-500">{lt(c.note, locale)}</p>
              {c.link ? (
                <a
                  href={c.link}
                  target="_blank"
                  rel="noopener"
                  className="mt-3 inline-block font-display text-sm font-bold text-emerald-700 hover:text-emerald-800"
                >
                  {c.linkLabel ? lt(c.linkLabel, locale) : c.link} →
                </a>
              ) : null}
            </div>
          ))}
        </div>
      </HubSection>

      <HubSection>
        <SectionHeading eyebrow={t('مكاتبنا')} title={t('تواصلوا معنا')} />
        <div className="grid gap-5 lg:grid-cols-2">
          {BRANCHES.map((b, i) => (
            <div key={i} className="rounded-2xl border border-line-soft bg-white p-6">
              <h3 className="mb-2 font-display text-lg font-bold text-ocean-700">
                {lt(b.name, locale)}
              </h3>
              <p className="text-sm leading-relaxed text-ocean-600">{lt(b.address, locale)}</p>
              {b.hours ? (
                <p className="mt-2 text-xs text-ocean-500">{lt(b.hours, locale)}</p>
              ) : null}
              <div className="mt-3 flex flex-wrap items-center gap-4">
                {b.phone ? (
                  <a
                    href={`tel:${b.phone}`}
                    className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700"
                    dir="ltr"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" /> {b.phone}
                  </a>
                ) : null}
                <MapPinLink lat={b.lat} lng={b.lng} label={lt(b.name, locale)} locale={locale} />
              </div>
            </div>
          ))}
        </div>
      </HubSection>

      {VIDEO_TESTIMONIALS.length ? (
        <HubSection>
          <SectionHeading eyebrow={t('آراء العملاء')} title={t('تجارب عملائنا بالفيديو')} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {VIDEO_TESTIMONIALS.map((v, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-line-soft bg-white">
                <div className="aspect-video">
                  <iframe
                    title={lt(v.name, locale)}
                    src={`https://www.youtube-nocookie.com/embed/${v.youtubeId}`}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full"
                  />
                </div>
                <div className="p-4">
                  <p className="font-display font-bold text-ocean-700">{lt(v.name, locale)}</p>
                  <p className="text-xs text-ocean-500">{lt(v.origin, locale)}</p>
                </div>
              </div>
            ))}
          </div>
        </HubSection>
      ) : null}

      <HubSection>
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-ocean-900 p-6">
          <h2 className="mr-auto font-display text-xl font-extrabold text-white">
            {t('لديكم سؤال عن التراخيص؟')}
          </h2>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener"
            className="rounded-full bg-gold-400 px-5 py-2.5 font-display text-sm font-bold text-ocean-900"
          >
            {t('راسلونا على واتساب')}
          </a>
        </div>
      </HubSection>
    </HubShell>
  );
}

export function SearchPage({ locale }: { locale: Locale }) {
  const t = tx(locale);
  return (
    <HubShell locale={locale}>
      <Breadcrumbs locale={locale} items={[{ label: t('البحث') }]} />
      <div className="py-10">
        <TravelSearchPage locale={locale} />
      </div>
    </HubShell>
  );
}
