import {
  Activity,
  Baby,
  BadgeCheck,
  Bone,
  Building2,
  CalendarDays,
  CarFront,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  HeartHandshake,
  HeartPulse,
  Hotel,
  Languages,
  Mail,
  MessageCircle,
  Phone,
  PlaneLanding,
  Quote,
  ShieldCheck,
  Sparkles,
  Stamp,
  Stethoscope,
  Users,
  type LucideIcon
} from 'lucide-react';
import Image from 'next/image';

import { EMAILS } from '@northstars/branding';
import { translate, type Locale } from '@northstars/i18n';

import { BusinessPageHeader } from '@/components/corporate/business-page-header';
import { CorporateFooter } from '@/components/corporate/corporate-footer';
import {
  MEDICAL_HOSPITALS,
  MEDICAL_PACKAGES,
  type MedicalPackageIcon
} from '@/data/medicalCatalogue';

const WHATSAPP_NUMBER = '601157829925';
const PHONE_DISPLAY = '+60 18-251 8164';
const PHONE_TEL = 'tel:+60182518164';
const MEDICAL_EMAILS = EMAILS.medical;

const WHATSAPP_GENERAL =
  'https://wa.me/' +
  WHATSAPP_NUMBER +
  '?text=' +
  encodeURIComponent('مرحباً، أرغب باستشارة مجانية بخصوص السياحة العلاجية في ماليزيا.');

const PACKAGE_ICONS: Record<MedicalPackageIcon, LucideIcon> = {
  stethoscope: Stethoscope,
  'clipboard-check': ClipboardCheck,
  'heart-pulse': HeartPulse,
  bone: Bone,
  baby: Baby,
  activity: Activity
};

const SERVICES = [
  {
    icon: Stamp,
    title: 'التأشيرة والتصاريح',
    body: 'إرشاد كامل لتأشيرة العلاج الطبي: المستندات، المواعيد، ودعوة المستشفى.'
  },
  {
    icon: PlaneLanding,
    title: 'استقبال من المطار',
    body: 'استقبالكم في مطار كوالالمبور واصطحابكم بسيارة خاصة إلى الفندق أو المستشفى.'
  },
  {
    icon: Hotel,
    title: 'الإقامة والراحة',
    body: 'فنادق قريبة من المستشفى، شقق عائلية، أو بيت ضيافة — للفرد أو للعائلة والمرافقين.'
  },
  {
    icon: Users,
    title: 'خيارات المرافقين',
    body: 'غرفة بجانب المريض، إقامة عائلية، أو ترتيبات خاصة للزيارات اليومية.'
  },
  {
    icon: ClipboardList,
    title: 'التنسيق مع المستشفى',
    body: 'حجز الموعد، التسجيل، ملف المريض، والترجمة أثناء الاستشارات والفحوصات.'
  },
  {
    icon: Languages,
    title: 'مرافق ناطق بالعربية',
    body: 'مرافق عربي مقيم في ماليزيا يرافقكم من المطار حتى خروجكم من المستشفى.'
  },
  {
    icon: CarFront,
    title: 'المواصلات',
    body: 'سيارة خاصة لتنقلاتكم بين الفندق والمستشفى، مع جولات اختيارية للمرافقين.'
  },
  {
    icon: HeartHandshake,
    title: 'بعد العلاج',
    body: 'ترجمة التقرير الطبي، ترتيبات العودة، ومتابعة عن بُعد بعد وصولكم بسلامة.'
  }
] as const;

const STATS = [
  { icon: Building2, value: '6', label: 'مستشفيات مختارة بعناية' },
  { icon: Languages, value: 'AR', label: 'مرافق عربي طوال الرحلة' },
  { icon: Clock, value: '24/7', label: 'دعم أثناء إقامتكم' },
  { icon: ShieldCheck, value: '100%', label: 'شفافية في التكاليف' }
] as const;

const REASONS = [
  'نتحدث لغتكم: منسقون عرب وماليزيون يفهمون الثقافة والاحتياجات.',
  'خبرة محلية حقيقية: نعرف المستشفيات والأطباء والمواعيد والمناطق المناسبة للعائلات.',
  'شفافية كاملة: تقدير مفصل للتكاليف قبل السفر بدون رسوم خفية.',
  'راحة العائلة: ترتيب إقامة المرافقين والأطفال مع برامج ترفيهية اختيارية.',
  'خصوصية وأمان: بياناتكم الطبية تبقى سرية ولا تُشارك إلا مع المستشفى المختار.',
  'دعم على مدار الساعة: نبقى معكم من أول اتصال حتى العودة إلى بلدكم.'
] as const;

const PROCESS = [
  {
    title: 'التواصل الأول',
    body: 'أرسلوا تقريركم الطبي أو وصف الحالة عبر واتساب، وسنعود إليكم بأسئلة واضحة.'
  },
  {
    title: 'الرأي الطبي والعرض',
    body: 'ننسق استشارة أولية مع المستشفى المختار ونعود إليكم بعرض مفصل للتكاليف.'
  },
  {
    title: 'التأشيرة والسفر',
    body: 'نساعدكم في التأشيرة والطيران، ونستقبلكم في المطار ونوفر الإقامة المناسبة.'
  },
  {
    title: 'العلاج والإقامة',
    body: 'نرافقكم في المستشفى، نترجم لكم، وننسق إقامة المرافقين ومواصلاتهم.'
  },
  {
    title: 'المتابعة والعودة',
    body: 'نتسلم التقرير الطبي مترجماً، نرتب العودة، ونبقى على تواصل بعد العلاج.'
  }
] as const;

const FAQ = [
  {
    q: 'هل تقدمون خدمات للمرافقين؟',
    a: 'نعم، نرتب إقامتهم ومواصلاتهم وبرامجهم اليومية أثناء فترة العلاج.'
  },
  {
    q: 'هل تتحدثون العربية؟',
    a: 'نعم، منسقنا الأساسي يتحدث العربية، ولدينا خبرة سنوات في التعامل مع المرضى العرب في ماليزيا.'
  },
  {
    q: 'كم تستغرق رحلة الفحص الصحي؟',
    a: 'من ثلاثة إلى خمسة أيام حسب الباقة والفحوصات المطلوبة.'
  },
  {
    q: 'هل يمكنني إرسال تقاريري الطبية قبل السفر؟',
    a: 'نعم، نراجعها مع المستشفى ونمنحكم تصوراً واضحاً قبل اتخاذ قرار السفر.'
  },
  {
    q: 'هل الأسعار المذكورة نهائية؟',
    a: 'هي تقديرات منشورة من المستشفيات في 2026. العرض النهائي يأتي بعد استشارة الطبيب المختص.'
  },
  {
    q: 'هل ترتبون التأشيرة؟',
    a: 'نرشدكم في إجراءات التأشيرة ونجهز لكم دعوة المستشفى والمستندات المطلوبة حسب جنسيتكم.'
  }
] as const;

export function MedicalExperience({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const packageLink = (title: string) =>
    'https://wa.me/' +
    WHATSAPP_NUMBER +
    '?text=' +
    encodeURIComponent('مرحباً، أرغب بعرض سعر لباقة: ' + title);

  return (
    <>
      <main id="workspace-content">
        <BusinessPageHeader
          business="medical"
          nav={[
            { label: 'الباقات', href: '#packages' },
            { label: 'المستشفيات', href: '#hospitals' },
            { label: 'كيف نعمل', href: '#process' }
          ]}
          cta={{ label: 'استشارة مجانية', href: WHATSAPP_GENERAL }}
        />

        {/* ---------- Hero ---------- */}
        <section className="relative overflow-hidden border-b border-line-soft bg-gradient-to-br from-emerald-50 via-sand-50 to-white">
          <div
            className="pointer-events-none absolute -top-24 end-1/4 h-72 w-72 rounded-full bg-emerald-100/70 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 start-10 h-72 w-72 rounded-full bg-gold-100/50 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-20">
            <div>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-1.5 font-display text-xs font-black tracking-wide text-emerald-700 shadow-sm">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Al-Gharamah Medical Tourism · ماليزيا
              </p>
              <h1 className="mb-5 font-display text-4xl leading-tight text-ocean-800 md:text-5xl">
                {t('سياحتكم العلاجية في ماليزيا — بيد أمينة')}
              </h1>
              <p className="mb-7 max-w-xl text-lg leading-relaxed text-ocean-500">
                {t(
                  'من التأشيرة والاستقبال إلى المستشفى والإقامة والمتابعة: نرافقكم خطوة بخطوة في رحلة علاجكم، بلغتكم العربية وخبرتنا الماليزية.'
                )}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={WHATSAPP_GENERAL}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-7 py-3.5 font-display font-bold text-white shadow-[0_18px_30px_-16px_rgba(15,118,110,0.8)] transition-colors hover:bg-ocean-800"
                >
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  {t('احجزوا استشارة مجانية')}
                </a>
                <a
                  href="#packages"
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-7 py-3.5 font-display font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
                >
                  {t('استكشفوا الباقات')}
                </a>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-ocean-600">
                {[
                  'مرافق ناطق بالعربية',
                  'مستشفيات معتمدة دولياً',
                  'تنسيق كامل من الباب إلى الباب'
                ].map((item) => (
                  <li key={item} className="inline-flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    {t(item)}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-xl">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border-4 border-white shadow-[0_30px_70px_-30px_rgba(13,18,48,0.5)]">
                <Image
                  src="/medical/hero.webp"
                  alt={t('مريض عربي برفقة منسقته في مستشفى حديث في كوالالمبور')}
                  fill
                  priority
                  sizes="(min-width: 1024px) 520px, 100vw"
                  className="object-cover"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-ocean-900/55 via-transparent to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-white/95 p-4 shadow-lg backdrop-blur">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                      <Languages className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-display text-sm font-black text-ocean-800">
                        {t('مرافق عربي مقيم في ماليزيا')}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-ocean-500">
                        {t('معكم من لحظة الوصول إلى ما بعد خروجكم من المستشفى.')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute -start-4 top-6 hidden rounded-2xl border border-line-soft bg-white p-3 shadow-lg sm:block">
                <p className="font-display text-xl font-black text-emerald-700">+23K</p>
                <p className="text-[11px] font-bold text-ocean-500">
                  {t('إجراء قلبي سنوياً في IJN')}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Stats ---------- */}
        <section className="border-b border-line-soft bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:px-8">
            {STATS.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="flex items-center gap-3 rounded-2xl border border-line-soft bg-emerald-50/40 p-4"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-display text-xl font-black text-ocean-800">{stat.value}</p>
                    <p className="text-xs font-semibold leading-snug text-ocean-500">
                      {t(stat.label)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ---------- End-to-end services ---------- */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="mb-3 inline-flex items-center gap-2 font-display text-sm font-bold text-emerald-700 before:inline-block before:h-0.5 before:w-7 before:bg-emerald-500">
              {t('رعاية متكاملة')}
            </p>
            <h2 className="font-display text-3xl font-extrabold text-ocean-800 md:text-4xl">
              {t('كل ما تحتاجونه — نتولى التفاصيل')}
            </h2>
            <p className="mt-4 leading-relaxed text-ocean-500">
              {t(
                'رحلة العلاج تبدأ قبل السفر وتنتهي بعد العودة. نحن نغطي كل خطوة حتى تركزوا على صحتكم فقط.'
              )}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((service) => {
              const Icon = service.icon;
              return (
                <div
                  key={service.title}
                  className="rounded-2xl border border-line-soft bg-white p-5 shadow-[0_18px_40px_-30px_rgba(15,118,110,0.5)] transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500 hover:shadow-lg"
                >
                  <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mb-1.5 font-display font-bold text-ocean-800">
                    {t(service.title)}
                  </h3>
                  <p className="text-sm leading-relaxed text-ocean-500">{t(service.body)}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ---------- Packages ---------- */}
        <section
          id="packages"
          className="scroll-mt-24 border-y border-line-soft bg-gradient-to-b from-emerald-50/50 via-white to-sand-50"
        >
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="mb-3 inline-flex items-center gap-2 font-display text-sm font-bold text-gold-600 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
                {t('باقات العلاج')}
              </p>
              <h2 className="font-display text-3xl font-extrabold text-ocean-800 md:text-4xl">
                {t('من الفحص الشامل إلى التدخلات المتخصصة')}
              </h2>
              <p className="mt-4 leading-relaxed text-ocean-500">
                {t(
                  'تقديرات واقعية مبنية على أسعار المستشفيات المنشورة في 2026. السعر النهائي يحدده المستشفى بعد استشارة الطبيب.'
                )}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {MEDICAL_PACKAGES.map((pkg) => {
                const Icon = PACKAGE_ICONS[pkg.icon];
                return (
                  <article
                    key={pkg.id}
                    className="group flex flex-col overflow-hidden rounded-3xl border border-line-soft bg-white shadow-[0_24px_60px_-36px_rgba(15,118,110,0.5)] transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500 hover:shadow-xl"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <Image
                        src={pkg.image}
                        alt={t(pkg.imageAlt)}
                        fill
                        sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute start-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 font-display text-[11px] font-black text-emerald-700 shadow-sm backdrop-blur">
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('تقدير 2026')}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <h3 className="mb-2 font-display text-xl font-extrabold text-ocean-800">
                        {t(pkg.title)}
                      </h3>
                      <p className="mb-4 text-sm leading-relaxed text-ocean-500">
                        {t(pkg.summary)}
                      </p>
                      <div className="mb-4 flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                        <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {pkg.hospital}
                      </div>
                      <div className="mb-5 flex items-end justify-between gap-3 border-t border-line-soft pt-4">
                        <div>
                          <p className="text-[11px] font-bold text-ocean-500">
                            {t('تقدير تكلفة المستشفى')}
                          </p>
                          <p className="font-display text-2xl font-black text-emerald-700">
                            <span className="text-sm">{t('من')} </span>RM{' '}
                            {pkg.priceFrom.toLocaleString('en-US')}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-3 py-1.5 text-[11px] font-bold text-ocean-600">
                          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                          {t(pkg.duration)}
                        </span>
                      </div>
                      <ul className="mb-6 space-y-2 text-sm text-ocean-600">
                        {pkg.includes.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <CheckCircle2
                              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                              aria-hidden="true"
                            />
                            {t(item)}
                          </li>
                        ))}
                      </ul>
                      <a
                        href={packageLink(pkg.title)}
                        target="_blank"
                        rel="noopener"
                        className="mt-auto inline-flex items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 py-3 font-display text-sm font-bold text-white transition-colors hover:bg-ocean-800"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        {t('اطلبوا عرض سعر')}
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
            <p className="mx-auto mt-8 max-w-3xl rounded-2xl border border-gold-300 bg-gold-50/60 px-5 py-4 text-center text-xs leading-relaxed text-ocean-500">
              {t(
                'تنويه: الأسعار تقديرات منشورة من المستشفيات في 2026 وقد تتغير بحسب الحالة والطبيب ونوع الغرفة. لا تشمل هذه الأرقام تذاكر الطيران أو رسوم التأشيرة أو إقامة المرافقين.'
              )}
            </p>
          </div>
        </section>

        {/* ---------- Arabic companion ---------- */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 rounded-[2rem] bg-ocean-900 p-7 text-white md:p-10 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 font-display text-xs font-black text-gold-300">
                <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                {t('لغتنا العربية · خبرتنا الماليزية')}
              </p>
              <h2 className="mb-5 font-display text-3xl font-extrabold md:text-4xl">
                {t('مرافق شخصي يتحدث لغتكم — من أول اتصال إلى العودة')}
              </h2>
              <p className="mb-6 leading-relaxed text-sand-100/80">
                {t(
                  'لغتكم العربية هي لغتنا الأولى، والماليزية هي خبرتنا اليومية. لا وسطاء ولا مفاجآت: منسق واحد مسؤول عن ملفكم، يفهم الثقافة والطعام الحلال وأوقات الصلاة، ويعرف كيف يتعامل مع المستشفيات والأطباء هنا.'
                )}
              </p>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <Quote className="mb-2 h-5 w-5 text-gold-300" aria-hidden="true" />
                <p className="text-sm leading-relaxed text-sand-100/90">
                  {t(
                    'هدفنا أن تشعروا بالأمان كما لو أن أحد أفراد عائلتكم يستقبلكم في ماليزيا — بلغة تفهمونها وثقافة تحترم خصوصيتكم.'
                  )}
                </p>
              </div>
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-white/10">
              <Image
                src="/medical/companion.webp"
                alt={t('منسق عربي يشرح خطة العلاج لعائلة عربية في مستشفى ماليزي')}
                fill
                sizes="(min-width: 1024px) 480px, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        </section>

        {/* ---------- Hospitals ---------- */}
        <section id="hospitals" className="scroll-mt-24 border-y border-line-soft bg-sand-50">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="mb-3 inline-flex items-center gap-2 font-display text-sm font-bold text-emerald-700 before:inline-block before:h-0.5 before:w-7 before:bg-emerald-500">
                {t('المستشفيات')}
              </p>
              <h2 className="font-display text-3xl font-extrabold text-ocean-800 md:text-4xl">
                {t('مستشفيات مختارة في ماليزيا')}
              </h2>
              <p className="mt-4 leading-relaxed text-ocean-500">
                {t(
                  'نتعامل مع نخبة المستشفيات الخاصة المعتمدة دولياً في كوالالمبور وضواحيها — ونختار لكم الأنسب بحسب حالتكم وميزانيتكم.'
                )}
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {MEDICAL_HOSPITALS.map((hospital) => (
                <article
                  key={hospital.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-line-soft bg-white transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500 hover:shadow-xl"
                >
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <Image
                      src={hospital.image}
                      alt={t(hospital.imageAlt)}
                      fill
                      sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-display text-lg font-extrabold text-ocean-800">
                      {hospital.name}
                    </h3>
                    <p className="mt-1 text-xs font-bold text-emerald-700">{t(hospital.area)}</p>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-ocean-500">
                      {t(hospital.blurb)}
                    </p>
                    <ul className="mt-4 flex flex-wrap gap-1.5">
                      {hospital.stats.map((stat) => (
                        <li
                          key={stat}
                          className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700"
                        >
                          {t(stat)}
                        </li>
                      ))}
                    </ul>
                    <a
                      href={hospital.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-full border border-line px-4 py-2.5 font-display text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
                    >
                      {t('موقع المستشفى')}
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Process ---------- */}
        <section id="process" className="scroll-mt-24 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="mb-3 inline-flex items-center gap-2 font-display text-sm font-bold text-emerald-700 before:inline-block before:h-0.5 before:w-7 before:bg-emerald-500">
                {t('كيف نعمل')}
              </p>
              <h2 className="font-display text-3xl font-extrabold text-ocean-800 md:text-4xl">
                {t('رحلتكم خطوة بخطوة')}
              </h2>
            </div>
            <ol className="relative space-y-4 border-s-2 border-line-soft ps-6">
              {PROCESS.map((step, index) => (
                <li
                  key={step.title}
                  className="relative rounded-2xl border border-line-soft bg-white p-5"
                >
                  <span className="absolute -start-[2.6rem] top-5 flex h-9 w-9 items-center justify-center rounded-full bg-emerald-700 font-display text-sm font-black text-white shadow">
                    {index + 1}
                  </span>
                  <h3 className="mb-1 font-display font-bold text-ocean-800">{t(step.title)}</h3>
                  <p className="text-sm leading-relaxed text-ocean-500">{t(step.body)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- Why us ---------- */}
        <section className="border-y border-line-soft bg-emerald-50/50">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="mb-3 inline-flex items-center gap-2 font-display text-sm font-bold text-emerald-700 before:inline-block before:h-0.5 before:w-7 before:bg-emerald-500">
                {t('لماذا نحن')}
              </p>
              <h2 className="font-display text-3xl font-extrabold text-ocean-800 md:text-4xl">
                {t('لماذا الغرامة للسياحة العلاجية؟')}
              </h2>
              <p className="mt-4 leading-relaxed text-ocean-500">
                {t('تجربة موثوقة وسلسة تجمع بين الرعاية الطبية والضيافة العربية.')}
              </p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {REASONS.map((reason) => (
                <li
                  key={reason}
                  className="flex items-start gap-3 rounded-2xl border border-line-soft bg-white p-5 text-sm leading-relaxed text-ocean-600"
                >
                  <ShieldCheck
                    className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  {t(reason)}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- FAQ ---------- */}
        <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
          <h2 className="mb-2 text-center font-display text-3xl font-extrabold text-ocean-800 md:text-4xl">
            {t('أسئلة متكررة')}
          </h2>
          <p className="mb-8 text-center text-ocean-500">{t('كل ما تحتاجون معرفته قبل السفر.')}</p>
          <div className="divide-y divide-line-soft rounded-3xl border border-line-soft bg-white px-6 py-2">
            {FAQ.map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="flex cursor-pointer items-center justify-between gap-3 font-bold text-ocean-800 transition-colors hover:text-emerald-700 marker:content-none">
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

        {/* ---------- Contact ---------- */}
        <section
          id="contact"
          className="scroll-mt-24 bg-gradient-to-br from-ocean-900 via-ocean-800 to-ocean-900 text-white"
        >
          <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 lg:px-8">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 font-display text-xs font-black text-gold-300">
              <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
              {t('استشارة مجانية')}
            </p>
            <h2 className="mb-4 font-display text-3xl font-extrabold md:text-4xl">
              {t('ابدأوا رحلتكم العلاجية بخطوة واحدة')}
            </h2>
            <p className="mx-auto mb-8 max-w-2xl leading-relaxed text-sand-100/80">
              {t(
                'أرسلوا تقريركم الطبي أو حالتكم عبر واتساب، وسنعاود الاتصال بكم خلال ساعات بخطة واضحة تشمل المستشفى والتكلفة والإقامة.'
              )}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href={WHATSAPP_GENERAL}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-7 py-3.5 font-display font-bold text-ocean-900 transition-colors hover:bg-gold-500"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                {t('تواصل عبر واتساب')}
              </a>
              <a
                href={PHONE_TEL}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-6 py-3.5 font-display font-bold text-white transition-colors hover:bg-white/20"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span dir="ltr">{PHONE_DISPLAY}</span>
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-sand-100/80">
              <a
                href={`mailto:${MEDICAL_EMAILS.info}`}
                dir="ltr"
                className="inline-flex items-center gap-2 transition-colors hover:text-gold-300"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                {MEDICAL_EMAILS.info}
              </a>
              <a
                href={`mailto:${MEDICAL_EMAILS.sales}`}
                dir="ltr"
                className="inline-flex items-center gap-2 transition-colors hover:text-gold-300"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                {MEDICAL_EMAILS.sales}
              </a>
            </div>
          </div>
        </section>

        {/* ---------- Disclaimer ---------- */}
        <section className="bg-sand-50 py-8">
          <p className="mx-auto max-w-4xl px-4 text-center text-xs leading-relaxed text-ocean-500 sm:px-6">
            {t(
              'تنويه مهم: Al-Gharamah Medical Tourism منسّق سفر وخدمات مرضى وليس مقدم رعاية صحية. جميع القرارات الطبية والتكاليف النهائية تعود إلى المستشفى والطبيب المختص. الأسعار الواردة تقديرات منشورة من المستشفيات في 2026 وقد تتغير.'
            )}
          </p>
        </section>
      </main>
      <CorporateFooter />
    </>
  );
}
