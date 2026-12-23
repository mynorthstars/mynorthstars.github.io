'use client';

// Saved items ("wishlist"): product/variant ids in localStorage, shared by the
// store cards and the saved-items view. No account needed; safe for SSR.

import { useEffect, useState } from 'react';

const KEY = 'ns_store_wishlist';
const EVENT = 'ns-store-wishlist';
const MAX_ITEMS = 100;

export function readWishlist(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((id) => typeof id === 'string').slice(0, MAX_ITEMS)
      : [];
  } catch {
    return [];
  }
}

function writeWishlist(ids: string[]) {
  window.localStorage.setItem(KEY, JSON.stringify(ids));
  window.dispatchEvent(new Event(EVENT));
}

/** Add or remove one id (the card heart button). */
export function toggleWishlist(id: string) {
  const ids = readWishlist();
  writeWishlist(ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]);
}

export function useStoreWishlist() {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setIds(readWishlist());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return {
    ids,
    count: ids.length,
    has: (id: string) => ids.includes(id),
    toggle: toggleWishlist
  };
}
