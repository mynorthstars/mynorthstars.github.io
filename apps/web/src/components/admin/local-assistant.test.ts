import { describe, expect, it } from 'vitest';

import { speechLangFor } from './local-assistant';

describe('assistant speech languages', () => {
  it('maps each UI language to its speech locale', () => {
    expect(speechLangFor('ar')).toBe('ar-SA');
    expect(speechLangFor('en')).toBe('en-US');
    expect(speechLangFor('ms')).toBe('ms-MY');
  });
});
