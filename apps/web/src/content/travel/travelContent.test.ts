import { describe, expect, it } from 'vitest';

import { resolveTravelContent } from '@/lib/travel-content-routes';

import {
  ALL_POIS,
  ARTICLES,
  CITIES,
  DESTINATIONS,
  HOTELS,
  OFFERS,
  PRACTICAL_INFO,
  allTravelContentPaths,
  getCity,
  getDestination,
  pick
} from './index';

describe('travel content hub', () => {
  it('has unique slugs everywhere', () => {
    const unique = (list: { slug: string }[]) =>
      new Set(list.map((x) => x.slug)).size === list.length;
    expect(unique([...DESTINATIONS])).toBe(true);
    expect(unique([...CITIES])).toBe(true);
    expect(unique([...ALL_POIS])).toBe(true);
    expect(unique([...HOTELS])).toBe(true);
    expect(unique([...ARTICLES])).toBe(true);
    expect(unique([...OFFERS])).toBe(true);
  });

  it('links cities, POIs, hotels and offers to real parents', () => {
    for (const city of CITIES) expect(getDestination(city.country), city.slug).toBeDefined();
    for (const poi of ALL_POIS) expect(getCity(poi.country, poi.city), poi.slug).toBeDefined();
    for (const hotel of HOTELS)
      expect(getCity(hotel.country, hotel.city), hotel.slug).toBeDefined();
    for (const offer of OFFERS) expect(getDestination(offer.country), offer.slug).toBeDefined();
  });

  it('ships all three locales for every destination and city', () => {
    for (const d of DESTINATIONS) {
      for (const loc of ['ar', 'en', 'ms'] as const)
        expect(pick(d.name, loc).length).toBeGreaterThan(1);
    }
    for (const c of CITIES) {
      for (const loc of ['ar', 'en', 'ms'] as const)
        expect(pick(c.name, loc).length).toBeGreaterThan(1);
    }
  });

  it('has destination best-time, getting-there and FAQ content', () => {
    for (const d of DESTINATIONS) {
      expect(pick(d.bestTime, 'en').length, d.slug).toBeGreaterThan(5);
      expect(pick(d.gettingThere, 'en').length, d.slug).toBeGreaterThan(5);
      expect(d.faqs.length, d.slug).toBeGreaterThan(0);
    }
  });

  it('resolves every content path in all three locales', () => {
    const paths = allTravelContentPaths();
    expect(paths).toContain('destinations');
    expect(paths).toContain('destinations/malaysia/kuala-lumpur');
    expect(paths).toContain('offers/malaysia');
    expect(paths).toContain('blog/best-time-to-visit-malaysia');
    expect(paths).toContain('hotels/impiana-klcc');
    expect(paths).toContain('places/petronas-twin-towers');
    expect(paths.length).toBeGreaterThan(100);
    for (const path of paths) {
      for (const locale of ['ar', 'en', 'ms'] as const) {
        const route = resolveTravelContent(path, locale);
        expect(route, `${path} (${locale})`).not.toBeNull();
        expect(route?.metadata.alternates?.canonical, path).toContain(
          locale === 'ar' ? `/${path}/` : `/${locale}/${path}/`
        );
      }
    }
  });

  it('returns null for unknown content paths', () => {
    expect(resolveTravelContent('destinations/atlantis', 'en')).toBeNull();
    expect(resolveTravelContent('hotels/not-a-hotel', 'en')).toBeNull();
    expect(resolveTravelContent('places/nowhere', 'en')).toBeNull();
  });

  it('emits FAQPage JSON-LD when a destination has FAQs', () => {
    const route = resolveTravelContent('destinations/malaysia', 'en');
    const graph = (route?.jsonLd['@graph'] ?? []) as { '@type': string }[];
    expect(graph.some((node) => node['@type'] === 'FAQPage')).toBe(true);
    expect(graph.some((node) => node['@type'] === 'BreadcrumbList')).toBe(true);
  });

  it('includes practical traveller information sections', () => {
    const slugs = PRACTICAL_INFO.map((s) => s.slug);
    expect(slugs).toEqual(
      expect.arrayContaining(['transport', 'airlines', 'embassies', 'phone-numbers', 'events'])
    );
  });
});
