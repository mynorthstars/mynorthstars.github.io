import { describe, expect, it } from 'vitest';

import { getLocalizedProductText, getProductHref } from './store-display';

describe('store display helpers', () => {
  const product = {
    nameAr: 'حليب الصويا',
    nameEn: 'Soy milk',
    nameMs: 'Susu soya',
    descriptionAr: 'وصف',
    descriptionEn: 'Desc',
    descriptionMs: 'Penerangan'
  };

  it('picks the text for each locale', () => {
    expect(getLocalizedProductText(product, 'ar')).toEqual({
      name: 'حليب الصويا',
      description: 'وصف'
    });
    expect(getLocalizedProductText(product, 'en').name).toBe('Soy milk');
    expect(getLocalizedProductText(product, 'ms')).toEqual({
      name: 'Susu soya',
      description: 'Penerangan'
    });
  });

  it('falls back to English then Arabic for Malay', () => {
    expect(getLocalizedProductText({ nameAr: 'ا', nameEn: 'En' }, 'ms').name).toBe('En');
    expect(getLocalizedProductText({ nameAr: 'ا' }, 'ms').name).toBe('ا');
    expect(getLocalizedProductText({ nameAr: 'ا', nameEn: 'En', nameMs: '' }, 'ms').name).toBe(
      'En'
    );
  });

  it('builds the detail href from the slug', () => {
    expect(getProductHref({ slug: 'soya-milk' })).toBe('/products/soya-milk/');
  });
});
