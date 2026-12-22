// =========================================================
// «خادم زربيان» (Khadem Zurbian) navigation whitelist
// =========================================================
// The model is never trusted with raw CSS selectors or URLs.
// It may only emit `[GO:<id>]` tags with ids from this map, which the UI
// validates before scrolling/routing. Add new targets here when you add
// sections, tabs or packages to the site.
import { PACKAGES } from './packages';

export interface NavigationTarget {
  /** Human label shown in the chat link. */
  label: string;
  /** Destination route (may include ?tab= and #hash). */
  href: string;
  /** Tab key to activate on the destination page, if any. */
  tabId?: string;
  /** Element id to scroll to. */
  sectionId: string;
}

const COUNTRY_LABELS: Record<string, string> = {
  malaysia: 'ماليزيا',
  thailand: 'تايلاند',
  indonesia: 'إندونيسيا',
  singapore: 'سنغافورة',
  turkey: 'تركيا'
};

const targets: Record<string, NavigationTarget> = {
  home: { label: 'الرئيسية', href: '/', sectionId: 'top' },
  destinations: { label: 'الوجهات', href: '/#destinations', sectionId: 'destinations' },
  packages: { label: 'الباقات الشاملة', href: '/#packages', sectionId: 'packages' },
  services: { label: 'الخدمات', href: '/#services', sectionId: 'services' },
  'extra-services': {
    label: 'خدمات إضافية',
    href: '/#extra-services',
    sectionId: 'extra-services'
  },
  'why-us': { label: 'لماذا نورث ستار', href: '/#why-us', sectionId: 'why-us' },
  booking: { label: 'احجز الآن', href: '/#book', sectionId: 'book' },
  ecommerce: { label: 'المتجر الإلكتروني', href: '/ecommerce/', sectionId: 'top' },
  ventures: { label: 'شراكات الأعمال', href: '/ventures/', sectionId: 'top' },
  group: { label: 'مجموعة نورث ستار', href: '/group/', sectionId: 'top' },
  'travel-guide': { label: 'دليل السفر', href: '/travel-guide/', sectionId: 'top' }
};

// One target per country tab in the packages section.
for (const [key, label] of Object.entries(COUNTRY_LABELS)) {
  targets['tab-' + key] = {
    label: 'تبويب ' + label,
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
    href: isService ? '/#svc-' + pkg.id : '/?tab=' + countryKey + '#pkg-' + pkg.id,
    tabId: isService ? undefined : countryKey,
    sectionId: isService ? 'svc-' + pkg.id : 'pkg-' + pkg.id
  };
}

export const NAVIGATION_TARGETS: Record<string, NavigationTarget> = targets;

export function targetById(id: string): NavigationTarget | undefined {
  return NAVIGATION_TARGETS[id];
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
export function navigationPrompt(): string {
  return Object.entries(NAVIGATION_TARGETS)
    .map(([id, target]) => `- ${id}: ${target.label}`)
    .join('\n');
}
