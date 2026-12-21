import { BadgeCheck, Gem, Headset, Languages } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

const SERVICES = [
  {
    icon: Languages,
    title: 'مرشدون ناطقون بالعربية',
    body: 'فريق محلي متمرس يتحدث العربية بطلاقة ويعرف كل زاوية في ماليزيا ليجعل رحلتكم سلسة وواضحة.'
  },
  {
    icon: BadgeCheck,
    title: 'برامج معتمدة حلال',
    body: 'كل مطعم ووجهة في برامجنا مختارة بعناية لضمان توافقها التام مع المعايير الحلال.'
  },
  {
    icon: Headset,
    title: 'دعم VIP على مدار الساعة',
    body: 'فريقنا متاح 24/7 عبر الهاتف والواتساب لمساعدتكم في أي لحظة خلال رحلتكم.'
  },
  {
    icon: Gem,
    title: 'جولات فاخرة مخصصة',
    body: 'نصمم كل تفصيل حسب ذوقكم: الإقامة، المرشد، وسيلة التنقل، وحتى قائمة الطعام.'
  }
] as const;

export function ServicesSection({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);

  return (
    <section id="services" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto mb-14 max-w-2xl text-center">
        <p className="mb-3 inline-flex items-center gap-2.5 font-display text-sm font-bold text-gold-600 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
          {t('لماذا Northstar؟')}
        </p>
        <h2 className="font-display text-3xl font-extrabold text-ocean-700 md:text-4xl">
          {t('تجربة سفر مصممة حول راحتكم')}
        </h2>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {SERVICES.map(({ icon: Icon, title, body }) => (
          <div
            key={title}
            data-testid="service-card"
            className="rounded-2xl border border-emerald-50 bg-white p-7 shadow-sm transition-transform duration-300 hover:-translate-y-1.5"
          >
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-50">
              <Icon className="h-7 w-7 text-emerald-600" aria-hidden="true" />
            </div>
            <h3 className="mb-2 font-display text-lg font-bold text-ocean-700">{t(title)}</h3>
            <p className="text-sm leading-relaxed text-ocean-500">{t(body)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
