import { describe, expect, it } from 'vitest';

import { jsonLdHtml } from './json-ld';

describe('jsonLdHtml', () => {
  it('keeps plain structured data valid', () => {
    const html = jsonLdHtml({ '@type': 'Product', name: 'Susu soya', price: 12.5 });
    expect(JSON.parse(html)).toEqual({ '@type': 'Product', name: 'Susu soya', price: 12.5 });
  });

  it('cannot close the script tag from a product or review value', () => {
    const html = jsonLdHtml({ name: '</script><script>alert(1)</script>' });
    expect(html).not.toContain('</script>');
    expect(html).not.toContain('<');
    expect(JSON.parse(html).name).toBe('</script><script>alert(1)</script>');
  });

  it('escapes the U+2028/U+2029 line separators', () => {
    const html = jsonLdHtml({ text: 'a\u2028b\u2029c' });
    expect(html).toContain('\\u2028');
    expect(html).toContain('\\u2029');
    expect(JSON.parse(html).text).toBe('a\u2028b\u2029c');
  });
});
