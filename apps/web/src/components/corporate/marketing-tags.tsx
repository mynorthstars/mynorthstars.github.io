'use client';

import { useEffect, useState } from 'react';

import { localizePath, translate, type Locale } from '@northstars/i18n';

// GA4 and the Meta pixel are injected at runtime from /api/site-config –
// the site is static and the owner pastes the ids in the admin later.
// Nothing loads before the visitor grants consent (PDPA), and the choice is
// remembered in localStorage.

const CONFIG_API = process.env.NEXT_PUBLIC_STORE_API || '';
const CONSENT_KEY = 'ns_consent';
const CONSENT_EVENT = 'ns-consent';

type Consent = 'granted' | 'denied' | null;

function readConsent(): Consent {
  if (typeof window === 'undefined') return null;
  const value = window.localStorage.getItem(CONSENT_KEY);
  return value === 'granted' || value === 'denied' ? value : null;
}

function storeConsent(value: 'granted' | 'denied') {
  window.localStorage.setItem(CONSENT_KEY, value);
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

function injectGa4(id: string) {
  if (document.querySelector('script[data-ga4]')) return;
  const loader = document.createElement('script');
  loader.async = true;
  loader.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
  loader.setAttribute('data-ga4', '1');
  document.head.appendChild(loader);
  const inline = document.createElement('script');
  inline.setAttribute('data-ga4', '1');
  inline.textContent =
    'window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}' +
    "gtag('js',new Date());gtag('config','" +
    id +
    "');";
  document.head.appendChild(inline);
}

function injectMetaPixel(id: string) {
  if (document.querySelector('script[data-meta-pixel]')) return;
  const inline = document.createElement('script');
  inline.setAttribute('data-meta-pixel', '1');
  inline.textContent =
    '!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?' +
    'n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;' +
    "n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;" +
    't.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}' +
    "(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');" +
    "fbq('init','" +
    id +
    "');fbq('track','PageView');";
  document.head.appendChild(inline);
}

/**
 * Consent gate for analytics: shows the cookie notice until the visitor
 * chooses, and only then loads GA4 / the Meta pixel when ids are configured.
 */
export function MarketingTags({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const [consent, setConsent] = useState<Consent>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setConsent(readConsent());
    sync();
    setReady(true);
    window.addEventListener(CONSENT_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CONSENT_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (consent !== 'granted') return;
    let active = true;
    fetch(CONFIG_API + '/api/site-config')
      .then((res) => (res.ok ? res.json() : null))
      .then((config: { ga4?: string; metaPixel?: string } | null) => {
        if (!active || !config) return;
        if (config.ga4) injectGa4(config.ga4);
        if (config.metaPixel) injectMetaPixel(config.metaPixel);
      })
      .catch(() => {
        /* analytics must never break the page */
      });
    return () => {
      active = false;
    };
  }, [consent]);

  // Nothing before the stored choice is known (no flash for returning users).
  if (!ready || consent !== null) return null;

  return (
    <aside
      aria-label={t('ملفات تعريف الارتباط')}
      className="fixed inset-x-0 bottom-0 z-[70] border-t border-emerald-100 bg-white/95 p-4 shadow-lg backdrop-blur print:hidden"
    >
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ocean-600">
          {t('نستخدم ملفات تعريف الارتباط لتحسين تجربتكم وقياس الزيارات.')}{' '}
          <a
            href={localizePath('/privacy/', locale)}
            className="font-bold text-emerald-700 underline-offset-2 hover:underline"
          >
            {t('سياسة الخصوصية')}
          </a>
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => storeConsent('denied')}
            className="rounded-full border border-emerald-200 px-4 py-1.5 text-xs font-bold text-ocean-600 transition-colors hover:bg-emerald-50"
          >
            {t('رفض')}
          </button>
          <button
            type="button"
            onClick={() => storeConsent('granted')}
            className="rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700"
          >
            {t('موافق')}
          </button>
        </div>
      </div>
    </aside>
  );
}
