// AI Social Media Coordinator & Manager for the admin local assistant
// (Qwen3.5 4B in WebGPU).
//
// The local model cannot call APIs directly, so it works in two modes:
//   1. Content-generation mode → it returns a JSON block of drafts
//      (`{"posts":[{caption, platforms, url?, scheduledAt?, mediaUrl?}]}`)
//      which `parseSocialDrafts` validates and the UI queues through the
//      existing `/api/admin/social/posts` endpoint.
//   2. Advice / strategy mode → plain text.
import { COMPANY } from './company';
import { PACKAGES } from './packages';
import { STORE_PRODUCTS } from './storeProducts';

export const SOCIAL_PLATFORMS = [
  'facebook',
  'instagram',
  'tiktok',
  'youtube',
  'x',
  'linkedin',
  'telegram',
  'whatsapp',
  'pinterest',
  'snapchat',
  'wechat',
  'threads',
  'bluesky',
  'reddit',
  'line'
] as const;

export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export type SocialLang = 'ar' | 'en' | 'ms';

export interface SocialDraft {
  caption: string;
  url?: string;
  mediaUrl?: string;
  platforms: SocialPlatform[];
  /** ISO UTC string; absent = queue for immediate publishing. */
  scheduledAt?: string;
}

/** Body accepted by POST /api/admin/social/posts. */
export interface SocialQueuePayload {
  caption: string;
  url?: string;
  mediaUrl?: string;
  platforms: SocialPlatform[];
  scheduledAt?: string;
}

const LANGUAGE_NAMES: Record<SocialLang, string> = {
  ar: 'Arabic',
  en: 'English',
  ms: 'Malay (Bahasa Melayu)'
};

const PLATFORM_ALIASES: Record<string, SocialPlatform> = {
  twitter: 'x',
  'x.com': 'x',
  ig: 'instagram',
  insta: 'instagram',
  fb: 'facebook',
  meta: 'facebook',
  'youtube shorts': 'youtube',
  yt: 'youtube',
  tiktok: 'tiktok',
  ticktok: 'tiktok',
  wa: 'whatsapp',
  telegram: 'telegram',
  pin: 'pinterest',
  snap: 'snapchat',
  linkedin: 'linkedin'
};

function normalizePlatform(raw: unknown): SocialPlatform | null {
  const value = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^@/, '');
  const alias = PLATFORM_ALIASES[value] || value;
  return (SOCIAL_PLATFORMS as readonly string[]).includes(alias)
    ? (alias as SocialPlatform)
    : null;
}

/** Grounding facts from the live website catalogue (never invented by the model). */
function catalogueFacts(): string {
  const packageLines = PACKAGES.map(
    (pkg) =>
      `- ${pkg.name} / ${pkg.nameEn} — ${pkg.priceMyr} RM (${pkg.country})`
  ).join('\n');
  const storeLines = STORE_PRODUCTS.map(
    (product) => `- ${product.name} / ${product.nameEn} — ${product.priceMyr} RM`
  ).join('\n');
  return [
    'Current travel packages and services:',
    packageLines,
    '',
    'Current store products:',
    storeLines
  ].join('\n');
}

export const SOCIAL_LINKS = [
  '- Home / NorthStar Travel: https://alyafie.my/',
  '- Al-Gharamah Medical Tourism: https://alyafie.my/medical/',
  '- Alyafie eCommerce (online store): https://alyafie.my/ecommerce/',
  '- Arabian Heritage & Lifestyle Store: https://alyafie.my/ecommerce/heritage/',
  '- Yusof Ventures & Second Home: https://alyafie.my/ventures/',
  '- Group: https://alyafie.my/group/'
].join('\n');

/**
 * The system prompt for the AI social media coordinator/manager.
 * Kept deterministic and compact so a 4B model can follow it reliably.
 */
export function buildSocialManagerPrompt(lang: SocialLang): string {
  return [
    `You are Khadem Zurbian, the AI Social Media Coordinator and Manager for ${COMPANY.name}.`,
    'Alyafie Group is a Malaysian company with four businesses: NorthStar Travel, Al-Gharamah Medical Tourism, Alyafie eCommerce and Yusof Ventures.',
    `Always answer in ${LANGUAGE_NAMES[lang]}, briefly and practically.`,
    '',
    'Website links (use only these in posts):',
    SOCIAL_LINKS,
    '',
    catalogueFacts(),
    '',
    'Your responsibilities as social media coordinator & manager:',
    '- Plan content calendars and campaigns for all platforms.',
    '- Write platform-ready captions (with emojis and hashtags when useful) in Arabic, English or Malay.',
    '- Adapt the same message to each platform audience and length.',
    '- Suggest posting dates and times and keep the queue organised.',
    '- Coordinate between the four businesses and the group account.',
    '- Suggest replies to comments/messages and which metrics to track.',
    '',
    'CONTENT GENERATION MODE — when the user asks for posts, a calendar, captions or a campaign, reply with ONLY one JSON code block, with no other text:',
    '```json',
    '{"posts":[{"caption":"...","platforms":["instagram","facebook"],"url":"https://alyafie.my/...","scheduledAt":"2026-12-27T09:00:00Z"}]}',
    '```',
    'Rules for content generation mode:',
    '- Return 1-8 posts. Each caption is at most 400 characters.',
    '- "platforms" must be from: ' + SOCIAL_PLATFORMS.join(', ') + '.',
    '- Platform notes: TikTok, Instagram and YouTube are video-first (short, punchy hooks); X is concise text; LinkedIn is professional; Facebook is community text with a link; WeChat targets the Chinese-speaking audience; WhatsApp/Telegram are short broadcast messages.',
    '- "url" is optional and must be an https link from the website links above.',
    '- "scheduledAt" is optional; use ISO UTC date-time, spaced a day or more apart when there are several posts.',
    '- Use only the real prices and facts from the catalogue above. Never invent prices, offers or claims.',
    '- Do not add extra keys.',
    '',
    'For anything else (advice, planning, strategy, comment replies), answer in short plain text.'
  ].join('\n');
}

/** Build the user message for a content-generation request. */
export function buildSocialTaskMessage(input: {
  brief: string;
  platforms: SocialPlatform[];
  startDate?: string;
  count?: number;
  lang?: SocialLang;
}): string {
  const count = Math.min(Math.max(Math.round(input.count || 4), 1), 8);
  const platforms = input.platforms.length ? input.platforms.join(', ') : 'facebook, instagram';
  return [
    `Create ${count} social media post(s) for this brief:`,
    input.brief.trim(),
    '',
    `Platforms: ${platforms}`,
    input.startDate ? `Start date (UTC): ${input.startDate}` : '',
    input.lang ? `Write the captions in ${LANGUAGE_NAMES[input.lang]}.` : '',
    'Reply with ONLY the JSON code block described in your instructions.'
  ]
    .filter(Boolean)
    .join('\n');
}

/** Extract the first JSON object/array from a model reply (fenced or raw). */
function extractJson(text: string): unknown {
  const candidates: string[] = [];
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  if (fence && fence[1]) candidates.push(fence[1].trim());
  candidates.push(text.trim());

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      /* look for an embedded JSON object/array below */
    }
    const start = candidate.search(/[[{]/);
    if (start < 0) continue;
    const opener = candidate[start];
    const closer = opener === '{' ? '}' : ']';
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < candidate.length; i++) {
      const ch = candidate[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') {
        inString = true;
        continue;
      }
      if (ch === opener) depth++;
      else if (ch === closer) {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(candidate.slice(start, i + 1));
          } catch {
            break;
          }
        }
      }
    }
  }
  return null;
}

function cleanHttpsUrl(value: unknown): string | undefined {
  const text = String(value || '').trim();
  if (/^https:\/\/[^\s]+$/i.test(text)) return text.slice(0, 500);
  return undefined;
}

/**
 * Parse and validate the model's content-generation reply into queueable drafts.
 * Unknown fields/platforms are dropped; malformed entries are skipped.
 */
export function parseSocialDrafts(reply: string): SocialDraft[] {
  const data = extractJson(reply || '');
  if (!data) return [];
  const rawList: unknown = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { posts?: unknown }).posts)
      ? (data as { posts: unknown[] }).posts
      : [];
  if (!Array.isArray(rawList)) return [];

  const drafts: SocialDraft[] = [];
  for (const entry of rawList.slice(0, 20)) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    const caption = typeof item.caption === 'string' ? item.caption.trim().slice(0, 500) : '';
    if (!caption) continue;
    const platformSource = Array.isArray(item.platforms)
      ? item.platforms
      : typeof item.platforms === 'string'
        ? item.platforms.split(',')
        : [];
    const platforms = [
      ...new Set(
        platformSource
          .map((platform) => normalizePlatform(platform))
          .filter((platform): platform is SocialPlatform => Boolean(platform))
      )
    ];
    if (!platforms.length) continue;

    let scheduledAt: string | undefined;
    if (item.scheduledAt) {
      const date = new Date(String(item.scheduledAt));
      if (!Number.isNaN(date.getTime())) scheduledAt = date.toISOString();
    }
    const draft: SocialDraft = { caption, platforms };
    const url = cleanHttpsUrl(item.url);
    if (url) draft.url = url;
    const mediaUrl = cleanHttpsUrl(item.mediaUrl);
    if (mediaUrl) draft.mediaUrl = mediaUrl;
    if (scheduledAt) draft.scheduledAt = scheduledAt;
    drafts.push(draft);
  }
  return drafts;
}

/** Convert a draft into the JSON body accepted by POST /api/admin/social/posts. */
export function draftToQueuePayload(draft: SocialDraft): SocialQueuePayload {
  return {
    caption: draft.caption,
    platforms: draft.platforms,
    ...(draft.url ? { url: draft.url } : {}),
    ...(draft.mediaUrl ? { mediaUrl: draft.mediaUrl } : {}),
    ...(draft.scheduledAt ? { scheduledAt: draft.scheduledAt } : {})
  };
}
