import { describe, expect, it } from 'vitest';

import { CHAT_FAQ, matchFaq } from './chatFaq';

describe('matchFaq', () => {
  it('matches common direct questions', () => {
    expect(matchFaq('who are you')?.id).toBe('identity');
    expect(matchFaq('how to book a package?')?.id).toBe('booking');
    expect(matchFaq('what payment methods do you accept')?.id).toBe('payment');
    expect(matchFaq('where are you located')?.id).toBe('location');
    expect(matchFaq('what are your opening hours?')?.id).toBe('hours');
    expect(matchFaq('are you open on friday')?.id).toBe('hours');
    expect(matchFaq('is there halal food?')?.id).toBe('halal');
    expect(matchFaq('how much is soy milk')?.id).toBe('store-products');
    expect(matchFaq('do you have abaya')?.id).toBe('heritage');
    expect(matchFaq('what is your whatsapp')?.id).toBe('contact');
    expect(matchFaq('can i pay with card')?.id).toBe('payment');
    expect(matchFaq('i want to book a ticket')?.id).toBe('booking');
  });

  it('handles romance, marriage and sensitive messages politely', () => {
    expect(matchFaq('will you marry me')?.id).toBe('romance');
    expect(matchFaq('i want to marry a girl')?.id).toBe('romance');
    expect(matchFaq('how to get married')?.id).toBe('marriage-howto');
    expect(matchFaq('do you provide condoms?')?.id).toBe('intimate-items');
    expect(matchFaq('i wanna fuck')?.id).toBe('explicit');
    expect(matchFaq('honeymoon package')?.id).toBe('honeymoon');
    expect(matchFaq('أريد أن أتزوج')?.id).toBe('romance');
    expect(matchFaq('كيف أتزوج؟')?.id).toBe('marriage-howto');
    expect(matchFaq('هل عندكم واقي ذكري؟')?.id).toBe('intimate-items');
    expect(matchFaq('أريد شهر العسل')?.id).toBe('honeymoon');
  });

  it('tolerates typos with fuzzy matching', () => {
    expect(matchFaq('honemoon please')?.id).toBe('honeymoon');
    expect(matchFaq('do you sell condm')?.id).toBe('intimate-items');
    expect(matchFaq('how to book a packge')?.id).toBe('booking');
  });

  it('returns null for unrelated messages so the model can answer', () => {
    expect(matchFaq('lankw')).toBeNull();
    expect(matchFaq('i want a family trip to Malaysia for a week')).toBeNull();
    expect(matchFaq('merry christmas')).toBeNull();
    expect(matchFaq('i love this package')).toBeNull();
    expect(matchFaq('')).toBeNull();
  });

  it('exposes every FAQ entry to the knowledge vault', () => {
    expect(CHAT_FAQ.length).toBeGreaterThan(10);
    for (const intent of CHAT_FAQ) {
      expect(intent.answer.ar.length).toBeGreaterThan(0);
      expect(intent.answer.en.length).toBeGreaterThan(0);
      expect(intent.keywords.length).toBeGreaterThan(0);
    }
  });
});
