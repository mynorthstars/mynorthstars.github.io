import { describe, expect, it } from 'vitest';

import {
  buildSocialManagerPrompt,
  buildSocialTaskMessage,
  draftToQueuePayload,
  parseSocialDrafts,
  SOCIAL_PLATFORMS
} from './socialAssistant';

describe('social media AI prompt', () => {
  it('sets the coordinator persona and includes live catalogue facts', () => {
    const prompt = buildSocialManagerPrompt('en');
    expect(prompt).toContain('Social Media Coordinator and Manager');
    expect(prompt).toContain('Alyafie Group');
    expect(prompt).toContain('NorthStar Travel');
    expect(prompt).toContain('Malaysia 7 days / 6 nights');
    expect(prompt).toContain('https://alyafie.my/ecommerce/');
    expect(prompt).toContain(SOCIAL_PLATFORMS.join(', '));
    expect(prompt).toContain('Always answer in English');
    expect(buildSocialManagerPrompt('ar')).toContain('Always answer in Arabic');
    expect(buildSocialManagerPrompt('ms')).toContain('Always answer in Malay');
  });

  it('builds the content-generation request with count, platforms and language', () => {
    const message = buildSocialTaskMessage({
      brief: 'Promote the heritage store',
      platforms: ['instagram', 'facebook'],
      count: 3,
      startDate: '2026-12-27T09:00:00.000Z',
      lang: 'ar'
    });
    expect(message).toContain('Create 3 social media post(s)');
    expect(message).toContain('Promote the heritage store');
    expect(message).toContain('Platforms: instagram, facebook');
    expect(message).toContain('Start date (UTC): 2026-12-27T09:00:00.000Z');
    expect(message).toContain('Write the captions in Arabic');
    expect(message).toContain('ONLY the JSON code block');
  });
});

describe('parseSocialDrafts', () => {
  it('parses a fenced JSON reply with multiple posts', () => {
    const reply = [
      'Here is your plan:',
      '```json',
      JSON.stringify({
        posts: [
          {
            caption: 'Explore Malaysia with us! ✈️',
            platforms: ['instagram', 'facebook'],
            url: 'https://alyafie.my/',
            scheduledAt: '2026-12-27T09:00:00Z'
          },
          {
            caption: 'Soy milk fresh every day',
            platforms: ['twitter', 'IG'],
            url: 'https://alyafie.my/ecommerce/'
          }
        ]
      }),
      '```'
    ].join('\n');
    const drafts = parseSocialDrafts(reply);
    expect(drafts).toHaveLength(2);
    expect(drafts[0]).toEqual({
      caption: 'Explore Malaysia with us! ✈️',
      platforms: ['instagram', 'facebook'],
      url: 'https://alyafie.my/',
      scheduledAt: '2026-12-27T09:00:00.000Z'
    });
    // aliases are normalised
    expect(drafts[1]?.platforms).toEqual(['x', 'instagram']);
  });

  it('accepts a bare array and an un-fenced JSON object', () => {
    expect(parseSocialDrafts('[{"caption":"Hello","platforms":"instagram"}]')).toEqual([
      { caption: 'Hello', platforms: ['instagram'] }
    ]);
    expect(parseSocialDrafts('{"posts":[{"caption":"Hi","platforms":["linkedin"]}]}')).toEqual([
      { caption: 'Hi', platforms: ['linkedin'] }
    ]);
  });

  it('skips malformed entries and unsafe urls', () => {
    const reply = JSON.stringify({
      posts: [
        { caption: '', platforms: ['facebook'] },
        { caption: 'No platforms', platforms: ['myspace'] },
        { caption: 'Bad url', platforms: ['facebook'], url: 'http://insecure.example/' },
        { caption: 'Good', platforms: ['facebook'], url: 'https://alyafie.my/' }
      ]
    });
    const drafts = parseSocialDrafts(reply);
    expect(drafts).toHaveLength(2);
    // The unsafe http url is dropped but the caption stays queueable.
    expect(drafts[0]).toEqual({ caption: 'Bad url', platforms: ['facebook'] });
    expect(drafts[1]?.caption).toBe('Good');
    expect(drafts[1]?.url).toBe('https://alyafie.my/');
  });

  it('returns an empty list for plain prose (model answered in advice mode)', () => {
    expect(parseSocialDrafts('Post at 9am on Instagram about the Malaysia package.')).toEqual([]);
    expect(parseSocialDrafts('')).toEqual([]);
  });

  it('normalises media urls, string platform lists, long captions and extra keys', () => {
    const longCaption = 'x'.repeat(600);
    const reply = JSON.stringify({
      posts: [
        {
          caption: longCaption,
          platforms: 'Facebook, WeChat',
          mediaUrl: 'https://cdn.example/img.png',
          extra: true
        },
        {
          caption: 'Bad media',
          platforms: ['x'],
          mediaUrl: 'javascript:alert(1)',
          scheduledAt: 'not-a-date'
        }
      ]
    });
    const drafts = parseSocialDrafts(reply);
    expect(drafts).toHaveLength(2);
    expect(drafts[0]?.caption.length).toBe(500);
    expect(drafts[0]?.platforms).toEqual(['facebook', 'wechat']);
    expect(drafts[0]?.mediaUrl).toBe('https://cdn.example/img.png');
    expect(drafts[1]).toEqual({ caption: 'Bad media', platforms: ['x'] });
  });

  it('caps the number of drafts at 20', () => {
    const posts = Array.from({ length: 25 }, (_, i) => ({
      caption: `Post ${i}`,
      platforms: ['facebook']
    }));
    expect(parseSocialDrafts(JSON.stringify({ posts }))).toHaveLength(20);
  });
});

describe('draftToQueuePayload', () => {
  it('emits the POST /api/admin/social/posts body shape', () => {
    expect(
      draftToQueuePayload({
        caption: 'Hello',
        platforms: ['facebook', 'instagram'],
        scheduledAt: '2026-12-27T09:00:00.000Z'
      })
    ).toEqual({
      caption: 'Hello',
      platforms: ['facebook', 'instagram'],
      scheduledAt: '2026-12-27T09:00:00.000Z'
    });
    expect(draftToQueuePayload({ caption: 'Now', platforms: ['x'] })).toEqual({
      caption: 'Now',
      platforms: ['x']
    });
  });
});
