// =========================================================
// «خادم زربيان» (Khadem Zurbian) package catalogue – the ONLY source of truth the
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
  /** True for Yusof Ventures packages (Second Home Explore Package). */
  venture?: boolean;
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
    tags: ['بداية', 'تجربة', 'أرخص'],
    venture: true
  },
  {
    id: 'malaysia-7',
    name: 'جولة استكشاف السكن الثاني في ماليزيا',
    nameEn: 'Malaysia second-home scouting tour',
    country: 'ماليزيا',
    priceMyr: 2500,
    unit: 'للشخصين (طيران + فندق + سائق خاص + جولات استكشاف + استقبال مطار + شريحة إنترنت)',
    summary:
      'كوالالمبور · سيلانجور · بينانج · لنكاوي – جولات استطلاع لمناطق السكن الثاني قبل التعهد',
    tags: ['سكن ثاني', 'استكشاف', 'استثمار', 'عقارات'],
    venture: true
  },
  {
    id: 'malaysia-8',
    name: 'باقة الجولة الإسلامية – 7 أيام / 6 ليالٍ',
    nameEn: 'Malaysia Masjid & Islamic Life Experience – 7 Days / 6 Nights',
    country: 'ماليزيا',
    priceMyr: 2200,
    unit: 'للشخص (الحد الأدنى 4 أفراد) (طيران + فندق قريب من المساجد + سائق خاص + جولات يومية + صلاة في مسجد مختلف كل يوم + مأكولات شوارع حلال + استقبال مطار + شريحة إنترنت)',
    summary: 'كوالالمبور · مساجد مختارة · مأكولات الشوارع – الحد الأدنى 4 أفراد',
    tags: ['عائلة', 'مجموعة', 'مساجد', 'إسلامية', 'مأكولات شعبية'],
    venture: true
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
  // ---- Maldives / Sri Lanka / Vietnam / Egypt / China / UK / Russia ----
  {
    id: 'maldives-0',
    name: 'المالديف · 5 أيام / 4 ليالٍ',
    nameEn: 'Maldives 5 days / 4 nights',
    country: 'المالديف',
    priceMyr: 6900,
    unit: TWO,
    summary: 'ماليه · فيَلّات مائية · شعاب مرجانية – إفطار وعشاء',
    tags: ['شهر عسل', 'بحر', 'فخم']
  },
  {
    id: 'srilanka-0',
    name: 'سريلانكا · 7 أيام / 6 ليالٍ',
    nameEn: 'Sri Lanka 7 days / 6 nights',
    country: 'سريلانكا',
    priceMyr: 5200,
    unit: TWO,
    summary: 'كولومبو · كاندي · نوراليا – مزارع شاي ومعابد',
    tags: ['طبيعة', 'عائلة', 'اقتصادي']
  },
  {
    id: 'vietnam-0',
    name: 'فيتنام · 7 أيام / 6 ليالٍ',
    nameEn: 'Vietnam 7 days / 6 nights',
    country: 'فيتنام',
    priceMyr: 5100,
    unit: TWO,
    summary: 'هانوي · خليج هالونغ · هوي أن',
    tags: ['طبيعة', 'ثقافة', 'اقتصادي']
  },
  {
    id: 'egypt-0',
    name: 'مصر · 7 أيام / 6 ليالٍ',
    nameEn: 'Egypt 7 days / 6 nights',
    country: 'مصر',
    priceMyr: 4800,
    unit: TWO,
    summary: 'القاهرة · شرم الشيخ – أهرامات وبحر',
    tags: ['تاريخي', 'بحر', 'عائلة']
  },
  {
    id: 'china-0',
    name: 'الصين · 7 أيام / 6 ليالٍ',
    nameEn: 'China 7 days / 6 nights',
    country: 'الصين',
    priceMyr: 6200,
    unit: TWO,
    summary: 'بكين · شنغهاي – سور الصين العظيم وأفق المدينة',
    tags: ['تاريخي', 'تسوق', 'عائلة']
  },
  {
    id: 'uk-0',
    name: 'بريطانيا · لندن – 6 أيام / 5 ليالٍ',
    nameEn: 'United Kingdom London 6 days / 5 nights',
    country: 'بريطانيا',
    priceMyr: 7400,
    unit: TWO,
    summary: 'لندن – فندق 4 نجوم + جولات المدينة',
    tags: ['عائلة', 'ثقافة', 'تسوق']
  },
  {
    id: 'russia-0',
    name: 'روسيا · موسكو وسانت بطرسبرغ – 7 أيام / 6 ليالٍ',
    nameEn: 'Russia Moscow and St Petersburg 7 days / 6 nights',
    country: 'روسيا',
    priceMyr: 6600,
    unit: TWO,
    summary: 'موسكو · سانت بطرسبرغ – الساحة الحمراء ومتحف الإرميتاج',
    tags: ['ثقافة', 'تاريخي', 'عائلة']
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

/** Stripe payment links (full price) keyed by package id, mirrored from the booking catalogue. */
const PAYMENT_LINKS_BY_PKG: Record<string, string> = {
  'malaysia-0': 'https://buy.stripe.com/00wdRb2UxfMpdgs0rScjS00',
  'malaysia-1': 'https://buy.stripe.com/4gM4gB2UxdEh3FS7UkcjS02',
  'malaysia-2': 'https://buy.stripe.com/dRm8wRfHj57Lcco0rScjS04',
  'malaysia-3': 'https://buy.stripe.com/14AbJ352F57Lekw3E4cjS0q',
  'malaysia-4': 'https://buy.stripe.com/dRm3cxeDf1Vz1xK8YocjS0r',
  'malaysia-5': 'https://buy.stripe.com/eVqfZj8eR0Rv6S46QgcjS0s',
  'malaysia-6': 'https://buy.stripe.com/cNicN7eDf43H5O0gqQcjS0p',
  'thailand-0': 'https://buy.stripe.com/4gM4gBamZ1Vz6S4a2scjS06',
  'thailand-1': 'https://buy.stripe.com/28E00l9iV57L90c6QgcjS08',
  'thailand-2': 'https://buy.stripe.com/cNi3cx66JdEh4JW8YocjS0a',
  'thailand-3': 'https://buy.stripe.com/eVq6oJ66J7fTdgsfmMcjS0u',
  'indonesia-2': 'https://buy.stripe.com/3cI14pfHjgQtdgs0rScjS0g',
  'indonesia-3': 'https://buy.stripe.com/4gM9AVgLn1Vz6S45MccjS0w',
  'singapore-0': 'https://buy.stripe.com/00weVfgLn1Vz7W82A0cjS0i',
  'singapore-1': 'https://buy.stripe.com/8x214p1QtgQtb8k7UkcjS0y',
  'turkey-0': 'https://buy.stripe.com/5kQ5kF0MpdEh6S42A0cjS0k',
  'turkey-1': 'https://buy.stripe.com/eVq5kF2Ux6bP6S4a2scjS0m',
  'turkey-2': 'https://buy.stripe.com/7sY6oJeDf1Vz7W87UkcjS0A',
  'services-0': 'https://buy.stripe.com/dRm3cx66JdEhb8kfmMcjS0C',
  'services-1': 'https://buy.stripe.com/5kQ6oJ52FeIl90c2A0cjS0D',
  'services-2': 'https://buy.stripe.com/7sYfZjfHjbw92BO3E4cjS0E',
  'services-3': 'https://buy.stripe.com/9B65kFdzb9o12BO3E4cjS0F',
  'services-4': 'https://buy.stripe.com/14AfZj1Qt2ZDccob6wcjS0G',
  'services-5': 'https://buy.stripe.com/fZu6oJamZdEhb8k3E4cjS0I'
};

/** 20% deposit Stripe links keyed by package id. */
const DEPOSIT_LINKS_BY_PKG: Record<string, string> = {
  'malaysia-0': 'https://buy.stripe.com/28E00l3YB1Vz7W8b6wcjS01',
  'malaysia-1': 'https://buy.stripe.com/4gM3cx3YB1Vz7W80rScjS03',
  'malaysia-2': 'https://buy.stripe.com/3cI5kF3YB57Lekw0rScjS05',
  'malaysia-5': 'https://buy.stripe.com/3cI9AV0Mp2ZD90c7UkcjS0t',
  'thailand-0': 'https://buy.stripe.com/14A6oJ66Jas53FS6QgcjS07',
  'thailand-1': 'https://buy.stripe.com/bJe6oJ9iVdEhfoA5MccjS09',
  'thailand-2': 'https://buy.stripe.com/eVqfZjbr3gQtgsE7UkcjS0b',
  'thailand-3': 'https://buy.stripe.com/6oUcN70MpeIla4g0rScjS0v',
  'indonesia-2': 'https://buy.stripe.com/eVq5kFcv7gQt4JWb6wcjS0h',
  'indonesia-3': 'https://buy.stripe.com/28EaEZ1Qt1Vzb8ka2scjS0x',
  'singapore-0': 'https://buy.stripe.com/7sY14pdzbdEh90c6QgcjS0j',
  'singapore-1': 'https://buy.stripe.com/28EbJ3amZ8jX6S41vWcjS0z',
  'turkey-0': 'https://buy.stripe.com/9B63cx2Ux7fT90cgqQcjS0l',
  'turkey-1': 'https://buy.stripe.com/cNi6oJ66J2ZDekweiIcjS0n',
  'turkey-2': 'https://buy.stripe.com/fZu9AV2Ux0Rv0tGgqQcjS0B'
};

/** Direct payment (checkout) URL for a package, or undefined if none exists. */
export function paymentUrlFor(pkgId: string): string | undefined {
  return PAYMENT_LINKS_BY_PKG[pkgId];
}

/** 20% deposit payment URL for a package, or undefined if none exists. */
export function depositUrlFor(pkgId: string): string | undefined {
  return DEPOSIT_LINKS_BY_PKG[pkgId];
}

/**
 * Replace Arabic package names with their English counterparts – used when the
 * assistant replies on a non-Arabic page so the text stays in one language.
 */
export function localizePackageNames(text: string, locale: string): string {
  if (!text || locale === 'ar') return text;
  const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let out = text;
  for (const pkg of PACKAGES) {
    if (!pkg.name || !pkg.nameEn) continue;
    // Collapse `"arabic name" (English name)` into the English name once.
    const paired = new RegExp(
      '"?\\s*' + escape(pkg.name) + '\\s*"?\\s*\\(\\s*' + escape(pkg.nameEn) + '\\s*\\)',
      'g'
    );
    out = out.replace(paired, pkg.nameEn);
    out = out.split(pkg.name).join(pkg.nameEn);
  }
  return out;
}

/**
 * Package names mentioned in a text – used to render recommendation chips.
 * Matches the Arabic name, the English name, or a distinctive part of them.
 */
export function findPackagesInText(text: string): PackageInfo[] {
  if (!text) return [];
  const haystack = text.toLowerCase();
  const candidates = PACKAGES.map((pkg) => {
    const shortAr = pkg.name.split('·').pop()?.trim() || pkg.name;
    // Country-less English name, e.g. "Cappadocia 4 days / 3 nights".
    const shortEn = pkg.nameEn.replace(/^(Malaysia|Thailand|Indonesia|Singapore|Turkey)\s*/i, '');
    const needles = [...new Set([pkg.name, pkg.nameEn, shortAr, shortEn])]
      .map((n) => n.toLowerCase())
      .filter((n) => n.length > 4);
    return { pkg, needles };
  });
  // A needle shared by several packages (e.g. "7 days / 6 nights") is not
  // distinctive – only unique needles may select a package.
  const counts = new Map<string, number>();
  for (const { needles } of candidates) {
    for (const needle of needles) counts.set(needle, (counts.get(needle) || 0) + 1);
  }
  const found: PackageInfo[] = [];
  for (const { pkg, needles } of candidates) {
    if (needles.some((needle) => counts.get(needle) === 1 && haystack.includes(needle))) {
      found.push(pkg);
    }
  }
  return found.slice(0, 4);
}

/** One-line price label used by the UI. */
export function priceLabel(pkg: PackageInfo): string {
  return `${pkg.priceMyr.toLocaleString()} RM · ${pkg.unit}`;
}

/**
 * The catalogue block injected into «خادم زربيان»'s system prompt.
 * Keep the format one line per package so the model can copy names exactly.
 * English mode only gets English names and the price – never Arabic text.
 */
export function packagesPrompt(locale: 'ar' | 'en' = 'ar'): string {
  const countryEn: Record<string, string> = {
    ماليزيا: 'Malaysia',
    تايلاند: 'Thailand',
    إندونيسيا: 'Indonesia',
    سنغافورة: 'Singapore',
    تركيا: 'Turkey'
  };
  return PACKAGES.map((p) => {
    // Compact one-liners: short unit label (no long parentheticals) keeps the
    // prompt small, which matters on browser GPUs.
    const price = `${p.priceMyr} RM ${p.unit.replace(/\s*\(.*\)/, '')}`;
    if (locale === 'ar') return `- ${p.name} | ${p.country} | ${price} | ${p.summary}`;
    return `- ${p.nameEn} | ${countryEn[p.country] || 'Malaysia'} | ${p.priceMyr} RM`;
  }).join('\n');
}
