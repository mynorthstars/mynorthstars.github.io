import { describe, expect, it } from 'vitest';

import {
  detectLeaderQuestion,
  dropOffTopicLead,
  isGreeting,
  splitEmails,
  stripArabic
} from './chatIntents';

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
    expect(splitEmails('no address here')).toEqual([{ kind: 'text', value: 'no address here' }]);
  });
});

describe('detectLeaderQuestion', () => {
  it('recognises leader questions with typos and in Arabic', () => {
    expect(detectLeaderQuestion('whi is yusf')).toBe('yusof');
    expect(detectLeaderQuestion('who is the ceo')).toBe('yusof');
    expect(detectLeaderQuestion('من هو يوسف')).toBe('yusof');
    expect(detectLeaderQuestion('maryam email')).toBe('maryam');
    expect(detectLeaderQuestion('need woman dress')).toBeNull();
  });
});

describe('dropOffTopicLead', () => {
  it('removes the generic boundary line when the reply handles the store', () => {
    expect(
      dropOffTopicLead(
        'I can only help with travel, packages, bookings and our store. Soy milk – 250 ml (3 RM).',
        true
      )
    ).toBe('Soy milk – 250 ml (3 RM).');
    expect(
      dropOffTopicLead(
        'أساعدك فقط في الباقات والسفر والحجوزات والمتجر الإلكتروني. حليب الصويا متوفر.',
        true
      )
    ).toBe('حليب الصويا متوفر.');
  });

  it('keeps the boundary line for genuinely off-topic replies', () => {
    const text = 'I can only help with travel, packages, bookings and our store.';
    expect(dropOffTopicLead(text, false)).toBe(text);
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
