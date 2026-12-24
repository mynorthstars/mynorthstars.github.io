'use client';

// The store cart: a small localStorage-backed list shared by every store
// component on the page. The server re-prices and re-validates everything at
// checkout, so this is only the shopping convenience, never the source of truth.

import { useEffect, useState } from 'react';

import { trackEvent } from '@/lib/analytics';

export interface CartLine {
  variantId: string;
  /** Arabic display name (translated through the dictionary when rendered). */
  name: string;
  priceMyr: number;
  quantity: number;
}

const KEY = 'ns_store_cart';
const EVENT = 'ns-store-cart';
const MAX_LINES = 20;
const MAX_QUANTITY = 10;

// When localStorage is unavailable (Safari private mode, quota, policy) the
// cart keeps working from memory for the rest of the visit instead of losing
// the item the buyer just added.
let storageBroken = false;
let memoryCart: CartLine[] = [];

function read(): CartLine[] {
  if (typeof window === 'undefined') return [];
  if (storageBroken) return memoryCart;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((line) => line && typeof line.variantId === 'string' && Number(line.quantity) > 0)
      .slice(0, MAX_LINES)
      .map((line) => ({
        variantId: String(line.variantId),
        name: String(line.name || ''),
        priceMyr: Number(line.priceMyr) || 0,
        quantity: Math.min(Math.max(parseInt(line.quantity, 10) || 1, 1), MAX_QUANTITY)
      }));
  } catch {
    storageBroken = true;
    return memoryCart;
  }
}

function write(lines: CartLine[]) {
  // Storage can throw (quota, Safari private mode, policy). The cart must keep
  // working in memory instead of crashing the click handler.
  memoryCart = lines;
  if (!storageBroken) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {
      storageBroken = true;
    }
  }
  window.dispatchEvent(new Event(EVENT));
}

export function addToCart(line: Omit<CartLine, 'quantity'>, quantity = 1) {
  const lines = read();
  const existing = lines.find((l) => l.variantId === line.variantId);
  if (existing) {
    existing.quantity = Math.min(existing.quantity + quantity, MAX_QUANTITY);
  } else if (lines.length < MAX_LINES) {
    lines.push({ ...line, quantity: Math.min(Math.max(quantity, 1), MAX_QUANTITY) });
  }
  write(lines);
  trackEvent('add_to_cart', {
    item_id: line.variantId,
    item_name: line.name,
    category: 'store',
    value: line.priceMyr * quantity,
    currency: 'MYR',
    quantity
  });
}

export function setCartQuantity(variantId: string, quantity: number) {
  const lines = read().map((line) =>
    line.variantId === variantId
      ? { ...line, quantity: Math.min(Math.max(quantity, 0), MAX_QUANTITY) }
      : line
  );
  write(lines.filter((line) => line.quantity > 0));
}

export function removeFromCart(variantId: string) {
  const line = read().find((l) => l.variantId === variantId);
  write(read().filter((l) => l.variantId !== variantId));
  if (line) {
    trackEvent('remove_from_cart', {
      item_id: variantId,
      item_name: line.name,
      category: 'store',
      value: line.priceMyr * line.quantity,
      currency: 'MYR'
    });
  }
}

export function clearCart() {
  write([]);
}

/** Reactive cart: lines, totals and the mutators, kept in sync across tabs. */
export function useStoreCart() {
  const [lines, setLines] = useState<CartLine[]>([]);

  useEffect(() => {
    const sync = () => setLines(read());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const subtotalMyr = lines.reduce((sum, line) => sum + line.priceMyr * line.quantity, 0);
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  return {
    lines,
    subtotalMyr,
    count,
    add: addToCart,
    setQuantity: setCartQuantity,
    remove: removeFromCart,
    clear: clearCart
  };
}
