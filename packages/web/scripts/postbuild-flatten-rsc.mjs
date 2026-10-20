// After `next build` (output: 'export'): on Windows, Next 16 writes per-segment prefetch payloads
// as `<route>/__next.<segment>/<name>.txt`, while the client requests the flat file
// `<route>/__next.<segment>.<name>.txt` (which is what a Linux build writes). Move every file
// out of such a directory to the flat name so the export is identical on both platforms.
// A no-op on Linux, where no `__next.*` directories exist.
/* global console */
import { readdirSync, renameSync, rmdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'out');

/** Flattens `dir/__next.x/...` into `dir/__next.x.<rel>` (nested levels joined with '.'). */
const flatten = (segDir, prefix, routeDir) => {
  let moved = 0;
  for (const name of readdirSync(segDir)) {
    const from = join(segDir, name);
    const flatName = `${prefix}.${name}`;
    if (statSync(from).isDirectory()) {
      moved += flatten(from, flatName, routeDir);
    } else {
      renameSync(from, join(routeDir, flatName));
      moved += 1;
    }
  }
  rmdirSync(segDir);
  return moved;
};

const walk = (dir) => {
  let moved = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (!statSync(path).isDirectory()) continue;
    if (name.startsWith('__next.')) moved += flatten(path, name, dir);
    else moved += walk(path);
  }
  return moved;
};

const moved = walk(out);
console.log(`postbuild-flatten-rsc: ${String(moved)} prefetch payload file(s) flattened`);
