// Intent + FAQ knowledge base for «خادم زربيان» (Khadem Zurbian).
//
// Visitors ask a small, predictable set of questions (identity, booking,
// payment, delivery, contact, romance/honeymoon jokes...). `matchFaq` answers
// those instantly on the client (no Workers AI call, no wasted server time),
// and the same entries are added to the knowledge vault so the model stays
// grounded when a message does need it.
import { translate } from '@northstars/i18n';

import { GROCERY_STORE, RESTAURANT } from './businessLocations';
import { COMPANY } from './company';
import { MEDICAL_PACKAGES } from './medicalCatalogue';
import { PACKAGES } from './packages';

export type ChatFaqTopic =
  | 'identity'
  | 'romance'
  | 'booking'
  | 'contact'
  | 'store'
  | 'travel'
  | 'medical'
  | 'ventures'
  | 'company'
  | 'smalltalk';

export interface ChatFaqIntent {
  id: string;
  /** Short English label used for the knowledge-vault section title. */
  title: string;
  topic: ChatFaqTopic;
  /** Words and phrases (Arabic + English) that select this intent. */
  keywords: string[];
  answer: { ar: string; en: string };
  /** Handled gently (romance / sensitive). */
  sensitive?: boolean;
}

/** Cheapest packages tagged for honeymoon – always taken from the live catalogue. */
function honeymoonPicks() {
  return PACKAGES.filter((pkg) => pkg.tags.includes('شهر عسل'))
    .slice()
    .sort((a, b) => a.priceMyr - b.priceMyr)
    .slice(0, 3);
}

const HONEYMOON = honeymoonPicks();
const HONEYMOON_AR = HONEYMOON.map((pkg) => `${pkg.name} — ${pkg.priceMyr} RM للشخصين`).join('، ');
const HONEYMOON_EN = HONEYMOON.map((pkg) => `${pkg.nameEn} — ${pkg.priceMyr} RM for two`).join(
  '; '
);

const MEDICAL_AR = MEDICAL_PACKAGES.map((pkg) => `${pkg.title} — من ${pkg.priceFrom} RM`).join(
  '، '
);
const MEDICAL_EN = MEDICAL_PACKAGES.map(
  (pkg) => `${translate(pkg.title, 'en')} — from ${pkg.priceFrom} RM`
).join('; ');

const ROMANCE_AR =
  'أرى أنك في مزاج رومانسي! رتّب علاقتك أولًا ثم احجز معنا باقة شهر عسل أو رحلة رومانسية. ' +
  'أخبرني بالوجهة وعدد الأيام وعدد المسافرين وسأقترح لك الباقة المناسبة.';
const ROMANCE_EN =
  "I can see you're in a romantic mood! Settle your relationship first, then book a honeymoon or romantic trip with us. Tell me your destination, number of days and travellers and I'll suggest a suitable package.";

const INTIMATE_AR = 'يرجى طلب أي أدوات شخصية أو حميمية من فريقنا مسبقًا.';
const INTIMATE_EN = 'Please request any personal or intimate items from our staff in advance.';

const EXPLICIT_AR = 'أرى حماسك! رتّب علاقتك أولًا واحجز رحلة معنا لتستمتع بحياتك وعلاقتك الرومانسية.';
const EXPLICIT_EN =
  'I can see your passion! Settle your relationship first and book a trip with us so you can enjoy your life and romantic relationship.';

export const CHAT_FAQ: readonly ChatFaqIntent[] = [
  {
    id: 'identity',
    title: 'Who is Khadem Zurbian',
    topic: 'identity',
    keywords: [
      'who are you',
      'what are you',
      'your name',
      'what is your name',
      'whats your name',
      'introduce yourself',
      'are you a bot',
      'are you a robot',
      'are you ai',
      'are you human',
      'من انت',
      'ما اسمك',
      'وش اسمك',
      'عرف عن نفسك',
      'هل انت روبوت',
      'هل انت ذكاء اصطناعي'
    ],
    answer: {
      ar: 'أنا خادم زربيان، مساعدك المخصص. أساعدك في المنتجات والخدمات والباقات السياحية.',
      en: 'I am Khadem Zurbian, your dedicated assistant. I help with products, services and travel packages.'
    }
  },
  {
    id: 'capabilities',
    title: 'What I can help with',
    topic: 'identity',
    keywords: [
      'what can you do',
      'how can you help',
      'what do you offer',
      'what services',
      'ماذا تستطيع',
      'ماذا يمكنك',
      'كيف تساعدني',
      'كيف يمكنك مساعدتي',
      'وش تقدر',
      'ماذا تقدمون'
    ],
    answer: {
      ar: 'أساعدك في اختيار المنتجات أو الخدمات أو الباقات السياحية، وأعرض الأسعار وتفاصيل الحجز، وأجيب عن أسئلة الشركة ووسائل التواصل.',
      en: 'I can help you choose products, services or travel packages, share prices and booking details, and answer questions about our company and contact channels.'
    }
  },
  {
    id: 'medical',
    title: 'Medical tourism — feeling unwell',
    topic: 'medical',
    keywords: [
      'i am sick',
      "i'm sick",
      'im sick',
      'sick',
      'ill',
      'illness',
      'unwell',
      'not feeling well',
      'feel sick',
      'pain',
      'in pain',
      'disease',
      'symptom',
      'symptoms',
      'doctor',
      'hospital',
      'treatment',
      'surgery',
      'operation',
      'checkup',
      'check up',
      'health screening',
      'medical',
      'medical tourism',
      'medical treatment',
      'screening',
      'cardiac',
      'heart',
      'knee',
      'ivf',
      'fertility',
      'bariatric',
      'weight loss',
      'مريض',
      'مريضة',
      'انا مريض',
      'تعبان',
      'تعبانة',
      'مرض',
      'مرضى',
      'وجع',
      'الم',
      'طبيب',
      'دكتور',
      'مستشفى',
      'علاج',
      'فحص',
      'سياحة علاجية',
      'عملية',
      'جراحة',
      'قلب',
      'ركبة',
      'أطفال الأنابيب',
      'سمنة'
    ],
    answer: {
      ar: `أتمنى لك الشفاء العاجل! نوفّر السياحة العلاجية في ماليزيا (الغرامة للسياحة العلاجية) — تنسيق كامل من التأشيرة والاستقبال إلى المستشفى والإقامة والمتابعة مع مرافق ناطق بالعربية.\nالبرامج المتاحة: ${MEDICAL_AR}.\nأخبرني بحالتك أو العلاج الذي تحتاجه وسأقترح البرنامج المناسب، أو تواصل معنا: m.info@northstars.my — الصفحة /medical/.`,
      en: `Sorry to hear you're unwell! We offer medical tourism in Malaysia (Al-Gharamah Medical Tourism) — full coordination from visa and airport pickup to the hospital, accommodation and follow-up with an Arabic-speaking companion.\nAvailable programmes: ${MEDICAL_EN}.\nTell me your condition or treatment and I'll suggest the right programme, or contact m.info@northstars.my — see /medical/.`
    }
  },
  {
    id: 'marriage-howto',
    title: 'How to get married',
    topic: 'romance',
    keywords: [
      'how to get married',
      'how can i get married',
      'how do i get married',
      'how to marry',
      'get married',
      'marriage steps',
      'كيف اتزوج',
      'كيفية الزواج',
      'طريقة الزواج',
      'شروط الزواج'
    ],
    answer: {
      ar: 'رتّب علاقتك أولًا ثم احجز معنا باقة شهر العسل — نتولى نحن ترتيب الرحلة من هناك.',
      en: 'Settle your relationship first, then book a honeymoon package with us — we will take care of the trip from there.'
    },
    sensitive: true
  },
  {
    id: 'romance',
    title: 'Romance and marriage',
    topic: 'romance',
    keywords: [
      'marry',
      'marry me',
      'marriage',
      'will you marry',
      'i want to marry',
      'i wanna marry',
      'want to marry',
      'be my wife',
      'be my husband',
      'be my girlfriend',
      'be my boyfriend',
      'girlfriend',
      'boyfriend',
      'crush',
      'i love you',
      'love you',
      'in love',
      'dating',
      'wedding',
      'propose',
      'proposal',
      'romance',
      'romantic',
      'تزوج',
      'اتزوج',
      'اتزوجني',
      'زواج',
      'الزواج',
      'زوجة',
      'زوج',
      'حبيبي',
      'حبيبتي',
      'احبك',
      'عرس',
      'خطوبة',
      'خطبة',
      'رومانسي',
      'رومانسية',
      'حب'
    ],
    answer: { ar: ROMANCE_AR, en: ROMANCE_EN },
    sensitive: true
  },
  {
    id: 'honeymoon',
    title: 'Honeymoon packages',
    topic: 'romance',
    keywords: [
      'honeymoon',
      'honeymoon package',
      'romantic trip',
      'romantic getaway',
      'شهر العسل',
      'شهر عسل',
      'رحلة رومانسية',
      'رحلة شهر العسل'
    ],
    answer: {
      ar: `لباقة شهر العسل، هذه أفضل الخيارات للشخصين: ${HONEYMOON_AR}. أخبرني بالوجهة والتواريخ وسأساعدك في الحجز.`,
      en: `For a honeymoon, these are great couple options: ${HONEYMOON_EN}. Tell me your destination and dates and I'll help you book.`
    },
    sensitive: true
  },
  {
    id: 'intimate-items',
    title: 'Personal and intimate items',
    topic: 'romance',
    keywords: [
      'condom',
      'condoms',
      'lubricant',
      'lube',
      'sex toys',
      'sex toy',
      'intimate items',
      'sexual items',
      'personal items',
      'واقي ذكري',
      'واقي',
      'عازل',
      'أدوات جنسية',
      'مستلزمات جنسية',
      'أدوات شخصية',
      'أدوات حميمية'
    ],
    answer: { ar: INTIMATE_AR, en: INTIMATE_EN },
    sensitive: true
  },
  {
    id: 'explicit',
    title: 'Explicit or crude messages',
    topic: 'romance',
    keywords: [
      'fuck',
      'fucking',
      'fucked',
      'fck',
      'sex',
      'sexy',
      'sexual',
      'horny',
      'nude',
      'nudes',
      'porn',
      'porno',
      'sexting',
      'جنس',
      'سكس',
      'نيك',
      'ممارسة',
      'ممارسه',
      'عاهرة',
      'قحبة',
      'شرموط',
      'شهوة',
      'شهواني',
      'عاري',
      'عارية',
      'إباحية',
      'اباحية'
    ],
    answer: { ar: EXPLICIT_AR, en: EXPLICIT_EN },
    sensitive: true
  },
  {
    id: 'booking',
    title: 'How to book',
    topic: 'booking',
    keywords: [
      'how to book',
      'how do i book',
      'how can i book',
      'book a package',
      'book',
      'booking',
      'reserve',
      'reservation',
      'كيف احجز',
      'طريقة الحجز',
      'حجز باقة',
      'احجز',
      'حجز'
    ],
    answer: {
      ar: 'اختر الباقة وادفع إلكترونيًا عبر Stripe (كامل المبلغ أو 20% دفعة حجز) أو احجز عبر واتساب +60 11-5782 9925. أخبرني بالوجهة وعدد الأيام وعدد المسافرين وسأقترح الباقة المناسبة.',
      en: 'Choose a package, then pay online via Stripe (in full or a 20% deposit) or book via WhatsApp +60 11-5782 9925. Tell me your destination, number of days and travellers and I will suggest the right package.'
    }
  },
  {
    id: 'payment',
    title: 'Payment methods',
    topic: 'booking',
    keywords: [
      'payment',
      'how to pay',
      'pay online',
      'pay',
      'card',
      'stripe',
      'deposit',
      'fpx',
      'credit card',
      'apple pay',
      'الدفع',
      'طرق الدفع',
      'كيف ادفع',
      'عربون',
      'فيزا',
      'بطاقة',
      'تقسيط'
    ],
    answer: {
      ar: 'الدفع الإلكتروني عبر Stripe (بطاقات، FPX، Apple Pay). للباقات: دفع كامل أو 20% دفعة حجز والباقي لاحقًا. ويمكن الحجز عبر واتساب أيضًا.',
      en: 'Online payment via Stripe (cards, FPX, Apple Pay). Packages can be paid in full or with a 20% deposit and the rest later. Booking via WhatsApp is also available.'
    }
  },
  {
    id: 'refund',
    title: 'Refund and cancellation',
    topic: 'booking',
    keywords: [
      'refund',
      'cancel',
      'cancellation',
      'change booking',
      'استرداد',
      'إلغاء',
      'الغاء',
      'استرجاع',
      'تعديل الحجز'
    ],
    answer: {
      ar: 'للاسترداد أو التعديل أو الإلغاء، تواصل مع فريقنا على group@northstars.my أو واتساب +60 11-5782 9925 وسنساعدك.',
      en: 'For a refund, change or cancellation, contact our team at group@northstars.my or WhatsApp +60 11-5782 9925 and we will help you.'
    }
  },
  {
    id: 'contact',
    title: 'Contact us',
    topic: 'contact',
    keywords: [
      'contact',
      'phone number',
      'whatsapp number',
      'whatsapp',
      'phone',
      'email',
      'email address',
      'how to contact',
      'customer service',
      'تواصل',
      'رقم الهاتف',
      'رقم الواتساب',
      'بريد إلكتروني',
      'كيف اتواصل',
      'خدمة العملاء',
      'ايميل',
      'الإيميل'
    ],
    answer: {
      ar: `تواصل معنا عبر واتساب ${COMPANY.whatsapp} أو البريد group@northstars.my — للسياحة: t.info@northstars.my، للسياحة العلاجية: m.info@northstars.my، للمتجر: e.info@northstars.my، وليوسف فينتشرز: v.info@northstars.my.`,
      en: `Reach us on WhatsApp ${COMPANY.whatsapp} or email group@northstars.my — travel: t.info@northstars.my, medical tourism: m.info@northstars.my, store: e.info@northstars.my, Yusof Ventures: v.info@northstars.my.`
    }
  },
  {
    id: 'location',
    title: 'Office location',
    topic: 'contact',
    keywords: [
      'where are you',
      'location',
      'address',
      'office',
      'where is your office',
      'اين انتم',
      'وين موقعكم',
      'العنوان',
      'الموقع',
      'وين مكتبكم'
    ],
    answer: {
      ar: `مقرنا: ${COMPANY.addressAr}.`,
      en: `Our office: ${COMPANY.address}.`
    }
  },
  {
    id: 'hours',
    title: 'Opening hours',
    topic: 'contact',
    keywords: [
      'working hours',
      'opening hours',
      'open hours',
      'when are you open',
      'are you open',
      'open now',
      'ساعات العمل',
      'اوقات العمل',
      'متى تفتحون',
      'متى تفتح',
      'دوامكم'
    ],
    answer: {
      ar: `ساعات العمل: مطعم الغرامة العربي ${RESTAURANT.hours}، ومخزن وبقالة الغرامة العربية ${GROCERY_STORE.hours} (يوميًا).`,
      en: `Opening hours: Al-Gharamah Arab Restaurant ${RESTAURANT.hours}, Al-Gharamah Arab Food & Grocery ${GROCERY_STORE.hours} (daily).`
    }
  },
  {
    id: 'delivery',
    title: 'Delivery and shipping',
    topic: 'store',
    keywords: [
      'delivery',
      'shipping',
      'ship',
      'how long is delivery',
      'توصيل',
      'شحن',
      'التوصيل',
      'الشحن',
      'كم يستغرق التوصيل'
    ],
    answer: {
      ar: 'نوصل في نفس المدينة عبر دراجة نارية داخل كوالالمبور (للطلبات المؤهلة)، ونشحن إلى جميع أنحاء ماليزيا عبر PosLaju وDHL وFedEx وUPS وEMS.',
      en: 'Same-city motorbike delivery in Kuala Lumpur for eligible orders, and nationwide shipping across Malaysia via PosLaju, DHL, FedEx, UPS and EMS.'
    }
  },
  {
    id: 'visa',
    title: 'Visa and travel documents',
    topic: 'travel',
    keywords: ['visa', 'passport', 'entry', 'تأشيرة', 'فيزا', 'جواز السفر', 'دخول ماليزيا'],
    answer: {
      ar: 'نرتب التأشيرة ضمن خدمات السياحة العلاجية، ونساعدك في إجراءات السفر للباقات. تواصل معنا على group@northstars.my أو واتساب +60 11-5782 9925.',
      en: 'We arrange visas as part of medical tourism and help with travel procedures for packages. Contact us at group@northstars.my or WhatsApp +60 11-5782 9925.'
    }
  },
  {
    id: 'halal',
    title: 'Halal food',
    topic: 'travel',
    keywords: [
      'halal food',
      'halal',
      'halal restaurant',
      'طعام حلال',
      'حلال',
      'مطعم حلال',
      'اكل حلال'
    ],
    answer: {
      ar: 'مطعم الغرامة العربي يقدم مأكولات عربية حلال في كوالالمبور، ونوفّر جولات طعام حلال ضمن الخدمات.',
      en: 'Al-Gharamah Arab Restaurant serves halal Arab food in Kuala Lumpur, and we offer halal food tours among our services.'
    }
  },
  {
    id: 'female-guide',
    title: 'Female tour guide',
    topic: 'travel',
    keywords: [
      'female guide',
      'woman guide',
      'women guide',
      'lady guide',
      'مرشدة',
      'مرشدة سياحية',
      'مرشدة نسائية',
      'دليل نسائي'
    ],
    answer: {
      ar: 'لدينا مرشدة سياحية عربية للنساء فقط: 450 RM لليوم في كوالالمبور وما حولها.',
      en: 'We have a professional Arabic-speaking female guide for women-only groups: 450 RM per day in and around Kuala Lumpur.'
    }
  },
  {
    id: 'airport',
    title: 'Airport pickup',
    topic: 'travel',
    keywords: [
      'airport',
      'airport transfer',
      'pickup',
      'drop off',
      'استقبال مطار',
      'توصيل المطار',
      'مطار',
      'استقبال وتوديع'
    ],
    answer: {
      ar: 'خدمة الاستقبال والتوديع من المطار متوفرة 24/7: 150 RM للسيارة من KLIA / KLIA2 إلى الفندق في كوالالمبور.',
      en: 'Airport pickup & drop-off is available 24/7: 150 RM per car from KLIA / KLIA2 to your Kuala Lumpur hotel.'
    }
  },
  {
    id: 'store-products',
    title: 'Store products',
    topic: 'store',
    keywords: [
      'soy milk',
      'soya milk',
      'what products',
      'حليب الصويا',
      'حليب صويا',
      'منتجاتكم',
      'ماذا تبيعون',
      'وش تبيعون'
    ],
    answer: {
      ar: 'نبيع حليب الصويا بثلاثة أحجام (250 مل 3 RM، 500 مل 6 RM، 1 لتر 12 RM) في المتجر الإلكتروني /ecommerce/، مع توصيل عبر ماليزيا ودفع Stripe.',
      en: 'We sell soy milk in three sizes (250 ml 3 RM, 500 ml 6 RM, 1 litre 12 RM) in the online store /ecommerce/, with delivery across Malaysia and Stripe payment.'
    }
  },
  {
    id: 'heritage',
    title: 'Arabian Heritage & Lifestyle Store',
    topic: 'store',
    keywords: [
      'abaya',
      'thobe',
      'heritage',
      'arabian heritage',
      'prayer mat',
      'tasbih',
      'oud',
      'عباية',
      'ثوب',
      'تراث',
      'سجادة صلاة',
      'مسبحة',
      'عود',
      'هدايا'
    ],
    answer: {
      ar: 'يوجد متجر التراث والحياة العربية (/ecommerce/heritage/) بخمسة أقسام: أزياء نسائية محتشمة، أزياء رجالية تقليدية، مستلزمات الصلاة والقرآن، العطور والعناية، والأطفال والهدايا — تجهيز عند الطلب وشحن داخل ماليزيا.',
      en: "Visit the Arabian Heritage & Lifestyle Store (/ecommerce/heritage/) with five departments: women's modest wear, men's traditional wear, prayer & Quran essentials, fragrances & care, and kids & gifts — made to order and shipped within Malaysia."
    }
  },
  {
    id: 'restaurant',
    title: 'Al-Gharamah Arab Restaurant',
    topic: 'store',
    keywords: [
      'restaurant',
      'arab restaurant',
      'menu',
      'dining',
      'مطعم',
      'المطعم',
      'مأكولات',
      'قائمة الطعام'
    ],
    answer: {
      ar: `مطعم الغرامة العربي في كوالالمبور يقدم مأكولات عربية حلال (${RESTAURANT.hours}). الصفحة /restaurant/ — للطلب عبر واتساب +60 11-5782 9925.`,
      en: `Al-Gharamah Arab Restaurant in Kuala Lumpur serves halal Arab food (${RESTAURANT.hours}). See /restaurant/ — order via WhatsApp +60 11-5782 9925.`
    }
  },
  {
    id: 'grocery',
    title: 'Al-Gharamah Arab Food & Grocery',
    topic: 'store',
    keywords: [
      'grocery',
      'grocery store',
      'storeroom',
      'supermarket',
      'بقالة',
      'مخزن',
      'سوبرماركت'
    ],
    answer: {
      ar: `مخزن وبقالة الغرامة العربية في كوالالمبور: منتجات عربية مستوردة وتوصيل فوري داخل المدينة (${GROCERY_STORE.hours}). الصفحة /ecommerce/ — للطلب عبر واتساب +60 11-5782 9925.`,
      en: `Al-Gharamah Arab Food & Grocery in Kuala Lumpur: imported Arab products and instant city delivery (${GROCERY_STORE.hours}). See /ecommerce/ — order via WhatsApp +60 11-5782 9925.`
    }
  },
  {
    id: 'ventures-business',
    title: 'Yusof Ventures — business setup and partnerships',
    topic: 'ventures',
    keywords: [
      'company setup',
      'set up a company',
      'business setup',
      'foreign company',
      'partnership',
      'business partner',
      'invest in malaysia',
      'investment',
      'business deal',
      'wholesale',
      'supplier',
      'تأسيس شركة',
      'شراكة',
      'شراكات',
      'استثمار',
      'تعاون تجاري',
      'مورد',
      'جملة'
    ],
    answer: {
      ar: 'يوسف فينتشرز (Yusof Ventures) يساعدكم في تأسيس الشركات الأجنبية في ماليزيا، والشراكات والضمان المحلي، والاستشارات وإدارة العمليات. تواصلوا معنا: v.sales@northstars.my — الصفحة /ventures/.',
      en: 'Yusof Ventures helps with foreign company setup in Malaysia, partnerships and a local guarantor, consulting and operations. Contact us: v.sales@northstars.my — see /ventures/.'
    }
  },
  {
    id: 'second-home',
    title: 'Second home and MM2H',
    topic: 'ventures',
    keywords: [
      'second home',
      'second-home',
      'mm2h',
      'mm2h visa',
      'retire in malaysia',
      'residency',
      'السكن الثاني',
      'سكن ثاني',
      'الاقامة في ماليزيا',
      'الإقامة في ماليزيا'
    ],
    answer: {
      ar: 'يوسف فينتشرز يقدم استشارات السكن الثاني وبرنامج MM2H وباقات استكشاف السكن الثاني — الصفحة /ventures/#second-home-packages. للتواصل: v.info@northstars.my.',
      en: 'Yusof Ventures offers second-home consulting, the MM2H programme and second-home explorer packages — see /ventures/#second-home-packages. Contact: v.info@northstars.my.'
    }
  },
  {
    id: 'company-info',
    title: 'About the company',
    topic: 'company',
    keywords: [
      'what companies',
      'your companies',
      'who owns',
      'about us',
      'about the company',
      'شركاتكم',
      'ما هي شركاتكم',
      'من يملك',
      'عن الشركة',
      'عن المجموعة'
    ],
    answer: {
      ar: 'Alyafie Group هي الشركة الأم لأربع شركات: NorthStar Travel، Al-Gharamah Medical Tourism، Alyafie eCommerce، Yusof Ventures — في كوالالمبور، ماليزيا.',
      en: 'Alyafie Group is the parent company of NorthStar Travel, Al-Gharamah Medical Tourism, Alyafie eCommerce and Yusof Ventures — based in Kuala Lumpur, Malaysia.'
    }
  },
  {
    id: 'thanks',
    title: 'Thanks',
    topic: 'smalltalk',
    keywords: ['thanks', 'thank you', 'شكرا', 'مشكور', 'يعطيك العافية'],
    answer: {
      ar: 'على الرحب والسعة! تفضل بسؤال آخر في أي وقت.',
      en: "You're welcome! Ask me anything else anytime."
    }
  },
  {
    id: 'bye',
    title: 'Goodbye',
    topic: 'smalltalk',
    keywords: ['bye', 'goodbye', 'see you', 'مع السلامة', 'وداعا', 'الى اللقاء'],
    answer: {
      ar: 'في أمان الله! نتشرف بخدمتكم في أي وقت.',
      en: 'Goodbye! We are happy to help anytime.'
    }
  },
  {
    id: 'joke',
    title: 'Off-topic joke request',
    topic: 'smalltalk',
    keywords: ['joke', 'funny', 'نكتة', 'نكته', 'ضحكني'],
    answer: {
      ar: 'أنا هنا للباقات والمنتجات والخدمات — أخبرني بما تبحث عنه وسأبسط عليك!',
      en: "I'm here for packages, products and services — tell me what you're looking for and I'll make it easy!"
    }
  }
];

// ---------- Fuzzy matching ----------

/** Lowercase, strip Arabic diacritics and unify alef/ya/ta-marbuta. */
export function normalizeFaqText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Classic edit distance, used only for short word matches. */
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

function wordMatches(queryWord: string, keywordWord: string): boolean {
  if (queryWord === keywordWord) return true;
  // Only fuzzy-match longer keywords: short words (e.g. "marry") are too
  // close to unrelated words like "merry".
  if (queryWord.length < 5 || keywordWord.length < 6) return false;
  const maxDistance = keywordWord.length >= 7 ? 2 : 1;
  if (Math.abs(queryWord.length - keywordWord.length) > maxDistance) return false;
  return editDistance(queryWord, keywordWord) <= maxDistance;
}

/**
 * Match the visitor's message against the FAQ intents using exact word,
 * phrase and fuzzy (typo-tolerant) matching. Returns the best intent or null
 * when the message does not look like a common question (the model handles it).
 */
export function matchFaq(query: string): ChatFaqIntent | null {
  const normalized = normalizeFaqText(query);
  if (!normalized) return null;
  const words = normalized.split(' ');
  const padded = ' ' + normalized + ' ';
  let best: ChatFaqIntent | null = null;
  let bestScore = 0;

  for (const intent of CHAT_FAQ) {
    let score = 0;
    for (const keyword of intent.keywords) {
      const key = normalizeFaqText(keyword);
      if (!key) continue;
      if (key.includes(' ')) {
        // Phrase hits require whole words so "what are you" does not match
        // "what are your opening hours".
        if (padded.includes(' ' + key + ' ')) score += 10;
      } else if (words.includes(key)) {
        score += 4;
      } else if (words.some((word) => wordMatches(word, key))) {
        score += 3;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = intent;
    }
  }
  return bestScore >= 3 ? best : null;
}
