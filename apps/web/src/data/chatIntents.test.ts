import { describe, expect, it } from 'vitest';

import { isGreeting } from './chatIntents';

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
