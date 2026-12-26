// Shared types for the travel content hub (destinations, cities, POIs, hotels,
// offers, articles, practical info). Text is bundled in all three locales so
// pages render statically without touching the global dictionary.

export type ContentLocale = 'ar' | 'en' | 'ms';

export interface L10n {
  ar: string;
  en: string;
  ms: string;
}

export interface FaqItem {
  q: L10n;
  a: L10n;
}

export interface Destination {
  /** URL slug, e.g. "malaysia". */
  slug: string;
  name: L10n;
  tagline: L10n;
  intro: L10n;
  bestTime: L10n;
  gettingThere: L10n;
  currency: string;
  language: L10n;
  highlights: { title: L10n; body: L10n }[];
  faqs: FaqItem[];
  image: string;
  /** Bookable on our booking wizard today? */
  bookable: boolean;
  /** Approximate hotel / attraction counts for the destination grid. */
  hotels: number;
  places: number;
}

export interface City {
  slug: string;
  country: string;
  name: L10n;
  tagline: L10n;
  intro: L10n;
  bestTime: L10n;
  gettingThere: L10n;
  highlights: L10n[];
  faqs: FaqItem[];
  image: string;
  lat?: number;
  lng?: number;
}

export type PoiType = 'attraction' | 'restaurant' | 'mall';

export interface Poi {
  slug: string;
  type: PoiType;
  country: string;
  city: string;
  name: L10n;
  summary: L10n;
  description: L10n;
  address: L10n;
  hours?: L10n;
  price?: L10n;
  tip?: L10n;
  image: string;
  lat?: number;
  lng?: number;
  faqs?: FaqItem[];
  /** Destination package id that fits this place best (optional). */
  packageId?: string;
}

export interface HotelRoom {
  name: L10n;
  note: L10n;
}

export interface HotelNearby {
  type: string;
  name: L10n;
  distance: L10n;
}

export interface Hotel {
  slug: string;
  country: string;
  city: string;
  name: L10n;
  area: L10n;
  description: L10n;
  stars: number;
  rooms: HotelRoom[];
  nearby: HotelNearby[];
  image: string;
  lat?: number;
  lng?: number;
  bookingNote: L10n;
}

export interface ArticleSection {
  heading: L10n;
  body: L10n;
}

export interface Article {
  slug: string;
  title: L10n;
  excerpt: L10n;
  date: string;
  readingMinutes: number;
  cover: string;
  tag: L10n;
  sections: ArticleSection[];
  faqs?: FaqItem[];
}

export interface Offer {
  slug: string;
  country: string;
  title: L10n;
  nights: number;
  priceFrom: number;
  description: L10n;
  includes: L10n[];
  image: string;
  packageId?: string;
  badge?: L10n;
}

export interface InfoItem {
  title: L10n;
  body: L10n;
  link?: string;
  linkLabel?: L10n;
}

export interface InfoSection {
  slug: string;
  title: L10n;
  intro: L10n;
  items: InfoItem[];
}

export interface Credential {
  label: L10n;
  value: string;
  note: L10n;
  link?: string;
  linkLabel?: L10n;
}

export interface Branch {
  name: L10n;
  address: L10n;
  phone?: string;
  hours?: L10n;
  lat: number;
  lng: number;
}

export interface TermsSection {
  heading: L10n;
  body: L10n;
  bullets?: L10n[];
}

export interface VideoTestimonial {
  name: L10n;
  origin: L10n;
  youtubeId: string;
}

/** Pick the text for one locale (falls back to Arabic). */
export function pick(value: L10n, locale: ContentLocale): string {
  return value[locale] || value.ar;
}
