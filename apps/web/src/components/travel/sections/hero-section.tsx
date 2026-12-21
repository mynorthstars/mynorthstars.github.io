import { PlayCircle, Search, ShieldCheck, Star, Users } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

import { SearchWidget } from '../search-widget';

const TRUST = [
  { icon: ShieldCheck, label: 'رحلات معتمدة حلال 100%' },
  { icon: Star, label: 'مرشدون ناطقون بالعربية' },
  { icon: Users, label: 'مكتب في كوالالمبور (KLCC)' }
] as const;

export function HeroSection({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);

  return (
    <section
      className="relative text-white"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(13,18,48,0.60) 0%, rgba(13,18,48,0.78) 55%, rgba(13,18,48,0.94) 100%), url('/travel/hero-kl.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      <div className="mx-auto max-w-7xl px-4 pt-16 pb-28 sm:px-6 md:pt-24 md:pb-36 lg:px-8">
        <div className="max-w-3xl">
          <p className="mb-5 flex items-center gap-2.5 font-display text-sm font-bold tracking-wide text-gold-300 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
            {t('وجهتكم القادمة تبدأ من هنا')}
          </p>
          <h1 className="mb-7 font-display text-4xl font-black sm:text-5xl md:text-6xl">
            {t('اكتشفوا العالم مع نورث ستار:')}
            <br />
            <span className="text-gold-300">{t('رحلات فاخرة')}</span> {t('بلا حدود')}
          </h1>
          <p className="mb-10 max-w-2xl text-lg leading-relaxed text-sand-100/90 md:text-xl">
            {t(
              'من أبراج كوالالمبور وجزر لنكاوي إلى تايلاند وإندونيسيا وسنغافورة وتركيا — نصمم للمسافر العربي رحلات مخصصة بمراعاة كاملة لثقافتكم واحتياجاتكم، مع مرشدين ناطقين بالعربية وبرامج معتمدة حلال.'
            )}
          </p>
          <div className="flex flex-wrap gap-4">
            <a
              href="#search-widget"
              className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-7 py-4 font-display text-lg font-bold text-ocean-900 shadow-gold transition-colors hover:bg-gold-500"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
              {t('ابحث عن رحلتك')}
            </a>
            <a
              href="#packages"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-7 py-4 font-display text-lg font-bold backdrop-blur transition-colors hover:bg-white/20"
            >
              <PlayCircle className="h-5 w-5" aria-hidden="true" />
              {t('استعرض الباقات')}
            </a>
          </div>

          <ul className="mt-12 flex list-none flex-wrap items-center gap-x-8 gap-y-3 text-sm text-sand-100/80">
            {TRUST.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2">
                <Icon className="h-5 w-5 text-gold-300" aria-hidden="true" />
                {t(label)}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div
        id="search-widget"
        className="relative z-10 mx-auto -mb-16 max-w-6xl px-4 sm:px-6 md:-mb-20 lg:px-8"
      >
        <SearchWidget locale={locale} />
      </div>
    </section>
  );
}
