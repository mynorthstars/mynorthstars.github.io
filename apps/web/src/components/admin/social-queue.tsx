'use client';

import { useEffect, useState } from 'react';

import { CalendarClock, Send, Trash2 } from 'lucide-react';

import { AdminBadge, adminFetch } from './admin-shell';

const PLATFORMS = [
  'facebook',
  'instagram',
  'tiktok',
  'youtube',
  'x',
  'linkedin',
  'telegram',
  'whatsapp',
  'pinterest',
  'snapchat',
  'wechat',
  'threads',
  'bluesky',
  'reddit',
  'line'
];

const TR = {
  ar: {
    title: 'النشر على وسائل التواصل',
    hint: 'اختاروا المنصات واكتبوا المنشور ثم أضيفوه للجدول أو انشروه الآن. النشر التلقائي يحتاج خدمة نشر موحدة (Ayrshare مثلًا) في الإعدادات.',
    caption: 'نص المنشور',
    url: 'الرابط',
    platforms: 'المنصات',
    scheduleAt: 'موعد النشر (اختياري)',
    addToQueue: 'إضافة إلى الجدول',
    publishNow: 'نشر الآن',
    cancelPost: 'إلغاء',
    empty: 'لا توجد منشورات',
    statusPending: 'مجدول',
    statusSent: 'تم النشر',
    statusFailed: 'فشل',
    statusCancelled: 'ملغى',
    notConfigured: 'خدمة النشر غير مهيأة – أضيفوا المفتاح في الإعدادات.',
    queued: 'أُضيف إلى الجدول',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.'
  },
  en: {
    title: 'Social publishing',
    hint: 'Pick platforms, write the post, then queue it or publish now. Automatic publishing needs a unified social service (e.g. Ayrshare) in the settings.',
    caption: 'Caption',
    url: 'URL',
    platforms: 'Platforms',
    scheduleAt: 'Schedule (optional)',
    addToQueue: 'Add to queue',
    publishNow: 'Publish now',
    cancelPost: 'Cancel',
    empty: 'No posts',
    statusPending: 'Scheduled',
    statusSent: 'Sent',
    statusFailed: 'Failed',
    statusCancelled: 'Cancelled',
    notConfigured: 'Publishing is not configured – add the key in settings.',
    queued: 'Added to the queue',
    error: 'An error occurred. Please try again.'
  }
};

interface SocialPost {
  id: string;
  caption: string;
  url?: string | null;
  platforms: string;
  status: string;
  scheduled_at: string;
  published_at?: string | null;
  result?: string | null;
}

/** Compose and manage scheduled social posts (published by the nightly job). */
export function SocialQueue({ lang }: { lang: 'ar' | 'en' }) {
  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [caption, setCaption] = useState('');
  const [url, setUrl] = useState('https://alyafie.my/ecommerce/');
  const [selected, setSelected] = useState<string[]>(['facebook', 'instagram']);
  const [scheduledAt, setScheduledAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState('');

  const load = () => {
    adminFetch('/social/posts')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setPosts(data.posts || []);
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = (platform: string) =>
    setSelected((prev) =>
      prev.includes(platform) ? prev.filter((item) => item !== platform) : [...prev, platform]
    );

  const enqueue = async () => {
    if (busy) return;
    setBusy(true);
    setFlash('');
    try {
      const res = await adminFetch('/social/posts', {
        method: 'POST',
        body: JSON.stringify({
          caption,
          url,
          platforms: selected,
          scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFlash(data.error === 'no_platforms' ? t('platforms') : t('error'));
        return;
      }
      setCaption('');
      setFlash(t('queued'));
      load();
    } catch {
      setFlash(t('error'));
    } finally {
      setBusy(false);
    }
  };

  const publishNow = async (id: string) => {
    if (busy) return;
    setBusy(true);
    setFlash('');
    try {
      const res = await adminFetch('/social/posts/' + encodeURIComponent(id) + '/publish', {
        method: 'POST'
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 502) {
        setFlash(data.reason === 'social_not_configured' ? t('notConfigured') : t('error'));
      }
      load();
    } catch {
      setFlash(t('error'));
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await adminFetch('/social/posts/' + encodeURIComponent(id), { method: 'DELETE' });
      load();
    } finally {
      setBusy(false);
    }
  };

  const statusLabel = (status: string) =>
    status === 'sent'
      ? t('statusSent')
      : status === 'failed'
        ? t('statusFailed')
        : status === 'cancelled'
          ? t('statusCancelled')
          : t('statusPending');

  const statusTone = (status: string) =>
    status === 'sent'
      ? 'emerald'
      : status === 'failed'
        ? 'red'
        : status === 'cancelled'
          ? 'ocean'
          : 'gold';

  return (
    <div className="mt-8 rounded-2xl border border-line-soft bg-white p-6 shadow-sm">
      <h3 className="mb-1 font-display text-lg font-bold text-ocean-700">{t('title')}</h3>
      <p className="mb-4 text-xs text-ocean-400">{t('hint')}</p>

      <div className="grid gap-3 sm:grid-cols-2">
        <input
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder={t('caption')}
          aria-label={t('caption')}
          className="rounded-xl border border-line px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none sm:col-span-2"
        />
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder={t('url')}
          aria-label={t('url')}
          dir="ltr"
          className="rounded-xl border border-line px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
        />
        <input
          type="datetime-local"
          value={scheduledAt}
          onChange={(e) => setScheduledAt(e.target.value)}
          aria-label={t('scheduleAt')}
          className="rounded-xl border border-line px-3 py-2.5 text-sm"
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {PLATFORMS.map((platform) => (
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
            {platform}
          </label>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          onClick={enqueue}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          <CalendarClock className="h-4 w-4" aria-hidden="true" /> {t('addToQueue')}
        </button>
        {flash && <span className="text-xs font-bold text-ocean-600">{flash}</span>}
      </div>

      <ul className="mt-4 divide-y divide-line-soft text-sm">
        {posts.length === 0 ? (
          <li className="py-6 text-center text-ocean-400">{t('empty')}</li>
        ) : (
          posts.map((post) => (
            <li key={post.id} className="flex flex-wrap items-center gap-2 py-3">
              <AdminBadge tone={statusTone(post.status)}>{statusLabel(post.status)}</AdminBadge>
              <span className="text-xs font-bold text-ocean-500" dir="ltr">
                {post.platforms}
              </span>
              <span className="min-w-40 flex-1 truncate text-ocean-700">
                {post.caption || post.url}
              </span>
              <span className="text-xs text-ocean-400" dir="ltr">
                {post.scheduled_at
                  ? new Date(
                      /[TZ]/.test(post.scheduled_at)
                        ? post.scheduled_at
                        : post.scheduled_at.replace(' ', 'T') + 'Z'
                    ).toLocaleString('en-GB')
                  : ''}
              </span>
              {post.status === 'pending' && (
                <>
                  <button
                    onClick={() => publishNow(post.id)}
                    disabled={busy}
                    className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
                  >
                    <Send className="h-3 w-3" aria-hidden="true" /> {t('publishNow')}
                  </button>
                  <button
                    onClick={() => cancel(post.id)}
                    disabled={busy}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-60"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" /> {t('cancelPost')}
                  </button>
                </>
              )}
              {post.status === 'failed' && post.result ? (
                <span className="w-full text-[11px] text-red-500" dir="ltr">
                  {post.result}
                </span>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
