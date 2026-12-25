'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronDown,
  ExternalLink,
  LayoutDashboard,
  Pencil,
  Share2,
  ShieldCheck,
  X
} from 'lucide-react';

import type { Locale } from '@northstars/i18n';

import { SharePanel } from '@/components/admin/share-panel';
import { togglePageEditor } from '@/lib/page-editor';
import { adminEditTarget, siteAdminCan, siteAdminFetch } from '@/lib/site-admin';

import { useSiteAdmin } from './use-site-admin';

/**
 * Floating "admin mode" bar for the public website. Only renders after the
 * stored admin session is verified by the API – visitors never see it.
 * Gives the signed-in admin a one-click way to jump to the matching admin
 * screen and to share the current page (with QR and publishing).
 */
export function SiteAdminBar({ locale }: { locale: Locale }) {
  const pathname = usePathname() || '/';
  const { user, ready } = useSiteAdmin();
  const [collapsed, setCollapsed] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [shareCaption, setShareCaption] = useState('');

  const isAr = locale === 'ar';
  const L = (ar: string, en: string, ms?: string) =>
    locale === 'en' ? en : locale === 'ms' ? ms || en : ar;

  useEffect(() => {
    if (!shareOpen) return;
    setShareUrl(window.location.origin + window.location.pathname);
    setShareCaption(document.title || 'NorthStars by Alyafie Group');
  }, [shareOpen]);

  if (!ready || !user) return null;

  const displayName = user.name || user.email;
  const canShare = siteAdminCan(user, 'products.view');
  const canEditPage = siteAdminCan(user, 'settings.manage');
  const edit = adminEditTarget(pathname);
  const editLabel =
    edit?.kind === 'products'
      ? L('تعديل المنتجات', 'Edit products')
      : edit?.kind === 'orders'
        ? L('إدارة الطلبات', 'Manage orders')
        : edit?.kind === 'ventures'
          ? L('تعديل محتوى الاستثمار', 'Edit Ventures content')
          : '';

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        aria-label={L('فتح شريط الإدارة', 'Open admin bar')}
        title={L('وضع الإدارة', 'Admin mode')}
        className="fixed bottom-4 start-4 z-[80] inline-flex h-11 w-11 items-center justify-center rounded-full bg-ocean-900 text-gold-300 shadow-lg ring-2 ring-gold-400/60 transition-transform hover:scale-105"
      >
        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
      </button>
    );
  }

  return (
    <div
      className="fixed bottom-4 start-4 z-[80] max-w-[calc(100vw-2rem)]"
      data-testid="site-admin-bar"
    >
      {shareOpen && canShare && (
        <div className="mb-2 max-h-[70vh] w-[min(26rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-line-soft bg-white p-3 shadow-2xl">
          <div className="mb-2 flex items-center justify-between">
            <p className="font-display text-sm font-bold text-ocean-700">
              {L('مشاركة الصفحة', 'Share this page', 'Kongsi halaman')}
            </p>
            <button
              type="button"
              onClick={() => setShareOpen(false)}
              aria-label={L('إغلاق', 'Close')}
              className="rounded-full p-1 text-ocean-400 hover:bg-sand-100 hover:text-ocean-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {shareUrl ? (
            <SharePanel
              url={shareUrl}
              caption={shareCaption}
              lang={isAr ? 'ar' : 'en'}
              fetcher={siteAdminFetch}
            />
          ) : null}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-ocean-900 p-1.5 text-white shadow-xl ring-1 ring-white/10">
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-gold-200">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {L('وضع الإدارة', 'Admin mode')}
          <span className="hidden max-w-[10rem] truncate font-semibold text-white/70 sm:inline">
            · {displayName}
          </span>
        </span>

        {canEditPage ? (
          <button
            type="button"
            onClick={togglePageEditor}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gold-400 px-3 py-1.5 text-[11px] font-bold text-ocean-900 transition-colors hover:bg-gold-300"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            {L('تحرير الصفحة', 'Edit page')}
          </button>
        ) : null}

        {edit ? (
          <Link
            href={edit.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-white/20"
          >
            {editLabel}
          </Link>
        ) : null}

        {canShare ? (
          <button
            type="button"
            onClick={() => setShareOpen((open) => !open)}
            aria-expanded={shareOpen}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-white/20"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            {L('مشاركة', 'Share')}
          </button>
        ) : null}

        <Link
          href="/admin/dashboard/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-white/20"
        >
          <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{L('لوحة الإدارة', 'Admin panel')}</span>
          <ExternalLink className="h-3 w-3 sm:hidden" aria-hidden="true" />
        </Link>

        <button
          type="button"
          onClick={() => setCollapsed(true)}
          aria-label={L('تصغير شريط الإدارة', 'Minimise admin bar')}
          title={L('تصغير', 'Minimise')}
          className="rounded-xl p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
