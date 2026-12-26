'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { CalendarClock, Send, Sparkles, Trash2, Wand2 } from 'lucide-react';

import {
  buildSocialManagerPrompt,
  buildSocialTaskMessage,
  draftToQueuePayload,
  parseSocialDrafts,
  SOCIAL_PLATFORMS,
  type SocialDraft,
  type SocialLang,
  type SocialPlatform
} from '@/data/socialAssistant';
import type { ChinChaoInbound, ChinChaoOutbound } from '@/workers/chinChao.protocol';

import { AdminBadge, adminFetch } from './admin-shell';

// Qwen3.5 4B (WebGPU) – same model/settings as the admin management assistant.
const DEFAULT_MODEL = 'onnx-community/Qwen3.5-4B-ONNX';

// A content plan is longer than a chat answer; the worker caps this at 2048.
const GENERATION_MAX_TOKENS = 1100;

const QUICK_BRIEFS: Record<'ar' | 'en', string[]> = {
  ar: ['خطة محتوى أسبوعية للمجموعة', 'ترويج باقات ماليزيا', 'ترويج متجر التراث', 'عرض حليب الصويا'],
  en: [
    'Weekly content plan for the group',
    'Promote our Malaysia packages',
    'Promote the heritage store',
    'Soy milk offer'
  ]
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

export function SocialManager({ lang }: { lang: 'ar' | 'en' }) {
  const t = (ar: string, en: string) => (lang === 'ar' ? ar : en);

  // Model + settings (shared with the local management assistant).
  const [modelId, setModelId] = useState(DEFAULT_MODEL);
  const [fallbackHost, setFallbackHost] = useState('');
  const [socialConfigured, setSocialConfigured] = useState(false);
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState('');

  // Unified publisher settings (e.g. Ayrshare endpoint + API key).
  const [endpointInput, setEndpointInput] = useState('');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [allowedPlatforms, setAllowedPlatforms] = useState<string[]>([]);
  const [savingSettings, setSavingSettings] = useState(false);

  // Brief / request form.
  const [brief, setBrief] = useState('');
  const [count, setCount] = useState(4);
  const [startDate, setStartDate] = useState('');
  const [copyLang, setCopyLang] = useState<SocialLang>(lang === 'ar' ? 'ar' : 'en');
  const [platforms, setPlatforms] = useState<SocialPlatform[]>(['facebook', 'instagram']);

  // Generation.
  const [generating, setGenerating] = useState(false);
  const [streamText, setStreamText] = useState('');
  const [drafts, setDrafts] = useState<SocialDraft[]>([]);

  // Queue + feedback.
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState('');

  const workerRef = useRef<Worker | null>(null);
  const streamRef = useRef('');

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    adminFetch('/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Record<string, unknown> | null) => {
        if (!data) return;
        if (typeof data.localLlmModel === 'string' && data.localLlmModel) {
          setModelId(data.localLlmModel);
        }
        if (typeof data.localLlmFallbackHost === 'string') {
          setFallbackHost(data.localLlmFallbackHost);
        }
        if (typeof data.socialApiEndpoint === 'string') setEndpointInput(data.socialApiEndpoint);
        const savedPlatforms = String(data.socialPlatforms || '')
          .split(',')
          .map((item) => item.trim().toLowerCase())
          .filter(Boolean);
        setAllowedPlatforms(savedPlatforms);
        setSocialConfigured(Boolean(data.socialApiConfigured));
      })
      .catch(() => {});
  }, []);

  const saveSocialSettings = async () => {
    if (savingSettings) return;
    setSavingSettings(true);
    setFlash('');
    try {
      const res = await adminFetch('/settings', {
        method: 'PUT',
        body: JSON.stringify({
          socialApiEndpoint: endpointInput,
          socialPlatforms: allowedPlatforms.join(','),
          ...(apiKeyInput.trim() ? { socialApiKey: apiKeyInput } : {})
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFlash(
          data.error === 'invalid_social_endpoint'
            ? t(
                'رابط خدمة النشر غير صالح (يجب أن يبدأ بـ https://)',
                'Invalid publisher endpoint (must start with https://)'
              )
            : t('حدث خطأ، يُرجى المحاولة مرة أخرى.', 'An error occurred. Please try again.')
        );
        return;
      }
      if (apiKeyInput.trim()) setSocialConfigured(true);
      setApiKeyInput('');
      setFlash(t('تم حفظ إعدادات النشر.', 'Publishing settings saved.'));
    } catch {
      setFlash(t('حدث خطأ، يُرجى المحاولة مرة أخرى.', 'An error occurred. Please try again.'));
    } finally {
      setSavingSettings(false);
    }
  };

  const toggleAllowedPlatform = (platform: string) =>
    setAllowedPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((item) => item !== platform) : [...prev, platform]
    );

  const loadQueue = useCallback(() => {
    adminFetch('/social/posts')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { posts?: SocialPost[] } | null) => {
        if (data) setPosts(data.posts || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const ensureWorker = (): Worker => {
    if (workerRef.current) return workerRef.current;
    const worker = new Worker(new URL('../../workers/chinChao.worker.ts', import.meta.url), {
      type: 'module'
    });
    worker.onmessage = (event: MessageEvent<ChinChaoOutbound>) => {
      const message = event.data;
      if (message.type === 'progress') {
        const percent =
          message.payload.progress != null ? Math.round(message.payload.progress) : null;
        setProgress(
          t('جارٍ تنزيل النموذج', 'Downloading the model') +
            (percent != null ? ' ' + percent + '%' : '…')
        );
      } else if (message.type === 'ready') {
        setReady(true);
        setProgress('');
      } else if (message.type === 'token') {
        streamRef.current += message.text;
        setStreamText(streamRef.current);
      } else if (message.type === 'done') {
        setGenerating(false);
        const parsed = parseSocialDrafts(message.text || streamRef.current);
        setDrafts(parsed);
        streamRef.current = '';
        setStreamText('');
        if (!parsed.length) {
          setError(
            t(
              'تعذّر قراءة المنشورات من رد النموذج. جرّبوا صياغة أوضح.',
              'Could not read posts from the model reply. Try a clearer brief.'
            )
          );
        }
      } else if (message.type === 'error') {
        setGenerating(false);
        setProgress('');
        setError(message.message);
      }
    };
    workerRef.current = worker;
    return worker;
  };

  const togglePlatform = (platform: SocialPlatform) =>
    setPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((item) => item !== platform) : [...prev, platform]
    );

  const generate = () => {
    if (!brief.trim() || generating) return;
    setGenerating(true);
    setError('');
    setFlash('');
    setDrafts([]);
    streamRef.current = '';
    setStreamText('');
    const worker = ensureWorker();
    if (!ready) {
      worker.postMessage({
        type: 'load',
        modelId,
        fallbackHost: fallbackHost || undefined
      } satisfies ChinChaoInbound);
    }
    const parsedStart = startDate ? new Date(startDate) : null;
    const startIso =
      parsedStart && !Number.isNaN(parsedStart.getTime()) ? parsedStart.toISOString() : undefined;
    worker.postMessage({
      type: 'generate',
      messages: [
        {
          role: 'user',
          content: buildSocialTaskMessage({
            brief,
            platforms,
            startDate: startIso,
            count,
            lang: copyLang
          })
        }
      ],
      systemPrompt: buildSocialManagerPrompt(copyLang),
      maxNewTokens: GENERATION_MAX_TOKENS
    } satisfies ChinChaoInbound);
  };

  const queueDraft = async (index: number) => {
    const draft = drafts[index];
    if (!draft || busy) return;
    setBusy(true);
    setFlash('');
    try {
      const res = await adminFetch('/social/posts', {
        method: 'POST',
        body: JSON.stringify(draftToQueuePayload(draft))
      });
      if (!res.ok) {
        setFlash(t('حدث خطأ، يُرجى المحاولة مرة أخرى.', 'An error occurred. Please try again.'));
        return;
      }
      setDrafts((prev) => prev.filter((_, i) => i !== index));
      setFlash(t('أُضيف إلى الجدول', 'Added to the queue'));
      loadQueue();
    } catch {
      setFlash(t('حدث خطأ، يُرجى المحاولة مرة أخرى.', 'An error occurred. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const queueAll = async () => {
    if (!drafts.length || busy) return;
    setBusy(true);
    setFlash('');
    const remaining: SocialDraft[] = [];
    let added = 0;
    try {
      for (const draft of drafts) {
        try {
          const res = await adminFetch('/social/posts', {
            method: 'POST',
            body: JSON.stringify(draftToQueuePayload(draft))
          });
          if (res.ok) added += 1;
          else remaining.push(draft);
        } catch {
          remaining.push(draft);
        }
      }
      // Keep drafts that failed so the admin can retry them.
      setDrafts(remaining);
      if (added) {
        setFlash(t('أُضيفت المنشورات إلى الجدول', 'Posts added to the queue'));
        loadQueue();
      }
      if (!added) {
        setFlash(t('حدث خطأ، يُرجى المحاولة مرة أخرى.', 'An error occurred. Please try again.'));
      }
    } finally {
      setBusy(false);
    }
  };

  const boardDraft = (index: number, caption: string) =>
    setDrafts((prev) => prev.map((draft, i) => (i === index ? { ...draft, caption } : draft)));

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
        setFlash(
          data.reason === 'social_not_configured'
            ? t(
                'خدمة النشر غير مهيأة – أضيفوا المفتاح في الإعدادات.',
                'Publishing is not configured – add the key in settings.'
              )
            : t('حدث خطأ، يُرجى المحاولة مرة أخرى.', 'An error occurred. Please try again.')
        );
      }
      loadQueue();
    } catch {
      setFlash(t('حدث خطأ، يُرجى المحاولة مرة أخرى.', 'An error occurred. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await adminFetch('/social/posts/' + encodeURIComponent(id), { method: 'DELETE' });
      loadQueue();
    } finally {
      setBusy(false);
    }
  };

  const statusLabel = (status: string) =>
    status === 'sent'
      ? t('تم النشر', 'Sent')
      : status === 'failed'
        ? t('فشل', 'Failed')
        : status === 'cancelled'
          ? t('ملغى', 'Cancelled')
          : t('مجدول', 'Scheduled');

  const statusTone = (status: string): 'emerald' | 'red' | 'ocean' | 'gold' =>
    status === 'sent'
      ? 'emerald'
      : status === 'failed'
        ? 'red'
        : status === 'cancelled'
          ? 'ocean'
          : 'gold';

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-line-soft bg-white p-5 shadow-sm">
        <h3 className="mb-1 font-display text-base font-bold text-ocean-800">
          {t('إعدادات النشر على وسائل التواصل', 'Social publishing settings')}
        </h3>
        <p className="mb-3 text-xs text-ocean-400">
          {t(
            'ألصقوا رابط خدمة النشر الموحدة (مثل Ayrshare) ومفتاح API ثم اختاروا المنصات المسموحة. تعمل مع YouTube وFacebook وInstagram وTikTok وX وLinkedIn وTelegram وWhatsApp وPinterest وSnapchat وWeChat وThreads وBluesky وReddit وLine.',
            'Paste the unified publisher endpoint (e.g. Ayrshare) and API key, then pick the allowed platforms. Works with YouTube, Facebook, Instagram, TikTok, X, LinkedIn, Telegram, WhatsApp, Pinterest, Snapchat, WeChat, Threads, Bluesky, Reddit and Line.'
          )}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            value={endpointInput}
            onChange={(e) => setEndpointInput(e.target.value)}
            placeholder="https://api.ayrshare.com/api/post"
            aria-label={t('رابط خدمة النشر', 'Publishing endpoint')}
            dir="ltr"
            className="rounded-xl border border-line px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <input
            type="password"
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            placeholder={
              t('مفتاح API (سرّي)', 'API key (secret)') +
              (socialConfigured ? ' · ' + t('مهيأ', 'configured') : '')
            }
            aria-label={t('مفتاح API', 'API key')}
            dir="ltr"
            autoComplete="new-password"
            className="rounded-xl border border-line px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SOCIAL_PLATFORMS.map((platform) => (
            <label
              key={platform}
              className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-[11px] font-bold text-ocean-600"
            >
              <input
                type="checkbox"
                checked={allowedPlatforms.includes(platform)}
                onChange={() => toggleAllowedPlatform(platform)}
                className="h-3.5 w-3.5 accent-emerald-600"
              />
              {platform}
            </label>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={saveSocialSettings}
            disabled={savingSettings}
            data-testid="social-settings-save"
            className="rounded-full bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {savingSettings
              ? t('جارٍ الحفظ…', 'Saving…')
              : t('حفظ إعدادات النشر', 'Save publishing settings')}
          </button>
          <span className="text-[11px] font-bold text-ocean-400">
            {t('اتركوا المنصات فارغة للسماح بالكل', 'Leave platforms empty to allow all')}
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-line-soft bg-white p-5 shadow-sm">
        <div className="mb-1 flex items-center gap-2">
          <Wand2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-ocean-800">
            {t('منسّق ومدير وسائل التواصل (ذكاء اصطناعي)', 'AI social media coordinator & manager')}
          </h3>
        </div>
        <p className="mb-4 text-xs text-ocean-400">
          {t(
            'اكتبوا موجز الحملة، فيجهّز المساعد المحلي (Qwen3.5 4B) منشورات جاهزة للجدولة عبر المنصات المختارة — ثم أضيفوها إلى جدول النشر.',
            'Write a campaign brief and the local model (Qwen3.5 4B) drafts posts for your selected platforms — then add them to the publishing queue.'
          )}
        </p>
        <p className="mb-4 text-[11px] font-bold text-ocean-500" dir="ltr">
          {modelId} {ready ? '· ready' : ''}
          {fallbackHost ? ' · mirror: ' + fallbackHost : ''}
          {!socialConfigured ? ' · ' + t('خدمة النشر غير مهيأة', 'publishing not configured') : ''}
        </p>

        <div className="mb-3 flex flex-wrap gap-1.5">
          {QUICK_BRIEFS[lang].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setBrief(preset)}
              className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" /> {preset}
            </button>
          ))}
        </div>

        <textarea
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          rows={3}
          placeholder={t(
            'مثال: خطة منشورات لأسبوع كامل للترويج لباقات ماليزيا…',
            'Example: a one-week content plan promoting our Malaysia packages…'
          )}
          aria-label={t('موجز الحملة', 'Campaign brief')}
          className="w-full rounded-xl border border-line px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
        />

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-[11px] font-bold text-ocean-500">
            {t('عدد المنشورات', 'Posts')}
            <input
              type="number"
              min={1}
              max={8}
              value={count}
              onChange={(e) => setCount(Math.min(8, Math.max(1, Number(e.target.value) || 1)))}
              className="w-16 rounded-lg border border-line px-2 py-1 text-xs"
            />
          </label>
          <label className="flex items-center gap-1.5 text-[11px] font-bold text-ocean-500">
            {t('لغة النص', 'Copy language')}
            <select
              value={copyLang}
              onChange={(e) => setCopyLang(e.target.value as SocialLang)}
              className="rounded-lg border border-line bg-white px-2 py-1 text-xs font-bold text-ocean-700"
            >
              <option value="ar">العربية</option>
              <option value="en">English</option>
              <option value="ms">Bahasa Melayu</option>
            </select>
          </label>
          <label className="flex items-center gap-1.5 text-[11px] font-bold text-ocean-500">
            {t('أول موعد (اختياري)', 'First date (optional)')}
            <input
              type="datetime-local"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-lg border border-line px-2 py-1 text-xs"
            />
          </label>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {SOCIAL_PLATFORMS.map((platform) => (
            <label
              key={platform}
              className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-[11px] font-bold text-ocean-600"
            >
              <input
                type="checkbox"
                checked={platforms.includes(platform)}
                onChange={() => togglePlatform(platform)}
                className="h-3.5 w-3.5 accent-emerald-600"
              />
              {platform}
            </label>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={generate}
            disabled={generating || !brief.trim()}
            data-testid="social-generate"
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {generating ? t('جارٍ التوليد…', 'Generating…') : t('توليد المنشورات', 'Generate posts')}
          </button>
          {progress && <span className="text-xs font-bold text-gold-600">{progress}</span>}
          {flash && <span className="text-xs font-bold text-ocean-600">{flash}</span>}
        </div>
        {generating && streamText && (
          <pre
            className="mt-3 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-xl bg-sand-50 p-3 text-[11px] text-ocean-500"
            dir="auto"
          >
            {streamText}
          </pre>
        )}
        {error && (
          <p role="alert" className="mt-3 text-xs font-bold text-red-600">
            {error}
          </p>
        )}
      </div>

      {drafts.length > 0 && (
        <div className="rounded-2xl border border-line-soft bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-ocean-800">
              {t('منشورات مقترحة', 'Suggested posts')}
            </h3>
            <button
              type="button"
              onClick={queueAll}
              disabled={busy}
              data-testid="social-queue-all"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              {t('أضف الكل إلى الجدول', 'Add all to queue')}
            </button>
          </div>
          <ul className="space-y-3">
            {drafts.map((draft, index) => (
              <li key={index} className="rounded-xl border border-line-soft p-3">
                <textarea
                  value={draft.caption}
                  onChange={(e) => boardDraft(index, e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  dir="auto"
                />
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-ocean-500">
                  <span className="font-bold">{draft.platforms.join(' · ')}</span>
                  {draft.url && (
                    <span dir="ltr" className="truncate">
                      {draft.url}
                    </span>
                  )}
                  {draft.scheduledAt && (
                    <span dir="ltr">{new Date(draft.scheduledAt).toLocaleString('en-GB')}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => queueDraft(index)}
                    disabled={busy}
                    data-testid="social-queue-draft"
                    className="ms-auto inline-flex items-center gap-1 rounded-lg border border-emerald-600 px-3 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
                  >
                    <CalendarClock className="h-3 w-3" aria-hidden="true" />
                    {t('أضف إلى الجدول', 'Add to queue')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-2xl border border-line-soft bg-white p-5 shadow-sm">
        <h3 className="mb-3 font-display text-base font-bold text-ocean-800">
          {t('جدول النشر', 'Publishing queue')}
        </h3>
        <ul className="divide-y divide-line-soft text-sm">
          {posts.length === 0 ? (
            <li className="py-6 text-center text-ocean-400">{t('لا توجد منشورات', 'No posts')}</li>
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
                      type="button"
                      onClick={() => publishNow(post.id)}
                      disabled={busy}
                      className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
                    >
                      <Send className="h-3 w-3" aria-hidden="true" />
                      {t('نشر الآن', 'Publish now')}
                    </button>
                    <button
                      type="button"
                      onClick={() => cancel(post.id)}
                      disabled={busy}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-60"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      {t('إلغاء', 'Cancel')}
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
    </div>
  );
}
