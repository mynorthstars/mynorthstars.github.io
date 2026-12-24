// First-party analytics + GA4 / Meta Pixel event bridge.
//
// Everything is consent-gated (the same `ns_consent` flag the cookie notice
// sets). Events are sent to the Worker's /api/collect endpoint which stores
// them in D1, and are mirrored to GA4 (`gtag`) and the Meta Pixel (`fbq`)
// when those tags are configured and loaded. No personal data or IP address
// is collected – only an anonymous visitor id and a 30-minute session id.

const API_BASE = process.env.NEXT_PUBLIC_STORE_API || '';
const CONSENT_KEY = 'ns_consent';
const VID_KEY = 'ns_vid';
const SID_KEY = 'ns_sid';
const SID_TS_KEY = 'ns_sid_ts';
const ATTR_KEY = 'ns_attr';
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

export type TrackValue = string | number | boolean | null | undefined;
export type TrackParams = Record<string, TrackValue>;

interface Attribution {
  source: string;
  medium: string;
  campaign: string;
  term: string;
  content: string;
  referrer: string;
}

declare global {
  interface Window {
    nsTrack?: (name: string, params?: TrackParams) => void;
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

function storageGet(store: 'local' | 'session', key: string): string {
  try {
    return window[store === 'local' ? 'localStorage' : 'sessionStorage'].getItem(key) || '';
  } catch {
    return '';
  }
}

function storageSet(store: 'local' | 'session', key: string, value: string) {
  try {
    window[store === 'local' ? 'localStorage' : 'sessionStorage'].setItem(key, value);
  } catch {
    /* storage blocked – IDs simply fall back to per-page values */
  }
}

export function hasConsent(): boolean {
  if (typeof window === 'undefined') return false;
  return storageGet('local', CONSENT_KEY) === 'granted';
}

function randomId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID().replace(/-/g, '');
    }
  } catch {
    /* fall through */
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function getVisitorId(): string {
  let vid = storageGet('local', VID_KEY);
  if (!vid) {
    vid = randomId();
    storageSet('local', VID_KEY, vid);
  }
  return vid;
}

export function getSessionId(): string {
  const now = Date.now();
  const last = Number(storageGet('local', SID_TS_KEY)) || 0;
  let sid = storageGet('session', SID_KEY);
  if (!sid || now - last > SESSION_TIMEOUT_MS) {
    sid = randomId();
    storageSet('session', SID_KEY, sid);
  }
  storageSet('local', SID_TS_KEY, String(now));
  return sid;
}

function cleanHost(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    return host === window.location.hostname.replace(/^www\./, '') ? '' : host;
  } catch {
    return '';
  }
}

/** Capture UTM / click-id / referrer attribution for the current session. */
export function getAttribution(): Attribution {
  const empty: Attribution = {
    source: '',
    medium: '',
    campaign: '',
    term: '',
    content: '',
    referrer: ''
  };
  if (typeof window === 'undefined') return empty;
  let stored: Attribution | null = null;
  try {
    const raw = window.sessionStorage.getItem(ATTR_KEY);
    stored = raw ? (JSON.parse(raw) as Attribution) : null;
  } catch {
    /* malformed attribution – recompute below */
  }
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(window.location.search);
  } catch {
    params = new URLSearchParams();
  }
  const utmSource = params.get('utm_source') || '';
  const utmMedium = params.get('utm_medium') || '';
  const utmCampaign = params.get('utm_campaign') || '';
  const utmTerm = params.get('utm_term') || '';
  const utmContent = params.get('utm_content') || '';
  const hasUtm = Boolean(utmSource || utmMedium || utmCampaign || utmTerm || utmContent);
  // Keep the first attribution for the session, unless a new campaign arrives.
  if (stored && !hasUtm) return stored;
  const refHost = cleanHost(document.referrer || '');
  const gclid = params.get('gclid') || '';
  const fbclid = params.get('fbclid') || '';
  const attr: Attribution = {
    source: utmSource || (gclid ? 'google' : fbclid ? 'facebook' : refHost || ''),
    medium: utmMedium || (gclid ? 'cpc' : fbclid ? 'paid_social' : refHost ? 'referral' : ''),
    campaign: utmCampaign,
    term: utmTerm,
    content: utmContent,
    referrer: refHost
  };
  try {
    window.sessionStorage.setItem(ATTR_KEY, JSON.stringify(attr));
  } catch {
    /* ignore */
  }
  return attr;
}

function num(value: TrackValue): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function ga4Payload(params: TrackParams): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    if (key === 'item_id' || key === 'item_name') continue;
    out[key] = value;
  }
  const itemId = params.item_id ? String(params.item_id) : '';
  if (itemId) {
    out.items = [
      {
        item_id: itemId,
        item_name: params.item_name ? String(params.item_name) : itemId,
        ...(num(params.value) !== undefined ? { price: num(params.value) } : {})
      }
    ];
  }
  return out;
}

function metaPayload(params: TrackParams): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const value = num(params.value);
  if (value !== undefined) out.value = value;
  if (params.currency) out.currency = String(params.currency).toUpperCase();
  if (params.item_id) out.content_ids = [String(params.item_id)];
  if (params.item_name) out.content_name = String(params.item_name);
  if (params.item_id) out.content_type = 'product';
  return out;
}

const META_STANDARD: Record<string, string> = {
  view_item: 'ViewContent',
  product_view: 'ViewContent',
  add_to_cart: 'AddToCart',
  begin_checkout: 'InitiateCheckout',
  store_checkout: 'InitiateCheckout',
  purchase: 'Purchase',
  generate_lead: 'Lead',
  sign_up: 'CompleteRegistration',
  newsletter_signup: 'Subscribe',
  search: 'Search',
  whatsapp_click: 'Contact',
  phone_click: 'Contact'
};

function forwardToPixels(name: string, params: TrackParams) {
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, ga4Payload(params));
    }
  } catch {
    /* pixels must never break the page */
  }
  try {
    if (typeof window.fbq === 'function') {
      const standard = META_STANDARD[name];
      if (standard) window.fbq('track', standard, metaPayload(params));
      else window.fbq('trackCustom', name, metaPayload(params));
    }
  } catch {
    /* ignore */
  }
}

function buildEvent(name: string, params: TrackParams = {}) {
  const attr = getAttribution();
  const url = new URL(window.location.href);
  return {
    event: name,
    vid: getVisitorId(),
    sid: getSessionId(),
    path: (url.pathname || '/').slice(0, 200),
    title: (document.title || '').slice(0, 160),
    referrer: attr.referrer || '',
    source: attr.source,
    medium: attr.medium,
    campaign: attr.campaign,
    term: attr.term,
    content: attr.content,
    lang: document.documentElement.lang || '',
    value: num(params.value),
    currency: typeof params.currency === 'string' ? params.currency : '',
    item_id: params.item_id ? String(params.item_id) : '',
    item_name: params.item_name ? String(params.item_name) : '',
    category: params.category ? String(params.category) : '',
    ...(params.engagement_ms !== undefined ? { engagement_ms: num(params.engagement_ms) } : {}),
    ...(params.percent !== undefined ? { percent: num(params.percent) } : {}),
    params: params as Record<string, unknown>
  };
}

function send(events: unknown[]) {
  if (!events.length) return;
  const body = JSON.stringify({ events });
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon(API_BASE + '/api/collect', blob)) return;
    }
  } catch {
    /* fall back to fetch */
  }
  try {
    void fetch(API_BASE + '/api/collect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true
    }).catch(() => {});
  } catch {
    /* analytics must never break the page */
  }
}

/**
 * Track a first-party event and forward it to GA4 / the Meta Pixel when they
 * are loaded. Safe to call anywhere (no-op before consent or on the server).
 * Standard `value`, `currency`, `item_id`, `item_name` and `category` params
 * become top-level columns for the admin analytics report.
 */
export function trackEvent(name: string, params: TrackParams = {}): void {
  if (typeof window === 'undefined' || !hasConsent()) return;
  const event = String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .slice(0, 40);
  if (!event) return;
  try {
    send([buildEvent(event, params)]);
  } catch {
    /* ignore */
  }
  forwardToPixels(event, params);
}

/**
 * Track a page view. The first page view is not forwarded to GA4/Meta (their
 * initial tags already send it); later client-side navigations are.
 */
export function trackPageView(path: string, title: string, first: boolean): void {
  if (typeof window === 'undefined' || !hasConsent()) return;
  try {
    const attr = getAttribution();
    send([
      {
        event: 'page_view',
        vid: getVisitorId(),
        sid: getSessionId(),
        path: (path.split('?')[0] || '').slice(0, 200),
        title: (title || '').slice(0, 160),
        referrer: attr.referrer || '',
        source: attr.source,
        medium: attr.medium,
        campaign: attr.campaign,
        term: attr.term,
        content: attr.content,
        lang: document.documentElement.lang || '',
        params: { path }
      }
    ]);
  } catch {
    /* ignore */
  }
  if (first) return;
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'page_view', {
        page_path: path,
        page_title: title,
        page_location: window.location.href
      });
    }
  } catch {
    /* ignore */
  }
  try {
    if (typeof window.fbq === 'function') window.fbq('track', 'PageView');
  } catch {
    /* ignore */
  }
}

export const TRACKER_CONSENT_EVENT = 'ns-consent';
export const TRACKER_CONSENT_KEY = CONSENT_KEY;
