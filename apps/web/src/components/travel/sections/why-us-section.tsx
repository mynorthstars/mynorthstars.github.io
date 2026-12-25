import { Clock4, Landmark, UtensilsCrossed } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

const COMMITMENTS = [
  {
    icon: Landmark,
    title: 'قرب من المساجد',
    body: 'نختار الإقامات والمسارات القريبة من المساجد لتيسير أداء الصلوات في أوقاتها.'
  },
  {
    icon: UtensilsCrossed,
    title: 'مطاعم حلال منتقاة',
    body: 'قائمة مطاعم مدققة تجمع بين النكهات المحلية الأصيلة والشهادات الحلال الموثوقة.'
  },
  {
    icon: Clock4,
    title: 'مراعاة أوقات الصلاة',
    body: 'جداول الرحلات اليومية مصممة بمرونة حول أوقات الصلاة والاحتياجات الشخصية.'
  }
] as const;

export function WhyUsSection({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);

  return (
    <section id="why-us" className="relative scroll-mt-24 overflow-hidden bg-ocean-800 py-20">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, #f7941d 0, transparent 35%), radial-gradient(circle at 80% 60%, #29abe2 0, transparent 40%)'
        }}
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <p className="mb-3 inline-flex items-center gap-2.5 font-display text-sm font-bold text-gold-300 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
            {t('التزامنا تجاهكم')}
          </p>
          <h2 className="font-display text-3xl font-extrabold text-white md:text-4xl">
            {t('راحة قلبكم أولوية قصوى')}
          </h2>
          <p className="mt-4 leading-relaxed text-sand-100/80">
            {t(
              'نحرص في كل تفصيل من رحلتكم على مراعاة القيم والاحتياجات الدينية والثقافية بكل دقة واحترافية.'
            )}
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-3">
          {COMMITMENTS.map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              data-testid="commitment-card"
              className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center backdrop-blur"
            >
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-gold-400/15">
                <Icon className="h-8 w-8 text-gold-300" aria-hidden="true" />
              </div>
              <h3 className="mb-2 font-display text-lg font-bold text-white">{t(title)}</h3>
              <p className="text-sm leading-relaxed text-sand-100/80">{t(body)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
