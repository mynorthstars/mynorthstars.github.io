import { describe, expect, it } from 'vitest';

import { isGreeting, splitEmails, stripArabic } from './chatIntents';

describe('isGreeting', () => {
  it('matches bare greetings in Arabic and English', () => {
    for (const text of ['hi', 'Hello!', 'مرحبا', 'السلام عليكم', 'هلا', ' good morning ']) {
      expect(isGreeting(text), text).toBe(true);
    }
  });

  it('does not match a greeting with a request attached', () => {
    for (const text of ['hi, I want a package to Turkey', 'مرحبا عندكم باقة تركيا؟', 'lankw', '']) {
      expect(isGreeting(text), text).toBe(false);
    }
  });
});

describe('splitEmails', () => {
  it('separates email addresses from the surrounding text', () => {
    expect(splitEmails('Contact e.sales@northstars.my to suggest it.')).toEqual([
      { kind: 'text', value: 'Contact ' },
      { kind: 'email', value: 'e.sales@northstars.my' },
      { kind: 'text', value: ' to suggest it.' }
    ]);
    expect(splitEmails('no address here')).toEqual([
      { kind: 'text', value: 'no address here' }
    ]);
  });
});

describe('stripArabic', () => {
  it('removes Arabic leftovers and tidies the punctuation', () => {
    expect(stripArabic('We have "هروب إلى لنكاوي" (Langkawi escape) for 1200 RM.')).toBe(
      'We have (Langkawi escape) for 1200 RM.'
    );
    expect(stripArabic('Langkawi escape – 3 days')).toBe('Langkawi escape – 3 days');
  });
});
