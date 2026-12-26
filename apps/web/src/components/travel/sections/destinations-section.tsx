import { ArrowLeft } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { localizePath, translate, type Locale } from '@northstars/i18n';

const DESTINATIONS = [
  {
    image: '/travel/dest-kl.jpg',
    alt: 'أفق مدينة كوالالمبور وبرجا بتروناس التوأمان',
    title: 'كوالالمبور',
    body: 'صخب المدينة، التسوق الفاخر، وأبراج بتروناس الشهيرة في قلب العاصمة.',
    badge: 'الأكثر طلبًا',
    badgeClass: 'bg-gold-400 text-ocean-900',
    href: '/destinations/malaysia/kuala-lumpur/'
  },
  {
    image: '/travel/dest-langkawi.jpg',
    alt: 'شواطئ جزيرة لنكاوي الفيروزية',
    title: 'لنكاوي',
    body: 'جزيرة الشواطئ الفيروزية والمنتجعات الفاخرة المطلة على البحر.',
    badge: 'مثالي لشهر العسل',
    badgeClass: 'bg-white/90 text-ocean-800',
    href: '/destinations/malaysia/langkawi/'
  },
  {
    image: '/travel/dest-penang.jpg',
    alt: 'شوارع جورج تاون التاريخية في بينانج',
    title: 'بينانج',
    body: 'جورج تاون التاريخية، فن الشوارع، وأشهر المأكولات المحلية الحلال.',
    badge: 'تراث وثقافة',
    badgeClass: 'bg-white/90 text-ocean-800',
    href: '/destinations/malaysia/penang/'
  },
  {
    image: '/travel/dest-borneo.jpg',
    alt: 'غابات بورنيو المطيرة الاستوائية',
    title: 'بورنيو',
    body: 'غابات مطيرة عمرها ملايين السنين، وحياة برية نادرة كإنسان الغاب.',
    badge: 'مغامرة طبيعية',
    badgeClass: 'bg-white/90 text-ocean-800',
    href: '/destinations/malaysia/kota-kinabalu/'
  }
];

export function DestinationsSection({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);

  return (
    <section id="destinations" className="scroll-mt-24 bg-ocean-900 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-xl">
            <p className="mb-3 flex items-center gap-2.5 font-display text-sm font-bold text-gold-300 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
              {t('وجهات مميزة')}
            </p>
            <h2 className="font-display text-3xl font-extrabold text-white md:text-4xl">
              {t('اختاروا وجهتكم القادمة')}
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-sand-100/80">
            {t('من ناطحات السحاب إلى الجزر النائية، كل وجهة تحمل قصة مختلفة بانتظاركم.')}
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {DESTINATIONS.map((destination) => (
            <article
              key={destination.title}
              data-testid="destination-card"
              className="group overflow-hidden rounded-2xl bg-white shadow-soft transition-transform duration-300 hover:-translate-y-1.5"
            >
              <div className="relative h-52 overflow-hidden">
                <Image
                  src={destination.image}
                  alt={t(destination.alt)}
                  fill
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <span
                  className={
                    'absolute start-3 top-3 rounded-full px-3 py-1 font-display text-xs font-bold shadow ' +
                    destination.badgeClass
                  }
                >
                  {t(destination.badge)}
                </span>
              </div>
              <div className="p-5">
                <h3 className="mb-1 font-display text-lg font-bold text-ocean-700">
                  {t(destination.title)}
                </h3>
                <p className="mb-4 text-sm leading-relaxed text-ocean-500">{t(destination.body)}</p>
                <Link
                  href={localizePath(destination.href, locale)}
                  className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-emerald-600 hover:text-emerald-800"
                >
                  {t('اكتشف الوجهة')} <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link
            href={localizePath('/destinations/', locale)}
            className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-white/10"
          >
            {t('جميع الوجهات')} <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
