'use client';

import { useEffect, useRef, useState } from 'react';

import { Bot, Mic, Send, Sparkles, Volume2, VolumeX } from 'lucide-react';

import type { ChinChaoInbound, ChinChaoOutbound } from '@/workers/chinChao.protocol';

// Default ONNX build of the local model (verified on huggingface.co,
// 2026-12-23): onnx-community/Qwen3.5-4B-ONNX. A newer optimised variant
// exists (onnx-community/Qwen3.5-4B-ONNX-OPT) – paste it in the admin to
// switch. The admin can also paste any other id (Store → Site settings).
const DEFAULT_MODEL = 'onnx-community/Qwen3.5-4B-ONNX';

// Managerial framing for the local assistant.
const SYSTEM_PROMPT = [
  'You are the NorthStar management assistant for Maryam and Yusof, the leaders of a Malaysian company with travel, e-commerce and ventures businesses.',
  'You can communicate in Arabic, English and Malay – always answer in the requested language, briefly and practically.',
  'You help with: drafting customer replies, pricing decisions, marketing plans, social-media captions, staff instructions, summaries and translations.'
].join('\n');

const LANGUAGE_NAMES = { ar: 'Arabic', en: 'English', ms: 'Malay' } as const;

export const SPEECH_LANGS: Record<'ar' | 'en' | 'ms', string> = {
  ar: 'ar-SA',
  en: 'en-US',
  ms: 'ms-MY'
};

/** BCP-47 language for speech recognition / synthesis. */
export function speechLangFor(locale: 'ar' | 'en' | 'ms'): string {
  return SPEECH_LANGS[locale];
}

const QUICK_PROMPTS: Record<'ar' | 'en' | 'ms', string[]> = {
  ar: [
    'صياغة رد على عميل',
    'خطة تسويق سريعة لمنتج',
    'نص منشور لوسائل التواصل',
    'ترجمة عربية/إنجليزية/ماليزية'
  ],
  en: [
    'Draft a customer reply',
    'Quick marketing plan',
    'Social media caption',
    'Arabic/English/Malay translation'
  ],
  ms: [
    'Draf balasan pelanggan',
    'Pelan pemasaran pantas',
    'Kapsyen media sosial',
    'Terjemahan Arab/Inggeris/Melayu'
  ]
};

interface Turn {
  role: 'user' | 'assistant';
  content: string;
}

// The Web Speech API is not in the DOM typings – this is the part we use.
interface SpeechResultLike {
  0?: { transcript: string };
  length: number;
}
interface SpeechEventLike {
  results: { length: number; [index: number]: SpeechResultLike };
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const scope = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return scope.SpeechRecognition || scope.webkitSpeechRecognition || null;
}

/**
 * WebGPU local assistant for management tasks. The model runs in the browser
 * (transformers.js in the existing worker) – nothing is sent anywhere. Voice
 * input/output uses the browser's Web Speech API when available.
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
  const [fallbackHost, setFallbackHost] = useState('');
  const [responseLang, setResponseLang] = useState<'ar' | 'en' | 'ms'>('ar');
  const [speechSupported, setSpeechSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [autoSend, setAutoSend] = useState(true);
  const [speakReplies, setSpeakReplies] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptRef = useRef('');
  const sendRef = useRef<((text?: string) => void) | null>(null);
  const streamingRef = useRef('');

  useEffect(() => {
    setSupported(typeof navigator !== 'undefined' && 'gpu' in navigator);
    setSpeechSupported(Boolean(getRecognitionCtor()));
  }, []);

  // Model id + fallback mirror are admin settings (read with the session).
  useEffect(() => {
    const token = window.localStorage.getItem('ns_admin_token');
    const api = process.env.NEXT_PUBLIC_ADMIN_API || 'https://northstars.my/api/admin';
    fetch(api + '/settings', { headers: token ? { Authorization: 'Bearer ' + token } : {} })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { localLlmModel?: string; localLlmFallbackHost?: string } | null) => {
        if (!data) return;
        if (data.localLlmModel) setModelId(data.localLlmModel);
        if (data.localLlmFallbackHost) setFallbackHost(data.localLlmFallbackHost);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
      recognitionRef.current?.stop();
    };
  }, []);

  const speak = (text: string) => {
    if (!speakReplies || !text || typeof window === 'undefined') return;
    if (!('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLangFor(responseLang);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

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
        const text = (streamingRef.current += message.text);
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
        speak(message.text);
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
    // The load carries the model id and the optional mirror, so a first
    // generate can rely on it (loadModel dedupes concurrent calls).
    if (!ready) {
      worker.postMessage({
        type: 'load',
        modelId,
        fallbackHost: fallbackHost || undefined
      } satisfies ChinChaoInbound);
    }
    worker.postMessage({
      type: 'generate',
      messages: history,
      systemPrompt: SYSTEM_PROMPT + '\nAlways answer in ' + LANGUAGE_NAMES[responseLang] + '.'
    } satisfies ChinChaoInbound);
  };
  sendRef.current = send;

  const toggleMic = () => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognition = new Ctor();
    recognition.lang = speechLangFor(responseLang);
    recognition.interimResults = true;
    recognition.continuous = false;
    transcriptRef.current = '';
    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result && result[0]) transcript += result[0].transcript;
      }
      transcriptRef.current = transcript;
      setInput(transcript);
    };
    recognition.onend = () => {
      setListening(false);
      if (autoSend && transcriptRef.current.trim()) sendRef.current?.(transcriptRef.current);
    };
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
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
            {fallbackHost ? ' · mirror: ' + fallbackHost : ''}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-emerald-50 px-4 py-2">
        <select
          value={responseLang}
          onChange={(e) => setResponseLang(e.target.value as 'ar' | 'en' | 'ms')}
          aria-label={t('لغة الرد', 'Reply language')}
          className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-xs font-bold text-ocean-700"
        >
          <option value="ar">العربية</option>
          <option value="en">English</option>
          <option value="ms">Bahasa Melayu</option>
        </select>
        {speechSupported && (
          <>
            <button
              type="button"
              onClick={toggleMic}
              aria-pressed={listening}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${
                listening
                  ? 'border-red-300 bg-red-50 text-red-600'
                  : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <Mic className="h-3 w-3" aria-hidden="true" />
              {listening ? t('جارٍ الاستماع…', 'Listening…') : t('تحدّثوا', 'Speak')}
            </button>
            <label className="flex items-center gap-1 text-[11px] font-bold text-ocean-500">
              <input
                type="checkbox"
                checked={autoSend}
                onChange={(e) => setAutoSend(e.target.checked)}
                className="h-3.5 w-3.5 accent-emerald-600"
              />
              {t('إرسال تلقائي', 'Auto-send')}
            </label>
          </>
        )}
        <button
          type="button"
          onClick={() => setSpeakReplies((value) => !value)}
          aria-pressed={speakReplies}
          className="inline-flex items-center gap-1 rounded-full border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50"
        >
          {speakReplies ? (
            <Volume2 className="h-3 w-3" aria-hidden="true" />
          ) : (
            <VolumeX className="h-3 w-3" aria-hidden="true" />
          )}
          {t('نطق الردود', 'Speak replies')}
        </button>
      </div>

      <div className="h-80 space-y-3 overflow-y-auto p-4">
        {turns.length === 0 ? (
          <p className="text-sm text-ocean-400">
            {t(
              'اسألوا عن أي مهمة إدارية: رد على عميل، خطة تسويق، منشور لوسائل التواصل، تلخيص، ترجمة…',
              'Ask about any management task: customer reply, marketing plan, social post, summary, translation…'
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
          {QUICK_PROMPTS[responseLang].map((prompt) => (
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
          {speechSupported && (
            <button
              type="button"
              onClick={toggleMic}
              aria-label={t('تحدّثوا', 'Speak')}
              aria-pressed={listening}
              className={`rounded-full border p-2.5 transition-colors ${
                listening
                  ? 'border-red-300 bg-red-50 text-red-600'
                  : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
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
