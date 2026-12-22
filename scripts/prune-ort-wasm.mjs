// Removes ONNX Runtime WASM binaries larger than Cloudflare Pages' 25 MiB
// per-file limit from the static export. The Chin-Chao worker loads them from
// the jsDelivr CDN instead (see apps/web/src/workers/chinChao.worker.ts).
import { readdirSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

const LIMIT = 25 * 1024 * 1024;
const root = process.argv[2] || 'out';

let removed = 0;
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.name.endsWith('.wasm') && statSync(full).size > LIMIT) {
      unlinkSync(full);
      removed += 1;
      console.log(`pruned oversized wasm: ${full}`);
    }
  }
}

try {
  walk(root);
} catch (err) {
  console.error('prune-ort-wasm:', String(err));
  process.exitCode = 1;
}
console.log(`prune-ort-wasm: ${removed} oversized file(s) removed from ${root}`);
