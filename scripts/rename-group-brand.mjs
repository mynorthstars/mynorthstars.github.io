// One-off: renames "NorthStars Group" to "NorthStars by Alyafie Group" inside
// the dictionaries (keys and values) and adds the new Arabic identity strings.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const enPath = resolve(root, 'packages/i18n/dictionaries/en.json');
const msPath = resolve(root, 'packages/i18n/dictionaries/ms.json');

const en = JSON.parse(readFileSync(enPath, 'utf8'));
const ms = JSON.parse(readFileSync(msPath, 'utf8'));

const rename = (dict) => {
  const next = {};
  for (const [key, value] of Object.entries(dict)) {
    const nextKey = key.replaceAll('NorthStars Group', 'NorthStars by Alyafie Group');
    const nextValue =
      typeof value === 'string'
        ? value.replaceAll('NorthStars Group', 'NorthStars by Alyafie Group')
        : value;
    next[nextKey] = nextValue;
  }
  return next;
};

const nextEn = rename(en);
const nextMs = rename(ms);

const add = [
  ['نورث ستارز من مجموعة اليافعي', 'NorthStars by Alyafie Group', 'NorthStars by Alyafie Group'],
  ['مجموعة نورث ستار', 'NorthStars by Alyafie Group', 'NorthStars by Alyafie Group'],
  [
    'نورث ستارز من مجموعة اليافعي — الشركة الأم المملوكة لـ',
    'NorthStars by Alyafie Group — the parent company owned by',
    'NorthStars by Alyafie Group — syarikat induk milik'
  ],
  [
    'نورث ستارز علامة تجارية معتمدة من مجموعة اليافعي',
    'NorthStars is an endorsed brand of Alyafie Group',
    'NorthStars ialah jenama yang disokong oleh Alyafie Group'
  ]
];
for (const [ar, english, malay] of add) {
  nextEn[ar] = english;
  nextMs[ar] = malay;
}

writeFileSync(enPath, JSON.stringify(nextEn, null, 2) + '\n');
writeFileSync(msPath, JSON.stringify(nextMs, null, 2) + '\n');
console.log('Renamed brand strings and added the new identity keys');
