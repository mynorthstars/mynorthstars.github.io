// Small intent helpers for «خادم زربيان».

const GREETING =
  /^(hi|hello|hey|good morning|good evening|مرحبا|مرحبًا|هلا|أهلا|اهلا|السلام عليكم|سلام|صباح الخير|مساء الخير)[\s!.,?؟]*$/i;

/** A bare greeting – answered locally so it is instant and never navigates. */
export function isGreeting(text: string): boolean {
  return GREETING.test(text.trim());
}

const OFF_TOPIC_LEADS = [
  'I can only help with travel, packages, bookings and our store.',
  'أساعدك فقط في الباقات والسفر والحجوزات والمتجر الإلكتروني.'
];

/**
 * Drop the generic "off-topic" lead when the reply already handles the store –
 * the model sometimes prepends it to a perfectly valid product answer.
 */
export function dropOffTopicLead(reply: string, storeRelated: boolean): string {
  if (!storeRelated) return reply;
  let out = reply.trimStart();
  for (const lead of OFF_TOPIC_LEADS) {
    if (out.startsWith(lead)) {
      out = out.slice(lead.length).trimStart();
      break;
    }
  }
  return out;
}

export interface TextSegment {
  kind: 'text' | 'email';
  value: string;
}

const EMAIL_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/g;

/** Split text into plain segments and email addresses (for mailto links). */
export function splitEmails(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(EMAIL_PATTERN)) {
    const index = match.index ?? 0;
    if (index > last) segments.push({ kind: 'text', value: text.slice(last, index) });
    segments.push({ kind: 'email', value: match[0] });
    last = index + match[0].length;
  }
  if (last < text.length) segments.push({ kind: 'text', value: text.slice(last) });
  return segments;
}

/**
 * Remove Arabic-script leftovers from an English reply and tidy the
 * punctuation they leave behind. A safety net on top of the English prompt.
 */
export function stripArabic(text: string): string {
  return text
    .replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+/g, '')
    .replace(/["“”‘’]\s*["“”‘’]/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.!?])/g, '$1')
    .trim();
}
