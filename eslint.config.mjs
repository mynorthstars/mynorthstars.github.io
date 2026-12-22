import next from '@next/eslint-plugin-next';
import globals from 'globals';

import { baseConfig } from '@northstars/config/eslint';

// Cloudflare bindings and secrets the Worker reads at runtime
const workerGlobals = {
  ORDERS: 'readonly',
  ALLOWED_ORIGIN: 'readonly',
  ADMIN_TOKEN: 'readonly',
  STRIPE_WEBHOOK_SECRET: 'readonly',
  STRIPE_KEY: 'readonly',
  WHATSAPP_TOKEN: 'readonly',
  PHONE_NUMBER_ID: 'readonly',
  ADMIN_PHONE: 'readonly',
  WHATSAPP_TEMPLATE: 'readonly',
  CALLMEBOT_KEY: 'readonly',
  RESEND_KEY: 'readonly',
  REPORT_EMAIL: 'readonly',
  EMAIL_FROM: 'readonly'
};

export default [
  {
    ignores: [
      '**/.next/**',
      '**/out/**',
      '**/node_modules/**',
      '**/.wrangler/**',
      '**/*.d.ts',
      // Legacy static site – untouched during the migration
      'assets/**',
      'docs/**',
      'tailwind.config.js'
    ]
  },
  ...baseConfig(),
  {
    files: ['apps/web/**/*.{ts,tsx}', 'packages/ui/**/*.{ts,tsx}', 'packages/i18n/**/*.tsx'],
    languageOptions: { globals: globals.browser }
  },
  {
    files: ['workers/**/*.mjs'],
    languageOptions: {
      globals: { ...globals.serviceworker, ...globals.node, ...workerGlobals }
    }
  },
  {
    // Staff PWA service worker lives in public/ and runs in a service-worker scope.
    files: ['apps/web/public/**/*.js'],
    languageOptions: {
      globals: { ...globals.serviceworker, ...globals.browser }
    }
  },
  {
    files: ['*.mjs', '*.ts', 'packages/config/**/*.mjs', 'scripts/**/*.mjs'],
    languageOptions: { globals: globals.node }
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    plugins: { '@next/next': next },
    rules: {
      ...next.configs.recommended.rules,
      ...next.configs['core-web-vitals'].rules,
      // App Router uses next/link everywhere; this rule expects a pages/ directory
      '@next/next/no-html-link-for-pages': 'off'
    }
  }
];
