// Copies the lazily fetched engine assets into public/ before `next dev` / `next build`:
//   packages/tzdata/data/**      -> public/tzdata/**   (index.json + one JSON file per zone)
//   packages/swe-wasm/artifact/swe.wasm -> public/swe/swe.wasm
//   packages/places/data/{manifest.json,s,g} -> public/places/ (GeoNames shards, fetched per query)
// All are generated, pinned artefacts of their packages; they are git-ignored here.
/* global console */
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const web = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkgs = join(web, '..');
const tzSrc = join(pkgs, 'tzdata', 'data');
const sweSrc = join(pkgs, 'swe-wasm', 'artifact', 'swe.wasm');
const placesSrc = join(pkgs, 'places', 'data');
const placesParts = ['manifest.json', 's', 'g'];

for (const p of [tzSrc, sweSrc, ...placesParts.map((n) => join(placesSrc, n))]) {
  if (!existsSync(p)) throw new Error(`copy-assets: missing ${p}`);
}
rmSync(join(web, 'public', 'tzdata'), { recursive: true, force: true });
cpSync(tzSrc, join(web, 'public', 'tzdata'), { recursive: true });
mkdirSync(join(web, 'public', 'swe'), { recursive: true });
cpSync(sweSrc, join(web, 'public', 'swe', 'swe.wasm'));
const placesDst = join(web, 'public', 'places');
rmSync(placesDst, { recursive: true, force: true });
mkdirSync(placesDst, { recursive: true });
for (const n of placesParts) cpSync(join(placesSrc, n), join(placesDst, n), { recursive: true });
console.log('copy-assets: public/tzdata, public/swe/swe.wasm and public/places ready');
