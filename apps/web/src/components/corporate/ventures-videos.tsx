'use client';

import { useEffect, useState } from 'react';

import { translate, type Locale } from '@northstars/i18n';

import { STORE_API } from '@/lib/store-api';

import { VideoEmbed } from './video-embed';

/**
 * Ventures videos from the admin (Store → Site settings, one URL per line).
 * Nothing renders until a link is configured; each plays on click.
 */
export function VenturesVideos({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const [videos, setVideos] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    fetch(STORE_API + '/api/site-config')
      .then((res) => (res.ok ? res.json() : null))
      .then((config: { venturesVideos?: string[] } | null) => {
        if (active && config && Array.isArray(config.venturesVideos)) {
          setVideos(config.venturesVideos);
        }
      })
      .catch(() => {
        /* offline – the section stays hidden */
      });
    return () => {
      active = false;
    };
  }, []);

  if (videos.length === 0) return null;

  return (
    <section className="rounded-2xl border border-emerald-100 bg-white p-7 md:p-8">
      <h2 className="mb-5 font-display text-2xl font-bold text-ocean-700">{t('فيديوهاتنا')}</h2>
      <div className="grid gap-6 sm:grid-cols-2">
        {videos.map((url) => (
          <VideoEmbed key={url} url={url} title={t('فيديوهاتنا')} />
        ))}
      </div>
    </section>
  );
}
