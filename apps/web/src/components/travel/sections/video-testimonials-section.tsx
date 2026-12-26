import { translate, type Locale } from '@northstars/i18n';

import { VIDEO_TESTIMONIALS } from '@/content/travel';
import { pick } from '@/content/travel';

/**
 * Owner-provided video testimonials (PENDING.md #7). Hidden while the list in
 * `content/travel/info.ts` is empty so the section never shows placeholders.
 */
export function VideoTestimonialsSection({ locale }: { locale: Locale }) {
  if (!VIDEO_TESTIMONIALS.length) return null;
  const t = (source: string) => translate(source, locale);

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <p className="mb-3 inline-flex items-center gap-2.5 font-display text-sm font-bold text-gold-600 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
          {t('آراء عملائنا')}
        </p>
        <h2 className="font-display text-3xl font-extrabold text-ocean-700 md:text-4xl">
          {t('تجارب عملائنا بالفيديو')}
        </h2>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {VIDEO_TESTIMONIALS.map((video, index) => (
          <figure
            key={index}
            className="overflow-hidden rounded-2xl border border-line-soft bg-white"
          >
            <div className="aspect-video">
              <iframe
                title={pick(video.name, locale)}
                src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}`}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
            <figcaption className="p-4">
              <p className="font-display font-bold text-ocean-700">{pick(video.name, locale)}</p>
              <p className="text-xs text-ocean-500">{pick(video.origin, locale)}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
