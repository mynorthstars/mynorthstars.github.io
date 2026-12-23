// Small intent helpers for «خادم زربيان».

const GREETING =
  /^(hi|hello|hey|good morning|good evening|مرحبا|مرحبًا|هلا|أهلا|اهلا|السلام عليكم|سلام|صباح الخير|مساء الخير)[\s!.,?؟]*$/i;

/** A bare greeting – answered locally so it is instant and never navigates. */
export function isGreeting(text: string): boolean {
  return GREETING.test(text.trim());
}
