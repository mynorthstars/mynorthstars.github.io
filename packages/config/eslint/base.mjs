// Shared ESLint flat-config base for every Alyafie Group package.
// Apps extend it with framework-specific rules (e.g. Next.js).
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

export function baseConfig() {
  return tseslint.config(js.configs.recommended, ...tseslint.configs.recommended, prettier, {
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', caughtErrors: 'none' }
      ]
    }
  });
}
