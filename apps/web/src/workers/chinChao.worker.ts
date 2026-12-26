// «خادم زربيان» (Khadem Zurbian) package assistant – dedicated Web Worker.
//
// The model is loaded lazily (only when the UI asks) from the Hugging Face Hub
// and cached by Transformers.js in the browser Cache API on HTTPS. Weights are
// NEVER committed to the repo or /public – this file only contains code.
//
// NOTE: this is a dedicated worker for inference – NOT a service worker.

import {
  AutoProcessor,
  Qwen3_5ForConditionalGeneration,
  TextStreamer,
  env,
  type Tensor
} from '@huggingface/transformers';

import { buildSystemPrompt } from '../data/chinChaoPrompt';
import type {
  ChatTurn,
  ChinChaoInbound,
  ChinChaoOutbound,
  ProgressEvent
} from './chinChao.protocol';

// ONNX Runtime's WASM runtime is ~25.6MB – just over Cloudflare Pages' 25MiB
// per-file limit. Load it from the jsDelivr CDN (allowed in the CSP) instead;
// the version always matches the installed onnxruntime-web.
const ortWasm = env.backends.onnx?.wasm;
const ortWasmVersion = env.backends.onnx?.versions?.web;
if (ortWasm && ortWasmVersion) {
  ortWasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ortWasmVersion}/dist/`;
}

// Default model; a caller (e.g. the admin assistant) may pass another id.
let MODEL_ID = 'onnx-community/Qwen3.5-0.8B-ONNX';

// q4 for the heavy decoder/embeddings keeps the ~500MB one-time download small;
// the vision encoder stays at fp16 (we never send images, but the config expects it).
const DTYPE = {
  embed_tokens: 'q4',
  decoder_model_merged: 'q4',
  vision_encoder: 'fp16'
} as const;

// Short answers on purpose: a browser GPU stays responsive and avoids
// driver timeouts on long generations.
const MAX_NEW_TOKENS = 160;

const ctx = self as unknown as {
  postMessage: (message: ChinChaoOutbound) => void;
  onmessage: ((event: MessageEvent<ChinChaoInbound>) => void) | null;
};

const post = (message: ChinChaoOutbound) => ctx.postMessage(message);

type Processor = Awaited<ReturnType<typeof AutoProcessor.from_pretrained>>;
type ChinChaoModel = Awaited<ReturnType<typeof Qwen3_5ForConditionalGeneration.from_pretrained>>;

let processor: Processor | null = null;
let model: ChinChaoModel | null = null;
let loading: Promise<void> | null = null;

function detectWebGpu(): Promise<boolean> {
  return (async () => {
    try {
      const gpu = (navigator as unknown as { gpu?: { requestAdapter: () => Promise<unknown> } })
        .gpu;
      if (!gpu) return false;
      const adapter = await gpu.requestAdapter();
      return Boolean(adapter);
    } catch {
      return false;
    }
  })();
}

function errorCode(err: unknown): 'no_webgpu' | 'quota' | 'load_failed' {
  const name = err instanceof Error ? err.name : '';
  const message = String(err instanceof Error ? err.message : err);
  if (name === 'QuotaExceededError' || /quota/i.test(message)) return 'quota';
  if (/webgpu/i.test(message)) return 'no_webgpu';
  return 'load_failed';
}

function progressCallback(payload: ProgressEvent) {
  post({ type: 'progress', payload });
}

async function loadModel(modelId?: string, fallbackHost?: string): Promise<void> {
  if (model && processor) return;
  if (loading) return loading;
  if (modelId) MODEL_ID = modelId;

  loading = (async () => {
    if (!(await detectWebGpu())) {
      throw Object.assign(new Error('WebGPU is not available in this browser.'), {
        code: 'no_webgpu' as const
      });
    }

    // Always fetch from the Hub; weights are cached in the browser (Cache API).
    env.allowLocalModels = false;
    env.useBrowserCache = true;

    try {
      processor = await AutoProcessor.from_pretrained(MODEL_ID, {
        progress_callback: progressCallback
      });
      model = await Qwen3_5ForConditionalGeneration.from_pretrained(MODEL_ID, {
        device: 'webgpu',
        dtype: DTYPE,
        progress_callback: progressCallback
      });
    } catch (err) {
      processor = null;
      model = null;
      // huggingface.co can be unreachable (blocked network, outage). Retry
      // once on a configured mirror that serves the same repo layout.
      if (!fallbackHost) throw err;
      env.remoteHost = fallbackHost;
      processor = await AutoProcessor.from_pretrained(MODEL_ID, {
        progress_callback: progressCallback
      });
      model = await Qwen3_5ForConditionalGeneration.from_pretrained(MODEL_ID, {
        device: 'webgpu',
        dtype: DTYPE,
        progress_callback: progressCallback
      });
    }

    post({ type: 'ready' });
  })();

  try {
    await loading;
  } finally {
    loading = null;
  }
}

async function generate(
  messages: ChatTurn[],
  systemPrompt?: string,
  maxNewTokens?: number
): Promise<void> {
  if (!model || !processor) await loadModel();
  if (!model || !processor) return;

  const tokenizer = processor.tokenizer;
  if (!tokenizer) throw new Error('Tokenizer missing from the loaded processor.');

  const chat = [{ role: 'system', content: systemPrompt || buildSystemPrompt() }, ...messages];
  // enable_thinking: false keeps the 0.8B model fast and avoids long loops.
  // (Passed via a variable: the chat-template kwargs are forwarded to Jinja.)
  const chatOptions = {
    tokenize: false,
    add_generation_prompt: true,
    enable_thinking: false
  };
  const prompt = processor.apply_chat_template(chat, chatOptions);
  const inputs = await processor(prompt);

  const streamer = new TextStreamer(tokenizer, {
    skip_prompt: true,
    skip_special_tokens: true,
    callback_function: (text: string) => post({ type: 'token', text })
  });

  const maxTokens = Math.min(Math.max(Math.round(maxNewTokens || MAX_NEW_TOKENS), 32), 2048);
  const output = await model.generate({
    ...inputs,
    max_new_tokens: maxTokens,
    do_sample: false,
    repetition_penalty: 1.1,
    streamer
  });

  // generate() is typed as Tensor | ModelOutput – we know it is token ids.
  const outputIds = output as unknown as Tensor;
  const inputLength = inputs.input_ids.dims.at(-1) ?? 0;
  const decoded: string =
    tokenizer.batch_decode(outputIds.slice(null, [inputLength, null]), {
      skip_special_tokens: true
    })[0] || '';
  post({ type: 'done', text: decoded.trim() });
}

ctx.onmessage = async (event: MessageEvent<ChinChaoInbound>) => {
  const data = event.data;
  try {
    if (data.type === 'load') {
      await loadModel(data.modelId, data.fallbackHost);
    } else if (data.type === 'generate') {
      await generate(data.messages, data.systemPrompt, data.maxNewTokens);
    }
  } catch (err) {
    // Keep the full error in the browser console for debugging.
    console.error('[Khadem Zurbian worker]', err);
    const explicit = (err as { code?: 'no_webgpu' | 'quota' }).code;
    const loaded = Boolean(model && processor);
    // Only classify the error when the model never loaded – a runtime failure
    // after loading must not masquerade as "WebGPU not supported".
    const code = explicit || (loaded ? 'unknown' : errorCode(err));
    const name = err instanceof Error && err.name ? err.name + ': ' : '';
    post({
      type: 'error',
      code,
      message: (name + String(err instanceof Error ? err.message : err)).slice(0, 300)
    });
  }
};
