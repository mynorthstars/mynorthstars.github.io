'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Bot,
  Loader2,
  MapPin,
  MessageCircle,
  Send,
  Sparkles,
  X
} from 'lucide-react';

import { buildSystemPrompt } from '@/data/chinChaoPrompt';
import {
  isExplicitNavigationRequest,
  splitGoTag,
  stripGoTags,
  type NavigationTarget
} from '@/data/navigationTargets';
import {
  PACKAGES,
  WHATSAPP_NUMBER,
  depositFor,
  findPackagesInText,
  priceLabel,
  type PackageInfo
} from '@/data/packages';
import type { ChatTurn, ChinChaoOutbound, ProgressEvent } from '@/workers/chinChao.protocol';

// Workers AI fallback (no external API key) used when WebGPU is unavailable.
const SERVER_CHAT_URL = 'https://northstars.my/api/chin-chao';

type Status = 'idle' | 'loading' | 'ready' | 'error';
type ChatMode = 'local' | 'server';
type ErrorCode = 'no_webgpu' | 'quota' | 'load_failed' | 'stalled' | 'unknown' | '';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  /** Validated navigation target parsed from a [GO:<id>] tag. */
  target?: NavigationTarget;
}

const TR = {
  ar: {
    title: 'Chin-Chao',
    subtitle: 'مساعد اختيار الباقات',
    start: 'ابدأ Chin-Chao',
    downloadNote:
      'تنزيل لمرة واحدة ≈ 500 ميجابايت يُحفظ في متصفحك (Cache)، ثم تعمل الدردشة على جهازك دون إرسال رسائلك لأي خادم.',
    loadingTitle: 'جاري تحميل النموذج…',
    preparing: 'جاري التهيئة…',
    download: 'تنزيل',
    loadingHint: 'قد يستغرق أول تحميل عدة دقائق حسب سرعة الإنترنت.',
    greeting:
      'مرحبًا! أنا «تشين-تشاو» مساعد اختيار الباقات في نورث ستار. أخبرني عن وجهتك، عدد الأيام، عدد المسافرين وميزانيتك التقريبية، وسأقترح عليك الباقة المناسبة.',
    placeholder: 'اكتب رسالتك...',
    send: 'إرسال',
    thinking: 'يكتب…',
    unsupportedTitle: 'المساعد غير متاح على هذا المتصفح',
    noWebgpu:
      'متصفحك لا يدعم WebGPU المطلوب لتشغيل النموذج. جرّب Chrome أو Edge على الحاسوب، أو اختر باقة يدويًا من الأسفل.',
    quota:
      'لا توجد مساحة كافية في متصفحك لتنزيل النموذج (~500 ميجابايت). فرّغ مساحة التخزين أو اختر باقة يدويًا من الأسفل.',
    loadFailed: 'تعذر تحميل النموذج. تحقق من اتصالك بالإنترنت وحاول مرة أخرى، أو اختر باقة يدويًا.',
    retry: 'إعادة المحاولة',
    serverFallbackCta: 'المتابعة عبر خادم نورث ستار (مجاني، دون تنزيل)',
    serverMode: 'وضع الخادم',
    replyFailed: 'تعذر توليد الرد. حاول مرة أخرى.',
    stalled: 'توقف النموذج عن الاستجابة على هذا الجهاز. اختر باقة يدويًا أو حاول مرة أخرى.',
    slowHint: 'الرد يستغرق وقتًا أطول من المعتاد…',
    keepWaiting: 'استمر بالانتظار',
    cancel: 'إلغاء',
    fallbackTitle: 'اختر باقة يدويًا',
    fallbackHint: 'اختر باقة لعرض السعر والتواصل عبر واتساب.',
    choosePackage: '— اختر باقة —',
    deposit: 'دفعة حجز 20%:',
    bookWhatsapp: 'احجز عبر واتساب',
    close: 'إغلاق',
    open: 'افتح Chin-Chao',
    errorDetail: 'تفاصيل',
    poweredBy: 'Qwen3.5 0.8B · يعمل محليًا في متصفحك'
  },
  en: {
    title: 'Chin-Chao',
    subtitle: 'Package selector assistant',
    start: 'Start Chin-Chao',
    downloadNote:
      'One-time ≈500MB download cached in your browser, then the chat runs locally on your device – your messages are never sent to a server.',
    loadingTitle: 'Loading the model…',
    preparing: 'Initializing…',
    download: 'Download',
    loadingHint: 'The first download can take a few minutes depending on your connection.',
    greeting:
      'Hi! I am Chin-Chao, NorthStar’s package selector. Tell me your destination, number of days, travellers and rough budget, and I will suggest a suitable package.',
    placeholder: 'Type your message...',
    send: 'Send',
    thinking: 'Typing…',
    unsupportedTitle: 'Assistant unavailable in this browser',
    noWebgpu:
      'Your browser does not support WebGPU, which the model needs. Try Chrome or Edge on desktop, or pick a package manually below.',
    quota:
      'Not enough browser storage for the ~500MB model. Free up space or pick a package manually below.',
    loadFailed:
      'The model could not be loaded. Check your internet connection and retry, or pick a package manually.',
    retry: 'Retry',
    serverFallbackCta: 'Continue via NorthStar server (free, no download)',
    serverMode: 'Server mode',
    replyFailed: 'Could not generate a reply. Please try again.',
    stalled: 'The model stopped responding on this device. Pick a package manually or try again.',
    slowHint: 'The reply is taking longer than usual…',
    keepWaiting: 'Keep waiting',
    cancel: 'Cancel',
    fallbackTitle: 'Choose a package manually',
    fallbackHint: 'Pick a package to see the price and contact us on WhatsApp.',
    choosePackage: '— Choose a package —',
    deposit: '20% deposit:',
    bookWhatsapp: 'Book via WhatsApp',
    close: 'Close',
    open: 'Open Chin-Chao',
    errorDetail: 'Details',
    poweredBy: 'Qwen3.5 0.8B · runs locally in your browser'
  }
};

export function ChinChaoChat() {
  const [open, setOpen] = useState(false);
  const [uiLang, setUiLang] = useState<'ar' | 'en'>('ar');
  const [status, setStatus] = useState<Status>('idle');
  const [progress, setProgress] = useState<{ file: string; percent: number } | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [streamText, setStreamText] = useState('');
  const [input, setInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const [errorCode, setErrorCode] = useState<ErrorCode>('');
  const [errorDetail, setErrorDetail] = useState('');
  const [fallbackId, setFallbackId] = useState('');

  const workerRef = useRef<Worker | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const loadedRef = useRef(false);
  const progressRef = useRef<Map<string, { loaded: number; total: number }>>(new Map());
  const lastActivityRef = useRef(Date.now());
  const lastUserTextRef = useRef('');
  const hasStreamedRef = useRef(false);
  const [stalled, setStalled] = useState(false);
  const [mode, setMode] = useState<ChatMode>('local');
  const router = useRouter();

  const t = TR[uiLang];
  const fallbackPackage = PACKAGES.find((p) => p.id === fallbackId);
  // Announced to screen readers when idle (the message list itself is not live).
  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');

  useEffect(() => {
    const docLang = document.documentElement.lang || '';
    setUiLang(docLang.startsWith('en') || docLang.startsWith('ms') ? 'en' : 'ar');
  }, []);

  // Keep the message list scrolled to the newest message.
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, streamText, open]);

  // Terminate the worker when the widget unmounts.
  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  // Close the panel with Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Watchdog: if generation produces nothing for 90s, offer to cancel –
  // some GPU/driver combinations stall inside ONNX Runtime without an error.
  useEffect(() => {
    if (!generating || mode === 'server') {
      setStalled(false);
      return;
    }
    const timer = setInterval(() => {
      // After the first token a 30s gap is already a dead decode step;
      // before it, allow 90s for model prefill.
      const idleLimit = hasStreamedRef.current ? 30_000 : 90_000;
      if (Date.now() - lastActivityRef.current > idleLimit) setStalled(true);
    }, 5_000);
    return () => clearInterval(timer);
  }, [generating, mode]);

  const cancelGeneration = () => {
    workerRef.current?.terminate();
    workerRef.current = null;
    loadedRef.current = false;
    setGenerating(false);
    setStreamText('');
    setStalled(false);
    setStatus('error');
    setErrorCode('stalled');
    setErrorDetail('');
  };

  // Aggregate progress across every downloaded file (the model has several).
  const overallPercent = () => {
    let loaded = 0;
    let total = 0;
    progressRef.current.forEach((entry) => {
      loaded += entry.loaded;
      total += entry.total;
    });
    return total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
  };

  const handleProgress = (payload: ProgressEvent) => {
    const file = (payload.file || payload.name || '').split('/').pop() || '';
    if (
      payload.status === 'progress' &&
      file &&
      typeof payload.loaded === 'number' &&
      typeof payload.total === 'number' &&
      payload.total > 0
    ) {
      progressRef.current.set(file, { loaded: payload.loaded, total: payload.total });
      setProgress({ file, percent: overallPercent() });
    } else if (payload.status === 'done' && file) {
      const entry = progressRef.current.get(file);
      if (entry) {
        entry.loaded = entry.total;
        setProgress({ file, percent: overallPercent() });
      }
    }
  };

  /**
   * Jump to a whitelisted target:
   *  - different route → router.push(href) (the destination handles ?tab/#hash)
   *  - same route + tab → activate the tab (URL + event), wait a frame, scroll
   *  - same route → smooth scroll and a 2s highlight ring
   */
  const executeTarget = (target: NavigationTarget) => {
    const [pathPartRaw, hash = ''] = target.href.split('#');
    const targetPath = (pathPartRaw || '').split('?')[0] || '/';
    const normalize = (p: string) => p.replace(/\/+$/, '') || '/';
    if (normalize(targetPath) !== normalize(window.location.pathname)) {
      router.push(target.href);
      return;
    }
    const scroll = () => {
      const el = document.getElementById(target.sectionId);
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      el.classList.add('chin-chao-highlight');
      window.setTimeout(() => el.classList.remove('chin-chao-highlight'), 2100);
    };
    if (target.tabId) {
      window.dispatchEvent(new CustomEvent('northstar:tab', { detail: { tab: target.tabId } }));
      const url = new URL(window.location.href);
      url.searchParams.set('tab', target.tabId);
      if (hash) url.hash = hash;
      window.history.replaceState({}, '', url.toString());
      requestAnimationFrame(() => requestAnimationFrame(scroll));
    } else {
      scroll();
    }
  };

  const start = () => {
    if (workerRef.current) return;
    setStatus('loading');
    setErrorCode('');
    setErrorDetail('');
    setProgress(null);
    loadedRef.current = false;
    progressRef.current = new Map();

    const worker = new Worker(new URL('../../workers/chinChao.worker.ts', import.meta.url));
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<ChinChaoOutbound>) => {
      const msg = event.data;
      if (msg.type === 'progress') {
        handleProgress(msg.payload);
      } else if (msg.type === 'ready') {
        loadedRef.current = true;
        setStatus('ready');
        setProgress(null);
        setMessages([{ role: 'assistant', content: TR[uiLang].greeting }]);
      } else if (msg.type === 'token') {
        lastActivityRef.current = Date.now();
        hasStreamedRef.current = true;
        setStreamText((prev) => prev + msg.text);
      } else if (msg.type === 'done') {
        const { text: cleanText, target } = splitGoTag(msg.text || '');
        if (cleanText || target) {
          setMessages((prev) => [
            ...prev,
            { role: 'assistant', content: cleanText || (target ? target.label : ''), target }
          ]);
        }
        // Auto-jump only when the user explicitly asked to go/open/show;
        // otherwise the reply carries a clickable link instead.
        if (target && isExplicitNavigationRequest(lastUserTextRef.current)) {
          executeTarget(target);
        }
        setStreamText('');
        setGenerating(false);
      } else if (msg.type === 'error') {
        if (msg.code === 'no_webgpu' || msg.code === 'quota' || !loadedRef.current) {
          // The model never loaded – show the fallback screen.
          setStatus('error');
          setErrorCode(msg.code);
          setErrorDetail(msg.message);
          loadedRef.current = false;
          workerRef.current?.terminate();
          workerRef.current = null;
        } else {
          // A reply failed but the model is loaded – keep the worker alive.
          setErrorCode(msg.code);
          setErrorDetail(msg.message);
          setStreamText('');
        }
        setGenerating(false);
      }
    };

    worker.onerror = () => {
      setStatus('error');
      setErrorCode('load_failed');
      setErrorDetail('');
      workerRef.current?.terminate();
      workerRef.current = null;
    };

    worker.postMessage({ type: 'load' });
  };

  /** Workers AI fallback – same prompt and [GO:] parsing as the local model. */
  const requestServerReply = async (content: string, turns: ChatTurn[]) => {
    try {
      const res = await fetch(SERVER_CHAT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'system', content: buildSystemPrompt() }, ...turns]
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'server_error');
      const { text: cleanText, target } = splitGoTag(data.reply || '');
      if (cleanText || target) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: cleanText || (target ? target.label : ''), target }
        ]);
      }
      if (target && isExplicitNavigationRequest(content)) executeTarget(target);
    } catch {
      setErrorCode('unknown');
      setErrorDetail('');
    } finally {
      setGenerating(false);
    }
  };

  const send = (text: string) => {
    const content = text.trim();
    if (!content || generating || status !== 'ready') return;
    const worker = workerRef.current;
    if (mode === 'local' && !worker) return;
    const next: Message[] = [...messages, { role: 'user', content }];
    lastUserTextRef.current = content;
    setMessages(next);
    setInput('');
    setGenerating(true);
    setStreamText('');
    setErrorCode('');
    setStalled(false);
    lastActivityRef.current = Date.now();
    hasStreamedRef.current = false;
    const turns: ChatTurn[] = next.map((m) => ({ role: m.role, content: m.content }));
    if (mode === 'server') {
      void requestServerReply(content, turns);
      return;
    }
    worker?.postMessage({ type: 'generate', messages: turns });
  };

  const reset = () => {
    workerRef.current?.terminate();
    workerRef.current = null;
    loadedRef.current = false;
    progressRef.current = new Map();
    setMode('local');
    setStatus('idle');
    setMessages([]);
    setStreamText('');
    setProgress(null);
    setErrorCode('');
    setErrorDetail('');
    setGenerating(false);
  };

  const whatsappHref = (pkg: PackageInfo) =>
    'https://wa.me/' +
    WHATSAPP_NUMBER +
    '?text=' +
    encodeURIComponent('أرغب بمعرفة المزيد عن: ' + pkg.name);

  const errorMessage =
    errorCode === 'no_webgpu'
      ? t.noWebgpu
      : errorCode === 'quota'
        ? t.quota
        : errorCode === 'stalled'
          ? t.stalled
          : t.loadFailed;

  const renderChips = (text: string, key: string) => {
    const matches = findPackagesInText(text);
    if (!matches.length) return null;
    return (
      <div key={key} className="mt-2 flex flex-wrap gap-1.5">
        {matches.map((pkg) => (
          <button
            key={pkg.id}
            type="button"
            data-testid="package-chip"
            onClick={() => send((uiLang === 'ar' ? 'أرغب في: ' : 'I want: ') + pkg.name)}
            disabled={generating}
            className="inline-flex items-center gap-1 rounded-full border border-gold-300 bg-gold-50 px-2.5 py-1 text-[11px] font-bold text-gold-700 transition-colors hover:bg-gold-100 disabled:opacity-50"
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {pkg.name}
          </button>
        ))}
      </div>
    );
  };

  return (
    <>
      {/* Floating launcher */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? t.close : t.open}
        aria-expanded={open}
        data-testid="chin-chao-launcher"
        className="fixed bottom-4 end-4 z-[70] inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg transition-transform hover:scale-105 hover:bg-emerald-700"
      >
        {open ? (
          <X className="h-6 w-6" aria-hidden="true" />
        ) : (
          <MessageCircle className="h-6 w-6" aria-hidden="true" />
        )}
      </button>

      {open && (
        <section
          aria-label={t.title}
          className="fixed bottom-20 end-4 z-[70] flex h-[min(34rem,72vh)] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-2xl"
        >
          {/* Header */}
          <header className="flex items-center gap-2 bg-ocean-900 px-4 py-3 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="flex-1">
              <h2 className="font-display text-sm font-bold leading-tight">{t.title}</h2>
              <p className="text-[11px] text-sand-100/70">{t.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.close}
              className="rounded-lg p-1.5 text-sand-100/70 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          {/* Idle */}
          {status === 'idle' && (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <Sparkles className="h-7 w-7" aria-hidden="true" />
              </span>
              <button
                type="button"
                onClick={start}
                data-testid="chin-chao-start"
                className="rounded-full bg-emerald-600 px-6 py-3 font-display text-sm font-bold text-white transition-colors hover:bg-emerald-700"
              >
                {t.start}
              </button>
              <p className="text-xs leading-relaxed text-ocean-500">{t.downloadNote}</p>
              <button
                type="button"
                onClick={() => {
                  setMode('server');
                  setStatus('ready');
                  setMessages([{ role: 'assistant', content: t.greeting }]);
                }}
                className="text-xs font-bold text-emerald-700 underline hover:no-underline"
              >
                {t.serverFallbackCta}
              </button>
            </div>
          )}

          {/* Loading */}
          {status === 'loading' && (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-600" aria-hidden="true" />
              <p className="font-display text-sm font-bold text-ocean-700">{t.loadingTitle}</p>
              <div className="w-full">
                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress?.percent ?? 0}
                  className="h-2.5 w-full overflow-hidden rounded-full bg-sand-200"
                >
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${progress?.percent ?? 5}%` }}
                  />
                </div>
                <div
                  className="mt-1.5 flex items-center justify-between text-[11px] text-ocean-400"
                  dir="ltr"
                >
                  <span className="truncate">{progress?.file || t.preparing}</span>
                  <span>{progress ? `${progress.percent}%` : ''}</span>
                </div>
              </div>
              <p className="text-xs text-ocean-400">{t.loadingHint}</p>
            </div>
          )}

          {/* Unsupported / error – with a manual package selector fallback */}
          {status === 'error' && (
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
              <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-red-700">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold">{t.unsupportedTitle}</p>
                  <p className="mt-1 text-xs leading-relaxed">{errorMessage}</p>
                  {errorDetail ? (
                    <p className="mt-1 text-[10px] text-red-500" dir="ltr">
                      {t.errorDetail}: {errorDetail}
                    </p>
                  ) : null}
                </div>
              </div>
              <button
                type="button"
                onClick={reset}
                className="self-start rounded-full border border-emerald-200 px-4 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
              >
                {t.retry}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('server');
                  setStatus('ready');
                  setMessages([{ role: 'assistant', content: t.greeting }]);
                  setErrorCode('');
                  setErrorDetail('');
                }}
                className="self-start rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                {t.serverFallbackCta}
              </button>

              <div
                data-testid="chin-chao-fallback"
                className="rounded-xl border border-emerald-100 p-3"
              >
                <p className="mb-1 text-sm font-bold text-ocean-700">{t.fallbackTitle}</p>
                <p className="mb-2 text-[11px] text-ocean-400">{t.fallbackHint}</p>
                <select
                  value={fallbackId}
                  onChange={(e) => setFallbackId(e.target.value)}
                  className="w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm text-ocean-700 focus:border-emerald-400 focus:outline-none"
                >
                  <option value="">{t.choosePackage}</option>
                  {PACKAGES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {uiLang === 'ar' ? p.name : p.nameEn} – {p.priceMyr.toLocaleString()} RM
                    </option>
                  ))}
                </select>
                {fallbackPackage && (
                  <div className="mt-3 rounded-lg bg-sand-50 p-3 text-xs text-ocean-600">
                    <p className="font-bold text-ocean-800">{fallbackPackage.name}</p>
                    <p className="mt-0.5">{fallbackPackage.summary}</p>
                    <p className="mt-1 font-bold text-emerald-700">{priceLabel(fallbackPackage)}</p>
                    <p className="text-ocean-400">
                      {t.deposit} {depositFor(fallbackPackage.priceMyr).toLocaleString()} RM
                    </p>
                    <a
                      href={whatsappHref(fallbackPackage)}
                      target="_blank"
                      rel="noopener"
                      className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.bookWhatsapp}
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Ready – chat */}
          {status === 'ready' && (
            <>
              <p className="sr-only" role="status">
                {generating ? t.thinking : lastAssistant?.content || ''}
              </p>
              <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-sand-50 p-4">
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
                  >
                    <div
                      data-testid={m.role === 'assistant' ? 'assistant-message' : 'user-message'}
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-emerald-600 text-white'
                          : 'border border-emerald-100 bg-white text-ocean-800'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.content}</p>
                      {m.role === 'assistant' && renderChips(m.content, 'chips-' + i)}
                      {m.role === 'assistant' && m.target && (
                        <a
                          href={m.target.href}
                          data-testid="go-link"
                          onClick={(e) => {
                            e.preventDefault();
                            if (m.target) executeTarget(m.target);
                          }}
                          className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-100"
                        >
                          <MapPin className="h-3 w-3" aria-hidden="true" />
                          {uiLang === 'ar' ? 'اذهب إلى' : 'Go to'}: {m.target.label}
                        </a>
                      )}
                    </div>
                  </div>
                ))}
                {(streamText || generating) && (
                  <div className="flex justify-start">
                    <div
                      data-testid="streaming-message"
                      className="max-w-[85%] rounded-2xl border border-emerald-100 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ocean-800"
                    >
                      {stripGoTags(streamText) ? (
                        <p className="whitespace-pre-wrap">{stripGoTags(streamText)}</p>
                      ) : (
                        <p className="flex items-center gap-2 text-ocean-400">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          {t.thinking}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {stalled && generating && (
                <div className="mx-3 mb-1 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gold-50 px-3 py-2 text-xs font-bold text-gold-700">
                  <span>{t.slowHint}</span>
                  <span className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        lastActivityRef.current = Date.now();
                        setStalled(false);
                      }}
                      className="underline hover:no-underline"
                    >
                      {t.keepWaiting}
                    </button>
                    <button
                      type="button"
                      onClick={cancelGeneration}
                      className="text-red-600 underline hover:no-underline"
                    >
                      {t.cancel}
                    </button>
                  </span>
                </div>
              )}

              {errorCode && (
                <div
                  role="alert"
                  className="mx-3 mb-1 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600"
                >
                  {t.replyFailed}
                  {errorDetail && (
                    <p className="mt-1 text-[10px] font-normal text-red-500" dir="ltr">
                      {errorDetail}
                    </p>
                  )}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send(input);
                }}
                className="flex items-center gap-2 border-t border-emerald-100 bg-white p-3"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t.placeholder}
                  disabled={generating}
                  aria-label={t.placeholder}
                  data-testid="chin-chao-input"
                  className="flex-1 rounded-full border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={generating || !input.trim()}
                  aria-label={t.send}
                  data-testid="chin-chao-send"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                >
                  {generating ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                  )}
                </button>
              </form>
              <p className="border-t border-emerald-50 bg-white px-3 pb-1.5 text-center text-[10px] text-ocean-300">
                {t.poweredBy}
                {mode === 'server' ? ' · ' + t.serverMode : ''}
              </p>
            </>
          )}
        </section>
      )}
    </>
  );
}
