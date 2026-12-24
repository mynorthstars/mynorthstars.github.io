import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { trackEvent, trackPageView } from './analytics';

describe('first-party analytics', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    delete window.gtag;
    delete window.fbq;
    localStorage.clear();
    sessionStorage.clear();
  });

  it('does nothing before consent is granted', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    trackEvent('add_to_cart', { item_id: 'v1', value: 10 });
    trackPageView('/en/', 'Home', true);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('sends a first-party event and forwards it to GA4 and Meta', () => {
    localStorage.setItem('ns_consent', 'granted');
    const sent: string[] = [];
    // jsdom has no sendBeacon – the tracker falls back to fetch.
    Object.defineProperty(window.navigator, 'sendBeacon', {
      value: undefined,
      configurable: true
    });
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      sent.push(String(init?.body || ''));
      return new Response('{}', { status: 200 });
    });
    const gtag = vi.fn();
    const fbq = vi.fn();
    window.gtag = gtag;
    window.fbq = fbq;

    trackEvent('add_to_cart', {
      item_id: 'variant-1',
      item_name: 'Soy milk',
      value: 12.5,
      currency: 'myr'
    });

    expect(sent.length).toBe(1);
    const body = JSON.parse(sent[0] || '{}');
    expect(body.events[0].event).toBe('add_to_cart');
    expect(body.events[0].item_id).toBe('variant-1');
    expect(body.events[0].value).toBe(12.5);
    expect(body.events[0].currency).toBe('myr');
    expect(body.events[0].sid).toBeTruthy();
    expect(body.events[0].vid).toBeTruthy();
    expect(gtag).toHaveBeenCalledWith('event', 'add_to_cart', expect.any(Object));
    expect(fbq).toHaveBeenCalledWith('track', 'AddToCart', expect.any(Object));
  });

  it('does not forward the first page view to the pixels (their tags already did)', () => {
    localStorage.setItem('ns_consent', 'granted');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));
    const gtag = vi.fn();
    const fbq = vi.fn();
    window.gtag = gtag;
    window.fbq = fbq;

    trackPageView('/en/', 'Home', true);
    expect(gtag).not.toHaveBeenCalled();
    expect(fbq).not.toHaveBeenCalled();

    trackPageView('/en/packages/', 'Packages', false);
    expect(gtag).toHaveBeenCalledWith('event', 'page_view', expect.any(Object));
    expect(fbq).toHaveBeenCalledWith('track', 'PageView');
  });
});
