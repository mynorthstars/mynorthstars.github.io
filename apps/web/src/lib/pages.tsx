import type { Metadata } from 'next';
import type { ComponentType } from 'react';

import { localizePath, translate, type Locale } from '@northstars/i18n';

import { EcommerceExperience } from '@/experiences/ecommerce-experience';
import { BookingConfirmedExperience } from '@/experiences/booking-confirmed-experience';
import { GroupExperience } from '@/experiences/group-experience';
import { PrivacyExperience, TermsExperience } from '@/experiences/legal-experience';
import { TravelGuideExperience } from '@/experiences/travel-guide-experience';
import { TravelExperience } from '@/experiences/travel-experience';
import { VenturesExperience } from '@/experiences/ventures-experience';

export interface PageDefinition {
  /** Arabic source title (also the dictionary key). */
  title: string;
  /** Arabic source description (also the dictionary key). */
  description: string;
  /** Keep private/verification pages out of search engines. */
  noindex?: boolean;
  Component: ComponentType<{ locale: Locale }>;
}

/**
 * Every corporate page, once. The Arabic routes live at the site root,
 * English under /en/ and Malay under /ms/ – all rendering these experiences.
 */
export const PAGES = {
  '': {
    title: 'NorthStar Travel',
    description: 'السياحة والسفر: باقات، مرشدون ناطقون بالعربية، وحجز مباشر.',
    Component: TravelExperience
  },
  ecommerce: {
    title: 'NorthStar eCommerce',
    description: 'المتجر الإلكتروني: حليب الصويا والمنتجات الحلال مع التوصيل والدفع الآمن.',
    Component: EcommerceExperience
  },
  ventures: {
    title: 'NorthStar Ventures',
    description: 'الاستثمار والأعمال: تأسيس الشركات والاستشارات والشراكات في ماليزيا.',
    Component: VenturesExperience
  },
  group: {
    title: 'مجموعة نورث ستار',
    description: 'NorthStars Group – الشركة الأم التي تضم NorthStar Travel و eCommerce و Ventures.',
    Component: GroupExperience
  },
  'booking-confirmed': {
    title: 'تم الاستلام',
    description: 'التحقق من حالة الدفع للحجز عبر الخادم.',
    noindex: true,
    Component: BookingConfirmedExperience
  },
  privacy: {
    title: 'سياسة الخصوصية',
    description: 'سياسة الخصوصية لموقع Northstar Travel: كيف نجمع بياناتكم ونستخدمها ونحميها.',
    Component: PrivacyExperience
  },
  terms: {
    title: 'الشروط والأحكام',
    description: 'الشروط والأحكام لاستخدام موقع Northstar Travel وخدمات السفر عبر واتساب.',
    Component: TermsExperience
  },
  'travel-guide': {
    title: 'دليل ماليزيا للمسافر العربي',
    description:
      'دليل السفر إلى ماليزيا للمسافر العربي: أفضل وقت للزيارة، أين تسكن في كوالالمبور، الأكل الحلال، التنقل، والجولات الموصى بها.',
    Component: TravelGuideExperience
  }
} satisfies Record<string, PageDefinition>;

export type PageKey = keyof typeof PAGES;

export function isPageKey(key: string): key is PageKey {
  return key in PAGES;
}

/** URL path of a page in the default (Arabic) locale. */
export function pagePath(key: string): string {
  return key ? '/' + key + '/' : '/';
}

/** Metadata with canonical + hreflang alternates for all three locales. */
export function pageMetadata(key: PageKey, locale: Locale): Metadata {
  const page: PageDefinition = PAGES[key];
  const path = pagePath(key);
  return {
    title: translate(page.title, locale),
    description: translate(page.description, locale),
    ...(page.noindex ? { robots: { index: false, follow: false } } : {}),
    alternates: {
      canonical: localizePath(path, locale),
      languages: {
        ar: path,
        en: localizePath(path, 'en'),
        ms: localizePath(path, 'ms'),
        'x-default': path
      }
    }
  };
}

/** JSON-LD structured data for a page, keyed by page + locale. */
export function pageJsonLd(key: PageKey, locale: Locale): Record<string, unknown> {
  const page: PageDefinition = PAGES[key];
  const path = pagePath(key);
  const url = `https://northstars.my${localizePath(path, locale)}`;
  const name = translate(page.title, locale);
  const description = translate(page.description, locale);

  const base: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': url + '#webpage',
    url,
    name,
    description,
    inLanguage: locale === 'ar' ? 'ar' : locale === 'en' ? 'en' : 'ms',
    isPartOf: {
      '@id': 'https://northstars.my/#organization'
    }
  };

  if (key === '') {
    return {
      ...base,
      '@type': ['WebPage', 'TravelAgency'],
      '@id': url + '#travelagency',
      legalName: 'Northstar Travel',
      name: 'NorthStar Travel',
      description,
      url,
      telephone: '+601157829925',
      priceRange: 'RM 10 - RM 9,599',
      address: {
        '@type': 'PostalAddress',
        streetAddress: '12th Floor, KLCC Tower, Jalan Ampang',
        addressLocality: 'Kuala Lumpur',
        addressRegion: 'Kuala Lumpur',
        postalCode: '50450',
        addressCountry: 'MY'
      },
      areaServed: ['MY', 'TH', 'ID', 'SG', 'TR'],
      hasOfferCatalog: {
        '@id': url + '#offercatalog'
      }
    };
  }

  if (key === 'ecommerce') {
    return {
      ...base,
      '@type': ['WebPage', 'Store'],
      name: 'NorthStar eCommerce',
      description: translate(
        'المتجر الإلكتروني: حليب الصويا والمنتجات الحلال مع التوصيل والدفع الآمن.',
        locale
      ),
      url,
      telephone: '+601157829925'
    };
  }

  if (key === 'ventures') {
    return {
      ...base,
      '@type': ['WebPage', 'Organization'],
      name: 'NorthStar Ventures',
      description: translate(
        'الاستثمار والأعمال: تأسيس الشركات والاستشارات والشراكات في ماليزيا.',
        locale
      ),
      url,
      telephone: '+601157829925'
    };
  }

  if (key === 'group') {
    return {
      ...base,
      '@type': ['WebPage', 'Organization'],
      name: 'NorthStars Group',
      description: translate(
        'NorthStars Group – الشركة الأم التي تضم NorthStar Travel و eCommerce و Ventures.',
        locale
      ),
      url
    };
  }

  return base;
}
