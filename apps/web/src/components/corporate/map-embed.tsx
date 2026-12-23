import { MapPin, Navigation } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

/**
 * Keyless OpenStreetMap embed (ODbL data) – no map library or API key needed,
 * which keeps the static export dependency-free. Coordinates come from the
 * business config file, so the owner only edits numbers.
 */
export function MapEmbed({
  latitude,
  longitude,
  label,
  locale,
  zoom = 15
}: {
  latitude: number;
  longitude: number;
  label: string;
  locale: Locale;
  zoom?: number;
}) {
  const t = (source: string) => translate(source, locale);
  const delta = 0.01;
  const bbox = [
    longitude - delta,
    latitude - delta / 2,
    longitude + delta,
    latitude + delta / 2
  ].join(',');
  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-100 bg-white">
      <iframe
        title={label}
        src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude},${longitude}`}
        className="h-64 w-full"
        loading="lazy"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
        <span className="inline-flex items-center gap-1.5 font-bold text-ocean-600">
          <MapPin className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          {label}
        </span>
        <span className="flex items-center gap-3">
          <a
            href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=${zoom}/${latitude}/${longitude}`}
            target="_blank"
            rel="noopener"
            className="font-bold text-emerald-700 hover:underline"
          >
            {t('افتحوا الخريطة')}
          </a>
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1 font-bold text-ocean-600 hover:underline"
          >
            <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
            {t('الاتجاهات')}
          </a>
        </span>
      </div>
    </div>
  );
}
