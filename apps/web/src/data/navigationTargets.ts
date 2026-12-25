// =========================================================
// «خادم زربيان» (Khadem Zurbian) navigation whitelist
// =========================================================
// The model is never trusted with raw CSS selectors or URLs.
// It may only emit `[GO:<id>]` tags with ids from this map, which the UI
// validates before scrolling/routing. Add new targets here when you add
// sections, tabs or packages to the site.
import { PACKAGES } from './packages';

export interface NavigationTarget {
  /** Human label shown in the chat (Arabic source). */
  label: string;
  /** English label for EN/MS pages. */
  labelEn?: string;
  /** Destination route (may include ?tab= and #hash). */
  href: string;
  /** Tab key to activate on the destination page, if any. */
  tabId?: string;
  /** Element id to scroll to. */
  sectionId: string;
}

const COUNTRY_LABELS: Record<string, { ar: string; en: string }> = {
  malaysia: { ar: 'ماليزيا', en: 'Malaysia' },
  thailand: { ar: 'تايلاند', en: 'Thailand' },
  indonesia: { ar: 'إندونيسيا', en: 'Indonesia' },
  singapore: { ar: 'سنغافورة', en: 'Singapore' },
  turkey: { ar: 'تركيا', en: 'Turkey' }
};

const targets: Record<string, NavigationTarget> = {
  home: { label: 'الرئيسية', labelEn: 'Home', href: '/', sectionId: 'top' },
  destinations: {
    label: 'الوجهات',
    labelEn: 'Destinations',
    href: '/#destinations',
    sectionId: 'destinations'
  },
  packages: {
    label: 'الباقات الشاملة',
    labelEn: 'Travel packages',
    href: '/#packages',
    sectionId: 'packages'
  },
  services: {
    label: 'الخدمات',
    labelEn: 'Services',
    href: '/#services',
    sectionId: 'services'
  },
  'extra-services': {
    label: 'خدمات إضافية',
    labelEn: 'Extra services',
    href: '/#extra-services',
    sectionId: 'extra-services'
  },
  'why-us': {
    label: 'لماذا نورث ستار',
    labelEn: 'Why Northstar',
    href: '/#why-us',
    sectionId: 'why-us'
  },
  booking: { label: 'احجز الآن', labelEn: 'Book now', href: '/#book', sectionId: 'book' },
  medical: {
    label: 'السياحة العلاجية',
    labelEn: 'Medical tourism',
    href: '/medical/',
    sectionId: 'top'
  },
  'medical-packages': {
    label: 'باقات العلاج',
    labelEn: 'Treatment packages',
    href: '/medical/#packages',
    sectionId: 'packages'
  },
  'medical-hospitals': {
    label: 'المستشفيات',
    labelEn: 'Hospitals',
    href: '/medical/#hospitals',
    sectionId: 'hospitals'
  },
  ecommerce: {
    label: 'المتجر الإلكتروني',
    labelEn: 'Online store',
    href: '/ecommerce/',
    sectionId: 'top'
  },
  ventures: {
    label: 'الاستثمار والأعمال والسكن الثاني',
    labelEn: 'Investment, business and second home',
    href: '/ventures/',
    sectionId: 'top'
  },
  'ventures-packages': {
    label: 'باقة استكشاف السكن الثاني',
    labelEn: 'Get to Know Your Second Home First: Second Home Explore Package',
    href: '/ventures/#second-home-packages',
    sectionId: 'second-home-packages'
  },
  group: {
    label: 'نورث ستارز من مجموعة اليافعي',
    labelEn: 'NorthStars by Alyafie Group',
    href: '/group/',
    sectionId: 'top'
  },
  'travel-guide': {
    label: 'دليل السفر',
    labelEn: 'Travel guide',
    href: '/travel-guide/',
    sectionId: 'top'
  }
};

// One target per country tab in the packages section.
for (const [key, labels] of Object.entries(COUNTRY_LABELS)) {
  targets['tab-' + key] = {
    label: 'تبويب ' + labels.ar,
    labelEn: labels.en + ' tab',
    href: '/?tab=' + key + '#packages',
    tabId: key,
    sectionId: 'packages'
  };
}

// One target per package/service in the «خادم زربيان» catalogue.
for (const pkg of PACKAGES) {
  const countryKey = pkg.id.split('-')[0];
  const isService = countryKey === 'services';
  targets['pkg-' + pkg.id] = {
    label: pkg.name,
    labelEn: pkg.nameEn,
    href: isService
      ? '/#svc-' + pkg.id
      : pkg.venture
        ? '/ventures/#pkg-' + pkg.id
        : '/?tab=' + countryKey + '#pkg-' + pkg.id,
    tabId: isService || pkg.venture ? undefined : countryKey,
    sectionId: isService ? 'svc-' + pkg.id : 'pkg-' + pkg.id
  };
}

export const NAVIGATION_TARGETS: Record<string, NavigationTarget> = targets;

export function targetById(id: string): NavigationTarget | undefined {
  // Own-property check – ids like 'toString' must not resolve prototype members.
  return Object.hasOwn(NAVIGATION_TARGETS, id) ? NAVIGATION_TARGETS[id] : undefined;
}

/** Localized link label for a target. */
export function targetLabel(target: NavigationTarget, locale: string): string {
  return locale === 'ar' ? target.label : target.labelEn || target.label;
}

/**
 * Split a model reply into clean text + a validated target. Every [GO:] tag is
 * removed from the text (a small model may emit more than one) and the first
 * valid id wins; unknown ids are dropped.
 */
export function splitGoTag(text: string): { text: string; target?: NavigationTarget } {
  const tags = [...text.matchAll(/\[GO:([A-Za-z0-9_-]+)\]/g)];
  if (!tags.length) return { text };
  let target: NavigationTarget | undefined;
  for (const tag of tags) {
    if (!target && tag[1]) target = targetById(tag[1]);
  }
  return { text: text.replace(/\[GO:[A-Za-z0-9_-]+\]/g, '').trim(), target };
}

/** Hide complete and partially streamed tags from the live token stream. */
export function stripGoTags(text: string): string {
  return text.replace(/\[GO:[^\]]*\]?/g, '').trimEnd();
}

/**
 * Auto-jumping the screen is only polite when the user explicitly asked to
 * go/open/show something – otherwise the UI just offers a link.
 */
export function isExplicitNavigationRequest(text: string): boolean {
  return /(خذني|اذهب|اذهبي|افتح|أرني|ارني|اعرض|انتقل|ودني|وصلني|go to|take me|open|show me|navigate|jump to)/i.test(
    text
  );
}

/** Compact list of allowed ids for «خادم زربيان»'s system prompt. */
export function navigationPrompt(locale: 'ar' | 'en' = 'ar'): string {
  return Object.entries(NAVIGATION_TARGETS)
    .map(([id, target]) =>
      locale === 'ar' ? `- ${id}: ${target.label}` : `- ${id}: ${target.labelEn || target.label}`
    )
    .join('\n');
}
