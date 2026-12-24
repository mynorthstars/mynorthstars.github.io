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
  ShoppingBag,
  UserRound
} from 'lucide-react';

import { EMAILS } from '@northstars/branding';
import { localizePath, translate, type Locale } from '@northstars/i18n';

import { BusinessPageHeader } from '@/components/corporate/business-page-header';
import { CorporateFooter } from '@/components/corporate/corporate-footer';
import { VenturesLeadForm } from '@/components/corporate/ventures-lead-form';
import { VenturesVideos } from '@/components/corporate/ventures-videos';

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
      <main id="workspace-content">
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

          <article className="space-y-8">
            {/* Services */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-7 md:p-8">
              <h2 className="mb-5 font-display text-2xl font-bold text-ocean-700">
                {t('خدماتنا')}
              </h2>
              <div className="grid gap-4 text-sm text-ocean-600 sm:grid-cols-2">
                {SERVICES.map((service) => {
                  const Icon = service.icon;
                  return (
                    <div
                      key={service.title}
                      className="flex items-start gap-3 rounded-xl border border-emerald-50 p-4"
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
              <p className="mt-5 border-t border-emerald-50 pt-5 text-sm leading-relaxed text-ocean-500">
                {t(
                  'لدينا خبرة عملية في افتتاح عدة مطاعم بالتعاون مع مستثمرين أجانب — نعرف الطريق من الورق إلى التشغيل الفعلي.'
                )}
              </p>
            </section>

            {/* How we work */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-7 md:p-8">
              <h2 className="mb-5 font-display text-2xl font-bold text-ocean-700">
                {t('كيف نعمل')}
              </h2>
              <ol className="grid gap-4 text-sm text-ocean-600 sm:grid-cols-2">
                {PROCESS.map((step, index) => (
                  <li key={step.title} className="flex items-start gap-3 rounded-xl bg-sand-50 p-4">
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
            </section>

            {/* Why us */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-7 md:p-8">
              <h2 className="mb-5 font-display text-2xl font-bold text-ocean-700">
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
            </section>

            {/* Dual combo: Venture + Second Home */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-7 md:p-8">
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
                  <h3 className="mb-2 font-bold text-ocean-700">
                    {t('فوائد الحزمة المزدوجة')}
                  </h3>
                  <ul className="space-y-2 text-sm text-ocean-600 list-disc pl-5">
                    {BENEFITS.map((item) => (
                      <li key={item}>{t(item)}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* Videos – admin-managed links (Store → Site settings) */}
            <VenturesVideos locale={locale} />

            {/* Contact */}
            <section className="rounded-2xl bg-ocean-700 p-8 text-white md:p-10">
              <h2 className="mb-8 text-center font-display text-2xl font-extrabold md:text-3xl">
                {t('للتعاون والاستشارات التجارية')}
              </h2>
              <div className="flex flex-col items-center justify-center gap-6 sm:flex-row">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-white/10 bg-gold-400/15">
                  <UserRound className="h-10 w-10 text-gold-300" aria-hidden="true" />
                </div>
                <div className="text-center sm:text-start">
                  <p className="font-display text-xl font-bold">Yusof Nasir Al-Gharamah, BBA</p>
                  <p className="text-sm text-sand-100/70">Chief Executive Officer (CEO)</p>
                  <p className="mb-3 text-sm text-sand-100/70">North Star Services</p>
                  <div className="flex flex-col items-center gap-1.5 text-sm font-bold text-gold-300 sm:items-start">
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
                </div>
                <a
                  href={whatsappPartner}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gold-400 px-7 py-3.5 font-display font-bold text-ocean-900 transition-colors hover:bg-gold-500 sm:ms-8"
                >
                  <MessageCircle className="h-5 w-5" aria-hidden="true" /> {t('تواصل عبر واتساب')}
                </a>
              </div>
            </section>

            {/* Lead form */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-7 md:p-8">
              <h2 className="mb-2 font-display text-2xl font-bold text-ocean-700">
                {t('ابدأ استشارتك')}
              </h2>
              <p className="mb-5 text-sm leading-relaxed text-ocean-500">
                {t('أرسلوا تفاصيل مشروعكم وسنعود إليكم خلال ٢٤ ساعة.')}
              </p>
              <VenturesLeadForm locale={locale} />
            </section>

            {/* FAQ */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-7 md:p-8">
              <h2 className="mb-5 font-display text-2xl font-bold text-ocean-700">
                {t('أسئلة متكررة')}
              </h2>
              <div className="divide-y divide-emerald-50">
                {FAQ.map((item) => (
                  <details key={item.q} className="group py-3">
                    <summary className="flex cursor-pointer items-center justify-between gap-3 font-bold text-ocean-700 marker:content-none">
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

            {/* Products teaser */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-7 text-center md:p-8">
              <h2 className="mb-2 font-display text-xl font-bold text-ocean-700">
                {t('هل لديكم منتجات تريدون بيعها في ماليزيا؟')}
              </h2>
              <p className="mb-5 text-sm leading-relaxed text-ocean-500">
                {t('نوفر البيع الإلكتروني والشحن عبر متجر Yusof Product.')}
              </p>
              <a
                href={localizePath('/ecommerce/', locale)}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-6 py-3 font-display text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-100"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" /> {t('زيارة المتجر')}
              </a>
            </section>
          </article>
        </div>
      </main>
      <CorporateFooter />
    </>
  );
}
