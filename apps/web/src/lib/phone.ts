/**
 * Normalise a phone number for wa.me links so Malaysian local (011…) and
 * international (6011… / +6011…) forms resolve to the same WhatsApp number.
 */
export function normalizePhone(raw: string): string {
  let digits = String(raw || '').replace(/[^0-9]/g, '');
  if (digits.startsWith('0')) digits = '60' + digits.slice(1);
  return digits;
}
