'use client';

import { useCallback, useEffect, useState } from 'react';

import {
  getCachedSiteAdminUser,
  SITE_ADMIN_EVENT,
  siteAdminCan,
  verifySiteAdmin,
  type SiteAdminUser
} from '@/lib/site-admin';

export interface SiteAdminState {
  user: SiteAdminUser | null;
  /** True once the token check has completed (so controls never flash for visitors). */
  ready: boolean;
  can: (permission: string) => boolean;
}

/**
 * The signed-in admin for public pages. Always verifies the stored token with
 * the API before returning a user – controls only appear for a real session.
 */
export function useSiteAdmin(): SiteAdminState {
  const [user, setUser] = useState<SiteAdminUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      // No cached admin user means this visitor never signed in – skip the
      // /auth/me call entirely.
      if (!getCachedSiteAdminUser()) {
        if (!cancelled) {
          setUser(null);
          setReady(true);
        }
        return;
      }
      const verified = await verifySiteAdmin();
      if (!cancelled) {
        setUser(verified);
        setReady(true);
      }
    };
    void check();

    // Logging in/out in the admin tab (or another public tab) updates the
    // controls without a reload. 401 responses fire the custom event.
    const onStorage = (event: Event) => {
      if (event.type === 'storage') {
        const key = (event as StorageEvent).key;
        if (key !== 'ns_admin_token' && key !== 'ns_admin_user') return;
      }
      void check();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(SITE_ADMIN_EVENT, onStorage);
    return () => {
      cancelled = true;
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(SITE_ADMIN_EVENT, onStorage);
    };
  }, []);

  const can = useCallback((permission: string) => siteAdminCan(user, permission), [user]);
  return { user, ready, can };
}
