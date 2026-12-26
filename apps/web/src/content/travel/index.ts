// Travel content hub – aggregate exports + lookups.
// Kept free of path-alias imports so scripts can import it directly.
import { ARTICLES, OFFERS } from './articles';
import { CITIES, DESTINATIONS } from './destinations';
import { ATTRACTIONS, HOTELS, MALLS, RESTAURANTS } from './places';

export * from './types';
export { ARTICLES, OFFERS } from './articles';
export { CITIES, DESTINATIONS } from './destinations';
export { ATTRACTIONS, HOTELS, MALLS, RESTAURANTS } from './places';
export * from './info';

export const ALL_POIS = [...ATTRACTIONS, ...RESTAURANTS, ...MALLS] as const;

export function getDestination(slug: string) {
  return DESTINATIONS.find((d) => d.slug === slug);
}

export function getCity(country: string, slug: string) {
  return CITIES.find((c) => c.country === country && c.slug === slug);
}

export function citiesByCountry(country: string) {
  return CITIES.filter((c) => c.country === country);
}

export function getPoi(slug: string) {
  return ALL_POIS.find((p) => p.slug === slug);
}

export function getHotel(slug: string) {
  return HOTELS.find((h) => h.slug === slug);
}

export function getArticle(slug: string) {
  return ARTICLES.find((a) => a.slug === slug);
}

export function getOffer(slug: string) {
  return OFFERS.find((o) => o.slug === slug);
}

export function getOffersByCountry(country: string) {
  return OFFERS.filter((o) => o.country === country);
}

export function hotelsByCity(city: string) {
  return HOTELS.filter((h) => h.city === city);
}

export function poisByCity(city: string, type?: 'attraction' | 'restaurant' | 'mall') {
  return ALL_POIS.filter((p) => p.city === city && (!type || p.type === type));
}

export function poisByCountry(country: string, type?: 'attraction' | 'restaurant' | 'mall') {
  return ALL_POIS.filter((p) => p.country === country && (!type || p.type === type));
}

export function hotelsByCountry(country: string) {
  return HOTELS.filter((h) => h.country === country);
}

/** Every travel content path (without locale prefix or trailing slash). */
export function allTravelContentPaths(): string[] {
  const paths = [
    'destinations',
    'offers',
    'blog',
    'travel-info',
    'booking-terms',
    'credentials',
    'search'
  ];
  for (const d of DESTINATIONS) {
    paths.push(`destinations/${d.slug}`);
    paths.push(`offers/${d.slug}`);
  }
  for (const c of CITIES) paths.push(`destinations/${c.country}/${c.slug}`);
  for (const p of ALL_POIS) paths.push(`places/${p.slug}`);
  for (const h of HOTELS) paths.push(`hotels/${h.slug}`);
  for (const a of ARTICLES) paths.push(`blog/${a.slug}`);
  return paths;
}
