'use client';

import { CloudSun, Droplet, Wind } from 'lucide-react';
import { useEffect, useState } from 'react';

type Locale = 'ar' | 'en' | 'ms';

interface WeatherWidgetProps {
  lat: number;
  lng: number;
  locale: Locale;
  label?: string;
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    weather_code?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
  };
  daily?: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
  };
  timezone?: string;
}

const LABELS: Record<Locale, Record<string, string>> = {
  ar: {
    weather: 'حالة الطقس الآن',
    time: 'الوقت المحلي',
    humidity: 'الرطوبة',
    wind: 'الرياح',
    loading: 'جارٍ تحميل الطقس…',
    unavailable: 'الطقس غير متاح حاليًا',
    today: 'اليوم',
    tomorrow: 'غدًا',
    dayAfter: 'بعد غد'
  },
  en: {
    weather: 'Current weather',
    time: 'Local time',
    humidity: 'Humidity',
    wind: 'Wind',
    loading: 'Loading weather…',
    unavailable: 'Weather is unavailable right now',
    today: 'Today',
    tomorrow: 'Tomorrow',
    dayAfter: 'Day after'
  },
  ms: {
    weather: 'Cuaca semasa',
    time: 'Waktu tempatan',
    humidity: 'Kelembapan',
    wind: 'Angin',
    loading: 'Memuatkan cuaca…',
    unavailable: 'Cuaca tidak tersedia buat masa ini',
    today: 'Hari ini',
    tomorrow: 'Esok',
    dayAfter: 'Lusa'
  }
};

const WEATHER_WORDS = {
  clear: { ar: 'صافٍ', en: 'Clear', ms: 'Cerah' },
  partly: { ar: 'غائم جزئيًا', en: 'Partly cloudy', ms: 'Sebahagian berawan' },
  cloudy: { ar: 'غائم', en: 'Cloudy', ms: 'Berawan' },
  fog: { ar: 'ضباب', en: 'Fog', ms: 'Kabut' },
  rain: { ar: 'مطر', en: 'Rain', ms: 'Hujan' },
  storm: { ar: 'عاصفة رعدية', en: 'Thunderstorm', ms: 'Ribut petir' },
  snow: { ar: 'ثلج', en: 'Snow', ms: 'Salji' }
} satisfies Record<string, Record<Locale, string>>;

type WeatherKey = keyof typeof WEATHER_WORDS;

function conditionLabel(code: number | undefined, locale: Locale): string {
  const W = WEATHER_WORDS;
  if (code === undefined) return '—';
  let key: WeatherKey;
  if (code === 0) key = 'clear';
  else if (code <= 2) key = 'partly';
  else if (code <= 3 || code === 45 || code === 48) key = code <= 3 ? 'cloudy' : 'fog';
  else if (code >= 51 && code <= 67) key = 'rain';
  else if (code >= 71 && code <= 77) key = 'snow';
  else if (code >= 80 && code <= 82) key = 'rain';
  else if (code >= 95) key = 'storm';
  else key = 'cloudy';
  return W[key][locale];
}

export function WeatherWidget({ lat, lng, locale, label }: WeatherWidgetProps) {
  const [data, setData] = useState<OpenMeteoResponse | null>(null);
  const [error, setError] = useState(false);
  const [now, setNow] = useState<string>('');
  const t = LABELS[locale] ?? LABELS.ar;

  useEffect(() => {
    let active = true;
    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=' +
      encodeURIComponent(lat) +
      '&longitude=' +
      encodeURIComponent(lng) +
      '&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m' +
      '&daily=temperature_2m_max,temperature_2m_min&forecast_days=3&timezone=auto';
    fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('weather'))))
      .then((json: OpenMeteoResponse) => {
        if (active) setData(json);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [lat, lng]);

  useEffect(() => {
    if (!data) return;
    const tick = () => {
      try {
        const timeZone = data.timezone || undefined;
        setNow(
          new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA' : locale === 'ms' ? 'ms-MY' : 'en-MY', {
            hour: '2-digit',
            minute: '2-digit',
            timeZone,
            hour12: false
          }).format(new Date())
        );
      } catch {
        setNow('');
      }
    };
    tick();
    const timer = setInterval(tick, 30_000);
    return () => clearInterval(timer);
  }, [data, locale]);

  const current = data?.current;
  const daily = data?.daily;
  const days = [t.today, t.tomorrow, t.dayAfter];

  return (
    <div className="rounded-2xl border border-line-soft bg-white p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-display text-sm font-bold text-ocean-700">
          <CloudSun className="h-4 w-4 text-gold-500" aria-hidden="true" />
          {t.weather}
          {label ? <span className="font-normal text-ocean-500">· {label}</span> : null}
        </p>
        {now ? (
          <span className="text-xs font-semibold text-ocean-500" dir="ltr">
            {t.time} {now}
          </span>
        ) : null}
      </div>

      {error ? (
        <p className="text-sm text-ocean-500">{t.unavailable}</p>
      ) : !data ? (
        <p className="text-sm text-ocean-500">{t.loading}</p>
      ) : (
        <>
          <div className="flex items-end gap-4">
            <p className="font-display text-4xl font-extrabold text-ocean-700" dir="ltr">
              {Math.round(current?.temperature_2m ?? 0)}°C
            </p>
            <div className="pb-1 text-sm text-ocean-500">
              <p className="font-semibold text-ocean-600">
                {conditionLabel(current?.weather_code, locale)}
              </p>
              <p className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1">
                  <Droplet className="h-3 w-3" aria-hidden="true" />
                  {Math.round(current?.relative_humidity_2m ?? 0)}% {t.humidity}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Wind className="h-3 w-3" aria-hidden="true" />
                  {Math.round(current?.wind_speed_10m ?? 0)} km/h
                </span>
              </p>
            </div>
          </div>
          {daily?.time?.length ? (
            <ul className="mt-4 grid grid-cols-3 gap-2 text-center text-xs text-ocean-500">
              {daily.time.slice(0, 3).map((_, i) => (
                <li key={i} className="rounded-xl bg-sand-50 px-2 py-2">
                  <p className="font-semibold text-ocean-600">{days[i]}</p>
                  <p className="mt-1" dir="ltr">
                    {Math.round(daily.temperature_2m_max?.[i] ?? 0)}° /{' '}
                    {Math.round(daily.temperature_2m_min?.[i] ?? 0)}°
                  </p>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      )}
    </div>
  );
}
