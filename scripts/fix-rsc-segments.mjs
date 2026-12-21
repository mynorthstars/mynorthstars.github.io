// Flattens Next.js segment-cache files produced by static export.
//
// Next.js 16 on Windows writes RSC segment files into nested directories
// (`__next.<hash>/ecommerce/__PAGE__.txt`) because path separators are not
// normalised, while the client requests flat, dot-separated names
// (`__next.<hash>.ecommerce.__PAGE__.txt`) -> prefetch/navigation 404s.
// Upstream: vercel/next.js#85374 (fixed in later releases).
//
// This script copies every nested file to its flat alias next to the
// `__next.*` directory. It is a no-op on Linux/macOS, where the export is
// already flat, so it is safe to run in every build.
import { copyFile, readdir } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';

const outDir = process.argv[2] || 'apps/web/out';

async function* filesUnder(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* filesUnder(full);
    else if (entry.isFile()) yield full;
  }
}

async function* segmentDirs(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = join(dir, entry.name);
    if (entry.name.startsWith('__next.')) yield full;
    else yield* segmentDirs(full);
  }
}

let copied = 0;
for await (const segmentDir of segmentDirs(outDir)) {
  const parent = dirname(segmentDir);
  const name = segmentDir.slice(parent.length + 1);
  for await (const file of filesUnder(segmentDir)) {
    const flat = name + '.' + relative(segmentDir, file).split(sep).join('.');
    await copyFile(file, join(parent, flat));
    copied += 1;
  }
}

console.log(`fix-rsc-segments: ${copied} alias(es) written in ${outDir}`);
