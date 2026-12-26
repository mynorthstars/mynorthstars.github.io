import type { Metadata } from 'next';
import type { ComponentType } from 'react';

import { localizePath, translate, type Locale } from '@northstars/i18n';

import {
  ArticlePage,
  BlogIndexPage,
  BookingTermsPage,
  CityPage,
  CredentialsPage,
  DestinationHubPage,
  DestinationsIndexPage,
  HotelPage,
  OffersCountryPage,
  OffersIndexPage,
  PoiPage,
  SearchPage,
  TravelInfoPage
} from '@/components/travel-hub/pages';
import {
  ARTICLES,
  allTravelContentPaths,
  getArticle,
  getCity,
  getDestination,
  getHotel,
  getOffersByCountry,
  getPoi,
  type FaqItem,
  type L10n
} from '@/content/travel';

const SITE = 'https://alyafie.my';
const OG_IMAGE = '/brand/alyafie-group-icon-1024.png';

export interface TravelContentRoute {
  Component: ComponentType<{ locale: Locale }>;
  metadata: Metadata;
  jsonLd: Record<string, unknown>;
}

/** All content paths used for static generation / sitemap. */
export function travelContentPaths(): string[] {
  return allTravelContentPaths();
}

function lt(value: L10n, locale: Locale): string {
  return value[locale] || value.ar;
}

function inLanguageOf(locale: Locale): string {
  return locale === 'ar' ? 'ar' : locale === 'en' ? 'en' : 'ms';
}

function pathUrl(path: string, locale: Locale): string {
  return SITE + localizePath(`/${path}/`, locale);
}

function contentMetadata(
  path: string,
  locale: Locale,
  title: string,
  description: string,
  image = OG_IMAGE,
  noindex = false
): Metadata {
  const localized = localizePath(`/${path}/`, locale);
  const alternate = (loc: Locale) => localizePath(`/${path}/`, loc);
  return {
    title,
    description,
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
    alternates: {
      canonical: localized,
      languages: {
        ar: alternate('ar'),
        en: alternate('en'),
        ms: alternate('ms'),
        'x-default': alternate('ar')
      }
    },
    openGraph: {
      title,
      description,
      url: pathUrl(path, locale),
      siteName: 'Alyafie Group',
      locale: locale === 'ar' ? 'ar' : locale === 'en' ? 'en' : 'ms',
      type: 'website',
      images: [{ url: image.startsWith('/') ? image : `/travel/${image}`, alt: title }]
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image.startsWith('/') ? image : `/travel/${image}`]
    }
  };
}

/* ------------------------------- JSON-LD ---------------------------------- */

interface Crumb {
  name: string;
  path: string;
}

function graph(
  locale: Locale,
  path: string,
  name: string,
  description: string,
  crumbs: Crumb[],
  faqs: readonly FaqItem[],
  extra?: Record<string, unknown>
): Record<string, unknown> {
  const url = pathUrl(path, locale);
  const inLanguage = inLanguageOf(locale);
  const nodes: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: 'Alyafie Group',
      url: SITE,
      logo: `${SITE}/brand/alyafie-group-mark.png`
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#website`,
      url: SITE,
      name: 'Alyafie Group',
      publisher: { '@id': `${SITE}/#organization` },
      inLanguage
    },
    {
      '@type': 'WebPage',
      '@id': url + '#webpage',
      url,
      name,
      description,
      inLanguage,
      isPartOf: { '@id': `${SITE}/#website` },
      about: { '@id': `${SITE}/#organization` }
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((c, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: c.name,
        item: pathUrl(c.path, locale)
      }))
    }
  ];

  if (faqs.length) {
    nodes.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: lt(f.q, locale),
        acceptedAnswer: { '@type': 'Answer', text: lt(f.a, locale) }
      }))
    });
  }
  if (extra) {
    // Anchor the specific entity to the page URL.
    nodes.push({ '@id': url + '#entity', ...extra });
  }
  return { '@context': 'https://schema.org', '@graph': nodes };
}

/* ------------------------------- Resolver --------------------------------- */

function t(locale: Locale, s: string): string {
  return translate(s, locale);
}

export function resolveTravelContent(key: string, locale: Locale): TravelContentRoute | null {
  const parts = key.split('/').filter(Boolean);
  const [section, a, b] = parts;

  if (section === 'destinations' && parts.length === 1) {
    return {
      Component: ({ locale: l }) => <DestinationsIndexPage locale={l} />,
      metadata: contentMetadata(
        'destinations',
        locale,
        t(locale, 'وجهاتنا السياحية'),
        t(locale, 'اكتشفوا الوجهات والمدن والمعالم والفنادق والعروض في آسيا وأوروبا.'),
        '/travel/hero-kl.jpg'
      ),
      jsonLd: graph(
        locale,
        'destinations',
        t(locale, 'وجهاتنا السياحية'),
        t(locale, 'اكتشفوا الوجهات والمدن والمعالم والفنادق والعروض.'),
        [
          { name: t(locale, 'الرئيسية'), path: '' },
          { name: t(locale, 'وجهاتنا'), path: 'destinations' }
        ],
        []
      )
    };
  }

  if (section === 'destinations' && a && !b) {
    const d = getDestination(a);
    if (!d) return null;
    const name = lt(d.name, locale);
    const description = lt(d.tagline, locale);
    return {
      Component: ({ locale: l }) => <DestinationHubPage locale={l} slug={a} />,
      metadata: contentMetadata(
        `destinations/${a}`,
        locale,
        `${name} — ${t(locale, 'وجهة سياحية')}`,
        description,
        d.image
      ),
      jsonLd: graph(
        locale,
        `destinations/${a}`,
        name,
        description,
        [
          { name: t(locale, 'الرئيسية'), path: '' },
          { name: t(locale, 'وجهاتنا'), path: 'destinations' },
          { name, path: `destinations/${a}` }
        ],
        d.faqs,
        { '@type': 'TouristDestination', name, description, image: d.image }
      )
    };
  }

  if (section === 'destinations' && a && b) {
    const c = getCity(a, b);
    const d = getDestination(a);
    if (!c || !d) return null;
    const name = lt(c.name, locale);
    const description = lt(c.tagline, locale);
    return {
      Component: ({ locale: l }) => <CityPage locale={l} country={a} city={b} />,
      metadata: contentMetadata(
        `destinations/${a}/${b}`,
        locale,
        `${name} — ${t(locale, 'دليل المدينة')}`,
        description,
        c.image
      ),
      jsonLd: graph(
        locale,
        `destinations/${a}/${b}`,
        name,
        description,
        [
          { name: t(locale, 'الرئيسية'), path: '' },
          { name: t(locale, 'وجهاتنا'), path: 'destinations' },
          { name: lt(d.name, locale), path: `destinations/${a}` },
          { name, path: `destinations/${a}/${b}` }
        ],
        c.faqs,
        {
          '@type': 'City',
          name,
          description,
          ...(c.lat !== undefined && c.lng !== undefined
            ? { geo: { '@type': 'GeoCoordinates', latitude: c.lat, longitude: c.lng } }
            : {})
        }
      )
    };
  }

  if (section === 'places' && a && parts.length === 2) {
    const p = getPoi(a);
    if (!p) return null;
    const d = getDestination(p.country);
    const c = getCity(p.country, p.city);
    const name = lt(p.name, locale);
    const description = lt(p.summary, locale);
    const schemaType =
      p.type === 'attraction'
        ? 'TouristAttraction'
        : p.type === 'restaurant'
          ? 'Restaurant'
          : 'ShoppingCenter';
    const extra: Record<string, unknown> = {
      '@type': schemaType,
      name,
      description,
      image: p.image,
      ...(p.lat !== undefined && p.lng !== undefined
        ? { geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lng } }
        : {}),
      ...(p.hours ? { openingHours: lt(p.hours, locale) } : {}),
      ...(p.address
        ? { address: { '@type': 'PostalAddress', streetAddress: lt(p.address, locale) } }
        : {})
    };
    return {
      Component: ({ locale: l }) => <PoiPage locale={l} slug={a} />,
      metadata: contentMetadata(`places/${a}`, locale, name, description, p.image),
      jsonLd: graph(
        locale,
        `places/${a}`,
        name,
        description,
        [
          { name: t(locale, 'الرئيسية'), path: '' },
          { name: t(locale, 'وجهاتنا'), path: 'destinations' },
          ...(d ? [{ name: lt(d.name, locale), path: `destinations/${d.slug}` }] : []),
          ...(c ? [{ name: lt(c.name, locale), path: `destinations/${c.country}/${c.slug}` }] : []),
          { name, path: `places/${a}` }
        ],
        p.faqs ?? [],
        extra
      )
    };
  }

  if (section === 'hotels' && a && parts.length === 2) {
    const h = getHotel(a);
    if (!h) return null;
    const d = getDestination(h.country);
    const c = getCity(h.country, h.city);
    const name = lt(h.name, locale);
    const description = lt(h.description, locale);
    return {
      Component: ({ locale: l }) => <HotelPage locale={l} slug={a} />,
      metadata: contentMetadata(
        `hotels/${a}`,
        locale,
        `${name} — ${t(locale, 'فندق')}`,
        description,
        h.image
      ),
      jsonLd: graph(
        locale,
        `hotels/${a}`,
        name,
        description,
        [
          { name: t(locale, 'الرئيسية'), path: '' },
          { name: t(locale, 'وجهاتنا'), path: 'destinations' },
          ...(d ? [{ name: lt(d.name, locale), path: `destinations/${d.slug}` }] : []),
          ...(c ? [{ name: lt(c.name, locale), path: `destinations/${c.country}/${c.slug}` }] : []),
          { name, path: `hotels/${a}` }
        ],
        [],
        {
          '@type': 'Hotel',
          name,
          description,
          image: h.image,
          starRating: { '@type': 'Rating', ratingValue: h.stars },
          ...(h.lat !== undefined && h.lng !== undefined
            ? { geo: { '@type': 'GeoCoordinates', latitude: h.lat, longitude: h.lng } }
            : {})
        }
      )
    };
  }

  if (section === 'offers' && parts.length === 1) {
    return {
      Component: ({ locale: l }) => <OffersIndexPage locale={l} />,
      metadata: contentMetadata(
        'offers',
        locale,
        t(locale, 'العروض السياحية'),
        t(locale, 'باقات وعروض سياحية جاهزة لكل وجهة.'),
        '/travel/dest-kl.jpg'
      ),
      jsonLd: graph(
        locale,
        'offers',
        t(locale, 'العروض السياحية'),
        t(locale, 'باقات وعروض سياحية جاهزة لكل وجهة.'),
        [
          { name: t(locale, 'الرئيسية'), path: '' },
          { name: t(locale, 'العروض السياحية'), path: 'offers' }
        ],
        []
      )
    };
  }

  if (section === 'offers' && a && parts.length === 2) {
    const d = getDestination(a);
    if (!d) return null;
    const name = `${t(locale, 'عروض')} ${lt(d.name, locale)}`;
    const description = lt(d.tagline, locale);
    const offers = getOffersByCountry(a);
    const extra = offers.length
      ? {
          '@type': 'ItemList',
          name,
          itemListElement: offers.map((o, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: lt(o.title, locale),
            url: pathUrl(`offers/${a}`, locale)
          }))
        }
      : undefined;
    return {
      Component: ({ locale: l }) => <OffersCountryPage locale={l} country={a} />,
      metadata: contentMetadata(`offers/${a}`, locale, name, description, d.image),
      jsonLd: graph(
        locale,
        `offers/${a}`,
        name,
        description,
        [
          { name: t(locale, 'الرئيسية'), path: '' },
          { name: t(locale, 'العروض السياحية'), path: 'offers' },
          { name: lt(d.name, locale), path: `offers/${a}` }
        ],
        [],
        extra
      )
    };
  }

  if (section === 'blog' && parts.length === 1) {
    return {
      Component: ({ locale: l }) => <BlogIndexPage locale={l} />,
      metadata: contentMetadata(
        'blog',
        locale,
        t(locale, 'المدونة والنصائح السياحية'),
        t(locale, 'أدلة ومقالات عن الوجهات والفنادق والطعام الحلال.'),
        '/travel/hero-kl.jpg'
      ),
      jsonLd: graph(
        locale,
        'blog',
        t(locale, 'المدونة والنصائح السياحية'),
        t(locale, 'أدلة ومقالات عن الوجهات والفنادق والطعام الحلال.'),
        [
          { name: t(locale, 'الرئيسية'), path: '' },
          { name: t(locale, 'المدونة'), path: 'blog' }
        ],
        [],
        {
          '@type': 'Blog',
          name: t(locale, 'المدونة'),
          blogPost: ARTICLES.slice(0, 3).map((art) => ({
            '@type': 'BlogPosting',
            headline: lt(art.title, locale),
            url: pathUrl(`blog/${art.slug}`, locale),
            datePublished: art.date
          }))
        }
      )
    };
  }

  if (section === 'blog' && a && parts.length === 2) {
    const art = getArticle(a);
    if (!art) return null;
    const name = lt(art.title, locale);
    const description = lt(art.excerpt, locale);
    const extra: Record<string, unknown> = {
      '@type': 'Article',
      headline: name,
      description,
      image: art.cover,
      datePublished: art.date,
      inLanguage: inLanguageOf(locale),
      author: { '@id': `${SITE}/#organization` },
      publisher: { '@id': `${SITE}/#organization` }
    };
    return {
      Component: ({ locale: l }) => <ArticlePage locale={l} slug={a} />,
      metadata: contentMetadata(`blog/${a}`, locale, name, description, art.cover),
      jsonLd: graph(
        locale,
        `blog/${a}`,
        name,
        description,
        [
          { name: t(locale, 'الرئيسية'), path: '' },
          { name: t(locale, 'المدونة'), path: 'blog' },
          { name, path: `blog/${a}` }
        ],
        art.faqs ?? [],
        extra
      )
    };
  }

  if (section === 'travel-info' && parts.length === 1) {
    return {
      Component: ({ locale: l }) => <TravelInfoPage locale={l} />,
      metadata: contentMetadata(
        'travel-info',
        locale,
        t(locale, 'دليل المسافر العملي'),
        t(locale, 'المواصلات والطيران والسفارات والأرقام المهمة والفعاليات.'),
        '/travel/hero-kl.jpg'
      ),
      jsonLd: graph(
        locale,
        'travel-info',
        t(locale, 'دليل المسافر العملي'),
        t(locale, 'المواصلات والطيران والسفارات والأرقام المهمة والفعاليات.'),
        [
          { name: t(locale, 'الرئيسية'), path: '' },
          { name: t(locale, 'معلومات المسافر'), path: 'travel-info' }
        ],
        []
      )
    };
  }

  if (section === 'booking-terms' && parts.length === 1) {
    return {
      Component: ({ locale: l }) => <BookingTermsPage locale={l} />,
      metadata: contentMetadata(
        'booking-terms',
        locale,
        t(locale, 'شروط الحجز والدفع'),
        t(locale, 'طرق الحجز، الدفعة المقدمة، سياسة الإلغاء، وبيانات التحويل البنكي.'),
        '/travel/dest-kl.jpg'
      ),
      jsonLd: graph(
        locale,
        'booking-terms',
        t(locale, 'شروط الحجز والدفع'),
        t(locale, 'طرق الحجز، الدفعة المقدمة، سياسة الإلغاء، وبيانات التحويل البنكي.'),
        [
          { name: t(locale, 'الرئيسية'), path: '' },
          { name: t(locale, 'شروط الحجز'), path: 'booking-terms' }
        ],
        []
      )
    };
  }

  if (section === 'credentials' && parts.length === 1) {
    return {
      Component: ({ locale: l }) => <CredentialsPage locale={l} />,
      metadata: contentMetadata(
        'credentials',
        locale,
        t(locale, 'التراخيص والوثائق الرسمية'),
        t(locale, 'تراخيصنا وعضوياتنا وبيانات مكاتبنا.'),
        '/travel/hero-kl.jpg'
      ),
      jsonLd: graph(
        locale,
        'credentials',
        t(locale, 'التراخيص والوثائق الرسمية'),
        t(locale, 'تراخيصنا وعضوياتنا وبيانات مكاتبنا.'),
        [
          { name: t(locale, 'الرئيسية'), path: '' },
          { name: t(locale, 'التراخيص والوثائق'), path: 'credentials' }
        ],
        []
      )
    };
  }

  if (section === 'search' && parts.length === 1) {
    return {
      Component: ({ locale: l }) => <SearchPage locale={l} />,
      metadata: contentMetadata(
        'search',
        locale,
        t(locale, 'البحث'),
        t(locale, 'ابحثوا في الوجهات والفنادق والمعالم.'),
        '/travel/hero-kl.jpg',
        true
      ),
      jsonLd: graph(
        locale,
        'search',
        t(locale, 'البحث'),
        t(locale, 'ابحثوا في الوجهات والفنادق والمعالم.'),
        [
          { name: t(locale, 'الرئيسية'), path: '' },
          { name: t(locale, 'البحث'), path: 'search' }
        ],
        []
      )
    };
  }

  return null;
}

/**
 * Used by the EN/MS catch-all locale route: resolves a content path from the
 * catch-all `[...page]` array (e.g. ['destinations', 'malaysia']).
 */
export function resolveLocaleContentPath(
  segments: string[],
  locale: Locale
): TravelContentRoute | null {
  return resolveTravelContent(segments.join('/'), locale);
}
