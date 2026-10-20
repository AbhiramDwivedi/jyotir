// Bundle budget (plan section 12, hard gate): for every exported page, the JavaScript its HTML
// loads up front (<script src> without nomodule, plus modulepreload links) must stay within
// 250 KB gzip. The ephemeris WASM must stay within 300 KB gzip and must not be referenced by
// any HTML (it is fetched by the worker on demand). Run after `pnpm --filter @jyotir/web build`.
/* global process, console */
import { gzipSync } from 'node:zlib';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const KB = 1024;
const INITIAL_JS_LIMIT = 250 * KB;
const WASM_LIMIT = 300 * KB;
const web = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(web, 'out');
if (!existsSync(out)) {
  console.error('check-budget: out/ not found; run `pnpm --filter @jyotir/web build` first');
  process.exit(2);
}
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const gz = (p) => gzipSync(readFileSync(p), { level: 9 }).length;
const walk = (d) =>
  readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const files = walk(out);
const toFile = (url) => join(out, url.slice(base.length).split('?')[0]);

let failed = false;
const rows = [];
for (const html of files.filter((f) => f.endsWith('.html'))) {
  const text = readFileSync(html, 'utf8');
  const urls = new Set();
  for (const m of text.matchAll(/<script\b([^>]*)>/g)) {
    const attrs = m[1];
    const src = /\bsrc="([^"]+)"/.exec(attrs)?.[1];
    if (src && !/\bnomodule\b/i.test(attrs)) urls.add(src);
  }
  for (const m of text.matchAll(/<link\b[^>]*rel="modulepreload"[^>]*href="([^"]+)"/g))
    urls.add(m[1]);
  if (/\.wasm\b/.test(text)) {
    console.error(`check-budget: ${relative(out, html)} references a .wasm file (must be lazy)`);
    failed = true;
  }
  let total = 0;
  for (const u of urls) total += gz(toFile(u));
  rows.push([relative(out, html), urls.size, total]);
  if (total > INITIAL_JS_LIMIT) failed = true;
}
rows.sort((a, b) => b[2] - a[2]);
console.log('page                              scripts   initial JS (gzip)');
for (const [page, n, total] of rows) {
  const flag = total > INITIAL_JS_LIMIT ? '  OVER BUDGET' : '';
  console.log(
    `${page.padEnd(34)}${String(n).padStart(7)}   ${(total / KB).toFixed(1).padStart(7)} KB${flag}`,
  );
}
for (const w of files.filter((f) => f.endsWith('.wasm'))) {
  const size = gz(w);
  console.log(
    `${relative(out, w)}: ${(size / KB).toFixed(1)} KB gzip (limit ${String(WASM_LIMIT / KB)} KB)`,
  );
  if (size > WASM_LIMIT) failed = true;
}
const worker = files.filter((f) => /jyotish-engine\.[0-9a-f]+\.js$/.test(f));
for (const w of worker)
  console.log(`${relative(out, w)} (worker, lazy): ${(gz(w) / KB).toFixed(1)} KB gzip`);
console.log(`limit: ${String(INITIAL_JS_LIMIT / KB)} KB gzip initial JS per page`);
if (failed) {
  console.error('check-budget: FAILED');
  process.exit(1);
}
