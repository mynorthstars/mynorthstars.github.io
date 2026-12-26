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

  it('routes medical questions to the medical tourism answer', () => {
    expect(matchFaq('i am sick')?.id).toBe('medical');
    expect(matchFaq("i'm not feeling well")?.id).toBe('medical');
    expect(matchFaq('أنا مريض')?.id).toBe('medical');
    expect(matchFaq('I need a hospital for surgery')?.id).toBe('medical');
    expect(matchFaq('ivf treatment')?.id).toBe('medical');
    expect(matchFaq('أريد علاج في مستشفى')?.id).toBe('medical');
    const answer = matchFaq('i am sick')!.answer.en;
    expect(answer).toContain('medical tourism');
    expect(answer).toContain('m.info@northstars.my');
  });

  it('covers ecommerce and ventures intents', () => {
    expect(matchFaq('restaurant')?.id).toBe('restaurant');
    expect(matchFaq('do you have a grocery store')?.id).toBe('grocery');
    expect(matchFaq('company setup in malaysia')?.id).toBe('ventures-business');
    expect(matchFaq('MM2H visa')?.id).toBe('second-home');
    expect(matchFaq('أريد سكن ثاني في ماليزيا')?.id).toBe('second-home');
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
