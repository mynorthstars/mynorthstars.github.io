// Share-target URLs for the store/admin "share" sheet. Pure functions so the
// admin and any public surface build identical links.

export type SharePlatform = 'whatsapp' | 'facebook' | 'telegram' | 'x' | 'linkedin';

export const SHARE_PLATFORMS: SharePlatform[] = [
  'whatsapp',
  'facebook',
  'telegram',
  'x',
  'linkedin'
];

export const SHARE_LABELS: Record<SharePlatform, string> = {
  whatsapp: 'WhatsApp',
  facebook: 'Facebook',
  telegram: 'Telegram',
  x: 'X',
  linkedin: 'LinkedIn'
};

/** Intent URLs – no API key needed, the user posts from their own account. */
export function shareLinks(url: string, caption = ''): Record<SharePlatform, string> {
  const text = caption ? caption + ' ' + url : url;
  const enc = encodeURIComponent;
  return {
    whatsapp: 'https://wa.me/?text=' + enc(text),
    facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + enc(url),
    telegram: 'https://t.me/share/url?url=' + enc(url) + '&text=' + enc(caption),
    x: 'https://twitter.com/intent/tweet?text=' + enc(caption) + '&url=' + enc(url),
    linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url=' + enc(url)
  };
}
