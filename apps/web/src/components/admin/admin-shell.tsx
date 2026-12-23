'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Box,
  Bot,
  FileText,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessagesSquare,
  Monitor,
  Moon,
  ScrollText,
  Sun,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  UserCircle,
  Users,
  Users2
} from 'lucide-react';

/** Base URL of the admin API on the Cloudflare Worker (override for local/preview). */
export const ADMIN_API = process.env.NEXT_PUBLIC_ADMIN_API || 'https://northstars.my/api/admin';

export type AdminLang = 'ar' | 'en';

export interface AdminUser {
  id: string;
  email: string;
  role: string;
  business?: string;
  permissions?: string[];
}

/**
 * True when the signed-in user holds a permission. Super admins hold all of
 * them. Sessions cached before the permission system fall back to their role.
 */
export function can(user: AdminUser | null, permission: string): boolean {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  if (Array.isArray(user.permissions)) return user.permissions.includes(permission);
  return user.role === 'admin';
}

export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('ns_admin_token');
}

export function getStoredAdminUser(): AdminUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('ns_admin_user');
    return raw ? (JSON.parse(raw) as AdminUser) : null;
  } catch {
    return null;
  }
}

export function clearAdminSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('ns_admin_token');
  localStorage.removeItem('ns_admin_user');
}

/** fetch() against the admin API with the session token attached. */
export async function adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = getAdminToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const res = await fetch(ADMIN_API + path, { ...init, headers });
  // One place handles expired sessions: clear locally and bounce to login.
  if (res.status === 401 && token && typeof window !== 'undefined') {
    clearAdminSession();
    if (!window.location.pathname.startsWith('/admin/login')) {
      window.location.replace('/admin/login/');
    }
  }
  return res;
}

/** Invalidate the session server-side, then locally. */
export async function adminLogout(): Promise<void> {
  try {
    await adminFetch('/auth/logout', { method: 'POST' });
  } catch {
    /* offline – still clear locally */
  } finally {
    clearAdminSession();
  }
}

/** Persisted AR/EN language for admin pages. */
export function useAdminLang(): [AdminLang, (lang: AdminLang) => void] {
  const [lang, setLang] = useState<AdminLang>('ar');
  useEffect(() => {
    const stored = localStorage.getItem('ns_admin_lang');
    if (stored === 'ar' || stored === 'en') setLang(stored);
  }, []);
  const change = (next: AdminLang) => {
    setLang(next);
    localStorage.setItem('ns_admin_lang', next);
  };
  return [lang, change];
}

/** Redirect to the login page when there is no admin session. */
export function useRequireAdmin(): AdminUser | null {
  const router = useRouter();
  const [user, setUser] = useState<AdminUser | null>(null);
  useEffect(() => {
    if (!getAdminToken()) {
      router.replace('/admin/login/');
      return;
    }
    const stored = getStoredAdminUser();
    if (stored) {
      setUser(stored);
      return;
    }
    // Token exists but the cached user is missing – hydrate it from the API.
    // Retry once on transient failures, then fall back to the login page so
    // the page can never sit in a permanent loading state.
    let cancelled = false;
    const hydrate = async (attempt = 0): Promise<void> => {
      try {
        const res = await adminFetch('/auth/me');
        if (res.status === 401) {
          clearAdminSession();
          router.replace('/admin/login/');
          return;
        }
        if (!res.ok) throw new Error('me');
        const data = await res.json();
        if (cancelled || !data?.user) return;
        localStorage.setItem('ns_admin_user', JSON.stringify(data.user));
        setUser(data.user);
      } catch {
        if (cancelled) return;
        if (attempt < 1) {
          setTimeout(() => void hydrate(attempt + 1), 2000);
          return;
        }
        router.replace('/admin/login/');
      }
    };
    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [router]);
  return user;
}

const NAV = [
  {
    href: '/admin/dashboard/',
    labelAr: 'لوحة التحكم',
    labelEn: 'Dashboard',
    icon: LayoutDashboard
  },
  { href: '/admin/orders/', labelAr: 'الطلبات', labelEn: 'Orders', icon: ShoppingCart },
  { href: '/admin/assistant/', labelAr: 'المساعد', labelEn: 'Assistant', icon: Bot },
  { href: '/admin/customers/', labelAr: 'العملاء', labelEn: 'Customers', icon: Users2 },
  { href: '/admin/chat/', labelAr: 'محادثات الفريق', labelEn: 'Team chat', icon: MessagesSquare },
  { href: '/admin/inquiries/', labelAr: 'الاستفسارات', labelEn: 'Inquiries', icon: Inbox },
  { href: '/admin/reports/', labelAr: 'التقارير', labelEn: 'Reports', icon: FileText },
  { href: '/admin/stock/', labelAr: 'المخزون', labelEn: 'Stock', icon: Box },
  { href: '/admin/products/', labelAr: 'المنتجات', labelEn: 'Products', icon: ShoppingBag },
  { href: '/admin/ecommerce/', labelAr: 'المتجر', labelEn: 'Store', icon: Store },
  { href: '/admin/users/', labelAr: 'المستخدمون', labelEn: 'Users', icon: Users },
  { href: '/admin/audit/', labelAr: 'سجل التدقيق', labelEn: 'Audit', icon: ScrollText },
  { href: '/admin/sessions/', labelAr: 'الجلسات', labelEn: 'Sessions', icon: Monitor },
  { href: '/admin/profile/', labelAr: 'ملفي', labelEn: 'Profile', icon: UserCircle }
];

/**
 * Common admin page chrome: top bar with title, language toggle, logout,
 * and a navigation row between all admin sections.
 */
export function AdminShell({
  title,
  icon: Icon,
  lang,
  onLangChange,
  onLogout,
  children
}: {
  title: string;
  icon: React.ElementType;
  lang: AdminLang;
  onLangChange: (lang: AdminLang) => void;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || '';
  const router = useRouter();
  const t = (ar: string, en: string) => (lang === 'ar' ? ar : en);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [expiresAt, setExpiresAt] = useState('');
  const [now, setNow] = useState(0);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    if (localStorage.getItem('ns_admin_theme') === 'dark') setTheme('dark');
  }, []);

  // Session expiry warning (token TTL is 24h; warn in the last 15 minutes).
  useEffect(() => {
    setExpiresAt(localStorage.getItem('ns_admin_expires') || '');
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const minutesLeft = expiresAt ? Math.floor((new Date(expiresAt).getTime() - now) / 60000) : null;
  const showExpiryWarning = minutesLeft !== null && minutesLeft <= 15;

  const extendSession = async () => {
    try {
      const res = await adminFetch('/auth/refresh', { method: 'POST' });
      if (!res.ok) {
        router.replace('/admin/login/');
        return;
      }
      const data = await res.json();
      localStorage.setItem('ns_admin_expires', data.expires_at || '');
      setExpiresAt(data.expires_at || '');
      setNow(Date.now());
    } catch {
      /* network error – the warning stays, the user can retry */
    }
  };

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('ns_admin_theme', next);
  };

  return (
    <main className={`min-h-screen bg-sand-100 pb-12 ${theme === 'dark' ? 'admin-dark' : ''}`}>
      <a
        href="#admin-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:start-2 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-ocean-800 focus:shadow"
      >
        {t('تخطي إلى المحتوى', 'Skip to content')}
      </a>
      <header className="bg-ocean-900 text-sand-100 px-4 sm:px-6 lg:px-8 py-4 sticky top-0 z-50 print:hidden">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="font-display font-bold text-lg text-sand-100">{title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label={t('الوضع الليلي', 'Toggle dark mode')}
              aria-pressed={theme === 'dark'}
              className="p-2 rounded-lg border border-emerald-200 bg-white text-ocean-600 hover:bg-emerald-50 transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              onClick={() => onLangChange('ar')}
              className={`px-3 py-1.5 rounded font-bold text-sm border transition-colors ${
                lang === 'ar'
                  ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                  : 'bg-white text-ocean-600 border-emerald-200'
              }`}
            >
              AR
            </button>
            <button
              onClick={() => onLangChange('en')}
              className={`px-3 py-1.5 rounded font-bold text-sm border transition-colors ${
                lang === 'en'
                  ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                  : 'bg-white text-ocean-600 border-emerald-200'
              }`}
            >
              EN
            </button>
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-sm transition-colors"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {t('خروج', 'Logout')}
            </button>
          </div>
        </div>
        <nav className="max-w-7xl mx-auto mt-3 flex flex-wrap gap-1.5">
          {NAV.map(({ href, labelAr, labelEn, icon: NavIcon }) => {
            const active = pathname.startsWith(href) || pathname + '/' === href;
            return (
              <Link
                key={href}
                href={href}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-gold-400 text-ocean-900'
                    : 'bg-white/10 text-sand-100 hover:bg-white/20'
                }`}
              >
                <NavIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {t(labelAr, labelEn)}
              </Link>
            );
          })}
        </nav>
      </header>
      {showExpiryWarning && (
        <div
          role="status"
          className="bg-gold-50 border-b border-gold-200 px-4 py-2 text-center text-sm font-bold text-gold-700 print:hidden"
        >
          {minutesLeft !== null && minutesLeft <= 0
            ? t('انتهت الجلسة.', 'Session expired.')
            : t(
                `تنتهي الجلسة خلال ${minutesLeft} دقيقة.`,
                `Session expires in ${minutesLeft} min.`
              )}
          <button onClick={extendSession} className="ms-3 underline hover:no-underline">
            {t('تمديد الجلسة', 'Extend session')}
          </button>
          <a href="/admin/login/" className="ms-3 underline hover:no-underline">
            {t('تسجيل دخول جديد', 'Log in again')}
          </a>
        </div>
      )}
      <div id="admin-content">{children}</div>
    </main>
  );
}

/** Small badge used across admin tables. */
export function AdminBadge({
  children,
  tone = 'ocean'
}: {
  children: React.ReactNode;
  tone?: 'emerald' | 'gold' | 'ocean' | 'red';
}) {
  const tones: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-700',
    gold: 'bg-gold-50 text-gold-700',
    ocean: 'bg-ocean-50 text-ocean-700',
    red: 'bg-red-50 text-red-700'
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

/** Guard screen shown when the role lacks access to a section. */
export function AdminForbidden({ lang }: { lang: AdminLang }) {
  const ar = lang === 'ar';
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-8 text-center max-w-md mx-auto">
        <ShieldCheck className="mx-auto h-12 w-12 text-gold-600 mb-4" aria-hidden="true" />
        <h2 className="font-display font-bold text-xl text-ocean-900 mb-2">
          {ar ? 'الوصول غير مصرح به' : 'Access denied'}
        </h2>
        <p className="text-ocean-500 text-sm mb-6">
          {ar
            ? 'صلاحيتك لا تسمح بالوصول إلى هذا القسم.'
            : 'Your role does not allow access to this section.'}
        </p>
        <a
          href="/admin/dashboard/"
          className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold px-6 py-3 transition-colors"
        >
          {ar ? 'العودة إلى لوحة التحكم' : 'Back to dashboard'}
        </a>
      </div>
    </div>
  );
}
