'use client';

import { useState } from 'react';

import { Check, Copy, ExternalLink, Share2 } from 'lucide-react';

import { QrCodeView } from '@/components/corporate/qr-code';
import { SHARE_LABELS, SHARE_PLATFORMS, shareLinks, type SharePlatform } from '@/lib/share-links';

type ShareFetcher = (path: string, init?: RequestInit) => Promise<Response>;

/** The admin panel's fetch is loaded lazily so public pages can reuse this sheet. */
const defaultFetcher: ShareFetcher = async (path, init) => {
  const { adminFetch } = await import('@/components/admin/admin-shell');
  return adminFetch(path, init || {});
};

/**
 * Share sheet for a product/service: pick platforms (or select all), open the
 * ready-made share links, or publish through the unified social API when the
 * owner has configured one. A QR is included for print/social use.
 */
export function SharePanel({
  url,
  caption: initialCaption,
  mediaUrl,
  lang,
  fetcher
}: {
  url: string;
  caption: string;
  mediaUrl?: string;
  lang: 'ar' | 'en';
  /** API caller – defaults to the admin panel fetch, public pages pass theirs. */
  fetcher?: ShareFetcher;
}) {
  const t = (ar: string, en: string) => (lang === 'ar' ? ar : en);
  const [caption, setCaption] = useState(initialCaption);
  const [selected, setSelected] = useState<SharePlatform[]>([...SHARE_PLATFORMS]);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState('');
  const [copied, setCopied] = useState(false);
  const links = shareLinks(url, caption);

  const toggle = (platform: SharePlatform) =>
    setSelected((prev) =>
      prev.includes(platform) ? prev.filter((item) => item !== platform) : [...prev, platform]
    );

  const selectAll = () =>
    setSelected(selected.length === SHARE_PLATFORMS.length ? [] : [...SHARE_PLATFORMS]);

  const openSelected = () => {
    const platforms = selected.length ? selected : SHARE_PLATFORMS;
    for (const platform of platforms) window.open(links[platform], '_blank', 'noopener');
  };

  const publish = async () => {
    if (busy) return;
    setBusy(true);
    setFlash('');
    try {
      const res = await (fetcher || defaultFetcher)('/share', {
        method: 'POST',
        body: JSON.stringify({ url, caption, platforms: selected, mediaUrl })
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409) {
        setFlash(
          t(
            'النشر التلقائي غير مهيأ بعد – افتحوا روابط المشاركة بدلًا منه.',
            'Auto-publishing is not configured yet – open the share links instead.'
          )
        );
        return;
      }
      if (!res.ok) {
        setFlash(t('تعذّر النشر.', 'Publishing failed.'));
        return;
      }
      setFlash(
        data.published && data.published.ok
          ? t('تم النشر!', 'Published!')
          : t('استجابة غير ناجحة من خدمة النشر.', 'The publishing service did not accept it.')
      );
    } catch {
      setFlash(t('تعذّر الاتصال.', 'Connection failed.'));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard needs https + permission */
    }
  };

  return (
    <div className="rounded-xl border border-line-soft bg-sand-50 p-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <div>
          <label htmlFor="shareCaption" className="mb-1 block text-xs font-bold text-ocean-500">
            {t('نص المشاركة', 'Share text')}
          </label>
          <input
            id="shareCaption"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <p className="mt-1 truncate text-[11px] text-ocean-400" dir="ltr">
            {url}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={selectAll}
              className="rounded-full border border-line bg-white px-3 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50"
            >
              {selected.length === SHARE_PLATFORMS.length
                ? t('إلغاء الكل', 'Clear all')
                : t('تحديد الكل', 'Select all')}
            </button>
            {SHARE_PLATFORMS.map((platform) => (
              <label
                key={platform}
                className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-[11px] font-bold text-ocean-600"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(platform)}
                  onChange={() => toggle(platform)}
                  className="h-3.5 w-3.5 accent-emerald-600"
                />
                {SHARE_LABELS[platform]}
              </label>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openSelected}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              {t('فتح روابط المشاركة', 'Open share links')}
            </button>
            <button
              type="button"
              onClick={publish}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              {busy ? t('جارٍ النشر…', 'Publishing…') : t('نشر عبر API', 'Publish via API')}
            </button>
            <button
              type="button"
              onClick={copy}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-xs font-bold text-ocean-600 hover:bg-emerald-50"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied ? t('تم النسخ', 'Copied') : t('نسخ الرابط', 'Copy link')}
            </button>
          </div>
          {flash && <p className="mt-2 text-xs font-bold text-ocean-600">{flash}</p>}
        </div>
        <div className="text-center">
          <QrCodeView text={url} size={110} label={url} />
          <p className="mt-1 text-[10px] text-ocean-400">{t('امسحوا للمشاركة', 'Scan to share')}</p>
        </div>
      </div>
    </div>
  );
}
