'use client';

import { useEffect } from 'react';

/**
 * Client-side error beacon: sends unhandled JS errors to the Worker
 * /api/event/js_error endpoint so they appear in funnel stats / alerts.
 */
export function ErrorBeacon() {
  useEffect(() => {
    const handleError = (event: ErrorEvent | string) => {
      const message = typeof event === 'string' ? event : event.message;
      const filename = typeof event === 'string' ? '' : (event.filename || '');
      const lineno = typeof event === 'string' ? 0 : (event.lineno || 0);
      try {
        if (!navigator.sendBeacon) return;
        const body = JSON.stringify({
          event: 'js_error',
          message: message.slice(0, 200),
          filename: filename.slice(0, 200),
          lineno,
          at: new Date().toISOString()
        });
        navigator.sendBeacon('/api/event/js_error', body);
      } catch {
        /* beacon may fail silently */
      }
    };
    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);
  return null;
}
