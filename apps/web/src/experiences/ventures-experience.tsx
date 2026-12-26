import {
  Briefcase,
  Building2,
  CheckCircle2,
  Handshake,
  Home,
  Mail,
  MapPin,
  MessageCircle,
  ShieldCheck,
  UserRound
} from 'lucide-react';

import { EMAILS } from '@northstars/branding';
import { translate, type Locale } from '@northstars/i18n';

import { BusinessPageHeader } from '@/components/corporate/business-page-header';
import { CorporateFooter } from '@/components/corporate/corporate-footer';
import { SecondHomePackages } from '@/components/corporate/second-home-packages';
import { VenturesLeadForm } from '@/components/corporate/ventures-lead-form';
import { VenturesVideos } from '@/components/corporate/ventures-videos';
import Mm2hPricingSection from '@/components/Mm2hPricingSection';

const VENTURES_EMAILS = EMAILS.ventures;

const SERVICES = [
  {
    title: 'تأسيس الشركات الأجنبية',
    body: 'تسجيل الشركة لدى SSM والتراخيص والإقامة والفتح البنكي.',
    icon: Building2
  },
  {
    title: 'ضمان الشركة (Guarantor)',
    body: 'شراكة محلية تضمن التأسيس والتشغيل وفق الأنظمة الماليزية.',
    icon: ShieldCheck
  },
  {
    title: 'إدارة العمليات',
    body: 'تشغيل يومي، توظيف، محاسبة، ومتابعة التزامات الشركة.',
    icon: Briefcase
  },
  {
    title: 'استشارات الأعمال',
    body: 'دراسات جدوى، اختيار الشريك المحلي، وخطة الدخول للسوق الماليزي.',
    icon: Handshake
  },
  {
    title: 'جولات استكشاف السكن الثاني',
    body: 'فريق مخصص يصطحبكم إلى أحياء ومناطق ماليزيا لمشاهدة العقارات والمناطق قبل اتخاذ قرار السكن الثاني.',
    icon: MapPin
  },
  {
    title: 'إجراءات الإقامة والاستقرار',
    body: 'المساعدة في التأشيرة، البحث عن السكن، المدارس، وإجراءات الاستقرار للعائلة.',
    icon: Home
  }
];

const PROCESS = [
  { title: 'استشارة أولى', body: 'نفهم نشاطكم وأهدافكم في ماليزيا.' },
  { title: 'دراسة الجدوى والهيكل', body: 'نختار نوع الشركة والتراخيص والشريك المحلي المناسب.' },
  { title: 'التأسيس والتراخيص', body: 'تسجيل SSM، الفتح البنكي، الإقامة والتصاريح.' },
  { title: 'التشغيل والمتابعة', body: 'فريق محلي للمحاسبة والتوظيف والالتزامات.' }
];

const WHY_US = [
  'شركة ماليزية مسجلة تعمل في السياحة والتجارة الإلكترونية والاستثمار.',
  'خبرة عملية في افتتاح مطاعم ومشاريع مع مستثمرين أجانب.',
  'فريق ناطق بالعربية يفهم السوق الماليزي.',
  'نشغّل متجرنا وخدماتنا بأنفسنا — نعرف التشغيل لا الورق فقط.'
];

const OPPORTUNITIES = [
  'تأسيس شركة في ماليزيا مع ضمان محلي وشراكة فعلية',
  'مشاهدة أحياء السكن الثاني في كوالالمبور، سيلانجور، بينانج ولونكاوي قبل الشراء',
  'دخول سوق العقارات الماليزي بقيم تنافسية وإقامة للمستثمر وعائلته',
  'دمج الربح من العمل مع استقرار السكن الثاني في دولة صديقة للعرب والمسلمين'
];

const BENEFITS = [
  'فريق خاص يصطحبكم في جولات استكشاف هنا وهناك قبل التعهد بالسكن الثاني',
  'صفقة مزدوجة واحدة: أعمال + سكن، توفر الوقت والتكاليف',
  'إقامة وتأشيرات للمستثمر وأفراد الأسرة',
  'دعم تشغيلي محلي بعد الشراء والاستقرار'
];

const MM2H_COLUMNS = ['البند', 'SEZ / SFZ (غابة سيتي، جوهور)', 'سيلفر', 'غولد', 'بلاتينيوم'];

const MM2H_ROWS = [
  [
    'مدة التأشيرة',
    '10 سنوات، قابلة للتجديد',
    '5 سنوات، قابلة للتجديد',
    '15 سنة، قابلة للتجديد',
    '20 سنة، قابلة للتجديد'
  ],
  ['الحد الأدنى للعمر', '21', '25', '25', '25'],
  [
    'الوديعة الثابتة',
    '65,000 دولار أمريكي (العمر 21–49) أو 32,000 دولار أمريكي (50+)',
    '150,000 دولار أمريكي',
    '500,000 دولار أمريكي',
    '1,000,000 دولار أمريكي'
  ],
  [
    'أدنى سعر للمنزل',
    'تحددها منطقة SEZ / سياسة جوهور',
    '600,000 رينغيت',
    '1,000,000 رينغيت',
    '2,000,000 رينغيت'
  ],
  ['رسوم المشاركة لمرة واحدة', '1,000 رينغيت', '1,000 رينغيت', '3,000 رينغيت', '200,000 رينغيت'],
  ['رسوم التجديد', '300 رينغيت', '1,500 رينغيت', '3,000 رينغيت', '5,000 رينغيت'],
  ['العمل / التجارة مسموح به', 'لا', 'لا', 'لا', 'نعم']
];

const MM2H_RULES = [
  'الأهلية: مفتوحة لمواطني الدول التي تقيم علاقات دبلوماسية مع ماليزيا.',
  'سحب الوديعة الثابتة: يمكن سحب ما يصل إلى 50% من الوديعة بعد الموافقة لدفع ثمن منزل، تعليم، رعاية طبية، أو سياحة داخل ماليزيا.',
  'شراء منزل إلزامي والاحتفاظ به 10 سنوات: تتطلب كل فئة رئيسية شراء منزل في ماليزيا، ولا يمكن بيعه لمدة 10 سنوات إلا إذا تم الترقية إلى منزل ذي قيمة أعلى. لا تزال حدود الأسعار للمشترين الأجانب في الولايات تسري عندما تكون أعلى (مثلاً، 1,000,000 رينغيت في كوالالمبور).',
  'قاعدة الإقامة السنوية: يجب على المتقدمين دون سن 50 قضاء ما لا يقل عن 90 يومًا في السنة في ماليزيا (يُحتسب عبر مقدم الطلب الرئيسي والزوج والتابعين معًا). لا يوجد حد أدنى للإقامة للمتقدمين الذين تبلغ أعمارهم 50 عامًا فأكثر.',
  'أفراد الأسرة المسموح بهم: الزوج، الأطفال دون 21 سنة، الأطفال غير المتزوجين وغير العاملين من 21–34 سنة، الأطفال ذوي الإعاقة بأي عمر، والوالدان أو أهل الزوج. فقط حاملو بلاتينيوم يمكنهم إحضار عامل منزل أجنبي.',
  'الفحوصات الطبية والتأمين: يجب على الجميع اجتياز فحص طبي في عيادة معتمدة بعد الموافقة المشروطة، ويجب على المتقدمين دون سن 60 الحصول على تأمين صحي.',
  'رسوم جواز الحكومة: بالإضافة إلى رسم المشاركة لمرة واحدة أعلاه، اخطط لـ 500 رينغيت سنويًا لجواز السفر بالإضافة إلى رسوم تأشيرة من 0 إلى 50 رينغيت لكل شخص بناءً على الجنسية.',
  'كيفية التقديم: لا تُقبل الطلبات المباشرة؛ يجب على كل متقدم التقديم عبر وكيل مرخص مسجل في بوابة MM2H التابعة لوزارة السياحة والفنون والثقافة.'
];

const FAQ = [
  {
    q: 'هل تساعدون الشركات الأجنبية على التأسيس في ماليزيا؟',
    a: 'نعم — تسجيل SSM، التراخيص، الإقامة، الفتح البنكي، وتشغيل الشركة.'
  },
  {
    q: 'ما هي خدمة الضمان (Guarantor)؟',
    a: 'شراكة محلية تضمن التأسيس والتشغيل وفق الأنظمة الماليزية.'
  },
  {
    q: 'هل تعملون مع مشاريع المطاعم؟',
    a: 'نعم، لدينا خبرة عملية في افتتاح مطاعم مع مستثمرين أجانب.'
  },
  {
    q: 'كيف نبدأ؟',
    a: 'أرسلوا النموذج أو واتساب وسنرد خلال ٢٤ ساعة بموعد استشارة.'
  },
  {
    q: 'هل يمكنني بيع منزلي قبل مرور ١٠ سنوات؟',
    a: 'نعم، لكن فقط إذا قمت بالترقية إلى منزل ذي قيمة أعلى، وإلا فلا يمكن بيعه لمدة ١٠ سنوات.'
  },
  {
    q: 'كيف يتم تقسيم دفعة التقديم ٢٠٪ / ٨٠٪؟',
    a: '٢٠٪ عند تقديم الطلب و ٨٠٪ بعد الموافقة المشروطة، قبل التصديق النهائي على التأشيرة.'
  }
];

export function VenturesExperience({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const whatsappPartner =
    'https://wa.me/601157829925?text=' +
    encodeURIComponent(
      locale === 'ar'
        ? 'مرحباً أرغب بالتواصل بخصوص شراكة أعمال'
        : 'Hello, I would like to discuss a business partnership'
    );

  return (
    <>
      <main id="workspace-content" className="font-body">
        <BusinessPageHeader
          business="ventures"
          nav={[{ label: 'المنتجات', href: '/ecommerce/', icon: 'products' }]}
          cta={{ label: 'ابدأ شراكتك', href: whatsappPartner }}
        />

        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-3 font-display text-sm font-bold text-gold-600">
              Yusof Business Partnership — Venture & Second Home
            </p>
            <h1 className="mb-5 font-display text-3xl font-extrabold text-ocean-700 md:text-5xl">
              {t('بوابتكم للاستثمار والسكن الثاني في ماليزيا')}
            </h1>
            <p className="leading-relaxed text-ocean-500">
              {t(
                'استشارات أعمال وتأسيس شركات أجنبية في ماليزيا، مع جولات استكشاف مخصصة للسكن الثاني — فريق خاص يأخذكم إلى الأحياء والمناطق قبل التعهد، وبشراكة وضمان محلي وخبرة عملية في تشغيل المشاريع.'
              )}
            </p>
          </div>

          {/* Quick jump links for the two audiences */}
          <div className="mb-10 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href="#business-track"
              className="inline-flex items-center gap-2 rounded-full border border-emerald-600 px-7 py-3 font-display font-bold text-emerald-700 transition-colors hover:bg-emerald-50 hover:text-emerald-900"
            >
              <Building2 className="h-5 w-5" aria-hidden="true" />
              {t('تأسيس شركة')}
            </a>
            <a
              href="#second-home-track"
              className="inline-flex items-center gap-2 rounded-full border border-line-soft px-7 py-3 font-display font-bold text-ocean-700 transition-colors hover:bg-sand-100 hover:border-emerald-600"
            >
              <Home className="h-5 w-5" aria-hidden="true" />
              {t('استكشاف السكن الثاني')}
            </a>
          </div>

          <article className="space-y-8">
            {/* Trust + Process block – moved directly below the hero */}
            <section
              id="trust-process"
              className="rounded-2xl border border-line-soft bg-white p-7 md:p-8 grid sm:grid-cols-2 gap-6"
            >
              <div>
                <h2 className="mb-3 font-display text-2xl font-bold text-ocean-700">
                  {t('لماذا نورث ستار')}
                </h2>
                <ul className="grid gap-3 text-sm text-ocean-600 sm:grid-cols-2">
                  {WHY_US.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      {t(item)}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-line-soft pt-7 sm:border-t-0 sm:border-l sm:pt-0">
                <h2 className="mb-3 font-display text-2xl font-bold text-ocean-700">
                  {t('كيف نعمل')}
                </h2>
                <ol className="grid gap-4 text-sm text-ocean-600 sm:grid-cols-2">
                  {PROCESS.map((step, index) => (
                    <li
                      key={step.title}
                      className="flex items-start gap-3 rounded-xl border border-transparent bg-sand-50 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-white hover:shadow-sm"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 font-display text-sm font-black text-white">
                        {index + 1}
                      </span>
                      <div>
                        <div className="mb-1 font-bold text-ocean-700">{t(step.title)}</div>
                        {t(step.body)}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </section>

            {/* #business-track */}
            <section
              id="business-track"
              className="rounded-2xl border border-line-soft bg-white p-7 md:p-8"
            >
              <h2 className="mb-5 font-display text-2xl font-bold text-ocean-700">
                {t('خدماتنا')}
              </h2>
              <div className="grid gap-4 text-sm text-ocean-600 sm:grid-cols-2">
                {SERVICES.map((service) => {
                  const Icon = service.icon;
                  return (
                    <div
                      key={service.title}
                      className="flex items-start gap-3 rounded-xl border border-line-soft p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500 hover:bg-emerald-50/40"
                    >
                      <Icon
                        className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <div>
                        <div className="mb-1 font-bold text-ocean-700">{t(service.title)}</div>
                        {t(service.body)}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-5 border-t border-line-soft pt-5 text-sm leading-relaxed text-ocean-500">
                {t(
                  'لدينا خبرة عملية في افتتاح عدة مطاعم بالتعاون مع مستثمرين أجانب — نعرف الطريق من الورق إلى التشغيل الفعلي.'
                )}
              </p>

              {/* Dual combo: Venture + Second Home */}
              <div className="mt-10">
                <h2 className="mb-2 font-display text-2xl font-bold text-ocean-700">
                  {t('باقة مزدوجة: الاستثمار والسكن الثاني')}
                </h2>
                <p className="mb-6 text-sm leading-relaxed text-ocean-600">
                  {t(
                    'للمستثمرين العرب الذين يجمعون بين العمل والسكن، ندمج تأسيس المشروع مع جولات استكشاف السكن الثاني — ترون المنطقة وتقررون الاستثمار والاستقرار معًا في حزمة واحدة.'
                  )}
                </p>
                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <h3 className="mb-2 font-bold text-ocean-700">{t('الفرص')}</h3>
                    <ul className="space-y-2 text-sm text-ocean-600 list-disc pl-5">
                      {OPPORTUNITIES.map((item) => (
                        <li key={item}>{t(item)}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="mb-2 font-bold text-ocean-700">{t('فوائد الحزمة المزدوجة')}</h3>
                    <ul className="space-y-2 text-sm text-ocean-600 list-disc pl-5">
                      {BENEFITS.map((item) => (
                        <li key={item}>{t(item)}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            {/* #second-home-track */}
            <section
              id="second-home-track"
              className="rounded-2xl border border-line-soft bg-white p-7 md:p-8"
            >
              <SecondHomePackages locale={locale} />
            </section>

            {/* MM2H rules – Second Home (tucked inside a closed toggle) */}
            <details className="group" open={false}>
              <summary className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-line-soft bg-white p-4 font-display font-bold text-ocean-700 transition-colors hover:text-emerald-700 marker:content-none">
                {t('قواعد ورسوم تأشيرة ماليزيا بيتك الثاني (MM2H)')}
                <span
                  className="text-emerald-600 transition-transform group-open:rotate-45"
                  aria-hidden="true"
                >
                  +
                </span>
              </summary>
              <section className="mt-4 rounded-2xl border border-line-soft bg-white p-7 md:p-8 space-y-6">
                <p className="text-sm leading-relaxed text-ocean-600">
                  {t(
                    'تعمل تأشيرة ماليزيا بيتك الثاني (MM2H) حاليًا بأربعة فئات على البر الرئيسي—Sيلفر، غولد، بلاتينيوم، والمنطقة الاقتصادية الخاصة / المنطقة المالية الخاصة (SEZ/SFZ) في غابة سيتي، جوهور—كل فئة تتطلب وديعة ثابتة بالدولار الأمريكي، وشراء منزل إلزامي يُحتفظ به لمدة 10 سنوات، وتقديم الطلب عبر وكيل مرخص من وزارة السياحة والفنون والثقافة (MOTAC).'
                  )}
                </p>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse border border-line">
                    <caption className="sr-only">{t('مقارنة فئات MM2H')}</caption>
                    <thead>
                      <tr>
                        {MM2H_COLUMNS.map((col) => (
                          <th
                            key={col}
                            className="border border-line bg-sand-200 p-3 text-start font-display font-bold text-ocean-800"
                          >
                            {t(col)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {MM2H_ROWS.map((row) => (
                        <tr
                          key={row[0]}
                          className="border-b border-line-soft transition-colors hover:bg-sand-50"
                        >
                          <td className="border border-line p-3 font-display font-bold text-ocean-700">
                            {t(row[0]!)}
                          </td>
                          {row.slice(1).map((cell, i) => (
                            <td key={i} className="border border-line p-3 text-ocean-600">
                              {t(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-3 text-sm text-ocean-600 list-disc pl-6">
                  {MM2H_RULES.map((rule) => (
                    <p key={rule}>{t(rule)}</p>
                  ))}
                </div>
                <p className="mt-2 text-sm text-ocean-500">
                  {t('ملاحظة: تدير ستارا وساراواك برامج دولة منفصلة بقواعدها الخاصة.')}
                </p>
              </section>
            </details>

            {/* MM2H pricing – consultation, tier packages, add-ons, payment terms */}
            <Mm2hPricingSection locale={locale} />

            {/* Videos – admin-managed links (Store → Site settings) */}
            <VenturesVideos locale={locale} />

            {/* CEO card + Consultation form side by side */}
            <section className="rounded-2xl border border-line-soft bg-white p-7 md:p-8 grid sm:grid-cols-2 gap-8">
              <div className="bg-ocean-700 text-white rounded-xl p-7 md:p-8 flex flex-col gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-white/10 bg-gold-400/15">
                  <UserRound className="h-10 w-10 text-gold-300" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-display text-xl font-bold">Yusof Nasir Al-Gharamah, BBA</p>
                  <p className="text-sm text-sand-100/70">Chief Executive Officer (CEO)</p>
                  <p className="mb-3 text-sm text-sand-100/70">North Star Services</p>
                </div>
                <div className="flex flex-col items-start gap-1.5 text-sm font-bold text-gold-300">
                  <a
                    href={`mailto:${VENTURES_EMAILS.contact}`}
                    className="inline-flex items-center gap-2 transition-colors hover:text-gold-400"
                    dir="ltr"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" /> {VENTURES_EMAILS.contact}
                  </a>
                  <a
                    href={`mailto:${VENTURES_EMAILS.sales}`}
                    className="inline-flex items-center gap-2 transition-colors hover:text-gold-400"
                    dir="ltr"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" /> {VENTURES_EMAILS.sales}
                  </a>
                </div>
                <a
                  href={whatsappPartner}
                  target="_blank"
                  rel="noopener"
                  className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-gold-400 px-7 py-3 font-display font-bold text-ocean-900 transition-colors hover:bg-gold-500"
                >
                  <MessageCircle className="h-5 w-5" aria-hidden="true" /> {t('تواصل عبر واتساب')}
                </a>
              </div>
              <div>
                <h2 className="mb-2 font-display text-2xl font-bold text-ocean-700">
                  {t('ابدأ استشارتك')}
                </h2>
                <p className="mb-5 text-sm leading-relaxed text-ocean-500">
                  {t('أرسلوا تفاصيل مشروعكم وسنعود إليكم خلال ٢٤ ساعة.')}
                </p>
                <VenturesLeadForm locale={locale} />
              </div>
            </section>

            {/* FAQ */}
            <section className="rounded-2xl border border-line-soft bg-white p-7 md:p-8">
              <h2 className="mb-5 font-display text-2xl font-bold text-ocean-700">
                {t('أسئلة متكررة')}
              </h2>
              <div className="divide-y divide-line-soft">
                {FAQ.map((item) => (
                  <details key={item.q} className="group py-3">
                    <summary className="flex cursor-pointer items-center justify-between gap-3 rounded-lg font-bold text-ocean-700 transition-colors hover:text-emerald-700 marker:content-none">
                      {t(item.q)}
                      <span
                        className="text-emerald-600 transition-transform group-open:rotate-45"
                        aria-hidden="true"
                      >
                        +
                      </span>
                    </summary>
                    <p className="mt-2 text-sm leading-relaxed text-ocean-500">{t(item.a)}</p>
                  </details>
                ))}
              </div>
            </section>
          </article>
        </div>
      </main>
      <CorporateFooter />
    </>
  );
}
