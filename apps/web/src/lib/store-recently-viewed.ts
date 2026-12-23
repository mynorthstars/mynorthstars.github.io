'use client';

// Recently viewed products (localStorage, newest first). No account needed;
// safe for SSR because nothing is read during render.

import { useEffect, useState } from 'react';

const KEY = 'ns_store_recent';
const EVENT = 'ns-store-recent';
const MAX_ITEMS = 8;

export interface RecentProduct {
  slug: string;
  nameAr: string;
  nameEn: string;
  nameMs: string;
}

export function readRecentlyViewed(): RecentProduct[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed
          .filter((item) => item && typeof item.slug === 'string')
          .slice(0, MAX_ITEMS)
          .map((item) => ({
            slug: String(item.slug),
            nameAr: String(item.nameAr || ''),
            nameEn: String(item.nameEn || ''),
            nameMs: String(item.nameMs || '')
          }))
      : [];
  } catch {
    return [];
  }
}

/** Move one product to the front of the list (called on a detail page). */
export function recordRecentlyViewed(product: RecentProduct) {
  if (typeof window === 'undefined' || !product.slug) return;
  const rest = readRecentlyViewed().filter((item) => item.slug !== product.slug);
  window.localStorage.setItem(KEY, JSON.stringify([product, ...rest].slice(0, MAX_ITEMS)));
  window.dispatchEvent(new Event(EVENT));
}

export function useRecentlyViewed() {
  const [items, setItems] = useState<RecentProduct[]>([]);
  useEffect(() => {
    const sync = () => setItems(readRecentlyViewed());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return items;
}
