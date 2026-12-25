import { describe, expect, it } from 'vitest';

import { contentScope } from './page-editor';

describe('contentScope', () => {
  it('normalises trailing slashes and keeps locale prefixes', () => {
    expect(contentScope('/ventures/')).toBe('/ventures');
    expect(contentScope('/en/ventures/')).toBe('/en/ventures');
    expect(contentScope('/ms/ecommerce/heritage')).toBe('/ms/ecommerce/heritage');
  });

  it('maps the home page to a single scope', () => {
    expect(contentScope('/')).toBe('/');
    expect(contentScope('')).toBe('/');
    expect(contentScope('///')).toBe('/');
  });

  it('drops query strings and hashes', () => {
    expect(contentScope('/products/soya-milk/?edit=1')).toBe('/products/soya-milk');
    expect(contentScope('/ventures/#faq')).toBe('/ventures');
  });
});
