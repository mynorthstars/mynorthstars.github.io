// Small intent helpers for «خادم زربيان».

const GREETING =
  /^(hi|hello|hey|good morning|good evening|مرحبا|مرحبًا|هلا|أهلا|اهلا|السلام عليكم|سلام|صباح الخير|مساء الخير)[\s!.,?؟]*$/i;

/** A bare greeting – answered locally so it is instant and never navigates. */
export function isGreeting(text: string): boolean {
  return GREETING.test(text.trim());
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
