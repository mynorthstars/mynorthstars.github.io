// Shared helpers for the visual page editor ("Edit page" admin mode).

/** Event the admin bar fires to toggle the visual editor. */
export const PAGE_EDITOR_TOGGLE_EVENT = 'ns-toggle-page-editor';

/**
 * Scope key for stored content overrides: the public path without a query or
 * hash and without a trailing slash (`/en/ventures/` → `/en/ventures`, `/` → `/`).
 */
export function contentScope(pathname: string): string {
  const clean = (pathname || '/').split('?')[0]?.split('#')[0] || '/';
  const path = (clean.startsWith('/') ? clean : '/' + clean).replace(/\/+$/, '');
  return path || '/';
}

export function togglePageEditor(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(PAGE_EDITOR_TOGGLE_EVENT));
}
