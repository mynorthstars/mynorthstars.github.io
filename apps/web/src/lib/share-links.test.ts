import { describe, expect, it } from 'vitest';

import { SHARE_PLATFORMS, shareLinks } from './share-links';

describe('share links', () => {
  const url = 'https://northstars.my/products/soya-milk/';
  const caption = 'حليب الصويا – Alyafie eCommerce';

  it('builds an intent URL for every platform', () => {
    const links = shareLinks(url, caption);
    expect(Object.keys(links).sort()).toEqual([...SHARE_PLATFORMS].sort());
    expect(links.facebook).toContain(encodeURIComponent(url));
    expect(links.whatsapp).toContain(encodeURIComponent(caption));
    expect(links.whatsapp).toContain(encodeURIComponent(url));
    expect(links.x).toContain(encodeURIComponent(caption));
    expect(links.telegram).toContain(encodeURIComponent(url));
    expect(links.linkedin).toContain(encodeURIComponent(url));
  });

  it('falls back to the bare URL when there is no caption', () => {
    expect(shareLinks(url).whatsapp).toContain(encodeURIComponent(url));
  });
});
