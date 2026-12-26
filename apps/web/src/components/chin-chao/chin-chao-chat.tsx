'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, MapPin, MessageCircle, Send, ShoppingBag, X } from 'lucide-react';

import { localizePath } from '@northstars/i18n';

import { buildSystemPrompt } from '@/data/chinChaoPrompt';
import { matchFaq } from '@/data/chatFaq';
import {
  detectLeaderQuestion,
  dropOffTopicLead,
  isGreeting,
  splitEmails,
  stripArabic
} from '@/data/chatIntents';
import { retrieveKnowledge } from '@/data/knowledgeVault';
import { findStoreProductsInText } from '@/data/storeProducts';
import {
  isExplicitNavigationRequest,
  splitGoTag,
  stripGoTags,
  targetLabel,
  type NavigationTarget
} from '@/data/navigationTargets';
import {
  depositUrlFor,
  findPackagesInText,
  localizePackageNames,
  packageById,
  PACKAGES,
  paymentUrlFor,
  type PackageInfo
} from '@/data/packages';
import type { ChatTurn } from '@/workers/chinChao.protocol';

// Server-only endpoint. No local model download is offered to regular users.
const SERVER_CHAT_URL = '/api/chin-chao';

/** Levenshtein distance between two strings. */
function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array.from({ length: n + 1 }, () => 0)
  );
  for (let i = 0; i <= m; i++) dp[i]![0] = i;
  for (let j = 0; j <= n; j++) dp[0]![j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i]![j] = dp[i - 1]![j - 1]!;
      } else {
        dp[i]![j] = Math.min(dp[i - 1]![j]! + 1, dp[i]![j - 1]! + 1, dp[i - 1]![j - 1]! + 1);
      }
    }
  }
  return dp[m]![n]!;
}

/**
 * Find packages matching the user's text using substring matching first,
 * then fuzzy Levenshtein matching per word for typos (e.g. 'lnakawe' →
 * 'Langkawi'). Returns up to 4 unique matches.
 */
function findPackagesFuzzy(text: string): PackageInfo[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  const words = lower.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2);
  const found: PackageInfo[] = [];
  const seen = new Set<string>();

  for (const pkg of PACKAGES) {
    // Full names only for the substring pass – the bare country word would
    // match every package of that country.
    const needles = [pkg.name, pkg.nameEn].map((n) => n.toLowerCase());
    if (needles.some((n) => lower.includes(n))) {
      if (!seen.has(pkg.id)) {
        found.push(pkg);
        seen.add(pkg.id);
      }
      continue;
    }
    // Fuzzy match a single word against the package's significant words, so a
    // typo like 'lnakawe' still finds Langkawi but a whole sentence never does.
    // The bare country word is excluded – it would match every package there.
    const targets = [...pkg.name.split(' '), ...pkg.nameEn.split(' ')]
      .map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''))
      .filter((w) => w.length > 3 && w !== pkg.country.toLowerCase());
    const hit = words.some((word) =>
      targets.some((target) => {
        const distance = levenshtein(word, target);
        return distance <= Math.max(1, Math.floor(target.length / 4));
      })
    );
    if (hit && !seen.has(pkg.id)) {
      found.push(pkg);
      seen.add(pkg.id);
    }
  }
  return found.slice(0, 4);
}

type Status = 'idle' | 'ready' | 'error';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  /** Validated navigation target parsed from a [GO:<id>] tag. */
  target?: NavigationTarget;
}

const TR = {
  ar: {
    title: 'خادم زربيان',
    subtitle: 'مساعد الباقات والمنتجات والخدمات',
    start: 'ابدأ المحادثة',
    loadingTitle: 'جاري التهيئة…',
    greeting:
      'مرحبًا! أنا خادم زربيان، مساعدك المخصص. سواء كنت تبحث عن منتج أو خدمة أو باقة سفر، أخبرني بما تحتاجه — المنتج أو الخدمة أو الوجهة، وعدد الأيام، وعدد المسافرين، وميزانيتك — وسأقترح عليك الخيار المناسب.',
    placeholder: 'اكتب رسالتك...',
    send: 'إرسال',
    thinking: 'يكتب…',
    replyFailed: 'تعذر توليد الرد. حاول مرة أخرى.',
    retry: 'إعادة المحاولة',
    serverMode: 'عبر الخادم',
    close: 'إغلاق',
    open: 'افتح خادم زربيان',
    bookWhatsapp: 'احجز عبر واتساب',
    payNow: 'ادفع الآن',
    payDeposit: 'ادفع دفعة الحجز (20%)',
    whatsappInfo: 'أو تواصل معنا عبر واتساب:',
    poweredBy: 'Alyafie Group'
  },
  en: {
    title: 'Khadem Zurbian',
    subtitle: 'Package, product & service assistant',
    start: 'Start chat',
    loadingTitle: 'Initializing…',
    greeting:
      'Hello! I am Khadem Zurbian, your dedicated assistant. Whether you need a product, a service or a travel package, tell me what you have in mind — product, service or destination, number of days, number of travellers and your budget — and I will suggest the right option for you.',
    placeholder: 'Type your message...',
    send: 'Send',
    thinking: 'Typing…',
    replyFailed: 'Could not generate a reply. Please try again.',
    retry: 'Retry',
    serverMode: 'Via server',
    close: 'Close',
    open: 'Open Khadem Zurbian',
    bookWhatsapp: 'Book via WhatsApp',
    payNow: 'Pay now',
    payDeposit: 'Pay deposit (20%)',
    whatsappInfo: 'Or contact us on WhatsApp:',
    poweredBy: 'Alyafie Group'
  }
};

const GREETING_REPLY = {
  ar: 'أهلاً بك! كيف أساعدك؟ أخبرني بالمنتج أو الخدمة أو الباقة التي تبحث عنها.',
  en: 'Welcome! How can I help? Tell me the product, service or package you are looking for.'
};

const LEADER_REPLY = {
  ar: {
    yusof:
      'Yusof Nasir Al-Gharamah هو المؤسس والرئيس التنفيذي (CEO) لـ Alyafie Group. البريد: yusof@northstars.my',
    maryam:
      'Maryam Nasir هي قائدة أعلى (Super Admin) في Alyafie Group. البريد: maryam@northstars.my'
  },
  en: {
    yusof:
      'Yusof Nasir Al-Gharamah is the Founder & CEO of Alyafie Group. Email: yusof@northstars.my',
    maryam:
      'Maryam Nasir is a Supreme Leader (Super Admin) at Alyafie Group. Email: maryam@northstars.my'
  }
};

export function ChinChaoChat() {
  const [open, setOpen] = useState(false);
  const [uiLang, setUiLang] = useState<'ar' | 'en'>('ar');
  const [routeLocale, setRouteLocale] = useState<'ar' | 'en' | 'ms'>('ar');
  const [status, setStatus] = useState<Status>('idle');
  const [messages, setMessages] = useState<Message[]>([]);
  const [streamText, setStreamText] = useState('');
  const [input, setInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string>('');
  const [suggestedPackages, setSuggestedPackages] = useState<PackageInfo[]>([]);

  const router = useRouter();
  const listRef = useRef<HTMLDivElement | null>(null);
  const chatPanelRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const t = TR[uiLang];
  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');

  useEffect(() => {
    const docLang = document.documentElement.lang || '';
    const locale = docLang.startsWith('ms') ? 'ms' : docLang.startsWith('en') ? 'en' : 'ar';
    setRouteLocale(locale);
    setUiLang(locale === 'ar' ? 'ar' : 'en');
  }, []);

  // Keep the message list scrolled to the newest message.
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, streamText, open]);

  // Close the panel with Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Move focus into the panel on open (and keep it reachable for keyboard users).
  useEffect(() => {
    if (open) chatPanelRef.current?.focus();
  }, [open]);

  // Put the caret in the typing box as soon as the chat is ready (after
  // "Start chat" or when reopening a conversation), and after each reply.
  useEffect(() => {
    if (open && status === 'ready' && !generating) inputRef.current?.focus();
  }, [open, status, generating]);

  /** Workers AI server fallback – same prompt and [GO:] parsing as the local model. */
  const requestServerReply = async (content: string, turns: ChatTurn[]) => {
    try {
      // Hybrid RAG-lite: pull the most relevant vault sections for this message
      // and hand them to the model next to the core instructions.
      const knowledgeBlock = retrieveKnowledge(content, 6)
        .map((section) => `### ${section.title}\n${uiLang === 'ar' ? section.ar : section.en}`)
        .join('\n\n');
      // A stalled Worker must never leave the composer disabled forever.
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 60000);
      let res: Response;
      try {
        res = await fetch(SERVER_CHAT_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            messages: [
              {
                role: 'system',
                content:
                  buildSystemPrompt(uiLang === 'ar' ? 'ar' : 'en') +
                  (knowledgeBlock
                    ? '\n\n' +
                      (uiLang === 'ar'
                        ? 'معلومات محدثة عن الموقع:'
                        : 'Current website information:') +
                      '\n' +
                      knowledgeBlock
                    : '') +
                  '\n\n' +
                  (uiLang === 'ar'
                    ? 'لغة الواجهة الحالية: العربية.'
                    : 'Current interface language: English.')
              },
              ...turns.slice(-10)
            ]
          })
        });
      } finally {
        window.clearTimeout(timeout);
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'server_error');
      const { text: cleanText, target } = splitGoTag(data.reply || '');
      const replyText =
        routeLocale === 'ar'
          ? cleanText
          : stripArabic(localizePackageNames(cleanText, routeLocale));
      const finalText = dropOffTopicLead(replyText, findStoreProductsInText(replyText).length > 0);
      if (!finalText && !target) {
        setError(t.replyFailed);
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: finalText || (target ? targetLabel(target, routeLocale) : ''),
          target
        }
      ]);
      if (target && isExplicitNavigationRequest(content)) {
        executeTarget(target);
      }
    } catch {
      setError(t.replyFailed);
    } finally {
      setGenerating(false);
    }
  };

  /**
   * Jump to a whitelisted target:
   *  - different route → router.push(href)
   *  - same route + tab → activate the tab, scroll
   *  - same route → smooth scroll and a 2s highlight ring
   */
  const executeTarget = (target: NavigationTarget) => {
    // Stay in the visitor's language (the targets are written as Arabic paths).
    const href = localizePath(target.href, routeLocale);
    const [pathPartRaw, hash = ''] = href.split('#');
    const targetPath = (pathPartRaw || '').split('?')[0] || '/';
    const normalize = (p: string) => p.replace(/\/+$/, '') || '/';
    if (normalize(targetPath) !== normalize(window.location.pathname)) {
      router.push(href);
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

  const send = (text: string) => {
    const content = text.trim();
    if (!content || generating) return;

    const next: Message[] = [...messages, { role: 'user', content }];

    // Find packages mentioned in the user's text to show as clickable capsules.
    // No blocking — basic conversation always works; fuzzy matching only
    // suggests catalog packages for misspelled destinations.
    const matches = findPackagesFuzzy(content);
    setSuggestedPackages(matches);

    setMessages(next);
    setInput('');
    setError('');
    setStreamText('');
    // Greetings are answered locally: instant, no model call, no navigation.
    if (isGreeting(content)) {
      setSuggestedPackages([]);
      setMessages([...next, { role: 'assistant', content: GREETING_REPLY[uiLang] }]);
      return;
    }
    // Leader questions come from the company facts, never from the model.
    const leader = detectLeaderQuestion(content);
    if (leader) {
      setSuggestedPackages([]);
      setMessages([...next, { role: 'assistant', content: LEADER_REPLY[uiLang][leader] }]);
      return;
    }
    // Common visitor questions (identity, booking, contact, romance/honeymoon
    // jokes...) are answered instantly from the FAQ vault — no model call.
    const faq = matchFaq(content);
    if (faq) {
      setSuggestedPackages([]);
      setMessages([...next, { role: 'assistant', content: faq.answer[uiLang] }]);
      return;
    }
    setGenerating(true);
    // Build turns for the Workers AI API. The first message is the assistant
    // greeting, which must be skipped because Workers AI requires roles to
    // alternate system → user → assistant → user → ... (the greeting breaks
    // the alternation if sent as the first non-system message).
    const turns: ChatTurn[] = next.slice(1).map((m) => ({ role: m.role, content: m.content }));
    void requestServerReply(content, turns);
  };

  /** Text as paragraphs and bullet lists, with email addresses linked. */
  const renderText = (text: string) => {
    const nodes: ReactNode[] = [];
    let bullets: string[] = [];
    let bulletStart = 0;
    const inline = (line: string) =>
      splitEmails(line).map((segment, index) =>
        segment.kind === 'email' ? (
          <a
            key={index}
            href={'mailto:' + segment.value}
            dir="ltr"
            className="font-bold text-emerald-700 underline decoration-emerald-300 underline-offset-2 hover:text-emerald-800"
          >
            {segment.value}
          </a>
        ) : (
          <span key={index}>{segment.value}</span>
        )
      );
    const flush = () => {
      if (!bullets.length) return;
      nodes.push(
        <ul key={'ul-' + bulletStart} className="list-disc space-y-1 ps-5 marker:text-emerald-500">
          {bullets.map((item, index) => (
            <li key={index}>{inline(item)}</li>
          ))}
        </ul>
      );
      bullets = [];
    };
    text.split('\n').forEach((line, index) => {
      const trimmed = line.trim();
      if (!trimmed) {
        flush();
        nodes.push(<div key={'gap-' + index} className="h-1" aria-hidden="true" />);
        return;
      }
      const bullet = /^[-•*]\s+(.*)$/.exec(trimmed);
      if (bullet) {
        if (!bullets.length) bulletStart = index;
        bullets.push(bullet[1] || '');
        return;
      }
      flush();
      nodes.push(<p key={'p-' + index}>{inline(line)}</p>);
    });
    flush();
    return nodes;
  };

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
            onClick={() =>
              send(
                (uiLang === 'ar' ? 'أرغب في: ' : 'I want: ') +
                  (routeLocale === 'ar' ? pkg.name : pkg.nameEn)
              )
            }
            disabled={generating}
            className="inline-flex items-center gap-1 rounded-full border border-gold-500 bg-gold-50 px-2.5 py-1 text-[11px] font-bold text-gold-700 transition-colors hover:bg-gold-100 disabled:opacity-50"
          >
            <Send className="h-3 w-3" aria-hidden="true" />
            {routeLocale === 'ar' ? pkg.name : pkg.nameEn}
          </button>
        ))}
      </div>
    );
  };

  /** Direct buy buttons for store products mentioned in a reply. */
  const renderStoreChips = (text: string, key: string) => {
    const matches = findStoreProductsInText(text);
    if (!matches.length) return null;
    return (
      <div key={key} className="mt-2 flex flex-wrap gap-1.5">
        {matches.map((product) => (
          <a
            key={product.id}
            href={product.link}
            target="_blank"
            rel="noopener"
            data-testid="store-buy"
            className="inline-flex items-center gap-1 rounded-full border border-line bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-100"
          >
            <ShoppingBag className="h-3 w-3" aria-hidden="true" />
            {routeLocale === 'ar' ? product.name : product.nameEn} · {product.priceMyr} RM
          </a>
        ))}
      </div>
    );
  };

  const renderPaymentButtons = (target: NavigationTarget) => {
    // Target sectionIds for packages look like "pkg-malaysia-5"; services like "svc-services-0".
    const sectionId = target.sectionId;
    const pkgId = sectionId.replace(/^(pkg-|svc-)/, '');
    if (!pkgId || pkgId === sectionId) return null;
    const pkg = packageById(pkgId);
    if (!pkg) return null;
    const payUrl = paymentUrlFor(pkg.id);
    const depUrl = depositUrlFor(pkg.id);
    if (!payUrl && !depUrl) return null;
    return (
      <div className="mt-2 flex flex-wrap gap-1.5">
        {payUrl && (
          <a
            href={payUrl}
            target="_blank"
            rel="noopener"
            data-testid="pay-now"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white transition-colors hover:bg-emerald-700"
          >
            <MessageCircle className="h-3 w-3" aria-hidden="true" />
            {t.payNow}
          </a>
        )}
        {depUrl && (
          <a
            href={depUrl}
            target="_blank"
            rel="noopener"
            data-testid="pay-deposit"
            className="inline-flex items-center gap-1.5 rounded-full border border-gold-400 bg-gold-50 px-3 py-1 text-[11px] font-bold text-gold-700 transition-colors hover:bg-gold-100"
          >
            <MessageCircle className="h-3 w-3" aria-hidden="true" />
            {t.payDeposit}
          </a>
        )}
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
        aria-controls="chin-chao-panel"
        data-testid="chin-chao-launcher"
        className="fixed bottom-24 end-4 z-[70] inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg transition-transform hover:scale-105 hover:bg-emerald-700 md:bottom-4"
      >
        {open ? (
          <X className="h-6 w-6" aria-hidden="true" />
        ) : (
          <MessageCircle className="h-6 w-6" aria-hidden="true" />
        )}
      </button>

      {open && (
        <section
          ref={chatPanelRef}
          id="chin-chao-panel"
          role="dialog"
          aria-modal="false"
          aria-label={t.title}
          tabIndex={-1}
          className="fixed bottom-20 end-4 z-[70] flex h-[min(34rem,72vh)] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line-soft bg-white shadow-2xl focus:outline-none"
        >
          {/* Header */}
          <header className="flex items-center gap-2 bg-ocean-900 px-4 py-3 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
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

          {/* Idle – start chat */}
          {status === 'idle' && (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <MessageCircle className="h-7 w-7" aria-hidden="true" />
              </span>
              <button
                type="button"
                onClick={() => {
                  setStatus('ready');
                  setMessages([{ role: 'assistant', content: t.greeting }]);
                }}
                data-testid="chin-chao-start"
                className="rounded-full bg-emerald-600 px-6 py-3 font-display text-sm font-bold text-white transition-colors hover:bg-emerald-700"
              >
                {t.start}
              </button>
              <p className="text-xs leading-relaxed text-ocean-500">
                {t.serverMode} · {t.poweredBy}
              </p>
            </div>
          )}

          {/* Error */}
          {status === 'error' && (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
                <X className="h-7 w-7" aria-hidden="true" />
              </span>
              <p className="text-sm font-bold text-red-700">{t.replyFailed}</p>
              <button
                type="button"
                onClick={() => {
                  setStatus('idle');
                  setError('');
                }}
                className="rounded-full border border-line px-4 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
              >
                {t.retry}
              </button>
            </div>
          )}

          {/* Ready – chat */}
          {status === 'ready' && (
            <>
              <p className="sr-only" role="status">
                {generating ? t.thinking : lastAssistant?.content || ''}
              </p>
              <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-sand-50 p-4">
                {messages.map((m, i) => {
                  const target = m.target;
                  // Also detect packages mentioned in the text so payment
                  // buttons show even if the model omits [GO:<id>] tags.
                  const textPackages = m.role === 'assistant' ? findPackagesInText(m.content) : [];
                  return (
                    <div
                      key={i}
                      className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
                    >
                      <div
                        data-testid={m.role === 'assistant' ? 'assistant-message' : 'user-message'}
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                          m.role === 'user'
                            ? 'bg-emerald-600 text-white'
                            : 'border border-line-soft bg-white text-ocean-800'
                        }`}
                      >
                        <div className="space-y-2 leading-relaxed">{renderText(m.content)}</div>
                        {m.role === 'assistant' && renderStoreChips(m.content, 'store-' + i)}
                        {m.role === 'assistant' && renderChips(m.content, 'chips-' + i)}
                        {m.role === 'assistant' && target && (
                          <>
                            <a
                              href={localizePath(target.href, routeLocale)}
                              target="_blank"
                              rel="noopener"
                              data-testid="go-link"
                              onClick={(e) => {
                                e.preventDefault();
                                executeTarget(target);
                              }}
                              className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-line bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-100"
                            >
                              <MapPin className="h-3 w-3" aria-hidden="true" />
                              {uiLang === 'ar' ? 'اذهب إلى' : 'Go to'}:{' '}
                              {targetLabel(target, routeLocale)}
                            </a>
                            {renderPaymentButtons(target)}
                          </>
                        )}
                        {m.role === 'assistant' && textPackages.length > 0 && !target && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {textPackages.map((pkg) => {
                              const payUrl = paymentUrlFor(pkg.id);
                              const depUrl = depositUrlFor(pkg.id);
                              if (!payUrl && !depUrl) return null;
                              return (
                                <div key={pkg.id} className="flex flex-col gap-1">
                                  {payUrl && (
                                    <a
                                      href={payUrl}
                                      target="_blank"
                                      rel="noopener"
                                      data-testid="pay-now"
                                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white transition-colors hover:bg-emerald-700"
                                    >
                                      <MessageCircle className="h-3 w-3" aria-hidden="true" />
                                      {t.payNow}
                                    </a>
                                  )}
                                  {depUrl && (
                                    <a
                                      href={depUrl}
                                      target="_blank"
                                      rel="noopener"
                                      data-testid="pay-deposit"
                                      className="inline-flex items-center gap-1.5 rounded-full border border-gold-400 bg-gold-50 px-3 py-1 text-[11px] font-bold text-gold-700 transition-colors hover:bg-gold-100"
                                    >
                                      <MessageCircle className="h-3 w-3" aria-hidden="true" />
                                      {t.payDeposit}
                                    </a>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                {/* Clickable capsules for packages matching user's last message */}
                {suggestedPackages.length > 0 && messages[messages.length - 1]?.role === 'user' && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="text-[10px] text-ocean-400 mb-1 block">
                      {uiLang === 'ar' ? 'الباقات المتطابقة:' : 'Matching packages:'}
                    </span>
                    {suggestedPackages.map((pkg) => (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() =>
                          send(
                            (uiLang === 'ar' ? 'أرغب في: ' : 'I want: ') +
                              (routeLocale === 'ar' ? pkg.name : pkg.nameEn)
                          )
                        }
                        disabled={generating}
                        className="inline-flex items-center gap-1.5 rounded-full border border-gold-500 bg-gold-50 px-3 py-1 text-[11px] font-bold text-gold-700 transition-colors hover:bg-gold-100 disabled:opacity-50"
                      >
                        <MessageCircle className="h-3 w-3" aria-hidden="true" />
                        {routeLocale === 'ar' ? pkg.name : pkg.nameEn}
                      </button>
                    ))}
                  </div>
                )}
                {(streamText || generating) && (
                  <div className="flex justify-start">
                    <div
                      data-testid="streaming-message"
                      className="max-w-[85%] rounded-2xl border border-line-soft bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ocean-800"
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

              {error && (
                <div
                  role="alert"
                  className="mx-3 mb-1 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600"
                >
                  {error}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send(input);
                }}
                className="flex items-center gap-2 border-t border-line-soft bg-white p-3"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={1000}
                  placeholder={t.placeholder}
                  disabled={generating}
                  aria-label={t.placeholder}
                  data-testid="chin-chao-input"
                  className="flex-1 rounded-full border-2 border-line bg-emerald-50/60 px-4 py-2.5 text-sm text-ocean-800 placeholder:text-ocean-400 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:opacity-60"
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
              <p className="border-t border-line-soft bg-white px-3 pb-1.5 text-center text-[10px] text-ocean-300">
                {t.poweredBy}
              </p>
            </>
          )}
        </section>
      )}
    </>
  );
}
