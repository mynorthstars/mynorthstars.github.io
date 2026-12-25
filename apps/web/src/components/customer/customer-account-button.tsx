'use client';

import { useEffect, useRef, useState } from 'react';

import { LogOut, UserRound } from 'lucide-react';

import { useLanguage } from '@northstars/i18n/react';
import { localizePath } from '@northstars/i18n';

import { CUSTOMER_SESSION_EVENT, fetchProfile, logoutCustomer } from '@/lib/customer-api';

import { CustomerAuthModal } from './CustomerAuthModal';

/**
 * Customer (site user) login in the parent header, next to the admin/staff
 * login. Uses the existing email + password customer account API and its
 * HttpOnly session cookie. Logged-in users get a small account menu.
 */
export function CustomerAccountButton() {
  const { t, locale } = useLanguage();
  const [email, setEmail] = useState('');
  const [ready, setReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetchProfile().then((profile) => {
      if (!active) return;
      setEmail(profile?.email || '');
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const handleAuthenticated = (accountEmail: string) => {
    setEmail(accountEmail);
    setModalOpen(false);
    setMenuOpen(false);
    window.dispatchEvent(new Event(CUSTOMER_SESSION_EVENT));
  };

  const signOut = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await logoutCustomer();
    } finally {
      setEmail('');
      setMenuOpen(false);
      setBusy(false);
      window.dispatchEvent(new Event(CUSTOMER_SESSION_EVENT));
    }
  };

  if (!ready) return null;

  return (
    <div ref={wrapRef} className="relative">
      {email ? (
        <>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            title={email}
            className="inline-flex max-w-[11rem] items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-bold text-sand-100 transition-colors hover:bg-white/20"
          >
            <UserRound className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
            <span className="hidden truncate sm:inline" dir="ltr">
              {email}
            </span>
          </button>
          {menuOpen ? (
            <div
              role="menu"
              className="absolute end-0 top-full z-[75] mt-2 w-60 overflow-hidden rounded-xl border border-line-soft bg-white p-1.5 text-start shadow-2xl"
            >
              <p className="truncate px-3 py-2 text-xs font-bold text-ocean-700" dir="ltr">
                {email}
              </p>
              <div className="my-1 border-t border-line-soft" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  window.location.pathname = localizePath('/customer-profile/', locale);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-ocean-700 transition-colors hover:bg-sand-50"
              >
                <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                {t('ملف التعريف الشخصي')}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => void signOut()}
                disabled={busy}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-ocean-700 transition-colors hover:bg-sand-50 hover:text-red-700 disabled:opacity-60"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                {t('تسجيل الخروج')}
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            aria-haspopup="dialog"
            title={t('دخول العملاء')}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-bold text-sand-100 transition-colors hover:bg-white/20"
          >
            <UserRound className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            <span className="hidden sm:inline">{t('دخول العملاء')}</span>
          </button>
          <CustomerAuthModal
            locale={locale}
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            onAuthenticated={handleAuthenticated}
          />
        </>
      )}
    </div>
  );
}
