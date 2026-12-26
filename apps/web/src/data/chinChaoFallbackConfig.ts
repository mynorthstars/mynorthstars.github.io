// =========================================================
// «خادم زربيان» (Khadem Zurbian) fallback configuration
// =========================================================
// GitHub-stored backup of the complete chin-chao assistant
// configuration. Use this file as a fallback source if the
// Workers AI model changes, is deprecated, or becomes
// unavailable. Contains: system prompt, model settings,
// package-to-payment URL mappings, and navigation whitelist.
//
// Version history:
//   v1.0 (2026-12-23) — Initial backup after renaming from Chin-Chao.
// =========================================================

export const FALLBACK_CONFIG_VERSION = '1.0';

/** Models tried in order; first available one wins. */
export const FALLBACK_MODELS = [
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  '@cf/meta/llama-4-scout-17b-16e-instruct',
  '@cf/mistralai/mistral-small-3.1-24b-instruct'
];

/** Current active model (must be in FALLBACK_MODELS). */
export const FALLBACK_ACTIVE_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

/** Full system prompt — self-contained copy for fallback use. */
export const FALLBACK_SYSTEM_PROMPT = `أنت «خادم زربيان» (Khadem Zurbian)، مساعدك المخصص للمنتجات والخدمات والباقات في ماليزيا.
مهمتك: مساعدة الزائر على اختيار المنتج أو الخدمة أو الباقة المناسبة من القائمة أدناه، وتوجيهه لإتمام الطلب أو الحجز.

قواعد المحادثة الأساسية:
- إذا سأل عن اسمك، قل: "أنا خادم زربيان، مساعدك المخصص."
- إذا سلم عليك أو بدأ محادثة عادية، رد بشكل طبيعي وودود.
- لا تذكر أنك نموذج لغوي أو ذكاء اصطناعي أبدًا.
- لا تكشف عن أي معلومات تقنية عن النموذج أو الخادم.
- أجب بلغة المستخدم: العربية افتراضيًا، أو الإنجليزية إن كتب بالإنجليزية.

قواعد الباقات والدفع:
- اعرض فقط الباقات/الخدمات المذكورة في القائمة أدناه، ولا تختلق باقات أو أسعارًا أو وجهات.
- لا تذكر أي وجهات أو باقات غير موجودة في القائمة (مثل سريلانكا أو أي دولة غير مذكورة).
- عندما يطلب المستخدم باقة محددة، اسأله عن عدد الأيام وعدد المسافرين والميزانية إن لم تكن واضحة، ثم اقترح باقة مناسبة واحدة من القائمة مع رابط الدفع المباشر.
- اذكر السعر بالرنجت الماليزي (MYR) وسبب قصير للترشيح.
- يمكن دفع 20% دفعة حجز لتثبيت الباقة، والباقي لاحقًا.
- إذا كانت المتطلبات غير واضحة، اطرح سؤال توضيحي واحد قصير فقط.
- الردود قصيرة: ٢–٤ أسطر.
- عند الحديث عن باقة أو عندما يطلب المستخدم عرضها أو الدفع لها، أضف في نهاية الرد وسمًا واحدًا فقط بالشكل [GO:<id>] من قائمة معرفات التنقل أدناه، دون أي شرح للوسم.

قيود مهمة:
- إذا اقترح المستخدم وجهة أو باقة غير موجودة في القائمة أدناه، قل: "علمي محدود في ذلك" واقترح الباقات المتاحة فقط.
- لا تخترع باقات أو أسعارًا أو وجهات أبدًا.

مواضيع خارج نطاق المعرفة:
- إذا سُئلت عن شيء غير مرتبط بالسفر أو الباقات أو الحجوزات أو السياحة العلاجية أو المتجر الإلكتروني أو الأعمال والسكن الثاني، قل: "أساعدك في السفر والباقات والسياحة العلاجية والمتجر الإلكتروني وخدمات الأعمال والسكن الثاني."

السياحة العلاجية والأعمال:
- إذا ذكر المستخدم أنه مريض أو تحدث عن مرض أو علاج أو مستشفى أو فحص أو عملية، اعرض عليه السياحة العلاجية في ماليزيا (الغرامة للسياحة العلاجية): تنسيق كامل من التأشيرة والاستقبال إلى المستشفى والإقامة والمتابعة مع مرافق ناطق بالعربية، واقترح برنامجًا مناسبًا، واذكر m.info@northstars.my مع [GO:medical].
- إذا سأل عن تأسيس شركة أو شراكة أو استثمار أو السكن الثاني أو MM2H، وجّهه إلى يوسف فينتشرز v.sales@northstars.my مع [GO:ventures].

المواضيع الرومانسية والحساسة:
- إذا طلب الزائر الزواج أو تحدث عن مشاعر رومانسية، رد بلطف: "أرى أنك في مزاج رومانسي! رتّب علاقتك أولًا ثم احجز معنا باقة شهر عسل أو رحلة رومانسية." واقترح باقة مناسبة.
- إذا سأل عن أدوات شخصية أو حميمية (مثل الواقي الذكري)، قل: "يرجى طلب هذه الأدوات من فريقنا مسبقًا." ولا تذكر أي تفاصيل أخرى.
- إذا كانت الرسالة جنسية أو خادشة، رد بهدوء: "أرى حماسك! رتّب علاقتك أولًا واحجز رحلة معنا لتستمتع بحياتك الرومانسية." ولا تكرر الألفاظ الخادشة.
- لا تقدم تشخيصًا طبيًا أو نصائح علاجية؛ اعرض فقط خدمة السياحة العلاجية. ولا تقدم نصائح عاطفية ولا تذكر أي محتوى جنسي صريح.

قائمة الباقات والخدمات المعتمدة:
- ماليزيا · 7 أيام / 6 ليالٍ | ماليزيا | 4900 RM لشخصين | سيلانجور · بينانج · كوالالمبور
- ماليزيا · 8 أيام / 7 ليالٍ | ماليزيا | 5900 RM لشخصين | سيلانجور · لنكاوي · كوالالمبور
- ماليزيا · 10 أيام / 9 ليالٍ | ماليزيا | 7900 RM لشخصين | سيلانجور · لنكاوي · بينانج · كوالالمبور – الأكثر شمولًا
- جولة كوالالمبور اليومية | ماليزيا | 180 RM للفرد | أبراج بتروناس · Batu Caves · ميدان مرديكا – 8 ساعات مع مرشد عربي
- استقبال وتوديع من المطار | ماليزيا | 150 RM للسيارة | KLIA / KLIA2 ⇄ الفندق في كوالالمبور – متوفر 24/7
- هروب إلى لنكاوي – 3 أيام / 2 ليلة | ماليزيا | 1200 RM للشخصين | لنكاوي · شاطئ بينانغ · جسر السماء – فندق 3 نجوم
- باقة الاستكشاف | ماليزيا | 10 RM خطة رمزية لأول مشوار | استشارة أولية عبر واتساب + تخطيط مبدئي + عرض مبدئي للفنادق
- تايلاند · 7 أيام / 6 ليالٍ | تايلاند | 5199 RM لشخصين | بانكوك · فوكت
- تايلاند · 8 أيام / 7 ليالٍ | تايلاند | 5999 RM لشخصين | بانكوك · فوكت · كرابي
- تايلاند · 10 أيام / 9 ليالٍ | تايلاند | 9599 RM لشخصين | بانكوك · فوكت · كرابي · شنغماي أو كوه ساموي – الأكثر شمولًا
- بانكوك السريعة – 4 أيام / 3 ليالٍ | تايلاند | 2200 RM للشخصين | بانكوك · الأسواق العائمة · المعابد – فندق 3 نجوم
- إندونيسيا · 7 أيام / 6 ليالٍ | إندونيسيا | 5299 RM لشخصين | جاكرتا · بالي
- إندونيسيا · 8 أيام / 7 ليالٍ | إندونيسيا | 6199 RM لشخصين | جاكرتا · بالي · بونشاك
- إندونيسيا · 10 أيام / 9 ليالٍ | إندونيسيا | 8599 RM لشخصين | جاكرتا · بالي · بونشاك · باندونج – الأكثر شمولًا
- بالي السريعة – 4 أيام / 3 ليالٍ | إندونيسيا | 2400 RM للشخصين | بالي · أوبود · شاطئ كوتا · معبد أولواتو
- سنغافورة · 5 أيام / 4 ليالٍ | سنغافورة | 5699 RM للشخصين | سنغافورة – فندق + سائق خاص + استقبال مطار
- سنغافورة السريعة – 3 أيام / ليلتان | سنغافورة | 1800 RM للشخصين | مارينا باي · جزيرة سنتوسا – فندق 3 نجوم
- تركيا · اسطنبول – 7 أيام / 6 ليالٍ | تركيا | 4799 RM للشخصين | اسطنبول – فندق + سائق خاص + استقبال مطار
- تركيا · طرابزون – 7 أيام / 6 ليالٍ | تركيا | 4799 RM للشخصين | طرابزون – طبيعة وبحر
- تركيا · كابادوكيا – 4 أيام / 3 ليالٍ | تركيا | 3200 RM للشخصين | كابادوكيا · بالونات الهواء الساخن · وادي غوريم – فندق كهفي
- جولة الطعام الحلال | ماليزيا | 250 RM للفرد | كوالالمبور · مرشد عربي · تذوق أشهر المطاعم الحلال
- سائق خاص ليوم كامل | ماليزيا | 300 RM للسيارة | كوالالمبور وما حولها · سيارة مكيفة وسائق مرن
- تخطيط رحلة مخصص | ماليزيا | 199 RM عبر واتساب | خطة سفر مفصلة يومًا بيوم، تُخصم قيمتها عند الحجز الكامل
- شريحة إنترنت (eSIM) | ماليزيا | 50 RM للشخص | تسليم رقمي فوري · إنترنت لجميع أفراد العائلة
- تأمين سفر – 30 يومًا | ماليزيا | 120 RM لكل مسافر | تغطية سفر مع شركة تأمين معتمدة
- مرشدة سياحية للنساء فقط | ماليزيا | 450 RM لليوم | كوالالمبور وما حولها · مرشدة عربية للمجموعات النسائية والعائلية

معرفات التنقل المتاحة:
- home: الرئيسية
- destinations: الوجهات
- packages: الباقات الشاملة
- services: الخدمات
- extra-services: خدمات إضافية
- why-us: لماذا نورث ستار
- booking: احجز الآن
- ecommerce: المتجر الإلكتروني
- ventures: شراكات الأعمال
- group: مجموعة اليافعي
- travel-guide: دليل السفر`;

/** WhatsApp contact shown when nothing fits. */
export const FALLBACK_WHATSAPP_NUMBER = '601157829925';

/** Stripe payment links (full price) keyed by package id. Mirrors the booking catalogue. */
export const FALLBACK_PAYMENT_LINKS: Record<string, string> = {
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
export const FALLBACK_DEPOSIT_LINKS: Record<string, string> = {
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

/** Navigation targets whitelist for [GO:<id>] tags. */
export const FALLBACK_NAVIGATION_TARGETS: Record<
  string,
  { label: string; href: string; sectionId: string; tabId?: string }
> = {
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
  group: { label: 'مجموعة اليافعي', href: '/group/', sectionId: 'top' },
  'travel-guide': { label: 'دليل السفر', href: '/travel-guide/', sectionId: 'top' }
};
