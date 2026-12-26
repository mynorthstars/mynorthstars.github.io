'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BarChart3,
  Box,
  Bot,
  ChevronDown,
  FileText,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessagesSquare,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ScrollText,
  Share2,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Store,
  Sun,
  Target,
  UserCircle,
  Users,
  Users2,
  X
} from 'lucide-react';

/** Base URL of the admin API on the Cloudflare Worker (override for local/preview). */
export const ADMIN_API = process.env.NEXT_PUBLIC_ADMIN_API || '/api/admin';

export type AdminLang = 'ar' | 'en';

export interface AdminUser {
  id: string;
  email: string;
  role: string;
  business?: string;
  permissions?: string[];
  name?: string;
  photo?: string;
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
  // The session itself is an HttpOnly cookie; only non-sensitive UI cache
  // lives in localStorage (plus the legacy key from before cookie sessions).
  localStorage.removeItem('ns_admin_token');
  localStorage.removeItem('ns_admin_user');
  localStorage.removeItem('ns_admin_expires');
}

/**
 * fetch() against the admin API. The HttpOnly session cookie is sent
 * automatically (credentials: include covers subdomain admin pages too).
 */
export async function adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const res = await fetch(ADMIN_API + path, {
    credentials: 'include',
    ...init,
    headers
  });
  // One place handles expired sessions: clear locally and bounce to login.
  if (res.status === 401 && typeof window !== 'undefined') {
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
    const stored = getStoredAdminUser();
    if (stored) {
      setUser(stored);
      return;
    }
    // No cached user – ask the server (the HttpOnly cookie is the session).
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

interface NavItem {
  href: string;
  labelAr: string;
  labelEn: string;
  icon: React.ElementType;
  /** Hide the entry when the signed-in user lacks this permission. */
  permission?: string;
}

const NAV_GROUPS: Array<{ id: string; labelAr: string; labelEn: string; items: NavItem[] }> = [
  {
    id: 'overview',
    labelAr: 'نظرة عامة',
    labelEn: 'Overview',
    items: [
      {
        href: '/admin/dashboard/',
        labelAr: 'لوحة التحكم',
        labelEn: 'Dashboard',
        icon: LayoutDashboard
      },
      { href: '/admin/assistant/', labelAr: 'المساعد', labelEn: 'Assistant', icon: Bot },
      {
        href: '/admin/social/',
        labelAr: 'وسائل التواصل',
        labelEn: 'Social media',
        icon: Share2,
        permission: 'settings.manage'
      }
    ]
  },
  {
    id: 'commerce',
    labelAr: 'المبيعات والعملاء',
    labelEn: 'Sales & customers',
    items: [
      {
        href: '/admin/orders/',
        labelAr: 'الطلبات',
        labelEn: 'Orders',
        icon: ShoppingCart,
        permission: 'orders.view'
      },
      { href: '/admin/customers/', labelAr: 'العملاء', labelEn: 'Customers', icon: Users2 },
      { href: '/admin/inquiries/', labelAr: 'الاستفسارات', labelEn: 'Inquiries', icon: Inbox },
      { href: '/admin/ecommerce/', labelAr: 'المتجر', labelEn: 'Store', icon: Store },
      {
        href: '/admin/products/',
        labelAr: 'المنتجات',
        labelEn: 'Products',
        icon: ShoppingBag,
        permission: 'products.view'
      },
      {
        href: '/admin/stock/',
        labelAr: 'المخزون',
        labelEn: 'Stock',
        icon: Box,
        permission: 'stock.view'
      },
      {
        href: '/admin/reviews/',
        labelAr: 'تقييمات الزوار',
        labelEn: 'Visitor reviews',
        icon: Star,
        permission: 'reviews.moderate'
      }
    ]
  },
  {
    id: 'team',
    labelAr: 'الفريق والتقارير',
    labelEn: 'Team & reports',
    items: [
      {
        href: '/admin/chat/',
        labelAr: 'محادثات الفريق',
        labelEn: 'Team chat',
        icon: MessagesSquare,
        permission: 'chat.use'
      },
      {
        href: '/admin/reports/',
        labelAr: 'التقارير',
        labelEn: 'Reports',
        icon: FileText,
        permission: 'reports.view'
      },
      {
        href: '/admin/analytics/',
        labelAr: 'التحليلات',
        labelEn: 'Analytics',
        icon: BarChart3,
        permission: 'reports.view'
      }
    ]
  },
  {
    id: 'intelligence',
    labelAr: 'الذكاء التجاري',
    labelEn: 'Business Intelligence',
    items: [
      {
        href: '/admin/insights/',
        labelAr: 'لوحة التحليلات',
        labelEn: 'Insights Dashboard',
        icon: BarChart3,
        permission: 'reports.view'
      },
      {
        href: '/admin/insights/customers/',
        labelAr: 'العملاء الموحدون',
        labelEn: 'Unified Customers',
        icon: Users2,
        permission: 'reports.view'
      },
      {
        href: '/admin/insights/conversion/',
        labelAr: 'تحليل التحويل',
        labelEn: 'Conversion Analysis',
        icon: Target,
        permission: 'reports.view'
      }
    ]
  },
  {
    id: 'admin',
    labelAr: 'الإدارة',
    labelEn: 'Administration',
    items: [
      {
        href: '/admin/users/',
        labelAr: 'المستخدمون',
        labelEn: 'Users',
        icon: Users,
        permission: 'users.view'
      },
      {
        href: '/admin/audit/',
        labelAr: 'سجل التدقيق',
        labelEn: 'Audit',
        icon: ScrollText,
        permission: 'audit.view'
      },
      {
        href: '/admin/sessions/',
        labelAr: 'الجلسات',
        labelEn: 'Sessions',
        icon: Monitor,
        permission: 'sessions.view'
      },
      {
        href: '/admin/profile/',
        labelAr: 'ملفي',
        labelEn: 'Profile',
        icon: UserCircle
      }
    ]
  }
];

const ROLE_LABEL: Record<string, { ar: string; en: string }> = {
  super_admin: { ar: 'مدير عام', en: 'Super Admin' },
  admin: { ar: 'مدير', en: 'Admin' },
  staff: { ar: 'موظف', en: 'Staff' }
};

function initialsOf(email: string): string {
  const local = (email || '').split('@')[0] || '?';
  const parts = local.split(/[._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase();
  }
  return local.slice(0, 2).toUpperCase();
}

/**
 * Common admin page chrome: modern sidebar navigation, sticky top bar with
 * breadcrumb, command palette (Ctrl/⌘+K), theme + language toggles, account
 * menu and the session-expiry notice.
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
  const t = useCallback((ar: string, en: string) => (lang === 'ar' ? ar : en), [lang]);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [accountOpen, setAccountOpen] = useState(false);
  const [storedUser, setStoredUser] = useState<AdminUser | null>(null);
  const [expiresAt, setExpiresAt] = useState('');
  const [now, setNow] = useState(0);
  const paletteInputRef = useRef<HTMLInputElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    if (localStorage.getItem('ns_admin_theme') === 'dark') setTheme('dark');
    if (localStorage.getItem('ns_admin_sidebar') === 'collapsed') setCollapsed(true);
    setStoredUser(getStoredAdminUser());
  }, []);

  // Close transient panels when navigating.
  useEffect(() => {
    setMobileOpen(false);
    setPaletteOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  // Session expiry warning (token TTL is 24h; warn in the last 15 minutes).
  useEffect(() => {
    setExpiresAt(localStorage.getItem('ns_admin_expires') || '');
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Global keyboard shortcuts: Ctrl/⌘+K or "/" opens the command palette.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      } else if (e.key === '/' && !typing && !paletteOpen) {
        e.preventDefault();
        setPaletteOpen(true);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
        setMobileOpen(false);
        setAccountOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paletteOpen]);

  // Close the account menu on outside click.
  useEffect(() => {
    if (!accountOpen) return;
    const onPointer = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointer);
    return () => document.removeEventListener('mousedown', onPointer);
  }, [accountOpen]);

  useEffect(() => {
    if (paletteOpen) {
      setQuery('');
      setPaletteIndex(0);
      requestAnimationFrame(() => paletteInputRef.current?.focus());
    }
  }, [paletteOpen]);

  const permUser = storedUser;
  const visibleGroups = useMemo(
    () =>
      NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (!item.permission) return true;
          // Until the cached user is read, trust the server-side page guard.
          if (!permUser) return true;
          return can(permUser, item.permission);
        })
      })).filter((group) => group.items.length > 0),
    [permUser]
  );

  const paletteItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleGroups
      .flatMap((group) =>
        group.items.map((item) => ({
          ...item,
          groupAr: group.labelAr,
          groupEn: group.labelEn
        }))
      )
      .filter((item) => {
        if (!q) return true;
        return [item.labelAr, item.labelEn, item.href, item.groupAr, item.groupEn].some((value) =>
          value.toLowerCase().includes(q)
        );
      });
  }, [visibleGroups, query]);

  // Keep the highlighted palette row in range and visible.
  useEffect(() => {
    setPaletteIndex(0);
  }, [query]);
  useEffect(() => {
    if (!paletteOpen) return;
    const el = document.querySelector<HTMLElement>('[data-palette-index]');
    el?.scrollIntoView({ block: 'nearest' });
  }, [paletteIndex, paletteOpen]);

  const go = useCallback(
    (href: string) => {
      setPaletteOpen(false);
      setMobileOpen(false);
      router.push(href);
    },
    [router]
  );

  const onPaletteKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setPaletteIndex((i) => (paletteItems.length ? (i + 1) % paletteItems.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setPaletteIndex((i) =>
        paletteItems.length ? (i - 1 + paletteItems.length) % paletteItems.length : 0
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = paletteItems[paletteIndex];
      if (item) go(item.href);
    }
  };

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

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('ns_admin_sidebar', next ? 'collapsed' : 'expanded');
      return next;
    });
  };

  const isActive = (href: string) => pathname.startsWith(href) || pathname + '/' === href;

  const sidebarInner = (isMobile: boolean) => (
    <div className="flex h-full min-h-0 flex-col">
      {/* Brand */}
      <div
        className={`flex h-16 shrink-0 items-center gap-3 border-b border-line-soft px-4 ${
          collapsed && !isMobile ? 'justify-center px-2' : ''
        }`}
      >
        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-ocean-800 to-emerald-600 shadow-lg shadow-emerald-600/20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/alyafie-group-mark.png" alt="" className="h-8 w-8 object-contain" />
        </span>
        {(!collapsed || isMobile) && (
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm font-black leading-tight text-ocean-900">
              Alyafie Group
            </p>
            <p className="truncate text-[11px] font-semibold text-ocean-400">
              {t('لوحة الإدارة', 'Admin Console')}
            </p>
          </div>
        )}
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label={t('إغلاق القائمة', 'Close menu')}
            className="rounded-lg p-2 text-ocean-500 transition-colors hover:bg-emerald-50 hover:text-ocean-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav
        aria-label={t('تنقل لوحة الإدارة', 'Admin navigation')}
        className="admin-scroll flex-1 overflow-y-auto px-3 py-4"
      >
        {visibleGroups.map((group, groupIndex) => (
          <div key={group.id} className={groupIndex > 0 ? 'mt-5' : ''}>
            {(!collapsed || isMobile) && (
              <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-ocean-400/80">
                {t(group.labelAr, group.labelEn)}
              </p>
            )}
            {collapsed && !isMobile && groupIndex > 0 && (
              <div className="mx-auto mb-3 h-px w-8 bg-emerald-100" aria-hidden="true" />
            )}
            <ul className="space-y-0.5">
              {group.items.map(({ href, labelAr, labelEn, icon: NavIcon }) => {
                const active = isActive(href);
                const label = t(labelAr, labelEn);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      title={collapsed && !isMobile ? label : undefined}
                      aria-current={active ? 'page' : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition-all ${
                        collapsed && !isMobile ? 'justify-center px-0' : ''
                      } ${
                        active
                          ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white shadow-md shadow-emerald-600/25'
                          : 'text-ocean-600 hover:bg-emerald-50 hover:text-ocean-900'
                      }`}
                    >
                      <NavIcon
                        className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                          active ? 'text-white' : 'text-ocean-400 group-hover:text-emerald-600'
                        }`}
                        aria-hidden="true"
                      />
                      {(!collapsed || isMobile) && <span className="truncate">{label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Account footer */}
      <div className="shrink-0 border-t border-line-soft p-3">
        {(!collapsed || isMobile) && storedUser ? (
          <div className="mb-2 flex items-center gap-3 rounded-xl bg-sand-50 px-3 py-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-ocean-700 to-emerald-600 text-xs font-black text-white">
              {initialsOf(storedUser.email)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-ocean-800" dir="ltr">
                {storedUser.email}
              </p>
              <p className="truncate text-[11px] font-semibold text-ocean-400">
                {t(
                  ROLE_LABEL[storedUser.role]?.ar || storedUser.role,
                  ROLE_LABEL[storedUser.role]?.en || storedUser.role
                )}
              </p>
            </div>
          </div>
        ) : null}
        <button
          type="button"
          onClick={onLogout}
          title={t('تسجيل الخروج', 'Sign out')}
          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-ocean-500 transition-colors hover:bg-red-50 hover:text-red-600 ${
            collapsed && !isMobile ? 'justify-center px-0' : ''
          }`}
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          {(!collapsed || isMobile) && <span>{t('تسجيل الخروج', 'Sign out')}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <main className={`min-h-screen bg-sand-50 ${theme === 'dark' ? 'admin-dark' : ''}`}>
      <a
        href="#admin-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-[80] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-ocean-800 focus:shadow-lg"
      >
        {t('تخطي إلى المحتوى', 'Skip to content')}
      </a>

      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <aside
          className={`admin-sidebar sticky top-0 hidden h-screen shrink-0 flex-col border-e border-line-soft transition-[width] duration-200 lg:flex print:hidden ${
            collapsed ? 'w-[76px]' : 'w-[268px]'
          }`}
        >
          {sidebarInner(false)}
        </aside>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-[60] lg:hidden print:hidden"
            role="dialog"
            aria-modal="true"
          >
            <button
              type="button"
              aria-label={t('إغلاق القائمة', 'Close menu')}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-ocean-900/50 backdrop-blur-sm"
            />
            <aside className="admin-sidebar admin-drawer absolute inset-y-0 start-0 flex w-[280px] max-w-[85vw] flex-col border-e border-line-soft shadow-2xl">
              {sidebarInner(true)}
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar */}
          <header className="admin-topbar sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-line-soft px-3 sm:px-6 print:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={t('فتح القائمة', 'Open menu')}
              className="rounded-xl p-2 text-ocean-600 transition-colors hover:bg-emerald-50 hover:text-ocean-900 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={t('طي القائمة الجانبية', 'Toggle sidebar')}
              aria-pressed={collapsed}
              className="hidden rounded-xl p-2 text-ocean-500 transition-colors hover:bg-emerald-50 hover:text-ocean-900 lg:inline-flex"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-5 w-5 rtl:-scale-x-100" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-5 w-5 rtl:-scale-x-100" aria-hidden="true" />
              )}
            </button>

            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-50 to-emerald-100 text-emerald-600 ring-1 ring-emerald-100">
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="hidden text-[11px] font-semibold text-ocean-400 sm:block">
                  {t('لوحة الإدارة', 'Admin')} <span className="mx-1 opacity-50">/</span>
                  {title}
                </p>
                <h1 className="truncate font-display text-base font-black leading-tight text-ocean-900 sm:text-lg">
                  {title}
                </h1>
              </div>
            </div>

            <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
              {/* Command palette trigger */}
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label={t('بحث سريع', 'Quick search')}
                className="inline-flex items-center gap-2 rounded-xl border border-line-soft bg-sand-50/70 px-2.5 py-2 text-sm text-ocean-400 transition-colors hover:border-line hover:bg-white hover:text-ocean-700 md:w-56 lg:w-64"
              >
                <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden flex-1 text-start text-xs font-semibold md:inline">
                  {t('ابحث عن صفحة...', 'Search pages...')}
                </span>
                <kbd className="hidden rounded-md border border-line-soft bg-white px-1.5 py-0.5 font-sans text-[10px] font-bold text-ocean-400 md:inline">
                  ⌘K
                </kbd>
              </button>

              {/* Language segmented control */}
              <div
                className="hidden items-center rounded-xl border border-line-soft bg-sand-50/70 p-0.5 sm:flex"
                role="group"
                aria-label={t('اللغة', 'Language')}
              >
                {(['ar', 'en'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onLangChange(code)}
                    aria-pressed={lang === code}
                    className={`rounded-[10px] px-2.5 py-1.5 text-[11px] font-bold uppercase transition-all ${
                      lang === code
                        ? 'bg-white text-ocean-900 shadow-sm'
                        : 'text-ocean-400 hover:text-ocean-700'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={t('الوضع الليلي', 'Toggle dark mode')}
                aria-pressed={theme === 'dark'}
                className="rounded-xl p-2 text-ocean-500 transition-colors hover:bg-emerald-50 hover:text-ocean-900"
              >
                {theme === 'dark' ? (
                  <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
                ) : (
                  <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
                )}
              </button>

              {/* Account menu */}
              <div className="relative" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((open) => !open)}
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                  aria-label={t('حسابي', 'Account menu')}
                  className="flex items-center gap-2 rounded-xl p-1.5 transition-colors hover:bg-emerald-50"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-ocean-700 to-emerald-600 text-[11px] font-black text-white">
                    {initialsOf(storedUser?.email || '')}
                  </span>
                  <ChevronDown
                    className="hidden h-4 w-4 text-ocean-400 sm:block"
                    aria-hidden="true"
                  />
                </button>
                {accountOpen && (
                  <div
                    role="menu"
                    className="admin-menu absolute end-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-line-soft bg-white p-1.5 shadow-xl shadow-ocean-900/10"
                  >
                    <div className="border-b border-line-soft px-3 py-2.5">
                      <p className="truncate text-xs font-bold text-ocean-800" dir="ltr">
                        {storedUser?.email || '—'}
                      </p>
                      {storedUser && (
                        <p className="mt-0.5 text-[11px] font-semibold text-ocean-400">
                          {t(
                            ROLE_LABEL[storedUser.role]?.ar || storedUser.role,
                            ROLE_LABEL[storedUser.role]?.en || storedUser.role
                          )}
                        </p>
                      )}
                    </div>
                    <Link
                      href="/admin/profile/"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-ocean-600 transition-colors hover:bg-emerald-50 hover:text-ocean-900"
                    >
                      <UserCircle className="h-4 w-4" aria-hidden="true" />
                      {t('ملفي الشخصي', 'My profile')}
                    </Link>
                    <div className="my-1 sm:hidden">
                      <div className="flex items-center gap-1 px-2 py-1">
                        {(['ar', 'en'] as const).map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => onLangChange(code)}
                            className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-bold uppercase ${
                              lang === code
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'text-ocean-400 hover:bg-sand-50'
                            }`}
                          >
                            {code}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountOpen(false);
                        onLogout();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-red-600 transition-colors hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      {t('تسجيل الخروج', 'Sign out')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {showExpiryWarning && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-gold-400 bg-gold-50 px-4 py-2.5 text-center text-sm font-bold text-gold-700 print:hidden"
            >
              <span>
                {minutesLeft !== null && minutesLeft <= 0
                  ? t('انتهت الجلسة.', 'Session expired.')
                  : t(
                      `تنتهي الجلسة خلال ${minutesLeft} دقيقة.`,
                      `Session expires in ${minutesLeft} min.`
                    )}
              </span>
              <button
                type="button"
                onClick={extendSession}
                className="rounded-full bg-gold-400 px-3 py-1 text-xs font-bold text-ocean-900 transition-colors hover:bg-gold-300"
              >
                {t('تمديد الجلسة', 'Extend session')}
              </button>
              <a
                href="/admin/login/"
                className="rounded-full border border-gold-500 px-3 py-1 text-xs font-bold transition-colors hover:bg-gold-100"
              >
                {t('تسجيل دخول جديد', 'Log in again')}
              </a>
            </div>
          )}

          <div id="admin-content" className="min-w-0 flex-1">
            {children}
          </div>
        </div>
      </div>

      {/* Command palette */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh] print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t('بحث سريع', 'Quick search')}
        >
          <button
            type="button"
            aria-label={t('إغلاق البحث', 'Close search')}
            onClick={() => setPaletteOpen(false)}
            className="absolute inset-0 bg-ocean-900/40 backdrop-blur-sm"
          />
          <div className="admin-palette relative w-full max-w-xl overflow-hidden rounded-2xl border border-line-soft bg-white shadow-2xl shadow-ocean-900/25">
            <div className="flex items-center gap-3 border-b border-line-soft px-4">
              <Search className="h-4 w-4 shrink-0 text-ocean-400" aria-hidden="true" />
              <input
                ref={paletteInputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onPaletteKeyDown}
                placeholder={t('انتقل إلى صفحة...', 'Jump to a page...')}
                aria-label={t('بحث سريع', 'Quick search')}
                aria-controls="admin-palette-list"
                className="h-13 w-full bg-transparent py-4 text-sm font-semibold text-ocean-900 outline-none placeholder:font-normal placeholder:text-ocean-400"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="rounded-lg border border-line-soft px-1.5 py-0.5 text-[10px] font-bold text-ocean-400 hover:bg-sand-50"
              >
                ESC
              </button>
            </div>
            <div
              id="admin-palette-list"
              role="listbox"
              className="admin-scroll max-h-[52vh] overflow-y-auto p-2"
            >
              {paletteItems.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm text-ocean-400">
                  {t('لا توجد نتائج', 'No results found')}
                </p>
              ) : (
                paletteItems.map((item, index) => {
                  const active = index === paletteIndex;
                  const ItemIcon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      role="option"
                      aria-selected={active}
                      data-palette-index={active ? index : undefined}
                      onMouseEnter={() => setPaletteIndex(index)}
                      onClick={() => go(item.href)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition-colors ${
                        active ? 'bg-emerald-50 text-ocean-900' : 'text-ocean-600'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          active ? 'bg-emerald-600 text-white' : 'bg-sand-100 text-ocean-500'
                        }`}
                      >
                        <ItemIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold">
                          {t(item.labelAr, item.labelEn)}
                        </span>
                        <span className="block truncate text-[11px] font-semibold text-ocean-400">
                          {t(item.groupAr, item.groupEn)}
                        </span>
                      </span>
                      {isActive(item.href) && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          {t('الحالية', 'Current')}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
            <div className="flex items-center justify-between border-t border-line-soft bg-sand-50/60 px-4 py-2 text-[11px] font-semibold text-ocean-400">
              <span className="flex items-center gap-2">
                <kbd className="rounded border border-line-soft bg-white px-1.5 py-0.5 font-sans font-bold">
                  ↑↓
                </kbd>
                {t('للتنقل', 'to navigate')}
                <kbd className="rounded border border-line-soft bg-white px-1.5 py-0.5 font-sans font-bold">
                  ↵
                </kbd>
                {t('للانتقال', 'to open')}
              </span>
              <span className="hidden sm:inline">⌘K / Ctrl+K</span>
            </div>
          </div>
        </div>
      )}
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
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    gold: 'bg-gold-50 text-gold-700 ring-gold-100',
    ocean: 'bg-ocean-50 text-ocean-700 ring-ocean-100',
    red: 'bg-red-50 text-red-700 ring-red-200'
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

/** Guard screen shown when the role lacks access to a section. */
export function AdminForbidden({ lang }: { lang: AdminLang }) {
  const ar = lang === 'ar';
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-md rounded-2xl border border-line-soft bg-white p-8 text-center shadow-sm">
        <ShieldCheck className="mx-auto mb-4 h-12 w-12 text-gold-600" aria-hidden="true" />
        <h2 className="mb-2 font-display text-xl font-bold text-ocean-900">
          {ar ? 'الوصول غير مصرح به' : 'Access denied'}
        </h2>
        <p className="mb-6 text-sm text-ocean-500">
          {ar
            ? 'صلاحيتك لا تسمح بالوصول إلى هذا القسم.'
            : 'Your role does not allow access to this section.'}
        </p>
        <a
          href="/admin/dashboard/"
          className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700"
        >
          {ar ? 'العودة إلى لوحة التحكم' : 'Back to dashboard'}
        </a>
      </div>
    </div>
  );
}
