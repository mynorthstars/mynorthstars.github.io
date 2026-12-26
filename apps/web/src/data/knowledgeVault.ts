// Website knowledge vault for «خادم زربيان».
//
// One source of truth: every section is built from the same data the website
// renders (packages, store products, navigation, company facts, emails). When a
// product or page changes, the vault changes with it – there is no second list
// to maintain. `vaultMarkdown()` exports the human-readable snapshot in
// docs/knowledge/website.md, and the test suite fails if that snapshot is stale
// or if any catalogue item is missing from the vault.
import { EMAILS } from '@northstars/branding';
import { translate } from '@northstars/i18n';

import { CHAT_FAQ } from './chatFaq';
import { COMPANY } from './company';
import { HERITAGE_PRODUCTS } from './heritageCatalogue';
import { MEDICAL_HOSPITALS, MEDICAL_PACKAGES } from './medicalCatalogue';
import { NAVIGATION_TARGETS } from './navigationTargets';
import { PACKAGES } from './packages';
import { STORE_PRODUCTS } from './storeProducts';

export interface KnowledgeSection {
  id: string;
  title: string;
  tags: string[];
  /** Arabic content. */
  ar: string;
  /** English content. */
  en: string;
}

const COUNTRY_EN: Record<string, string> = {
  ماليزيا: 'Malaysia',
  تايلاند: 'Thailand',
  إندونيسيا: 'Indonesia',
  سنغافورة: 'Singapore',
  تركيا: 'Turkey',
  المالديف: 'Maldives',
  سريلانكا: 'Sri Lanka',
  فيتنام: 'Vietnam',
  مصر: 'Egypt',
  الصين: 'China',
  بريطانيا: 'United Kingdom',
  روسيا: 'Russia'
};

function businessEmails(key: keyof typeof EMAILS): string {
  const m = EMAILS[key];
  return `${m.info} · ${m.sales} · ${m.contact}`;
}

export function buildKnowledgeVault(): KnowledgeSection[] {
  const sections: KnowledgeSection[] = [
    {
      id: 'company',
      title: 'Alyafie Group',
      tags: [
        'company',
        'about',
        'yusof',
        'yusuf',
        'maryam',
        'ceo',
        'leader',
        'شركة',
        'مجموعة',
        'يوسف',
        'مريم',
        'الرئيس التنفيذي',
        'المدير'
      ],
      ar: [
        `${COMPANY.nameAr} هي الشركة الأم لأربع شركات: NorthStar Travel، Al-Gharamah Medical Tourism، Alyafie eCommerce، Yusof Ventures. المقر: كوالالمبور، ماليزيا.`,
        `المؤسس والرئيس التنفيذي (CEO): ${COMPANY.ceo.name} – البريد: ${COMPANY.ceo.email}.`,
        `القادة الأعلى (Super Admins): ${COMPANY.supremeLeaders.join(' و ')}.`,
        `الموقع الرسمي: ${COMPANY.website}`
      ].join('\n'),
      en: [
        `${COMPANY.name} is the parent company of NorthStar Travel, Al-Gharamah Medical Tourism, Alyafie eCommerce and Yusof Ventures, headquartered in Kuala Lumpur, Malaysia.`,
        `Founder & CEO: ${COMPANY.ceo.name} – ${COMPANY.ceo.email}.`,
        `Supreme Leaders (super admins): ${COMPANY.supremeLeaders.join(' and ')}.`,
        `Official website: ${COMPANY.website}`
      ].join('\n')
    },
    {
      id: 'contact',
      title: 'Contact',
      tags: [
        'contact',
        'email',
        'mail',
        'phone',
        'whatsapp',
        'support',
        'تواصل',
        'بريد',
        'ايميل',
        'إيميل',
        'هاتف',
        'واتساب',
        'دعم'
      ],
      ar: [
        `البريد العام للمجموعة: group@northstars.my`,
        `بريد التواصل: contact@northstars.my`,
        `بريد الرئيس التنفيذي: ${COMPANY.ceo.email}`,
        `واتساب: ${COMPANY.whatsapp}`,
        `العنوان: ${COMPANY.addressAr}`,
        `Travel: ${businessEmails('travel')}`,
        `Medical Tourism: ${businessEmails('medical')}`,
        `eCommerce: ${businessEmails('ecommerce')}`,
        `Ventures: ${businessEmails('ventures')}`
      ].join('\n'),
      en: [
        'General group inbox: group@northstars.my',
        'Contact address: contact@northstars.my',
        `CEO email: ${COMPANY.ceo.email}`,
        `WhatsApp: ${COMPANY.whatsapp}`,
        `Address: ${COMPANY.address}`,
        `Travel: ${businessEmails('travel')}`,
        `Medical Tourism: ${businessEmails('medical')}`,
        `eCommerce: ${businessEmails('ecommerce')}`,
        `Ventures: ${businessEmails('ventures')}`
      ].join('\n')
    },
    {
      id: 'business-travel',
      title: 'NorthStar Travel',
      tags: ['travel', 'tourism', 'booking', 'سفر', 'سياحة', 'حجز', 'باقات'],
      ar: `NorthStar Travel (${COMPANY.businesses.travel.nameAr}) – وكالة سفر في كوالالمبور: باقات سياحية، جولات، حجوزات، استقبال مطار. البريد: ${businessEmails('travel')}. الصفحة: /`,
      en:
        'NorthStar Travel – travel agency in Kuala Lumpur: tour packages, tours, bookings, airport transfer. Email: ' +
        businessEmails('travel') +
        '. Page: /'
    },
    {
      id: 'business-medical',
      title: 'Al-Gharamah Medical Tourism',
      tags: [
        'medical',
        'health',
        'hospital',
        'treatment',
        'visa',
        'medical tourism',
        'sick',
        'ill',
        'illness',
        'unwell',
        'pain',
        'doctor',
        'surgery',
        'checkup',
        'check up',
        'screening',
        'سياحة علاجية',
        'علاج',
        'مستشفى',
        'فحص',
        'تأشيرة',
        'طبي',
        'مريض',
        'مرض',
        'تعبان',
        'وجع',
        'دكتور',
        'عملية',
        'جراحة'
      ],
      ar: `الغرامة للسياحة العلاجية (${COMPANY.businesses.medical.nameAr}) – تنسيق كامل للعلاج في ماليزيا: الفحوصات والباقات التخصصية، المستشفيات، التأشيرة، الاستقبال، الإقامة، المرافق الناطق بالعربية والمتابعة. المستشفيات: ${MEDICAL_HOSPITALS.map((h) => h.name).join('، ')}. الباقات: ${MEDICAL_PACKAGES.map((p) => `${p.title} (من ${p.priceFrom} RM)`).join('، ')}. البريد: ${businessEmails('medical')}. الصفحة: /medical/`,
      en:
        'Al-Gharamah Medical Tourism – full coordination of treatment in Malaysia: health screening and specialised packages, hospitals, visa, airport pickup, accommodation, an Arabic-speaking companion and follow-up. Hospitals: ' +
        MEDICAL_HOSPITALS.map((h) => h.name).join(', ') +
        '. Packages: ' +
        MEDICAL_PACKAGES.map((p) => `${translate(p.title, 'en')} (from ${p.priceFrom} RM)`).join(
          ', '
        ) +
        '. Email: ' +
        businessEmails('medical') +
        '. Page: /medical/'
    },
    {
      id: 'business-ecommerce',
      title: 'Alyafie eCommerce',
      tags: [
        'ecommerce',
        'store',
        'product',
        'shipping',
        'restaurant',
        'grocery',
        'supermarket',
        'storeroom',
        'متجر',
        'منتجات',
        'شراء',
        'توصيل',
        'اليافعي',
        'الغرامة',
        'مطعم',
        'بقالة'
      ],
      ar: `Alyafie eCommerce (Yusof Product) – ثلاثة أنشطة تحت مظلته: متجر اليافعي الإلكتروني (حليب الصويا والمنتجات الحلال مع التوصيل والدفع عبر Stripe)، مطعم الغرامة العربي (/restaurant/)، وبقالة الغرامة العربية (Al-Gharamah Arab Food & Grocery) بمخزن فعلي في كوالالمبور. كلها في الصفحة /ecommerce/. البريد: ${businessEmails('ecommerce')}.`,
      en:
        'Alyafie eCommerce (Yusof Product) – three businesses under one umbrella: Alyafie Online Store (halal products and soy milk, shipping across Malaysia, Stripe payments), Al-Gharamah Arab Restaurant (/restaurant/) and Al-Gharamah Arab Food & Grocery, a real storeroom in Kuala Lumpur. All on /ecommerce/. Email: ' +
        businessEmails('ecommerce') +
        '.'
    },
    {
      id: 'business-ventures',
      title: 'Yusof Ventures & Second Home',
      tags: [
        'ventures',
        'second home',
        'business',
        'partnership',
        'consulting',
        'company setup',
        'mm2h',
        'residency',
        'retirement',
        'استثمار',
        'سكن ثاني',
        'شراكات',
        'تأسيس شركة',
        'استشارات'
      ],
      ar: `Yusof Ventures & Second Home (Yusof Business Partnership) – شراكات أعمال، تأسيس شركات أجنبية في ماليزيا، ضمان محلي، استشارات وإدارة عمليات، وجولات استكشاف مخصصة للسكن الثاني قبل التعهد، مع "باقة استكشاف السكن الثاني" (3 باقات حصرية لمستكشفي السكن الثاني) في /ventures/#second-home-packages. البريد: ${businessEmails('ventures')}. الصفحة: /ventures/`,
      en:
        'Yusof Ventures & Second Home (Yusof Business Partnership) – business partnerships, foreign company setup in Malaysia, local guarantor, consulting and operations, plus tailored second-home scouting tours before you commit, with the "Get to Know Your Second Home First: Explorer Package" (3 exclusive second-home explorer packages) at /ventures/#second-home-packages. Email: ' +
        businessEmails('ventures') +
        '. Page: /ventures/'
    },
    {
      id: 'business-inquiries',
      title: 'Business deals and partnerships',
      tags: [
        'business',
        'deal',
        'partnership',
        'collaboration',
        'investor',
        'investment',
        'supplier',
        'wholesale',
        'b2b',
        'أعمال',
        'صفقة',
        'اتفاق',
        'تعاون',
        'شراكة',
        'استثمار',
        'مورد',
        'جملة'
      ],
      ar: 'للتعاون التجاري والشراكات والاستثمار والتوريد: Yusof Ventures – v.sales@northstars.my أو v.contact@northstars.my. يمكن أيضًا التواصل مع الرئيس التنفيذي: yusof@northstars.my أو group@northstars.my. الصفحة: /ventures/',
      en: 'For business deals, partnerships, investment or wholesale: Yusof Ventures – v.sales@northstars.my or v.contact@northstars.my. You can also reach the CEO: yusof@northstars.my or group@northstars.my. Page: /ventures/'
    },
    {
      id: 'conversation',
      title: 'Help and conversation',
      tags: [
        'talk',
        'chat',
        'conversation',
        'human',
        'help',
        'thanks',
        'support',
        'محادثة',
        'مساعدة',
        'إنسان',
        'موظف',
        'شكرا',
        'دعم'
      ],
      ar: [
        'أنا خادم زربيان، مساعدك المخصص. أساعدك في المنتجات والخدمات والباقات والسفر والحجوزات والمتجر، وأجيب عن أسئلة الشركة والفريق والتواصل.',
        'للتحدث مع إنسان: group@northstars.my أو واتساب +60 11-5782 9925.',
        'اللغات: العربية والإنجليزية. المقر: كوالالمبور، ماليزيا.'
      ].join('\n'),
      en: [
        'I am Khadem Zurbian, your dedicated assistant. I help with products, services, packages, travel, bookings and the store, and I answer questions about the company, team and contact.',
        'To talk to a human: group@northstars.my or WhatsApp +60 11-5782 9925.',
        'Languages: Arabic and English. Office: Kuala Lumpur, Malaysia.'
      ].join('\n')
    },
    {
      id: 'store',
      title: 'Online store',
      tags: [
        'store',
        'shop',
        'buy',
        'soy',
        'soya',
        'milk',
        'heritage',
        'abaya',
        'thobe',
        'oud',
        'gift',
        'متجر',
        'شراء',
        'صويا',
        'حليب',
        'تراث',
        'عباية',
        'عود',
        'هدية'
      ],
      ar: `المتجر الإلكتروني: /ecommerce/ (متجر اليافعي الإلكتروني) — نبيع حليب الصويا بثلاثة أحجام (${STORE_PRODUCTS.filter(
        (p) => p.category !== 'heritage'
      )
        .map((p) => `${p.name}: ${p.priceMyr} RM`)
        .join(
          '، '
        )}). وأيضًا متجر التراث والحياة العربية /ecommerce/heritage/: ${HERITAGE_PRODUCTS.length} قطعة في خمسة أقسام (أزياء نسائية محتشمة، أزياء رجالية تقليدية، مستلزمات الصلاة والقرآن، العطور والاعتناء بالذات، الأطفال وهدايا المناسبات) — تُجهَّز عند الطلب من موردينا في الدول العربية وتُشحن داخل ماليزيا. التوصيل عبر PosLaju وDHL وFedEx وUPS وEMS. الدفع عبر Stripe.`,
      en: `Online store: /ecommerce/ (Alyafie Online Store) — soy milk in three sizes (${STORE_PRODUCTS.filter(
        (p) => p.category !== 'heritage'
      )
        .map((p) => `${p.nameEn}: ${p.priceMyr} RM`)
        .join(
          ', '
        )}). Also the Arabian Heritage & Lifestyle Store /ecommerce/heritage/: ${HERITAGE_PRODUCTS.length} items in five departments (women's modest wear, men's traditional wear, prayer essentials, Arabian fragrances & personal care, kids & gifts) — made to order from our partners in Arab countries and shipped within Malaysia. Shipping with PosLaju, DHL, FedEx, UPS and EMS. Stripe payments.`
    },
    {
      id: 'payments',
      title: 'Payments',
      tags: [
        'payment',
        'pay',
        'stripe',
        'deposit',
        'card',
        'fpx',
        'دفع',
        'الدفع',
        'عربون',
        'بطاقة',
        'تقسيط'
      ],
      ar: 'الدفع الإلكتروني عبر Stripe (بطاقات، FPX، Apple Pay). للباقات: دفع كامل أو 20% دفعة حجز والباقي لاحقًا. يمكن أيضًا إتمام الحجز عبر واتساب. للاستفسار: group@northstars.my.',
      en: 'Online payment via Stripe (cards, FPX, Apple Pay). Packages can be paid in full or with a 20% deposit, the rest later. Booking via WhatsApp is also available. Inquiries: group@northstars.my.'
    },
    {
      id: 'legal',
      title: 'Privacy and terms',
      tags: ['privacy', 'terms', 'policy', 'gdpr', 'خصوصية', 'شروط', 'سياسة', 'بيانات'],
      ar: 'سياسة الخصوصية: /privacy/ · الشروط والأحكام: /terms/. الموقع لا يستخدم كوكيز خاصة به؛ يستعمل تحليلات مجهولة الهوية من الطرف الأول بعد موافقتكم فقط، ولا يحمّل أدوات إعلانية (GA4 / Meta Pixel) إلا بعد الموافقة. بيانات الاستفسارات تُحفظ في Cloudflare D1/KV ولا تُباع. بيانات البطاقة تُعالج عبر Stripe.',
      en: 'Privacy policy: /privacy/ · Terms: /terms/. The site sets no first-party cookies; it uses anonymous first-party analytics only after consent, and loads ad tags (GA4 / Meta Pixel) only after consent. Inquiry data is stored in Cloudflare D1/KV and never sold. Card data is handled by Stripe.'
    },
    {
      id: 'navigation',
      title: 'Website pages',
      tags: ['page', 'site', 'website', 'navigation', 'صفحة', 'موقع', 'صفحات'],
      ar: Object.entries(NAVIGATION_TARGETS)
        .map(([id, target]) => `- ${id}: ${target.label} (${target.href})`)
        .join('\n'),
      en: Object.entries(NAVIGATION_TARGETS)
        .map(([id, target]) => `- ${id}: ${target.labelEn || target.label} (${target.href})`)
        .join('\n')
    }
  ];

  for (const pkg of PACKAGES) {
    const countryEn = COUNTRY_EN[pkg.country] || 'Malaysia';
    const countryKey = pkg.id.split('-')[0];
    const isService = countryKey === 'services';
    const anchor = (isService ? 'svc-' : 'pkg-') + pkg.id;
    const page = isService
      ? `/#${anchor}`
      : pkg.venture
        ? `/ventures/#${anchor}`
        : `/?tab=${countryKey}#${anchor}`;
    sections.push({
      id: 'package-' + pkg.id,
      title: pkg.nameEn || pkg.name,
      tags: [pkg.name, pkg.nameEn, pkg.country, countryEn, pkg.summary, ...pkg.tags],
      ar: `${pkg.name} (${pkg.nameEn}) | ${pkg.country} | ${pkg.priceMyr} RM ${pkg.unit} | ${pkg.summary}. الحجز والدفع: ${page} أو عبر واتساب ${COMPANY.whatsapp}.`,
      en: `${pkg.nameEn} | ${countryEn} | ${pkg.priceMyr} RM | Pay in full or 20% deposit. Book: ${page} or WhatsApp ${COMPANY.whatsapp}.`
    });
  }

  for (const product of STORE_PRODUCTS) {
    sections.push({
      id: 'store-' + product.id,
      title: product.nameEn,
      tags: [product.name, product.nameEn, 'soy', 'soya', 'milk', 'buy', 'صويا', 'حليب', 'شراء'],
      ar: `${product.name} | ${product.priceMyr} RM | ${product.summary} | متاح في المتجر الإلكتروني /ecommerce/ مع الدفع عبر Stripe.`,
      en: `${product.nameEn} | ${product.priceMyr} RM | ${product.summaryEn} | Available in the online store /ecommerce/ with Stripe payment.`
    });
  }

  // Common visitor questions and intents (also answered instantly client-side).
  for (const faq of CHAT_FAQ) {
    sections.push({
      id: 'faq-' + faq.id,
      title: 'FAQ · ' + faq.title,
      tags: faq.keywords,
      ar: faq.answer.ar,
      en: faq.answer.en
    });
  }

  return sections;
}

// ---------- Retrieval (RAG-lite) ----------

const STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'is',
  'are',
  'of',
  'to',
  'for',
  'and',
  'or',
  'i',
  'you',
  'we',
  'my',
  'me',
  'do',
  'does',
  'what',
  'who',
  'where',
  'how',
  'can',
  'please',
  'want',
  'need',
  'في',
  'من',
  'على',
  'إلى',
  'الى',
  'عن',
  'هل',
  'ما',
  'ماذا',
  'من',
  'هو',
  'هي',
  'أريد',
  'اريد',
  'عندكم',
  'عندي',
  'لو',
  'سمحت'
]);

/** Lowercase, strip Arabic diacritics and unify alef/ya/ta-marbuta. */
export function normalizeKnowledgeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ');
}

function tokens(text: string): string[] {
  return normalizeKnowledgeText(text)
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

/** Classic edit distance, used only for short tag/title words. */
function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  let previous = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const current = [i];
    for (let j = 1; j <= n; j++) {
      current[j] = Math.min(
        previous[j]! + 1,
        current[j - 1]! + 1,
        previous[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    previous = current;
  }
  return previous[n]!;
}

/** Exact or one-typo match against a small word set (names like yusof/yusuf). */
function fuzzyHas(words: Set<string>, token: string): boolean {
  if (words.has(token)) return true;
  if (token.length < 4) return false;
  for (const word of words) {
    if (Math.abs(word.length - token.length) > 1) continue;
    if (editDistance(word, token) <= 1) return true;
  }
  return false;
}

/**
 * Lexical retrieval over the vault: tag hits weigh most, then title, then
 * content. Returns the best sections (or none when nothing matches).
 */
export function retrieveKnowledge(
  query: string,
  limit = 6,
  sections: KnowledgeSection[] = buildKnowledgeVault()
): KnowledgeSection[] {
  const words = tokens(query);
  if (!words.length) return [];
  // Company and contact are small and always useful – include them even when
  // the query has a typo or no matching keyword.
  const always = sections.filter((section) => section.id === 'company' || section.id === 'contact');
  const scored = sections.map((section) => {
    const tags = normalizeKnowledgeText(section.tags.join(' '));
    const tagWords = new Set(tags.split(/\s+/));
    const title = normalizeKnowledgeText(section.title);
    const titleWords = new Set(title.split(/\s+/));
    const content = normalizeKnowledgeText(section.ar + ' ' + section.en);
    let score = 0;
    for (const word of words) {
      if (tags.includes(word)) score += 4;
      else if (fuzzyHas(tagWords, word)) score += 3;
      if (title.includes(word)) score += 3;
      else if (fuzzyHas(titleWords, word)) score += 2;
      if (content.includes(word)) score += 1;
    }
    return { section, score };
  });
  const ranked = scored
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.section)
    .filter((section) => !always.includes(section));
  return [...always, ...ranked].slice(0, limit);
}

// ---------- Markdown snapshot ----------

export function vaultMarkdown(): string {
  const sections = buildKnowledgeVault();
  return [
    '# Alyafie Group website knowledge vault',
    '',
    '> Generated from the website data by `vaultMarkdown()`. Do not edit by hand –',
    '> run `UPDATE_KNOWLEDGE=1 vitest run knowledgeVault` to refresh.',
    '',
    ...sections.map((section) =>
      [
        `## ${section.title}`,
        '',
        `- id: \`${section.id}\``,
        `- tags: ${section.tags.join(', ')}`,
        '',
        `**AR**`,
        '',
        section.ar,
        '',
        `**EN**`,
        '',
        section.en,
        ''
      ].join('\n')
    )
  ].join('\n');
}
