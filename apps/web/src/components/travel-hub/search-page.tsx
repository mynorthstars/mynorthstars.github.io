'use client';

import { Search } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import { localizePath } from '@northstars/i18n';

import {
  ARTICLES,
  ATTRACTIONS,
  CITIES,
  DESTINATIONS,
  HOTELS,
  MALLS,
  OFFERS,
  RESTAURANTS,
  pick,
  type L10n
} from '@/content/travel';

type Locale = 'ar' | 'en' | 'ms';

const UI: Record<Locale, Record<string, string>> = {
  ar: {
    title: 'ابحث في الوجهات والفنادق والمعالم',
    subtitle: 'اكتب اسم مدينة أو معلم أو فندق أو مقال للوصول السريع.',
    placeholder: 'مثال: لنكاوي، أبراج بتروناس، فندق…',
    all: 'الكل',
    destination: 'وجهات',
    city: 'مدن',
    hotel: 'فنادق',
    attraction: 'معالم',
    restaurant: 'مطاعم',
    mall: 'مولات',
    offer: 'عروض',
    article: 'مقالات',
    none: 'لا توجد نتائج مطابقة — جرّبوا كلمة أخرى أو تصفّحوا الوجهات.',
    viewAll: 'تصفّح كل الوجهات'
  },
  en: {
    title: 'Search destinations, hotels and places',
    subtitle: 'Type a city, attraction, hotel or article to jump straight there.',
    placeholder: 'e.g. Langkawi, Petronas Towers, hotel…',
    all: 'All',
    destination: 'Destinations',
    city: 'Cities',
    hotel: 'Hotels',
    attraction: 'Attractions',
    restaurant: 'Restaurants',
    mall: 'Malls',
    offer: 'Offers',
    article: 'Articles',
    none: 'No matches — try another word or browse the destinations.',
    viewAll: 'Browse all destinations'
  },
  ms: {
    title: 'Cari destinasi, hotel dan tempat',
    subtitle: 'Taip bandar, tarikan, hotel atau artikel untuk terus ke sana.',
    placeholder: 'cth. Langkawi, Menara Petronas, hotel…',
    all: 'Semua',
    destination: 'Destinasi',
    city: 'Bandar',
    hotel: 'Hotel',
    attraction: 'Tarikan',
    restaurant: 'Restoran',
    mall: 'Pusat beli-belah',
    offer: 'Tawaran',
    article: 'Artikel',
    none: 'Tiada padanan — cuba perkataan lain atau layari destinasi.',
    viewAll: 'Layari semua destinasi'
  }
};

interface SearchItem {
  kind:
    'destination' | 'city' | 'hotel' | 'attraction' | 'restaurant' | 'mall' | 'offer' | 'article';
  title: L10n;
  subtitle: L10n;
  href: string;
  image: string;
  haystack: string;
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

function hay(...values: (string | undefined)[]): string {
  return norm(values.filter(Boolean).join(' '));
}

const ITEMS: SearchItem[] = [
  ...DESTINATIONS.map((d) => ({
    kind: 'destination' as const,
    title: d.name,
    subtitle: d.tagline,
    href: `/destinations/${d.slug}/`,
    image: d.image,
    haystack: hay(
      d.name.ar,
      d.name.en,
      d.name.ms,
      d.tagline.ar,
      d.tagline.en,
      d.tagline.ms,
      d.intro.ar,
      d.intro.en,
      d.intro.ms
    )
  })),
  ...CITIES.map((c) => ({
    kind: 'city' as const,
    title: c.name,
    subtitle: c.tagline,
    href: `/destinations/${c.country}/${c.slug}/`,
    image: c.image,
    haystack: hay(
      c.name.ar,
      c.name.en,
      c.name.ms,
      c.tagline.ar,
      c.tagline.en,
      c.tagline.ms,
      c.intro.ar,
      c.intro.en,
      c.intro.ms
    )
  })),
  ...HOTELS.map((h) => ({
    kind: 'hotel' as const,
    title: h.name,
    subtitle: h.area,
    href: `/hotels/${h.slug}/`,
    image: h.image,
    haystack: hay(
      h.name.ar,
      h.name.en,
      h.name.ms,
      h.area.ar,
      h.area.en,
      h.area.ms,
      h.description.en
    )
  })),
  ...ATTRACTIONS.map((p) => ({
    kind: 'attraction' as const,
    title: p.name,
    subtitle: p.summary,
    href: `/places/${p.slug}/`,
    image: p.image,
    haystack: hay(
      p.name.ar,
      p.name.en,
      p.name.ms,
      p.summary.ar,
      p.summary.en,
      p.summary.ms,
      p.description.en
    )
  })),
  ...RESTAURANTS.map((p) => ({
    kind: 'restaurant' as const,
    title: p.name,
    subtitle: p.summary,
    href: `/places/${p.slug}/`,
    image: p.image,
    haystack: hay(p.name.ar, p.name.en, p.name.ms, p.summary.ar, p.summary.en, p.summary.ms)
  })),
  ...MALLS.map((p) => ({
    kind: 'mall' as const,
    title: p.name,
    subtitle: p.summary,
    href: `/places/${p.slug}/`,
    image: p.image,
    haystack: hay(p.name.ar, p.name.en, p.name.ms, p.summary.ar, p.summary.en, p.summary.ms)
  })),
  ...OFFERS.map((o) => ({
    kind: 'offer' as const,
    title: o.title,
    subtitle: o.description,
    href: `/offers/${o.country}/`,
    image: o.image,
    haystack: hay(
      o.title.ar,
      o.title.en,
      o.title.ms,
      o.description.ar,
      o.description.en,
      o.description.ms
    )
  })),
  ...ARTICLES.map((a) => ({
    kind: 'article' as const,
    title: a.title,
    subtitle: a.excerpt,
    href: `/blog/${a.slug}/`,
    image: a.cover,
    haystack: hay(a.title.ar, a.title.en, a.title.ms, a.excerpt.ar, a.excerpt.en, a.excerpt.ms)
  }))
];

const GROUPS: SearchItem['kind'][] = [
  'destination',
  'city',
  'attraction',
  'hotel',
  'restaurant',
  'mall',
  'offer',
  'article'
];

export function TravelSearchPage({ locale }: { locale: Locale }) {
  const L = UI[locale] ?? UI.ar;
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | SearchItem['kind']>('all');

  const results = useMemo(() => {
    const q = norm(query);
    return ITEMS.filter((item) => {
      if (kind !== 'all' && item.kind !== kind) return false;
      if (!q) return true;
      return q.split(' ').every((word) => item.haystack.includes(word));
    });
  }, [query, kind]);

  const shown = query.trim() ? results.slice(0, 60) : [];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="font-display text-3xl font-extrabold text-ocean-700 md:text-4xl">
          {L.title}
        </h1>
        <p className="mt-3 text-ocean-500">{L.subtitle}</p>
      </div>

      <div className="mx-auto mt-8 max-w-2xl">
        <label className="relative block">
          <span className="sr-only">{L.title}</span>
          <Search
            className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ocean-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={L.placeholder}
            autoFocus
            className="w-full rounded-full border border-line bg-white py-3.5 pe-4 ps-12 text-base text-ocean-700 shadow-soft focus:border-emerald-500 focus:outline-none"
          />
        </label>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {(['all', ...GROUPS] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setKind(g)}
              aria-pressed={kind === g}
              className={`rounded-full px-3.5 py-1.5 font-display text-xs font-bold transition-colors ${
                kind === g
                  ? 'bg-emerald-600 text-white'
                  : 'border border-line-soft bg-white text-ocean-600 hover:bg-sand-100'
              }`}
            >
              {g === 'all' ? L.all : L[g]}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-10 max-w-4xl">
        {!query.trim() ? (
          <p className="text-center text-sm text-ocean-500">
            <Link
              href={localizePath('/destinations/', locale)}
              className="font-bold text-emerald-700 underline"
            >
              {L.viewAll}
            </Link>
          </p>
        ) : shown.length === 0 ? (
          <p className="rounded-2xl bg-white p-8 text-center text-ocean-500">{L.none}</p>
        ) : (
          <ul className="space-y-3">
            {shown.map((item) => (
              <li key={item.kind + item.href + pick(item.title, locale)}>
                <Link
                  href={localizePath(item.href, locale)}
                  className="flex items-center gap-4 rounded-2xl border border-line-soft bg-white p-3 transition-colors hover:border-emerald-300 hover:bg-sand-50"
                >
                  <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl">
                    <Image src={item.image} alt="" fill sizes="80px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="mb-0.5 block text-xs font-bold text-gold-600">
                      {L[item.kind]}
                    </span>
                    <span className="block truncate font-display font-bold text-ocean-700">
                      {pick(item.title, locale)}
                    </span>
                    <span className="line-clamp-1 block text-sm text-ocean-500">
                      {pick(item.subtitle, locale)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
