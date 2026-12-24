'use client';

import { useCallback, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

import {
  TRACKER_CONSENT_EVENT,
  hasConsent,
  trackEvent,
  trackPageView,
  type TrackParams
} from '@/lib/analytics';

const SCROLL_MILESTONES = [25, 50, 75, 100];
const DOWNLOAD_EXT = /\.(pdf|zip|rar|docx?|xlsx?|pptx?|csv|ics|mp3|mp4)(\?|$)/i;

/**
 * Site-wide first-party analytics. Consent-gated by the marketing-tags cookie
 * notice (`ns_consent`). Automatically records page views (including client
 * navigations), scroll depth, engagement time, outbound / WhatsApp / phone /
 * email clicks, file downloads and any element carrying `data-track="event"`.
 * Mounted once in CorporateShell for every public page.
 */
export function AnalyticsTracker() {
  const pathname = usePathname() || '/';
  const firstView = useRef(true);
  const lastPath = useRef('');
  const milestones = useRef(new Set<number>());
  const visibleSince = useRef(0);
  const currentPath = useRef('');

  // Send the engagement accumulated on the current page so far. Called on
  // tab hide, page close AND before each client-side navigation – otherwise
  // the time spent on a page would be lost when the route changes.
  const flushEngagement = useCallback(() => {
    if (!visibleSince.current) return;
    const ms = Date.now() - visibleSince.current;
    visibleSince.current = 0;
    if (!hasConsent() || ms < 1000) return;
    trackEvent('engagement', {
      engagement_ms: Math.min(ms, 3600000),
      path: currentPath.current
    });
  }, []);

  // Expose the helper for inline / third-party callers.
  useEffect(() => {
    window.nsTrack = (name: string, params?: TrackParams) => trackEvent(name, params);
    return () => {
      delete window.nsTrack;
    };
  }, []);

  // Record the viewport size once per session (great for device decisions).
  useEffect(() => {
    if (!hasConsent() || sessionStorage.getItem('ns_viewport')) return;
    try {
      sessionStorage.setItem('ns_viewport', '1');
      trackEvent('session_meta', {
        screen: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || ''
      });
    } catch {
      /* ignore */
    }
  }, []);

  // Page views + consent changes.
  useEffect(() => {
    const fire = () => {
      if (!hasConsent()) return;
      const path = window.location.pathname + window.location.search;
      if (lastPath.current === path) return;
      flushEngagement();
      lastPath.current = path;
      currentPath.current = window.location.pathname;
      milestones.current.clear();
      visibleSince.current = document.visibilityState === 'visible' ? Date.now() : 0;
      trackPageView(path, document.title, firstView.current);
      firstView.current = false;
    };
    fire();
    window.addEventListener(TRACKER_CONSENT_EVENT, fire);
    return () => window.removeEventListener(TRACKER_CONSENT_EVENT, fire);
  }, [pathname, flushEngagement]);

  // Scroll depth, engagement time and outbound / CTA click tracking.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushEngagement();
      } else if (!visibleSince.current) {
        visibleSince.current = Date.now();
      }
    };

    const onScroll = () => {
      if (!hasConsent()) return;
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const percent = Math.min(
        100,
        Math.max(0, Math.round(((window.scrollY + window.innerHeight) / doc.scrollHeight) * 100))
      );
      for (const milestone of SCROLL_MILESTONES) {
        if (percent >= milestone && !milestones.current.has(milestone)) {
          milestones.current.add(milestone);
          trackEvent('scroll', { percent: milestone, path: currentPath.current });
        }
      }
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target || typeof target.closest !== 'function') return;
      const tracked = target.closest<HTMLElement>('[data-track]');
      if (tracked) {
        const name = tracked.dataset.track || '';
        if (name) {
          const params: TrackParams = {};
          for (const [key, value] of Object.entries(tracked.dataset)) {
            if (key === 'track' || value === undefined) continue;
            params[key] = value;
          }
          trackEvent(name, params);
        }
        return;
      }
      const link = target.closest<HTMLAnchorElement>('a[href]');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (!href) return;
      let absolute: URL;
      try {
        absolute = new URL(href, window.location.href);
      } catch {
        return;
      }
      if (/wa\.me$|api\.whatsapp\.com$|whatsapp\.com$/i.test(absolute.hostname)) {
        trackEvent('whatsapp_click', {
          link_url: absolute.href,
          link_text: (link.textContent || '').trim().slice(0, 80)
        });
      } else if (absolute.protocol === 'tel:') {
        trackEvent('phone_click', { link_url: absolute.href });
      } else if (absolute.protocol === 'mailto:') {
        trackEvent('email_click', { link_url: absolute.href });
      } else if (
        absolute.origin !== window.location.origin &&
        /^https?:$/.test(absolute.protocol)
      ) {
        trackEvent('outbound_click', {
          link_url: absolute.href,
          link_domain: absolute.hostname.replace(/^www\./, '')
        });
      } else if (DOWNLOAD_EXT.test(absolute.pathname)) {
        trackEvent('file_download', { link_url: absolute.href });
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flushEngagement);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flushEngagement);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('click', onClick, true);
    };
  }, [flushEngagement]);

  return null;
}
