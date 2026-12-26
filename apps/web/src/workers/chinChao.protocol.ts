// Message protocol between the Chin-Chao chat UI and its dedicated Web Worker.

export interface ChatTurn {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** Progress object forwarded from Transformers.js while downloading the model. */
export interface ProgressEvent {
  status: string;
  name?: string;
  file?: string;
  progress?: number;
  loaded?: number;
  total?: number;
}

export type ChinChaoInbound =
  | { type: 'load'; modelId?: string; fallbackHost?: string }
  | {
      type: 'generate';
      messages: ChatTurn[];
      systemPrompt?: string;
      /** Override the default 160-token cap (clamped to 32–2048 in the worker). */
      maxNewTokens?: number;
    };

export type ChinChaoErrorCode = 'no_webgpu' | 'quota' | 'load_failed' | 'unknown';

export type ChinChaoOutbound =
  | { type: 'progress'; payload: ProgressEvent }
  | { type: 'ready' }
  | { type: 'token'; text: string }
  | { type: 'done'; text: string }
  | { type: 'error'; code: ChinChaoErrorCode; message: string };
