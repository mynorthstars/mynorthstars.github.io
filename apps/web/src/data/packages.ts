// =========================================================
// Chin-Chao package catalogue – the ONLY source of truth the
// assistant is allowed to recommend from.
// =========================================================
// Edit this file to add/remove packages, change prices or
// descriptions. It mirrors apps/web/src/catalogue/index.ts
// (the booking catalogue) but stays standalone so the model
// prompt is easy to read and update.
//
// Prices are MYR. A 20% deposit (rounded to the nearest RM 10)
// can be paid to reserve a package.

export interface PackageInfo {
  /** Booking catalogue id (e.g. "malaysia-0"). */
  id: string;
  /** Arabic display name – what the assistant should say. */
  name: string;
  /** English display name (used for matching + UI). */
  nameEn: string;
  /** Destination country, Arabic. */
  country: string;
  /** Price in MYR. */
  priceMyr: number;
  /** What the price covers, Arabic. */
  unit: string;
  /** Short Arabic summary used in the prompt and UI. */
  summary: string;
  /** Free-form tags to help the assistant match requests. */
  tags: string[];
}

/** WhatsApp contact shown when nothing fits. */
export const WHATSAPP_NUMBER = '601157829925';

/** 20% deposit rounded to the nearest RM 10 (same rule as checkout). */
export function depositFor(priceMyr: number): number {
  return Math.round((priceMyr * 0.2) / 10) * 10;
}

const TWO = 'للشخصين (طيران + فندق + سائق خاص + جولات + استقبال مطار + شريحة إنترنت)';

export const PACKAGES: readonly PackageInfo[] = [
  // ---- Malaysia ----
  {
    id: 'malaysia-0',
    name: 'ماليزيا · 7 أيام / 6 ليالٍ',
    nameEn: 'Malaysia 7 days / 6 nights',
    country: 'ماليزيا',
    priceMyr: 4900,
    unit: TWO,
    summary: 'سيلانجور · بينانج · كوالالمبور',
    tags: ['عائلة', 'أول زيارة', 'شهر عسل']
  },
  {
    id: 'malaysia-1',
    name: 'ماليزيا · 8 أيام / 7 ليالٍ',
    nameEn: 'Malaysia 8 days / 7 nights',
    country: 'ماليزيا',
    priceMyr: 5900,
    unit: TWO,
    summary: 'سيلانجور · لنكاوي · كوالالمبور',
    tags: ['شاطئ', 'عائلة', 'شهر عسل']
  },
  {
    id: 'malaysia-2',
    name: 'ماليزيا · 10 أيام / 9 ليالٍ',
    nameEn: 'Malaysia 10 days / 9 nights',
    country: 'ماليزيا',
    priceMyr: 7900,
    unit: TWO,
    summary: 'سيلانجور · لنكاوي · بينانج · كوالالمبور – الأكثر شمولًا',
    tags: ['شامل', 'عائلة', 'شهر عسل']
  },
  {
    id: 'malaysia-3',
    name: 'جولة كوالالمبور اليومية',
    nameEn: 'Kuala Lumpur day tour',
    country: 'ماليزيا',
    priceMyr: 180,
    unit: 'للفرد',
    summary: 'أبراج بتروناس · Batu Caves · ميدان مرديكا – 8 ساعات مع مرشد عربي',
    tags: ['يوم واحد', 'مرشد عربي', 'اقتصادي']
  },
  {
    id: 'malaysia-4',
    name: 'استقبال وتوديع من المطار',
    nameEn: 'Airport pickup & drop-off',
    country: 'ماليزيا',
    priceMyr: 150,
    unit: 'للسيارة',
    summary: 'KLIA / KLIA2 ⇄ الفندق في كوالالمبور – متوفر 24/7',
    tags: ['نقل', 'مطار', 'اقتصادي']
  },
  {
    id: 'malaysia-5',
    name: 'هروب إلى لنكاوي – 3 أيام / 2 ليلة',
    nameEn: 'Langkawi escape 3 days / 2 nights',
    country: 'ماليزيا',
    priceMyr: 1200,
    unit: 'للشخصين',
    summary: 'لنكاوي · شاطئ بينانغ · جسر السماء – فندق 3 نجوم',
    tags: ['شاطئ', 'قريب من كوالالمبور', 'اقتصادي']
  },
  {
    id: 'malaysia-6',
    name: 'باقة الاستكشاف',
    nameEn: 'Explorer package',
    country: 'ماليزيا',
    priceMyr: 10,
    unit: 'خطة رمزية لأول مشوار',
    summary: 'استشارة أولية عبر واتساب + تخطيط مبدئي + عرض مبدئي للفنادق',
    tags: ['بداية', 'تجربة', 'أرخص']
  },
  // ---- Thailand ----
  {
    id: 'thailand-0',
    name: 'تايلاند · 7 أيام / 6 ليالٍ',
    nameEn: 'Thailand 7 days / 6 nights',
    country: 'تايلاند',
    priceMyr: 5199,
    unit: TWO,
    summary: 'بانكوك · فوكت',
    tags: ['عائلة', 'شاطئ', 'شهر عسل']
  },
  {
    id: 'thailand-1',
    name: 'تايلاند · 8 أيام / 7 ليالٍ',
    nameEn: 'Thailand 8 days / 7 nights',
    country: 'تايلاند',
    priceMyr: 5999,
    unit: TWO,
    summary: 'بانكوك · فوكت · كرابي',
    tags: ['عائلة', 'شاطئ', 'شهر عسل']
  },
  {
    id: 'thailand-2',
    name: 'تايلاند · 10 أيام / 9 ليالٍ',
    nameEn: 'Thailand 10 days / 9 nights',
    country: 'تايلاند',
    priceMyr: 9599,
    unit: TWO,
    summary: 'بانكوك · فوكت · كرابي · شنغماي أو كوه ساموي – الأكثر شمولًا',
    tags: ['شامل', 'شهر عسل', 'عائلة']
  },
  {
    id: 'thailand-3',
    name: 'بانكوك السريعة – 4 أيام / 3 ليالٍ',
    nameEn: 'Bangkok express 4 days / 3 nights',
    country: 'تايلاند',
    priceMyr: 2200,
    unit: 'للشخصين',
    summary: 'بانكوك · الأسواق العائمة · المعابد – فندق 3 نجوم',
    tags: ['قصيرة', 'اقتصادي', 'عائلة']
  },
  // ---- Indonesia ----
  {
    id: 'indonesia-0',
    name: 'إندونيسيا · 7 أيام / 6 ليالٍ',
    nameEn: 'Indonesia 7 days / 6 nights',
    country: 'إندونيسيا',
    priceMyr: 5299,
    unit: TWO,
    summary: 'جاكرتا · بالي',
    tags: ['شاطئ', 'شهر عسل', 'عائلة']
  },
  {
    id: 'indonesia-1',
    name: 'إندونيسيا · 8 أيام / 7 ليالٍ',
    nameEn: 'Indonesia 8 days / 7 nights',
    country: 'إندونيسيا',
    priceMyr: 6199,
    unit: TWO,
    summary: 'جاكرتا · بالي · بونشاك',
    tags: ['شاطئ', 'طبيعة', 'عائلة']
  },
  {
    id: 'indonesia-2',
    name: 'إندونيسيا · 10 أيام / 9 ليالٍ',
    nameEn: 'Indonesia 10 days / 9 nights',
    country: 'إندونيسيا',
    priceMyr: 8599,
    unit: TWO,
    summary: 'جاكرتا · بالي · بونشاك · باندونج – الأكثر شمولًا',
    tags: ['شامل', 'شهر عسل', 'عائلة']
  },
  {
    id: 'indonesia-3',
    name: 'بالي السريعة – 4 أيام / 3 ليالٍ',
    nameEn: 'Bali express 4 days / 3 nights',
    country: 'إندونيسيا',
    priceMyr: 2400,
    unit: 'للشخصين',
    summary: 'بالي · أوبود · شاطئ كوتا · معبد أولواتو',
    tags: ['قصيرة', 'شاطئ', 'شهر عسل']
  },
  // ---- Singapore ----
  {
    id: 'singapore-0',
    name: 'سنغافورة · 5 أيام / 4 ليالٍ',
    nameEn: 'Singapore 5 days / 4 nights',
    country: 'سنغافورة',
    priceMyr: 5699,
    unit: 'للشخصين',
    summary: 'سنغافورة – فندق + سائق خاص + استقبال مطار',
    tags: ['مدينة', 'عائلة', 'قصيرة']
  },
  {
    id: 'singapore-1',
    name: 'سنغافورة السريعة – 3 أيام / ليلتان',
    nameEn: 'Singapore express 3 days / 2 nights',
    country: 'سنغافورة',
    priceMyr: 1800,
    unit: 'للشخصين',
    summary: 'مارينا باي · جزيرة سنتوسا – فندق 3 نجوم',
    tags: ['قصيرة', 'اقتصادي', 'مدينة']
  },
  // ---- Turkey ----
  {
    id: 'turkey-0',
    name: 'تركيا · اسطنبول – 7 أيام / 6 ليالٍ',
    nameEn: 'Turkey Istanbul 7 days / 6 nights',
    country: 'تركيا',
    priceMyr: 4799,
    unit: 'للشخصين',
    summary: 'اسطنبول – فندق + سائق خاص + استقبال مطار',
    tags: ['تاريخي', 'عائلة', 'شهر عسل']
  },
  {
    id: 'turkey-1',
    name: 'تركيا · طرابزون – 7 أيام / 6 ليالٍ',
    nameEn: 'Turkey Trabzon 7 days / 6 nights',
    country: 'تركيا',
    priceMyr: 4799,
    unit: 'للشخصين',
    summary: 'طرابزون – طبيعة وبحر',
    tags: ['طبيعة', 'عائلة', 'شهر عسل']
  },
  {
    id: 'turkey-2',
    name: 'تركيا · كابادوكيا – 4 أيام / 3 ليالٍ',
    nameEn: 'Turkey Cappadocia 4 days / 3 nights',
    country: 'تركيا',
    priceMyr: 3200,
    unit: 'للشخصين',
    summary: 'كابادوكيا · بالونات الهواء الساخن · وادي غوريم – فندق كهفي',
    tags: ['مغامرة', 'شهر عسل', 'قصيرة']
  },
  // ---- Standalone services ----
  {
    id: 'services-0',
    name: 'جولة الطعام الحلال',
    nameEn: 'Halal food tour',
    country: 'ماليزيا',
    priceMyr: 250,
    unit: 'للفرد',
    summary: 'كوالالمبور · مرشد عربي · تذوق أشهر المطاعم الحلال',
    tags: ['طعام', 'يوم واحد', 'مرشد عربي']
  },
  {
    id: 'services-1',
    name: 'سائق خاص ليوم كامل',
    nameEn: 'Private driver for a full day',
    country: 'ماليزيا',
    priceMyr: 300,
    unit: 'للسيارة',
    summary: 'كوالالمبور وما حولها · سيارة مكيفة وسائق مرن',
    tags: ['نقل', 'مرونة', 'يوم واحد']
  },
  {
    id: 'services-2',
    name: 'تخطيط رحلة مخصص',
    nameEn: 'Custom trip planning',
    country: 'ماليزيا',
    priceMyr: 199,
    unit: 'عبر واتساب',
    summary: 'خطة سفر مفصلة يومًا بيوم، تُخصم قيمتها عند الحجز الكامل',
    tags: ['تخطيط', 'مخصص', 'اقتصادي']
  },
  {
    id: 'services-3',
    name: 'شريحة إنترنت (eSIM)',
    nameEn: 'eSIM data',
    country: 'ماليزيا',
    priceMyr: 50,
    unit: 'للشخص',
    summary: 'تسليم رقمي فوري · إنترنت لجميع أفراد العائلة',
    tags: ['إنترنت', 'رقمي', 'اقتصادي']
  },
  {
    id: 'services-4',
    name: 'تأمين سفر – 30 يومًا',
    nameEn: 'Travel insurance 30 days',
    country: 'ماليزيا',
    priceMyr: 120,
    unit: 'لكل مسافر',
    summary: 'تغطية سفر مع شركة تأمين معتمدة',
    tags: ['تأمين', 'ضروري', 'اقتصادي']
  },
  {
    id: 'services-5',
    name: 'مرشدة سياحية للنساء فقط',
    nameEn: 'Female tour guide',
    country: 'ماليزيا',
    priceMyr: 450,
    unit: 'لليوم',
    summary: 'كوالالمبور وما حولها · مرشدة عربية للمجموعات النسائية والعائلية',
    tags: ['مرشد', 'نسائي', 'عائلي']
  }
];

/** Find a package by id. */
export function packageById(id: string): PackageInfo | undefined {
  return PACKAGES.find((p) => p.id === id);
}

/**
 * Package names mentioned in a text – used to render recommendation chips.
 * Matches the Arabic name, the English name, or a distinctive part of them.
 */
export function findPackagesInText(text: string): PackageInfo[] {
  if (!text) return [];
  const haystack = text.toLowerCase();
  const found: PackageInfo[] = [];
  for (const pkg of PACKAGES) {
    const shortAr = pkg.name.split('·').pop()?.trim() || pkg.name;
    // Country-less English name, e.g. "Cappadocia 4 days / 3 nights".
    const shortEn = pkg.nameEn.replace(/^(Malaysia|Thailand|Indonesia|Singapore|Turkey)\s*/i, '');
    const needles = [pkg.name, pkg.nameEn, shortAr, shortEn].map((n) => n.toLowerCase());
    if (needles.some((n) => n.length > 4 && haystack.includes(n))) found.push(pkg);
  }
  return found.slice(0, 4);
}

/** One-line price label used by the UI. */
export function priceLabel(pkg: PackageInfo): string {
  return `${pkg.priceMyr.toLocaleString()} RM · ${pkg.unit}`;
}

/**
 * The catalogue block injected into Chin-Chao's system prompt.
 * Keep the format one line per package so the model can copy names exactly.
 */
export function packagesPrompt(): string {
  // Compact one-liners: short unit label (no long parentheticals) keeps the
  // prompt small, which matters on browser GPUs.
  return PACKAGES.map(
    (p) =>
      `- ${p.name} | ${p.country} | ${p.priceMyr} RM ${p.unit.replace(/\s*\(.*\)/, '')} | ${p.summary}`
  ).join('\n');
}
