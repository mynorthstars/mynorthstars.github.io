// Admin session helpers for the PUBLIC website ("admin mode").
//
// The admin session is an HttpOnly cookie set by /admin/login/ (the Worker
// verifies it on GET /api/admin/auth/me). Public pages only ever show editing
// controls after this module verifies the session – a forged `ns_admin_user`
// in localStorage never unlocks anything, and the Worker enforces every
// permission on the actual write.

export const SITE_ADMIN_API = (
  process.env.NEXT_PUBLIC_ADMIN_API || 'https://alyafie.my/api/admin'
).replace(/\/+$/, '');

export interface SiteAdminUser {
  id: string;
  email: string;
  role: string;
  business?: string;
  permissions?: string[];
  name?: string;
  photo?: string;
  profile_photo_url?: string;
}

// Legacy key from the bearer-token era; cleared on sign-out.
const LEGACY_TOKEN_KEY = 'ns_admin_token';
const USER_KEY = 'ns_admin_user';

/** Fired on window whenever the stored admin session changes or expires. */
export const SITE_ADMIN_EVENT = 'ns-admin-session-changed';

export type AdminEditKind = 'products' | 'orders' | 'ventures';

export interface AdminEditTarget {
  href: string;
  kind: AdminEditKind;
}

/** Arabic-rooted path with the `/en` or `/ms` locale prefix removed. */
export function normalisePublicPath(pathname: string): string {
  const path = (pathname || '/').split('?')[0]?.split('#')[0] || '/';
  const stripped = path.replace(/^\/(en|ms)(?=\/|$)/, '');
  return stripped || '/';
}

/**
 * The admin screen that edits the content of a public page, or null when the
 * page has no direct editor (so the admin bar never offers a dead-end link).
 */
export function adminEditTarget(pathname: string): AdminEditTarget | null {
  const path = normalisePublicPath(pathname);
  if (path === '/products' || path.startsWith('/products/')) {
    return { href: '/admin/products/', kind: 'products' };
  }
  if (path.startsWith('/ecommerce/order') || path.startsWith('/ecommerce/account')) {
    return { href: '/admin/orders/', kind: 'orders' };
  }
  if (path.startsWith('/ecommerce')) {
    return { href: '/admin/products/', kind: 'products' };
  }
  if (path.startsWith('/ventures')) {
    return { href: '/admin/ecommerce/#site-settings', kind: 'ventures' };
  }
  return null;
}

/** Super admins hold every permission; otherwise the explicit list wins. */
export function siteAdminCan(user: SiteAdminUser | null | undefined, permission: string): boolean {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  if (Array.isArray(user.permissions)) return user.permissions.includes(permission);
  return user.role === 'admin';
}

export function getCachedSiteAdminUser(): SiteAdminUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as SiteAdminUser) : null;
  } catch {
    return null;
  }
}

export function clearSiteAdminCache(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem('ns_admin_expires');
  } catch {
    /* storage unavailable */
  }
  try {
    window.dispatchEvent(new Event(SITE_ADMIN_EVENT));
  } catch {
    /* older environments */
  }
}

/** fetch() against the admin API using the HttpOnly session cookie, WITHOUT the login redirect. */
export async function siteAdminFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const isForm = typeof FormData !== 'undefined' && init.body instanceof FormData;
  if (init.body && !isForm && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(SITE_ADMIN_API + path, {
    credentials: 'include',
    ...init,
    headers
  });
  // An expired/revoked session drops the cached user and hides all admin
  // controls immediately (the hook listens for the event).
  if (res.status === 401) clearSiteAdminCache();
  return res;
}

/**
 * Validate the session with the server. Returns the live user (and its fresh
 * permission list) only when the HttpOnly cookie is genuine; a 401 clears the
 * cache. The cached user is only a hint that someone signed in on this
 * browser – visitors never trigger an API call.
 */
export async function verifySiteAdmin(): Promise<SiteAdminUser | null> {
  if (!getCachedSiteAdminUser()) return null;
  try {
    const res = await fetch(SITE_ADMIN_API + '/auth/me', { credentials: 'include' });
    if (res.status === 401) {
      clearSiteAdminCache();
      return null;
    }
    if (!res.ok) return null;
    const data = (await res.json()) as { user?: SiteAdminUser };
    const user = data && data.user ? data.user : null;
    if (user) {
      try {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      } catch {
        /* storage unavailable */
      }
    }
    return user;
  } catch {
    return null;
  }
}
