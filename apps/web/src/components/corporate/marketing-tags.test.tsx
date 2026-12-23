import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MarketingTags } from './marketing-tags';

function stubConfig(config: { ga4: string; metaPixel: string }) {
  const fetchMock = vi.fn(async () => ({ ok: true, json: async () => config }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('marketing tags', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => {
    document.head.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('injects GA4 and the Meta pixel once consent is granted and ids exist', async () => {
    window.localStorage.setItem('ns_consent', 'granted');
    stubConfig({ ga4: 'G-TEST1234', metaPixel: '123456789012345' });
    render(<MarketingTags locale="ar" />);
    await waitFor(() => {
      expect(document.querySelector('script[data-ga4]')).not.toBeNull();
      expect(document.querySelector('script[data-meta-pixel]')).not.toBeNull();
    });
    expect(document.querySelector('script[data-ga4][src]')?.getAttribute('src')).toContain(
      'G-TEST1234'
    );
  });

  it('injects nothing while the ids are empty', async () => {
    window.localStorage.setItem('ns_consent', 'granted');
    const fetchMock = stubConfig({ ga4: '', metaPixel: '' });
    render(<MarketingTags locale="ar" />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(document.querySelector('script[data-ga4]')).toBeNull();
    expect(document.querySelector('script[data-meta-pixel]')).toBeNull();
  });

  it('asks for consent and loads nothing before the choice', async () => {
    const fetchMock = stubConfig({ ga4: 'G-TEST1234', metaPixel: '123456789012345' });
    render(<MarketingTags locale="ar" />);
    expect(await screen.findByText('موافق')).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(document.querySelector('script[data-ga4]')).toBeNull();
  });
});
