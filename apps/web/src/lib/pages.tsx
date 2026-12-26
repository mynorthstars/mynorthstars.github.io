import type { Metadata } from 'next';
import type { Locale } from '@northstars/i18n';

import { EMAILS, GROUP_EMAIL } from '@northstars/branding';
import { localizePath, translate } from '@northstars/i18n';

import { FAQS } from '@/components/travel/sections/faq-section';

export interface PageDefinition {
  /** Arabic source title (also the dictionary key). */
  title: string;
  /** Arabic source description (also the dictionary key). */
  description: string;
  /** Keep private/verification pages out of search engines. */
  noindex?: boolean;
}

/**
 * Every corporate page, once. The Arabic routes live at the site root,
 * English under /en/ and Malay under /ms/ – all rendering these experiences.
 */
export const PAGES = {
  '': {
    title: 'NorthStar Travel',
    description: 'السياحة والسفر: باقات، مرشدون ناطقون بالعربية، وحجز مباشر.'
  },
  medical: {
    title: 'Al-Gharamah Medical Tourism',
    description:
      'السياحة العلاجية في ماليزيا: تنسيق كامل من التأشيرة والاستقبال إلى المستشفى والإقامة والمتابعة مع مرافق ناطق بالعربية.'
  },
  ecommerce: {
    title: 'متجر اليافعي الإلكتروني',
    description:
      'متجر اليافعي الإلكتروني للمنتجات الحلال، مطعم الغرامة العربي، وبقالة الغرامة العربية — تحت مظلة Alyafie eCommerce في كوالالمبور.'
  },
  ventures: {
    title: 'Yusof Ventures',
    description: 'الاستثمار والأعمال: تأسيس الشركات والاستشارات والشراكات في ماليزيا.'
  },
  group: {
    title: 'مجموعة اليافعي',
    description:
      'Alyafie Group – الشركة الأم التي تضم NorthStar Travel و Al-Gharamah Medical Tourism و eCommerce و Ventures.'
  },
  'booking-confirmed': {
    title: 'تم الاستلام',
    description: 'التحقق من حالة الدفع للحجز عبر الخادم.',
    noindex: true
  },
  privacy: {
    title: 'سياسة الخصوصية',
    description: 'سياسة الخصوصية لموقع Northstar Travel: كيف نجمع بياناتكم ونستخدمها ونحميها.'
  },
  terms: {
    title: 'الشروط والأحكام',
    description: 'الشروط والأحكام لاستخدام موقع Northstar Travel وخدمات السفر عبر واتساب.'
  },
  'travel-guide': {
    title: 'دليل ماليزيا للمسافر العربي',
    description:
      'دليل السفر إلى ماليزيا للمسافر العربي: أفضل وقت للزيارة، أين تسكن في كوالالمبور، الأكل الحلال، التنقل، والجولات الموصى بها.'
  },
  'ecommerce/order': {
    title: 'متابعة الطلب',
    description: 'التحقق من حالة طلب المتجر والشحنة برقم الطلب أو جلسة الدفع.',
    noindex: true
  },
  'ecommerce/account': {
    title: 'طلباتي',
    description: 'عرض طلبات المتجر السابقة عبر رابط دخول يُرسل إلى بريدكم.',
    noindex: true
  },
  'ecommerce/heritage': {
    title: 'متجر التراث والحياة العربية',
    description:
      'أزياء محتشمة ورجالية، مستلزمات صلاة، عطور عربية وهدايا مناسبات — مستوردة من الدول العربية ومشحونة داخل ماليزيا.'
  },
  restaurant: {
    title: 'مطعم الغرامة العربي',
    description: 'مأكولات عربية طازجة في كوالالمبور مع توصيل لبعض المناطق وطلب عبر واتساب.'
  },
  'customer-profile': {
    title: 'ملف التعريف الشخصي',
    description: 'تعديل بيانات الملف الشخصي والصورة وتفضيلات السكن الثاني والاستثمار.',
    noindex: true
  }
} satisfies Record<string, PageDefinition>;

export type PageKey = keyof typeof PAGES;

export function isPageKey(key: string): key is PageKey {
  return Object.hasOwn(PAGES, key);
}

/** URL path of a page in the default (Arabic) locale. */
export function pagePath(key: string): string {
  return key ? '/' + key + '/' : '/';
}

/** Metadata with canonical + hreflang alternates for all three locales. */
export function pageMetadata(key: PageKey, locale: Locale): Metadata {
  const page: PageDefinition = PAGES[key];
  const path = pagePath(key);
  const title = translate(page.title, locale);
  const description = translate(page.description, locale);
  const url = `https://alyafie.my${localizePath(path, locale)}`;
  return {
    // Avoid "Alyafie Group · Alyafie Group" when the title is the site name.
    title: title.includes('Alyafie Group') ? { absolute: title } : title,
    description,
    ...(page.noindex ? { robots: { index: false, follow: false } } : {}),
    alternates: {
      canonical: localizePath(path, locale),
      languages: {
        ar: path,
        en: localizePath(path, 'en'),
        ms: localizePath(path, 'ms'),
        'x-default': path
      }
    },
    openGraph: {
      title,
      description,
      url,
      siteName: 'Alyafie Group',
      locale: locale === 'ar' ? 'ar' : locale === 'en' ? 'en' : 'ms',
      type: 'website',
      images: [
        {
          url: '/brand/alyafie-group-icon-1024.png',
          width: 1024,
          height: 1024,
          alt: 'Alyafie Group'
        }
      ]
    },
    twitter: {
      card: 'summary',
      title,
      description,
      images: ['/brand/alyafie-group-icon-1024.png']
    }
  };
}

/** JSON-LD structured data for a page, keyed by page + locale. */
export function pageJsonLd(key: PageKey, locale: Locale): Record<string, unknown> {
  const page: PageDefinition = PAGES[key];
  const path = pagePath(key);
  const url = `https://alyafie.my${localizePath(path, locale)}`;
  const name = translate(page.title, locale);
  const description = translate(page.description, locale);
  const inLanguage = locale === 'ar' ? 'ar' : locale === 'en' ? 'en' : 'ms';
  const orgId = 'https://alyafie.my/#organization';
  const siteId = 'https://alyafie.my/#website';

  const node: Record<string, unknown> = {
    '@type': 'WebPage',
    '@id': url + '#webpage',
    url,
    name,
    description,
    inLanguage,
    isPartOf: { '@id': siteId },
    about: { '@id': orgId }
  };

  if (key === '') {
    Object.assign(node, {
      '@type': ['WebPage', 'TravelAgency'],
      legalName: 'Northstar Travel',
      name: 'NorthStar Travel',
      email: EMAILS.travel.contact,
      telephone: '+60182518164',
      priceRange: 'RM 10 - RM 9,599',
      address: {
        '@type': 'PostalAddress',
        streetAddress: '12th Floor, KLCC Tower, Jalan Ampang',
        addressLocality: 'Kuala Lumpur',
        addressRegion: 'Kuala Lumpur',
        postalCode: '50450',
        addressCountry: 'MY'
      },
      areaServed: ['MY', 'TH', 'ID', 'SG', 'TR']
    });
  } else if (key === 'medical') {
    Object.assign(node, {
      '@type': ['WebPage', 'MedicalBusiness'],
      name: 'Al-Gharamah Medical Tourism',
      alternateName: 'الغرامة للسياحة العلاجية',
      serviceType: 'Medical tourism coordination',
      email: EMAILS.medical.contact,
      telephone: '+60182518164',
      priceRange: 'RM 600 - RM 55,000',
      areaServed: ['MY'],
      address: {
        '@type': 'PostalAddress',
        streetAddress: '12th Floor, KLCC Tower, Jalan Ampang',
        addressLocality: 'Kuala Lumpur',
        addressRegion: 'Kuala Lumpur',
        postalCode: '50450',
        addressCountry: 'MY'
      }
    });
  } else if (key === 'ecommerce') {
    Object.assign(node, {
      '@type': ['WebPage', 'Store'],
      // The storefront brand is Alyafie; Alyafie eCommerce is the umbrella.
      name: 'Alyafie Online Store',
      alternateName: 'متجر اليافعي الإلكتروني',
      email: EMAILS.ecommerce.contact,
      telephone: '+60182518164'
    });
  } else if (key === 'ventures') {
    Object.assign(node, {
      '@type': ['WebPage', 'Organization'],
      name: 'Yusof Ventures',
      email: EMAILS.ventures.contact
    });
  } else if (key === 'group') {
    Object.assign(node, {
      '@type': ['WebPage', 'Organization'],
      name: 'Alyafie Group',
      email: EMAILS.group.info
    });
  }

  // Every referenced @id is defined in the same graph.
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      '@id': orgId,
      name: 'Alyafie Group',
      email: GROUP_EMAIL,
      url: 'https://alyafie.my',
      logo: 'https://alyafie.my/brand/alyafie-group-mark.png',
      address: {
        '@type': 'PostalAddress',
        streetAddress: '12th Floor, KLCC Tower, Jalan Ampang',
        addressLocality: 'Kuala Lumpur',
        postalCode: '50450',
        addressCountry: 'MY'
      }
    },
    {
      '@type': 'WebSite',
      '@id': siteId,
      url: 'https://alyafie.my',
      name: 'Alyafie Group',
      publisher: { '@id': orgId },
      inLanguage
    },
    node
  ];

  // FAQ rich results for the Travel homepage FAQ section.
  if (key === '' && FAQS.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: FAQS.map((faq) => ({
        '@type': 'Question',
        name: translate(faq.question, locale),
        acceptedAnswer: { '@type': 'Answer', text: translate(faq.answer, locale) }
      }))
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}
