'use client';

import { useEffect } from 'react';

/**
 * Registers the staff-only service worker (scope: /admin/).
 * Mounted from the admin layout only – the public site never registers one.
 */
export function StaffPwa() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/staff-sw.js', { scope: '/admin/' }).catch(() => {
      /* Installability is optional – ignore registration failures. */
    });
  }, []);
  return null;
}
