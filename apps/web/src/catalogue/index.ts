// =========================================================
// NorthStar Travel catalogue – single source of truth
// =========================================================
// Every bookable product of the Travel business lives here once:
// 22 package products across 5 countries + 6 standalone services
// (plus the 9 on-request services shown in the legacy grid).
// The homepage search, the package listings, the service cards and
// (later) the booking wizard all consume this module.
//
// Prices are MYR. All calculations (seasonality, deposits, currency,
// references) stay in @northstars/travel-core.
import type { PaymentLinks } from '@northstars/travel-core';

export type CountryKey =
  | 'malaysia'
  | 'thailand'
  | 'indonesia'
  | 'singapore'
  | 'turkey'
  | 'maldives'
  | 'srilanka'
  | 'vietnam'
  | 'egypt'
  | 'china'
  | 'uk'
  | 'russia';

export interface Country {
  key: CountryKey;
  label: string;
}

export const COUNTRIES: readonly Country[] = [
  { key: 'malaysia', label: 'ماليزيا' },
  { key: 'thailand', label: 'تايلاند' },
  { key: 'indonesia', label: 'إندونيسيا' },
  { key: 'singapore', label: 'سنغافورة' },
  { key: 'turkey', label: 'تركيا' },
  { key: 'maldives', label: 'المالديف' },
  { key: 'srilanka', label: 'سريلانكا' },
  { key: 'vietnam', label: 'فيتنام' },
  { key: 'egypt', label: 'مصر' },
  { key: 'china', label: 'الصين' },
  { key: 'uk', label: 'بريطانيا' },
  { key: 'russia', label: 'روسيا' }
];

export type PriceUnit = 'person' | 'two-travellers' | 'car' | 'day' | 'product';

/** One inclusion line with its legacy icon (lucide name). */
export interface Inclusion {
  label: string;
  icon: string;
  /** When true, the line is rendered as the package's main attraction. */
  highlight?: boolean;
}

interface ProductBase {
  id: string;
  /** Arabic source title (dictionary key). */
  title: string;
  /** Arabic source subtitle shown under the title. */
  subtitle?: string;
  /** Arabic source description. */
  description?: string;
  /** Price in MYR; null for on-request services. */
  myr: number | null;
  /** What the price refers to (rendered as / للشخص etc.). */
  priceUnit?: PriceUnit;
  /** Current stock quantity (admin-managed via D1). null = unmanaged/unlimited. */
  stock?: number | null;
  includes: readonly Inclusion[];
  icon?: string;
}

export interface PackageProduct extends ProductBase {
  kind: 'package';
  country: CountryKey;
  cities: string;
  /** Optional second info line (legacy Singapore card). */
  location?: string;
  badge?: string;
  featured?: boolean;
  /**
   * Which business sells the package. `second-home` packages belong to
   * Yusof Ventures (Second Home Explore Package) and are hidden from the
   * Travel listings and booking wizard.
   */
  segment?: 'travel' | 'second-home';
}

export interface ServiceProduct extends ProductBase {
  kind: 'service';
  /** Bookable online (fixed price) or on request (quote). */
  category: 'bookable' | 'quote';
  myr: number | null;
}

export type TravelProduct = PackageProduct | ServiceProduct;

const inc = (label: string, icon: string, highlight?: boolean): Inclusion => ({
  label,
  icon,
  ...(highlight ? { highlight } : {})
});

const STANDARD_INCLUDES: readonly Inclusion[] = [
  inc('طيران', 'plane'),
  inc('فندق', 'building-2'),
  inc('شريحة إنترنت', 'sim-card'),
  inc('سائق خاص وجولات سياحية', 'car'),
  inc('استقبال وتوديع من المطار', 'user-check')
];

export const PACKAGES: readonly PackageProduct[] = [
  // ---- Malaysia ----
  {
    id: 'malaysia-0',
    kind: 'package',
    country: 'malaysia',
    title: '7 أيام / 6 ليالٍ',
    cities: 'سيلانجور · بينانج · كوالالمبور',
    myr: 4900,
    priceUnit: 'two-travellers',
    stock: 50,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'malaysia-1',
    kind: 'package',
    country: 'malaysia',
    title: '8 أيام / 7 ليالٍ',
    cities: 'سيلانجور · لنكاوي · كوالالمبور',
    myr: 5900,
    priceUnit: 'two-travellers',
    stock: 40,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'malaysia-2',
    kind: 'package',
    country: 'malaysia',
    title: '10 أيام / 9 ليالٍ',
    cities: 'سيلانجور · لنكاوي · بينانج · كوالالمبور',
    myr: 7900,
    priceUnit: 'two-travellers',
    badge: 'الأكثر شمولًا',
    featured: true,
    stock: 30,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'malaysia-3',
    kind: 'package',
    country: 'malaysia',
    title: 'جولة كوالالمبور اليومية',
    cities: 'أبراج بتروناس · Batu Caves · ميدان مرديكا',
    myr: 180,
    priceUnit: 'person',
    badge: 'أرخص بداية',
    stock: 100,
    includes: [
      inc('نقل خاص من الفندق وإليه', 'car'),
      inc('مرشد ناطق بالعربية', 'user-check'),
      inc('أبرز معالم المدينة في 8 ساعات', 'map-pin')
    ]
  },
  {
    id: 'malaysia-4',
    kind: 'package',
    country: 'malaysia',
    title: 'استقبال وتوديع من المطار',
    cities: 'KLIA / KLIA2 · الفندق في كوالالمبور',
    myr: 150,
    priceUnit: 'car',
    stock: 200,
    includes: [
      inc('متوفر 24/7', 'clock-4'),
      inc('سائق يترقبكم عند باب الوصول', 'user-check'),
      inc('سيارة مكيفة خاصة', 'car')
    ]
  },
  {
    id: 'malaysia-5',
    kind: 'package',
    country: 'malaysia',
    title: 'هروب إلى لنكاوي – 3 أيام / 2 ليلة',
    cities: 'لنكاوي · شاطئ بينانغ · جسر السماء',
    myr: 1200,
    priceUnit: 'two-travellers',
    stock: 60,
    includes: [
      inc('فندق 3 نجوم', 'building-2'),
      inc('نقل خاص وجولات', 'car'),
      inc('استقبال من المطار', 'user-check')
    ]
  },
  {
    id: 'malaysia-6',
    kind: 'package',
    country: 'malaysia',
    segment: 'second-home',
    title: 'باقة الاستكشاف',
    cities: 'خطة رمزية لأول مشوار',
    myr: 10,
    badge: 'عرض تجريبي',
    featured: true,
    stock: 500,
    includes: [
      inc('استشارة أولية عبر واتساب', 'check'),
      inc('تخطيط مبدئي لمسار الرحلة', 'check'),
      inc('عرض مبدئي للفنادق والأنشطة', 'check')
    ]
  },
  {
    id: 'malaysia-7',
    kind: 'package',
    country: 'malaysia',
    segment: 'second-home',
    title: 'جولة استكشاف السكن الثاني',
    cities: 'كوالالمبور · سيلانجور · بينانج · لنكاوي',
    myr: 2500,
    priceUnit: 'two-travellers',
    badge: 'جولة استكشاف',
    stock: 30,
    includes: [
      inc('طيران', 'plane'),
      inc('فندق', 'building-2'),
      inc('شريحة إنترنت', 'sim-card'),
      inc('سائق خاص وجولات استكشاف للسكن الثاني', 'car'),
      inc('استقبال وتوديع من المطار', 'user-check')
    ]
  },
  {
    id: 'malaysia-8',
    kind: 'package',
    country: 'malaysia',
    segment: 'second-home',
    title: 'باقة الجولة الإسلامية – 7 أيام / 6 ليالٍ',
    cities: 'كوالالمبور · مساجد مختارة · مأكولات الشوارع',
    myr: 2200,
    priceUnit: 'person',
    badge: 'الحد الأدنى 4 أفراد',
    stock: 40,
    includes: [
      inc('طيران ذهاب وإياب', 'plane'),
      inc('فندق قريب من المساجد', 'building-2'),
      inc('شريحة إنترنت', 'sim-card'),
      inc('سائق خاص وجولات يومية', 'car'),
      inc('صلاة في مسجد مختلف كل يوم', 'map-pin', true),
      inc('مأكولات شوارع حلال وجولات حرة', 'check'),
      inc('استقبال وتوديع من المطار', 'user-check')
    ]
  },

  // ---- Thailand ----
  {
    id: 'thailand-0',
    kind: 'package',
    country: 'thailand',
    title: '7 أيام / 6 ليالٍ',
    cities: 'بانكوك · فوكت',
    myr: 5199,
    priceUnit: 'two-travellers',
    stock: 40,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'thailand-1',
    kind: 'package',
    country: 'thailand',
    title: '8 أيام / 7 ليالٍ',
    cities: 'بانكوك · فوكت · كرابي',
    myr: 5999,
    priceUnit: 'two-travellers',
    stock: 35,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'thailand-2',
    kind: 'package',
    country: 'thailand',
    title: '10 أيام / 9 ليالٍ',
    cities: 'بانكوك · فوكت · كرابي · شنغماي أو كوه ساموي',
    myr: 9599,
    priceUnit: 'two-travellers',
    badge: 'الأكثر شمولًا',
    featured: true,
    stock: 25,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'thailand-3',
    kind: 'package',
    country: 'thailand',
    title: 'بانكوك السريعة – 4 أيام / 3 ليالٍ',
    cities: 'بانكوك · الأسواق العائمة · المعابد',
    myr: 2200,
    priceUnit: 'two-travellers',
    badge: 'أرخص بداية',
    stock: 80,
    includes: [
      inc('طيران ذهاب وإياب', 'plane'),
      inc('فندق 3 نجوم', 'building-2'),
      inc('نقل خاص وجولات سياحية', 'car')
    ]
  },

  // ---- Indonesia ----
  {
    id: 'indonesia-0',
    kind: 'package',
    country: 'indonesia',
    title: '7 أيام / 6 ليالٍ',
    cities: 'جاكرتا · بالي',
    myr: 5299,
    priceUnit: 'two-travellers',
    stock: 40,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'indonesia-1',
    kind: 'package',
    country: 'indonesia',
    title: '8 أيام / 7 ليالٍ',
    cities: 'جاكرتا · بالي · بونشاك',
    myr: 6199,
    priceUnit: 'two-travellers',
    stock: 35,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'indonesia-2',
    kind: 'package',
    country: 'indonesia',
    title: '10 أيام / 9 ليالٍ',
    cities: 'جاكرتا · بالي · بونشاك · باندونج',
    myr: 8599,
    priceUnit: 'two-travellers',
    badge: 'الأكثر شمولًا',
    featured: true,
    stock: 25,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'indonesia-3',
    kind: 'package',
    country: 'indonesia',
    title: 'بالي السريعة – 4 أيام / 3 ليالٍ',
    cities: 'بالي · أوبود · شاطئ كوتا · معبد أولواتو',
    myr: 2400,
    priceUnit: 'two-travellers',
    badge: 'أرخص بداية',
    stock: 80,
    includes: [
      inc('طيران ذهاب وإياب', 'plane'),
      inc('فندق 3 نجوم', 'building-2'),
      inc('نقل خاص وجولات سياحية', 'car')
    ]
  },

  // ---- Singapore ----
  {
    id: 'singapore-0',
    kind: 'package',
    country: 'singapore',
    title: 'سنغافورة',
    cities: '5 أيام / 4 ليالٍ',
    location: 'سنغافورة',
    myr: 5699,
    priceUnit: 'two-travellers',
    stock: 40,
    includes: [
      inc('فندق', 'building-2'),
      inc('سائق خاص وجولات سياحية', 'car'),
      inc('استقبال وتوديع من المطار', 'user-check')
    ]
  },
  {
    id: 'singapore-1',
    kind: 'package',
    country: 'singapore',
    title: 'سنغافورة السريعة – 3 أيام / ليلتان',
    cities: '3 أيام / 2 ليلة',
    location: 'سنغافورة · مارينا باي · جزيرة سنتوسا',
    myr: 1800,
    priceUnit: 'two-travellers',
    badge: 'أرخص بداية',
    stock: 90,
    includes: [
      inc('فندق 3 نجوم', 'building-2'),
      inc('سائق خاص وجولات سياحية', 'car'),
      inc('استقبال وتوديع من المطار', 'user-check')
    ]
  },

  // ---- Turkey ----
  {
    id: 'turkey-0',
    kind: 'package',
    country: 'turkey',
    title: 'اسطنبول',
    cities: 'اسطنبول',
    location: '7 أيام / 6 ليالٍ',
    myr: 4799,
    priceUnit: 'two-travellers',
    stock: 35,
    includes: [
      inc('فندق', 'building-2'),
      inc('سائق خاص وجولات سياحية', 'car'),
      inc('استقبال وتوديع من المطار', 'user-check')
    ]
  },
  {
    id: 'turkey-1',
    kind: 'package',
    country: 'turkey',
    title: 'طرابزون',
    cities: 'طرابزون',
    location: '7 أيام / 6 ليالٍ',
    myr: 4799,
    priceUnit: 'two-travellers',
    stock: 35,
    includes: [
      inc('فندق', 'building-2'),
      inc('سائق خاص وجولات سياحية', 'car'),
      inc('استقبال وتوديع من المطار', 'user-check')
    ]
  },
  {
    id: 'turkey-2',
    kind: 'package',
    country: 'turkey',
    title: 'كابادوكيا – 4 أيام / 3 ليالٍ',
    cities: 'كابادوكيا · بالونات الهواء الساخن · وادي غوريم',
    myr: 3200,
    priceUnit: 'two-travellers',
    badge: 'أرخص بداية',
    stock: 45,
    includes: [
      inc('طيران ذهاب وإياب', 'plane'),
      inc('فندق كهفي (Cave Hotel)', 'building-2'),
      inc('نقل خاص وجولات سياحية', 'car')
    ]
  },

  // ---- Maldives / Sri Lanka / Vietnam / Egypt / China / UK / Russia ----
  {
    id: 'maldives-0',
    kind: 'package',
    country: 'maldives',
    title: 'المالديف – 5 أيام / 4 ليالٍ',
    cities: 'ماليه · فيَلّات مائية · شعاب مرجانية',
    myr: 6900,
    priceUnit: 'two-travellers',
    badge: 'شهر العسل',
    stock: 25,
    includes: [
      inc('طيران ذهاب وإياب', 'plane'),
      inc('فيلا مائية', 'building-2'),
      inc('طيران مائي وانتقالات', 'car'),
      inc('إفطار وعشاء', 'utensils')
    ]
  },
  {
    id: 'srilanka-0',
    kind: 'package',
    country: 'srilanka',
    title: 'سريلانكا – 7 أيام / 6 ليالٍ',
    cities: 'كولومبو · كاندي · نوراليا',
    myr: 5200,
    priceUnit: 'two-travellers',
    stock: 35,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'vietnam-0',
    kind: 'package',
    country: 'vietnam',
    title: 'فيتنام – 7 أيام / 6 ليالٍ',
    cities: 'هانوي · خليج هالونغ · هوي أن',
    myr: 5100,
    priceUnit: 'two-travellers',
    stock: 35,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'egypt-0',
    kind: 'package',
    country: 'egypt',
    title: 'مصر – 7 أيام / 6 ليالٍ',
    cities: 'القاهرة · شرم الشيخ',
    myr: 4800,
    priceUnit: 'two-travellers',
    stock: 40,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'china-0',
    kind: 'package',
    country: 'china',
    title: 'الصين – 7 أيام / 6 ليالٍ',
    cities: 'بكين · شنغهاي',
    myr: 6200,
    priceUnit: 'two-travellers',
    stock: 30,
    includes: STANDARD_INCLUDES
  },
  {
    id: 'uk-0',
    kind: 'package',
    country: 'uk',
    title: 'بريطانيا – 6 أيام / 5 ليالٍ',
    cities: 'لندن',
    myr: 7400,
    priceUnit: 'two-travellers',
    stock: 25,
    includes: [
      inc('طيران ذهاب وإياب', 'plane'),
      inc('فندق 4 نجوم', 'building-2'),
      inc('جولات المدينة', 'car'),
      inc('استقبال وتوديع من المطار', 'user-check')
    ]
  },
  {
    id: 'russia-0',
    kind: 'package',
    country: 'russia',
    title: 'روسيا – 7 أيام / 6 ليالٍ',
    cities: 'موسكو · سانت بطرسبرغ',
    myr: 6600,
    priceUnit: 'two-travellers',
    stock: 30,
    includes: STANDARD_INCLUDES
  }
];

export const SERVICES: readonly ServiceProduct[] = [
  {
    id: 'services-0',
    kind: 'service',
    category: 'bookable',
    title: 'جولة الطعام الحلال',
    subtitle: 'كوالالمبور · مرشد عربي',
    description: 'تذوق أشهر المطاعم الحلال مع مرشد عربي في كوالالمبور.',
    myr: 250,
    priceUnit: 'person',
    stock: 100,
    icon: 'utensils-crossed',
    includes: []
  },
  {
    id: 'services-1',
    kind: 'service',
    category: 'bookable',
    title: 'سائق خاص ليوم كامل',
    subtitle: 'كوالالمبور وما حولها',
    description: 'سيارة مكيفة وسائق مرن طوال اليوم حسب برنامجكم.',
    myr: 300,
    priceUnit: 'car',
    stock: 50,
    icon: 'car',
    includes: []
  },
  {
    id: 'services-2',
    kind: 'service',
    category: 'bookable',
    title: 'تخطيط رحلة مخصص',
    subtitle: 'عبر واتساب',
    description: 'خطة سفر مفصلة يومًا بيوم، تُخصم قيمتها عند الحجز الكامل.',
    myr: 199,
    stock: 200,
    icon: 'map-pin',
    includes: []
  },
  {
    id: 'services-3',
    kind: 'service',
    category: 'bookable',
    title: 'شريحة إنترنت (eSIM)',
    subtitle: 'تسليم رقمي فوري',
    description: 'إنترنت فور الوصول لجميع أفراد العائلة.',
    myr: 50,
    stock: 1000,
    icon: 'smartphone',
    includes: []
  },
  {
    id: 'services-4',
    kind: 'service',
    category: 'bookable',
    title: 'تأمين سفر – 30 يومًا',
    subtitle: 'لكل مسافر',
    description: 'تغطية سفر بالتعاون مع شركة تأمين معتمدة.',
    myr: 120,
    stock: 500,
    icon: 'shield-check',
    includes: []
  },
  {
    id: 'services-5',
    kind: 'service',
    category: 'bookable',
    title: 'مرشدة سياحية للنساء فقط',
    subtitle: 'كوالالمبور وما حولها',
    description: 'مرشدة عربية محترفة للمجموعات النسائية والرحلات العائلية النسائية.',
    myr: 450,
    priceUnit: 'day',
    stock: 30,
    icon: 'user-round',
    includes: []
  },
  {
    id: 'services-6',
    kind: 'service',
    category: 'quote',
    title: 'مرشد لمدوني الطعام العالميين',
    description:
      'جولات تذوق وتصوير في مطاعم كوالالمبور مع خبير محلي لمدوني الطعام وصناع المحتوى من خارج ماليزيا.',
    myr: null,
    stock: 100,
    icon: 'camera',
    includes: []
  },
  {
    id: 'services-7',
    kind: 'service',
    category: 'quote',
    title: 'باقة منشئي المحتوى',
    description: 'مواقع تصوير مميزة، مرشد يعرف أفضل الزوايا والأوقات، وتنسيق كامل ليوم تصوير.',
    myr: null,
    stock: 100,
    icon: 'clapperboard',
    includes: []
  },
  {
    id: 'services-8',
    kind: 'service',
    category: 'quote',
    title: 'حجز فندق فقط',
    description: 'فنادق مختارة بمعايير حلال وقرب من المساجد، دون باقة كاملة.',
    myr: null,
    stock: 1000,
    icon: 'building-2',
    includes: []
  },
  {
    id: 'services-10',
    kind: 'service',
    category: 'quote',
    title: 'خدمات الطلاب',
    description: 'استقبال، سكن، وتجديد التأشيرة للطلاب في ماليزيا.',
    myr: null,
    stock: 100,
    icon: 'graduation-cap',
    includes: []
  },
  {
    id: 'services-11',
    kind: 'service',
    category: 'quote',
    title: 'الاستقرار والسكن',
    description: 'بحث سكن، مدارس، وإجراءات الإقامة لعائلتكم.',
    myr: null,
    stock: 100,
    icon: 'home',
    includes: []
  },
  {
    id: 'services-12',
    kind: 'service',
    category: 'quote',
    title: 'المساعدة في التأشيرات',
    description: 'إرشاد وتجهيز مستندات التأشيرة خطوة بخطوة.',
    myr: null,
    stock: 100,
    icon: 'stamp',
    includes: []
  },
  {
    id: 'services-13',
    kind: 'service',
    category: 'quote',
    title: 'سفر الشركات والفعاليات',
    description: 'تنظيم رحلات العمل والفعاليات بفواتير رسمية.',
    myr: null,
    stock: 100,
    icon: 'briefcase',
    includes: []
  },
  {
    id: 'services-14',
    kind: 'service',
    category: 'quote',
    title: 'كونسيرج شهر العسل',
    description: 'ترتيبات رومانسية كاملة: فنادق، مطاعم، وجلسة تصوير.',
    myr: null,
    stock: 100,
    icon: 'heart',
    includes: []
  },
  {
    id: 'services-15',
    kind: 'service',
    category: 'quote',
    title: 'بطاقات الهدايا',
    description: 'أهدوا رحلة أو خدمة لمن تحبون، بقيمة تختارونها.',
    myr: null,
    stock: 1000,
    icon: 'gift',
    includes: []
  }
];

export const CATALOGUE: readonly TravelProduct[] = [...PACKAGES, ...SERVICES];

/** Travel packages only – second-home explorer packages belong to Ventures. */
export const TRAVEL_PACKAGES: readonly PackageProduct[] = PACKAGES.filter(
  (product) => product.segment !== 'second-home'
);

/** Second-home explorer packages sold by Yusof Ventures (Second Home Explore Package). */
export const SECOND_HOME_PACKAGES: readonly PackageProduct[] = PACKAGES.filter(
  (product) => product.segment === 'second-home'
);

/** The 25 bookable Travel products: 19 packages + 6 fixed-price services. */
export const BOOKABLE_PRODUCTS: readonly TravelProduct[] = CATALOGUE.filter((product) =>
  product.kind === 'package' ? product.segment !== 'second-home' : product.category === 'bookable'
);

export function productById(id: string): TravelProduct | undefined {
  return CATALOGUE.find((product) => product.id === id);
}

export function packagesByCountry(country: CountryKey): readonly PackageProduct[] {
  return TRAVEL_PACKAGES.filter((product) => product.country === country);
}

/** Unique package titles in catalogue order – the search "package type" options. */
export const PACKAGE_TYPES: readonly string[] = [...new Set(TRAVEL_PACKAGES.map((p) => p.title))];

/** Homepage destination option → country (legacy options kept). */
export const DESTINATION_COUNTRIES: Record<string, CountryKey | 'all'> = {
  كوالالمبور: 'malaysia',
  لنكاوي: 'malaysia',
  بينانج: 'malaysia',
  بورنيو: 'malaysia',
  تايلاند: 'thailand',
  إندونيسيا: 'indonesia',
  سنغافورة: 'singapore',
  تركيا: 'turkey',
  المالديف: 'maldives',
  سريلانكا: 'srilanka',
  فيتنام: 'vietnam',
  مصر: 'egypt',
  الصين: 'china',
  بريطانيا: 'uk',
  روسيا: 'russia',
  'جميع الوجهات': 'all'
};

// ---- Payments ----
// Exact Stripe Payment Links from the legacy booking module.
export const PAYMENT_LINKS: PaymentLinks = {
  byPackage: {
    'malaysia-0:full': 'https://buy.stripe.com/00wdRb2UxfMpdgs0rScjS00',
    'malaysia-0:deposit': 'https://buy.stripe.com/28E00l3YB1Vz7W8b6wcjS01',
    'malaysia-1:full': 'https://buy.stripe.com/4gM4gB2UxdEh3FS7UkcjS02',
    'malaysia-1:deposit': 'https://buy.stripe.com/4gM3cx3YB1Vz7W80rScjS03',
    'malaysia-2:full': 'https://buy.stripe.com/dRm8wRfHj57Lcco0rScjS04',
    'malaysia-2:deposit': 'https://buy.stripe.com/3cI5kF3YB57Lekw0rScjS05',
    'malaysia-3:full': 'https://buy.stripe.com/14AbJ352F57Lekw3E4cjS0q',
    'malaysia-4:full': 'https://buy.stripe.com/dRm3cxeDf1Vz1xK8YocjS0r',
    'malaysia-5:full': 'https://buy.stripe.com/eVqfZj8eR0Rv6S46QgcjS0s',
    'malaysia-5:deposit': 'https://buy.stripe.com/3cI9AV0Mp2ZD90c7UkcjS0t',
    'malaysia-6:full': 'https://buy.stripe.com/cNicN7eDf43H5O0gqQcjS0p',
    'thailand-0:full': 'https://buy.stripe.com/4gM4gBamZ1Vz6S4a2scjS06',
    'thailand-0:deposit': 'https://buy.stripe.com/14A6oJ66Jas53FS6QgcjS07',
    'thailand-1:full': 'https://buy.stripe.com/28E00l9iV57L90c6QgcjS08',
    'thailand-1:deposit': 'https://buy.stripe.com/bJe6oJ9iVdEhfoA5MccjS09',
    'thailand-2:full': 'https://buy.stripe.com/cNi3cx66JdEh4JW8YocjS0a',
    'thailand-2:deposit': 'https://buy.stripe.com/eVqfZjbr3gQtgsE7UkcjS0b',
    'thailand-3:full': 'https://buy.stripe.com/eVq6oJ66J7fTdgsfmMcjS0u',
    'thailand-3:deposit': 'https://buy.stripe.com/6oUcN70MpeIla4g0rScjS0v',
    'indonesia-2:full': 'https://buy.stripe.com/3cI14pfHjgQtdgs0rScjS0g',
    'indonesia-2:deposit': 'https://buy.stripe.com/eVq5kFcv7gQt4JWb6wcjS0h',
    'indonesia-3:full': 'https://buy.stripe.com/4gM9AVgLn1Vz6S45MccjS0w',
    'indonesia-3:deposit': 'https://buy.stripe.com/28EaEZ1Qt1Vzb8ka2scjS0x',
    'singapore-0:full': 'https://buy.stripe.com/00weVfgLn1Vz7W82A0cjS0i',
    'singapore-0:deposit': 'https://buy.stripe.com/7sY14pdzbdEh90c6QgcjS0j',
    'singapore-1:full': 'https://buy.stripe.com/8x214p1QtgQtb8k7UkcjS0y',
    'singapore-1:deposit': 'https://buy.stripe.com/28EbJ3amZ8jX6S41vWcjS0z',
    'turkey-0:full': 'https://buy.stripe.com/5kQ5kF0MpdEh6S42A0cjS0k',
    'turkey-0:deposit': 'https://buy.stripe.com/9B63cx2Ux7fT90cgqQcjS0l',
    'turkey-1:full': 'https://buy.stripe.com/eVq5kF2Ux6bP6S4a2scjS0m',
    'turkey-1:deposit': 'https://buy.stripe.com/cNi6oJ66J2ZDekweiIcjS0n',
    'turkey-2:full': 'https://buy.stripe.com/7sY6oJeDf1Vz7W87UkcjS0A',
    'turkey-2:deposit': 'https://buy.stripe.com/fZu9AV2Ux0Rv0tGgqQcjS0B',
    'services-0:full': 'https://buy.stripe.com/dRm3cx66JdEhb8kfmMcjS0C',
    'services-1:full': 'https://buy.stripe.com/5kQ6oJ52FeIl90c2A0cjS0D',
    'services-2:full': 'https://buy.stripe.com/7sYfZjfHjbw92BO3E4cjS0E',
    'services-3:full': 'https://buy.stripe.com/9B65kFdzb9o12BO3E4cjS0F',
    'services-4:full': 'https://buy.stripe.com/14AfZj1Qt2ZDccob6wcjS0G',
    'services-5:full': 'https://buy.stripe.com/fZu6oJamZdEhb8k3E4cjS0I'
  }
};

export const WHATSAPP = 'https://wa.me/601157829925';

export function whatsappHref(message: string): string {
  return WHATSAPP + '?text=' + encodeURIComponent(message);
}
