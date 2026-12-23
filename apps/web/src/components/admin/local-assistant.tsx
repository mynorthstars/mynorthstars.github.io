'use client';

import { useEffect, useRef, useState } from 'react';

import { Bot, Send, Sparkles } from 'lucide-react';

import type { ChinChaoInbound, ChinChaoOutbound } from '@/workers/chinChao.protocol';

// Default ONNX build of the local model; the admin can paste another id
// (Store → Site settings → Local AI model).
const DEFAULT_MODEL = 'onnx-community/Qwen3.5-4B-ONNX';

// Managerial framing for the local assistant.
const SYSTEM_PROMPT = [
  'You are the NorthStar management assistant for Maryam and Yusof, the leaders of a Malaysian company with travel, e-commerce and ventures businesses.',
  'Answer briefly and practically, in the language of the question (Arabic or English).',
  'You help with: drafting customer replies, pricing decisions, marketing plans, staff instructions, summaries and translations.'
].join('\n');

const QUICK_PROMPTS: Record<'ar' | 'en', string[]> = {
  ar: ['صياغة رد على عميل', 'خطة تسويق سريعة لمنتج', 'تلخيص أولويات اليوم', 'ترجمة عربية/إنجليزية'],
  en: [
    'Draft a customer reply',
    'Quick marketing plan',
    'Summarise today priorities',
    'Arabic/English translation'
  ]
};

interface Turn {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * WebGPU local assistant for management tasks. The model runs in the browser
 * (transformers.js in the existing worker) – nothing is sent anywhere. The
 * model id comes from the site settings, so the 4B build can be swapped.
 */
export function LocalAssistant({ lang }: { lang: 'ar' | 'en' }) {
  const t = (ar: string, en: string) => (lang === 'ar' ? ar : en);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [modelId, setModelId] = useState(DEFAULT_MODEL);
  const workerRef = useRef<Worker | null>(null);
  const streamingRef = useRef('');

  useEffect(() => {
    setSupported(typeof navigator !== 'undefined' && 'gpu' in navigator);
  }, []);

  // The model id is an admin setting (read with the session).
  useEffect(() => {
    const token = window.localStorage.getItem('ns_admin_token');
    const api = process.env.NEXT_PUBLIC_ADMIN_API || 'https://northstars.my/api/admin';
    fetch(api + '/settings', { headers: token ? { Authorization: 'Bearer ' + token } : {} })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { localLlmModel?: string } | null) => {
        if (data && data.localLlmModel) setModelId(data.localLlmModel);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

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
        streamingRef.current += message.text;
        const text = streamingRef.current;
        setTurns((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last && last.role === 'assistant') next[next.length - 1] = { ...last, content: text };
          else next.push({ role: 'assistant', content: text });
          return next;
        });
      } else if (message.type === 'done') {
        setBusy(false);
        streamingRef.current = '';
      } else if (message.type === 'error') {
        setBusy(false);
        setProgress('');
        setError(
          message.code === 'no_webgpu'
            ? t(
                'المتصفح لا يدعم WebGPU – استخدموا Chrome أو Edge حديثًا.',
                'This browser has no WebGPU – use a recent Chrome or Edge.'
              )
            : message.message
        );
      }
    };
    workerRef.current = worker;
    return worker;
  };

  const send = (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || busy || !supported) return;
    setInput('');
    setError('');
    setBusy(true);
    streamingRef.current = '';
    const history = [...turns, { role: 'user' as const, content }].slice(-8);
    setTurns((prev) => [...prev, { role: 'user', content }, { role: 'assistant', content: '' }]);
    const worker = ensureWorker();
    const message: ChinChaoInbound = {
      type: 'generate',
      messages: history,
      systemPrompt: SYSTEM_PROMPT
    };
    worker.postMessage(message);
    if (!ready) worker.postMessage({ type: 'load', modelId } satisfies ChinChaoInbound);
  };

  if (supported === null) return null;

  if (!supported) {
    return (
      <div className="rounded-2xl border border-gold-200 bg-gold-50 p-6 text-sm text-gold-700">
        {t(
          'المساعد المحلي يحتاج WebGPU (Chrome أو Edge حديثًا). يمكنكم استخدام «خادم زربيان» من الموقع بدلًا عنه.',
          'The local assistant needs WebGPU (recent Chrome or Edge). Use the website assistant instead.'
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-emerald-100 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-emerald-50 p-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <Bot className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="flex-1">
          <p className="font-display font-bold text-ocean-700">
            {t('المساعد الإداري المحلي', 'Local management assistant')}
          </p>
          <p className="text-xs text-ocean-400" dir="ltr">
            {modelId} {ready ? '· ready' : ''}
          </p>
        </div>
      </div>

      <div className="h-80 space-y-3 overflow-y-auto p-4">
        {turns.length === 0 ? (
          <p className="text-sm text-ocean-400">
            {t(
              'اسألوا عن أي مهمة إدارية: رد على عميل، خطة تسويق، تلخيص، ترجمة…',
              'Ask about any management task: customer reply, marketing plan, summary, translation…'
            )}
          </p>
        ) : (
          turns.map((turn, index) => (
            <div
              key={index}
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                turn.role === 'user'
                  ? 'ms-auto bg-emerald-600 text-white'
                  : 'bg-sand-100 text-ocean-700'
              }`}
            >
              <p className="whitespace-pre-wrap">{turn.content}</p>
            </div>
          ))
        )}
        {progress && <p className="text-xs font-bold text-gold-600">{progress}</p>}
        {error && (
          <p role="alert" className="text-xs font-bold text-red-600">
            {error}
          </p>
        )}
      </div>

      <div className="border-t border-emerald-50 p-4">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {QUICK_PROMPTS[lang].map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => send(prompt)}
              disabled={busy}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" /> {prompt}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex items-center gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('اكتبوا مهمتكم…', 'Type your task…')}
            aria-label={t('اكتبوا مهمتكم…', 'Type your task…')}
            className="flex-1 rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {busy ? t('جارٍ…', 'Working…') : t('إرسال', 'Send')}
          </button>
        </form>
        <p className="mt-2 text-[11px] text-ocean-400">
          {t(
            'يعمل داخل المتصفح: لا تُرسل بياناتكم إلى أي خادم. أول استخدام ينزّل النموذج مرة واحدة.',
            'Runs in your browser: nothing is sent to a server. The first use downloads the model once.'
          )}
        </p>
      </div>
    </div>
  );
}
