// Copies the lazily fetched engine assets into public/ before `next dev` / `next build`:
//   packages/tzdata/data/**      -> public/tzdata/**   (index.json + one JSON file per zone)
//   packages/swe-wasm/artifact/swe.wasm -> public/swe/swe.wasm
// Both are generated, pinned artefacts of their packages; they are git-ignored here.
/* global console */
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const web = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkgs = join(web, '..');
const tzSrc = join(pkgs, 'tzdata', 'data');
const sweSrc = join(pkgs, 'swe-wasm', 'artifact', 'swe.wasm');

for (const p of [tzSrc, sweSrc]) {
  if (!existsSync(p)) throw new Error(`copy-assets: missing ${p}`);
}
rmSync(join(web, 'public', 'tzdata'), { recursive: true, force: true });
cpSync(tzSrc, join(web, 'public', 'tzdata'), { recursive: true });
mkdirSync(join(web, 'public', 'swe'), { recursive: true });
cpSync(sweSrc, join(web, 'public', 'swe', 'swe.wasm'));
console.log('copy-assets: public/tzdata and public/swe/swe.wasm ready');
