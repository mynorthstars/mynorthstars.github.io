// Regression test for the Windows static-export workaround
// (scripts/fix-rsc-segments.mjs, upstream vercel/next.js#85374):
// every nested `__next.*` segment file must have its flat dotted alias,
// because the client requests the flat name.
import { existsSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import { expect, test } from '@playwright/test';

const OUT = join(process.cwd(), 'apps/web/out');

function collect(dir: string, result: { checked: number; missing: string[] }) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('__next.')) {
      const parent = dir;
      walkFiles(full, (file) => {
        const alias = join(parent, entry.name + '.' + relative(full, file).split(sep).join('.'));
        result.checked += 1;
        if (!existsSync(alias)) result.missing.push(relative(OUT, alias));
      });
    } else {
      collect(full, result);
    }
  }
}

function walkFiles(dir: string, visit: (file: string) => void) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, visit);
    else visit(full);
  }
}

test('static export segment aliases are complete', () => {
  test.skip(test.info().project.name !== 'desktop', 'filesystem check runs once');
  const result = { checked: 0, missing: [] as string[] };
  collect(OUT, result);
  expect(result.checked).toBeGreaterThan(0);
  expect(result.missing).toEqual([]);
});
