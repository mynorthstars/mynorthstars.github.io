// Lists the Arabic source strings used by a page that are missing from the
// English/Malay dictionaries. Usage: node scripts/find-missing-translations.mjs <file.tsx>
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/find-missing-translations.mjs <file.tsx>');
  process.exit(1);
}

const root = resolve(import.meta.dirname, '..');
const src = readFileSync(resolve(root, file), 'utf8');
const en = JSON.parse(readFileSync(resolve(root, 'packages/i18n/dictionaries/en.json'), 'utf8'));
const ms = JSON.parse(readFileSync(resolve(root, 'packages/i18n/dictionaries/ms.json'), 'utf8'));

const norm = (s) => s.replace(/\s+/g, ' ').trim();
const enKeys = new Set(Object.keys(en).map(norm));
const msKeys = new Set(Object.keys(ms).map(norm));

// Every single-quoted string in the file that contains Arabic letters.
const strings = [...src.matchAll(/'([^'\\\n]*(?:\\.[^'\\\n]*)*)'/g)]
  .map((m) => m[1].replace(/\\'/g, "'"))
  .map(norm)
  .filter((s) => /[\u0600-\u06FF]/.test(s));

const all = [...new Set(strings)];
const missingEn = all.filter((s) => !enKeys.has(s));
const missingMs = all.filter((s) => !msKeys.has(s));

console.log('Arabic strings in file:', all.length);
console.log('--- missing EN (' + missingEn.length + ') ---');
for (const s of missingEn) console.log(JSON.stringify(s));
console.log('--- missing MS (' + missingMs.length + ') ---');
for (const s of missingMs) console.log(JSON.stringify(s));
