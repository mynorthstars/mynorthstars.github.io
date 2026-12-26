import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SocialManager } from './social-manager';

vi.mock('next/navigation', () => ({
  usePathname: () => '/admin/social/',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() })
}));

/** Mock Web Worker that replies with a canned "model" answer on generate. */
class FakeWorker {
  static last: FakeWorker | null = null;
  static reply = '';
  static prompt = '';
  onmessage: ((event: MessageEvent) => void) | null = null;
  posted: Array<Record<string, unknown>> = [];

  constructor() {
    FakeWorker.last = this;
  }

  postMessage(message: Record<string, unknown>) {
    this.posted.push(message);
    if (message.type === 'generate') {
      FakeWorker.prompt = String(message.systemPrompt || '');
      const reply = FakeWorker.reply;
      queueMicrotask(() => {
        this.onmessage?.({ data: { type: 'token', text: reply } } as MessageEvent);
        this.onmessage?.({ data: { type: 'done', text: reply } } as MessageEvent);
      });
    }
  }

  terminate() {}
}

const fetchCalls: Array<{ url: string; method: string; body?: string }> = [];

function mockFetch() {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method || 'GET').toUpperCase();
    fetchCalls.push({ url, method, body: init?.body ? String(init.body) : undefined });
    if (url.endsWith('/settings')) {
      return new Response(
        JSON.stringify({ localLlmModel: 'onnx-community/Qwen3.5-4B-ONNX', socialApiConfigured: true }),
        { status: 200 }
      );
    }
    if (url.endsWith('/social/posts') && method === 'GET') {
      return new Response(JSON.stringify({ posts: [] }), { status: 200 });
    }
    if (url.endsWith('/social/posts') && method === 'POST') {
      return new Response(JSON.stringify({ ok: true, id: 'post-1' }), { status: 200 });
    }
    return new Response('{}', { status: 200 });
  });
}

beforeEach(() => {
  fetchCalls.length = 0;
  FakeWorker.last = null;
  FakeWorker.reply = '';
  vi.stubGlobal('Worker', FakeWorker);
  vi.stubGlobal('fetch', mockFetch());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('SocialManager (mocked Qwen 3.5 4B flow)', () => {
  it('generates drafts with the social coordinator prompt and queues them', async () => {
    FakeWorker.reply = [
      '```json',
      JSON.stringify({
        posts: [
          {
            caption: 'Discover Malaysia with our 7-day package ✈️',
            platforms: ['instagram', 'facebook'],
            url: 'https://alyafie.my/',
            scheduledAt: '2026-12-27T09:00:00Z'
          },
          {
            caption: 'Fresh soy milk delivered across Malaysia',
            platforms: ['facebook']
          }
        ]
      }),
      '```'
    ].join('\n');

    render(<SocialManager lang="en" />);

    fireEvent.change(screen.getByLabelText('Campaign brief'), {
      target: { value: 'Weekly content plan for Malaysia packages' }
    });
    fireEvent.click(screen.getByTestId('social-generate'));

    await waitFor(() => expect(screen.getByText('Suggested posts')).toBeInTheDocument());
    expect(screen.getByDisplayValue('Discover Malaysia with our 7-day package ✈️')).toBeInTheDocument();

    // The Qwen worker received the social-manager prompt and a bigger token budget.
    const generateMessage = FakeWorker.last?.posted.find((m) => m.type === 'generate');
    expect(FakeWorker.prompt).toContain('Social Media Coordinator and Manager');
    expect(Number(generateMessage?.maxNewTokens)).toBeGreaterThan(160);

    fireEvent.click(screen.getByTestId('social-queue-all'));

    await waitFor(() => {
      const postCalls = fetchCalls.filter(
        (call) => call.url.endsWith('/social/posts') && call.method === 'POST'
      );
      expect(postCalls).toHaveLength(2);
    });

    const postCalls = fetchCalls.filter(
      (call) => call.url.endsWith('/social/posts') && call.method === 'POST'
    );
    expect(JSON.parse(postCalls[0]!.body || '{}')).toEqual({
      caption: 'Discover Malaysia with our 7-day package ✈️',
      platforms: ['instagram', 'facebook'],
      url: 'https://alyafie.my/',
      scheduledAt: '2026-12-27T09:00:00.000Z'
    });
    expect(JSON.parse(postCalls[1]!.body || '{}')).toEqual({
      caption: 'Fresh soy milk delivered across Malaysia',
      platforms: ['facebook']
    });
  });

  it('shows an error when the model answers in prose instead of JSON', async () => {
    FakeWorker.reply = 'Post on Instagram at 9am about the Malaysia package.';

    render(<SocialManager lang="en" />);
    fireEvent.change(screen.getByLabelText('Campaign brief'), {
      target: { value: 'Tell me about social media' }
    });
    fireEvent.click(screen.getByTestId('social-generate'));

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Could not read posts from the model reply'
      )
    );
  });

  it('saves the publisher endpoint, API key and allowed platforms from the admin panel', async () => {
    render(<SocialManager lang="en" />);
    fireEvent.change(screen.getByLabelText('Publishing endpoint'), {
      target: { value: 'https://api.ayrshare.com/api/post' }
    });
    fireEvent.change(screen.getByLabelText('API key'), {
      target: { value: 'sk-test-key' }
    });
    // the first 'wechat' checkbox is the publishing-settings one
    fireEvent.click(screen.getAllByRole('checkbox', { name: 'wechat' })[0]!);
    fireEvent.click(screen.getByTestId('social-settings-save'));

    await waitFor(() => {
      expect(
        fetchCalls.some((call) => call.url.endsWith('/settings') && call.method === 'PUT')
      ).toBe(true);
    });
    const put = fetchCalls.find(
      (call) => call.url.endsWith('/settings') && call.method === 'PUT'
    );
    const body = JSON.parse(put?.body || '{}');
    expect(body.socialApiEndpoint).toBe('https://api.ayrshare.com/api/post');
    expect(body.socialApiKey).toBe('sk-test-key');
    expect(String(body.socialPlatforms).split(',')).toContain('wechat');
  });
});
